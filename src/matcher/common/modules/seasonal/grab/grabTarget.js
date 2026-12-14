/**
 * The grab target: what a release is judged against. One builder for both pickers, AutoGrab's queue (`workQueue.js`)
 * and the search modal (`torrentSearch.js`). Its own module, clear of the renderer, so a probe and a selftest can
 * build the target the app builds.
 */
import { anidbEidFromMappings } from '@/modules/anime/anidbEid.js'
import { isAiringOrJustFinished, episodeAiredAt } from './airing.js'
import { collectTitleSources, expandTitleVariants, titlesFromAniMappings, localeTitleKeys, nativeTitlesFor, withSearchReading, closingXReadsDiffer } from './titleNormalize.js'
import {
  pickEpisodeRules,
  priorPartOffset,
  resolveExtrasParentSeasonHint,
  resolveSeasonHint,
  resolveTvSlotEpisodeForTarget,
  targetEpisodeFacts,
  subSeriesPriorEpisodes, runNames,
  parentSpecialEpisodeTitles,
  parentSpecialSlot,
  extrasParentAnidbAid,
  longEntryTvdbSlot
} from './episodeMapping.js'
import { oversizeIdentityFromMedia } from './pick.js'
import { aliasOwnersFor, seasonPartPriorEpisodes } from './aliasOwnership.js'
import { benchmarkRelatedTitleSnapshot, keyCatalogSeason } from './benchmarkVerifier.js'

/**
 * Preserve only literal anime-relation identities on a grab target: the direct relations, and apart from them
 * (`sequelChain`) the serial sequels of a direct serial sequel the list resolves. The benchmark's own builder
 * (`benchmarkRelatedTitleSnapshot`), less its `nodeType` record: a relation id or format alone cannot tell a franchise
 * head from a separately catalogued work, so a node without titles contributes nothing.
 *
 * @param {import('@/modules/providers/anilist/al.d.ts').Media} media
 * @param {(id: number) => any} resolveMedia
 */
const relationEvidence = (media, resolveMedia) => Object.fromEntries(Object.entries(benchmarkRelatedTitleSnapshot(media, resolveMedia))
  .map(([field, relations]) => [field, relations.map(({ nodeType, ...relation }) => relation)]))

/**
 * One show's grab target for one episode. AutoGrab's queue builds through here, and so does the search modal
 * (`torrentSearch.js`): both judge a release with the same resolver and accept filter, and a second builder drifted.
 * The modal's copy said `latestAired: episode`, which the resolver reads as "a single-installment work" on every
 * episode-1 search, and it left out the catalog's literal titles, the relations and the alias owners the resolver
 * tells sibling works apart with. Measured on 9164647d's recorded pools, that is the modal listing releases AutoGrab refuses.
 *
 * What is the caller's own: the group preference and its scope, the resolution, and the context it reads the list with.
 *
 * @param {import('@/modules/providers/anilist/al.d.ts').Media} media
 * @param {{
 *   episode: number,
 *   mappings?: any,
 *   factMappings?: any,
 *   extrasParentMappings?: any,
 *   priorPartMappings?: any,
 *   perShow?: Record<string, any>,
 *   settings: import('../types.js').SeasonalSettings,
 *   progress: number,
 *   latestAired: number,
 *   displayTitle?: string,
 *   listStatus?: string,
 *   resolveMedia?: (id: number) => any,
 *   seasonHint?: number | null,
 *   aliasOwnership?: any,
 *   groupScope: 'autograb' | 'modal',
 *   preferredGroup?: string,
 *   resolution?: string
 * }} ctx `latestAired` is the newest aired episode (`latestAiredEpisode`) and `displayTitle` the user's title language
 *   (`anilistClient.title`), both read in the renderer this module stays clear of; `factMappings` stands in for `mappings` in the episode facts alone (the modal's handler row when ani.zip failed);
 *   `seasonHint` is the show's season where the caller read it at another episode (AutoGrab's first queued one);
 *   `aliasOwnership` the list ledger (`listAliasOwnershipIndex`), else the caller sets `aliasOwners` itself.
 * @returns {import('./types.js').GrabTarget}
 */
