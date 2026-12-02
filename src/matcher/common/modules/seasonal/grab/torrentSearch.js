/**
 * Built-in Nyaa torrent search for the torrent modal.
 * Same parse/resolve path as AutoGrab (baseline title OR + acceptCandidate + shared ranking).
 * Modal softens group preference into ranks (lists all groups); resolution is
 * left open here so the search modal can filter client-side by rssQuality.
 * AutoGrab hard-picks via `pick.js` / `acceptCandidate`.
 */
import { SEASONAL } from '@/modules/bridge.js'
import { getAniMappings } from '@/modules/anime/anime.js'
import { anilistClient } from '@/modules/providers/anilist/anilist.js'
import { getSeasonalSettings } from '../settings.js'
import { latestAiredEpisode, listLedger } from './workQueue.js'
import { buildGrabTarget, priorPartPrequel } from './grabTarget.js'
import { addCatalogAliases } from './catalogAliases.js'
import { addSourceEpisodeTitles } from './episodeTitleClient.js'
import { judgeModalResults } from './modalJudge.js'
import { releaseIndexNameOnlyAnswers } from './possiblyInaccurate.js'
import { nyaaLog } from './searchLog.js'
import { effectivePreferredGroup, lastGroupFor, lastLineFor } from './groupAffinity.js'
import { extrasParentMedia, pickEpisodeRules, resolveSeasonHint, aniListKeyedMappings } from './episodeMapping.js'
import { cascadeSearch, mergeByHash, DEFAULT_HOST_TIMEOUT_MS } from './cascadeSearch.js'
import { writable } from 'simple-store-svelte'
import Debug from 'debug'

const debug = Debug('ui:seasonal:torrentSearch')
const SEARCH_GAP_MS = 500
/** Stop further Nyaa queries once we have enough unique hits to rank. */
const EARLY_STOP_HITS = 20

/**
 * Meta from the last modal cascade — timeouts / timings for the torrent UI. `failedHosts`: the sources that answered with an error
 * (`sourceOutages` that did not time out), each counted as no rows; the list is shown with a notice naming them.
 * @type {import('simple-store-svelte').Writable<{
 *   timedOutHosts: string[],
 *   failedHosts: Array<{ host: string, error: string }>,
 *   timings: { host: string, ms: number, ok: boolean, timedOut?: boolean, count: number }[],
 *   hostTimeoutMs: number,
 *   at: number,
 *   extendedDone: boolean,
 *   extendedAvailable: boolean
 * }>}
 */
export const torrentSearchMeta = writable({
  timedOutHosts: [],
  failedHosts: [],
  timings: [],
  hostTimeoutMs: DEFAULT_HOST_TIMEOUT_MS,
  at: 0,
  extendedDone: false,
  extendedAvailable: false
})

/**
 * Early results, published the moment the fast hosts land.
 *
 * The modal used to render nothing until every host had answered, which made every
 * search feel like its slowest one: SeaDex and AnimeTosho each reply in
 * 50–450ms, while the Nyaa ladder measured 2.5–10s. Those fast rows are usually most of
 * what the user wants, and they were sitting behind a spinner the whole time.
 *
 * The modal subscribes and renders `results` immediately, then replaces them when the
 * search resolves normally. `token` identifies the search so a stale phase from a
 * previous query cannot paint over a newer one.
 *
 * @type {import('simple-store-svelte').Writable<{
 *   token: number,
 *   phase: number,
 *   of: number,
 *   done: boolean,
 *   hosts: string[],
 *   pending: string[],
 *   results: any[]
 * } | null>}
 */
export const torrentSearchPhase = writable(null)

/** Monotonic id so a late phase-1 from an abandoned search is ignored. */
let searchToken = 0

/**
 * Extended search — a top-up over the results already on screen, not a second full run.
 *
 * The first search exhausted the hosts and the entire Nyaa ladder; re-asking them costs
 * seconds and returns the same rows. So this only queries what has something new to say:
 * the hosts that *timed out* first time round, with a longer wait. The extended mirrors
 * (TsukiHime, Torrentio) are no longer asked at all.
 *
 * @param {import('../../../../extensions').TorrentQuery} options
 * @returns {Promise<import('../../../../extensions').TorrentResult[]>}
 */
export async function searchExtendedTorrentResults (options) {
  // Whatever failed to answer last time is worth one more ask; everything else is not.
  const retryHosts = (torrentSearchMeta.value?.timedOutHosts || []).filter(Boolean)
  return searchNyaaTorrentResults({ ...options, extendedOnly: true, retryHosts })
}

