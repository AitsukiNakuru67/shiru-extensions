/**
 * Pick best Nyaa/NZB candidate for a target.
 * Soft preferred groups: collect all acceptable items, rank once (preferred set → quality → seeders).
 * All Preferred Groups share equal preference; list order does not matter.
 * Never early-stops because ladder[0] already matched.
 */
import { nzbVariant } from './nzbVariant.js'
import { episodeHdSource, rememberEpisodeHdSource, recalledEpisodeHdSource, statedPicture, NAMED_UPSCALE } from './hdSource.js'
import { acceptCandidate, groupLadder, configuredGroup, groupPreferencesFor, rankingSettings, rankingTarget, groupAdmissibleNow, heldForGroupDetail, untrustedPolicy } from './filters.js'
import { parseReleaseTitle, applyIndexerMetadata } from '@/modules/anime/anitomyParse.js'
import { getSeasonalSettings, viewerLanguages } from '../settings.js'
import { markUncensoredSources } from './viewingFactors.js'
import { judgeRelease } from './identity.js'
import { parseEpisodeField } from './episodeField.js'
import { preferenceRank, compareReleaseCandidates, aliveRank, toRankCandidate, markSupersededVersions } from './rankCandidates.js'
import { detectSourceClass, matchesPreferredResolution, resolutionLadder } from './releaseQuality.js'
import { sizeBand, sizeBandCeilingBytes, bytesPerEpisode, episodeMinutesForSize, SIZE_BAND_NAMES, SIZE_BAND_UNITS, DEFAULT_SIZE_BAND_UNITS, sizeMeasuresOneFile, isFilmTarget, isIdentifiable, deliveryAttemptFamily } from './variety.js'
import { sortEngineFromSettings, enrichResultScores, detectReleaseVersion, compareIdentityPrelude, sizeOrderPlace, earlierSizePlace } from './sortEngine.js'
import { usenetDownloadReady } from './usenetReady.js'
import { hydrateCuratedUnknownSizes } from './curatedSize.js'
import { mergeByHash } from './mergeByHash.js'
import { recordLineEpisodes, markLineRuns } from './lineCoverage.js'
import { foldGroupFamily } from './groupFold.js'
import { declaredSeasonFromMediaTitle, foldAlnum, partSplitFromTitles, releaseEpisodeSpan, releaseSeasonFromTitle, releaseSeasonSpan, stripSeasonWords } from './titleNormalize.js'
import { scrapeSeederCounts } from './hydrateSeeders.js'
import { PUBLIC_SCRAPE_MAX_HASHES } from './seederScrape.js'
import { allowedSearchEpisodes, isMultiEpisode } from './episodeMapping.js'
import { detectReleaseLanguage } from '@/modules/anime/releaseLanguage.js'
import { alternativeNamesLeftToFiles, episodeTitleProof, episodeTitleProofIndexes, isDeliveryVideoPath, multiSeasonPackCoversTarget, onlySiblingConflicts, parentBundledSpecialsExactColonSubtitleCandidate, parentTvPackSoleSpecialMatchingParentHeadCandidate, prequelPackExactOwnTitleExtraCandidate, relatedSeriesPackSpecialsSubfolderSolePreviewCandidate, standaloneMovieSingleVideoExactTitleOvaTaggedCandidate, seadexProvenRow, statedEpisode, verifyBenchmarkCandidate } from './benchmarkVerifier.js'
import { hashProvenRow } from './releaseIndexProof.js'
import { shareMeasuredSeeders } from './releaseIndexSearch.js'
import { listedFilesVerdict } from './candidateInspection.js'
import { isTrusted, trustedGroupsOf } from './listedTrust.js'
import { knownGroupSignals, namesNormallyTrustedGroup } from './knownGroupEvidence.js'
import { statedGroup } from './knownGroup.js'
import { inspectionEra } from './inspectionEra.js'
import { explicitEpisodeFromTitle } from '../../anime/episodeFromName.js'
import { isVideoFilePath } from '../../anime/videoFiles.js'
import { namesTargetByParentOnly, namesTargetLoosely } from './looseName.js'

/**
 * @typedef {Object} PickAttempt
 * @property {string | null} group
 * @property {string} resolution
 * @property {number} rejected
 * @property {Record<string, number>} reasons
 */

/**
 * @typedef {Object} PickWinner
 * @property {string} releaseGroup
 * @property {string | null} preferredSlot
 * @property {string} resolution
 * @property {number} parsedEpisode
 * @property {number} matchedEpisode
 * @property {string} title
 * @property {string} [hash]
 * @property {'torrent' | 'nzb'} [kind]
 */

/**
 * @typedef {Object} PickExplain
 * @property {(string | null)[]} preferredGroups
 * @property {PickWinner} [winner]
 * @property {PickAttempt[]} attempts
 * @property {Array<{ title: string, group: string, seeders: number, trusted: boolean, seadex: boolean, kind: string, qualityScore: number, totalScore: number, ladderSection: string | null }>} [ranked]
 * @property {number} [deadOnly] how many matching releases were refused for having no seeders
 * @property {number} [overCeiling] how many matching releases measured above the size ceiling
 * @property {{ ceiling: string, overCeiling: number, band: string, bytesPerEpisode: number, episodesCovered: number, ceilingBytesPerEpisode: number | null, healthOverride: 'seeders' | 'curated' | null, smallest: SizeFallbackRow, chosen: SizeFallbackRow }} [sizeFallback]
 *   set only when nothing at or under the ceiling survived and an oversized release was taken:
 *   the comparator's head (`smallest`, the release that overshoots least), or — only for the
 *   reason named in `healthOverride` — a release at most 1.25x its size (`chosen`). With no
 *   override, `chosen` is `smallest`. See `oversizeHealthOverride`.
 */

/**
 * @typedef {{ title: string, hash: string | null, group: string, bytesPerEpisode: number, seeders: number | null, trusted: boolean, seadexBest: boolean }} SizeFallbackRow
 */

/** How many runners-up to carry in the explain payload — enough to see the near-misses. */
const RANKED_EXPLAIN_ROWS = 8

/**
 * How far above the oversized tier's pick (the release that overshoots least) the health
 * override may reach. See `oversizeHealthOverride`.
 */
export const OVERSIZE_NEAR_SMALLEST_RATIO = 1.25

/**
 * A counted swarm at or above this is healthy enough that the oversized tier's pick is never
 * traded for a larger release on seeders alone. See `oversizeHealthOverride`.
 */
export const OVERSIZE_HEALTHY_SEEDERS = 20

/**
 * AutoGrab's seeder floor, a preference in both tiers: a thin (1-5 seeder) swarm is taken
 * only when nothing counted at or above it survives — something rather than nothing. The
 * oversized tier's health override also requires a curated replacement to clear it.
 */
/**
 * A copy's own name saying, in words, that it was upscaled or AI-processed (`AI Upscale`, `Upscaled`, `DVDUPSCALE`, `AI REMASTER`, `waifu2x`,
 * `Real-ESRGAN`): never the show's native picture. The letters AI alone say nothing: a group's name (`[AI-Raws]`, whose releases state BDRip
 * 1080p and nothing more; `[Ai-dle]`, `[Ai-kun]`) or a show's title (`Ai Mai Mi`, `AI no Idenshi`) is not the release's word about its picture
 * (release store 2026-11-11: 1,751 of the 1,881 names the earlier pattern matched said no such thing). Defined in hdSource.js, which the
 * release window reads without the picker.
 */
export { NAMED_UPSCALE }
export const AUTOGRAB_MIN_SEEDERS = 6
/** The counted seeders a SeaDex-best or last-used-line copy needs to stay past the floor (`ledger.floorKeepsCurated`): above the health floor's weak 1-2. */
export const FLOOR_KEPT_MIN = 3

/**
 * The size-band unit system a pick bands in: the ledger's `sizeBandUnits` when it names one
 * (`decimal` replays benchmark profiles recorded before binary units), else the default.
 *
 * @param {{ sizeBandUnits?: string } | null | undefined} ledger
 * @returns {'binary' | 'decimal' | 'megabytes'}
 */
export function pickSizeBandUnits (ledger) {
  const units = ledger?.sizeBandUnits
  if (SIZE_BAND_UNITS.includes(/** @type {any} */ (units))) return /** @type {any} */ (units)
  // Size orders only (`sizeOrdersOnly`): the owner's megabytes, standard 1500 MB inclusive (variety.js).
  return /** @type {any} */ (ledger?.sizeOrdersOnly === true ? 'megabytes' : DEFAULT_SIZE_BAND_UNITS)
}

/** Version of the `pick.selectedFilesSize` policy the verified walk measures a pack against. */
export const SELECTED_FILES_SIZE_VERSION = 'selected-files-size-v1'

/**
 * Whether a ranked row is a pack whose download is a selection of its files, so the bytes a
 * walk actually fetches can differ from the listing's size divided by `episodesCovered`.
 *
 * A row covering more than one episode by its own measure is a pack. So, for a series
 * target, is a row that does not address one episode of its own: no episode number at all
 * (a batch, an untagged season), or only a number the title never addresses as an episode
 * (no `- 07` / `E07` / `Episode 7`, and not zero-padded like `01v2` or `#05`). Anitomy reads
 * `Gantz (2004) - Season 1 + 2 Complete` as episode 2, so the season pack measured as one
 * 34 GB episode; and `episodesCovered` divides an unnumbered pack by the target's aired
 * count, which for a one-episode OVA or special is 1, so an OVA inside a season pack was
 * judged at the whole pack's size. A film target counts as a pack only when the title
 * states more than one film. A torrent whose listing size is already one file's
 * (`sizeMeasuresOneFile`) never is, nor an NZB unless its delivery selects files too (`nzb`: the
 * caller's `usenetFileProof`, under which the NZB screen reads the post's manifest and downloads
 * only the selection). A single episode misread as a pack costs one inspection, never a delivery:
 * its one selected file is its whole size.
 *
 * @param {any} c a ranked candidate
 * @param {any} target
 * @param {{ nzb?: boolean }} [opts]
 * @returns {boolean}
 */
export function selectedFilesPackCandidate (c, target, { nzb = false } = {}) {
  if (!c || (c.kind === 'nzb' && !nzb) || sizeMeasuresOneFile(c)) return false
  if (Number(c.episodesCovered) > 1) return true
  if (isFilmTarget(target)) return false
  if (c.releaseEpisode == null) return true
  if (explicitEpisodeFromTitle(String(c.item?.title || c.title || ''))) return false
  return !/^0\d/.test(String(c.releaseEpisodeLabel ?? ''))
}

/**
 * Whether an accepted row is a pack that only *might* hold a one-episode target, with no file
 * proof yet that it does. Read by the cascade's early-stop gate (`hasAcceptableRelease`) alone:
 * the row stays a candidate, and the verified walk inspects its files before any delivery.
 *
 * For a multi-episode target the ladder already holds out for a single (`requireSingle`). A
 * one-episode target (an OVA, a special, a film) has no single episode to hold out for, so a
 * pack the matcher accepts for it used to end discovery outright — and a season pack is the
 * likeliest row to be accepted for a special it does not contain. Measured on Kuroko no Basket:
 * Oshaberi Demo Shimasen ka: `[Erai-raws] Kuroko no Basket - 01 ~ 25` fit the band, the ladder
 * stopped, and the all-categories query that finds `[Saizen] … Would You Like To Chat OVA` never
 * ran; the walk then had only season packs to open.
 *
 * A pack here is a row the picker treats as one (`selectedFilesPackCandidate`) whose release
 * also *states* that it holds more than one thing (`releaseStatesPack`): an episode or season
 * range, a batch / complete marker, `+ OVAs`. The picker's test alone also counts every row
 * without an episode number, which for an OVA or a film is most of the real releases
 * (`[WOWmd] Soukihei M.D. Geist (LD)`, `[ToonsHub] Cocoon … 1080p AMZN WEB-DL`): holding the
 * ladder open on those would buy queries and find nothing new. Anime Tosho's `is_batch`
 * (`isBatch`) is not read either: it marks a multi-file torrent, and a film in a folder with its
 * subtitles is one (`Gyo.Tokyo.Fish.Attack.2012.1080p.BD.x264-PFa`).
 *
 * File proof is any of:
 *  - a provider file hint naming a video file (`fileIdxPath`);
 *  - a walk that already verified its manifest (`ledger.selectedFilesVerified`);
 *  - a release named as a video file (`… OVA [720p][93902733].mkv`): a single-file torrent is
 *    named after its one file, so there is nothing else in it to select.
 *
 * @param {any} c a ranked candidate
 * @param {any} target
 * @param {any} [ledger]
 * @returns {boolean}
 */
export function unprovenPackForSingleTarget (c, target, ledger = {}) {
  if (isMultiEpisode(target)) return false
  if (!selectedFilesPackCandidate(c, target)) return false
  const item = c?.item || {}
  if (!releaseStatesPack(c, target)) return false
  if (isVideoFilePath(String(item.fileIdxPath || '').trim())) return false
  if (isVideoFilePath(String(item.title || c?.title || '').trim())) return false
  const hash = String(item.infoHash || '').trim().toLowerCase()
  return !(hash && selectedFilesOverBandHashes(ledger, 'selectedFilesVerified').has(hash))
}

/** Batch / complete markers, as the listing verifier reads them (`verifyBenchmarkCandidate`). */
const PACK_MARKER_RX = /\b(?:batch|complete(?:\s+(?:series|collection))?|all\s+episodes?)\b/i
const PACK_EXTRAS_RX = /\+\s*(?:OVAs?|OADs?|specials?)\b/i

/**
 * Whether a release says it holds more than one episode or work: more than one episode by its
 * own span (`episodesCovered`), an episode range (`01 ~ 25`, `1-50`), a season range, a batch /
 * complete marker, or a `+ OVAs` bundle: the reading the listing verifier gives a pack's title.
 *
 * @param {any} c a ranked candidate
 * @param {any} target
 * @returns {boolean}
 */
function releaseStatesPack (c, target) {
  const item = c?.item || {}
  if (Number(c?.episodesCovered) > 1) return true
  const title = String(item.title || c?.title || '').replace(/_/g, ' ')
  return !!releaseEpisodeSpan(title, Array.isArray(target?.titles) ? target.titles : []) ||
    !!releaseSeasonSpan(title) || PACK_MARKER_RX.test(title) || PACK_EXTRAS_RX.test(title)
}

/**
 * The hashes a verified walk measured above the size ceiling by their selected files
 * (`ledger.selectedFilesOverBand`): they are oversized whatever the listing says.
 *
 * @param {any} ledger
 * @returns {Set<string>}
 */
/**
 * The key a release's selected-files measurement is filed under in the walk's ledgers (`selectedFilesOverBand`,
 * `selectedFilesVerified`, `selectedFilesBytesPerEpisode`): a torrent's v1 hash, and for an NZB `nzb:` and the hash of the torrent it
 * posts, else its guid or link. An NZB's measurement never stands for the torrent of the same files, nor the other way round.
 * @param {any} item
 */
export function sizeMeasureKey (item) {
  const hash = String(item?.infoHash || '').trim().toLowerCase()
  if (item?.kind !== 'nzb') return hash
  const id = /^[a-f\d]{40}$/.test(hash) ? hash : String(item?.guid || item?.nzbUrl || item?.link || '').trim().toLowerCase()
  return id ? `nzb:${id}` : ''
}

function selectedFilesOverBandHashes (ledger, key = 'selectedFilesOverBand') {
  const list = Array.isArray(ledger?.[key]) ? ledger[key] : []
  return new Set(list.map((hash) => String(hash || '').trim().toLowerCase()).filter(Boolean))
}

/**
 * What the walk measured those releases to download per episode
 * (`ledger.selectedFilesBytesPerEpisode`, hash -> bytes). The oversized tier orders, overrides
 * and reports a measured row by this, not by the listing average that read it in band: a pack
 * averaging 1.2 GiB whose episode download is 3 GiB must not outrank a 1.6 GiB single as the
 * release that "overshoots least".
 *
 * @param {any} ledger
 * @returns {Map<string, number>}
 */
function selectedFilesMeasuredBytes (ledger) {
  const raw = ledger?.selectedFilesBytesPerEpisode
  const out = new Map()
  if (!raw || typeof raw !== 'object') return out
  for (const [hash, value] of Object.entries(raw)) {
    const key = String(hash || '').trim().toLowerCase()
    const n = Number(value)
    if (key && Number.isFinite(n) && n > 0) out.set(key, n)
  }
  return out
}

/**
 * The oversized tier's identity gate: a row above the size ceiling may be taken only when the
 * listing verifier (`verifyBenchmarkCandidate`, the same title-only check the benchmark and
 * its report replay record as the listing verdict) proves it is this target: `verified`.
 * `ambiguous`, `unproven` and `contradicted` rows never enter the tier.
 *
 * The in-band tier is drawn from rows the resolver accepted and nothing more; that is enough
 * where the size preference itself is met. The oversized tier exists only to download
 * something rather than nothing, and inside it smallest-first, the seeder floor and the
 * health override all choose by size and swarm, not identity. Between a sequel's own season
 * and a bare prequel-named pack the resolver lets through, that hands the pick to whichever
 * is smaller or healthier (a Sword Art Offline II target took the 11.2 GiB Ordinal Scale
 * movie that way). So a larger-than-asked download needs positive proof of what it is; when
 * no oversized row has it, the result is the strict `over_size_band` refusal. Because every
 * row in the tier is verified, the health override only ever chooses between verified rows.
 *
 * The verifier proves identity from the catalog's literal titles (`rawSearchTitles`, `title`,
 * `english`). Without them it falls back to the expanded `titles`, which hold search stems
 * cut down to a parent series (`Ghost in the Shell Stand Alone Complex` on Tachikoma na
 * Hibi), and would verify the parent's pack. The benchmark target carries those literal
 * fields; a production target carries the same set as `oversizeIdentity` (built by
 * `oversizeIdentityFromMedia`, read only here, so the matcher sees nothing new). A target
 * with neither has no literal identity to prove against, and the oversized tier stays shut.
 *
 * The verifier also needs `aliasOwners`, the other library works answering to this entry's
 * names (`aliasOwnersFor` over `listAliasOwnershipIndex`): a row named by a name another work
 * that could hold the episode also owns is `ambiguous` (`unproven_alias_ownership`), not
 * `verified`. Every builder uses that one definition (AniList titles and synonyms of each
 * entry and of its direct anime relation nodes, no ani.zip titles): the benchmark over its
 * frozen library, production over the user's whole list whatever each entry's status. A
 * work neither the list nor its relations reach is not visible to it, so the verifier's
 * ledger-independent doubts (`unproven_unqualified_head`, `unproven_title_qualifier`) stay.
 *
 * The same proof gates every delivery that never reads the row's files (`listingRefusal`): an NZB, on a line naming one
 * episode alone (`single`): by its own marker (`- 05`, `S01E05`, `Episode 5`), no run, pack or file of several episodes, and a
 * listing naming a file names a video (not `Ep05.ass`, `- 05.mka`): the one line whose listing names the one video delivered. A
 * count closing the name is that episode only on the name of one video file stating the target's (`Apollon 07 [FF68D3E7].mkv`).
 *
 * @param {import('./types.js').NyaaItem} item the listing row
 * @param {import('./types.js').GrabTarget} target
 * @param {boolean} [single]
 */
export function listingVerified (item, target, single = false) {
  const proofTarget = oversizeProofTarget(target)
  if (!proofTarget) return false
  try {
    const listing = verifyBenchmarkCandidate(item, proofTarget)
    const title = String(listing?.title || '')
    const video = isDeliveryVideoPath(title)
    // A SeaDex row pinned to the target's id, its line stating no episode, doubted only for the series' name it bears (the series' batch
    // SeaDex lists for an extra) is the target's torrent to the size tier; its files, read by the walk, decide whether it holds the extra.
    const pinnedBatch = !single && listing?.evidence?.includes('source_id_pinned') && !listing.conflicts.length && listing.statedEpisode == null &&
      !listing.episodeSpan && String(listing.uncertainties) === 'unproven_alias_ownership'
    // A row SeaDex's listing of the target's id names the key's file in (`seadexProvenRow`) is the target's torrent to the size tier
    // too; the walk delivers that file only.
    if (!single && seadexProvenRow(item, target)) return true
    return (listing?.verdict === 'verified' || pinnedBatch) && (!single || (!listing.isPack && !(listing.statedEpisodes?.length > 1) &&
      (video || !/\.(?![xh]26[45]$|v\d+$)(?=[a-z\d]{2,4}$)[a-z\d]*[a-z]/i.test(title)) && (statedEpisode(title, proofTarget, false) != null ||
        (video && allowedSearchEpisodes(proofTarget).includes(statedEpisode(title, proofTarget))))))
  } catch {
    return false
  }
}

/**
 * The catalog's literal titles: the benchmark's `rawSearchTitles` control set (AniList romaji,
 * english, userPreferred and synonyms, plus ani.zip's x-jat/en/ja-latn titles), with the
 * primary romaji and english. Production stores it on the target as `oversizeIdentity`, for
 * the oversized tier's identity gate alone.
 *
 * @param {any} media an AniList media
 * @param {any} [mappings] its ani.zip mappings
 * @returns {{ rawSearchTitles: string[], title?: string, english?: string } | undefined}
 */
export function oversizeIdentityFromMedia (media, mappings) {
  const rawSearchTitles = [...new Set([
    media?.title?.romaji,
    media?.title?.english,
    media?.title?.userPreferred,
    ...(media?.synonyms || []),
    ...Object.entries(mappings?.titles || {})
      .filter(([lang]) => /^(?:x-jat|en|ja-latn)/i.test(lang))
      .map(([, value]) => value)
  ].map((title) => String(title || '').trim()).filter((title) => title.length > 1))]
  if (!rawSearchTitles.length) return undefined
  return {
    rawSearchTitles,
    title: media?.title?.romaji || undefined,
    english: media?.title?.english || undefined
  }
}

/** One proof target per target object, so the verifier's per-target caches still hold. */
const oversizeProofTargets = new WeakMap()

/**
 * The target the oversized gate verifies against: the target itself when it carries literal
 * `rawSearchTitles` (the benchmark and its report replay), else the target with its
 * `oversizeIdentity` laid over it (production: the literal titles), else none.
 *
 * @param {any} target
 */
function oversizeProofTarget (target) {
  if (!target || typeof target !== 'object') return null
  if (Array.isArray(target.rawSearchTitles) && target.rawSearchTitles.length) return target
  const identity = target.oversizeIdentity
  if (!Array.isArray(identity?.rawSearchTitles) || !identity.rawSearchTitles.length) return null
  let proof = oversizeProofTargets.get(target)
  if (!proof) {
    proof = {
      ...target,
      rawSearchTitles: identity.rawSearchTitles.slice(),
      title: target.title ?? identity.title,
      english: target.english ?? identity.english
    }
    oversizeProofTargets.set(target, proof)
  }
  return proof
}

/**
 * The listing verifier's contradiction of a row the resolver admitted, or null: the one cheap check the modal and (through
 * `listingRefusal`) the search ladder (`hasAcceptableRelease`) and the picker ask after `resolveReleaseToTarget` (`judgeRelease`), before a row
 * may stop discovery or be ranked. The delivery check (`verifyBenchmarkTorrentManifest`) carries every contradiction of the listing into its own
 * verdict, so such a row can never deliver; only sibling names on a pack spanning the target's season may be set aside there,
 * by its own files (`resolvedPackageSiblingConflicts`), and that pack is left to that check. Every resolver pre-filter this
 * check stands in for (a film for a series, a season-zero slot, another part, a year further off) is the verifier's conflict of the
 * same name; the ones it only doubts (an extra's parent, a part sibling, a cour, a pack stating no episode, a qualified head) are
 * ranked and left to their files, and never delivered unread (`listingRefusal`).
 *
 * @param {import('./types.js').NyaaItem} item
 * @param {import('./types.js').GrabTarget} target
 * @returns {string | null}
 */
