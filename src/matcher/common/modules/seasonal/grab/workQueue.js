import { nextAiring, getAniMappings } from '@/modules/anime/anime.js'
import { getListLedgerMedia, getSeasonalListEntries } from '../listTargets.js'
import { getSeasonalSettings } from '../settings.js'
import { anilistClient } from '@/modules/providers/anilist/anilist.js'
import { collectScheduleEntries, startOfLocalDay } from '../weekSchedule.js'
import { airingWindowState, latestAiredEpisode as latestAiredFromSchedule } from './airing.js'
import { collectTitleSources } from './titleNormalize.js'
import { extrasParentMedia, resolveSeasonHint, aniListKeyedMappings } from './episodeMapping.js'
import { addCatalogAliases } from './catalogAliases.js'
import { addSourceEpisodeTitles } from './episodeTitleClient.js'
import { aliasOwnersFor, listAliasOwnershipIndex } from './aliasOwnership.js'
import { buildGrabTarget, priorPartPrequel } from './grabTarget.js'
import { laterSeasonMappings, hasOwnEpisodes } from './laterSeasonMappings.js'
import Debug from 'debug'

const debug = Debug('ui:seasonal:workQueue')
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * The newest aired episode, as AutoGrab reads it (airing.js, where node-side callers such as the release index's
 * scripts/identity-offline.mjs read it too), for a caller that builds its own target context.
 * @param {import('@/modules/providers/anilist/al.d.ts').Media} media
 */
export const latestAiredEpisode = (media) => latestAiredFromSchedule(media)

/**
 * The user's whole list as the targets read it: the alias-ownership ledger (`listAliasOwnershipIndex`, the same definition
 * the benchmark probe and report use), every entry whatever its status and every direct anime relation those carry. It
 * holds no ani.zip titles, which only the queued entries have fetched.
 * @param {any[]} fallbackMedia read when the list itself cannot be
 */
export async function listLedger (fallbackMedia = []) {
  let ledgerMedia = fallbackMedia
  try {
    ledgerMedia = await getListLedgerMedia()
  } catch (e) {
    debug('list ledger media failed; ledger falls back to the seasonal entries', e)
  }
  const aliasOwnership = listAliasOwnershipIndex(ledgerMedia)
  return { media: ledgerMedia, aliasOwnership }
}

/**
 * Latin titles only (overrides → ani.zip/AniDB → AL romaji/english/synonyms). Never native/CJK for Nyaa.
 * @param {import('@/modules/providers/anilist/al.d.ts').Media} media
 * @param {{ titleOverrides?: string[] }} [perShow]
 * @param {{ mappingTitles?: string[] }} [opts]
 */
export function collectMediaTitles (media, perShow = {}, opts = {}) {
  return collectTitleSources(media, perShow, opts)
}

/**
 * Media IDs on the user's list that have an episode scheduled for the local calendar day.
 * @param {Date | number} [dayAnchor]
 * @returns {Promise<Set<number>>}
 */
export async function todayAiringMediaIds (dayAnchor = Date.now()) {
  const dayStart = startOfLocalDay(dayAnchor).getTime()
  const dayEnd = dayStart + DAY_MS
  const entries = await collectScheduleEntries(dayStart, dayEnd, { listOnly: true })
  return new Set(entries.map((e) => e.media?.id).filter(Boolean))
}

/**
 * Build AutoGrab work queue.
 * Default: one target per show at progress+1.
 * With backfillMax>1: also queue subsequent missing aired eps (Phase E).
 * @param {{ forceEpisode?: Record<number, number>, includeUpcoming?: boolean, backfillMax?: number, todayOnly?: boolean }} [opts]
 * @returns {Promise<import('./types.js').GrabTarget[]>}
 */
