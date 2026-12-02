/**
 * The torrent modal's target for one episode of one AniList entry: AutoGrab's own builder (`buildGrabTarget`), so the modal judges
 * a release against the target AutoGrab would. Only the group preference, its scope and the resolution are the modal's.
 *
 * What it reads from outside (ani.zip mappings, the user's list, the display title) comes in as arguments: the app passes its own
 * clients (`buildModalTarget`, torrentSearch.js), the web search (`web/`) the same requests made without the app's renderer.
 */
import { latestAiredEpisode } from './airing.js'
import { buildGrabTarget, priorPartPrequel } from './grabTarget.js'
import { extrasParentMedia, resolveSeasonHint, aniListKeyedMappings } from './episodeMapping.js'
import { laterSeasonMappings, hasOwnEpisodes } from './laterSeasonMappings.js'
import Debug from 'debug'

const debug = Debug('ui:seasonal:modalTarget')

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
 * @param {any} media an AniList media
 * @param {number} episode
 * @param {{ season?: number, absoluteEpisode?: number, resolution?: string }} options the extension handler's facts
 * @param {{ settings: import('../types.js').SeasonalSettings, aniMappings: (anilistId: number) => Promise<any>,
 *   listLedger: (fallbackMedia: any[]) => Promise<{ media: any[], aliasOwnership: any }>, displayTitle: string }} io
 *   `aniMappings`: ani.zip's answer for an AniList id (undefined when it failed); `listLedger`: the user's list (`listLedger`,
 *   workQueue.js); `displayTitle`: the title the app shows for the media.
 */
export async function buildModalTargetWith (media, episode, options, { settings, aniMappings, listLedger, displayTitle }) {
  const perShow = settings.perShow?.[media.id] || {}

  let mappings = null
  try {
    // Keyed as AniList numbers the entry, as the queue's (`aniListKeyedMappings`).
    mappings = aniListKeyedMappings(media, await aniMappings(media.id))
  } catch (e) {
    debug('ani.zip mappings failed', media.id, e)
  }
  // The user's list, which AutoGrab's queue reads the relations and the alias owners against too. A search
  // opened off the list still reads the media's own relation edges.
  const ledger = await listLedger([media])
  const ledgerById = new Map(ledger.media.filter((m) => m?.id).map((m) => [Number(m.id), m]))
  // A later season ani.zip has no record for, kept by AniDB in its first season's anime: that record read at the running number
  // (laterSeasonMappings.js; `PriPara 2nd Season` 21 = `PriPara` 59), for the AniDB episode, its date and titles (no TVDB season).
  // A record with no regular episode counts as none here: ani.zip asked by AniList id before AniDB is linked answers `episodes: {}`
  // (PriPara 2nd Season 21136 on the server), and the server's reader returns that stub (src/catalog/sources.mjs anizipFor).
  const laterSeason = hasOwnEpisodes(mappings) ? null : await laterSeasonMappings(media, { aniMappings, resolveMedia: (id) => ledgerById.get(Number(id)) || null })
  // The handler's `season` / `absoluteEpisode` are the same ani.zip row read raw; they stand in for the mappings only when
  // those failed to load, and then go through the episode-fact derivation (`targetEpisodeFacts`) instead of past it.
  const factMappings = laterSeason || mappings || handlerEpisodeMappings(options, episode)
  const seasonHint = resolveSeasonHint(media, factMappings, episode)
  const extrasParent = !seasonHint ? extrasParentMedia(media) : null
  let extrasParentMappings = null
  if (extrasParent?.id) {
    try {
      extrasParentMappings = await aniMappings(extrasParent.id)
    } catch (e) {
      debug('ani.zip parent mappings failed', extrasParent.id, e)
    }
  }
  // A later part ani.zip maps to no TVDB number reads its earlier part's mapping (grabTarget.js `priorPartPrequel`).
  const priorPart = priorPartPrequel(media, mappings)
  let priorPartMappings = null
  if (priorPart) {
    try {
      priorPartMappings = await aniMappings(priorPart.id)
    } catch (e) {
      debug('ani.zip prior part mappings failed', priorPart.id, e)
    }
  }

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
    displayTitle,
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