export function listingContradiction (item, target) {
  try {
    const listing = verifyBenchmarkCandidate(item, target)
    if (onlySiblingConflicts(listing) && multiSeasonPackCoversTarget(listing, target)) return null
    if (alternativeNamesLeftToFiles(listing, item?.title, target)) return null
    // R156-4: A single-video compiled special of a short multi-ep TV_SHORT/SPECIAL/OVA/ONA whose sole PARENT is a
    // SPECIAL/MOVIE/OVA (`Solid State Society` -> `Tachikoma na Hibi`) named `<parent> - <ownStem> special` carries
    // `wrong_sibling:<parentId>` on the listing alone; leave it to the file verifier.
    if ((listing.conflicts || []).length > 0 && ['TV_SHORT', 'SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 2 && Number(target?.duration) > 0 && Number(target?.duration) <= 5) {
      const parentRels = (target?.relatedTitles || []).filter((r) => r?.relationType === 'PARENT' && ['SPECIAL', 'MOVIE', 'OVA'].includes(String(r?.format || '').toUpperCase()))
      const parentIds = new Set(parentRels.map((r) => `wrong_sibling:${Number(r?.id)}`))
      if (parentIds.size && listing.conflicts.some((c) => parentIds.has(c)) &&
          listing.conflicts.every((c) => parentIds.has(c) || c === 'work_kind_for_series')) {
        const line = String(item?.title || '').replace(/[._]/g, ' ')
        const parentWords = new Set(parentRels.flatMap((r) => r?.titles || []).flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{4,}/g) || []))
        const ownStems = [...new Set([...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{7,}/g) || [])
          .filter((w) => !parentWords.has(w) && !/^(?:specials?|episode|collection|complete|animation|picture)$/.test(w))
          .map((w) => w.slice(0, 7)))]
        if (ownStems.some((st) => new RegExp(`\\b${st}[a-z]*\\s*[-–—]?\\s*(?:specials?|omake|shorts?|mini)\\b`, 'i').test(line))) {
          return null
        }
      }
    }
    // R159-1b: A feature-length 1-ep TV movie SPECIAL (`duration >= 60`, e.g. Lupin III 90-min TV specials)
    // bundled inside a multi-movie franchise collection (`22 Movie Pack`, `Movies Collection`): leave to the
    // file verifier, which requires the exact titled file inside the pack.
    if (String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) === 1 && Number(target?.duration) >= 60 &&
        (listing.conflicts || []).length === 1 && listing.conflicts[0] === 'movie_for_extra_target' &&
        /\b(?:\d{1,2}\s+)?movies?\s+(?:pack|collection|box|complete)\b/i.test(String(item?.title || ''))) {
      return null
    }
    // R188-2c: Short-film / duanpian ONA whose sole relation is a season-2+ serial PREQUEL released under
    // `<PrequelTitleWithSeason> OVA` / `EPOVA`: leave `wrong_sibling:<preqId>` to file verification.
    if ((listing.conflicts || []).length > 0 && String(target?.format || '').toUpperCase() === 'ONA' &&
        !(Number(target?.episodes) > 6) && Array.isArray(target?.relatedTitles) && target.relatedTitles.length === 1) {
      const preq = target.relatedTitles[0]
      const preqFmt = String(preq?.format || '').toUpperCase()
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || []), ...(target?.nativeTitles || [])].filter(Boolean)
      if (preq?.relationType === 'PREQUEL' && ['TV', 'ONA', 'TV_SHORT'].includes(preqFmt) && Number(preq?.episodes) >= 2 &&
          ownAll.some((t) => /(?:\bshort\s+films?\b|\bduanpian\b|短片)/i.test(String(t)))) {
        const preqKey = `wrong_sibling:${Number(preq.id)}`
        if (listing.conflicts.some((c) => c === preqKey) &&
            listing.conflicts.every((c) => c === preqKey || c === 'wrong_season' || c === 'work_kind_for_series')) {
          const wanted = Number(target?.nextEpisode) || 1
          const line = String(item?.title || '').replace(/[._]/g, ' ')
          const om = /\b(?:EP)?OVA(?:\s*0*(\d{1,2}))?(?=$|[^0-9A-Za-z])/i.exec(line)
          if (om && (om[1] ? Number(om[1]) : 1) === wanted) return null
        }
      }
    }
    // R193-1c: Full-length 1-ep SPECIAL (`duration >= 18`, `extrasParentSeasonHint = S >= 2`, verified
    // `parentSpecialSlot`) whose sole same-year PARENT ONA/TV (`episodes = P >= 6`, zero same-or-later-year
    // rival extras) is released as single episode `<ParentStem> S<S> - <P+1>`: leave to file verification.
    if ((listing.conflicts || []).length > 0 && String(target?.format || '').toUpperCase() === 'SPECIAL' &&
        Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && Number(target?.duration) >= 18 &&
        Number(target?.extrasParentSeasonHint) >= 2 && Number(target?.parentSpecialSlot?.slot) >= 1) {
      const sHint = Number(target.extrasParentSeasonHint)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['ONA', 'TV'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6)
      if (parents.length === 1) {
        const parent = parents[0]
        const pYear = Number(parent?.year)
        const pKey = `wrong_sibling:${Number(parent.id)}`
        const allowed = new Set(['wrong_episode', 'episode_beyond_series_count', 'wrong_season', 'work_kind_for_series', pKey])
        if (pYear >= 1970 && pYear === Number(target?.year) &&
            !rels.some((r) => r !== parent && ['SPECIAL', 'OVA', 'ONA'].includes(String(r?.format || '').toUpperCase())) &&
            !(parent?.extras || []).some((e) => Number(e?.id) !== Number(target?.anilistId) && Number(e?.year) >= pYear) &&
            listing.conflicts.every((c) => allowed.has(c))) {
          const overflowEp = Number(parent.episodes) + 1
          const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
          const ordSfx = sHint === 2 ? 'nd' : sHint === 3 ? 'rd' : 'th'
          const seasonRe = new RegExp(`(?:\\bS0*${sHint}(?:\\b|E0*${overflowEp}\\b)|\\bSeason\\s*0*${sHint}\\b|\\b${sHint}${ordSfx}\\s+Season\\b)`, 'i')
          const epRe = new RegExp(`(?:\\bS0*${sHint}E0*${overflowEp}(?![0-9])|(?:^|\\s)[-–—]\\s*0*${overflowEp}(?:\\s*(?:v\\d+|END))?(?=\\s*(?:\\[|\\(|\\.[a-z0-9]{2,4}$|$)))`, 'i')
          const spanRe = new RegExp(`\\b0*1\\s*[-–~]\\s*0*${overflowEp}\\b|\\b0*${overflowEp}\\s*[-–~]\\s*0*\\d+\\b`)
          if (seasonRe.test(line) && epRe.test(line) && !spanRe.test(line)) {
            const lineFold = foldAlnum(line)
            const stems = (parent.titles || []).flatMap((pt) => {
              const s = String(pt || '').trim()
              const out = []
              if (foldAlnum(s).length >= 8) out.push(foldAlnum(s))
              const stripped = s.replace(/\s+(?:\d+|II|III|IV|S\d+|Season\s*\d+|Dash|Next|Final|Plus|EX|Reload)\s*$/i, '').trim()
              if (foldAlnum(stripped).length >= 10 && (stripped.match(/[a-z]{3,}/gi) || []).length >= 2) out.push(foldAlnum(stripped))
              return out
            })
            if (stems.some((st) => lineFold.includes(st))) return null
          }
        }
      }
    }
    // R284-1c: A 1-ep SPECIAL crossover whose ONLY relations are CHARACTER serials (>= 2), inside a CHARACTER serial's
    // OVA/Special pack whose year span covers `target.year`: leave `wrong_sibling:<charId>` to file verification.
    if ((listing.conflicts || []).length > 0 && String(target?.format || '').toUpperCase() === 'SPECIAL' &&
        Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && Number(target?.year) >= 1970) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      if (rels.length >= 2 && rels.every((r) => r?.relationType === 'CHARACTER')) {
        const tYear = Number(target.year)
        const charAllowed = new Set(rels.map((r) => `wrong_sibling:${Number(r?.id)}`))
        if (listing.conflicts.every((c) => charAllowed.has(c))) {
          const line = String(item?.title || '').replace(/[._]/g, ' ')
          const ym = /\(\s*(19\d{2}|20\d{2})\s*[-–—~]\s*(19\d{2}|20\d{2})\s*\)/.exec(line)
          if (ym && tYear >= Number(ym[1]) && tYear <= Number(ym[2]) && /\b(?:ovas?|specials?)\b/i.test(line)) {
            const lineFold = foldAlnum(line)
            if (rels.some((r) => (r?.titles || []).some((rt) => { const k = foldAlnum(rt); return k.length >= 8 && lineFold.includes(k) }))) {
              return null
            }
          }
        }
      }
      // R285-1b: A 1-ep SPECIAL with no PARENT relation sharing a >=2-word >=10-char colon-head franchise prefix with
      // at least one related anime, inside an unlinked same-franchise disc pack (conflict is solely non-related
      // `wrong_sibling:<id>`): leave to manifest verification (never listing-only NZB).
      if (item?.kind !== 'nzb' && rels.length >= 1 && !rels.some((r) => r?.relationType === 'PARENT')) {
        const relIdSet = new Set(rels.map((r) => Number(r?.id)).filter((id) => id > 0))
        if (listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c) && !relIdSet.has(Number(c.slice('wrong_sibling:'.length))))) {
          const tYear = Number(target.year)
          const line = String(item?.title || '').replace(/[._]/g, ' ')
          const strippedLead = line.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
          const hasDiscTag = /\b(?:BD|BDRip|Blu-?Ray|DVD|DVDRip)\b/i.test(line)
          const years = [...line.matchAll(/[[(]\s*(19\d{2}|20\d{2})(?:\s*[-–—~]\s*(19\d{2}|20\d{2}))?\s*[\])]/g)]
          const yearOk = !years.length || years.some((m) => m[2] ? (tYear >= Number(m[1]) && tYear <= Number(m[2])) : Number(m[1]) === tYear)
          if (hasDiscTag && yearOk && !/\.(?:mkv|mp4|avi|ogm|webm|m4v|ts)$/i.test(line)) {
            const wordsAscii = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
            const colonHead = (s) => {
              const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(String(s || '').trim())
              if (!cm) return ''
              const ws = wordsAscii(cm[1])
              const fk = ws.join('')
              return (ws.length >= 2 && fk.length >= 10) ? fk : ''
            }
            const ownHeads = new Set([...(target?.rawSearchTitles || []), ...(target?.titles || []), target?.title].map(colonHead).filter(Boolean))
            const sharedHeads = [...ownHeads].filter((h) => rels.some((r) => (r?.titles || []).some((rt) => colonHead(rt) === h || foldAlnum(rt) === h)))
            const leadFold = foldAlnum(strippedLead)
            if (sharedHeads.some((h) => leadFold.startsWith(h))) {
              return null
            }
          }
        }
      }
    }
    // R195-2c: Main-line colon-subtitled feature MOVIE (`episodes === 1`, `duration >= 75`, sole long-running PARENT TV,
    // zero rival same-year MOVIE relations), inside an annual 1-to-1 numbered movie anthology
    // `<Franchise> Movies <A>-<B> (<Y1>-<Y2>)` (`B - A === Y2 - Y1 >= 4`, `Y1 <= year <= Y2`): leave to file verification.
    if ((listing.conflicts || []).length > 0 && String(target?.format || '').toUpperCase() === 'MOVIE' &&
        Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && Number(target?.duration) >= 75) {
      const tYear = Number(target?.year)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const parents = rels.filter((r) => r?.relationType === 'PARENT' && String(r?.format || '').toUpperCase() === 'TV' &&
        (r?.episodes == null || Number(r.episodes) >= 50))
      if (tYear >= 1970 && tYear <= 2100 && parents.length === 1 &&
          !rels.some((r) => String(r?.format || '').toUpperCase() === 'MOVIE' && Number(r?.year) === tYear)) {
        const ownTitle = String(target?.title || target?.displayTitle || '').trim()
        const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(ownTitle)
        const franFold = cm ? foldAlnum(cm[1]) : ''
        const pKey = `wrong_sibling:${Number(parents[0].id)}`
        const allowed = new Set(['release_year_mismatch', 'wrong_episode', 'wrong_episode_span', 'episode_beyond_series_count', 'work_kind_for_series', pKey])
        if (franFold.length >= 6 &&
            (parents[0].titles || []).some((pt) => foldAlnum(pt).startsWith(franFold)) &&
            listing.conflicts.every((c) => allowed.has(c))) {
          const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
          const mm = /^(.+?)(?:\s*[-–—]\s*|\s+)Movies?\s+0*(\d{1,3})\s*[-–—~]\s*0*(\d{1,3})(?:\s*\(\s*(\d{4})\s*[-–—~]\s*(\d{4})\s*\))?/i.exec(line)
          if (mm && foldAlnum(mm[1]) === franFold) {
            const a = Number(mm[2]), b = Number(mm[3])
            if (a >= 1 && b - a >= 4) {
              if (mm[4] && mm[5]) {
                const y1 = Number(mm[4]), y2 = Number(mm[5])
                if ((b - a) === (y2 - y1) && tYear >= y1 && tYear <= y2) return null
              } else if (Number(parents[0]?.year) >= 1970 && tYear >= Number(parents[0].year)) {
                return null
              }
            }
          }
        }
      }
    }
    // R196-3c: Multi-ep `Omake` SPECIAL (`episodes >= 2`, sole PARENT TV/TV_SHORT/OVA, zero rival SPECIAL relations),
    // inside a standalone exact-count `<ParentFullTitle> Omakes 1-<episodes>` pack: leave to file verification.
    if ((listing.conflicts || []).length > 0 && String(target?.format || '').toUpperCase() === 'SPECIAL' &&
        Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
      const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
        .map((t) => String(t || '').trim()).filter(Boolean)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'OVA'].includes(String(r?.format || '').toUpperCase()))
      if (ownLits.some((t) => /\bomake\b/i.test(t)) && parents.length === 1 &&
          !rels.some((r) => r !== parents[0] && String(r?.format || '').toUpperCase() === 'SPECIAL')) {
        const pKey = `wrong_sibling:${Number(parents[0].id)}`
        const allowed = new Set([pKey, 'work_kind_for_series', 'wrong_episode', 'wrong_episode_span', 'episode_beyond_series_count'])
        if (listing.conflicts.every((c) => allowed.has(c))) {
          const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
          const om = /^(.+?)\s+omakes?\s+0*1\s*[-–—~]\s*0*(\d{1,3})(?=\s*(?:[\[(|]|$))/i.exec(line)
          if (om && Number(om[2]) === Number(target.episodes)) {
            const pf = foldAlnum(om[1])
            if (pf.length >= 12 && (parents[0].titles || []).some((pt) => foldAlnum(pt) === pf)) return null
          }
        }
      }
    }
    // R202-1c: Multi-ep ONA (`episodes >= 2`, zero OVA/SPECIAL/MOVIE relations) released as an exact-count
    // `<OwnTitle> [ - <AltTitle>] OVA 1-<episodes>` batch: leave `work_kind_for_series` to file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        String(target?.format || '').toUpperCase() === 'ONA' && Number(target?.episodes) >= 2 &&
        Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      if (!rels.some((r) => String(r?.format || '').toUpperCase() === 'OVA' || (['SPECIAL', 'MOVIE'].includes(String(r?.format || '').toUpperCase()) && (r?.episodes == null || Number(r.episodes) >= Number(target.episodes))))) {
        const relFolds = new Set(rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean))
        const ownFolds = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .map(foldAlnum).filter((f) => f.length >= 12 && !relFolds.has(f)))]
        const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
        const om = /^(.+?)\s+OVA\s+0*1\s*[-–—~]\s*0*(\d{1,3})(?=\s|$|[\[(|])/i.exec(line)
        if (om && Number(om[2]) === Number(target.episodes)) {
          const pre = om[1].trim()
          const head = pre.split(/\s+[-–—]\s+/)[0].trim()
          const preFold = foldAlnum(pre)
          const headFold = foldAlnum(head)
          if (ownFolds.some((of) => preFold === of || headFold === of)) return null
        }
      }
    }
    // R696-1: 1-ep `MOVIE` with a related `OVA` (`ovaEps >= 1`) released inside a bundled
    // `<OwnTitle> OVA 01-<ovaEps> + Movie` pack whose sole listing conflict is `work_kind_for_series`:
    // leave proof to manifest file selection (`movieWithRelatedOvaSpanPlusMoviePackFile`).
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        Number(target?.nextEpisode) === 1) {
      const ovaRels = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
        .filter((r) => String(r?.format || '').toUpperCase() === 'OVA' && Number(r?.episodes) >= 1)
      if (ovaRels.length) {
        const line = String(item?.title || '').normalize('NFKC').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
        const om = /\bOVA\s*0*1\s*[-–—~]\s*0*(\d{1,3})\s*(?:\+|＋|&)\s*(?:movie|film|劇場版)\b/i.exec(line)
        if (om && ovaRels.some((r) => Number(r.episodes) === Number(om[1]))) {
          const lineFold = foldAlnum(line.slice(0, om.index))
          const ownFolds = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            .map(foldAlnum).filter((f) => f.length >= 6))]
          if (ownFolds.some((of) => lineFold.includes(of))) return null
        }
      }
    }
    // R697-3: Pipe-bundled multi-season pack naming BOTH a direct same-format PREQUEL (`preqEps >= 2`)
    // and target's own title in separate `|` segments (`Prequel - Overture | Target (4K)`), whose sole
    // listing conflict is `wrong_sibling:<preqId>`: leave proof to manifest S01/S02 subfolder bijection.
    if ((listing.conflicts || []).length > 0 &&
        ['TV', 'ONA', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 6 && String(item?.title || '').includes('|') &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || ''))) {
      const preqs697 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
        .filter((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === String(target?.format || '').toUpperCase() && Number(r?.episodes) >= 2)
      if (preqs697.length === 1 && listing.conflicts.every((c) => c === `wrong_sibling:${Number(preqs697[0].id)}`)) {
        const ownFolds = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .map(foldAlnum).filter((f) => f.length >= 10))]
        const preqExtFolds = [...new Set((preqs697[0].titles || []).map(foldAlnum)
          .filter((pf) => pf.length >= 12 && ownFolds.some((of) => pf.length > of.length + 2 && pf.startsWith(of))))]
        const segs = String(item?.title || '').split('|').map((s) => foldAlnum(s.replace(/\s*(?:\([^)]*\)|\[[^\]]*\])\s*/g, ' '))).filter(Boolean)
        if (preqExtFolds.length && segs.some((sg) => preqExtFolds.some((pf) => sg === pf)) &&
            segs.some((sg) => ownFolds.some((of) => sg === of) && !preqExtFolds.some((pf) => sg.includes(pf)))) {
          return null
        }
      }
    }
    // R227-2: 1-ep ultra-short promo/crossover ONA/SPECIAL (`1 <= duration <= 2`, zero rival extras/aliasOwners)
    // with a >=12-char own literal title absent from all related titles, released as `<OwnLiteralTitle> - Trailer|Teaser|PV|Promo`:
    // leave `work_kind_for_series` to single-video file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        ['ONA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
        Number(target?.duration) > 0 && Number(target?.duration) <= 2) {
      const targetId = Number(target?.anilistId)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      if (!rels.some((r) => Number(r?.id) !== targetId && ['SPECIAL', 'OVA', 'ONA'].includes(String(r?.format || '').toUpperCase())) &&
          !(target?.aliasOwners || []).some((w) => Number(w?.id) !== targetId)) {
        const relFolds = rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
        const ownFolds = new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .filter(Boolean).map(foldAlnum).filter((f) => f.length >= 12 && !relFolds.some((rf) => rf === f || rf.includes(f))))
        const s = String(item?.title || '').replace(/\.(?:mkv|mp4|m4v|avi|webm|ogm)$/i, '').replace(/[._]/g, ' ')
        const cl = s.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').replace(/\s+/g, ' ').trim()
        const m = /^(.+?)(?:\s*[-–—:]\s*|\s+)(?:trailer|teaser|pv|promo)$/i.exec(cl)
        if (m && ownFolds.has(foldAlnum(m[1]))) return null
      }
    }
    // R238-2b: Multi-part 1-ep MOVIE (`<Head>: <Arc> [Part] K`) inside a comma-enumerated `(Complete)` franchise
    // collection `(OVA, ..., <Arc>)` whose only listing conflict is `work_kind_for_series` (from the sibling `OVA,`
    // entry in the list): leave to file verification (`franchisePackNamedArcMovieOrdinal`).
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1) {
      const targetId = Number(target?.anilistId)
      const adjMovies = (target?.relatedTitles || []).filter((r) => Number(r?.id) !== targetId && String(r?.format || '').toUpperCase() === 'MOVIE' && ['PREQUEL', 'SEQUEL'].includes(r?.relationType))
      if (adjMovies.length) {
        const rawLine = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
        const rawFold = foldAlnum(rawLine)
        const parenLists = [...rawLine.matchAll(/\(([^()]*,[^()]*)\)/g)]
          .flatMap((pm) => pm[1].split(',').map((seg) => foldAlnum(seg.trim())).filter(Boolean))
        if (parenLists.length >= 2 && /\bcomplete\b/i.test(rawLine)) {
          const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          for (const lt of ownLits) {
            const m = /^(.+?)\s*[:：]\s*(.+?)\s+(?:Part\s+)?([1-9])(?:\s*[-–—:]\s*.*|$)/i.exec(String(lt || '').trim())
            if (!m) continue
            const headFold = foldAlnum(m[1])
            const arcFold = foldAlnum(m[2])
            if (headFold.length < 6 || arcFold.length < 10) continue
            if (rawFold.includes(headFold) && parenLists.includes(arcFold)) return null
          }
        }
      }
    }
    // R238-2a: 1-ep `DAY K` MOVIE (`<Head>: <Sub> DAY K`, ALTERNATIVE 1-ep MOVIE sharing `<Head>: <Sub> DAY K2`)
    // released as a single video `<Head> Movie - <SubPrefix> - 0*K`: leave `work_kind_for_series` to file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1) {
      const targetId = Number(target?.anilistId)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const altMovies = rels.filter((r) => Number(r?.id) !== targetId && r?.relationType === 'ALTERNATIVE' && String(r?.format || '').toUpperCase() === 'MOVIE' && Number(r?.episodes) === 1)
      if (altMovies.length) {
        const sp = String(item?.title || '').replace(/\.(?:mkv|mp4|m4v|avi|webm|ogm)$/i, '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
        const rm = /^(.+?)\s+(?:the\s+)?movie\s*[-–—:]\s*(.+?)\s*[-–—]\s*0*(\d{1,2})(?=\s*(?:[\[(]|$))/i.exec(sp)
        if (rm) {
          const rHead = foldAlnum(rm[1])
          const rSub = foldAlnum(rm[2])
          const rEp = Number(rm[3])
          if (rHead.length >= 6 && rSub.length >= 6) {
            const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            for (const lt of ownLits) {
              const dm = /^([^:：]+?)\s*[:：]\s*(.+?)\s+day\s*0*([1-9])\s*$/i.exec(String(lt || '').trim())
              if (!dm || Number(dm[3]) !== rEp) continue
              const hFk = foldAlnum(dm[1]), sFk = foldAlnum(dm[2])
              if (hFk !== rHead || sFk.length < 12 || !sFk.startsWith(rSub)) continue
              const hasAltDay = altMovies.some((am) => (am.titles || []).some((at) => {
                const am2 = /^([^:：]+?)\s*[:：]\s*(.+?)\s+day\s*0*([1-9])\s*$/i.exec(String(at || '').trim())
                return am2 && foldAlnum(am2[1]) === hFk && foldAlnum(am2[2]) === sFk && Number(am2[3]) !== rEp
              }))
              if (hasAltDay) return null
            }
          }
        }
      }
    }
    // R198-2b: Sequel TV/TV_SHORT whose own title ends in `2` (`The File of Young Kindaichi Returns 2`, sole PREQUEL TV
    // of the same base title with `year = Y1`, target `year = Y2`, `seasonHint > 2` because TVDB counts an earlier parent
    // run), inside a combined `(Y1/Y2)` / `(Y1-Y2)` multi-season complete pack stating `Season 1 / 2` (or `Season 1-2` /
    // `S01-S02`) whose only listing conflict is `wrong_season`: leave to file verification (which verifies `S02E..`).
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_season') &&
        ['TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) && Number(target?.seasonHint) > 2) {
      const tYear = Number(target?.year)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const preqs = rels.filter((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
      if (preqs.length === 1 && tYear >= 1970 && Number(preqs[0]?.year) >= 1970 && Number(preqs[0].year) <= tYear) {
        const pYear = Number(preqs[0].year)
        const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .map((t) => String(t || '').trim()).filter(Boolean)
        const preqFolds = (preqs[0]?.titles || []).map(foldAlnum).filter((f) => f.length >= 12)
        const hasCatalogSeason2 = ownLits.some((t) => {
          const m2 = /^(.+?)\s+2\s*$/.exec(t)
          return m2 && preqFolds.some((pf) => pf === foldAlnum(m2[1]))
        })
        if (hasCatalogSeason2) {
          const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
          const hasYearPair = new RegExp(`\\(${pYear}\\s*[/\\-–~]\\s*${tYear}\\)`).test(line)
          const hasS12 = /\b(?:seasons?\s*0*1\s*[/\-–~&+]\s*0*2|S0*1\s*[/\-–~&+]\s*S?0*2)\b/i.test(line)
          if (hasYearPair && hasS12) return null
        }
      }
    }
    // R221-4: Streaming release filing a standalone 1-ep MOVIE (zero competing aliasOwners) under a franchise
    // `S<N>E00 <ExactUniqueOwnMovieTitle>` slot (`Star Blazers Space Battleship Yamato S13E00 Star Blazers Chronicle 2202`):
    // leave `wrong_season`/`wrong_episode` listing conflicts to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_season' || c === 'wrong_episode') &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) {
      const m = /(?:^|[^A-Za-z0-9])S\d{1,2}E00\b([\s\S]*)$/i.exec(String(item?.title || '').replace(/[._]/g, ' '))
      if (m) {
        const afterFold = foldAlnum(m[1])
        const relFolds = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
        const ownTitles = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
        if (ownTitles.some((lt) => {
          const lk = foldAlnum(lt)
          const words = String(lt).trim().split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
          return lk.length >= 18 && words.length >= 4 && afterFold.includes(lk) && !relFolds.some((rf) => rf.includes(lk))
        })) return null
      }
    }
    // R483-2: Continuous `S01E<abs>` single-episode release (`S01E95`) whose listing explicitly declares target's
    // season (`wantSeason >= 2`, e.g. `Chibi Godzilla no Gyakushuu 3rd Season`) with no conflicting season >= 2,
    // where `<abs> === target.absoluteEpisode` (`chainEpisodes >= 2`): leave `wrong_season` to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_season') &&
        ['TV', 'TV_SHORT', 'ONA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.seasonHint) >= 2 && Number(target?.nextEpisode) >= 1 &&
        Number(target?.chainEpisodes) >= 2 && Number(target?.absoluteEpisode) > Number(target?.nextEpisode) &&
        Number(target?.absoluteEpisode) > Number(target?.chainEpisodes)) {
      const wantSeason = Number(target.seasonHint)
      const absEp = Number(target.absoluteEpisode)
      const candNorm = String(item?.title || '').normalize('NFKC')
      if (new RegExp(`(?:^|[^A-Za-z0-9])S0?1E0*${absEp}(?![0-9])`, 'i').test(candNorm)) {
        const declaredSeasons = new Set()
        for (const m of candNorm.matchAll(/\b(?:seasons?|saison|stagione|temporada|staffel)\s*0*(\d{1,2})\b/gi)) declaredSeasons.add(Number(m[1]))
        for (const m of candNorm.matchAll(/\b0*(\d{1,2})(?:st|nd|rd|th)\s*season\b/gi)) declaredSeasons.add(Number(m[1]))
        for (const m of candNorm.matchAll(/第\s*0*(\d{1,2})\s*[期季部]/gu)) declaredSeasons.add(Number(m[1]))
        if (declaredSeasons.has(wantSeason) && ![...declaredSeasons].some((n) => n >= 2 && n !== wantSeason)) {
          const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
          const heads = new Set(ownAll.map((t) => foldAlnum(stripSeasonWords(String(t)).body)).filter((k) => k.length >= 6))
          const candFold = foldAlnum(candNorm)
          if ([...heads].some((h) => candFold.includes(h))) return null
        }
      }
    }
    // R493-1: `TV`/`TV_SHORT`/`ONA` series (`episodes >= 4`, no serial `PREQUEL`, no season >= 2 hint) having a single earlier
    // `ALTERNATIVE` serial relation whose title is a strict prefix of target's own unique title (`Sister Princess` ⊂
    // `Sister Princess RePure`), packed as `<OwnFullTitle> - Season 2`: leave `wrong_season` to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_season') &&
        ['TV', 'TV_SHORT', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 4 &&
        !(Number(target?.seasonHint) >= 2) && !(Number(target?.mappedSeason) >= 2) &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || '')) &&
        releaseSeasonFromTitle(String(item?.title || '')) === 2) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const tYear = Number(target?.year)
      const hasPreq = rels.some((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))
      const alts = rels.filter((r) => r?.relationType === 'ALTERNATIVE' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 4 && Number(r?.year) > 0 && tYear > Number(r.year))
      if (!hasPreq && alts.length === 1) {
        const relFolds = [...new Set((alts[0].titles || []).map(foldAlnum).filter((k) => k.length >= 6))]
        const allRelFolds = new Set(rels.flatMap((r) => r.titles || []).map(foldAlnum).filter(Boolean))
        const ownFolds = [...new Set([...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean).map(foldAlnum).filter((k) => k.length >= 10 && !allRelFolds.has(k)))]
        const candFold = foldAlnum(item?.title || '')
        if (ownFolds.some((ok) => candFold.includes(ok) && relFolds.some((rk) => ok.startsWith(rk) && ok.length >= rk.length + 4))) return null
      }
    }
    // R494-1: 1-ep theatrical compilation `MOVIE` (`SSSS.GRIDMAN Movie`, native `劇場総集編`) released as `<Base> Gekijou Soushuuhen`:
    // leave `work_kind_for_series` (triggered by `Soushuuhen`) to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || '')) &&
        /\bgekijou(?:\s*ban)?\s*soushuu?hen\b/i.test(String(item?.title || '')) &&
        [...(target?.nativeTitles || []), ...(target?.rawSearchTitles || [])].some((s) => /劇場総集編|総集編/.test(String(s || '')))) {
      const ownPool = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      const candFold = foldAlnum(item?.title || '')
      for (const t of ownPool) {
        const m = /^(.+?)\s+(?:the\s+)?movie\s*$/i.exec(String(t).trim())
        if (!m) continue
        const bk = foldAlnum(m[1])
        if (bk.length >= 6 && candFold.includes(bk)) return null
      }
    }
    // R494-2: 1-ep `OVA`/`SPECIAL`/`ONA`/`MOVIE` with unique colon-head `<OwnHead>: <Rest>` bundled in a non-video
    // pack listing `<EarlierRelTitle> / <OwnHead> (<EarlierRelYear>)` (`[RCUHC] G-taste / G-Best ... (1999)`):
    // leave `release_year_mismatch` (caused by the earlier bundled work's premiere year) to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'release_year_mismatch') &&
        ['OVA', 'SPECIAL', 'ONA', 'MOVIE'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || ''))) {
      const tYear = Number(target?.year)
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const candStr = String(item?.title || '').normalize('NFKC')
      const candFold = foldAlnum(candStr)
      const allRelFolds = new Set(rels.flatMap((r) => r.titles || []).map(foldAlnum).filter(Boolean))
      const ownPool = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      const ownHeads = []
      for (const t of ownPool) {
        const cm = /^([^:：]+)[:：]\s*\S/.exec(String(t).trim())
        if (!cm) continue
        const hk = foldAlnum(cm[1])
        if (hk.length >= 5 && !allRelFolds.has(hk)) ownHeads.push(hk)
      }
      if (ownHeads.some((hk) => candFold.includes(hk))) {
        const earlierRel = rels.find((r) =>
          ['ALTERNATIVE', 'PREQUEL', 'PARENT'].includes(String(r?.relationType || '').toUpperCase()) &&
          Number(r?.episodes) >= 2 && Number(r?.year) > 1950 && tYear > Number(r.year) &&
          new RegExp(`\\b${Number(r.year)}\\b`).test(candStr) &&
          (r.titles || []).some((rt) => { const rk = foldAlnum(rt); return rk.length >= 5 && candFold.includes(rk) }))
        if (earlierRel) return null
      }
    }
    // R503-1: 1-ep `SPECIAL` declaring `<ParentBase> Special <K>` (`Kochikame Special 9`) in a non-video parent
    // multi-special collection pack carrying `<ParentBase>`, parent premiere year, and `All <M> [TV] Special [Episodes]`
    // with `M >= K`: leave `release_year_mismatch` (parent TV year) to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'release_year_mismatch') &&
        String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || ''))) {
      const tYear = Number(target?.year)
      const candStr = String(item?.title || '').normalize('NFKC')
      const candFold = foldAlnum(candStr)
      const cntM = /\b(?:all\s+)?(\d{1,3})\s*(?:tv\s+)?special(?:s|\s+episodes?)\b/i.exec(candStr)
      const packCount = cntM ? Number(cntM[1]) : 0
      if (packCount >= 2 && tYear > 1950) {
        const parents = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).filter((r) =>
          r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()) &&
          Number(r?.year) > 1950 && tYear > Number(r.year) &&
          new RegExp(`\\b${Number(r.year)}\\b`).test(candStr) &&
          (r.titles || []).some((rt) => { const rk = foldAlnum(rt); return rk.length >= 5 && candFold.includes(rk) }))
        if (parents.length === 1) {
          const pFolds = new Set((parents[0].titles || []).map(foldAlnum).filter((k) => k.length >= 5))
          const ownPool = [...(target?.rawSearchTitles || []), ...(target?.titles || []), target?.title, target?.english].filter(Boolean)
          for (const t of ownPool) {
            const sm = /^(.+?)\s+(?:tv\s+)?special\s*#?0*(\d{1,3})$/i.exec(String(t).normalize('NFKC').trim())
            if (!sm) continue
            const k = Number(sm[2])
            const bk = foldAlnum(sm[1])
            if (k >= 1 && k <= packCount && pFolds.has(bk)) return null
          }
        }
      }
    }
    // R487-2: Parent TV episode-range pack explicitly appending `+ Movies` / `Movies&OVAs` (`[Paradise] Hamtaro
    // Episodes 106-296 + Movies&OVAs`) for a 1-ep `MOVIE` target: leave `wrong_episode_span` to manifest file proof.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_episode_span') &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || '')) &&
        /[+&]\s*(?:the\s+)?movies?\b|\bmovies?\s*[+&]\s*ovas?\b/i.test(String(item?.title || '')) &&
        (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).some((r) =>
          r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))) {
      return null
    }
    // R533-3: Parent TV episode-range pack explicitly appending `+ OVAs` / `Movies&OVAs` (`[Paradise] Hamtaro
    // Episodes 106-296 + Movies&OVAs`) for a 1-ep `OVA` target: leave `wrong_episode_span` to manifest file proof.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_episode_span') &&
        String(target?.format || '').toUpperCase() === 'OVA' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|m2ts|ts|wmv|ogm)$/i.test(String(item?.title || '')) &&
        /[+&]\s*(?:the\s+)?ovas?\b|\bmovies?\s*[+&]\s*ovas?\b/i.test(String(item?.title || '')) &&
        (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).some((r) =>
          r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))) {
      return null
    }
    // R533-2: Multi-special parent bundle naming a co-bundled sibling alongside `&`/`+` (`From Alice to Rin & Music Image Video`):
    // leave `wrong_sibling:<id>` on the listing to manifest file proof (which requires a conflict-free unique-subtitle file leaf).
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c)) &&
        parentBundledSpecialsExactColonSubtitleCandidate(item?.title, target)) {
      return null
    }
    // R534-1/2/3: Parent/prequel/related series pack for a 1-ep special/extra: leave `wrong_sibling:<id>` (and `wrong_episode_span`
    // for R534-2) on the pack listing to strict manifest file proof.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c)) &&
        (parentTvPackSoleSpecialMatchingParentHeadCandidate(item?.title, target) ||
          relatedSeriesPackSpecialsSubfolderSolePreviewCandidate(item?.title, target))) {
      return null
    }
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c) || c === 'wrong_episode_span') &&
        prequelPackExactOwnTitleExtraCandidate(item?.title, target)) {
      return null
    }
    // R535-2: Single-video 1-ep `MOVIE` (zero `OVA` relations) casually tagged `OVA` (`Genbanojou OVA sub`):
    // leave `work_kind_for_series` to single-video manifest verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        standaloneMovieSingleVideoExactTitleOvaTaggedCandidate(item?.title, target)) {
      return null
    }
    // R204-1: Franchise Complete Series `+`-joined collection (`Complete Series ... (A + TargetSub + Sibling)`) whose
    // only listing conflicts are `wrong_sibling:<id>` for siblings explicitly enumerated in that `+`-joined parenthetical
    // alongside the target's own distinctive subtitle/title: leave to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c)) &&
        Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1) {
      const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
      if (/\bcomplete\s+series\b/i.test(line)) {
        const plusGroups = [...line.matchAll(/\(([^()]*\+[^()]*)\)/g)]
          .map((m) => m[1].split(/\s*\+\s*/).map((part) => foldAlnum(part)).filter((f) => f.length >= 5))
          .filter((parts) => parts.length >= 2)
        if (plusGroups.length) {
          const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
          const relById = new Map(rels.map((r) => [Number(r?.id), r]))
          const relAllFolds = rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
          const ownSubs = new Set()
          for (const lt of [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
            const s = String(lt || '').trim()
            if (!s) continue
            const lf = foldAlnum(s)
            if (lf.length >= 6 && !relAllFolds.some((rf) => rf === lf)) ownSubs.add(lf)
            const cm = /^[^:：]+[:：]\s*(.+)$/.exec(s)
            if (cm) {
              const sf = foldAlnum(cm[1])
              if (sf.length >= 6 && !relAllFolds.some((rf) => rf.includes(sf))) ownSubs.add(sf)
            }
          }
          const matched = plusGroups.some((parts) =>
            parts.some((p) => [...ownSubs].some((os) => p === os || os.endsWith(p))) &&
            listing.conflicts.every((sc) => {
              const rid = Number(sc.slice('wrong_sibling:'.length))
              const rel = relById.get(rid)
              if (!rel) return false
              const rFolds = (rel?.titles || []).map(foldAlnum).filter((f) => f.length >= 5)
              return parts.some((p) => rFolds.some((rf) => rf === p || rf.endsWith(p) || p.endsWith(rf)))
            }))
          if (matched) return null
        }
      }
    }
    // R223-3: Combined `<SharedHead> <PrequelSub> and/+ <OwnSub>` pack (`La Corda d'Oro ~primo passo~ and ~secondo passo~`):
    // when the only listing conflict is `wrong_sibling:<preqId>` for a PREQUEL sharing a >= 8-char colon-head and the
    // listing explicitly names `<Head>`, `<PrequelSub>`, and `<OwnSub>` (>= 8 alnum, disjoint, `<OwnSub>` absent from
    // all related works) joined by `and`/`&`/`+`, leave to manifest/file verification.
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0])) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const preq = rels.find((r) => Number(r?.id) === rid && r?.relationType === 'PREQUEL')
      if (preq) {
        const sp = String(item?.title || '').replace(/[._~]/g, ' ')
        const spFold = foldAlnum(sp)
        if (/\b(?:and)\b/i.test(sp) || /[&+]/.test(sp)) {
          const relAllFolds = rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
          const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          let combinedOk = false
          for (const lt of ownLits) {
            const lm = /^(.+?)\s*[:：–—-]\s*(.+)$/.exec(String(lt || '').trim())
            if (!lm) continue
            const headFk = foldAlnum(lm[1])
            const ownSubFk = foldAlnum(lm[2])
            if (headFk.length < 8 || ownSubFk.length < 8 || relAllFolds.some((rf) => rf.includes(ownSubFk))) continue
            if (!spFold.includes(headFk) || !spFold.includes(ownSubFk)) continue
            for (const pt of (preq?.titles || [])) {
              const pm = /^(.+?)\s*[:：–—-]\s*(.+)$/.exec(String(pt || '').trim())
              if (!pm || foldAlnum(pm[1]) !== headFk) continue
              const pSubFk = foldAlnum(pm[2])
              if (pSubFk.length >= 8 && pSubFk !== ownSubFk && !pSubFk.includes(ownSubFk) && !ownSubFk.includes(pSubFk) && spFold.includes(pSubFk)) {
                combinedOk = true
                break
              }
            }
            if (combinedOk) break
          }
          if (combinedOk) return null
        }
      }
    }
    // R449-1: Moved pre-colon sequel season digit (`El Hazard 2: The Magnificent World` -> `El-Hazard The Magnificent World 2 (BDRip...)`):
    // when the only listing conflicts are `wrong_sibling:<preqId>` for PREQUEL(s) naming `<Head>: <Subtitle>` (without `<N>`)
    // and the non-video pack title prefix folds identically to `<Head> <Subtitle> <N>`, defer to manifest/file verification.
    if ((listing.conflicts || []).length >= 1 && listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c)) && !isDeliveryVideoPath(String(item?.title || ''))) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const conflictRids = listing.conflicts.map((c) => Number(c.slice('wrong_sibling:'.length)))
      const conflictPreqs = conflictRids.map((rid) => rels.find((r) => Number(r?.id) === rid && r?.relationType === 'PREQUEL')).filter(Boolean)
      if (conflictPreqs.length === conflictRids.length) {
        const rawPref = String(item?.title || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[\(\[]/)[0].replace(/\s+v\d{1,2}\s*$/i, '').trim()
        const prefFold = foldAlnum(rawPref)
        const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
        const relAllFolds = new Set(rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean))
        let movedMatch = false
        for (const lt of ownLits) {
          const m = /^(.+?)\s+([2-9])\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
          if (!m) continue
          const headFk = foldAlnum(m[1])
          const subWords = (String(m[3] || '').toLowerCase().match(/[a-z]{2,}/g) || [])
          const subFk = foldAlnum(m[3])
          if (headFk.length < 5 || subWords.length < 2 || subFk.length < 8) continue
          const baseFk = foldAlnum(`${m[1]} ${m[3]}`)
          const movedFk = `${baseFk}${m[2]}`
          if (prefFold !== movedFk || relAllFolds.has(movedFk)) continue
          if (conflictPreqs.every((p) => (p?.titles || []).some((pt) => foldAlnum(pt) === baseFk))) {
            movedMatch = true
            break
          }
        }
        if (movedMatch) return null
      }
    }
    // R450-3: Combined `<OwnTitle> + <SequelSuffix>` bundle (`[DATS] Weiss Survive + R [720p Complete 28ep]`):
    // when the only listing conflict is `wrong_sibling:<seqId>` for a direct same-format `SEQUEL` whose title extends
    // an own title by a trailing suffix (`<OwnTitle> <Suffix>`) and the non-video pack explicitly joins `<OwnTitle>` and
    // `<Suffix>` with `+`/`&`/`and`, defer to manifest/file verification (never listing-only NZB).
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0]) && !isDeliveryVideoPath(String(item?.title || ''))) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const seq = rels.find((r) => Number(r?.id) === rid && r?.relationType === 'SEQUEL' && String(r?.format || '') === String(target?.format || ''))
      if (seq) {
        const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
        const candClean = String(item?.title || '').replace(/ß/g, 'ss').replace(/[._]/g, ' ')
        let bundleOk = false
        for (const ot of ownLits) {
          const otClean = String(ot || '').replace(/ß/g, 'ss').trim()
          const otFold = foldAlnum(otClean)
          if (otFold.length < 6) continue
          const escOt = otClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
          for (const st of (seq?.titles || [])) {
            const stClean = String(st || '').replace(/ß/g, 'ss').trim()
            const stFold = foldAlnum(stClean)
            if (!stFold.startsWith(otFold) || stFold.length <= otFold.length) continue
            const sm = new RegExp(`^${escOt}[\\s:：-]+(.+)$`, 'i').exec(stClean)
            if (!sm) continue
            const sfx = sm[1].trim()
            if (!sfx || sfx.length > 24) continue
            const escSfx = sfx.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
            if (new RegExp(`${escOt}\\s*(?:\\+|&|\\band\\b)\\s*${escSfx}(?:$|[^A-Za-z0-9])`, 'i').test(candClean)) {
              bundleOk = true
              break
            }
          }
          if (bundleOk) break
        }
        if (bundleOk) return null
        // R476-2: Combined `<OwnTitle> & <FullSequelTitle>` bundle (`Don Chuck Monogatari & Shin Don Chuck Monogatari`):
        // when the non-video pack explicitly joins an own title (`>=8` alnum) and a distinct direct-sequel title (`>=8` alnum)
        // across `&`/`+`/`＋`, defer `wrong_sibling:<seqId>` to manifest verification (`firstSeasonAmpersandSequelPairedTitleContinuousKanjiEpExactRun`).
        const pairSegs476 = String(item?.title || '').split(/[&+＋]/).map((s) => foldAlnum(s)).filter(Boolean)
        if (pairSegs476.length >= 2) {
          const ownFolds476 = ownLits.map(foldAlnum).filter((k) => k.length >= 8)
          const seqFolds476 = (seq?.titles || []).map(foldAlnum).filter((k) => k.length >= 8 && !ownFolds476.includes(k))
          const hasOwnOnly476 = pairSegs476.some((sf) => ownFolds476.some((ok) => sf.includes(ok)) && !seqFolds476.some((sk) => sf.includes(sk)))
          const hasSeq476 = pairSegs476.some((sf) => seqFolds476.some((sk) => sf.includes(sk)))
          if (hasOwnOnly476 && hasSeq476) return null
        }
      }
      // R477-2: Prequel-titled `Complete`/`Full`/`Batch` multi-season franchise pack (`[WinxBloom1980] Pocket Monsters
      // Best Wishes (Black & White) Complete [RAW-1080p]`) without a restrictive `Season 1`/`S01` tag, for a direct
      // same-format `Season 2+` sequel whose own title extends the prequel's `>=8`-alnum base title: defer
      // `wrong_sibling:<preqId>` to manifest verification (`prequelCompletePackDualAbsAndSeasonEpExactRun`).
      const preq477 = rels.find((r) => Number(r?.id) === rid && r?.relationType === 'PREQUEL' &&
        String(r?.format || '') === String(target?.format || '') &&
        ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(r?.episodes) >= 6 && Number(target?.episodes) >= 4)
      if (preq477) {
        const candStr477 = String(item?.title || '').normalize('NFKC')
        const ownLits477 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || []), ...(target?.nativeTitles || [])].filter(Boolean)
        const hasSeason2Plus477 = Number(target?.seasonHint) >= 2 || ownLits477.some((t) => /\b(?:Season|S)\s*0*([2-9]|1[0-2])\b|\b([2-9])(?:nd|rd|th)\s+Season\b|第\s*([2-9]|1[0-2])\s*(?:[季期]|シリーズ)/i.test(String(t || '').normalize('NFKC')))
        if (hasSeason2Plus477 && /\b(?:complete|full|batch|all)\b/i.test(candStr477) && !/\b(?:season\s*0*1|s0*1|1st\s+season|part\s*0*1)\b/i.test(candStr477)) {
          const candFold477 = foldAlnum(candStr477)
          const ownFolds477 = ownLits477.map(foldAlnum).filter((k) => k.length >= 8)
          const preqFolds477 = (preq477?.titles || []).map(foldAlnum).filter((k) => k.length >= 8)
          if (preqFolds477.some((pk) => candFold477.includes(pk) && ownFolds477.some((ok) => ok.startsWith(pk) && ok.length > pk.length))) {
            return null
          }
        }
        // R681-3: Continuous-numbered long-running sequel (`chainEpisodes >= 50`, direct same-format `PREQUEL` >= 50 eps)
        // in a prequel-titled `E001-E<hi>` pack whose upper bound strictly exceeds `preq.episodes` and reaches `chainEpisodes + wanted`:
        // defer `wrong_sibling:<preqId>` to manifest verification (`prequelContinuousE001SpanDotS01AbsPackFile`).
        const chain681 = Number(target?.chainEpisodes) || 0
        const want681 = Number(target?.nextEpisode) || 1
        const span681 = /(?:^|[\s._\-[(\]])E0*1\s*[-–~]\s*E?0*(\d{2,4})(?=$|[\s._\-\])])/i.exec(candStr477)
        if (chain681 >= 50 && Number(preq477?.episodes) >= 50 && span681 &&
            Number(span681[1]) > Number(preq477.episodes) && Number(span681[1]) >= chain681 + want681) {
          const candFold681 = foldAlnum(candStr477)
          const ownFolds681 = ownLits477.map(foldAlnum).filter((k) => k.length >= 8)
          const preqFolds681 = (preq477?.titles || []).map(foldAlnum).filter((k) => k.length >= 8)
          if (preqFolds681.some((pk) => candFold681.includes(pk)) &&
              ownFolds681.some((ok) => preqFolds681.some((pk) => ok.startsWith(pk)))) {
            return null
          }
        }
      }
    }
    // R454-1: Combined `<SharedHead> <SiblingA> + <SiblingB>` bundle (`[QTS] Future GPX Cyber Formula SAGA + SIN ...`):
    // when the only listing conflict is `wrong_sibling:<relId>` for a direct same-format PREQUEL/SEQUEL whose title
    // shares a `>=8`-alnum head with an own title and differs only by a short distinct suffix, and the non-video pack
    // explicitly joins both suffixes with `+`/`&`/`and`, defer to manifest/file verification.
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0]) && !isDeliveryVideoPath(String(item?.title || ''))) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const rel = rels.find((r) => Number(r?.id) === rid && (r?.relationType === 'PREQUEL' || r?.relationType === 'SEQUEL') && String(r?.format || '') === String(target?.format || ''))
      if (rel) {
        const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
        const candClean = String(item?.title || '').replace(/[._]/g, ' ')
        const tokOf = (s) => String(s || '').trim().split(/[\s:：\-–—]+/).filter(Boolean)
        let pairedOk = false
        for (const ot of ownLits) {
          const otToks = tokOf(ot)
          if (otToks.length < 2) continue
          for (const rt of (rel?.titles || [])) {
            const rtToks = tokOf(rt)
            if (rtToks.length < 2) continue
            let common = 0
            while (common < otToks.length && common < rtToks.length && foldAlnum(otToks[common]) === foldAlnum(rtToks[common])) common++
            if (common < 1 || common === otToks.length || common === rtToks.length) continue
            const headStr = otToks.slice(0, common).join(' ')
            const ownSfx = otToks.slice(common).join(' ')
            const relSfx = rtToks.slice(common).join(' ')
            const headFold = foldAlnum(headStr)
            const ownSfxFold = foldAlnum(ownSfx)
            const relSfxFold = foldAlnum(relSfx)
            if (headFold.length < 8 || ownSfxFold.length < 2 || relSfxFold.length < 2 || ownSfxFold === relSfxFold) continue
            if (ownSfx.length > 24 || relSfx.length > 24 || /^\d+$/.test(ownSfxFold) || /^\d+$/.test(relSfxFold)) continue
            const escH = headStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s:：-]+')
            const escO = ownSfx.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s:：-]+')
            const escR = relSfx.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s:：-]+')
            const re1 = new RegExp(`${escH}[\\s:：-]+${escR}\\s*(?:\\+|&|\\band\\b)\\s*${escO}(?:$|[^A-Za-z0-9])`, 'i')
            const re2 = new RegExp(`${escH}[\\s:：-]+${escO}\\s*(?:\\+|&|\\band\\b)\\s*${escR}(?:$|[^A-Za-z0-9])`, 'i')
            if (re1.test(candClean) || re2.test(candClean)) {
              pairedOk = true
              break
            }
          }
          if (pairedOk) break
        }
        if (pairedOk) return null
      }
    }
    // R224-3: Multi-ep OVA (`episodes >= 2`) whose only listing conflict is `wrong_sibling:<preqId>` for a PREQUEL
    // TV/TV_SHORT (`preqEps >= 6`) when the listing explicitly advertises `+ OVA 1-<episodes>` (`TV 1-12 + OVA 1-3`):
    // leave to manifest/file verification.
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0]) &&
        String(target?.format || '').toUpperCase() === 'OVA' && Number(target?.episodes) >= 2) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const preq = rels.find((r) => Number(r?.id) === rid && r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6)
      if (preq) {
        const sp = String(item?.title || '').replace(/[._]/g, ' ')
        const epN = Number(target.episodes)
        if (new RegExp(`[+&]\\s*OVAs?\\s*0*1\\s*[-~–]\\s*0*${epN}(?!\\d)`, 'i').test(sp)) return null
      }
    }
    // R230-3 / R230-2 / R233-2: A non-video TVDB Specials pack (`<Parent> (1990) - S00`), OVA-parent `OVA + SP` pack,
    // or TV-parent `TV + SP` pack (`[Moozzi2] <ParentTV> BD-BOX - TV + SP`) for a SPECIAL/OVA/ONA whose sole conflict
    // is `wrong_sibling:<parentId>` naming its own PARENT: the release explicitly designates the parent's specials/extras.
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0]) &&
        ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const par = rels.find((r) => Number(r?.id) === rid && r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(String(r?.format || '').toUpperCase()))
      if (par) {
        const sp = String(item?.title || '').replace(/[._]/g, ' ')
        const parFmt = String(par?.format || '').toUpperCase()
        if (/(?:^|[\s\-–—\[(\/])S00(?=$|[\s\-–—\])\/])/i.test(sp) && !/\bS00E\d|\bS0*[1-9]\b/i.test(sp)) return null
        if (String(target?.format || '').toUpperCase() === 'SPECIAL' && parFmt === 'OVA' &&
            /\bOVAs?\s*[+&]\s*(?:the\s+)?(?:SPs?|Specials?|Extras?|Bonus)\b/i.test(sp)) return null
        if (['TV', 'TV_SHORT'].includes(parFmt) &&
            /\bTV\s*[+&]\s*(?:the\s+)?(?:SPs?|Specials?|Extras?|Bonus)\b/i.test(sp)) return null
      }
    }
    // R415-2: Non-video continuous ONA chain batch starting at exact `chainEpisodes + 1` and running through
    // `chainEpisodes + episodes` (`Xian Wudi Zun (Legend of Xianwu – Xianwu Emperor) Ep. 27-104`), whose ONLY
    // listing conflicts are `wrong_sibling:<preqId>` (season-1 franchise head) and/or `wrong_episode_span`:
    // leave to manifest bijection proof (`prequelChainOffsetContinuousBatchRunFile`).
    if (String(target?.format || '').toUpperCase() === 'ONA' &&
        Number(target?.chainEpisodes) >= 10 && Number(target?.episodes) >= 10 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        listing.episodeSpan && listing.episodeSpan.lo === Number(target.chainEpisodes) + 1 &&
        listing.episodeSpan.hi >= Number(target.chainEpisodes) + Number(target.episodes)) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const preqIds = new Set(rels.filter((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === 'ONA' && Number(r?.episodes) >= 10).map((r) => Number(r?.id)))
      if (preqIds.size > 0 && (listing.conflicts || []).length > 0 &&
          listing.conflicts.every((c) => c === 'wrong_episode_span' || (/^wrong_sibling:\d+$/.test(c) && preqIds.has(Number(c.slice('wrong_sibling:'.length)))))) {
        return null
      }
    }
    // R416-1: Non-video multi-series parenthetical collection (`Ultimate Hello Kitty Torrent (Paradise, Furry Tale Theater,
    // ..., Stump Village, ...)`) whose only listing conflict is `work_kind_for_series` (from `Theater` in a sibling comma
    // item) while another comma item matches an own >=2-word >=10-alnum literal title of `target`: leave to manifest proof.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 6 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rawLine = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
      const kindWordRe = /\b(?:theat(?:er|re)|movies?|films?|ovas?|oads?|oavs?|specials?)\b/i
      const outsideParens = rawLine.replace(/\([^()]*\)/g, ' ')
      if (!kindWordRe.test(outsideParens)) {
        const ownFolds = new Set(
          [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            .filter((t) => t && !kindWordRe.test(String(t)) && (String(t).match(/[A-Za-z]{2,}/g) || []).length >= 2)
            .map(foldAlnum).filter((f) => f.length >= 10)
        )
        const outsideFold = foldAlnum(outsideParens)
        const parenHit = [...rawLine.matchAll(/\(([^()]*,[^()]*)\)/g)].some((pm) => {
          const segs = pm[1].split(',').map((s) => s.trim()).filter(Boolean)
          if (segs.length < 3) return false
          return segs.some((seg) => {
            if (kindWordRe.test(seg)) return false
            const sf = foldAlnum(seg)
            if (ownFolds.has(sf)) return true
            if (sf.length >= 7) {
              for (const ofold of ownFolds) {
                if (ofold.endsWith(sf)) {
                  const pref = ofold.slice(0, -sf.length).replace(/s$/, '')
                  if (pref.length >= 5 && outsideFold.includes(pref)) return true
                }
              }
            }
            return false
          })
        })
        if (parenHit) return null
      }
    }
    // R416-2 + R707-2: Non-video two-season serial pair (`Infinity Nado 1&2 (战斗王之飓风战魂Ⅰ&Ⅱ)`, `Nippon-ichi no Otoko no Tamashii [日本一の男の魂] 1-2`)
    // whose only listing conflict is `wrong_episode_span` (from `1&2`/`1+2`/`1-2`): leave to manifest subfolder/part proof.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'wrong_episode_span') &&
        ['TV', 'TV_SHORT', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 12 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rawT = String(item?.title || '')
      const fmt = String(target?.format || '').toUpperCase()
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const isFirst = !rels.some((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === fmt) &&
        rels.some((r) => r?.relationType === 'SEQUEL' && String(r?.format || '').toUpperCase() === fmt)
      const isSecond = rels.some((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === fmt)
      const nativePool707 = [
        ...(Array.isArray(target?.nativeTitles) ? target.nativeTitles : []),
        ...rels.filter((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === fmt).flatMap((r) => [...(r?.nativeTitles || []), ...(r?.titles || [])])
      ]
      const hasNative707 = nativePool707.some((nt) => {
        const k = String(nt || '').replace(/\s*(?:2|II|２|第[2二][季期部])\s*$/i, '').replace(/[\s\p{P}\p{S}]+/gu, '')
        return k.length >= 3 && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(k) && rawT.replace(/[\s\p{P}\p{S}]+/gu, '').includes(k)
      })
      if ((isFirst || isSecond) && /(?:^|[\s._\-\]])0*1\s*[&+\-–~]\s*0*2(?=\s*(?:[\[(]|$))/.test(rawT) &&
          (/(?:Ⅰ|I)\s*[&+]\s*(?:Ⅱ|II)/u.test(rawT) || /\b(?:complete|batch)\b/i.test(rawT) || hasNative707)) {
        return null
      }
      // R432-4: Non-video sequel bare ampersand multi-season pack (`Growing Up (天天成长记) 1&2 (CHN)`) carrying a CJK
      // native base title whose only listing conflict is `wrong_episode_span` (from `1&2`): leave to manifest subfolder proof.
      const sh432 = Number(target?.seasonHint)
      const amp432 = /(?<![\-–—#]|ep\.?\s*|e)\b0*1\s*&\s*0*(\d{1,2})\b(?!\s*[-~–—]\s*\d)/i.exec(rawT)
      if (sh432 >= 2 && amp432 && Number(amp432[1]) >= sh432 && Number(amp432[1]) <= 6 &&
          rels.some((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === fmt) &&
          /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]{2,}/u.test(rawT)) {
        return null
      }
    }
    // R420-4: Multi-ep SPECIAL whose own title carries `Omake` (`Tenshi no Shippo Omake`) bundled inside a
    // parent TV/TV_SHORT/ONA pack explicitly advertising `+ Omake` (`Angel Tales (Dual Audio) + Omake`),
    // whose only listing conflict is `wrong_sibling:<parentId>`: leave to manifest proof.
    if (String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        /(?:\+|&|\band\b|\bwith\b)\s*omake\b/i.test(String(item?.title || '')) &&
        [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].some((t) => /\bomake\b/i.test(String(t || '')))) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const parIds = new Set(rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase())).map((r) => Number(r?.id)))
      if (parIds.size > 0 && (listing.conflicts || []).length > 0 &&
          listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c) && parIds.has(Number(c.slice('wrong_sibling:'.length))))) {
        return null
      }
    }
    // R445-3: Multi-work parent franchise pack (`S1+S2+OVAs+Movies ... | Petit | ...`) for a TV_SHORT/ONA/SPECIAL/OVA
    // (`episodes >= 4`) with a sole serial PARENT whose title shares >=3 words with PARENT and introduces a unique
    // >=5-letter distinguishing word `W`, when the pack carries both PARENT title and delimited token `W` and the only
    // listing conflict is `wrong_sibling:<parentId>`: leave to manifest proof.
    if (['TV_SHORT', 'ONA', 'SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 4 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rels445 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const pParents445 = rels445.filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'ONA', 'OVA'].includes(String(r?.format || '').toUpperCase()))
      if (pParents445.length === 1) {
        const parId445 = Number(pParents445[0]?.id)
        if (parId445 > 0 && (listing.conflicts || []).length > 0 &&
            listing.conflicts.every((c) => c === `wrong_sibling:${parId445}`)) {
          const clean445 = String(item?.title || '').replace(/^(?:\s*\[[^\]]*\])+/, '').trim()
          const fold445 = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
          const hasMulti445 = /(?:S0*1\s*\+\s*S0*2|\+\s*(?:OVAs?|Specials?|Movies?)|\b(?:Complete|Collection|Anthology)\b)/i.test(clean445)
          if (hasMulti445) {
            const pTitles445 = Array.isArray(pParents445[0]?.titles) ? pParents445[0].titles : []
            const packFold445 = fold445(clean445)
            if (pTitles445.some((pt) => { const pf = fold445(pt); return pf.length >= 12 && packFold445.includes(pf) })) {
              const relWords445 = new Set(rels445.flatMap((r) => Array.isArray(r?.titles) ? r.titles : []).flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{3,}/g) || []))
              const pWordSets445 = pTitles445.map((pt) => new Set(String(pt || '').toLowerCase().match(/[a-z]{3,}/g) || []))
              const own445 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
              const uWords445 = new Set()
              for (const ot of own445) {
                const ow = String(ot || '').toLowerCase().match(/[a-z]{3,}/g) || []
                if (!pWordSets445.some((pws) => ow.filter((w) => pws.has(w)).length >= 3)) continue
                for (const w of ow) {
                  if (w.length >= 5 && !relWords445.has(w) && !/^(?:season|series|special|anime|short|episode|movie|video|edition|version|part|cour)$/.test(w)) uWords445.add(w)
                }
              }
              if (uWords445.size) {
                const dToks445 = new Set(clean445.split(/[|/+]/).map((s) => fold445(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim())).filter(Boolean))
                if ([...uWords445].some((w) => dToks445.has(w))) return null
              }
            }
          }
        }
      }
    }
    // R473-2: Multi-ep `Mini Anime` derivative (`TV_SHORT`/`ONA`/`SPECIAL`/`OVA`, `episodes >= 4`) whose own title carries
    // `Mini Anime` and has a sole serial `PARENT` (whose titles do not carry `Mini Anime`), when a non-video pack states
    // `<ParentTitle> Mini Anime` (`Yandere Dark Elf: She Chased Me All the Way From Another World! Mini Anime (RAW 1080P FULL HD) 1-12`)
    // and its only listing conflict is `wrong_sibling:<parentId>`: leave proof to manifest inspection.
    if (['TV_SHORT', 'ONA', 'SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 4 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const own473 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      const fold473 = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      if (own473.some((t) => fold473(t).includes('minianime'))) {
        const rels473 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
        const parents473 = rels473.filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' &&
          ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))
        if (parents473.length === 1) {
          const parId473 = Number(parents473[0]?.id)
          const pTitles473 = Array.isArray(parents473[0]?.titles) ? parents473[0].titles : []
          if (parId473 > 0 && (listing.conflicts || []).length > 0 &&
              listing.conflicts.every((c) => c === `wrong_sibling:${parId473}`) &&
              !pTitles473.some((pt) => fold473(pt).includes('minianime'))) {
            const packFold473 = fold473(String(item?.title || ''))
            if (pTitles473.some((pt) => { const pf = fold473(pt); return pf.length >= 10 && packFold473.includes(`${pf}minianime`) })) {
              return null
            }
          }
        }
      }
    }
    // R491-3: Non-video parent TV BD/DVD disc pack (`[DmonHiro] Mahoujin Guru Guru (2017) (BD, 720p) v2`) of a unique serial
    // PARENT (zero rival extras) for an ONA/SPECIAL mini-anime (`Puchi/Petit/Mini/Short/Chibi Anime Gekijou/Theater`, `episodes >= 3`)
    // whose only listing conflict is `wrong_sibling:<parentId>`: leave proof to dedicated-subfolder manifest inspection.
    if (['ONA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 3 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        /\b(?:bd|bdrip|bluray|blu-ray|dvd|dvdrip)\b/i.test(String(item?.title || ''))) {
      const own491 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      if (own491.some((t) => /\b(?:puchi|petit|mini|short|chibi)\s+anime\s+(?:gekijou?|theater|theatre)\b/i.test(String(t)))) {
        const rels491 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
        const parents491 = rels491.filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' &&
          ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))
        if (parents491.length === 1) {
          const par491 = parents491[0]
          const tid491 = Number(target?.anilistId)
          const parId491 = Number(par491?.id)
          const tYear491 = Number(target?.year)
          const fold491 = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
          const pTitles491 = Array.isArray(par491?.titles) ? par491.titles : []
          if (parId491 > 0 && !(Array.isArray(par491.extras) && par491.extras.some((e) => Number(e?.id) !== tid491)) &&
              !(tYear491 > 0 && Number(par491.year) > 0 && Number(par491.year) !== tYear491) &&
              (listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === `wrong_sibling:${parId491}`)) {
            const packFold491 = fold491(String(item?.title || ''))
            if (pTitles491.some((pt) => { const pf = fold491(String(pt || '').replace(/\s*\([^)]*\)\s*/g, ' ')); return pf.length >= 6 && packFold491.includes(pf) })) {
              return null
            }
          }
        }
      }
    }
    // R508-3: Non-video bilingual `PREQUEL`/`PARENT` serial pack declaring CJK total count `全(N+1)話`/`全(N+1)集`
    // (`Genei wo Kakeru Taiyou ... 全14話`) for a sole 1-ep `OVA`/`SPECIAL`/`ONA` whose only listing conflict is
    // `wrong_sibling:<preqId>`: leave proof to manifest verification (`prequelPackKanjiPlusOneNativeSubtitle`).
    if (['OVA', 'SPECIAL', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        (listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0])) {
      const preqId508 = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels508 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const preq508 = rels508.find((r) => Number(r?.id) === preqId508 && ['PREQUEL', 'PARENT'].includes(String(r?.relationType || '').toUpperCase()) &&
        ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6)
      if (preq508) {
        const tid508 = Number(target?.anilistId)
        const preqPrem508 = Number(preq508?.premiered) || 0
        const hasRivalExtra508 = Array.isArray(preq508.extras) && preq508.extras.some((e) => Number(e?.id) !== tid508 && !(preqPrem508 > 0 && Number(e?.premiered) > 0 && Number(e.premiered) < preqPrem508))
        if (!hasRivalExtra508 && new RegExp(`全\\s*0*${Number(preq508.episodes) + 1}\\s*[話话集回]`).test(String(item?.title || '').normalize('NFKC'))) {
          return null
        }
      }
    }
    // R421-3: Non-video `TV_SHORT` pack carrying exact `target.year` + `shorts` (`[Seigyoku] Kyouryuu Shoujo Gauko (2017 shorts)`)
    // whose only listing conflict is `work_kind_for_series`: leave to manifest exact-count proof.
    if (String(target?.format || '').toUpperCase() === 'TV_SHORT' && Number(target?.episodes) >= 2 && Number(target?.year) > 0 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        (listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series')) {
      const rawLine = String(item?.title || '')
      const yrRe = new RegExp(`\\b${Number(target.year)}\\b`)
      if (yrRe.test(rawLine) && /\bshorts?\b/i.test(rawLine) && !/\b(?:ovas?|oads?|oavs?|specials?|movies?|films?)\b/i.test(rawLine)) {
        return null
      }
    }
    // R232-2: Non-video slash-enumerated multi-work anthology pack (`TOHO animation Music Films (A / B / ... / OwnTitle)`)
    // for a 1-ep work whose only listing conflicts are `wrong_sibling:<id>` for `OTHER` siblings explicitly listed alongside
    // the target's own unique literal title inside `(... / ...)`: leave to manifest/file verification.
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c)) &&
        Number(target?.episodes) === 1 && !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
      const slashGroups = [...line.matchAll(/\(([^()]*\/[^()]*)\)/g)]
        .map((m) => m[1].split(/\s*\/\s*/).map((part) => foldAlnum(part)).filter((f) => f.length >= 4))
        .filter((parts) => parts.length >= 2)
      if (slashGroups.length) {
        const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
        const relById = new Map(rels.map((r) => [Number(r?.id), r]))
        const relAllFolds = rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
        const ownUnique = new Set(
          [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            .map(foldAlnum).filter((f) => f.length >= 5 && !relAllFolds.includes(f))
        )
        const anthOk = slashGroups.some((parts) =>
          parts.some((p) => ownUnique.has(p)) &&
          listing.conflicts.every((sc) => {
            const rel = relById.get(Number(sc.slice('wrong_sibling:'.length)))
            if (!rel || rel?.relationType !== 'OTHER') return false
            const rFolds = (rel?.titles || []).map(foldAlnum).filter((f) => f.length >= 4)
            return parts.some((p) => rFolds.includes(p))
          }))
        if (anthOk) return null
      }
    }
    // R232-3: Non-video slash-listed multi-installment collection (`[Collection] ... / OwnTitle / SiblingTitle [Ep.1-N + 1-M]`)
    // for a multi-ep work whose sole listing conflict is `wrong_sibling:<sibId>` for a SEQUEL/PREQUEL sibling whose exact
    // episode run is paired with the target's (`1-N + 1-M`) while both titles appear as `/` segments: leave to file proof.
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0]) &&
        Number(target?.episodes) >= 2 && !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const sib = rels.find((r) => Number(r?.id) === rid && ['SEQUEL', 'PREQUEL'].includes(r?.relationType))
      const epN = Number(target.episodes)
      const sibN = Number(sib?.episodes)
      if (sib && sibN >= 2 && (sibN !== epN || Number(sib?.year) !== Number(target?.year))) {
        const line = String(item?.title || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
        const spm = /(?:ep\.?\s*)?0*1\s*[-~–]\s*0*(\d{1,3})\s*\+\s*(?:ep\.?\s*)?0*1\s*[-~–]\s*0*(\d{1,3})(?!\d)/i.exec(line)
        if (spm && ((Number(spm[1]) === epN && Number(spm[2]) === sibN) || (Number(spm[1]) === sibN && Number(spm[2]) === epN))) {
          const segs = line.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').split(/\s*\/\s*/).map((s) => foldAlnum(s)).filter((f) => f.length >= 6)
          const relAllFolds = rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
          const ownFolds = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            .map(foldAlnum).filter((f) => f.length >= 8 && !relAllFolds.includes(f))
          const sibFolds = (sib?.titles || []).map(foldAlnum).filter((f) => f.length >= 8)
          if (segs.some((s) => ownFolds.includes(s)) && segs.some((s) => sibFolds.some((sf) => s.includes(sf) || sf.includes(s)))) {
            return null
          }
        }
      }
    }
    // R234-2: Non-video combined two-series pack (`Lady Lady!! _ Hello! Lady Lynn (1987_1988) RAW [WEBRip 720p]`)
    // whose sole listing conflict is `wrong_sibling:<sibId>` naming a PREQUEL/SEQUEL serial/OVA/ONA, when the listing
    // explicitly states both an exact own unique title (>= 8 alnum) and the sibling's title (>= 8 alnum) separated by a
    // delimiter (`/` / `_` / `&` / `+` / `and`) AND carries a year span covering both `target.year` and `sibling.year`.
    if ((listing.conflicts || []).length === 1 && /^wrong_sibling:\d+$/.test(listing.conflicts[0]) &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rid = Number(listing.conflicts[0].slice('wrong_sibling:'.length))
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const sib = rels.find((r) => Number(r?.id) === rid && ['PREQUEL', 'SEQUEL'].includes(r?.relationType) &&
        ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(String(r?.format || '').toUpperCase()))
      const ty = Number(target?.year)
      const sy = Number(sib?.year)
      if (sib && ty >= 1960 && sy >= 1960 && ty !== sy) {
        const rawTitle234 = String(item?.title || '')
        const ym = /\((19\d\d|20\d\d)\s*[-–—_\/]\s*(19\d\d|20\d\d)\)/.exec(rawTitle234)
        const loY = ym ? Math.min(Number(ym[1]), Number(ym[2])) : 0
        const hiY = ym ? Math.max(Number(ym[1]), Number(ym[2])) : 0
        if (ym && loY <= Math.min(ty, sy) && hiY >= Math.max(ty, sy) && hiY - loY <= 6) {
          const headPart = rawTitle234.slice(0, ym.index).replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
          const segs = headPart.split(/\s*(?:\/|\s_\s|\s&\s|\s\+\s|\band\b)\s*/i).map((s) => foldAlnum(s)).filter((f) => f.length >= 8)
          if (segs.length >= 2) {
            const relAllFolds = rels.flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
            const ownFolds = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
              .map(foldAlnum).filter((f) => f.length >= 8 && !relAllFolds.includes(f))
            const sibFolds = (sib?.titles || []).map(foldAlnum).filter((f) => f.length >= 8)
            if (segs.some((s) => ownFolds.includes(s)) && segs.some((s) => sibFolds.includes(s))) {
              return null
            }
          }
        }
      }
    }
    // R225-2: Creator year-range comma-enumerated anthology (`Masamune Shirow's OVAs (1987-2006): ..., Gundress, ...`):
    // when the only listing conflict is `release_year_mismatch` and `(y1-y2)` covers `target.year` for a standalone
    // 1-ep work whose >= 7-char own literal title is listed as a comma-delimited item after `:`, leave to file proof.
    if ((listing.conflicts || []).length === 1 && listing.conflicts[0] === 'release_year_mismatch' &&
        ['MOVIE', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) === 1 && Number(target?.year) > 1950) {
      const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      if (!rels.some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(String(r?.format || '').toUpperCase()))) {
        const sp = String(item?.title || '').replace(/[._]/g, ' ')
        const ym = /\((19\d\d|20\d\d)\s*[-–—]\s*(19\d\d|20\d\d)\)/.exec(sp)
        if (ym && Number(ym[1]) <= Number(target.year) && Number(target.year) <= Number(ym[2]) && Number(ym[2]) - Number(ym[1]) >= 3) {
          const colonIdx = sp.indexOf(':', ym.index + ym[0].length - 1)
          if (colonIdx >= 0) {
            const tail = sp.slice(colonIdx + 1).replace(/\s+[-–—]\s+\d{3,4}p.*$/i, '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
            const items = tail.split(/\s*,\s*/).map((x) => foldAlnum(x)).filter((f) => f.length >= 4)
            const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            if (items.length >= 3 && ownLits.some((lt) => { const fk = foldAlnum(lt); return fk.length >= 7 && items.includes(fk) })) {
              return null
            }
          }
        }
      }
    }
    // R635-1: Unparenthesized `<Creator> Works <y1>-<y2> - item1, item2, ...` anthology (`Mirai Mizue Works 2003-2010 - ..., Lost Utopia, ...`):
    // when the sole listing conflict is `release_year_mismatch` and `y1 <= target.year <= y2`, leave proof to `creatorWorksYearRangeCommaListSingleVideoFile`.
    if ((listing.conflicts || []).length === 1 && listing.conflicts[0] === 'release_year_mismatch' &&
        ['MOVIE', 'ONA', 'OVA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) === 1 && Number(target?.year) >= 1950 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rels635 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      if (!rels635.some((r) => ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 2)) {
        const cm635 = /\bworks\b[^-–—]*\b(19\d{2}|20\d{2})\s*[-–—]\s*(19\d{2}|20\d{2})\b[^-–—]*[-–—]\s*(.+)$/i.exec(String(item?.title || ''))
        if (cm635 && Number(cm635[1]) <= Number(target.year) && Number(target.year) <= Number(cm635[2]) && Number(cm635[2]) >= Number(cm635[1])) {
          const listRaw635 = cm635[3].replace(/\s*\([^)]*\)\s*$/g, '').replace(/\s*\[[^\]]*\]\s*$/g, '')
          const items635 = listRaw635.split(/\s*,\s*/).map((x) => foldAlnum(x)).filter((f) => f.length >= 3)
          const ownLits635 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          if (items635.length >= 3 && ownLits635.some((lt) => { const fk = foldAlnum(lt); return fk.length >= 3 && items635.includes(fk) })) {
            return null
          }
        }
      }
    }
    // R655-1: Sequel `ONA`/`SPECIAL`/`OVA` (`Season N`, `N >= 2`) with a direct `PREQUEL` (`prequelYear < target.year`)
    // listed under TVDB's `<Franchise> (<prequelYear>) - S00E## - <OwnAlias> <ep>` format (uploaded on/after target air date):
    // leave `release_year_mismatch` to manifest/file verification (`tvdbPrequelYearSpecialCodeSequelSeasonInner`), which requires
    // the inner video file to explicitly prove `<OwnAlias> - S0<N>E<ep>` with zero year conflict.
    if ((listing.conflicts || []).length === 1 && listing.conflicts[0] === 'release_year_mismatch' &&
        ['ONA', 'SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.year) >= 2000) {
      const s00yM655 = /\(\s*(19\d{2}|20\d{2})\s*\)\s*[-–—]\s*S00E\d{1,3}\b/i.exec(String(item?.title || ''))
      if (s00yM655) {
        const listedY655 = Number(s00yM655[1])
        const preqs655 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && Number(r?.year) > 1950 && Number(r?.year) < Number(target.year))
        const itemMs655 = item?.date ? new Date(item.date).getTime() : NaN
        const airMs655 = target?.startAirDate ? new Date(target.startAirDate).getTime() : NaN
        const notBeforeAir655 = !(Number.isFinite(itemMs655) && Number.isFinite(airMs655) && itemMs655 < airMs655 - 86400000)
        if (notBeforeAir655 && preqs655.some((r) => Number(r.year) === listedY655)) {
          const candFold655 = foldAlnum(String(item?.title || ''))
          const baseOwn655 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
            .filter(Boolean)
            .map((t) => String(t).replace(/\s*(?:Season\s*\d+|S\d+|\d+(?:st|nd|rd|th)\s*Season|Vol\.?\s*\d+|Volume\s*\d+|II|III|IV|\d+)\s*$/i, '').trim())
            .map(foldAlnum).filter((f) => f.length >= 8)
          if (baseOwn655.some((f) => candFold655.includes(f))) {
            return null
          }
        }
      }
    }
    // R510-1: Non-video `<Base> Pilot Films (y1-y2)` pack (`y1 <= target.year <= y2`) for a 1-ep `Pilot` `SPECIAL`/`OVA`
    // whose sole listing conflict is `release_year_mismatch`: leave proof to manifest file check (`yearRangePilotPackOwnYearSingleVideo`).
    if ((listing.conflicts || []).length === 1 && listing.conflicts[0] === 'release_year_mismatch' &&
        ['SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) === 1 && Number(target?.year) >= 1950 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const ym510 = /\(\s*(19\d{2}|20\d{2})\s*[-–—]\s*(19\d{2}|20\d{2})\s*\)/.exec(String(item?.title || ''))
      if (ym510 && Number(ym510[1]) <= Number(target.year) && Number(target.year) <= Number(ym510[2]) && Number(ym510[2]) > Number(ym510[1])) {
        const candFold510 = foldAlnum(String(item?.title || ''))
        const ownPilots510 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .filter(Boolean).map((t) => String(t).replace(/\s*\((?:19|20)\d{2}\)\s*$/i, '').trim())
          .filter((t) => /\bpilot\b/i.test(t) && foldAlnum(t).length >= 8)
        if (ownPilots510.some((t) => candFold510.includes(foldAlnum(t)))) {
          return null
        }
      }
    }
    // R510-2: Standalone 1-ep `SPECIAL`/`ONA` (zero anime relations, zero competing `aliasOwners`) in `<OwnTitle> - Promo Video`
    // whose sole listing conflict is `work_kind_for_series`: leave proof to single-video verification (`standaloneOneEpSpecialPromoVideoSingleVideo`).
    if ((listing.conflicts || []).length > 0 && listing.conflicts.every((c) => c === 'work_kind_for_series') &&
        ['SPECIAL', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1) {
      const rels510 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const tid510 = Number(target?.anilistId)
      const hasAnimeRel510 = rels510.some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(String(r?.format || '').toUpperCase()))
      const hasRivalOwner510 = (target?.aliasOwners || []).some((o) => Number(o?.id) !== tid510)
      const candNorm510 = String(item?.title || '').replace(/[._]/g, ' ')
      if (!hasAnimeRel510 && !hasRivalOwner510 && /\bpromo(?:tional)?\s+video\b/i.test(candNorm510) &&
          !/\b(?:ncop|nced|trailer|teaser|preview|opening|ending|menu|creditless)\b/i.test(candNorm510)) {
        const candFold510 = foldAlnum(String(item?.title || ''))
        const ownLits510 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .filter(Boolean).map((t) => String(t).replace(/\s*\((?:19|20)\d{2}\)\s*$/i, '').trim())
          .filter((t) => t.split(/\s+/).filter(Boolean).length >= 2 && foldAlnum(t).length >= 10)
        if (ownLits510.some((t) => candFold510.includes(foldAlnum(t)))) {
          return null
        }
      }
    }
    // R516-2: 1-ep `SPECIAL`/`OVA`/`ONA` with a related multi-ep serial/OVA work (zero rival extras) whose own literal title
    // has `<Head>: <Subtitle>` released as `<ParentAlias> Extras (<ParentTitle> special: <ExactSubtitlePrefix>)` whose
    // listing conflicts are only `work_kind_for_series` or `wrong_sibling:<parentId>`: leave proof to single-video verification (`parentExtrasSingleVideoParentheticalSpecialColonPrefix`).
    if ((listing.conflicts || []).length > 0 &&
        ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1) {
      const tid516 = Number(target?.anilistId)
      const rels516 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const parents516 = rels516.filter((r) => ['PARENT', 'PREQUEL', 'ALTERNATIVE', 'SIDE_STORY'].includes(r?.relationType) &&
        ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 2)
      const parentConflictKeys516 = new Set(parents516.map((p) => `wrong_sibling:${Number(p?.id)}`))
      const hasRivalExtra516 = parents516.some((p) => (p.extras || []).some((e) => Number(e?.id) !== tid516)) ||
        rels516.some((r) => !parents516.includes(r) && ['SPECIAL', 'OVA'].includes(String(r?.format || '').toUpperCase()))
      if (parents516.length && !hasRivalExtra516 &&
          listing.conflicts.every((c) => c === 'work_kind_for_series' || parentConflictKeys516.has(c))) {
        const parentFolds516 = [...new Set(parents516.flatMap((p) => [p?.title, ...(p?.titles || [])]).filter(Boolean).map(foldAlnum).filter((f) => f.length >= 8))]
        const relFolds516 = rels516.flatMap((r) => [r?.title, ...(r?.titles || [])]).filter(Boolean).map(foldAlnum).filter(Boolean)
        const rivalKeys516 = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid516).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean)
        const ownColon516 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .filter(Boolean).map((t) => /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(t).trim())).filter(Boolean)
          .map((m) => ({ hf: foldAlnum(m[1]), subNorm: m[2].normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), sf: foldAlnum(m[2]) }))
          .filter((x) => x.hf.length >= 8 && x.sf.length >= 8)
        const parens516 = [...String(item?.title || '').matchAll(/\(([^()]+)\)/g)].map((m) => m[1].trim())
        const matched516 = parens516.some((inner) => {
          const pm = /^(.+?)\s+(?:special|ova|ona|extra)s?\s*[:：\-–—]\s*(.+)$/i.exec(inner)
          if (!pm) return false
          const pFold = foldAlnum(pm[1])
          const sNorm = pm[2].normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
          const sFold = foldAlnum(pm[2])
          if (pFold.length < 8 || sFold.length < 8 || sNorm.split(/\s+/).filter(Boolean).length < 2) return false
          if (relFolds516.some((rf) => rf.includes(sFold)) || rivalKeys516.some((rk) => rk.includes(sFold))) return false
          return ownColon516.some(({ hf, subNorm }) =>
            (pFold === hf || parentFolds516.some((pf) => pFold === pf || pFold.includes(pf) || pf.includes(pFold))) &&
            (subNorm === sNorm || subNorm.startsWith(`${sNorm} `)))
        })
        if (matched516) return null
      }
    }
    // R517-1: Multi-ep `ONA`/`OVA`/`SPECIAL` (`episodes >= 2`) bundled in an `Extra/` subfolder of its direct `SEQUEL`
    // multi-ep `TV` pack (`[Rose02] Inazuma Eleven Ares no Tenbin 01-26 ...`): defer `wrong_sibling:<sequelId>` (and
    // pack span conflicts) to manifest exact `1..target.episodes` own-title run verification (`sequelTvPackExtraSubfolderOwnExactRun`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['ONA', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const seqTvs517 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).filter((r) =>
        r?.relationType === 'SEQUEL' && String(r?.format || '').toUpperCase() === 'TV' && Number(r?.episodes) >= 12)
      const seqConflictKeys517 = new Set(seqTvs517.map((s) => `wrong_sibling:${Number(s?.id)}`))
      if (seqConflictKeys517.size > 0 &&
          listing.conflicts.every((c) => seqConflictKeys517.has(c) || c === 'wrong_episode_span' || c === 'episode_beyond_series_count')) {
        const candFold517 = foldAlnum(String(item?.title || ''))
        const ownHeads517 = [...new Set([target?.title, target?.english, ...(target?.titles || [])]
          .filter(Boolean).map((t) => /^([^:：]+?)\s*[:：]/.exec(String(t).trim())?.[1] || '')
          .map(foldAlnum).filter((h) => h.length >= 10))]
        const matched517 = seqTvs517.some((seq) =>
          [seq?.title, ...(seq?.titles || [])].filter(Boolean).some((st) => {
            const sf = foldAlnum(st)
            return sf.length >= 14 && ownHeads517.some((oh) => sf.startsWith(oh)) && candFold517.includes(sf)
          }))
        if (matched517) return null
      }
    }
    // R518-1: 1-ep `SPECIAL` titled `<BaseTitle> Pilot Film` inside `<BaseTitle> (<relatedTv.year>)` pack whose only
    // listing conflicts are `release_year_mismatch` (or `wrong_sibling:<tvId>`): leave exact Pilot Film file proof to manifest verification.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const tYear518 = Number(target?.year) || 0
      const pilotBases518 = [...new Set([target?.title, target?.english, ...(target?.titles || [])]
        .filter(Boolean).map((t) => /^(.+?)(?:\s*[:：\-–—]\s*|\s+)pilot\s+film$/i.exec(String(t).trim())?.[1] || '')
        .map(foldAlnum).filter((f) => f.length >= 10))]
      if (pilotBases518.length && tYear518 >= 1950) {
        const relTvs518 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).filter((r) => {
          const ry = Number(r?.year) || 0
          return ['ALTERNATIVE', 'PARENT', 'PREQUEL'].includes(r?.relationType) &&
            String(r?.format || '').toUpperCase() === 'TV' && Number(r?.episodes) >= 12 && ry >= 1950 && ry < tYear518
        })
        const tvKeys518 = new Set(relTvs518.map((r) => `wrong_sibling:${Number(r?.id)}`))
        if (relTvs518.length && listing.conflicts.every((c) => c === 'release_year_mismatch' || tvKeys518.has(c))) {
          const candStr518 = String(item?.title || '')
          const candFold518 = foldAlnum(candStr518)
          const matched518 = relTvs518.some((r) =>
            new RegExp(`(?:^|[^0-9])${Number(r.year)}(?=$|[^0-9])`).test(candStr518) &&
            [r?.title, ...(r?.titles || [])].filter(Boolean).some((rt) => {
              const rf = foldAlnum(rt)
              return rf.length >= 10 && pilotBases518.includes(rf) && candFold518.includes(rf)
            }))
          if (matched518) return null
        }
      }
    }
    // R300-1: Non-video cross-season continuous episode span pack (`S01E001-S11E145`, `S01E01-S03E36`) whose sole
    // listing conflict is `wrong_episode` because the verifier read `S01E001` as a single episode: when the span's
    // season range covers the target's season and `nextEpisode` is within `1..episodes`, leave episode selection to file proof.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length === 1 && listing.conflicts[0] === 'wrong_episode' &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        Number(target?.nextEpisode) >= 1 && (!(Number(target?.episodes) > 0) || Number(target.nextEpisode) <= Number(target.episodes))) {
      const csM = /(?:^|[^A-Za-z0-9])S0*(\d{1,2})E0*(\d{1,4})\s*[-–—~]\s*S0*(\d{1,2})E0*(\d{1,4})(?=$|[^0-9])/i.exec(String(item?.title || ''))
      if (csM) {
        const s1 = Number(csM[1]), s2 = Number(csM[3])
        const wantS = Number(target?.seasonHint) || Number(target?.mappedSeason) || 1
        if (s1 >= 1 && s2 > s1 && wantS >= s1 && wantS <= s2) return null
      }
    }
    // R707-1: Single-video standalone multi-ep OVA/ONA/SPECIAL (`episodes` in `2..26`, `nextEpisode` in `1..episodes`)
    // carrying an explicit complete own-episode span (`OVA 01-04.avi`) whose sole listing conflict is `wrong_episode`
    // because candidate verification read only `01`: defer to manifest verification (`standaloneSingleVideoExplicitOwnTitleCompiledRangeSpan`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length === 1 && listing.conflicts[0] === 'wrong_episode' &&
        /\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        ['OVA', 'ONA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        !(Array.isArray(target?.relatedTitles) && target.relatedTitles.length) &&
        !(Array.isArray(target?.aliasOwners) && target.aliasOwners.some((o) => Number(o?.id) !== Number(target?.anilistId)))) {
      const eps707 = Number(target?.episodes)
      const want707 = Number(target?.nextEpisode)
      if (eps707 >= 2 && eps707 <= 26 && want707 >= 1 && want707 <= eps707) {
        const stem707 = String(item?.title || '').normalize('NFKC').replace(/\.[a-z0-9]{2,4}$/i, '')
        const spanRe707 = new RegExp(`(?:^|[\\s._\\-[(\\]])0*1\\s*[-–—~]\\s*0*${eps707}(?=$|[\\s._\\-\\])])`, 'i')
        const stemFold707 = foldAlnum(stem707)
        const ownPool707 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
        if (spanRe707.test(stem707) && !/\bS0*\d{1,2}E0*\d{1,3}\b/i.test(stem707) &&
            ownPool707.some((t) => { const f = foldAlnum(t); return f.length >= 8 && stemFold707.includes(f) })) {
          return null
        }
      }
    }
    // R628-1 / R628-2 / R628-3: Multi-ep ONA/SPECIAL/OVA (`episodes >= 2`) bundled in a PARENT serial BD/DVD pack,
    // a `<Parent> <OwnSubtitle> (1-N)` exact-span batch, or a `<ParentMovie> + <ExactOwnTitle>` bundle: defer
    // `wrong_sibling:<parentId>` (and `movie_for_extra_target` for the movie bundle) to exact manifest verification.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['ONA', 'SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const relStr628 = String(item?.title || '').normalize('NFKC')
      const relFold628 = foldAlnum(relStr628)
      const parents628 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).filter((r) => r?.relationType === 'PARENT')
      const parentKeys628 = new Set(parents628.map((p) => `wrong_sibling:${Number(p?.id)}`))
      if (parentKeys628.size > 0) {
        // R628-1: Parent serial BD/DVD pack (exact parent headline core; no single-episode token)
        if (listing.conflicts.every((c) => parentKeys628.has(c)) &&
            /\b(?:bd|bdrip|bluray|blu-ray|dvd|dvdrip)\b/i.test(relStr628) &&
            !/\b(?:ep(?:isode)?\s*\d+|s\d{1,2}e\d{1,3})\b/i.test(relStr628)) {
          const relCoreFold628 = foldAlnum(relStr628
            .replace(/^(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*/, '')
            .split(/[\[(]/)[0]
            .replace(/\b(?:complete(?:\s+(?:series|collection|tv|bd|ova))?|batch|bd(?:rip)?|blu-?ray|dvd(?:rip)?|1080p|720p|480p|remux)\b/gi, ' ')
            .trim())
          const matchedP1 = relCoreFold628.length >= 8 && parents628.some((p) => ['TV', 'ONA', 'OVA'].includes(String(p?.format || '').toUpperCase()) &&
            [p?.title, ...(p?.titles || [])].filter(Boolean).some((pt) => { const f = foldAlnum(pt); return f.length >= 8 && relCoreFold628 === f }))
          if (matchedP1) return null
        }
        // R628-2: `<Parent> <DistinctiveOwnSubtitle> (1-<episodes>)` exact-span pack
        const span628 = /(?:\(|\[|\s)0*1\s*[-~–]\s*0*(\d{1,3})(?:\)|\]|\s|$)/.exec(relStr628)
        if (span628 && Number(span628[1]) === Number(target.episodes) && listing.conflicts.every((c) => parentKeys628.has(c))) {
          const pTitles628 = parents628.filter((p) => ['TV', 'ONA', 'OVA'].includes(String(p?.format || '').toUpperCase()))
            .flatMap((p) => [p?.title, ...(p?.titles || [])]).filter(Boolean).map((t) => String(t).normalize('NFKC'))
          const seqMark628 = /\b(?:2nd\s*gig|2nd\s*season|3rd\s*season|season\s*[2-9]|s0?[2-9])\b/i
          const pFoldSet628 = new Set(pTitles628.map(foldAlnum).filter(Boolean))
          const subFolds628 = [...new Set([target?.title, target?.english, ...(target?.titles || [])].filter(Boolean).flatMap((t) => {
            const s = String(t).normalize('NFKC')
            const out = []
            for (const qm of s.matchAll(/[""「『]([^""「『」』]{8,})[""」』]/g)) out.push(qm[1])
            const dm = /\s[-–—:]\s*([^-–—:]{8,})$/.exec(s)
            if (dm) out.push(dm[1])
            return out
          }).map(foldAlnum).filter((f) => f.length >= 10 && !pFoldSet628.has(f)))]
          if (seqMark628.test(relStr628) === pTitles628.some((pt) => seqMark628.test(pt)) && subFolds628.some((sf) => relFold628.includes(sf))) return null
        }
        // R628-3: `<ParentMovie> + <ExactOwnTitle>` bundle
        const plusIdx628 = relStr628.indexOf(' + ')
        if (plusIdx628 > 4 && listing.conflicts.every((c) => parentKeys628.has(c) || c === 'movie_for_extra_target')) {
          const beforeFold628 = foldAlnum(relStr628.slice(0, plusIdx628))
          const afterFold628 = foldAlnum(relStr628.slice(plusIdx628 + 3).replace(/(?:\[[^\]]*\]|\([^)]*\)).*$/, '').trim())
          const pMovTitles628 = parents628.filter((p) => String(p?.format || '').toUpperCase() === 'MOVIE')
            .flatMap((p) => [p?.title, ...(p?.titles || [])]).filter(Boolean)
          const pMovSet628 = new Set(pMovTitles628.map(foldAlnum).filter(Boolean))
          const ownFolds628 = [...new Set([target?.title, target?.english, ...(target?.titles || [])].filter(Boolean).map(foldAlnum).filter((f) => f.length >= 6 && !pMovSet628.has(f)))]
          const pWord628 = pMovTitles628.some((pt) => (String(pt).match(/[A-Za-z]{6,}/g) || []).some((w) => beforeFold628.includes(w.toLowerCase())))
          if (pWord628 && ownFolds628.some((of) => afterFold628 === of || afterFold628.startsWith(of))) return null
        }
      }
    }
    // R647-1: Paired `OVA I` + `OVA II` bundle (`<OwnTitle> (+ II | (II)) ... (OVA)`) for a multi-ep OVA with a direct
    // `SEQUEL` OVA (`II`/`2`): defer `wrong_sibling:<seqId>` on the non-video pack listing to exact manifest verification.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length === 1 &&
        String(target?.format || '').toUpperCase() === 'OVA' && Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const relStr647a = String(item?.title || '').normalize('NFKC')
      if (/(?:\+\s*II|\(II\))(?=$|\s|\()/i.test(relStr647a) && /\bOVA\b/i.test(relStr647a)) {
        const seq647a = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).find((r) => r?.relationType === 'SEQUEL' && String(r?.format || '').toUpperCase() === 'OVA' && Number(r?.episodes) >= 2 &&
          [r?.title, ...(r?.titles || [])].filter(Boolean).some((t) => /(?:^|\s)(?:II|2)$/.test(String(t).normalize('NFKC').trim())))
        const relFold647a = foldAlnum(relStr647a)
        if (seq647a && listing.conflicts[0] === `wrong_sibling:${Number(seq647a.id)}` &&
            [target?.title, target?.english, ...(target?.titles || [])].filter(Boolean).some((t) => { const f = foldAlnum(String(t).normalize('NFKC')); return f.length >= 10 && relFold647a.includes(f) })) {
          return null
        }
      }
    }
    // R698-3: Multi-ep SPECIAL/OVA/ONA (`episodes >= 2`) whose PARENT is a MOVIE (`eX-Driver the Movie`) and whose
    // own title extends that movie's title (`eX-Driver the Movie Specials`), matched by a non-video BD/DVD pack
    // naming that parent movie whose only listing conflict is `movie_for_extra_target`: defer to exact manifest proof.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const relStr698 = String(item?.title || '').normalize('NFKC')
      if (/\b(?:bd|bdrip|blu-?ray|dvd|dvdrip)\b/i.test(relStr698)) {
        const relFold698 = foldAlnum(relStr698)
        const ownFolds698 = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .map(foldAlnum).filter((f) => f.length >= 14))]
        const movPars698 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && String(r?.format || '').toUpperCase() === 'MOVIE')
        const allow698 = new Set(['movie_for_extra_target', ...movPars698.map((r) => `wrong_sibling:${Number(r.id)}`)])
        if (movPars698.length && listing.conflicts.every((c) => allow698.has(c)) &&
            movPars698.some((r) => (r?.titles || []).some((pt) => {
              const pf = foldAlnum(pt)
              return pf.length >= 10 && relFold698.includes(pf) && ownFolds698.some((of) => of.length > pf.length && of.startsWith(pf))
            }))) {
          return null
        }
      }
    }
    // R653-1: Non-video BD/DVD pack of a related MOVIE (`Boruto - Naruto the Movie - v2 [BD 1080p-FLAC]`) for a 1-ep
    // SPECIAL/OVA/ONA whose own title opens with that movie's title (`Boruto: Naruto the Movie - The Day Naruto Became Hokage`):
    // defer `movie_for_extra_target` to exact manifest verification.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const relStr653a = String(item?.title || '').normalize('NFKC')
      if (/\b(?:bd|bdrip|blu-?ray|dvd|dvdrip)\b/i.test(relStr653a)) {
        const relFold653a = foldAlnum(relStr653a)
        const relMovs653a = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()) && String(r?.format || '').toUpperCase() === 'MOVIE')
        const movKeys653a = new Set(relMovs653a.map((r) => `wrong_sibling:${Number(r.id)}`))
        if (relMovs653a.length && listing.conflicts.every((c) => c === 'movie_for_extra_target' || movKeys653a.has(c))) {
          const movFolds653a = [...new Set(relMovs653a.flatMap((r) => [r?.title, ...(r?.titles || [])]).filter(Boolean).map(foldAlnum).filter((f) => f.length >= 10))]
          const ownFull653a = [target?.title, target?.english, ...(target?.titles || [])].filter(Boolean).map(foldAlnum)
          if (movFolds653a.some((mf) => relFold653a.includes(mf) && ownFull653a.some((of) => of.length >= 20 && of.startsWith(mf) && of.length >= mf.length + 8))) {
            return null
          }
        }
      }
    }
    // R653-2: Non-video `<ParentTitle> ... + Special(s)` pack for a 1-ep SPECIAL/OVA with a PARENT serial:
    // defer `wrong_sibling:<parentId>` to exact manifest verification.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const relStr653b = String(item?.title || '').normalize('NFKC')
      if (/\+\s*specials?\b/i.test(relStr653b)) {
        const relFold653b = foldAlnum(relStr653b)
        const pars653b = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(String(r?.format || '').toUpperCase()))
        const parKeys653b = new Set(pars653b.map((r) => `wrong_sibling:${Number(r.id)}`))
        if (pars653b.length && listing.conflicts.every((c) => parKeys653b.has(c) || c === 'work_kind_for_series') &&
            pars653b.some((r) => [r?.title, ...(r?.titles || [])].filter(Boolean).some((pt) => { const pf = foldAlnum(pt); return pf.length >= 10 && relFold653b.includes(pf) }))) {
          return null
        }
      }
    }
    // R647-3 (completing R636-1): CJK multi-season `+劇場版` franchise box (`全51話(1期+2期+劇場版)`) for a 1-ep MOVIE
    // with a PARENT/PREQUEL serial (`episodes >= 6`): defer `wrong_season` on the non-video box listing to exact `劇場版`
    // Latin+native subtitle file proof (`cjkFranchiseMultiSeasonPlusMovieBoxExactGekijoubanOwnSubtitleFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length === 1 && listing.conflicts[0] === 'wrong_season' &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const relStr647c = String(item?.title || '').normalize('NFKC')
      if (/(?:\+|＋|&)\s*劇場版/.test(relStr647c)) {
        const relFold647c = foldAlnum(relStr647c)
        const parents647c = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).filter((r) =>
          ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) &&
          ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6)
        if (parents647c.some((p) => [p?.title, ...(p?.titles || [])].filter(Boolean).some((pt) => { const f = foldAlnum(String(pt).normalize('NFKC')); return f.length >= 6 && relFold647c.includes(f) }))) {
          return null
        }
      }
    }
    // R688-2: Multi-season continuous-run sequel `ONA`/`TV`/`TV_SHORT` inside a prequel-titled bracketed `[01-<hi> Fin]`
    // box where `hi >= prior + episodes + seqEps`: defer `wrong_sibling:<preqId>` on the non-video box listing to exact
    // `1..hi` contiguous bracketed-file proof (`prequelContinuousBracketFinMultiSeasonPackFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length === 1 &&
        ['ONA', 'TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 6 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const fmt688 = String(target.format).toUpperCase()
      const rels688 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const preqs688 = rels688.filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && String(r?.format || '').toUpperCase() === fmt688 && Number(r?.episodes) >= 12)
      const seqs688 = rels688.filter((r) => String(r?.relationType || '').toUpperCase() === 'SEQUEL' && String(r?.format || '').toUpperCase() === fmt688 && Number(r?.episodes) >= 6)
      if (preqs688.length === 1 && seqs688.length === 1 && listing.conflicts[0] === `wrong_sibling:${Number(preqs688[0].id)}`) {
        const prior688 = Number(target?.chainEpisodes) > 0 ? Number(target.chainEpisodes) : Number(preqs688[0].episodes)
        const candStr688 = String(item?.title || '').normalize('NFKC')
        const spanM688 = !/\b(?:S0*[2-9]|Season\s*[2-9]|2nd\s+Season|3rd\s+Season)\b|第\s*[2-9二三四五六七八九]\s*季/i.test(candStr688) &&
          /\[\s*0*1\s*[-–~]\s*0*(\d{2,4})(?:\s*(?:fin|end|全|完))?\s*\]/i.exec(candStr688)
        if (spanM688 && prior688 >= 12 && Number(spanM688[1]) >= prior688 + Number(target.episodes) + Number(seqs688[0].episodes)) {
          return null
        }
      }
    }
    // R689-3: Comma-listed same-year anthology pack naming our own `>= 10`-alnum colon-head alongside same-year
    // `OTHER` 1-ep co-shorts: defer `wrong_sibling:<coShortId>` to exact sole-file proof (`anthologyCommaListOwnColonHeadShortFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['ONA', 'MOVIE', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) === 1 && Number(target?.year) >= 1990 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const tYear689 = Number(target.year)
      const candStr689 = String(item?.title || '').normalize('NFKC')
      if (candStr689.includes(',') && new RegExp(`(?<!\\d)${tYear689}(?!\\d)`).test(candStr689)) {
        const rels689 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
        const coIds689 = new Set(rels689.filter((r) => String(r?.relationType || '').toUpperCase() === 'OTHER' && Number(r?.episodes) === 1 && Number(r?.year) === tYear689).map((r) => `wrong_sibling:${Number(r.id)}`))
        if (coIds689.size && listing.conflicts.every((c) => coIds689.has(c))) {
          const candFold689 = foldAlnum(candStr689)
          const ownAll689 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
          const relFolds689 = rels689.flatMap((r) => [r?.title, ...(r?.titles || [])]).filter(Boolean).map(foldAlnum).filter(Boolean)
          const hasOwnHead689 = ownAll689.some((t) => {
            const raw = String(t || '').trim()
            const m = /^([^:：]+)\s*[:：]\s*\S/.exec(raw)
            const candKey = m ? m[1] : raw
            const fk = foldAlnum(candKey)
            return fk.length >= 10 && (candKey.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 2 &&
              candFold689.includes(fk) && !relFolds689.some((rf) => rf.includes(fk))
          })
          if (hasOwnHead689) return null
        }
      }
    }
    // R691-2: `All <M> [TV] Special Episodes` pack carrying `parent.year` for a 1-ep SPECIAL with own `Special <N>` synonym:
    // defer `release_year_mismatch` and `wrong_sibling:<parentId>` to exact manifest proof (`parentAllNumberedSpecialsPackOwnOrdinalFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const candStr691 = String(item?.title || '').normalize('NFKC')
      const allM691 = /\ball\s+0*(\d{1,3})\s+(?:tv\s+)?specials?(?:\s+episodes?)?\b/i.exec(candStr691)
      if (allM691) {
        const parents691 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()) && Number(r?.year) > 1950)
        if (parents691.length === 1 && Array.isArray(parents691[0].extras) && parents691[0].extras.length >= 2) {
          const allow691 = new Set(['release_year_mismatch', `wrong_sibling:${Number(parents691[0].id)}`])
          if (listing.conflicts.every((c) => allow691.has(c))) {
            const ownAll691 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
            const ordNums691 = [...new Set(ownAll691.map((t) => /\bspecial\s*0*(\d{1,3})\s*$/i.exec(String(t || '').trim())).filter(Boolean).map((m) => Number(m[1])).filter((n) => n >= 2))]
            const pYrs691 = [...candStr691.matchAll(/(?<!\d)(19[5-9]\d|20[0-3]\d)(?!\d)/g)].map((m) => Number(m[1]))
            if (ordNums691.length === 1 && Number(allM691[1]) >= ordNums691[0] &&
                (!pYrs691.length || pYrs691.every((y) => y === Number(parents691[0].year) || y === Number(target?.year)))) {
              return null
            }
          }
        }
      }
    }
    // R691-3: Non-video `<ParentMovie> ... Movie Specials` pack for a `SPECIAL` whose own title equals `<ParentMovie> Specials`:
    // defer `movie_for_extra_target` and `wrong_sibling:<parentMovieId>` to exact manifest proof (`parentMoviePackIncludesOwnMovieSpecialsFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) >= 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const candStr691m = String(item?.title || '').normalize('NFKC')
      if (/\bmovie\s+specials?\b/i.test(candStr691m)) {
        const parents691m = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && String(r?.format || '').toUpperCase() === 'MOVIE')
        if (parents691m.length === 1) {
          const allow691m = new Set(['movie_for_extra_target', `wrong_sibling:${Number(parents691m[0].id)}`])
          if (listing.conflicts.every((c) => allow691m.has(c))) {
            const pFolds691m = [...new Set([parents691m[0]?.title, ...(parents691m[0]?.titles || [])].filter(Boolean).map(foldAlnum).filter((f) => f.length >= 8))]
            const ownAll691m = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean).map(foldAlnum)
            const candFold691m = foldAlnum(candStr691m)
            if (pFolds691m.some((pf) => candFold691m.includes(pf) && ownAll691m.some((of) => of === `${pf}specials` || of === `${pf}special`))) {
              return null
            }
          }
        }
      }
    }
    // R708-3: TV/ONA sequel carrying a distinctive symbol-suffixed native title (`妖怪ウォッチ♪`) verbatim on a
    // TVDB-season-numbered pack listing (`Show.S05... (… / 妖怪ウォッチ♪)`), absent from all related serial TV/ONA
    // siblings: defer `wrong_sibling:<id>` to exact-count manifest proof (`symbolSuffixedNativeTitleTvdbSeasonPackFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['TV', 'TV_SHORT', 'ONA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 12 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || '')) &&
        listing.conflicts.every((c) => /^wrong_sibling:\d+$/.test(c))) {
      const relSerials708 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
        .filter((r) => ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))
      if (relSerials708.some((r) => ['PREQUEL', 'PARENT'].includes(String(r?.relationType || '').toUpperCase())) &&
          !relSerials708.some((r) => Number(r?.episodes) === Number(target.episodes))) {
        const relSerialTitles708 = relSerials708.flatMap((r) => r?.titles || []).map((t) => String(t || '').trim())
        const candRaw708 = String(item?.title || '')
        if (/(?:^|[^A-Za-z0-9])S0*[2-9](?![0-9E])/i.test(candRaw708) &&
            (target?.nativeTitles || []).some((nt) => {
              const s = String(nt || '').trim()
              return s.length >= 4 && /[♪☆★♡♥♫♩!！?？]$/.test(s) && candRaw708.includes(s) && !relSerialTitles708.some((rt) => rt.includes(s))
            })) {
          return null
        }
      }
    }
    // R710-2: Bilingual `<OwnLiteralMiniTheaterTitle> | <ParentTitle> Mini Theater` pack for a multi-ep mini-theater
    // ONA/SPECIAL/TV_SHORT with a `PARENT` serial (`Shanhe Jian Xin Xiao Juchang | Thousand Autumns Mini Theater`):
    // defer `wrong_sibling:<parentId>` to exact-count native-title manifest proof (`bilingualOwnMiniTheaterExactNativeRunFile`).
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['ONA', 'SPECIAL', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const parents710 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
        .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && Number(r?.id) > 0)
      if (parents710.length && listing.conflicts.every((c) => parents710.some((p) => c === `wrong_sibling:${Number(p.id)}`))) {
        const ownTitles710 = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
        const ownHasMini710 = [...ownTitles710, ...(target?.nativeTitles || [])].some((t) => /\b(?:xiao\s*juchang|mini\s*theater|mini\s*anime|short\s*anime|gekijou)\b|小剧场|小劇場|ミニアニメ/i.test(String(t || '')))
        const relAllFolds710 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
        const segs710 = String(item?.title || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/\s*[|｜/]\s*/).map((s) => s.replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '').trim()).filter(Boolean)
        if (ownHasMini710 && segs710.length >= 2) {
          const ownSegHit = segs710.some((seg) => {
            const sf = foldAlnum(seg)
            return sf.length >= 12 && ownTitles710.some((ot) => foldAlnum(ot) === sf) && !relAllFolds710.some((rf) => rf === sf || rf.includes(sf))
          })
          const glossSegHit = segs710.some((seg) => /\b(?:mini\s*theater|mini\s*anime|short\s*theater|theater|shorts?)\b/i.test(seg) &&
            parents710.some((p) => (p.titles || []).some((pt) => { const pk = foldAlnum(pt); return pk.length >= 6 && foldAlnum(seg).includes(pk) })))
          if (ownSegHit && glossSegHit) return null
        }
      }
    }
    // R713-1: 1-ep `SPECIAL` (`episodes === 1`, `nextEpisode === 1`) that is the sole `SPECIAL` linked to an
    // `ALTERNATIVE` `TV` sibling sharing its exact base title (`Pro Golfer Saru` vs `Pro Golfer Saru (1985)`):
    // when a non-video TV complete pack explicitly advertises `+ Specials`/`+ Special`/`+ SP` and its only listing
    // conflicts are `wrong_sibling:<altTvId>` / `release_year_mismatch`, defer to exact `TV Special` file proof.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        String(target?.format || '').toUpperCase() === 'SPECIAL' &&
        Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const rels713 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const altTvs713 = rels713.filter((r) => String(r?.relationType || '').toUpperCase() === 'ALTERNATIVE' && String(r?.format || '').toUpperCase() === 'TV' && Number(r?.id) > 0)
      const hasRivalSp713 = rels713.some((r) => String(r?.format || '').toUpperCase() === 'SPECIAL' && Number(r?.id) !== Number(target?.anilistId))
      const raw713a = String(item?.title || '').normalize('NFKC')
      if (altTvs713.length === 1 && !hasRivalSp713 && /\+\s*(?:specials?|sp)\b/i.test(raw713a)) {
        const allow713 = new Set([`wrong_sibling:${Number(altTvs713[0].id)}`, 'release_year_mismatch'])
        if (listing.conflicts.every((c) => allow713.has(c))) {
          const ownFolds713 = new Set([target?.title, target?.english, ...(target?.titles || [])].map(foldAlnum).filter((k) => k.length >= 8))
          const altBaseMatch713 = (altTvs713[0].titles || []).some((t) => {
            const stripped = String(t || '').normalize('NFKC').replace(/\s*\(\s*(?:19|20)\d\d\s*\)\s*$/, '').trim()
            return ownFolds713.has(foldAlnum(stripped))
          })
          if (altBaseMatch713) return null
        }
      }
    }
    // R714-2: Multi-ep `ONA`/`OVA`/`SPECIAL` bridging a `PREQUEL` (`episodes >= 6`) whose title equals target's
    // `>= 8`-alnum colon-head (`Xue Ying Lingzhu: Qiyu Pian`), matched by a non-video `<PrequelTitle> SP` pack:
    // defer `work_kind_for_series` (and `wrong_sibling:<preqId>`) to exact own + `(preq+ep)` manifest proof.
    if (inspectionEra().extraFileProof && (listing.conflicts || []).length > 0 &&
        ['ONA', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 2 &&
        !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(item?.title || ''))) {
      const clean714p = String(item?.title || '').normalize('NFKC')
        .replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
        .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '')
        .trim()
      const spM714p = /^(.+?)\s+(?:sp|special|specials)\s*$/i.exec(clean714p)
      if (spM714p) {
        const spHead = foldAlnum(spM714p[1])
        const preqs714 = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && Number(r?.episodes) >= 6 &&
            (r?.titles || []).some((pt) => foldAlnum(pt) === spHead))
        const ownColonHit = [target?.title, target?.english, ...(target?.titles || [])].some((t) => {
          const cm = /^([^:：]+)[:：]\s*.+$/.exec(String(t || '').normalize('NFKC').trim())
          return cm && foldAlnum(cm[1]) === spHead
        })
        const allow714 = new Set(['work_kind_for_series', ...preqs714.map((r) => `wrong_sibling:${Number(r.id)}`)])
        if (spHead.length >= 8 && preqs714.length && ownColonHit && listing.conflicts.every((c) => allow714.has(c))) {
          return null
        }
      }
    }
    return listing.conflicts.find((conflict) => !/^wrong_sibling\b/.test(conflict)) ?? listing.conflicts[0] ?? null
  } catch {
    return null
  }
}