/**
 * The extension handler's per-episode ani.zip facts (`season`, `absoluteEpisode`) as a
 * one-row mapping, for when the modal's own mappings lookup failed. Null without either.
 *
 * @param {{ season?: number, absoluteEpisode?: number } | undefined} options
 * @param {number} episode
 */
function handlerEpisodeMappings (options, episode) {
  const season = Number(options?.season)
  const absolute = Number(options?.absoluteEpisode)
  const row = {
    ...(Number.isFinite(season) && season > 0 ? { seasonNumber: season } : {}),
    ...(Number.isFinite(absolute) && absolute > 0 ? { absoluteEpisodeNumber: absolute } : {})
  }
  return Object.keys(row).length ? { episodes: { [episode]: row } } : null
}

/**
 * The torrent modal's target for one episode of one AniList entry: AutoGrab's own builder (`buildGrabTarget`), so the
 * modal judges a release against the target AutoGrab would. Only the group preference, its scope and the resolution are
 * the modal's.
 *
 * @param {any} media an AniList media
 * @param {number} episode
 * @param {{ season?: number, absoluteEpisode?: number, resolution?: string }} [options] the extension handler's facts
 */
export async function buildModalTarget (media, episode, options = {}) {
  const settings = getSeasonalSettings()
  const perShow = settings.perShow?.[media.id] || {}

  let mappings = null
  try {
    // Keyed as AniList numbers the entry, as the queue's (`aniListKeyedMappings`).
    mappings = aniListKeyedMappings(media, await getAniMappings(media.id))
  } catch (e) {
    debug('ani.zip mappings failed', media.id, e)
  }
  // The handler's `season` / `absoluteEpisode` are the same ani.zip row read raw; they stand in for the mappings only when
  // those failed to load, and then go through the episode-fact derivation (`targetEpisodeFacts`) instead of past it.
  const factMappings = mappings || handlerEpisodeMappings(options, episode)
  const seasonHint = resolveSeasonHint(media, factMappings, episode)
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
  // The user's list, which AutoGrab's queue reads the relations and the alias owners against too. A search
  // opened off the list still reads the media's own relation edges.
  const ledger = await listLedger([media])
  const ledgerById = new Map(ledger.media.filter((m) => m?.id).map((m) => [Number(m.id), m]))

  const target = buildGrabTarget(media, {
    episode,
    mappings,
    factMappings,
    extrasParentMappings,
    priorPartMappings,
    perShow,
    settings,
    progress: Math.max(0, episode - 1),
    // The episode the user opened has aired whatever AniList's schedule says: a list or a schedule
    // that lags does not make a series read as a single-installment work.
    latestAired: Math.max(latestAiredEpisode(media), episode),
    displayTitle: anilistClient.title(media),
    listStatus: media.mediaListEntry?.status,
    resolveMedia: (id) => ledgerById.get(Number(id)) || null,
    seasonHint,
    aliasOwnership: ledger.aliasOwnership,
    preferredGroup: perShow.preferredGroup,
    // Manual search reads the browsing preference; unattended runs read their own. Stated so
    // `acceptCandidate` and `groupLadder`, which serve both, know which one applies.
    groupScope: 'modal',
    resolution: options.resolution || settings.resolution
  })
  return { target, settings, perShow, mappings }
}

/**
 * @param {import('../../../../extensions').TorrentQuery & { extendedOnly?: boolean, retryHosts?: string[] }} options
 * @returns {Promise<import('../../../../extensions').TorrentResult[]>}
 */