/**
 * The regular episodes the entry's own AniDB anime counts (ani.zip `episodeCount`, its numbered episode keys), when the record is
 * that entry's (its AniList id, or none) and counts more than AniList's finished count; else null.
 */
function anidbEpisodesBeyond (mappings, media) {
  const own = Number(media?.episodes)
  const linked = mappings?.mappings?.anilist_id
  if (!(own > 0) || (linked != null && Number(linked) !== Number(media?.id)) || mappings?.mappings?.anidb_id == null) return null
  const count = Number(mappings?.episodeCount) || Object.keys(mappings?.episodes || {}).filter((key) => /^\d+$/.test(key)).length
  return count > own ? count : null
}

/**
 * ani.zip's absolute count of the entry's episodes, as { absolute: [key, airdate] }, where it differs from AniList's keys for some
 * episode; else null. A raw named by its broadcast date and count (`[Pandoratv-raws] Doraemon (2005) 2005.04.22 - (2)`, key 1) is read
 * through it (episodeFromName.js `airDateCountEpisode`; owner's answer of 21 Nov 19:42, weekend item p5-5-12-doraemon).
 * @param {any} mappings
 * @returns {Record<string, [number, string]> | null}
 */
function airDateCountKeys (mappings) {
  const out = {}
  let shifted = false
  for (const [key, row] of Object.entries(mappings?.episodes || {})) {
    const abs = Number(row?.absoluteEpisodeNumber)
    const day = /^\d{4}-\d{2}-\d{2}/.exec(String(row?.airdate || ''))?.[0]
    if (!/^\d+$/.test(key) || !(abs > 0) || !day) continue
    if (abs !== Number(key)) shifted = true
    out[abs] = [Number(key), day]
  }
  return shifted ? out : null
}

/**
 * The one serial prequel whose ani.zip mapping a later part of its season may number on from (`priorPartTvdbSlot`), when the entry's
 * own record maps it to no TVDB series: its AniList node ({ id, episodes }), else null. Callers fetch that prequel's mapping as
 * `priorPartMappings` (round 23, coordinator 2026-11-11).
 * @param {any} media @param {any} mappings the entry's own ani.zip record
 */
export function priorPartPrequel (media, mappings) {
  if (mappings?.mappings?.thetvdb_id != null) return null
  const serial = new Set(['TV', 'TV_SHORT', 'ONA'])
  const prequels = (media?.relations?.edges || []).filter((edge) => edge?.relationType === 'PREQUEL' && edge?.node?.type !== 'MANGA' &&
    serial.has(edge?.node?.format))
  const node = prequels.length === 1 ? prequels[0].node : null
  return node?.id && Number(node.episodes) > 0 ? { id: Number(node.id), episodes: Number(node.episodes) } : null
}

/**
 * TVDB's slot of a later part's episode that ani.zip leaves unmapped, from its earlier part's mapping (round 23, coordinator
 * 2026-11-11): the prequel's every episode in one TVDB season, numbered in order and ending at its last (`TIGER & BUNNY 2` = S2E1..13),
 * puts the later part's key n at that season's last + n (`TIGER & BUNNY 2 Part 2` key 1 = S2E14; `Kengan Ashura Season 2 Part 2` key 1
 * = S2E13, after Season 2's S2E1..12). The caller checks the two are one season's parts (`seasonPartPriorEpisodes`). Null otherwise.
 * @returns {{ season: number, episode: number } | null}
 */
function priorPartTvdbSlot (media, mappings, priorPartMappings, episode) {
  const prequel = priorPartMappings ? priorPartPrequel(media, mappings) : null
  if (!prequel || !(Number(episode) >= 1) || (Number(media?.episodes) > 0 && Number(episode) > Number(media.episodes))) return null
  const linked = priorPartMappings?.mappings?.anilist_id
  if (linked != null && Number(linked) !== prequel.id) return null
  const count = prequel.episodes
  const rows = Array.from({ length: count }, (_, i) => priorPartMappings?.episodes?.[i + 1] || priorPartMappings?.episodes?.[String(i + 1)])
  const season = Number(rows[count - 1]?.seasonNumber)
  const last = Number(rows[count - 1]?.episodeNumber)
  if (!(season >= 1) || !(last >= count)) return null
  if (!rows.every((row, i) => Number(row?.seasonNumber) === season && Number(row?.episodeNumber) === last - count + 1 + i)) return null
  return { season, episode: last + Number(episode) }
}