/** The refusal of a row delivered without its files ever being read (an NZB: the Usenet downloader owns its delivery). */
export const UNREAD_DELIVERY_UNVERIFIED = 'unread_delivery_unverified'
/** Refusals that say a row is another work, not another episode, season or relative of the target (`ledger.lineOwnWorkOnly`). */
export const OTHER_WORK_REFUSALS = new Set(['no_match', 'alternative_names_other_work'])

/** The refusal of an adult-tracker row for a work AniList does not mark adult, without a listing (or hash) proof of its identity. */
export const ADULT_TRACKER_UNPROVEN = 'adult_tracker_unproven'

/** True for a row listed on the adult tracker (sukebei): its own host, or a sukebei listing page or download. */
export function adultTrackerRow (item) {
  if (item?.host === 'sukebei') return true
  return [item?.guid, item?.link, item?.nyaaUrl].some((url) => /^https?:\/\/sukebei\.nyaa\./i.test(String(url || '')))
}

/** True when the target is a work AniList marks neither adult nor Hentai (known: the target carries `mediaIsAdult: false`). */
function nonAdultTarget (target) {
  if (target?.mediaIsAdult !== false) return false
  return !(Array.isArray(target.mediaGenres) && target.mediaGenres.some((genre) => String(genre || '').toLowerCase() === 'hentai'))
}