export async function buildGrabWorkQueue (opts = {}) {
  const settings = getSeasonalSettings()
  const entries = await getSeasonalListEntries()
  const backfillMax = Math.max(1, Number(opts.backfillMax) || 1)
  const todayOnly = !!opts.todayOnly
  const todayIds = todayOnly ? await todayAiringMediaIds() : null
  if (todayOnly) debug(`todayOnly: ${todayIds?.size || 0} shows airing today`)

  /** @type {import('./types.js').GrabTarget[]} */
  const targets = []

  // List media keyed by id so Part 3+ can walk PREQUEL chains past the immediate edge.
  const mediaById = new Map()
  for (const { media } of entries) {
    if (media?.id) mediaById.set(Number(media.id), media)
  }
  const resolveMedia = (id) => mediaById.get(Number(id)) || null

  for (const { media: listMedia, progress, status: entryStatus } of entries) {
    if (!listMedia?.id || listMedia.format === 'MUSIC') continue
    // During an AniList outage the list and its media are the ones the app already holds (the cached user list, mediaCache): the
    // server judges by the AniList id and the episode alone, so a cached show is queued and answered as when AniList is up.
    const media = listMedia
    const windowState = airingWindowState(media)
    /**
     * Unattended sweeps follow the day's broadcast schedule, plus the finale's own day.
     *
     * A show flips to FINISHED the moment its last episode airs, and from then on it has no
     * schedule entry `todayIds` can surface — yet that is exactly when the finale is still
     * being subbed and uploaded. Without this branch the last episode of every season is
     * silently unreachable to AutoGrab, which is the one episode a user is most likely to be
     * waiting on. The window is that local day and no longer, so the back catalogue never
     * re-enters scope.
     *
     * Grace shows are admitted only while they are still behind; once caught up they fall
     * out on the `episodes` check below like anything else.
     */
    if (todayIds && !todayIds.has(media.id) && windowState !== 'grace') continue
    // Finished shows belong to the search modal, where the user is present to choose. A
    // forced episode is a user asking for one thing by hand, so it is never swept away.
    if (windowState === 'closed' && opts.forceEpisode?.[media.id] == null) continue
    const perShow = settings.perShow?.[media.id] || {}
    if (perShow.enabled === false) continue

    const listStatus =
      entryStatus ||
      media.mediaListEntry?.status ||
      undefined

    const latestAired = latestAiredFromSchedule(media)
    const forced = opts.forceEpisode?.[media.id]
    const upcoming = nextAiring(media?.airingSchedule?.nodes)
    const upcomingEp = upcoming?.episode

    let mappings = null
    try {
      // Keyed as AniList numbers the entry: a counted prologue special is its episode 1 (`aniListKeyedMappings`).
      mappings = aniListKeyedMappings(media, await getAniMappings(media.id))
    } catch (e) {
      debug('ani.zip mappings failed', media.id, e)
    }

    /** @type {number[]} */
    const episodes = []
    if (forced != null) {
      episodes.push(forced)
    } else {
      for (let i = 0; i < backfillMax; i++) {
        const ep = progress + 1 + i
        if (ep < 1) continue
        const neededAired = ep <= latestAired
        const neededUpcoming = opts.includeUpcoming && upcomingEp != null && ep === upcomingEp
        if (!neededAired && !neededUpcoming) break
        episodes.push(ep)
      }
    }

    // A later season with no ani.zip episodes of its own, kept by AniDB in its first season's anime: that record read at the
    // running number (laterSeasonMappings.js), as the modal reads it, for the AniDB episode, its date and titles (no TVDB season).
    const laterSeason = hasOwnEpisodes(mappings) ? null : await laterSeasonMappings(media, { aniMappings: getAniMappings, resolveMedia })
    const factMappings = laterSeason || mappings
    const seasonHint = resolveSeasonHint(media, factMappings, episodes[0])
    // A one-entry OVA usually has no season in its own title. Its immediate parent mapping
    // does: `One Punch Man OVA` belongs to the Season 1 parent, while Kaguya's OVA belongs
    // to the Season 2 parent. Preserve that fact separately from `seasonHint` so queries
    // remain broad, but the resolver cannot take an explicitly different-season OVA bundle.
    const extrasParent = !seasonHint ? extrasParentMedia(media) : null
    let extrasParentMappings = null
    if (extrasParent?.id) {
      try {
        extrasParentMappings = await getAniMappings(extrasParent.id)
      } catch (e) {
        debug('ani.zip parent mappings failed', extrasParent.id, e)
      }
    }
    // A later part ani.zip maps to no TVDB number reads its earlier part's mapping (grabTarget.js `priorPartPrequel`).
    const priorPart = priorPartPrequel(media, mappings)
    let priorPartMappings = null
    if (priorPart) {
      try {
        priorPartMappings = await getAniMappings(priorPart.id)
      } catch (e) {
        debug('ani.zip prior part mappings failed', priorPart.id, e)
      }
    }

    for (const nextEpisode of episodes) {
      targets.push(buildGrabTarget(media, {
        episode: nextEpisode,
        mappings,
        ...(laterSeason ? { factMappings: laterSeason } : {}),
        extrasParentMappings,
        priorPartMappings,
        perShow,
        settings,
        progress,
        latestAired,
        displayTitle: anilistClient.title(media),
        listStatus,
        resolveMedia,
        seasonHint,
        // An explicit run-level group wins: a multi-episode download locks to whatever the
        // first episode settled on, so the season does not arrive as a patchwork of groups.
        // Otherwise the unattended lock applies — never `perShow.preferredGroup`, which is
        // the group the user browses the modal with and has nothing to say about what runs
        // unattended.
        preferredGroup: opts.preferredGroup || perShow.autoGrabGroup,
        groupScope: 'autograb'
      }))
    }
  }

  // It does not depend on which entries this pass queued (`listLedger`).
  const { aliasOwnership } = await listLedger(entries.map((entry) => entry?.media))
  for (const target of targets) {
    target.aliasOwners = aliasOwnersFor(target.anilistId, target.rawSearchTitles.length ? target.rawSearchTitles : target.titles, aliasOwnership)
    // Other catalogs' names that name this work and no other (`addCatalogAliases`), after the ledger as the benchmark probe adds
    // them: matched and proven, never searched (`cascadeSearch` runs on `searchTargetOf`).
    addCatalogAliases(target)
  }
  // MyAnimeList's titles of each target's episode from the episode-title service, all at once and fail-open
  // (`addSourceEpisodeTitles`): an absent or slow service adds nothing and holds the pass up by its timeout at most.
  const episodeTitleSource = String(settings.episodeTitleSource || '').trim()
  if (episodeTitleSource) await Promise.all(targets.map((target) => addSourceEpisodeTitles(target, { baseUrl: episodeTitleSource })))

  return targets.sort((a, b) => {
    if (b.behind !== a.behind) return b.behind - a.behind
    if (a.anilistId !== b.anilistId) return a.anilistId - b.anilistId
    return a.nextEpisode - b.nextEpisode
  })
}