export function buildGrabTarget (media, ctx) {
  const { episode: nextEpisode, mappings = null, extrasParentMappings = null, perShow = {}, settings, progress, resolveMedia } = ctx
  const { latestAired } = ctx
  const epRules = pickEpisodeRules(perShow)
  const mappingTitles = titlesFromAniMappings(mappings)
  const seasonHint = ctx.seasonHint !== undefined ? ctx.seasonHint : resolveSeasonHint(media, mappings, nextEpisode)
  const extrasParentSeasonHint = resolveExtrasParentSeasonHint(media, extrasParentMappings)
  const titleSources = () => collectTitleSources(media, perShow, {
    mappingTitles,
    localeTitleKeys: localeTitleKeys(mappings)
  })
  const { searchPriority, matchTitles } = titleSources()
  const { titles } = expandTitleVariants(matchTitles, {
    forSearch: searchPriority,
    seasonHint: seasonHint || undefined
  })
  // What the searches ask with keeps the reading the texts were recorded under (titleNormalize.js `withSearchReading`): the query
  // stems, and the title list where it differs from the match titles (`searchTitles`, read through catalogAliases.js `searchTargetOf`).
  // The season too: `Speed Racer X` read as a tenth season put `S10E01` and `10th Season` in the recorded texts. Only a title with a
  // lone `X` reads two ways (`closingXReadsDiffer`); every other target is built once, as before.
  const twoReadings = closingXReadsDiffer([media.title?.romaji, media.title?.english, media.title?.userPreferred, ...(media.synonyms || []), ...matchTitles, ...searchPriority, ...mappingTitles])
  // The title sources are read under it too (`samurai X 1997`, where the match titles now read `samurai x 1997`); the catalog titles the
  // searches start from (`searchPriority`) came out the same under both readings for all 5,440 probed targets, so they are not carried twice.
  const searchSources = twoReadings ? withSearchReading(titleSources) : { searchPriority, matchTitles }
  // The caller's season (`ctx.seasonHint`) stands unless the search reading states another one for this episode.
  const readSeason = twoReadings ? withSearchReading(() => resolveSeasonHint(media, mappings, nextEpisode)) : null
  const searchSeason = twoReadings && readSeason !== resolveSeasonHint(media, mappings, nextEpisode) ? readSeason : seasonHint
  const searched = twoReadings
    ? withSearchReading(() => expandTitleVariants(searchSources.matchTitles, { forSearch: searchSources.searchPriority, seasonHint: searchSeason || undefined }))
    : expandTitleVariants(matchTitles, { forSearch: searchPriority, seasonHint: seasonHint || undefined })
  const searchQueries = searched.searchQueries
  const searchTitles = !twoReadings || JSON.stringify(searched.titles) === JSON.stringify(titles) ? null : searched.titles
  const cover = media.coverImage?.extraLarge || media.coverImage?.large || ''
  const displayTitle = ctx.displayTitle
    || media.title?.romaji
    || media.title?.english
    || media.title?.userPreferred
    || searchPriority[0]
    || String(media.id)
  const behind = Math.max(0, latestAired - progress)
  // The catalog's literal titles (the target's `rawSearchTitles`, and the oversized tier's identity gate
  // `listingVerified`): the expanded `titles` hold parent-series search stems that cannot prove a
  // release is this entry, and an alias another list entry also owns proves only the shared spelling.
  const oversizeIdentity = oversizeIdentityFromMedia(media, mappings)
  const mediaTitles = [
    media.title?.romaji,
    media.title?.english,
    media.title?.userPreferred,
    ...(media.synonyms || [])
  ].filter(Boolean)
  const { priorPartEpisodes, priorChainComplete } = priorPartOffset(media, {
    resolveMedia,
    titles: mediaTitles
  })
  const { seasonHint: epSeasonHint, absoluteEpisode, mappedEpisode, absoluteEpisodePrior, chainEpisodes, episodeAirDate, followingAirDate, startAirDate, mappedSeason, sceneNumbering, episodeTitles, weeklyRelease } = targetEpisodeFacts(media, ctx.factMappings ?? mappings, nextEpisode, {
    titles: mediaTitles,
    priorPartEpisodes,
    priorChainComplete,
    seasonHint
  })
  const subSeries = !(ctx.factMappings ?? mappings)?.episodes?.[nextEpisode] && Number.isInteger(Number(nextEpisode)) ? subSeriesPriorEpisodes(media, { resolveMedia }) : null
  const subSeriesEpisodes = subSeries > 0 && subSeries !== Number(chainEpisodes) && subSeries !== Number(absoluteEpisode) - Number(nextEpisode) ? subSeries : null
  // The numbering the searches ask with, where the search reading gives another (`searchNumbering`, read through `searchTargetOf`):
  // the season, and the episode's other numbers (`Saber Marionette J to X` episode 1 was also asked as 32, counted on from its prequels).
  const searchNumbering = {}
  if (twoReadings) {
    const read = withSearchReading(() => {
      const prior = priorPartOffset(media, { resolveMedia, titles: mediaTitles })
      return targetEpisodeFacts(media, ctx.factMappings ?? mappings, nextEpisode, {
        titles: mediaTitles, priorPartEpisodes: prior.priorPartEpisodes, priorChainComplete: prior.priorChainComplete, seasonHint: searchSeason
      })
    })
    const own = { seasonHint: epSeasonHint, absoluteEpisode, mappedEpisode, absoluteEpisodePrior, chainEpisodes, mappedSeason, sceneNumbering }
    for (const key of Object.keys(own)) {
      if (JSON.stringify(read[key] ?? null) !== JSON.stringify(own[key] ?? null)) searchNumbering[key] = read[key] ?? null
    }
  }
  const tvSlotEpisode = resolveTvSlotEpisodeForTarget({
    titles: mediaTitles,
    format: media.format,
    episodes: media.episodes
  })
  // A later season read through its first season's record (laterSeasonMappings.js) takes that record's AniDB anime and episode
  // (also over its own empty ani.zip stub, which holds no AniDB id).
  const idMappings = ctx.factMappings?.laterSeasonOf ? ctx.factMappings : mappings
  const anidbAid = idMappings?.mappings?.anidb_id != null ? Number(idMappings.mappings.anidb_id) : undefined
  const anidbEid = anidbEidFromMappings(idMappings, nextEpisode) ?? undefined

  /** @type {import('./types.js').GrabTarget} */
  const target = {
    anilistId: media.id,
    idMal: media.idMal,
    titles,
    ...(searchTitles ? { searchTitles } : {}),
    ...(Object.keys(searchNumbering).length ? { searchNumbering } : {}),
    searchQueries,
    // The catalog titles the searches start from, as the benchmark probe sets them (the baseline search's own
    // catalog titles read them).
    searchPriority,
    mappingTitles,
    progress,
    nextEpisode,
    latestAired,
    behind,
    preferredGroup: ctx.preferredGroup,
    // Says which of the two stored preferences applies downstream. `acceptCandidate` and
    // `groupLadder` are reached from both missions and cannot tell them apart otherwise.
    groupScope: ctx.groupScope,
    // Release identity follows the premiere, not the catalog's seasonal bucket.
    year: Number(media.startDate?.year) || Number(media.seasonYear) || undefined,
    // Scales AutoGrab size bands (24-min TV ceilings) to this entry's runtime.
    duration: Number(media.duration) > 0 ? Number(media.duration) : undefined,
    format: media.format || undefined,
    // How many episodes this entry itself holds. `latestAired` stands in for it while a
    // work is still airing, but a multi-episode film "Part" needs the declared count to
    // work out where its episodes sit inside a complete-run pack.
    episodes: Number(media.episodes) > 0 ? Number(media.episodes) : undefined,
    enabled: perShow.enabled !== false,
    resolution: ctx.resolution ?? settings.resolution,
    cover,
    displayTitle,
    // The primary romaji and English titles, as the benchmark probe sets them: the verifier reads them as the target's
    // own primary names (`displayTitle` follows the user's title language).
    title: media.title?.romaji || undefined,
    english: media.title?.english || undefined,
    mappedEpisode: mappedEpisode ?? undefined,
    // The TVDB season and episode of a key of a long single entry, past TVDB's first season (`longEntryTvdbSlot`: Inuyasha's key 41 is
    // `S02E14`): a file stating that slot names this key (benchmarkVerifier `tvdbSlotLine`). Absent elsewhere.
    tvdbSlot: longEntryTvdbSlot(ctx.factMappings ?? mappings, nextEpisode) ?? undefined,
    absoluteEpisode: absoluteEpisode ?? undefined,
    absoluteEpisodePrior: absoluteEpisodePrior ?? undefined,
    // AniList's serial chain count before the entry, where known whole: what a number counted on names.
    chainEpisodes: chainEpisodes ?? undefined,
    // The count of the entry's nearest sub-series before it (`subSeriesPriorEpisodes`), where the catalogue maps no row of the key and
    // that count is another than the whole chain's: a second number counted on (`Steel Ball Run - 08` for the 2nd & 3rd STAGE's key 7).
    // The catalogue's own numbering decides wherever it has a row; the verifier takes the number only in the key's own week.
    subSeriesEpisodes: subSeriesEpisodes ?? undefined,
    // The name of the run the entry continues, for its running-number search (searchQueries.js `runningNumberQueries`).
    runNames: (Number(chainEpisodes) > 0 || subSeriesEpisodes > 0 ? runNames(media) : null) ?? undefined,
    tvSlotEpisode: tvSlotEpisode ?? undefined,
    seasonHint: epSeasonHint ?? undefined,
    extrasParentSeasonHint: extrasParentSeasonHint ?? undefined,
    anidbAid: Number.isFinite(anidbAid) ? anidbAid : undefined,
    anidbEid: anidbEid != null ? anidbEid : undefined,
    // The regular episodes the entry's own AniDB anime counts, only where that is more than AniList's count for the entry (AniDB files
    // a franchise numbered on across AniList's seasons as one anime: Ling Jian Zun, AniList 30, AniDB 14639 660): a pack running
    // through that count is the AniDB anime's own whole run (benchmarkVerifier `anidbRunHolds`). Absent elsewhere, so no other
    // target changes.
    anidbEpisodes: anidbEpisodesBeyond(mappings, media) ?? undefined,
    // ani.zip's absolute count with each key's air day, where it differs from AniList's keys: a raw named `<date> - (<count>)`.
    airDateCounts: airDateCountKeys(mappings) ?? undefined,
    // An extra AniDB files under its parent: the parent's id, which AnimeTosho's parent route asks (`extrasParentAnidbAid`).
    extrasParentAnidbAid: extrasParentAnidbAid(media, mappings, extrasParentMappings) ?? undefined,
    // Drives the trusted-uploader requirement: it is a rule about unattended grabbing
    // of currently-airing shows, not about every release the app can reach.
    airing: isAiringOrJustFinished(media),
    // When this episode aired in Japan — the clock the group ladder escalates against.
    // Absent for anything AniList has no schedule node for, which the ladder reads as
    // "no timing", not as "aired long ago".
    airedAt: episodeAiredAt(media, nextEpisode) ?? undefined,
    // When this episode aired (ani.zip) and when the entry premiered (AniList): a release
    // published clearly before either cannot be it (`benchmarkVerifier`).
    episodeAirDate: episodeAirDate ?? undefined,
    // When the episode after it aired: a number stated in the days right after a long gap
    // may be the group's name for that newer episode (`benchmarkVerifier`).
    followingAirDate: followingAirDate ?? undefined,
    startAirDate: startAirDate ?? undefined,
    // TVDB's numbering of this episode when it runs behind AniList's (an `Episode 0`
    // AniList counts): `- 12` may then be TVDB's name for the next episode.
    // The TVDB season of `mappedEpisode`: a pack in that season numbering below it holds earlier entries.
    mappedSeason: mappedSeason ?? undefined,
    sceneNumbering: sceneNumbering ?? undefined,
    // Its ani.zip title and those around it: a line spelling another names that episode. An extra ani.zip files under no AniDB work
    // of its own reads them off the parent's AniDB special it is (`parentSpecialEpisodeTitles`).
    episodeTitles: episodeTitles ?? parentSpecialEpisodeTitles(media, mappings, extrasParentMappings, nextEpisode) ?? undefined,
    // Where TVDB files the extra among its parent's specials, and the parent's season 0 there (`parentSpecialSlot`).
    parentSpecialSlot: parentSpecialSlot(media, mappings, extrasParentMappings, nextEpisode) ?? undefined,
    // The numbers a weekly release of it may state and until when it goes out (the airing fingerprint).
    weeklyRelease: weeklyRelease ?? undefined,
    nativeTitles: nativeTitlesFor(media, mappings, nextEpisode),
    ...relationEvidence(media, resolveMedia),
    // The catalog's literal titles, exactly as the benchmark probe builds them: every verifier rule that reads
    // `rawSearchTitles` (own titles, catalog seasons, generated aliases told apart) then judges what was measured.
    rawSearchTitles: oversizeIdentity ? oversizeIdentity.rawSearchTitles.slice() : [],
    oversizeIdentity,
    mediaIsAdult: !!media.isAdult,
    mediaGenres: Array.isArray(media.genres) ? media.genres.slice() : undefined,
    listStatus: ctx.listStatus || undefined,
    ...epRules
  }
  if (ctx.aliasOwnership) target.aliasOwners = aliasOwnersFor(target.anilistId, target.rawSearchTitles.length ? target.rawSearchTitles : target.titles, ctx.aliasOwnership)
  // R669-3: When an extra has no anime relations (`relatedTitles.length === 0`) but links a `PARENT` source
  // `MANGA`/`NOVEL` (e.g. `PuriGorota` -> `PARENT:MANGA:Nodame Cantabile`), retain its parent source titles
  // so BD-BOX packs of the parent source's anime adaptation can be searched and verified by exact own-title file proof.
  if (!(target.relatedTitles || []).length) {
    const parentSourceTitles = [...new Set((media.relations?.edges || [])
      .filter((e) => String(e?.relationType || '').toUpperCase() === 'PARENT' && ['MANGA', 'NOVEL'].includes(String(e?.node?.type || e?.node?.format || '').toUpperCase()))
      .flatMap((e) => [e?.node?.title?.romaji, e?.node?.title?.english].filter((t) => typeof t === 'string' && t.trim().length >= 6)))]
    if (parentSourceTitles.length) target.parentSourceTitles = parentSourceTitles
  }
  // A later part of one season ani.zip maps to no TVDB number takes its earlier part's season and numbers on from it (`priorPartTvdbSlot`):
  // only where the two are that season's parts by name (`seasonPartPriorEpisodes`: the prequel's count, read before the slot is set).
  const slot = target.mappedEpisode == null ? priorPartTvdbSlot(media, mappings, ctx.priorPartMappings, nextEpisode) : null
  if (slot && seasonPartPriorEpisodes(target) === Number(priorPartPrequel(media, mappings)?.episodes)) {
    target.mappedSeason = slot.season
    target.mappedEpisode = slot.episode
    if (target.seasonHint == null) target.seasonHint = slot.season
    // The earlier part's count the slot numbers on from (benchmarkVerifier `priorPartSlotName`).
    target.priorPartEpisodes = Number(priorPartPrequel(media, mappings)?.episodes)
  }
  // The titles and stems of the season the catalogue files the key in, for an entry read as a first season throughout
  // (benchmarkVerifier.js `keyCatalogSeason`: ONE PIECE, read as season 1 while TVDB files key 435 in season 13): what the searches
  // ask BESIDE the entry's own texts (searchQueries.js). The season-named forms (`one piece 13th Season`, `one piece S13`) are written
  // into a target's titles when it is built, so the texts of another season cannot be made from the finished target.
  const keySeason = Number(target.mappedSeason)
  if (keyCatalogSeason(target, keySeason)) {
    const seasoned = expandTitleVariants(matchTitles, { forSearch: searchPriority, seasonHint: keySeason })
    target.catalogSeasonSearch = { seasonHint: keySeason, titles: seasoned.titles, searchQueries: seasoned.searchQueries }
  }
  return target
}