/**
 * True for an adult-tracker row for a work AniList marks neither adult nor Hentai whose listing is not `verified` for the target and
 * whose hash the release index does not prove (`ADULT_TRACKER_UNPROVEN`; see `listingRefusal`). Only those two lift it: a SeaDex or
 * episode-title proof (`rowProof`) does not, since another work sharing a word of the title can carry either.
 * @param {any} item
 * @param {any} target
 */
export function adultTrackerUnproven (item, target) {
  return adultTrackerRow(item) && nonAdultTarget(target) && !listingVerified(item, target) && !hashProvenRow(target, item?.infoHash)
}

/**
 * Why the search ladder, the picker and NZB delivery may not take a row the resolver admitted, or null: the listing
 * verifier's contradiction (`listingContradiction`), or, for a row whose files nothing downloads before it is delivered
 * (an NZB), a missing proof. A torrent's doubt is settled by the files its delivery walk reads. An NZB's is settled by the
 * file list Anime Tosho catalogues for the torrent it posts (`item.listedFiles`, read by the walk's own check:
 * `listedFilesVerdict`), which decides whenever the row carries it; without one, only a single episode's listing `verified` for the
 * target (`listingVerified`) delivers it. `filesPending` (the picker, when the NZB screen will fetch that list before delivery):
 * a row with a hash and no list yet is ranked, and the screen settles it. Under `usenetFileProof` the screen reads the NZB's own
 * manifest (nzbManifest.js) first and hands its verdict in as `filesVerdict`; `manifestPending` (AutoGrab, which can fetch the NZB)
 * ranks a row with no hash as well.
 *
 * An adult-tracker row (`adultTrackerRow`) for a work AniList marks neither adult nor Hentai is refused
 * (`ADULT_TRACKER_UNPROVEN`) unless its listing is `verified` for the target or the release index proves its hash. The sukebei
 * escalation (cascadeSearch.js) looks there for adult OVAs AniList left unflagged, but a doubted row there is usually another
 * work that shares a word of the title: the walk's file proof cannot tell them apart (full-9a17c728 follow-up: AniList 101086
 * "Kokuhaku", a one-minute horror ONA, was delivered `[SakuraCircle] Kokuhaku...... - 01`, an adult DVD of another work).
 *
 * @param {import('./types.js').NyaaItem} item
 * @param {import('./types.js').GrabTarget} target
 * @param {{ filesPending?: boolean, manifestPending?: boolean, matchedEpisode?: number, filesVerdict?: string | null }} [opts]
 * @returns {string | null}
 */