export async function searchNyaaTorrentResults (options) {
  const media = options?.media
  const episode = Number(options?.episode)
  const extendedOnly = !!options?.extendedOnly
  if (!media?.id || !Number.isFinite(episode) || episode < 1) {
    nyaaLog('abort', { reason: 'bad_input', mediaId: media?.id, episode: options?.episode })
    return []
  }

  // Claim the search before asynchronous mapping lookups. An older lookup or host
  // response must not publish metadata for a newer modal search.
  const token = ++searchToken

  const { target, settings, perShow } = await buildModalTarget(media, episode, options)
  const { titles, searchQueries, searchPriority, mappingTitles } = target

  nyaaLog(extendedOnly ? 'extended_start' : 'start', {
    mediaId: media.id,
    displayTitle: target.displayTitle,
    episode,
    extendedOnly,
    season: target.seasonHint ?? null,
    absoluteEpisode: target.absoluteEpisode ?? null,
    anidbAid: target.anidbAid ?? null,
    anidbEid: target.anidbEid ?? null,
    resolution: target.resolution || '(any)',
    epRules: pickEpisodeRules(perShow),
    mappingTitles,
    perShow: {
      preferredGroup: perShow.preferredGroup || null,
      enabled: perShow.enabled !== false,
      episodeNumbering: perShow.episodeNumbering || null,
      episodeOffset: perShow.episodeOffset ?? null,
      titleOverrides: perShow.titleOverrides || null
    },
    settings: {
      trustedFirst: settings.trustedFirst !== false,
      allowRemake: !!settings.allowRemake,
      groups: settings.groups || [],
      resolution: settings.resolution || ''
    },
    searchPriority,
    titles,
    searchQueries
  })

  if (!titles.length && !searchQueries.length && !target.anidbEid && !target.anilistId) {
    nyaaLog('abort', { reason: 'no_latin_titles', mediaId: media.id, rawTitles: media?.title })
    return []
  }

  const hostTimeoutMs = Math.max(1000, Number(settings?.hostTimeoutMs) || DEFAULT_HOST_TIMEOUT_MS)
  if (!extendedOnly && token === searchToken) {
    torrentSearchMeta.value = {
      timedOutHosts: [],
      failedHosts: [],
      timings: [],
      hostTimeoutMs,
      at: 0,
      extendedDone: false,
      // Known once the search resolves: an extended search only retries hosts that timed out.
      extendedAvailable: false
    }
  }
  const usenetOn = !!settings.usenet?.enabled
  // What AutoGrab's last walk for this episode refused only for lack of proof: shown in the
  // "Possibly inaccurate" section, never ranked. A bridge without the call has no record.
  const unproven = await Promise.resolve(SEASONAL.possiblyInaccurate?.({ anilistId: media.id, episode })).catch(() => []) || []

  // Judge + rank + map, shared by both phases. Phase 1 renders the fast hosts alone and
  // phase 2 re-runs over the full pool, so the two lists are produced by identical code —
  // a partial list that ranked by different rules would reorder under the user mid-read.
  /** @param {import('./types.js').NyaaItem[]} sourceItems */
  // Other catalogs' names that name this work and no other (`addCatalogAliases`): matched, never searched.
  addCatalogAliases(target)
  // MyAnimeList's titles of the episode, fail-open (`addSourceEpisodeTitles`): an absent or slow service adds nothing.
  if (String(settings.episodeTitleSource || '').trim()) await addSourceEpisodeTitles(target, { baseUrl: String(settings.episodeTitleSource).trim() })
  const buildResults = (sourceItems) => judgeModalResults(sourceItems, target, settings, {
    usenetOn,
    // The two group signals kept apart: what the user last actually took ranks above
    // SeaDex, what they pinned ranks below it. Flattening them here is what made the
    // comparator unable to tell a decision from a standing wish.
    lastPlayedGroup: lastGroupFor(media.id)?.group || '',
    // And the line it was taken in, so the list's order inside that group is AutoGrab's (`releaseLine.js`).
    lastPlayedLine: lastLineFor(media.id),
    preferredGroup: perShow.preferredGroup || '',
    logContext: { mediaId: media.id, episode },
    unproven
  })

  // Claimed before the cascade starts so a phase from an abandoned search is discarded
  // rather than painted over the current one.
  if (!extendedOnly && token === searchToken) torrentSearchPhase.value = null

  const cascade = await cascadeSearch(target, settings, {
    debug: true,
    modal: true,
    hostTimeoutMs,
    extendedOnly,
    retryHosts: options?.retryHosts,
    // Extended is its own user-initiated pass, so it stays single-phase — the user
    // already has a full list on screen and is waiting for a specific addition.
    onPhase: extendedOnly
      ? undefined
      : async ({ phase, of, hosts, pending, items: partial }) => {
          if (token !== searchToken) return
          try {
            const results = await buildResults(partial)
            if (token !== searchToken) return
            torrentSearchPhase.value = { token, phase, of, done: false, hosts, pending, results }
            nyaaLog('phase', { phase, of, hosts, pending, rows: partial.length, results: results.length })
          } catch (e) {
            debug('phase 1 build failed', e)
          }
        }
  })
  /** Keep NZB hits even when Usenet is off — UI folds them under an expandable notice. */
  /** @type {import('./types.js').NyaaItem[]} */
  let items = cascade.items || []
  const timedOutHosts = cascade.debug?.timedOutHosts || []
  const failedHosts = (cascade.sourceOutages || []).filter((o) => o?.host && !o.timedOut && !timedOutHosts.includes(o.host))
    .map((o) => ({ host: String(o.host), error: String(o.error || 'failed') }))
  if (token === searchToken) {
    torrentSearchMeta.value = {
      ...torrentSearchMeta.value,
      timedOutHosts: extendedOnly
        ? [...new Set([...(torrentSearchMeta.value.timedOutHosts || []), ...timedOutHosts])]
        : timedOutHosts,
      failedHosts: extendedOnly
        ? [...(torrentSearchMeta.value.failedHosts || []).filter((f) => !failedHosts.some((g) => g.host === f.host)), ...failedHosts]
        : failedHosts,
      timings: extendedOnly
        ? [...(torrentSearchMeta.value.timings || []), ...(cascade.debug?.timings || [])]
        : (cascade.debug?.timings || []),
      hostTimeoutMs: cascade.debug?.hostTimeoutMs || hostTimeoutMs,
      at: Date.now(),
      extendedDone: extendedOnly || torrentSearchMeta.value.extendedDone,
      extendedAvailable: extendedOnly ? !!torrentSearchMeta.value.extendedAvailable : timedOutHosts.length > 0
    }
  }
  nyaaLog(extendedOnly ? 'extended_cascade' : 'cascade', {
    itemCount: items.length,
    nzbCount: items.filter((i) => i.kind === 'nzb').length,
    usenetOn,
    hostTimeoutMs,
    timedOutHosts,
    timings: cascade.debug?.timings,
    debug: cascade.debug,
    sample: items.slice(0, 8).map((i) => ({ title: i.title, host: i.host, kind: i.kind }))
  })

  // Cascade returned nothing at all — usually every host timed out rather than the
  // index being empty. Retry the same query ladder serially, on the same tracker
  // scope the cascade uses, so a slow Nyaa does not read as "no results".
  let fallbackQueries = []
  if (!items.length && !extendedOnly) {
    const { buildSearchQueries } = await import('./searchQueries.js')
    const { classifyNsfwMode } = await import('./nsfwHosts.js')
    const querySpecs = buildSearchQueries(target, settings, {
      maxTitles: 10,
      includeHybrid: true
    })
    // Prefer genre-Hentai → sukebei; bare isAdult alone is Redo-of-Healer class on Nyaa.
    const mode = classifyNsfwMode(
      { isAdult: !!media.isAdult, genres: media.genres || target.mediaGenres || [] },
      { adult: settings.adult || 'none' }
    )
    // nyaa.si answers (retried with backoff in the client); no mirror ever stands in for it.
    const trackerOpts = mode === 'hentai'
      ? { trustedOnly: false, domain: 'sukebei.nyaa.si', category: '1_1' }
      : { trustedOnly: false, domain: 'nyaa.si', category: '1_2' }
    fallbackQueries = querySpecs.map((s) => s.q)
    nyaaLog('queries_fallback', querySpecs.map((s) => ({ q: s.q, role: s.role, wave: s.wave })))
    for (let i = 0; i < querySpecs.length; i++) {
      const res = await SEASONAL.searchNyaa(querySpecs[i].q, trackerOpts)
      // A search that failed after the client's retries ends the fallback: every further
      // query would retry a nyaa that is already failing.
      if (!Array.isArray(res) && res?.ok === false) {
        nyaaLog('queries_fallback_failed', { q: querySpecs[i].q, error: res.error || null })
        break
      }
      const hit = Array.isArray(res) ? res : res?.items
      if (hit?.length) items = mergeByHash(items, hit)
      if (items.length >= EARLY_STOP_HITS) break
      if (i < querySpecs.length - 1) {
        await new Promise((r) => setTimeout(r, SEARCH_GAP_MS))
      }
    }
  }

  if (!items.length) {
    nyaaLog('empty', {
      reason: 'no_rss_hits',
      mediaId: media.id,
      episode,
      triedQueries: fallbackQueries
    })
    // The search found nothing, but AutoGrab's walk (or the index, by name) may have: the
    // "Possibly inaccurate" section stands on those records alone, which is the case it exists for.
    return unproven.length || releaseIndexNameOnlyAnswers(target).length ? buildResults([]) : []
  }

  nyaaLog('candidates', {
    unique: items.length,
    sample: items.slice(0, 8).map((i) => ({
      title: i.title,
      seeders: i.seeders,
      trusted: !!i.trusted,
      remake: !!i.remake
    }))
  })

  return buildResults(items)
}