/**
 * Proof that a search row holds the target's episode from evidence outside its name, or null: 'hash' when the release index proves a
 * file of its torrent (`hashProvenRow`), 'seadex' when SeaDex's listing for the target's own id names the key as a file of it
 * (`seadexProvenRow`), 'title' when a file of it spells the episode's own title (`episodeTitleProof`: Anime Tosho's file list bound to
 * the row's hash, else a one-file row's own title).
 * @param {any} item
 * @param {any} target
 * @returns {'hash' | 'seadex' | 'title' | null}
 */
export function rowProof (item, target) {
  if (hashProvenRow(target, item?.infoHash)) return 'hash'
  if (seadexProvenRow(item, target)) return 'seadex'
  const hash = String(item?.infoHash || '').toLowerCase()
  const listed = item?.listedFiles
  const files = listed && hash && String(listed.infoHash || '').toLowerCase() === hash && Array.isArray(listed.files)
    ? listed.files.map((/** @type {any} */ file) => String(file?.path || '')) : null
  if (files) return episodeTitleProofIndexes(files, target, String(listed.name || item?.title || '')).length ? 'title' : null
  return item?.isBatch !== true && episodeTitleProof(String(item?.title || ''), target) ? 'title' : null
}

export function listingRefusal (item, target, { filesPending = false, manifestPending = false, matchedEpisode, filesVerdict } = {}) {
  const contradiction = listingContradiction(item, target)
  if (contradiction) return contradiction
  if (adultTrackerUnproven(item, target)) return ADULT_TRACKER_UNPROVEN
  if (item?.kind !== 'nzb') return null
  // `filesVerdict`: the NZB screen's own reading of the post's files (`nzbDeliveryInspection`), which then decides in place of the
  // listed file list (null: no manifest could be read).
  const files = filesVerdict !== undefined ? filesVerdict : listedFilesVerdict(item, target, matchedEpisode)
  if (files) return files === 'accepted' ? null : UNREAD_DELIVERY_UNVERIFIED
  // `manifestPending`: the screen reads the NZB itself before delivery (AutoGrab), so a row with no hash is ranked too.
  const readable = /^[a-f\d]{40}$/i.test(String(item.infoHash || '')) || (manifestPending && !!(item.nzbUrl || item.link))
  return listingVerified(item, target, true) || (filesPending && readable) ? null : UNREAD_DELIVERY_UNVERIFIED
}

/**
 * Foreign / RAW rows that still resolve to this target.
 *
 * Prefer English when it exists. When the English-translated category is empty,
 * these rows are approved for AutoGrab too (RAW / any language beats nothing).
 *
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @returns {Promise<Array<{ item: import('./types.js').NyaaItem, languageLabel: string }>>}
 */
export async function listForeignMatches (items, target) {
  /** @type {Array<{ item: import('./types.js').NyaaItem, languageLabel: string }>} */
  const out = []
  for (const item of items || []) {
    if (!item?.fallbackLanguage) continue
    let parsed
    try {
      parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
    } catch {
      continue
    }
    // A scan that only names the miss (`foreign_only`), delivering nothing: the contradiction alone refuses.
    if (!(await judgeRelease(item, target, parsed, { listing: 'contradiction', gate: 'foreign' })).ok) continue
    out.push({
      item,
      languageLabel: String(item.languageLabel || 'Non-English')
    })
  }
  return out
}

/**
 * Cheap Wave C gate: stop at the first *alive* acceptable candidate (no rank/sort).
 * Dead-only pools (e.g. SeaDex with 0 seeders) must still allow Nyaa/Sukebei fallback.
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} [settings]
 * @param {{ isSeenHash?: (h: string) => boolean, isClaimed?: (id: number, ep: number) => boolean }} [ledger]
 */
export async function hasAcceptableRelease (items, target, settings = getSeasonalSettings(), ledger = {}, opts = {}) {
  const usenetPickable = usenetDownloadReady(settings.usenet)
  // `requireSingle` asks the stricter question "do we have the actual episode yet?".
  // A pack satisfies the target but is the worse answer, so callers deciding whether to
  // keep searching use it: finding a batch must not stop the ladder while a single
  // episode is still one query away. Only meaningful for multi-episode targets — for a
  // movie there is no single to hold out for.
  const requireSingle = !!opts.requireSingle && Number(target.latestAired) > 1
  /**
   * Stop only on a deliverable release (`ledger.stopOnDeliverable`, AutoGrab and the benchmark from profile v34): one that
   * passes identity, is alive, is trusted (the tracker's flag, or a group the user trusts by name: `isTrusted`),
   * is at the preferred resolution, and passes the user's own filters (`settings`, not the ranking relaxation, and never
   * the caller's trust waiver). A lower resolution, an untrusted copy or a filtered group is a lead that keeps the search
   * going, not a find.
   */
  const deliverableOnly = ledger.stopOnDeliverable === true
  const userSettings = deliverableOnly && ledger.userSettings ? ledger.userSettings : settings
  const acceptSettings = deliverableOnly ? userSettings : rankingSettings(settings)
  const acceptTarget = deliverableOnly ? target : rankingTarget(target)
  const preferredRes = deliverableOnly ? (target.resolution || userSettings.resolution || '') : ''
  /**
   * And only on one whose availability and size are known (`ledger.stopOnLiveInBand`, profile v48): its seeders counted and
   * live (an uncounted swarm is no find; `aliveRank` lets it through), and its size known and at or under the setting (an
   * unknown size may be anything). Such a row is a lead: the next tier is asked.
   */
  const liveInBandOnly = deliverableOnly && ledger.stopOnLiveInBand === true

  for (const item of items || []) {
    if (item.kind === 'nzb' && !usenetPickable) continue
    // During the English ladder, foreign/RAW rows must not stop the search early.
    // After the all-anime category merges them, pickAcceptableRelease may still
    // approve them when nothing English survived.
    if (item.fallbackLanguage) continue
    let parsed
    try {
      parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
    } catch {
      continue
    }
    const resolved = await judgeRelease(item, target, parsed, { gate: 'ladder' })
    if (!resolved.ok) continue
    if (requireSingle && parseEpisodeField(parsed.episodeNumber).single == null) continue
    const kind = item.kind === 'nzb' ? 'nzb' : 'torrent'
    // Wave C should still run when only dead torrents passed soft filters
    if (!aliveRank({ ...item, kind })) continue
    const parsedForFilter = {
      ...parsed,
      episodeNumber: resolved.episode,
      releaseGroup: parsed.releaseGroup || item.releaseGroup || ''
    }
    const verdict = acceptCandidate(item, parsedForFilter, acceptTarget, acceptSettings, {
      episodeResolved: true,
      seenHash: !!(item.infoHash && ledger.isSeenHash?.(item.infoHash)),
      claimedEpisode: !!ledger.isClaimed?.(target.anilistId, target.nextEpisode)
    })
    if (!verdict.ok) continue
    // An untrusted row taken only after every trusted one never ends discovery: a later query may still find a trusted copy. Nor
    // does a row only an id lead found (`idLead`), which the picker takes after every listed one.
    if (verdict.untrustedLast || item.idLead === true) continue
    if (deliverableOnly && (!isTrusted(item, parsed, trustedGroupsOf(settings)) || (preferredRes && !matchesPreferredResolution(item.title, parsed, preferredRes)))) continue
    if (liveInBandOnly && !(kind === 'torrent' && Number.isFinite(Number(item.seeders)) && item.seeders != null && Number(item.seeders) > 0)) continue
    // `ledger.stopOnVerifiedName` (the index): only a copy whose name the listing verifier reads as the target ends discovery; one the
    // title gate lets through on a loose reading is a lead (frame-size replay of 0a599fd1: `[Chihiro] Tonari no Kaibutsu-kun [1920x1080]`,
    // another work, stopped the search for 3130 Kaibutsu-kun (1980) before [Conan06]'s batch was found).
    if (ledger.stopOnVerifiedName === true && verifyBenchmarkCandidate({ title: item.title, pubDate: item.pubDate || item.date }, target).verdict !== 'verified') continue
    // Built as the picker builds it (`collectAccepted`), so the pack test reads the same fields.
    const candidate = toRankCandidate(item, parsedForFilter, {
      target,
      trustedGroups: trustedGroupsOf(settings),
      originalParsed: parsed,
      extra: {
        releaseEpisode: parseEpisodeField(parsed?.episodeNumber).single,
        releaseEpisodeLabel: String(parsed?.episodeNumber ?? '')
      }
    })
    // A pack that only might hold a one-episode target is a lead, not a find: the walk still
    // inspects it, but it must not end discovery before the query that names the target.
    if (unprovenPackForSingleTarget(candidate, target, ledger)) continue
    // Deliberately strict: a measured-oversize row never ends discovery, even though the
    // final picker may later fall back to the oversized tier. Stopping here would
    // skip the later waves that might still carry an in-band copy.
    if (settings.autoGrabSize && SIZE_BAND_NAMES.includes(settings.autoGrabSize)) {
      const band = sizeBand(bytesPerEpisode(candidate), episodeMinutesForSize(target), pickSizeBandUnits(ledger))
      if ((band !== 'unknown' || liveInBandOnly) && !(SIZE_BAND_NAMES.indexOf(band) >= 0 && SIZE_BAND_NAMES.indexOf(band) <= SIZE_BAND_NAMES.indexOf(settings.autoGrabSize))) continue
    }
    // A row the picker is going to hold must not stop the search. This gate exists to end
    // the cascade early once the episode is in hand, and a closed ladder rung means it is
    // not: stopping here would abandon exactly the later waves that might carry the group
    // being waited for, and the sweep would report a find it then refused to commit to.
    if (!groupAdmissibleNow(parsedForFilter.releaseGroup, target, settings)) continue
    return true
  }
  return false
}

/**
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} [settings]
 * @param {{ isSeenHash?: (h: string) => boolean, isClaimed?: (id: number, ep: number) => boolean, preferDelivery?: 'auto' | 'torrent' | 'usenet', confirmListingZeros?: boolean, confirmListingZerosPublic?: boolean, sizeBandUnits?: 'binary' | 'decimal', packSizeBySelectedFiles?: boolean, oversizeWalkProof?: boolean, selectedFilesOverBand?: string[], selectedFilesVerified?: string[], selectedFilesBytesPerEpisode?: Record<string, number>, [key: string]: any }} [ledger]
 */
export async function pickAcceptableRelease (items, target, settings = getSeasonalSettings(), ledger = {}) {
  /**
   * Rows added only by `deepenSaturated` (`deepPage: true`, page >= 2 of a saturated query on the server) stay behind the
   * page-1 pool: page-1 rows are picked first undisturbed, and deep-page rows are picked from only when page-1 gives nothing
   * (or in `selectVerifiedRelease` when the page-1 walk fails to deliver a counted release).
   */
  const rawPool = Array.isArray(items) ? items : []
  const deep = rawPool.filter((item) => item?.deepPage === true)
  if (deep.length && deep.length < rawPool.length) {
    const primary = await pickAcceptableRelease(rawPool.filter((item) => item?.deepPage !== true), target, settings, ledger)
    if (primary.ok) return primary
    const deeper = await pickAcceptableRelease(deep, target, settings, ledger)
    const skips = [...(primary.skips || []), ...(deeper.skips || [])]
    const chosen = deeper.ok ? deeper : primary
    const seederScrapes = [...(primary.pick?.seederScrapes || []), ...(deeper.pick?.seederScrapes || [])]
    return { ...chosen, skips, ...(seederScrapes.length ? { pick: { ...chosen.pick, seederScrapes } } : {}) }
  }
  /**
   * A walk's re-pick after a release's files contradicted the target (`ledger.contradictedFamiliesLast`, the families
   * `deliveryAttemptFamily` gives those releases; verifiedSelection.js `walkContradictedSiblingsLast`) picks from that release's
   * same-name siblings (same group and name, another resolution, codec or checksum) only when every other row gives nothing, in its
   * own pass, as the loose-name rows below. They share its files' naming, so they read the same; the split crosses the trust tiers,
   * which the comparator's own family spread does not. Nothing is refused. Both passes' skips and tracker receipts are reported.
   */
  if (Array.isArray(ledger?.contradictedFamiliesLast) && ledger.contradictedFamiliesLast.length) {
    const families = new Set(ledger.contradictedFamiliesLast)
    const pool = Array.isArray(items) ? items : []
    const siblings = []
    for (const item of pool) {
      let parsed = null
      try { parsed = applyIndexerMetadata(await parseReleaseTitle(item?.title || ''), item) } catch {}
      const family = deliveryAttemptFamily({ ...item, ...(parsed ? { parsed } : {}) })
      if (family && families.has(family)) siblings.push(item)
    }
    const rest = { ...ledger }
    delete rest.contradictedFamiliesLast
    if (siblings.length && siblings.length < pool.length) {
      const others = await pickAcceptableRelease(pool.filter((item) => !siblings.includes(item)), target, settings, rest)
      if (others.ok && !others.item?.fallbackLanguage) return others
      const later = await pickAcceptableRelease(siblings, target, settings, rest)
      // The language rule outranks the split, as in the loose-name split below: an English sibling goes before a fallback-language pick.
      if (others.ok && !(later.ok && !later.item?.fallbackLanguage)) return others
      const skips = [...(others.skips || []), ...(later.skips || [])]
      const chosen = later.ok ? later : others
      const seederScrapes = [...(others.pick?.seederScrapes || []), ...(later.pick?.seederScrapes || [])]
      return { ...chosen, skips, ...(seederScrapes.length ? { pick: { ...chosen.pick, seederScrapes } } : {}) }
    }
    return pickAcceptableRelease(items, target, settings, rest)
  }
  /**
   * A walk's re-pick after the walk proved a loosely named row is not the target (`ledger.looseNamesLast`, verifiedSelection.js
   * `walkLooseNamesLast`) picks from the rows that name the target only loosely (looseName.js `namesTargetLoosely`: `Natsume
   * Yuujinchou Shichi` for `Natsume Yuujinchou`, `Kekkon Yubiwa Monogatari` through the stem `Monogatari`) only when the rows that
   * name it outright give nothing, in its own pass, as the past-count rows below. Nothing is refused, and each pass keeps every
   * other order (the trust policy's untrusted-last tiers included). Both passes' skips and tracker receipts are reported, in order.
   */
  // `parentNamesLast` (verifiedSelection.js `walkParentNamesLoose`): after a row naming an extra only by its parent proved not to be it,
  // such rows are taken after the rows naming the extra itself and before the loose ones, with the same passes and language rule.
  const parentLast = ledger?.parentNamesLast === true && ledger?.walkParentNamesLoose === true
  if (ledger?.looseNamesLast === true || parentLast) {
    const pool = Array.isArray(items) ? items : []
    const loose = []
    const byParent = []
    for (const item of pool) {
      let parsed = null
      try { parsed = applyIndexerMetadata(await parseReleaseTitle(item?.title || ''), item) } catch {}
      if (!parsed) continue
      const opts = { proof: rowProof(item, target), joinedOwn: ledger?.walkParentNamesLoose === true }
      // The tiers run own, parent-named, loose: once the parent tier applies, loose rows go after it whether or not one of them has proved
      // not to be the target (rebuild-1108d 21255/6, Sound! Euphonium shorts: after an FFF volume pack named by the parent proved not to be
      // the special, [Glenn]'s loosely named `Hibike! Euphonium - Todoketai Melody` film went ahead of the parent-named [DB] pack that
      // delivered it, and the walk ran out of inspections).
      if ((ledger?.looseNamesLast === true || parentLast) && namesTargetLoosely(item, parsed, target, opts)) loose.push(item)
      else if (parentLast && namesTargetByParentOnly(item, parsed, target, opts)) byParent.push(item)
    }
    /** The first list's pick unless it gives nothing (or only a fallback-language copy the later list beats in English). */
    const namedFirst = async (/** @type {any[]} */ named, /** @type {any[]} */ later, /** @type {(list: any[]) => Promise<any>} */ pickNamed) => {
      const first = await pickNamed(named)
      if (first.ok && !first.item?.fallbackLanguage) return first
      const looser = await pickPastCountSplit(later, target, settings, ledger)
      // The language rule outranks the name split: English wins whenever it exists, so an outright-named row from the
      // fallback-language pass (`[KnF] … [Spanish Sub]`) goes after a loosely named English one (`Kino's Journey (Kino no Tabi) -
      // Movie 2 … Land of Illness`; trustall A/B row 2175). Two fallback-language picks keep the name order.
      if (first.ok && !(looser.ok && !looser.item?.fallbackLanguage)) return first
      const skips = [...(first.skips || []), ...(looser.skips || [])]
      const chosen = looser.ok ? looser : first
      const seederScrapes = [...(first.pick?.seederScrapes || []), ...(looser.pick?.seederScrapes || [])]
      return { ...chosen, skips, ...(seederScrapes.length ? { pick: { ...chosen.pick, seederScrapes } } : {}) }
    }
    const ownFirst = async (/** @type {any[]} */ list) => {
      // A parent-named copy whose stated source is better than every own-named copy's stated source keeps its place: the tier rescues
      // extras whose own copy was loose, it never swaps a Blu-ray pack for a lower-source own copy (owner 2026-11-08: "Some get worse: a few
      // swaps go from a Blu-ray rip to a web rip"; R82 "Keep franchise packs"). 87486 MHA Sukue Kyuujo Kunren: the franchise BD pack gave
      // way to an AMZN WEB-DL; 20687 Mikakunin OAD: [aro] BD to a DVD copy. Own copies stating no source compare with nothing (126661 MHA
      // Epilogue Plus: the special's own [PlusUltraSubs] copy still goes ahead of the film's BD packs).
      const tierOf = (/** @type {any} */ item) => SOURCE_TIER[detectSourceClass(item?.title || '')] ?? null
      const ownStated = list.filter((item) => !byParent.includes(item)).map(tierOf).filter((t) => t != null)
      const bestOwn = ownStated.length ? Math.max(...ownStated) : null
      const parentRows = byParent.filter((item) => list.includes(item) && !(bestOwn != null && (tierOf(item) ?? -1) > bestOwn))
      if (!(parentRows.length && parentRows.length < list.length)) return pickPastCountSplit(list, target, settings, ledger)
      const split = await namedFirst(list.filter((item) => !parentRows.includes(item)), parentRows, (own) => pickPastCountSplit(own, target, settings, ledger))
      // A split that gives nothing reports what the rows give unsplit: the walk's failure reason decides the Usenet fallback (a dead copy's
      // `no_seeders` opens it, the own tier's `no_match` does not). The first cut reported the own tier's reason: 82 of the 3,308 failing
      // rebuild-1108d answers went no_seeders -> no_match and never asked Usenet (at-twins-ab swap82, 2026-11-08).
      return split.ok ? split : pickPastCountSplit(list, target, settings, ledger)
    }
    if (loose.length && loose.length < pool.length) {
      const split = await namedFirst(pool.filter((item) => !loose.includes(item)), loose, ownFirst)
      // A loose split the parent tier alone brought in reports the unsplit reason when it finds nothing, as the parent split does (19845 eps
      // 2-10 went no_seeders -> no_match and skipped Usenet on 68939955). Under the walk's own `looseNamesLast` the split's reason stands.
      return split.ok || ledger?.looseNamesLast === true ? split : ownFirst(pool)
    }
    if (byParent.length) return ownFirst(pool)
  }
  return pickPastCountSplit(items, target, settings, ledger)
}

/**
 * `pickAcceptableRelease` without the loose-name split.
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {any} settings
 * @param {any} ledger
 */
async function pickPastCountSplit (items, target, settings, ledger) {
  /**
   * A walk's re-pick (`ledger.pastCountLast`, verifiedSelection.js, benchmark profile v81) picks from the rows whose listing
   * states an episode past a movie's, OVA's or special's own count (`statedNumberPastCount`: TV episodes, runs past the count)
   * only when the other rows give nothing, in its own pass, as the id leads below. Nothing is refused: once the walk has
   * attempted or refused every other row, they are picked from alone, in the comparator's order. One Piece Movie 4 spent 12 of
   * its 15 inspections on `[ToonsHub] One Piece EP1156`-`EP1180`. Both passes' skips and tracker receipts are reported, in order.
   */
  if (ledger?.pastCountLast === true) {
    const pool = Array.isArray(items) ? items : []
    const pastCount = pool.filter((item) => statedNumberPastCount(item?.title, target) != null)
    if (pastCount.length && pastCount.length < pool.length) {
      const own = await pickListedThenLeads(pool.filter((item) => !pastCount.includes(item)), target, settings, ledger)
      if (own.ok) return own
      const past = await pickListedThenLeads(pastCount, target, settings, ledger)
      const skips = [...(own.skips || []), ...(past.skips || [])]
      const chosen = past.ok ? past : own
      const seederScrapes = [...(own.pick?.seederScrapes || []), ...(past.pick?.seederScrapes || [])]
      return { ...chosen, skips, ...(seederScrapes.length ? { pick: { ...chosen.pick, seederScrapes } } : {}) }
    }
  }
  return pickListedThenLeads(items, target, settings, ledger)
}

/**
 * `pickAcceptableRelease` without the past-count split.
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {any} settings
 * @param {any} ledger
 */
async function pickListedThenLeads (items, target, settings, ledger) {
  /**
   * Rows only an id lead found (`idLead`: the parent's AniDB id, the release index) are picked from only when the rows the
   * target's own routes and hosts listed give nothing: not in the same pool, where they would change what the listed rows are
   * judged against (an English lead ends the fallback-language pass that took a listed RAW, a lead `v2` supersedes a listed
   * `v1`). A show its own search serves keeps that search's pick; once the walk has refused or exhausted every listed row, the
   * leads are picked from alone. The skips of both passes are reported, and so are both passes' tracker receipts
   * (`pick.seederScrapes`, in the order they were taken: profile v76), so a replay can serve every scrape the two passes made.
   */
  const pool = Array.isArray(items) ? items : []
  // `trustedLeadsListed` (index, 2026-11-08): a lead the tracker's trusted flag vouches for (`item.trusted`, Nyaa's flag, lent to an Anime
  // Tosho row by its Nyaa twin) is picked with the listed rows. rebuild-1108d 13357 High School DxD Specials eps 1-6: the trusted [FFF]
  // season-1 BD packs came only from the parent-AniDB-id route, and 13 listed multi-season packs used all 15 inspections before any lead.
  const trustedListed = ledger?.trustedLeadsListed === true
  // A row only the show's parent name found (`parentNameLead`, cascadeSearch, open-work 8.30) is never promoted by its trusted flag: a
  // franchise's trusted packs then took the inspections the show's own copy needed (comparison of 21 Nov: HELLSING OVA, Aa! Megami-sama!
  // Sorezore no Tsubasa ran out of attempts).
  const promoted = (item) => item?.idLead === true && item?.trusted === true && item?.parentNameLead !== true
  if (trustedListed && pool.some(promoted)) {
    // A pick that finds nothing reports what the rows give without the flag: the failure reason opens or closes the Usenet step (110578/1
    // went no_seeders -> wrong_episode on 275bddf2 and no longer asked Usenet).
    const joined = await pickFromPoolLeadsApart(pool.filter((item) => item?.idLead === true && !promoted(item)), items, target, settings, ledger)
    return joined.ok ? joined : pickListedThenLeads(items, target, settings, { ...ledger, trustedLeadsListed: false })
  }
  return pickFromPoolLeadsApart(pool.filter((item) => item?.idLead === true), items, target, settings, ledger)
}

/**
 * The listed rows' pick, or (when they give nothing) the leads' pick.
 * @param {any[]} leads the rows held back @param {any} items @param {any} target @param {any} settings @param {any} ledger
 */
async function pickFromPoolLeadsApart (leads, items, target, settings, ledger) {
  const pool = Array.isArray(items) ? items : []
  if (!leads.length || leads.length === pool.length) return pickFromPool(items, target, settings, ledger)
  const listed = await pickFromPool(pool.filter((item) => !leads.includes(item)), target, settings, ledger)
  if (listed.ok) return listed
  const led = await pickFromPool(leads, target, settings, ledger)
  const skips = [...(listed.skips || []), ...(led.skips || [])]
  const chosen = led.ok ? led : listed
  const seederScrapes = [...(listed.pick?.seederScrapes || []), ...(led.pick?.seederScrapes || [])]
  return { ...chosen, skips, ...(seederScrapes.length ? { pick: { ...chosen.pick, seederScrapes } } : {}) }
}

/**
 * One pool's pick (`pickAcceptableRelease` without the id-lead split).
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {any} settings
 * @param {any} ledger
 */
async function pickFromPool (items, target, settings, ledger) {
  const seederScrapes = []
  const result = await pickRelease(items, target, settings, ledger, seederScrapes)
  if (seederScrapes.length) result.pick = { ...result.pick, seederScrapes }
  return result
}

async function pickRelease (items, target, settings, ledger, seederScrapes) {
  /** @type {import('./types.js').GrabEvent[]} */
  const skips = []
  const groups = groupLadder(target, settings)
  const preferredRes = target.resolution || settings.resolution
  /** @type {PickAttempt[]} */
  const attempts = []
  /** @type {Record<string, number>} */
  const reasons = {}
  let rejected = 0

  // Curated rows with no size yet: read it from the .torrent before the size-band gate
  // runs. SeaDex usually already published file lengths (filled in cascade); this is the
  // fallback for the few that did not. Non-curated rows are left alone.
  //
  // Same torrent from two hosts (or two query roles) is one candidate. Concatenating
  // AnimeTosho `seeders: null` beside the Nyaa twin with 202 left AutoGrab treating them
  // as rivals — Death Note's Nyaa 1193069 showed twice, `or_bare` and `or_pack`.
  const pool = mergeByHash(items || [], [])

  // Only worth the network when a size preference exists to spend it on — with
  // `autoGrabSize: ''` the band gate below is inert and every fetched byte count would be
  // read by nothing. Results are cached in `curatedSize.js`, so repeated polls of the same
  // show do not re-download the same `.torrent`.
  // An answer-driven (strict benchmark) ledger lets its transport own the timeout (curatedSize.js).
  if (settings.autoGrabSize) await hydrateCuratedUnknownSizes(pool, ...(ledger?.answerDriven === true ? [{ unbounded: true }] : []))

  /** @type {Array<{
   *   item: import('./types.js').NyaaItem,
   *   parsed: any,
   *   resolved: { episode: number },
   *   qualityScore: number,
   *   totalScore: number,
   *   preferenceRank: number,
   *   seeders: number,
   *   trusted: boolean,
   *   seadex?: boolean,
   *   seadexBest?: boolean,
   *   kind: 'torrent' | 'nzb',
   *   host?: string,
   *   resMatch: boolean
   * }>} */
  const accepted = []
  const trustedFirst = settings.trustedFirst !== false
  const preferDelivery = ledger.preferDelivery || settings.usenet?.preferDelivery || 'auto'
  // Indexer-on is not enough — NZB must have SABnzbd/NZBGet or an NNTP provider.
  const usenetPickable = usenetDownloadReady(settings.usenet)
  const sortEngine = sortEngineFromSettings(settings)
  // A replay of a profile before v94 (`ledger.legacyStanding`, set only by the strict report): the standing and group rules
  // that profile ran (sortEngine.js `compareSortPrelude`, knownGroup.js `groupStandingRank`), so its recorded picks replay.
  const legacyStanding = ledger?.legacyStanding === true
  // A replay of v94 (`ledger.withoutKnownEvidence`, the strict report): the groups known only by their record
  // (knownGroupEvidence.js) stand as named, as v94 ranked them.
  const withoutKnownEvidence = ledger?.withoutKnownEvidence === true
  // A replay of v94 or v96 (`ledger.spanBySize`, the strict report): a pack's span and whole size ranked as they ran
  // (sortEngine.js `compareStandingOrder`).
  const spanBySize = ledger?.spanBySize === true
  // A replay of a profile before the viewing rows (`ledger.withoutViewingFactors`, the strict report): the score as it ran,
  // without Uncensored, Chapters, Hardsub and Dub only (sortEngine.js `viewingFactorRows`).
  const withoutViewingFactors = ledger?.withoutViewingFactors === true
  // The viewer's audio language for the score's Dub only row; a caller's own values win.
  const rankSettings = { ...viewerLanguages(), ...settings }

  // Relaxed accept: no exclusive group×res hard slots. Blacklist / remake / trust still hard.
  const acceptSettings = rankingSettings(settings)
  const acceptTarget = rankingTarget(target)
  // Resolved once — it reads localStorage, and the comparator runs it per comparison.
  const groupPrefs = groupPreferencesFor(target, settings)
  // Every parsed search row's episodes by group, so each accepted row knows whether its group carries the show
  // (`lineCoverage.js`): filled while parsing, read by `screenAccepted`.
  /** @type {Map<string, Set<number>>} */
  const lineEpisodes = new Map()
  // Curated (SeaDex-best) copies the pool holds that are another episode's: what they state says nothing of THIS episode's picture.
  /** @type {string[]} */
  const curatedElsewhere = []

  /**
   * @param {import('./types.js').NyaaItem[]} pool
   * @param {{ allowFallbackLanguage?: boolean }} [passOpts]
   */
  async function collectAccepted (pool, passOpts = {}) {
    const allowFallbackLanguage = !!passOpts.allowFallbackLanguage
    for (const item of pool) {
      // Skip NZB when Usenet is off or no download client/provider is configured.
      if (item.kind === 'nzb' && !usenetPickable) continue
      // Prefer English. Only when that pool is empty do we approve RAW / any language.
      if (item.fallbackLanguage && !allowFallbackLanguage) continue
      if (!item.fallbackLanguage && allowFallbackLanguage) continue

      let parsed
      try {
        parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
      } catch {
        rejected++
        reasons.parse_failed = (reasons.parse_failed || 0) + 1
        skips.push({ status: 'skipped', reason: 'parse_failed', title: item.title, updatedAt: Date.now() })
        continue
      }

      // Proof outside the name (`rowProof`: the release index proves a file of this torrent, or its file names spell the episode's own
      // title) admits a row its name refuses, as the target's episode; every filter below still runs, and such rows rank last.
      const judged = await judgeRelease(item, target, parsed, { filesPending: ledger.nzbFilesPending === true,
        manifestPending: ledger.nzbManifestPending === true, proof: true, gate: 'picker' })
      const resolved = judged.resolved
      const refusal = judged.reason
      const proof = judged.proof || null
      // The group's line of THIS show (owner 2026-11-01 "AutoGrab continuity first"; coordinator 2026-11-11). `ledger.lineOwnWorkOnly`
      // (the index): a row refused as another work (`OTHER_WORK_REFUSALS`: its name is no name of the target) adds nothing to its
      // group's line; the target's own rows and its relations' (another episode, season, part, sibling) still do. Without the flag every
      // parsed row counts, as before. Failing case: round 26 A/B r26i, To Be Hero X 156092, where SubsPlease's batches of two other
      // shows a title search returned ("... Sound of Heroes (01-24)", "... Hero Academia Illegals (01-13)") put its copy first.
      // The name gives an untrusted upload no standing where that name's uploads are normally Nyaa-trusted (`ledger.trustedNameNeedsTrust`;
      // see the candidate below). Decided here, before the line is read, and on every place the name can stand in the title
      // (`namesNormallyTrustedGroup`: security audit 2026-11-12, a tag before the name hid it from the parsed group). Such a row counts
      // toward nobody's line: one real earlier episode of the group was enough to hand the fake "this group carries the show".
      const nameWithoutStanding = ledger?.trustedNameNeedsTrust === true && item?.kind !== 'nzb' &&
        !isTrusted(item, { ...parsed, releaseGroup: parsed.releaseGroup || item.releaseGroup || '' }, trustedGroupsOf(settings)) &&
        (namesNormallyTrustedGroup(parsed.releaseGroup || item.releaseGroup || '', item?.title) ||
          // the group the standing code itself reads (sortEngine.js `releaseGroupKey`, lineCoverage.js), at any length
          knownGroupSignals(statedGroup(parsed.releaseGroup || item.releaseGroup || '', item?.title)).includes('T'))
      if (!nameWithoutStanding && !(ledger.lineOwnWorkOnly === true && !judged.ok && OTHER_WORK_REFUSALS.has(String(refusal || '').split(':')[0]))) recordLineEpisodes(lineEpisodes, parsed, item)
      if (!judged.ok) {
        if (item?.seadexBest === true && /^wrong_episode/.test(String(refusal || ''))) curatedElsewhere.push(String(item.title || ''))
        rejected++
        reasons[refusal] = (reasons[refusal] || 0) + 1
        skips.push({
          anilistId: target.anilistId,
          episode: target.nextEpisode,
          status: 'skipped',
          reason: refusal,
          title: item.title,
          group: parsed.releaseGroup,
          updatedAt: Date.now()
        })
        continue
      }

      const parsedForFilter = {
        ...parsed,
        episodeNumber: resolved.episode,
        releaseGroup: parsed.releaseGroup || item.releaseGroup || ''
      }
      const verdict = acceptCandidate(item, parsedForFilter, acceptTarget, acceptSettings, {
        episodeResolved: true,
        seenHash: !!(item.infoHash && ledger.isSeenHash?.(item.infoHash)),
        claimedEpisode: !!ledger.isClaimed?.(target.anilistId, target.nextEpisode)
      })

      if (!verdict.ok) {
        rejected++
        reasons[verdict.reason] = (reasons[verdict.reason] || 0) + 1
        skips.push({
          anilistId: target.anilistId,
          episode: target.nextEpisode,
          status: 'skipped',
          reason: verdict.reason,
          title: item.title,
          group: parsedForFilter.releaseGroup,
          hash: item.infoHash,
          displayTitle: target.displayTitle,
          cover: target.cover,
          updatedAt: Date.now()
        })
        continue
      }

      /**
       * A raw disc dump is not a playable episode. The modal still lists them (pushed down
       * the head by `arrangeLadder`); AutoGrab must not start one unattended — measured on
       * Death Note / Cowboy Bebop, a BDMV row can outscore every encode and would otherwise
       * be taken the moment sections 1–5 claim nothing.
       */
      if (!isIdentifiable({ title: item.title, parsed: parsedForFilter })) {
        if (ledger?.allowExternalPlayerFallback !== true) {
          rejected++
          reasons.raw_disc = (reasons.raw_disc || 0) + 1
          skips.push({
            anilistId: target.anilistId,
            episode: target.nextEpisode,
            status: 'skipped',
            reason: 'raw_disc',
            title: item.title,
            group: parsedForFilter.releaseGroup,
            hash: item.infoHash,
            displayTitle: target.displayTitle,
            cover: target.cover,
            updatedAt: Date.now()
          })
          continue
        }
      }

      /**
       * The group ladder, gated on the *unrelaxed* target and settings.
       *
       * `acceptCandidate` above was handed `rankingSettings(settings)`, which blanks
       * `groups` precisely so a group preference becomes a ranking input instead of a hard
       * slot. That relaxation is right for a preference and wrong for a lock: reading the
       * ladder off `acceptSettings` would blank it here, on the one path — unattended — the
       * lock exists for. So it reads `settings` and `target` directly.
       *
       * Held rows are reported as `wrong_group`, the reason code the UI already knows how to
       * explain, rather than dropped silently. Nothing is committed while a rung is still
       * closed, and the next sweep re-asks with a later clock.
       */
      // The name gives an untrusted upload no standing where that name's uploads are normally Nyaa-trusted (`ledger.trustedNameNeedsTrust`;
      // security audit 2026-11-11, owner: "nyaa can host false malware releases for a while masquerading as known groups"; the reading and
      // its size decided by the coordinator on the owner's behalf: build 275bddf2, 417 automatic picks on 35 shows, 403 of them untrusted
      // "[HorribleSubs] ... (Unofficial Batch)" uploads). "Normally trusted" is the known-groups record's own signal T
      // (knownGroupEvidence.js: 10+ trusted uploads, half or more of the name's). Such a row is no preferred group's, opens no ladder
      // step, is not the group last used and stands as a named, unknown uploader's copy; it is refused nothing and can still be the pick.
      // A copy the tracker flags, SeaDex lists or the viewer trusts by name is not touched, and neither is a name without that signal.
      // (`nameWithoutStanding`, decided above.) It also carries no line (lineCoverage.js `markLineRuns`) and revises no other row
      // (`markSupersededVersions`, `markOwnRevisions`).
      if (!groupAdmissibleNow(nameWithoutStanding ? '' : parsedForFilter.releaseGroup, target, settings)) {
        rejected++
        reasons.wrong_group = (reasons.wrong_group || 0) + 1
        skips.push({
          anilistId: target.anilistId,
          episode: target.nextEpisode,
          status: 'skipped',
          reason: 'wrong_group',
          title: item.title,
          group: parsedForFilter.releaseGroup,
          hash: item.infoHash,
          displayTitle: target.displayTitle,
          cover: target.cover,
          detail: heldForGroupDetail(target, settings),
          updatedAt: Date.now()
        })
        continue
      }

      // Built through the shared factory, so AutoGrab and the modal hand the comparator
      // identical objects. Hand-rolling this shape is what silently disabled every quality
      // axis here: the scorer reads `title`/`parseObject`, which the old literal never set.
      accepted.push(toRankCandidate(item, parsedForFilter, {
        trustedGroups: trustedGroupsOf(settings),
        preferredResolution: preferredRes,
        preferredCodecs: sortEngine.preferredCodecs,
        preferenceRank: nameWithoutStanding
          ? preferenceRank({ ...parsedForFilter, releaseGroup: '' }, target, settings, { ...item, releaseGroup: '' })
          : preferenceRank(parsedForFilter, target, settings, item),
        // Lets a batch's size be divided by the episodes it actually covers. Both are
        // needed: `target` supplies the aired count for an untagged pack, and
        // `originalParsed` still carries the release's own span — `parsedForFilter` has
        // had `episodeNumber` overwritten with the resolved episode, which reads as a
        // single and would band every pack by its whole size.
        target,
        originalParsed: parsed,
        extra: {
          resolved,
          ...(legacyStanding ? { legacyStanding: true } : {}),
          ...(withoutKnownEvidence ? { withoutKnownEvidence: true } : {}),
          // The group rule of a v94/v96 replay rides on the row too (knownGroup.js `groupStandingRank`).
          ...(spanBySize ? { spanBySize: true } : {}),
          ...(withoutViewingFactors ? { withoutViewingFactors: true } : {}),
          // An untrusted row the trust policy takes only after every trusted one (`untrustedPolicy`: 'last').
          ...(verdict.untrustedLast ? { untrustedLast: true } : {}),
          ...(nameWithoutStanding ? { nameWithoutStanding: true } : {}),
          // Proof outside the name (`rowProof`), and whether only that proof admitted the row (its name refused).
          ...(proof ? { proof } : {}),
          ...(resolved.proof ? { proofAdmitted: true } : {}),
          // The release's own episode, before the resolved one overwrote it — the key
          // `markOwnRevisions` uses to tell a real v1/v2 pair from two unrelated releases.
          releaseEpisode: parseEpisodeField(parsed?.episodeNumber).single,
          // The parser's own spelling of it (`01`, `2`): a zero-padded number is an episode
          // address, a bare one may be a season ordinal (selectedFilesPackCandidate).
          releaseEpisodeLabel: String(parsed?.episodeNumber ?? ''),
          fallbackLanguage: !!item.fallbackLanguage,
          languageLabel: item.languageLabel
        }
      }))
    }
  }

  await collectAccepted(pool, { allowFallbackLanguage: false })
  // Murder Mystery of the Dead, Watanuki-san Chi no, kids RAW dumps, KR TV-DL: the
  // English-translated category is empty while 1_0 still has downloadable rows.
  // Approving those beats a hard miss — English still wins whenever it exists.
  let fallbackLanguagePass = false
  if (!accepted.length) {
    fallbackLanguagePass = true
    await collectAccepted(pool, { allowFallbackLanguage: true })
  }

  attempts.push({
    group: null,
    resolution: preferredRes || 'any',
    rejected,
    reasons
  })

  if (!accepted.length) {
    const last = skips[skips.length - 1]
    return {
      ok: false,
      reason: last?.reason || /** @type {const} */ ('no_result'),
      skips,
      pick: /** @type {PickExplain} */ ({
        preferredGroups: groups,
        attempts
      })
    }
  }

  /**
   * The checks the accepted set passes before any size or rank: superseded and contradicted
   * rows, then liveness. Run on the English pass, and again on the fallback-language pass when
   * every English row was measured dead (below).
   */
  async function screenAccepted () {
    // A release its own group has already replaced is the copy with the bug in it. Decided
    // over the whole pool, so the comparator itself stays a total order.
    // Under `trustedNameNeedsTrust` an untrusted row never revises a trusted one and a marked row revises nothing (security audit
    // 2026-11-12, case 3: an untrusted `04v2` under a trusted name replaced the group's own trusted `04`).
    const trustGuards = ledger?.trustedNameNeedsTrust === true
    markSupersededVersions(accepted, { trustGuards })
    markOwnRevisions(accepted, { trustGuards })
    // Line coverage ranks above the group standing (owner rule "AutoGrab continuity first").
    markLineRuns(accepted, lineEpisodes, target)
    // A disc release of a show the pool shows was censored on TV is the uncensored master (score row Uncensored).
    markUncensoredSources(accepted)

    // `ledger.trustedNameWindow` (security, coordinator 2026-11-11 on the owner's words "nyaa can host false malware releases for a while
    // masquerading as known groups"): for an episode that aired in the last TRUSTED_NAME_WINDOW_DAYS days, or has not aired yet, an
    // untrusted upload under a normally trusted group's name (`nameWithoutStanding`) is never the automatic pick. The January 2026 fake
    // was posted before the episode aired: that is the window fakes use. Whatever else the pool holds: the first build released the row
    // once a trusted copy under the same name was among the accepted rows, and the security audit (2026-11-12) walked round it with that
    // copy counted at 0 seeders, and with it at another resolution under 'Allowed'. After the window the row is a candidate again,
    // without standing (C1). An episode with no known air date is not in the window.
    if (ledger?.trustedNameWindow === true && trustedUploadWindowOpen(target)) {
      const expected = accepted.filter((c) => c.nameWithoutStanding === true)
      for (const c of expected) {
        rejected++
        reasons.trusted_upload_expected = (reasons.trusted_upload_expected || 0) + 1
        skips.push({ anilistId: target.anilistId, episode: target.nextEpisode, status: 'skipped', reason: 'trusted_upload_expected', title: c.item.title,
          group: c.parsed?.releaseGroup, hash: c.item.infoHash, displayTitle: target.displayTitle, cover: target.cover, updatedAt: Date.now() })
      }
      if (expected.length) {
        const gone = new Set(expected)
        for (let i = accepted.length - 1; i >= 0; i--) if (gone.has(accepted[i])) accepted.splice(i, 1)
        attempts[attempts.length - 1].rejected = rejected
      }
    }

    // A continued-numbering reading its own group's line has already contradicted: that
    // group restarted this season at 01, so its `S2 - 14` is not this entry's episode 1.
    const contradicted = numberingContradictedRows(accepted, target)
    if (contradicted.size) {
      for (const c of contradicted) {
        rejected++
        reasons.wrong_episode = (reasons.wrong_episode || 0) + 1
        skips.push({
          anilistId: target.anilistId,
          episode: target.nextEpisode,
          status: 'skipped',
          reason: 'wrong_episode',
          title: c.item.title,
          group: c.parsed?.releaseGroup,
          hash: c.item.infoHash,
          displayTitle: target.displayTitle,
          cover: target.cover,
          updatedAt: Date.now()
        })
      }
      for (let i = accepted.length - 1; i >= 0; i--) if (contradicted.has(accepted[i])) accepted.splice(i, 1)
      attempts[attempts.length - 1].rejected = rejected
    }

    // A torrent with zero seeders cannot be downloaded, so it is never a pick. It would sit
    // in the queue at 0% indefinitely and, worse, count as "handled" — the episode would
    // look claimed while nothing was happening.
    //
    // Only an explicit zero counts. `null` means *unmeasured* (SeaDex ships no seeder
    // counts at all) and must stay eligible, and Usenet has no swarm; `aliveRank`
    // already draws both of those distinctions, so it is the single source of truth here.
    //
    // A listing's zero can lag a fresh upload, and unconfirmed it is no proof the release is
    // dead. So when it would end the pick (`ledger.confirmListingZeros`: every accepted row is a
    // listing zero), those rows are scraped once on their own tracker first, in one batch per
    // host. A tracker count above 0 puts the row back; a 0 keeps it dead, now with a receipt in
    // `pick.seederScrapes`; a tracker that does not answer leaves the listing's zero standing.
    if (ledger.confirmListingZeros === true && accepted.length && accepted.every((c) => aliveRank(c) === 0)) {
      seederScrapes.push(...await applyScrapedSeeders(accepted, preferredRes, sortEngine, ledger.scrapeSeeders,
        (c) => c.seeders === 0))
      // Nyaa's tracker is one swarm view of many: a torrent it calls dead is often seeded through the
      // client's other trackers (`confirmListingZerosPublic`, seeder-scrape-v5). Still all zero, the
      // rows are asked there by hash; a seeder revives the row, a zero changes nothing.
      if (ledger.confirmListingZerosPublic === true && accepted.every((c) => aliveRank(c) === 0)) {
        seederScrapes.push(...await applyPublicScrapedSeeders(accepted, preferredRes, sortEngine, ledger.scrapeSeeders))
      }
    }
    const dead = accepted.filter((c) => aliveRank(c) === 0)
    for (const c of dead) {
      skips.push({
        anilistId: target.anilistId,
        episode: target.nextEpisode,
        status: 'skipped',
        reason: 'no_seeders',
        title: c.item.title,
        group: c.parsed?.releaseGroup,
        hash: c.item.infoHash,
        displayTitle: target.displayTitle,
        cover: target.cover,
        updatedAt: Date.now()
      })
    }
    return { dead, live: accepted.filter((c) => aliveRank(c) > 0) }
  }

  let { dead, live } = await screenAccepted()
  // An English pass whose every accepted row a tracker measured dead has nothing to deliver,
  // and that is proof, not an empty category: the fallback-language rows get their pass, as
  // they would have with no English row at all. Measured on Meine Liebe Wieder: the only English row, a dead
  // complete pack, returned no_seeders over a seeded Japanese-titled DVD pack. A listing zero the confirmation scrape above asked
  // about and no tracker answered opens the pass too (coordinator 2026-11-07, parity27 20896 Tokyo Ravens SP and 21154 Sidonia
  // movie): it stays skipped `no_seeders`, unmeasured, never a pass, but it no longer stops the walk short of a seeded VCB-Studio,
  // Moozzi2 or Vostfr copy. Before, only a receipt (`seederScrape`) opened it, and a tracker that never answers held the episode
  // at no_seeders on every poll.
  // The listing-zero opening stays shut while an English Usenet post of the work is in the pool (owner-proxy decision 2026-11-07 #1:
  // allow (b) with this guard; parity27 row 6918 Wolverine went from the English Anime Tosho NZB `Wolverine [720p_x265_Ma10p_OPUS_5.1]`
  // to a foreign torrent without it). A receipt-dead English pass opens as before.
  const listingZero = (c) => ledger.confirmListingZeros === true && aliveRank(c) === 0 && c?.seeders === 0
  const englishUsenetNamesTarget = async () => {
    for (const row of pool) {
      // A Usenet post in the pool, or an English torrent's own Anime Tosho post (`nzbUrl`, read as `nzbVariant` reads it): the Usenet
      // stage runs only after a walk that delivered nothing, so a foreign torrent taken here would keep that post from ever being tried
      // (parity27 6918: the post is in the pool only as its zero-seed torrent).
      if (row?.fallbackLanguage || !(row?.kind === 'nzb' || row?.nzbUrl)) continue
      const item = row.kind === 'nzb' ? row : nzbVariant(row)
      try {
        const parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
        // Its name, read as a pending post's is (files not read yet): a post whose name proves the work counts. A batch post is refused
        // only for its unread file list (`unread_delivery_unverified`, parity27 6918 `Wolverine [720p_x265_Ma10p_OPUS_5.1]`): its name
        // resolving to the target counts the same.
        const judged = await judgeRelease(item, target, parsed, { filesPending: true, manifestPending: true, proof: true, gate: 'picker' })
        if (judged.ok || (judged.resolved?.ok && judged.reason === 'unread_delivery_unverified')) return true
      } catch {}
    }
    return false
  }
  if (!live.length && !fallbackLanguagePass && dead.length &&
      dead.every((c) => deadByReceipt(c) || listingZero(c)) &&
      pool.some((item) => item?.fallbackLanguage) &&
      (dead.every((c) => deadByReceipt(c)) || !(await englishUsenetNamesTarget()))) {
    const englishDead = dead
    fallbackLanguagePass = true
    accepted.length = 0
    await collectAccepted(pool, { allowFallbackLanguage: true })
    attempts[attempts.length - 1].rejected = rejected
    if (accepted.length) {
      ;({ dead, live } = await screenAccepted())
      dead = [...englishDead, ...dead]
    }
  }
  if (!live.length) {
    return {
      ok: false,
      reason: /** @type {const} */ ('no_seeders'),
      skips,
      pick: /** @type {PickExplain} */ ({
        preferredGroups: groups,
        attempts,
        deadOnly: dead.length
      })
    }
  }
  accepted.length = 0
  // R534 zero-starvation: parent/prequel-pack extra fallbacks carrying `wrong_sibling` on their listing only run
  // after every direct (non-wrong-sibling) candidate in the current pass has been tried.
  const directLive534 = live.filter((c) => {
    const t = c.item?.title
    if (!t) return true
    if (!(prequelPackExactOwnTitleExtraCandidate(t, target) ||
          parentTvPackSoleSpecialMatchingParentHeadCandidate(t, target) ||
          relatedSeriesPackSpecialsSubfolderSolePreviewCandidate(t, target))) return true
    const confs = verifyBenchmarkCandidate(c.item, target)?.conflicts || []
    return !confs.some((k) => /^wrong_sibling:\d+$/.test(k))
  })
  accepted.push(...(directLive534.length ? directLive534 : live))

  /**
   * The one gate AutoGrab applies and the modal does not: the size ceiling, as two tiers.
   *
   * Below, `preferredSizeBand` orders the pool by how close each row sits to the ceiling.
   * That is the right rule for a list a person is reading — they can see the sizes and
   * decide — but as the *only* rule for an unattended grab it degrades to "take the biggest
   * thing that survived the other gates" whenever nothing fits: every oversized row bands
   * `huge`, they tie, and the raw score hands over the largest remux in the pool.
   *
   * So the pool is split. Rows at or under the ceiling (and `unknown`) form the first tier.
   * Only when that tier yields nothing alive — none exists, or every in-band row scrapes
   * dead — does the second tier run: the oversized rows, taken **smallest healthy release
   * first, or one at most 1.25x its size for a named health reason**. A stated size
   * is a preference, not a reason to download nothing; when it cannot be met, a release that
   * overshoots it least is the one that honours it best — provided it will actually finish.
   *
   * Health inside the second tier works exactly as in the first: rows measured dead are gone
   * before the tiers are built, unmeasured ones are scraped per tier and dropped on a zero,
   * and the 6-seeder floor is a preference (a 1-5 seeder row is taken only when no counted
   * row clears it). The survivors are ordered smallest per episode first, and the head is
   * the pick unless the one explicit health override (`oversizeHealthOverride`) names a
   * reason to take a release at most OVERSIZE_NEAR_SMALLEST_RATIO times its size instead: a
   * clearly larger counted swarm when the head's is thin, or a SeaDex-best / trusted release
   * when the head carries no curation of its own.
   *
   * Deliberate limits:
   *
   * - **Only measured overflow is oversized.** `unknown` is not "probably too big", it is a
   *   byte count we failed to obtain, and treating it as overflow would invent a fact. It
   *   stays in the first tier, ranked behind everything measured and in-band.
   * - **The band is a ceiling, not an exact match.** Someone who asks for Standard plainly
   *   accepts a mini encode; only rows *above* the ceiling are outside the preference.
   * - **No identity check is relaxed.** Both tiers are drawn from rows that already passed
   *   the resolve, accept, raw-disc and group gates above; the second tier only changes which
   *   *size* is acceptable. Resolution rungs, the seeder scrape and the 6-seeder floor apply
   *   within each tier exactly as before.
   * - **The second tier needs positive identity.** Only rows the listing verifier calls
   *   `verified` for this target are eligible (`listingVerified`). Smallest-first,
   *   the seeder floor and the health override choose by size and swarm, so an `ambiguous`
   *   prequel-named pack must never reach them; with no verified oversized row the result
   *   is the strict `over_size_band` refusal. The proof uses the catalog's literal titles
   *   (`rawSearchTitles`, or production's `oversizeIdentity`), never the expanded stems.
   *   A caller whose walk reads every pick's manifest may open one more tier after it
   *   (`oversizeWalkProof`, below), where the files are the proof.
   * - **Usenet enters the size tiers by its files** (`ledger.usenetFileProof`). An NZB is a
   *   manifest: it names every posted file and its size before anything downloads
   *   (nzbManifest.js). A caller whose NZB screen reads that manifest, proves the episode by the
   *   walk's own inspection and downloads only the selected files (verifiedSelection.js
   *   `screenNzbDelivery`: AutoGrab, and the benchmark from profile v36) passes the flag, and an
   *   NZB then joins every tier a torrent does: a pack's selection is sized as a torrent pack's,
   *   a big post comes after every post that fits. Its measurement is filed under its own key
   *   (`sizeMeasureKey`). Without the flag (older profiles) an NZB stays in band or out, as it
   *   was recorded: that screen downloaded the whole post.
   * - **Opt-out per call.** `ledger.oversizeFallback === false` restores the strict refusal.
   *   Discovery probes (the cascade's Wave E preflight) pass it so finding only oversized
   *   rows still keeps searching for an in-band one, and historical benchmark profiles
   *   replay with it so their recorded refusals stay reproducible. Verified delivery passes
   *   it on every re-pick once an in-band attempt failed without proving the release
   *   unusable (see IN_BAND_UNUSABLE_REASONS in verifiedSelection.js), and when the pool
   *   holds an in-band NZB or hashless torrent its re-picks cannot attempt but this picker
   *   still accepts (bandSurvivesOutsideWalk).
   * - **Opt-out for the fallback-language pass.** `ledger.fallbackLanguageOversize === false`
   *   keeps the second tier shut when the accepted set came from the RAW / non-English pass.
   *   Verified delivery passes it on a narrowed re-pick whenever the full-pool pick came from
   *   the English pass: that pick never reached the RAW pass (it does only when English has no
   *   accepted row, or every one was measured dead by a tracker), so a dead English release
   *   excluded from the re-pick must not turn an oversized RAW row into a pick. Under
   *   `oversizeWalkProof` (below) it no longer shuts anything: the walk reached the RAW pass
   *   only after its English rows failed, and an oversized RAW row is then tried after the RAW
   *   pass's in-band rows, on its files, as every oversized row is.
   *
   * Every oversized row is still reported as an `over_size_band` skip with its measurement,
   * whether or not the fallback then takes one of them. A pick from the second tier carries
   * `sizeFallback` evidence on the pick, the winner and the event.
   *
   * Runs before the seeder scrape: the in-band AnimeTosho row still needs a count before a
   * 202-seed remux above the ceiling is even considered.
   *
   * **Packs judged by the files a walk downloads** (`ledger.packSizeBySelectedFiles`, set only
   * by callers whose verified walk measures the selection: AutoGrab with streamed download on,
   * and the benchmark from profile v13). A pack's listing size divided by `episodesCovered` is
   * not what streamed delivery fetches; it fetches the selected files. So an oversized pack
   * (`selectedFilesPackCandidate`) forms a tier of its own between the band and the oversized
   * fallback, and its pick carries `pick.selectedFilesSize` with `pending: true`: the walk
   * measures the episode's download (its selected files plus every non-video file, which the
   * client always fetches; `selectedFilesSizeVerdict`) against the same ceiling once the
   * file list is known, and refuses the attempt (`over_size_band`) when they are above it or
   * cannot be measured. Every pack picked from the band carries the policy too (`pending:
   * false`), so a pack whose selection is above the ceiling is refused although its listing
   * average was not. A row the walk already measured above the ceiling
   * (`ledger.selectedFilesOverBand`) is oversized here whatever its listing says, so only the
   * oversized fallback, under its own identity gate, can still take it, sized there by its
   * measured download (`ledger.selectedFilesBytesPerEpisode`). The tier relaxes no
   * identity check: its rows passed every gate the band's did, and nothing from it is
   * delivered without the walk's verified manifest.
   *
   * **Oversized rows settled by the walk** (`ledger.oversizeWalkProof`, set only by callers that
   * deliver every torrent pick through the verified walk, which reads its manifest first: AutoGrab,
   * and the benchmark from profile v23). A release above the size preference is de-prioritised,
   * never excluded: the oversized torrents the listing verifier only doubts form a last tier,
   * after the band, the pack tier and the listing-verified oversized rows, ordered like those
   * (smallest first, the one health override). Such a pick is delivered only when the walk's file
   * proof verifies it, exactly as an equally doubtful in-band pack is; the listing gate above
   * stays the whole proof for every caller that does not walk. An NZB enters only under
   * `usenetFileProof`, when its files can be read (Anime Tosho's file list by its hash, or the NZB
   * itself where the caller fetches it, `nzbManifestPending`), and is delivered only on that file
   * proof; hashless torrents never do (the walk cannot attempt them), nor does a release whose
   * files were already read and did not verify. Nor is
   * an oversized row excluded on the RAW / non-English pass of a narrowed re-pick
   * (`fallbackLanguageOversize`): there too it comes after the pass's in-band rows.
   */
  const sizeCeiling = settings.autoGrabSize || ''
  const sizeUnits = pickSizeBandUnits(ledger)
  /**
   * **Size orders, never refuses** (`ledger.sizeOrdersOnly`, the owner's rule of 2026-10-31; AutoGrab and the benchmark from
   * profile v34). The size preference decides only the order releases are tried in, below standing: no size tier splits the
   * pool, so resolution rungs, the seeder scrape and the 6-seeder floor run over every row, and the shared comparator orders
   * them with `standingOrder` (SeaDex, the pinned group, a known group, then the size preference: within the ceiling, unknown,
   * above it least overshoot first, then the score). Nothing is refused for its size: a release above the ceiling is admitted
   * on the same proof the oversized tiers ask (the listing verifier, the walk's verified manifest, or, for a walk that reads
   * every pick's files, the walk itself), which is identity, not size; one none of those reaches (an NZB whose files the caller
   * cannot read, a hashless torrent) is kept as the same row inside the ceiling is (open work 3.22). Only a row the walk measured
   * above the ceiling and did not verify is skipped, `delivery_unproven`; a pool of nothing else ends so, never `over_size_band`.
   * No `over_size_band` skip is recorded for an admitted row, and
   * the oversized tier's health override does not run (standing and health already rank above size).
   */
  const sizeOrdersOnly = ledger.sizeOrdersOnly === true
  /** @type {Set<any>} the admitted rows above the ceiling, and those of them the walk measures by their files */
  const oversizedAdmitted = new Set()
  const pendingPacks = new Set()
  // A walk that settles oversized rows by their files de-prioritises them on the RAW pass too, never excludes them.
  const languageShut = fallbackLanguagePass && ledger.fallbackLanguageOversize === false && ledger.oversizeWalkProof !== true
  const oversizeFallback = ledger.oversizeFallback !== false && !languageShut
  // The fallback-language opt-out closes this tier as it closes the oversized one: a narrowed
  // re-pick that lands on the RAW pass must not turn a pack the full pool never reached into a pick.
  const selectedFilesMeasured = ledger.packSizeBySelectedFiles === true
  const packTierEnabled = selectedFilesMeasured && !languageShut
  const measuredOverBand = selectedFilesMeasured ? selectedFilesOverBandHashes(ledger) : new Set()
  // Of those, the ones whose manifest the walk verified: that proof stands in for the oversized
  // tier's listing-identity gate (see `selectedFilesVerified` in verifiedSelection.js).
  const manifestVerifiedOver = selectedFilesMeasured ? selectedFilesOverBandHashes(ledger, 'selectedFilesVerified') : new Set()
  const measuredBytes = selectedFilesMeasured ? selectedFilesMeasuredBytes(ledger) : new Map()
  // Usenet sized and proven by its files (`usenetFileProof`, set only by callers whose NZB screen reads the post's manifest and
  // downloads the selection): an NZB joins every size tier a torrent does, filed under its own measurement key (`sizeMeasureKey`).
  const usenetFileProof = ledger.usenetFileProof === true
  const measureKey = (/** @type {any} */ item) => usenetFileProof ? sizeMeasureKey(item) : String(item?.infoHash || '').trim().toLowerCase()
  let overCeiling = 0
  let sizeMinutes = null
  if (ledger.lentSeedersKeepSource === true) unlendBelowBetterSource(accepted, target, { joinedOwn: ledger.walkParentNamesLoose === true })
  /** @type {any[][]} */
  const tiers = [accepted.slice()]
  /** @type {any[] | null} */
  let oversizeTier = null
  /** @type {any[] | null} */
  let packTier = null
  /** @type {any[] | null} */
  let walkProofTier = null
  if (accepted.length && sizeCeiling && SIZE_BAND_NAMES.includes(/** @type {any} */ (sizeCeiling))) {
    const minutes = episodeMinutesForSize(target)
    sizeMinutes = minutes
    const want = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (sizeCeiling))
    const inBand = []
    const oversized = []
    const packRows = []
    /** @type {any[]} */
    const oversizedSkips = []
    for (const listed of accepted) {
      const hash = measureKey(listed.item)
      const measuredOver = measuredOverBand.has(hash)
      // A measured row is sized by its measured episode download from here on (one episode, so
      // `episodesCovered: 1`); its listing row (`item`) is untouched.
      const measured = measuredOver ? measuredBytes.get(hash) : undefined
      const c = measured ? { ...listed, size: measured, episodesCovered: 1, selectedFilesMeasuredSize: true } : listed
      const band = sizeBand(bytesPerEpisode(c), minutes, sizeUnits)
      const i = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (band))
      if (!measuredOver && (band === 'unknown' || (i >= 0 && i <= want))) {
        inBand.push(c)
        continue
      }
      oversized.push(c)
      const pendingPack = packTierEnabled && !measuredOver && selectedFilesPackCandidate(c, target, { nzb: usenetFileProof })
      if (pendingPack) packRows.push(c)
      oversizedSkips.push({
        anilistId: target.anilistId, episode: target.nextEpisode, status: 'skipped',
        reason: 'over_size_band', title: c.item.title, group: c.parsed?.releaseGroup,
        hash: c.item.infoHash, updatedAt: Date.now(),
        sizePolicy: { ceiling: sizeCeiling, band, bytes: c.size,
          bytesPerEpisode: bytesPerEpisode(c), episodesCovered: c.episodesCovered,
          sizeIsPerFile: !!c.sizeIsPerFile, episodeMinutes: minutes,
          // Only under the walk-measured policy, so a strict pick's skips are unchanged.
          ...(selectedFilesMeasured ? { units: sizeUnits } : {}),
          ...(pendingPack ? { selectedFilesPending: true } : {}),
          ...(measuredOver ? { selectedFilesOverBand: true } : {}) }
      })
    }
    overCeiling = oversized.length
    if (!sizeOrdersOnly) skips.push(...oversizedSkips)
    const fallbackRows = oversizeFallback
      ? oversized.filter((c) => {
        if (c.kind === 'nzb' && !usenetFileProof) return false
        const hash = measureKey(c.item)
        return (measuredOverBand.has(hash) && manifestVerifiedOver.has(hash)) || listingVerified(c.item, target)
      })
      : []
    // An NZB enters as a torrent does when the screen will read its files: a hash names Anime Tosho's file list of the torrent it
    // posts, and a caller that fetches the NZB itself (`nzbManifestPending`) reads any NZB's own.
    const fileReadable = (/** @type {any} */ c) => /^[a-f\d]{40}$/.test(String(c.item?.infoHash || '').trim().toLowerCase()) ||
      (c.kind === 'nzb' && ledger.nzbManifestPending === true && !!(c.item?.nzbUrl || c.item?.link))
    const walkProofRows = oversizeFallback && (ledger.oversizeWalkProof === true || usenetFileProof)
      ? oversized.filter((c) => {
        if ((c.kind === 'nzb' ? !usenetFileProof : ledger.oversizeWalkProof !== true) || fallbackRows.includes(c)) return false
        return fileReadable(c) && !measuredOverBand.has(measureKey(c.item))
      })
      : []
    if (sizeOrdersOnly) {
      // A row above the ceiling that none of the oversized proofs admits (an NZB whose files the caller cannot read, a hashless
      // torrent) is kept as the same row inside the ceiling is (open work 3.22; R210 "size should not be a refusal"): ordered, its
      // delivery proven as an in-band row's is. Only a row the walk already measured above the ceiling keeps its own proof rule, and a
      // caller that shuts the oversized rows out (`oversizeFallback: false`, the cascade preflight asking "is an in-band copy here")
      // still gets none of them.
      const keptAsInBand = !oversizeFallback ? [] : oversized.filter((c) => !packRows.includes(c) && !fallbackRows.includes(c) && !walkProofRows.includes(c) &&
        !measuredOverBand.has(measureKey(c.item)))
      const admitted = new Set([...packRows, ...fallbackRows, ...walkProofRows, ...keptAsInBand])
      for (const row of admitted) oversizedAdmitted.add(row)
      for (const row of packRows) pendingPacks.add(row)
      // A row the walk measured above the ceiling whose files did not verify is skipped for that, never for its size.
      oversized.forEach((row, index) => {
        if (!admitted.has(row)) skips.push({ ...oversizedSkips[index], reason: 'delivery_unproven' })
      })
      if (!inBand.length && !admitted.size) {
        return { ok: false, reason: /** @type {const} */ ('delivery_unproven'), skips,
          pick: /** @type {PickExplain} */ ({ preferredGroups: groups, attempts, overCeiling }) }
      }
      tiers.length = 0
      tiers.push([...inBand, ...admitted])
    } else if (!inBand.length && !fallbackRows.length && !packRows.length && !walkProofRows.length) {
      return {
        ok: false,
        reason: /** @type {const} */ ('over_size_band'),
        skips,
        pick: /** @type {PickExplain} */ ({
          preferredGroups: groups,
          attempts,
          overCeiling
        })
      }
    }
    if (sizeOrdersOnly) {
      // One pool: the comparator orders it.
    } else {
    tiers.length = 0
    if (inBand.length) tiers.push(inBand)
    if (packRows.length) {
      packTier = packRows
      tiers.push(packRows)
    }
    if (fallbackRows.length) {
      oversizeTier = fallbackRows
      tiers.push(fallbackRows)
    }
    if (walkProofRows.length) {
      walkProofTier = walkProofRows
      tiers.push(walkProofRows)
    }
    }
  }

  // Untrusted rows the trust policy takes last (`untrustedPolicy`: 'last') form tiers of their own after every trusted
  // tier, the oversized one included, in the same size order: one is taken only when nothing trusted is left alive.
  /** @type {Map<any[], any[]>} each split tier's size tier, for the tier identities below */
  const sizeTierOf = new Map()
  // What SeaDex says of the show's HD copies, read off any row of the pool (a refused or dead SeaDex row says it of the show as well).
  const poolSays = (/** @type {string} */ source) => (Array.isArray(items) ? items : []).some((/** @type {any} */ item) => item?.hdSource === source) ||
    tiers.flat().some((/** @type {any} */ c) => (c?.hdSource ?? c?.item?.hdSource) === source)
  // Read per episode where the curated copies accepted for THIS episode state the picture (seadex.js `episodeHdSource`): a show mastered
  // in SD for part of its run ('upscale-part': One Piece, Haruhi) is an upscale for its DVD-era episodes and real for the others.
  // 'upscale-part' itself lifts nothing and reorders nothing: the trusted copy stays ahead, as for a show SeaDex does not decide.
  const showHdSource = poolSays('upscale') ? 'upscale' : (poolSays('real') ? 'real' : (poolSays('upscale-part') ? 'upscale-part' : null))
  const curatedRows = tiers.flat().filter((/** @type {any} */ c) => (c?.seadexBest ?? c?.item?.seadexBest) === true)
  const curatedHere = curatedRows.length ? curatedRows : tiers.flat().filter((/** @type {any} */ c) => (c?.seadex ?? c?.item?.seadex) === true)
  const readHere = episodeHdSource(showHdSource, curatedHere.map((/** @type {any} */ c) => String(c.title || c.item?.title || '')))
  // What the curated copies say of this episode is kept for the answer's later picks, made without the copies already tried.
  if (curatedHere.length && readHere !== showHdSource) rememberEpisodeHdSource(target, readHere)
  // An episode outside the curated SD copy: the show reads 'upscale' because its curated best is an SD copy, that copy is another
  // episode's here (`[ASC] Bleach 001-167 (DVD 576p)` asked for episode 250) and no curated copy holds this one. Nothing says this
  // episode's HD is an upscale, so it is 'upscale-part': no native-first ladder (A/B r27a, 2026-11-11: Bleach 168-366 went from the
  // 1080p copy with 436 seeders to a 480p one with 3). A show whose NOTES say upscale keeps its reading where its curated copies state
  // no SD picture of their own.
  const sdOnly = (/** @type {string} */ title) => { const said = statedPicture(title); return said.has('sd') && !said.has('hd') }
  const outsideCuratedSd = showHdSource === 'upscale' && !curatedHere.length && curatedElsewhere.some(sdOnly)
  const poolHdSource = outsideCuratedSd ? 'upscale-part'
    : (curatedHere.length ? readHere : (showHdSource === 'upscale' ? 'upscale' : (recalledEpisodeHdSource(target) || showHdSource)))
  if (tiers.some((tier) => tier.some((c) => c.untrustedLast))) {
    // `ledger.realHdBeforeTrustedLower` (the index; owner R117, 2026-11-11, on a trusted lower-resolution copy against an untrusted 1080p:
    // "depends on whetever the 1080p was upsaclaed or not (like in case of naruto it was upscaled)"): where SeaDex says the show's HD
    // copies are real, an untrusted copy at the preferred resolution is tried after the trusted copies of that resolution and before the
    // trusted ones stating a lower resolution. HD unknown or upscaled, or a copy whose own name says it is upscaled: every trusted copy
    // stays first, as before (coordinator 2026-11-11: unknown keeps the trusted copy ahead). A curated best keeps its place (R118, R13).
    const topStep = preferredRes ? resolutionLadder(preferredRes)[0] : null
    const states = (/** @type {any} */ c, /** @type {string} */ step) => matchesPreferredResolution(c.title || c.item?.title, c.parseObject || c.parsed, step)
    const statesLower = (/** @type {any} */ c) => !!topStep && !states(c, topStep) &&
      resolutionLadder(preferredRes).some((step) => Number(step) < Number(topStep) && states(c, step))
    // `ledger.untrustedWeighedAlike` (owner R421, 2026-11-14: "For last resort when they are no trusted torrents pick the untrusted ones",
    // later and specific to the trust mode; coordinator 17 Nov 17:10): under "Last resort" no untrusted copy, real HD or not, goes before a
    // trusted one, so the lift is off. R117 still orders the trusted copies among themselves and the other modes.
    const realHd = ledger.realHdBeforeTrustedLower === true && ledger.untrustedWeighedAlike !== true && poolHdSource === 'real' && !!topStep
    const lifted = (/** @type {any} */ c) => realHd && c.untrustedLast === true && states(c, topStep) && !NAMED_UPSCALE.test(String(c.title || c.item?.title || ''))
    const lowered = (/** @type {any} */ c) => realHd && !c.untrustedLast && c.seadexBest !== true && statesLower(c)
    const lift = realHd && tiers.some((tier) => tier.some(lifted)) && tiers.some((tier) => tier.some(lowered))
    const parts = lift
      ? [(/** @type {any} */ c) => !c.untrustedLast && !lowered(c), lifted, lowered, (/** @type {any} */ c) => c.untrustedLast && !lifted(c)]
      : [(/** @type {any} */ c) => !c.untrustedLast, (/** @type {any} */ c) => c.untrustedLast]
    const split = parts.flatMap((part) => tiers.map((tier) => [tier, tier.filter(part)])).filter(([, rows]) => rows.length)
    tiers.length = 0
    for (const [tier, rows] of split) {
      sizeTierOf.set(rows, tier)
      tiers.push(rows)
    }
  }

  // Keep hard-policy survivors until availability is known. A preferred rung
  // that scrapes entirely dead must not hide an eligible fallback release, and an
  // in-band tier that scrapes entirely dead must not hide the oversized tier.
  let resolutionFallback = false
  let resolutionUsed = preferredRes
  let scrapedDead = 0
  let sizeFallbackUsed = false
  let packTierUsed = false
  let untrustedLastUsed = false
  for (const tier of tiers) {
    const eligible = tier.slice()
    // `ledger.seadexUnlabelledPreferred` (the index; owner 2026-11-03: "Last used > Curated Best > Best"): a SeaDex-best copy whose name
    // states no resolution is ranked in the preferred rung, not after every labelled one (coordinator #171 trace: Shippuuden's SeaDex-best
    // JySzE pack, 51 seeders, never tried behind HorribleSubs' 1080p batch; build 275bddf2, 251 answers / 20 shows).
    // `ledger.nativeOverUpscale` (the index; owner R118, 2026-11-11: "curated should win or otherwise the native resolution should win if
    // its an upscale"): where SeaDex says the show's HD copies are upscales (a row's `hdSource`, seadex.js `seadexHdSource`), the
    // resolutions below 720p are tried before the preferred one, in the ladder's own order; a copy whose own name says it is upscaled or
    // AI-processed goes after every other rung whatever SeaDex says.
    const hdUpscale = ledger.nativeOverUpscale === true && poolHdSource === 'upscale'
    const namedUpscale = (/** @type {any} */ c) => ledger.nativeOverUpscale === true && NAMED_UPSCALE.test(String(c.title || c.item?.title || ''))
    // A copy below 720p is the native one only when it does not come from the HD master itself: a streaming service's lower step or a
    // Blu-ray downscale (source WEB-DL, WEBRip, BD, remux) is that same master made smaller, never the SD original. Owner 2026-11-12, on
    // Bleach 168-366 sent from a 436-seeder 1080p copy to its 3-seeder 480p twin: "verify empiracallyu that the 480p copy is really better
    // than 1080p". Measured from the two .torrents: `[Erai-raws] Bleach - 001 ~ 366 [1080p DSNP WEB-DL ...]` 883 MiB an episode, the
    // `[480p DSNP WEB-DL ...]` twin 340 MiB, one service, one master: the 480p cannot hold more picture. Such a row keeps its plain place.
    const derivedLower = (/** @type {any} */ c) => hdUpscale && c?.seadexBest !== true &&
      ['webdl', 'webrip', 'bd', 'remux'].includes(detectSourceClass(String(c.title || c.item?.title || ''), c.parseObject || c.parsed))
    const plain = resolutionLadder(preferredRes)
    const ladder = hdUpscale ? [...plain.filter((step) => Number(step) < 720), ...plain.filter((step) => !(Number(step) < 720))] : plain
    // A name stating any resolution, a ladder tier or not (`DVD 760x576`, `576p`, `DVD`), is not unlabelled: a SeaDex-best copy below the
    // preferred resolution keeps its place (coordinator round 20 (d), owner question open; replay of d4a3a2d7: Gintama [CBT] `DVD 760x576`).
    const statesResolution = (/** @type {any} */ c) => /\b\d{3,4}[pi]\b|\d{3,4}\s*[x×]\s*\d{3,4}|\bDVD|\bVHS|\bLD\b|Laserdisc/i.test(String(c.title || c.item?.title || '')) ||
      !!String(c.parseObject?.videoResolution || c.parsed?.videoResolution || '').trim()
    // `ledger.curatedBestPreferred` (the index; owner R118 "curated should win", R13 "Last used > Curated Best > Best"): a SeaDex-best copy
    // is ranked in the first rung whatever resolution its name states (Gintama's [CBT] `DVD 760x576`, Bleach: 363 episodes / 9 shows of
    // build 275bddf2 took a 1080p batch over the curated DVD copy). Under `curatedYieldsToSize` (owner R279: "currated download should not
    // win if its oversized") an oversized curated copy gets no resolution-rung promotion over in-band copies; it still stays reachable in
    // its own rung when nothing fits.
    const curatedSizeOpts = sizeOrdersOnly && ledger.curatedYieldsToSize === true && sizeCeiling
      ? { preferredSizeBand: sizeCeiling, ...(sizeUnits !== DEFAULT_SIZE_BAND_UNITS ? { sizeBandUnits: sizeUnits } : {}),
        target, ...(ledger.packSpanBySize === true ? {} : { packHoldsTarget: true }) }
      : null
    const curatedOversized = (/** @type {any} */ c) => !!curatedSizeOpts && sizeOrderPlace(c, curatedSizeOpts)?.[0] === 2
    const seadexUnlabelled = (/** @type {any} */ c) => c?.seadexBest === true && !curatedOversized(c) && (ledger.curatedBestPreferred === true
      ? !matchesPreferredResolution(c.title || c.item?.title, c.parseObject || c.parsed, ladder[0])
      : ledger.seadexUnlabelledPreferred === true && !statesResolution(c) &&
        !ladder.some((step) => matchesPreferredResolution(c.title || c.item?.title, c.parseObject || c.parsed, step)))
    // Ranked at that resolution too: the comparator's preferred-resolution term (weight 320) sits above SeaDex, so in the rung an unlabelled
    // copy would still lose to every labelled one. The candidate (this pick's own object) reads the preferred resolution; the item is untouched.
    if (preferredRes) {
      for (const c of eligible) {
        if (!seadexUnlabelled(c)) continue
        const res = `${ladder[0]}p`
        if (c.parsed) c.parsed = { ...c.parsed, videoResolution: res }
        if (c.parseObject) c.parseObject = { ...c.parseObject, videoResolution: res }
        c.resolutionFromCuration = true
      }
    }
    const rungs = preferredRes
      ? ladder.map(step => ({ step, rows: eligible.filter(c => !namedUpscale(c) && !(Number(step) < 720 && derivedLower(c)) && (c.resolutionFromCuration === true ? step === ladder[0]
        : matchesPreferredResolution(c.title || c.item?.title, c.parseObject || c.parsed, step))) })).filter(rung => rung.rows.length)
      : []
    // Unlabelled releases were eligible when alone; keep them reachable after
    // every labelled rung has been measured dead too.
    if (rungs.length) {
      const labelled = new Set(rungs.flatMap(rung => rung.rows))
      const unlabelled = eligible.filter(row => !labelled.has(row))
      if (unlabelled.length) rungs.push({ step: '', rows: unlabelled })
    }
    if (!rungs.length) rungs.push({ step: preferredRes ? '' : preferredRes, rows: eligible })
    for (const rung of rungs) {
      accepted.length = 0
      accepted.push(...rung.rows)
      resolutionUsed = rung.step
      resolutionFallback = rung.step !== preferredRes
      // A counted live preferred rung wins without scraping other resolutions.
      // `ledger.measureEveryUncounted` (owner 2026-11-09: "But should you like always check seeders anyways???"): every row of the rung nobody counted is
      // measured before the pick, whatever the other rows hold, so no pick compares a counted row with an uncounted one (parity27 1239 Sailor Moon SuperS:
      // a no-group pack whose listing counts 1 seeder beat [SMC], never measured, 15 once measured).
      if (poolNeedsSeederScrape(accepted) || (ledger.measureEveryUncounted === true && anyUncounted(accepted))) {
        // Rows only this measuring counts (a counted row stood in the rung already): a count it gives never lifts a row above a counted one of a better
        // stated source (the lending guard's rule, `unlendBelowBetterSource`; rebuild-1109 replay of e546c52d: Okitsura 04 left [neoDESU]'s BD for
        // Erai-raws' WEBRip, Seirei Tsukai no Blade Dance SP 01 a BD remux for a BD encode).
        const lateCounted = poolNeedsSeederScrape(accepted) ? null : new Set(accepted.filter((c) => c?.kind !== 'nzb' && c?.seeders == null))
        seederScrapes.push(...await applyScrapedSeeders(accepted, preferredRes, sortEngine, ledger.scrapeSeeders))
        if (lateCounted) {
          for (const c of lateCounted) if (c.seeders != null && c.item) c.item = { ...c.item, seedersMeasuredAtPick: true }
          unlendBelowBetterSource(accepted, target, { joinedOwn: ledger.walkParentNamesLoose === true })
        }
        // A rung its own tracker measured entirely dead is asked again on the client's trackers, as listing zeros are above.
        if (ledger.confirmListingZerosPublic === true && accepted.length && accepted.every(c => aliveRank(c) === 0)) {
          seederScrapes.push(...await applyPublicScrapedSeeders(accepted, preferredRes, sortEngine, ledger.scrapeSeeders))
        }
        const deadAfter = accepted.filter(c => aliveRank(c) === 0)
        scrapedDead += deadAfter.length
        for (const c of deadAfter) {
          skips.push({
            anilistId: target.anilistId,
            episode: target.nextEpisode,
            status: 'skipped',
            reason: 'no_seeders',
            title: c.item.title,
            group: c.parsed?.releaseGroup,
            hash: c.item.infoHash,
            displayTitle: target.displayTitle,
            cover: target.cover,
            updatedAt: Date.now()
          })
        }
        const liveAfter = accepted.filter(c => aliveRank(c) > 0)
        accepted.length = 0
        accepted.push(...liveAfter)
      }
      if (accepted.length) break
    }
    if (accepted.length) {
      // The walk-proof tier is oversized like the listing-verified one: same order, same evidence. An untrusted-last split
      // keeps its size tier's identity.
      const sizeTier = sizeTierOf.get(tier) || tier
      sizeFallbackUsed = sizeTier === oversizeTier || sizeTier === walkProofTier
      packTierUsed = sizeTier === packTier
      // One pool: whether the pick is above the ceiling is read off the pick itself, below.
      untrustedLastUsed = accepted.some((c) => c.untrustedLast)
      break
    }
  }
  if (!accepted.length) {
    return {
      ok: false,
      reason: /** @type {const} */ ('no_seeders'),
      skips,
      pick: /** @type {PickExplain} */ ({
        preferredGroups: groups,
        attempts,
        deadOnly: dead.length + scrapedDead,
        // Only when the oversized tier was actually tried, so the strict shape is unchanged.
        ...(oversizeTier || packTier || walkProofTier ? { overCeiling } : {})
      })
    }
  }

  /**
   * Prefer a counted swarm. Unmeasured is the fallback, not a peer of a live torrent.
   *
   * AnimeTosho / SeaDex often ship `seeders: null`. Treating that as
   * "strong" let AutoGrab take a fansub with no swarm over a Nyaa row with hundreds of
   * seeders — Death Note: KamiFS from AnimeTosho (`null`) as the fansub slot, while the
   * modal's #1 had 202. `Number(null)` is 0, so folding unmeasured into the floor also
   * used to drop every AT-only show; the fallback below still keeps those eligible when
   * nothing counted exists. The modal is unchanged: it lists unmeasured rows and lets a
   * person scrape them.
   *
   * Floor is above `swarmIsWeak` (≤2). Applied after resolution and size so a lone thin
   * 1080p row is not discarded in favour of a fat 2160p peer, and a huge counted remux
   * cannot occupy the 6+ slot then vanish at the ceiling.
   */
  const unmeasured = (c) => c?.seeders == null
  const measuredStrong = accepted.filter(
    (c) => !unmeasured(c) && Number(c.seeders) >= AUTOGRAB_MIN_SEEDERS
  )
  const measuredAny = accepted.filter(
    (c) => !unmeasured(c) && Number(c.seeders) > 0
  )
  const unmeasuredRows = accepted.filter(unmeasured)
  // `ledger.floorKeepsCurated` (the index; coordinator round 20 (c), owner 2026-11-03 "Last used > Curated Best > Best"): the floor keeps a
  // SeaDex-best copy, and one of the viewer's last-used line, with FLOOR_KEPT_MIN or more counted seeders (1-2 stay under the walk's health
  // floor); a plain trusted copy is not kept. Every row the floor drops leaves a skip (build 275bddf2: 318 answers / 41 shows had a 3-5 or
  // 1-2 seeder SeaDex-best copy dropped with no record, e.g. Momentary Lily [Erai-raws] WEB-DL 4).
  const keepCurated = ledger.floorKeepsCurated === true
  const lastLine = String(groupPrefs.lastPlayedGroup || '').trim().toLowerCase()
  // `ledger.curatedFirstWhenWeak` (the index; owner, 2026-11-11: "curated should win or otherwise the native resolution should win if its
  // an upscale", "still try to download the prefered resolution"; 2026-11-03: "Last used > Curated Best > Best"): such a copy is kept
  // from 1 counted seeder, so it is tried first even beside a healthy ordinary copy; a copy that gives no bytes is replaced by the app's
  // own fallback (5 minutes, then the next copy).
  const keptMin = ledger.curatedFirstWhenWeak === true ? 1 : FLOOR_KEPT_MIN
  // With `curatedFirstWhenWeak`, owner R309 (2026-11-13, weekend item p5-5-1-curated-under-allowed): under "Allowed"
  // an untrusted ordinary download does not pass a curated best one "except when the curated one has only 1 or 2 seeders and a healthy
  // download exists". This floor runs only where a healthy copy exists (`measuredStrong`), so there a curated best needs FLOOR_KEPT_MIN.
  // The last-used line keeps its place from 1 seeder, as before.
  const curatedGivesWay = ledger.curatedFirstWhenWeak === true && untrustedPolicy(target, settings) === 'allow'
  const curatedKept = (/** @type {any} */ c) => {
    if (!keepCurated || unmeasured(c)) return false
    const seeders = Number(c.seeders)
    if (!!lastLine && c?.nameWithoutStanding !== true && String(c?.parsed?.releaseGroup || '').trim().toLowerCase() === lastLine) return seeders >= keptMin
    return c?.seadexBest === true && seeders >= (curatedGivesWay ? FLOOR_KEPT_MIN : keptMin)
  }
  const preferredLive = measuredStrong.length
    ? (keepCurated ? accepted.filter((c) => measuredStrong.includes(c) || curatedKept(c)) : measuredStrong)
    : (measuredAny.length ? measuredAny : (unmeasuredRows.length ? unmeasuredRows : accepted))
  if (preferredLive.length !== accepted.length) {
    if (keepCurated) {
      for (const c of accepted) {
        if (preferredLive.includes(c)) continue
        skips.push({ anilistId: target.anilistId, episode: target.nextEpisode, status: 'skipped', reason: 'below_seeder_floor', title: c.item?.title,
          group: c.parsed?.releaseGroup, hash: c.item?.infoHash, displayTitle: target.displayTitle, cover: target.cover, updatedAt: Date.now() })
      }
    }
    accepted.length = 0
    accepted.push(...preferredLive)
  }

  if (sizeOrdersOnly) {
    // A group the user trusts by name counts as trusted in the order (`isTrusted`), as it does at the gate.
    for (const c of accepted) if (!c.trusted && isTrusted(c.item, c.parsed, trustedGroupsOf(settings))) c.trusted = true
    // B8: an earlier revision is hidden while its group's later one is still in the pool alive; the only live copy stays.
    const revisionKey = (/** @type {any} */ c) => {
      const group = String(c?.parsed?.releaseGroup || c?.parseObject?.release_group || '').trim().toLowerCase()
      return group && Number.isFinite(c?.releaseEpisode) ? `${group}|${c.releaseEpisode}` : null
    }
    const revised = new Set(accepted.filter((c) => !c.revisedAway).map(revisionKey).filter(Boolean))
    const current = accepted.filter((c) => !(c.revisedAway && revised.has(revisionKey(c))))
    if (current.length && current.length !== accepted.length) {
      accepted.length = 0
      accepted.push(...current)
    }
  }

  /**
   * `ledger.trustKeepsPlaceUnderAllowed` (the index; security audit 2026-11-12, coordinator's ruling of 04:01): under "Allowed"
   * (`untrustedPolicy` 'allow') an untrusted copy does not pass a trusted one ON THE SIZE ORDER and does not pass a trusted single
   * episode BY BEING A PACK. Both are marks over the rows about to be ordered, so the comparator stays a total order:
   * - `sizeOrderFloor`: an untrusted row stands no earlier in the size order than the best-placed trusted row (sortEngine.js
   *   `compareSizeOrder`); a trusted copy over the size preference is not put behind an untrusted one that fits it;
   * - an untrusted pack's line counts no more than the best trusted single episode's (`lineRun`, read by the line step and the
   *   whole-entry step); its own figure is kept as `lineRunStated`.
   * The rest of Allowed's order stays: seeders, resolution, source, the score. Nothing is refused. Inert without a trusted row.
   */
  // `ledger.untrustedWeighedAlike` (the index; owner R421, 2026-11-14: "currently we have untrusted allowed so they should be weighted the same
  // way the trusted are / For last resort when they are no trusted torrents pick the untrusted ones / and when only trusted than dont take
  // untrusted at all"; R419, R420): under "Allowed" the trust flag weighs nothing in the order: no trusted place in the size order or the
  // line (the block below), no trusted points in the score (`trustAlike`, sortEngine.js `formatScoreBreakdown`). "Last resort" and "Only
  // trusted" are unchanged (the untrusted-last tiers above; the acceptance step). The fake-name protections stay (`nameWithoutStanding`).
  const trustAlike = ledger.untrustedWeighedAlike === true && untrustedPolicy(target, settings) === 'allow'
  if (sizeOrdersOnly && ledger.trustKeepsPlaceUnderAllowed === true && !trustAlike && untrustedPolicy(target, settings) === 'allow') {
    const sizeOpts = { preferredSizeBand: settings.autoGrabSize || '', ...(sizeUnits !== DEFAULT_SIZE_BAND_UNITS ? { sizeBandUnits: sizeUnits } : {}),
      target, ...(spanBySize || legacyStanding ? {} : { packHoldsTarget: true }) }
    const isPack = (/** @type {any} */ c) => (Number(c.episodesCovered) || 1) > 1 || c.item?.isBatch === true
    const trustedRows = accepted.filter((c) => c.trusted === true)
    /** @type {number[] | null} */
    let floor = null
    for (const c of trustedRows) floor = earlierSizePlace(floor, sizeOrderPlace(c, sizeOpts))
    const singles = trustedRows.filter((c) => !isPack(c) && Number.isFinite(c.lineRun))
    const lineCap = singles.length ? Math.max(...singles.map((c) => Number(c.lineRun))) : null
    for (const c of accepted) {
      delete c.sizeOrderFloor
      // "Untrusted" as the acceptance step reads it (filters.js): an upload the tracker does not flag and the user does not list. A Usenet
      // post is no such upload (the trust gate skips it, and 'Last resort' does not put it last): it keeps its place here too.
      if (c.trusted === true || c.kind === 'nzb') continue
      if (floor) c.sizeOrderFloor = floor
      if (lineCap != null && isPack(c) && Number(c.lineRun) > lineCap) {
        c.lineRunStated = c.lineRun
        c.lineRun = lineCap
      }
    }
  }

  // The shared comparator decides, then delivery breaks a genuine tie.
  //
  // There used to be a resolution pre-sort here, ahead of the comparator. It was both
  // redundant and divergent: preferred resolution is already the single heaviest term in
  // the shared score (weight 320, above SeaDex-best), so this only added a way for
  // AutoGrab to order candidates the modal never would.
  accepted.sort((a, b) => {
    // After file identity fails, spend the next bounded inspection on a different
    // release before another codec/checksum variant. All policy, group, resolution
    // and liveness gates above still apply; deferred variants remain reachable.
    const familyAttempts = ledger.deliveryAttemptedFamilies
    const diversity = (familyAttempts?.[deliveryAttemptFamily(a)] || 0) -
      (familyAttempts?.[deliveryAttemptFamily(b)] || 0)
    if (diversity) return diversity
    const cmp = compareReleaseCandidates(a, b, {
      trustedFirst,
      ...(trustAlike ? { trustAlike: true } : {}),
      sortEngine,
      settings: rankSettings,
      target,
      /**
       * The two group signals, ranked at different heights either side of SeaDex.
       *
       * Unattended downloads switching group between episodes is the failure users actually
       * notice: episode 1 from Erai-raws and episode 2 from SubsPlease means different
       * subtitle styling, fonts and naming mid-season. So the group this season is actually
       * being taken in outranks a curated recommendation, while a group merely *pinned* in
       * settings does not — see `groupPreferencesFor`.
       *
       * Both read the preference belonging to the *mission this target came from*, never
       * the modal's learned affinity, which would quietly steer unattended grabbing from
       * browsing activity.
       */
      lastPlayedGroup: groupPrefs.lastPlayedGroup,
      lastPlayedLine: groupPrefs.lastPlayedLine,
      preferredGroup: groupPrefs.preferredGroup,
      /**
       * The user's download-size preference, applied here and nowhere else.
       *
       * Shared by automatic AutoGrab (airing polls) and the context-menu / library download
       * actions that commit without opening the modal. Ranks *above* SeaDex in the prelude
       * so a curated remux is not taken when the preference is Standard (or mini/tiny).
       * Within the in-band tier it orders closest-to-ceiling first.
       *
       * In the modal this is left unset — SeaDex stays first and the person can see sizes.
       */
      preferredSizeBand: settings.autoGrabSize || '',
      // Set only for a non-default unit system (historical replays), so the comparator's
      // input is unchanged for every production pick.
      ...(sizeUnits !== DEFAULT_SIZE_BAND_UNITS ? { sizeBandUnits: sizeUnits } : {}),
      /**
       * Oversized tier only: the release that overshoots the stated size least comes first.
       * Every row here bands `huge` and ties on band, so without this the raw score would
       * pick — and its answer is usually the biggest remux. The key sits at the size
       * preference's own height in the prelude: identity, resolution and the last-played
       * group (the season's run lock) still decide first, and a superseded revision never
       * leads its replacement for being a few MB smaller.
       */
      oversizeSmallestFirst: sizeFallbackUsed,
      ...(sizeOrdersOnly ? { standingOrder: true } : {}),
      ...(legacyStanding ? { legacyStanding: true } : {}),
      ...(spanBySize ? { spanBySize: true } : {}),
      // `ledger.curatedYieldsToSize` (owner 2026-11-12): an oversized curated copy has no curated lead (sortEngine.js `curatedLead`).
      ...(sizeOrdersOnly && ledger.curatedYieldsToSize === true ? { curatedYieldsToSize: true } : {})
    })
    if (cmp) return cmp
    return compareDelivery(a.kind, b.kind, preferDelivery, a, b)
  })

  // Oversized tier only: the head overshoots least; one explicit, measured reason may hand
  // the pick to a release at most 1.25x its size. The replacement moves to the front so the
  // explain list's first row is still the pick.
  if (sizeOrdersOnly) {
    sizeFallbackUsed = oversizedAdmitted.has(accepted[0]) && !pendingPacks.has(accepted[0])
    packTierUsed = pendingPacks.has(accepted[0])
  }
  const smallestRow = sizeFallbackUsed ? accepted[0] : null
  const override = sizeFallbackUsed && !sizeOrdersOnly
    ? oversizeHealthOverride(accepted, {
      settings,
      target,
      lastPlayedGroup: groupPrefs.lastPlayedGroup,
      lastPlayedLine: groupPrefs.lastPlayedLine,
      preferredGroup: groupPrefs.preferredGroup,
      attemptedFamilies: ledger.deliveryAttemptedFamilies
    })
    : { index: 0, reason: null }
  if (override.index > 0) accepted.unshift(...accepted.splice(override.index, 1))

  // A row only proof admits (`rowProof`, its name refused) comes after every row its name accepts, in the comparator's order: proof
  // never displaces a delivery the names support, and the walk reaches it once those are spent.
  if (accepted.some((c) => c.proofAdmitted)) {
    const ordered = [...accepted.filter((c) => !c.proofAdmitted), ...accepted.filter((c) => c.proofAdmitted)]
    accepted.length = 0
    accepted.push(...ordered)
  }

  /**
   * Take the comparator's first row. The modal still rearranges its *displayed* head with
   * `arrangeLadder` so a person can reach a fansub, a remux, and a ripper from the first
   * screen; that is a list layout, not a judgement of which release is best. Reading it as
   * a pick is how MTBB's 98 GiB pack beat MiniMTBB on Attack on Titan and how KamiFS (the
   * fansub slot, AnimeTosho `null` seeders) beat Death Note's 202-seed BDRip.
   *
   * AutoGrab's job is one unattended download. After the gates above — merge, drop dead
   * swarms, size tier, resolution, scrape only if nothing counted survived, 6-seeder
   * floor — the shared sort engine is the same order the modal already computed (with the
   * smallest-first key switched on at the size preference's height when the oversized tier
   * is in use, and only that tier's named health override after it). The pick is that
   * order's head, not section 3.
   */
  const best = accepted[0]
  const { item, parsed, resolved } = best
  // Only on a pick from the oversized tier, so an in-band pick is byte-identical to the
  // strict picker's and historical receipts replay unchanged.
  const sizeFallback = sizeFallbackUsed
    ? {
        ceiling: sizeCeiling,
        overCeiling,
        band: sizeBand(bytesPerEpisode(best), sizeMinutes, sizeUnits),
        bytesPerEpisode: bytesPerEpisode(best),
        episodesCovered: best.episodesCovered,
        ceilingBytesPerEpisode: sizeBandCeilingBytes(sizeCeiling, sizeMinutes, sizeUnits),
        // Why this one: the release that overshoots least, the one taken, and the one named
        // reason when they differ (null when the smallest itself was taken).
        healthOverride: override.reason,
        smallest: sizeFallbackRow(smallestRow),
        chosen: sizeFallbackRow(best)
      }
    : null
  // What the verified walk measures this pick's selected files against (see the size tiers
  // above): a pack from the band (`pending: false`) or the pack tier (`pending: true`), only
  // under `packSizeBySelectedFiles`. Never on an oversized-fallback pick, which is already
  // taken above the ceiling, nor on a single-episode release, whose listing size is its file.
  const selectedFilesSize = selectedFilesMeasured && !sizeFallbackUsed && sizeMinutes != null &&
    (packTierUsed || selectedFilesPackCandidate(best, target, { nzb: ledger.usenetFileProof === true }))
    ? {
        version: SELECTED_FILES_SIZE_VERSION,
        ceiling: sizeCeiling,
        units: sizeUnits,
        episodeMinutes: sizeMinutes,
        ceilingBytesPerEpisode: sizeBandCeilingBytes(sizeCeiling, sizeMinutes, sizeUnits),
        pending: packTierUsed,
        // `ledger.sizeByOwnFiles`: the walk counts the selected files and what belongs to them, as the app downloads since 037ae4dd
        // (verifiedSelection.js `selectedFilesSizeVerdict`), not every non-video file of the pack.
        ...(ledger.sizeByOwnFiles === true ? { ownFiles: true } : {}),
        listing: {
          bytes: best.size,
          episodesCovered: best.episodesCovered,
          bytesPerEpisode: bytesPerEpisode(best),
          band: sizeBand(bytesPerEpisode(best), sizeMinutes, sizeUnits)
        }
      }
    : null
  // The runners-up, not just the winner. "Why did it take that one?" is unanswerable from
  // the winner alone — the useful information is what it beat and by how much, and that
  // is also the only way to check the pick agrees with the list the modal shows.
  const ranked = accepted.slice(0, RANKED_EXPLAIN_ROWS).map((row) => ({
    title: row.item.title,
    hash: row.item.infoHash,
    ...(ledger.deliveryAttemptedFamilies ? { priorFamilyAttempts: ledger.deliveryAttemptedFamilies[deliveryAttemptFamily(row)] || 0 } : {}),
    group: row.parsed?.releaseGroup || '',
    seeders: row.seeders,
    trusted: row.trusted,
    seadex: row.seadex,
    kind: row.kind,
    qualityScore: row.qualityScore,
    totalScore: row.totalScore,
    // Always null on this path. The modal still stamps ladder sections on its displayed
    // head; AutoGrab no longer rearranges, so the explain list is comparator order.
    ladderSection: row.ladderSection ?? null
  }))
  const group = String(parsed.releaseGroup || '')
  /**
   * This function does **not** record the group.
   *
   * It used to, and that was wrong: the modal path runs this picker purely to discard the
   * result, so computing a winner here fired a write on every *search* — the show's last-used
   * group changed before the user clicked anything, and the list then reordered itself around
   * a choice they never made. Sharing that store between missions made it worse, because an
   * idle search started steering unattended grabbing too.
   *
   * The group is recorded where a release is actually taken: `play`/`queue`/`queueNzb` in the
   * torrent modal, and the successful-enqueue branch in `client.js`.
   */
  const slotIdx = groups.findIndex((g) => g && g.toLowerCase() === group.toLowerCase())
  /** @type {PickExplain} */
  const pick = {
    preferredGroups: groups,
    ranked,
    winner: {
      releaseGroup: group,
      preferredSlot: slotIdx >= 0 ? groups[slotIdx] : null,
      resolution: preferredRes || 'any',
      parsedEpisode: Number(parsed.episodeNumber),
      matchedEpisode: Number(resolved.episode),
      title: item.title,
      hash: item.infoHash,
      kind: best.kind,
      resolutionUsed: resolutionUsed || 'unknown',
      ...(sizeFallback ? { sizeFallback: { ...sizeFallback } } : {})
    },
    attempts,
    ...(sizeFallback ? { sizeFallback: { ...sizeFallback } } : {}),
    ...(selectedFilesSize ? { selectedFilesSize } : {}),
    // Taken from the untrusted tier: nothing trusted was left alive (`untrustedPolicy`: 'last').
    ...(untrustedLastUsed ? { untrustedLast: true } : {})
  }

  return {
    ok: true,
    item,
    parsed,
    kind: best.kind,
    // The pool's line coverage of this release (`lineCoverage.js`), so a re-rank of pick results (`rankRow`) keeps it.
    ...(Number.isFinite(best.lineRun) ? { lineRun: best.lineRun } : {}),
    ...(Array.isArray(best.sizeOrderFloor) ? { sizeOrderFloor: best.sizeOrderFloor } : {}),
    // A pre-v94 replay: a re-rank of this result (`rankRow`, `standingRow`) reads the same legacy rules.
    ...(legacyStanding ? { legacyStanding: true } : {}),
    ...(withoutKnownEvidence ? { withoutKnownEvidence: true } : {}),
    ...(spanBySize ? { spanBySize: true } : {}),
    ...(withoutViewingFactors ? { withoutViewingFactors: true } : {}),
    // The winner is an untrusted upload under a normally-trusted name: a re-rank of this result gives the name no standing either.
    ...(best.nameWithoutStanding === true ? { nameWithoutStanding: true } : {}),
    event: /** @type {import('./types.js').GrabEvent} */ ({
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'matched',
      group: parsed.releaseGroup,
      hash: item.infoHash,
      title: item.title,
      link: item.link,
      displayTitle: target.displayTitle,
      cover: target.cover,
      // Set only when no release existed at the chosen resolution and the gate was relaxed
      // to avoid downloading nothing. Recorded so a surprising resolution in the library is
      // traceable to a decision rather than looking like a bug.
      ...(resolutionFallback ? { resolutionFallback: true } : {}),
      // Same idea for size: nothing at or under the stated ceiling could be downloaded, so
      // the smallest healthy release above it — or a slightly larger, clearly healthier or
      // better one — was taken. Carries the measurement that justified it.
      ...(sizeFallback ? { sizeFallback: { ...sizeFallback } } : {}),
      updatedAt: Date.now()
    }),
    skips,
    pick
  }
}

/**
 * Tie-break by delivery preference when ranks are equal.
 * @param {'torrent' | 'nzb'} a
 * @param {'torrent' | 'nzb'} b
 * @param {'auto' | 'torrent' | 'usenet'} prefer
 * @param {{ seeders?: number }} candA
 * @param {{ seeders?: number }} candB
 */
function compareDelivery (a, b, prefer, candA, candB) {
  if (a === b) return 0
  if (prefer === 'usenet') return a === 'nzb' ? -1 : 1
  if (prefer === 'torrent') return a === 'torrent' ? -1 : 1
  // auto: healthy torrent beats nzb; otherwise nzb beats dead torrent
  if (a === 'torrent' && (Number(candA.seeders) || 0) > 0) return -1
  if (b === 'torrent' && (Number(candB.seeders) || 0) > 0) return 1
  return a === 'nzb' ? -1 : 1
}

/**
 * Whether AutoGrab should ask the tracker for blank seeder counts.
 *
 * A remaining torrent with a live count is enough — scrape is skipped. Explicit 0 is
 * already dropped before this runs, so "known" here means a swarm that can still be
 * picked. Unmeasured-only pools, and pools whose counted rows all failed earlier gates,
 * still scrape.
 *
 * @param {Array<{ kind?: string, seeders?: number | null }>} rows
 */
/** A source class's standing for `unlendBelowBetterSource` (remux > Blu-ray > web-dl > web-rip > TV / DVD); unknown states none. */
const SOURCE_TIER = /** @type {Record<string, number>} */ ({ remux: 5, bd: 4, webdl: 3, webrip: 2, tv: 1, dvd: 1 })
const sourceTierOf = (/** @type {any} */ c) => SOURCE_TIER[detectSourceClass(c?.item?.title || '', c?.parsed)] ?? null

/**
 * Ledger `lentSeedersKeepSource` (index, owner 2026-11-08: "Some get worse: a few swaps go from a Blu-ray rip to a web rip"): a row whose
 * seeder count was lent from its Nyaa twin (`item.seedersLent`, the index's src/live/listed-trust.mjs) goes back to unmeasured, as it was
 * before the lending, while a counted row of its own (not lent, seeded) among the accepted rows states a better source and names the target
 * at least as directly (its own name before an extra's parent's, before a loose one: looseName.js). A row stating no source counts below
 * Blu-ray. It is then measured, or not, as any unmeasured row. Read over every accepted row before the size tiers: a reorder inside one tier
 * missed the case it was made for (Gundam 00 S2 16: the lent Erai-raws WEB pack stood alone in the first tier, hchcsen's 98 GB BD remux in
 * the oversized one). Okitsura 04: SubsPlease's own-named copy, which states no source, lent 26, went ahead of neoDESU's own-named BD copy
 * with 30 counted seeders, which master delivered. The name rule keeps the case the lending was made for: MHA Heroes Rising Epilogue Plus,
 * the special's own `[PlusUltraSubs] ... Picture Drama` (no source stated) beside the film's BD packs, which name it only by its parent.
 * Trust and source: for a lent row the source tier comes before trust (Erai-raws' trusted WEB copy gave way to neoDESU's untrusted BD); the
 * trusted flag still orders it as before among counted rows (trust is a ranking factor, never forced first: owner R40; health over size:
 * owner). Counted rows are never changed.
 * @param {any[]} accepted candidates; changed in place (a changed row gets a copy of its item)
 * @param {any} [target] @param {{ joinedOwn?: boolean }} [opts]
 */
export function unlendBelowBetterSource (accepted, target = null, opts = {}) {
  // Lent means the count exists only because of the lending: a row Anime Tosho found. A row standing for a Nyaa listing that carries the mark
  // holds that listing's own count (master counted it too): clearing it moved 26 sample picks from batches to singles (Strike Witches 501 05:
  // 1080p batch -> 360p) and 114030/1 Toji no Miko Kizamishi from [Drag]'s BD to Erai-raws' web copy.
  // A row first counted by the always-measure scrape (`seedersMeasuredAtPick`) holds a count of the same standing: it never lifts the row above a better source.
  const lent = (/** @type {any} */ c) => c?.seeders != null && ((c?.item?.seedersLent === true && c?.item?.host === 'animetosho') || c?.item?.seedersMeasuredAtPick === true)
  const counted = (/** @type {any} */ c) => !lent(c) && c?.kind !== 'nzb' && Number(c?.seeders) > 0
  if (!accepted.some(lent)) return accepted
  /** How directly a row names the target: 0 its own name, 1 only an extra's parent's, 2 loosely. */
  const nameTier = (/** @type {any} */ c) => {
    if (!target || !c?.item || !c?.parsed) return 0
    const o = { proof: rowProof(c.item, target), joinedOwn: opts.joinedOwn === true }
    if (namesTargetLoosely(c.item, c.parsed, target, o)) return 2
    return opts.joinedOwn === true && namesTargetByParentOnly(c.item, c.parsed, target, o) ? 1 : 0
  }
  const rivals = accepted.filter(counted).map((c) => ({ tier: sourceTierOf(c), name: nameTier(c) })).filter((r) => r.tier != null)
  const hashOf = (/** @type {any} */ c) => String(c?.item?.infoHash || '').trim().toLowerCase()
  // A torrent whose own listing row is counted beside its lent copy holds a real count, not a lent one: clearing the copy's made the walk read
  // the release as an unknown swarm, and a seeded single then went ahead of it (extras / passing samples on 430f8f04: 26 picks changed,
  // e.g. Strike Witches 501 05 from Erai-raws' 1080p batch to HorribleSubs' 360p single, Soukou Musume Senki 08 from the v2 batch to v1).
  const countedHashes = new Set(accepted.filter(counted).map(hashOf).filter(Boolean))
  for (const c of accepted) {
    if (!lent(c) || countedHashes.has(hashOf(c))) continue
    // No source stated reads as below Blu-ray (Okitsura 04's SubsPlease copy).
    const tier = sourceTierOf(c) ?? SOURCE_TIER.webdl
    const name = nameTier(c)
    if (!rivals.some((r) => r.tier > tier && r.name <= name)) continue
    // The row's own count too: the walk ranks and holds releases by the item it is handed (Okitsura 04: with only the candidate's count
    // cleared, the walk still held the BD copy behind the lent WEB rows).
    c.seeders = null
    c.item = { ...c.item, seeders: null }
  }
  return accepted
}

export function poolNeedsSeederScrape (rows) {
  return !(rows || []).some((c) => c?.kind !== 'nzb' && c?.seeders != null && Number(c.seeders) > 0)
}

/**
 * A rung holding a torrent row nobody counted (an NZB has no swarm): with `ledger.measureEveryUncounted` those rows are measured before the pick.
 * @param {any[]} rows
 */
export function anyUncounted (rows) {
  return (rows || []).some((c) => c?.kind !== 'nzb' && c?.seeders == null)
}

/**
 * A row a tracker measured dead: zero seeders, with the scrape receipt that measured it
 * (`applyScrapedSeeders` stamps it on the row). A listing zero no tracker confirmed is not.
 * @param {any} c a ranked candidate
 */
function deadByReceipt (c) {
  return aliveRank(c) === 0 && c?.seeders === 0 && !!c?.item?.seederScrape
}

/**
 * @param {any[]} accepted
 * @param {string} preferredRes
 * @param {import('../types.js').SortEngineSettings} sortEngine
 * @param {any} scrape
 * @param {(c: any) => boolean} [measure] which rows to scrape: by default the unmeasured ones
 */
async function applyScrapedSeeders (accepted, preferredRes, sortEngine, scrape, measure = (c) => c.seeders == null) {
  const receipts = []
  for (const source of ['nyaa', 'sukebei']) {
    const rows = accepted.filter(c => c.kind !== 'nzb' && measure(c) &&
      (c.item?.host === 'sukebei' ? 'sukebei' : 'nyaa') === source)
    const hashes = rows.map(c => c.item?.infoHash).filter(Boolean)
    if (!hashes.length) continue
    const counts = await scrapeSeederCounts(hashes, { scrape, source })
    if (counts.receipt) receipts.push(counts.receipt)
    for (const c of rows) {
      const hash = String(c.item?.infoHash || '').toLowerCase().trim()
      if (!counts.has(hash)) continue
      c.seeders = counts.get(hash)
      shareMeasuredSeeders(hash, c.seeders)
      // Ranking uses the measurement, while the discovery item retains its source count.
      if (c.item && counts.receipt) c.item = { ...c.item, seederScrape: counts.receipt }
      enrichResultScores(c, {
        preferredResolution: preferredRes,
        preferredCodecs: sortEngine.preferredCodecs,
        seadex: !!c.seadex
      })
    }
  }
  return receipts
}

/**
 * The listing zeros that are still zero, asked on the client's public trackers (seeder-scrape-v5)
 * in receipts of at most PUBLIC_SCRAPE_MAX_HASHES hashes. A counted seeder revives the row and
 * attaches that receipt; a row no tracker counts keeps its zero and its own tracker's receipt.
 * @param {any[]} accepted @param {string} preferredRes
 * @param {import('../types.js').SortEngineSettings} sortEngine @param {any} scrape
 */
async function applyPublicScrapedSeeders (accepted, preferredRes, sortEngine, scrape) {
  const receipts = []
  const rows = accepted.filter(c => c.kind !== 'nzb' && c.seeders === 0 && /^[a-f0-9]{40}$/i.test(String(c.item?.infoHash || '').trim()))
  const hashes = [...new Set(rows.map(c => String(c.item.infoHash).toLowerCase().trim()))].sort()
  for (let index = 0; index < hashes.length; index += PUBLIC_SCRAPE_MAX_HASHES) {
    const counts = await scrapeSeederCounts(hashes.slice(index, index + PUBLIC_SCRAPE_MAX_HASHES), { scrape, source: 'public' })
    if (counts.receipt) receipts.push(counts.receipt)
    for (const c of rows) {
      const hash = String(c.item.infoHash).toLowerCase().trim()
      if (!(counts.get(hash) > 0)) continue
      c.seeders = counts.get(hash)
      shareMeasuredSeeders(hash, c.seeders)
      if (counts.receipt) c.item = { ...c.item, seederScrape: counts.receipt }
      enrichResultScores(c, { preferredResolution: preferredRes, preferredCodecs: sortEngine.preferredCodecs, seadex: !!c.seadex })
    }
  }
  return receipts
}

/**
 * Language words the override reads on top of `detectReleaseLanguage`.
 *
 * In production the English pass has already lost every row that detector names
 * (`tagForeignReleases` in the cascade), so the detector alone separates nothing there. What
 * still reaches the pass is the spelled-out or regional tag it deliberately leaves alone —
 * `[Latino]`, `[Sub Indo]`, `[Spanish]`, `[Vietsub]`, `[Turkish]`, `[Portuguese]`,
 * `[Hindi Dub]` — and a dub or a hardsub is a different product from a soft sub whatever its
 * language. This list never labels or drops a release: it only refuses the override when X
 * and Y do not carry the same set, so a false positive costs a health swap, never a download.
 */
const OVERRIDE_LANGUAGE_WORDS = /(?:^|[^\p{L}])(latino|latin|spanish|castellano|espa[nñ]ol|indo|indonesian?|vietsub|viet|vietnamese|turkish|t[uü]rk[cç]e|portuguese|portugu[eê]s|brazilian|hindi|tamil|telugu|bengali|urdu|thai|malay|arabic|french|german|italian|russian|polish|chinese|korean|persian|farsi|hebrew|greek|dutch|czech|hungarian|romanian|ukrainian|filipino|tagalog|dub|dubbed|dublado|doblado|dubbing|hard[\s_-]?subs?|hardsubbed)(?=$|[^\p{L}])/giu

/**
 * What a title says about its subtitle language, for the override's sameness test only.
 * @param {string} title
 */
function overrideLanguageKey (title) {
  const t = String(title || '')
  const words = new Set()
  for (const m of t.matchAll(OVERRIDE_LANGUAGE_WORDS)) {
    const w = m[1].toLowerCase().replace(/[\s_-]/g, '')
    words.add(w.startsWith('hardsub') ? 'hardsub' : w)
  }
  return `${detectReleaseLanguage(t) || ''}|${[...words].sort().join(',')}`
}

/**
 * The oversized tier's one health override, applied to the comparator's finished order.
 *
 * The oversized tier takes the release that overshoots the user's size least (`ordered[0]`,
 * the head of the order: family diversity, identity, the group's own revisions, then bytes
 * per episode). That is the right answer between releases that will all download. It is the
 * wrong one when the smallest is a 7-seed swarm and a release a few percent larger has three
 * hundred, or when it is an untrusted upload and the SeaDex-best encode sits just above it.
 * So exactly one later row Y may replace the head X, and only when every one of these holds:
 *
 * - Y is within `ratio` (1.25x) of X in bytes per episode, so health never buys an
 *   arbitrarily large file;
 * - Y is identity-equal to X (`compareIdentityPrelude`: liveness, season, extras identity,
 *   resolution, the season's run lock) and has had exactly as many delivery attempts in its
 *   family, so no rule above size is ever overturned;
 * - X and Y each carry a parsed release group, and they are different groups (folded, so
 *   one group's spellings are one group); Y is a torrent its own group has not replaced:
 *   neither `revisedAway` nor `superseded`. Two releases of one group are often two versions
 *   of one release, and not every version spelling is detected (`S01E04v2`, `REPACK`,
 *   `PROPER`), so the override never chooses between them; the comparator's version
 *   handling does. A row with no parsed group (a bracketless name, a scene `…-GRP` name)
 *   cannot be shown to be another group's release, so it never replaces X, and an ungrouped
 *   X is never replaced. These are only ever reasons *not* to override, so the pool-level
 *   mark can keep today's pick but never move it;
 * - Y reads as the same subtitle language as X (`overrideLanguageKey`: the detector plus the
 *   spelled-out tags and dub / hardsub markers it leaves alone, and the provider's
 *   `fallbackLanguage` flag): a Latino or Vietsub copy that reached the English pass is
 *   never a healthier copy of the English release;
 * - Y is not behind X on the user's own group wishes: when X is from the pinned per-show
 *   group or the preferred-groups list and Y is not, only SeaDex-best may replace it — the
 *   one signal the comparator already ranks above both;
 * - and one of two measured reasons:
 *   - `seeders`: X's swarm was counted below `OVERSIZE_HEALTHY_SEEDERS` (20) and Y's count is
 *     at least twice X's and at least ten more — a swarm that is clearly, not marginally,
 *     healthier;
 *   - `curated`: Y's swarm was counted at or above the seeder floor and Y outranks X on the
 *     curation the comparator itself ranks (SeaDex-best > SeaDex alt > trusted, the last
 *     only while the user ranks trust first, `trustedFirst`): Y is SeaDex-best and X is
 *     neither SeaDex-best nor trusted, or Y is trusted and X carries no curation at all. A
 *     SeaDex-alt X is never handed to a merely trusted Y — every ranker orders SeaDex above
 *     the trusted flag, so that swap would be the override inventing a preference.
 *
 * The first qualifying row in the comparator's order wins (the smallest, as rows are already
 * ordered by size). Nothing else — upload age, encode-quality points, size-efficiency steps,
 * the pool-level superseded mark — can move the choice; it is the comparator's head unless a
 * named reason applies. Unmeasured counts never qualify. Runs only over rows that already
 * survived the dead-row drop, the per-tier scrape and the seeder-floor preference (so X is
 * below the floor only when no counted row clears it, and then no Y can qualify either).
 *
 * @param {any[]} ordered the oversized tier's rows, in final comparator order
 * @param {{ settings?: any, target?: any, lastPlayedGroup?: string, preferredGroup?: string, attemptedFamilies?: Record<string, number> | null }} opts
 * @param {number} [ratio]
 * @returns {{ index: number, reason: 'seeders' | 'curated' | null }}
 */
export function oversizeHealthOverride (ordered, opts = {}, ratio = OVERSIZE_NEAR_SMALLEST_RATIO) {
  const none = { index: 0, reason: /** @type {null} */ (null) }
  const x = ordered?.[0]
  if (!x) return none
  const xBytes = bytesPerEpisode(x)
  if (!Number.isFinite(xBytes) || xBytes <= 0) return none
  const groupOf = (c) => {
    const g = String(c?.parsed?.releaseGroup || c?.parseObject?.release_group || '').trim().toLowerCase()
    return !g || g === 'no group' || g === 'nogroup' ? '' : foldGroupFamily(g)
  }
  const xGroup = groupOf(x)
  if (!xGroup) return none
  const measured = (c) => c?.kind !== 'nzb' && c?.seeders != null && Number.isFinite(Number(c.seeders))
  const trustCounts = opts.settings?.trustedFirst !== false
  const trusted = (c) => trustCounts && c?.trusted === true
  const seadexAny = (c) => c?.seadexBest === true || c?.seadex === true || c?.host === 'seadex'
  // Y outranks X on curation: SeaDex-best over an X that is neither SeaDex-best nor trusted;
  // trusted over an X with no curation at all (no SeaDex flag of any kind, not trusted).
  const outranksOnCuration = (y, x) =>
    (y?.seadexBest === true && x?.seadexBest !== true && !trusted(x)) ||
    (trusted(y) && !seadexAny(x) && !trusted(x))
  const pinnedKey = foldGroupFamily(String(opts.preferredGroup || '').trim())
  // The user's own group wishes: the pinned per-show group, and the preferred-groups list as
  // the score reads it (`preferenceRank` under 40; an empty list ranks every row alike).
  const wanted = (c) => (!!pinnedKey && groupOf(c) === pinnedKey) || Number(c?.preferenceRank ?? 50) < 40
  const familyAttempts = (c) => opts.attemptedFamilies?.[deliveryAttemptFamily(c)] || 0
  const identityOpts = { settings: opts.settings, target: opts.target, lastPlayedGroup: opts.lastPlayedGroup, lastPlayedLine: opts.lastPlayedLine }
  const titleOf = (c) => String(c?.item?.title || c?.title || '')
  const language = (c) => `${(c?.item?.fallbackLanguage || c?.fallbackLanguage) ? 'fallback' : 'primary'}|${overrideLanguageKey(titleOf(c))}`
  const xLanguage = language(x)
  const xSeeders = measured(x) ? Number(x.seeders) : null
  for (let i = 1; i < ordered.length; i++) {
    const y = ordered[i]
    if (y?.kind === 'nzb' || y?.revisedAway === true || y?.superseded === true) continue
    const yGroup = groupOf(y)
    if (!yGroup || yGroup === xGroup) continue
    const yBytes = bytesPerEpisode(y)
    if (!Number.isFinite(yBytes) || yBytes <= 0 || yBytes > xBytes * ratio) continue
    if (familyAttempts(y) !== familyAttempts(x)) continue
    if (language(y) !== xLanguage) continue
    if (compareIdentityPrelude(x, y, identityOpts) !== 0) continue
    if (!measured(y)) continue
    if (wanted(x) && !wanted(y) && y.seadexBest !== true) continue
    const ySeeders = Number(y.seeders)
    if (xSeeders != null && xSeeders < OVERSIZE_HEALTHY_SEEDERS &&
        ySeeders >= Math.max(2 * xSeeders, xSeeders + 10)) {
      return { index: i, reason: 'seeders' }
    }
    if (outranksOnCuration(y, x) && ySeeders >= AUTOGRAB_MIN_SEEDERS) {
      return { index: i, reason: 'curated' }
    }
  }
  return none
}

/**
 * The fields `sizeFallback.smallest` / `.chosen` record about a row: enough to audit the
 * override from the event alone.
 * @param {any} c
 */
function sizeFallbackRow (c) {
  return {
    title: c.item?.title ?? c.title ?? '',
    hash: c.item?.infoHash ?? null,
    group: c.parsed?.releaseGroup || '',
    bytesPerEpisode: bytesPerEpisode(c),
    seeders: c.seeders ?? null,
    trusted: !!c.trusted,
    seadexBest: !!c.seadexBest
  }
}

/**
 * The oversized tier's stricter revision mark: `revisedAway` is set only when the same
 * group published a higher version of the *same stated episode* (the release's own parse,
 * not the resolved one) in this pool.
 *
 * `superseded` cannot carry that weight. It keys on the resolved episode, so every row a
 * group has in the pool shares one key and a `v2` of anything — another episode, a TV
 * batch — marks the group's OVA bundle or its season pack superseded too. That is tolerable
 * as a score term; as a hard key above size it reordered unrelated works on retained
 * evidence. Packs (no single stated episode) are never marked. Per-row over the whole pool,
 * so the comparator stays transitive.
 *
 * @param {any[]} candidates
 */
/** Days after an episode airs in which an untrusted upload under a normally trusted name waits for that group's own upload. */
export const TRUSTED_NAME_WINDOW_DAYS = 14
/** A date as the targets carry them: an ISO text, or a number in milliseconds or in seconds. null when it is none. @param {any} value */
function instantOf (value) {
  if (value == null || value === '') return null
  if (typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(String(value))) { const n = Number(value); return !Number.isFinite(n) || n <= 0 ? null : (n < 1e11 ? n * 1000 : n) }
  const t = Date.parse(String(value))
  return Number.isFinite(t) ? t : null
}

/**
 * Whether the wanted episode is inside the window (`ledger.trustedNameWindow`): it airs in the future, or aired fewer than
 * TRUSTED_NAME_WINDOW_DAYS days before the ranking clock (`target.rankingNow`, else now). The air date is `episodeAirDate`, else
 * `airedAt`, as text or as a number (security audit 2026-11-12: a target carrying only `airedAt`, or a numeric date, read as "not in
 * the window"). No known air date at all: inside the window when the show is airing or just ended (`target.airing`: the safe side,
 * coordinator's ruling 2026-11-12 04:58), else not in it.
 * What that costs (measured 2026-11-12 on the 9 Nov build's targets, 268,325 episodes): 6,050 of the 21,663 episodes of airing shows
 * carry no air date (150 of 174 airing shows have at least one), so they count as inside the window for as long as they have none,
 * however old; on the same build 353 airing answers hold an upload of this kind at all and 0 deliver one (accepted by the coordinator).
 * @param {any} target
 */
export function trustedUploadWindowOpen (target) {
  const aired = instantOf(target?.episodeAirDate) ?? instantOf(target?.airedAt)
  if (aired == null) return target?.airing === true
  const now = instantOf(target?.rankingNow) ?? Date.now()
  return now - aired < TRUSTED_NAME_WINDOW_DAYS * 86400000
}

function markOwnRevisions (candidates, { trustGuards = false } = {}) {
  const keyOf = (c) => {
    const group = String(c?.parsed?.releaseGroup || c?.parseObject?.release_group || '').trim().toLowerCase()
    const ep = c?.releaseEpisode
    return group && Number.isFinite(ep) ? `${group}|${ep}` : null
  }
  /** @type {Map<string, number>} */
  const newest = new Map()
  const rows = candidates.map((c) => ({ c, key: keyOf(c), version: detectReleaseVersion(c.title, c.parseObject) }))
  // `trustGuards`: a marked row (`nameWithoutStanding`) revises nothing, and a trusted row is revised only by a trusted one.
  /** @type {Map<string, number>} */
  const newestTrusted = new Map()
  for (const { c, key, version } of rows) {
    if (!key || (trustGuards && c?.nameWithoutStanding === true)) continue
    if (!(newest.get(key) >= version)) newest.set(key, version)
    if (c?.trusted === true && !(newestTrusted.get(key) >= version)) newestTrusted.set(key, version)
  }
  for (const { c, key, version } of rows) {
    const over = trustGuards && c?.trusted === true ? newestTrusted.get(key) : newest.get(key)
    c.revisedAway = !!key && version < /** @type {number} */ (over)
  }
}

/**
 * Rows whose episode was reached only through a continued-numbering offset that the same
 * release line contradicts in this very pool.
 *
 * The resolver may read `[SubsPlease] Hataraku Maou-sama S2 - 14` as episode 1 of a
 * season-2 entry after a 13-episode prequel, or `[Erai-raws] Oshi no Ko 2nd Season - 12`
 * as episode 1 after an 11-episode one — some groups do number a sequel on from the
 * prequel. But when the *same* group, under the same title and the same stated season,
 * also has a row numbered with the requested episode itself (`S2 - 01`, or a
 * `S2 (01-12)` batch), that group restarted its numbering for this season, and the offset
 * reading names a different episode (`S2 - 14` is the next cour's second, `- 12` is this
 * season's twelfth). Measured on retained sequel pools: once the prequel's batch stopped
 * winning, these rows were the picks.
 *
 * Narrow on purpose:
 *   - Only single-episode rows whose own number differs from the resolved episode.
 *   - The contradicting row must state the same season (> 1) under the same folded title
 *     and group family, and use the resolved episode as its own number. A seasonless
 *     `Show - 01` proves nothing — it may be the prequel's first episode, and then the
 *     continuing `Show - 14` is the right row.
 *   - Only an offset to the franchise-absolute number (`target.absoluteEpisode`) or to a
 *     number the target's mapping never offered. A number the mapping offers *besides*
 *     the absolute one is a within-season continuation — `Hataraku Maou-sama!! 2nd
 *     Season` is the second cour of S2, its episode 1 is SubsPlease's `S2 - 13`, and that
 *     line's `S2 - 01` is the first cour's, not a restart.
 *   - Never for a later cour of a season the prequel already carries (the target's titles
 *     state Part/Cour 2+, or a PREQUEL's title states the target's season in words). There
 *     the prequel shares the stated season, so the line's `S2 - 01` is positively the
 *     prequel cour's, and without ani.zip the work queue's `absoluteEpisode` is the
 *     within-season `prior cour + ep` (13 for Hataraku Maou-sama!! 2nd Season), which the
 *     check above cannot tell from a franchise-absolute number.
 * Pool-level, like `markSupersededVersions`, so the comparator stays a total order. It
 * only ever removes rows, and never the last row of an episode: the contradicting row is
 * itself accepted.
 *
 * @param {any[]} candidates
 * @param {any} target
 * @returns {Set<any>}
 */
export function numberingContradictedRows (candidates, target) {
  /** @type {Set<any>} */
  const out = new Set()
  if (seasonSharedWithPrequel(target)) return out
  const absolute = Number(target?.absoluteEpisode)
  // Derived from the fields every built target carries (`mappedEpisode`, `tvSlotEpisode`,
  // the numbering rule), never from a benchmark snapshot's precomputed `allowedEpisodes`.
  const offered = new Set(target ? allowedSearchEpisodes(target) : [])
  const seasonContinuation = (n) => offered.has(n) && n !== absolute
  const lineOf = (c) => {
    const group = foldGroupFamily(String(c?.parsed?.releaseGroup || c?.parseObject?.release_group || ''))
    const name = String(c?.parsed?.animeTitle ?? c?.parseObject?.animeTitle ?? c?.parseObject?.anime_title ?? '')
    const title = foldAlnum(stripSeasonWords(name).body || name)
    const declared = Number(c?.parsed?.animeSeason ?? c?.parseObject?.animeSeason ?? c?.parseObject?.anime_season)
    const season = Number.isFinite(declared) && declared > 0 ? declared : releaseSeasonFromTitle(String(c?.title || ''))
    if (!group || !title || !(Number(season) > 1)) return null
    return `${group}|${title}|${season}`
  }
  const resolvedOf = (c) => {
    const n = Number(c?.resolved?.episode)
    return Number.isFinite(n) && n > 0 ? n : null
  }
  // `releaseEpisode` is null for a pack, and `Number(null)` is a finite 0.
  // R453-1: Some batch syntaxes (`01 ~ 13`) are parsed by anitomy with `episode_number = "01"` and
  // `episode_title = "~ 13"`, giving a finite `releaseEpisode = 1` even though `releaseEpisodeSpan`
  // recognizes the full batch span `{ lo: 1, hi: 13 }`. Treat any candidate whose declared episode
  // span strictly spans multiple episodes and covers `ep` as a batch covering `ep`, never as a
  // contradicted single-episode row.
  const singleOf = (c) => (c?.releaseEpisode == null ? NaN : Number(c.releaseEpisode))
  const spanOf = (c) => {
    const title = String(c?.title || c?.item?.title || '')
    if (!title) return null
    const span = releaseEpisodeSpan(title)
    return span && span.hi > span.lo ? span : null
  }
  /** @type {Map<string, Set<number>>} */
  const ownNumbers = new Map()
  for (const c of candidates) {
    const key = lineOf(c)
    const ep = resolvedOf(c)
    if (!key || ep == null) continue
    const single = singleOf(c)
    const span = spanOf(c)
    const coversSpan = !!span && span.lo <= ep && ep <= span.hi
    const numbersItself = coversSpan || (Number.isFinite(single) && single === ep)
    if (!numbersItself) continue
    if (!ownNumbers.has(key)) ownNumbers.set(key, new Set())
    ownNumbers.get(key)?.add(ep)
  }
  if (!ownNumbers.size) return out
  for (const c of candidates) {
    const single = singleOf(c)
    const ep = resolvedOf(c)
    if (!Number.isFinite(single) || ep == null || single === ep || seasonContinuation(single)) continue
    const span = spanOf(c)
    if (span && span.lo <= ep && ep <= span.hi) continue
    const key = lineOf(c)
    if (key && ownNumbers.get(key)?.has(ep)) out.add(c)
  }
  return out
}

/** Entries numbered on their own: a movie, OVA or special, or a one-episode ONA (a longer ONA is a series that may count on). */
const OWN_COUNT_FORMATS = new Set(['MOVIE', 'OVA', 'SPECIAL'])
/**
 * A word that numbers a release in some other order than the entry's episodes: the franchise's films, OVAs or specials (`Movie 4`,
 * `OVA 10`, `SP 2`), a volume, part, cour or season, a collection. A number beside one may be the target's own place there.
 */
const OTHER_ORDER_WORD = /\b(?:movies?|films?|gekijou?ban|ova|oad|ona|ovas|oads|specials?|sp|recaps?|vol(?:ume)?s?|parts?|cour|seasons?|saison|collection)\b|劇場版|特別編/i

/**
 * The episode a listing states that the target cannot have, or null. Only for an entry with its own known count (`OWN_COUNT_FORMATS`,
 * `target.episodes`): a single episode past that count (`EP1179`, `S01E1157`, `- 08` for a one-episode film), or a run that starts
 * past it, unless a number the target's mapping offers (`allowedSearchEpisodes`: an absolute number, a TV slot) is among them. Never
 * when a word numbers the release in another order (`OTHER_ORDER_WORD`), nor for TVDB's season 0, where an extra has its own place.
 * Read for order only (`pastCountLast`); it refuses nothing.
 *
 * @param {string | null | undefined} title
 * @param {any} target
 * @returns {number | null}
 */
export function statedNumberPastCount (title, target) {
  const format = String(target?.format || '').toUpperCase()
  const count = Number(target?.episodes)
  if (!Number.isInteger(count) || count < 1) return null
  if (!OWN_COUNT_FORMATS.has(format) && !(format === 'ONA' && count === 1)) return null
  const line = String(title || '')
  // A file name spaces its words with `_` or `.` (`One_Piece_Movie_04`); the kind words count inside brackets too (`- 26 (Special)`).
  const spaced = line.replace(/[_.]+/g, ' ')
  // Outside the brackets, which carry the group, resolution, checksum and alternative names.
  const bare = spaced.replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, ' ')
  if (!bare.trim() || /(?:^|[^A-Za-z0-9])S0+E\d/i.test(spaced)) return null
  const offered = new Set(allowedSearchEpisodes(target))
  const longSxe = /(?:^|[^A-Za-z0-9])S0*[1-9]\d*E0*(\d{3,4})(?![0-9]|[.,]5)/i.exec(bare)
  if (OTHER_ORDER_WORD.test(spaced)) {
    // R149-2: An explicit non-season-0 TV episode (`S01E1194 ... Part Two`) is still a TV episode past count
    // when the only other-order word in the listing is a subtitle `Part`/`Vol` marker (not Movie/OVA/Special/Collection).
    if (!longSxe || /\b(?:movies?|films?|gekijou?ban|ova|oad|ona|ovas|oads|specials?|sp|recaps?|collection)\b|劇場版|特別編/i.test(spaced)) return null
    const n = Number(longSxe[1])
    return Number.isFinite(n) && n > count && !offered.has(n) ? n : null
  }
  const span = releaseEpisodeSpan(line, Array.isArray(target?.titles) ? target.titles : [])
  if (span) {
    if (span.lo <= count) return null
    for (const n of offered) if (span.lo <= n && n <= span.hi) return null
    return span.lo
  }
  // `statedEpisode` reads up to three digits after a label; a long-running parent's four-digit `EP1179` / `S01E1157`
  // or zero-padded four-digit standalone episode (`Detective Conan 0165`, `Pocket Monsters 0140`) is read here.
  const long = /(?:^|[^A-Za-z0-9])(?:EP?|S\d{1,2}E)\.?\s?0*(\d{4})(?![0-9]|[.,]5)/i.exec(bare)
  const paddedFour = /(?:^|[\s_-])0(\d{3})(?:v\d+)?(?!\s*[~\-–]\s*\d)(?=$|[\s._\-\])\[])/.exec(bare)
  const paddedFourNum = paddedFour ? Number(paddedFour[1]) : null
  const paddedFourInTitle = paddedFourNum != null && (Array.isArray(target?.titles) ? target.titles : [])
    .some((t) => new RegExp(`(?:^|\\D)0*${paddedFourNum}(?!\\d)`).test(String(t || '')))
  const stated = statedEpisode(line, target, false) ?? (long ? Number(long[1]) : null) ?? (!paddedFourInTitle ? paddedFourNum : null)
  if (stated == null || !Number.isFinite(stated) || stated <= count || offered.has(stated)) return null
  return stated
}

/**
 * The target is a later cour of a season its prequel already carries: its own titles state
 * Part/Cour 2+, or a PREQUEL relation's title states the target's season in words
 * (`The Devil is a Part-Timer! Season 2` before `Hataraku Maou-sama!! 2nd Season`). Reads
 * only `titles`, `seasonHint` and `relatedTitles`, which every built target carries.
 *
 * @param {any} target
 * @returns {boolean}
 */
function seasonSharedWithPrequel (target) {
  if (partSplitFromTitles(Array.isArray(target?.titles) ? target.titles : []) != null) return true
  const season = Number(target?.seasonHint)
  if (!Number.isFinite(season) || season < 1) return false
  return (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
    .filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL')
    .some((r) => (r.titles || []).some((t) => declaredSeasonFromMediaTitle(String(t || '')) === season))
}
