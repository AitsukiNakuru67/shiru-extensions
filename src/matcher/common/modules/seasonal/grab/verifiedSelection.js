import { pickAcceptableRelease, listingRefusal, listingVerified, rowProof, sizeMeasureKey, NAMED_UPSCALE } from './pick.js'
import { namesTargetByParentOnly, namesTargetLoosely } from './looseName.js'
import { seederAvailability, privateTrackerOnly, privateTrackerHosts, torrentAnnounceFacts, ownTrackerMeasuredZero } from './seederScrape.js'
import { sanitizePrivatelyAvailable } from './privateAvailability.js'
import { deliveryAttemptFamily, sizeBand, SIZE_BAND_NAMES } from './variety.js'
import { isVideoFilePath } from '../../anime/videoFiles.js'
import { episodeCompanions } from '../../episodeCompanions.js'
import { NYAA_DELETED_REASON, NYAA_EXISTENCE_UNCONFIRMED_REASON, nyaaExistenceAttemptOutcome, nyaaExistenceIdentity } from './nyaaExistence.js'
import { PART_ONLY_EPISODE_REASON, holdsEpisodeOnlyInParts, titleIsPartOfPoolEpisode } from './episodeParts.js'
import { groupPreferencesFor, untrustedPolicy } from './filters.js'
import { isTrusted, trustedGroupsOf } from './listedTrust.js'
import { findDangerousTorrentFiles } from '../../torrentSafety.js'
import { compareIdentityPrelude, compareStanding, compareStandingOrder, sortEngineFromSettings } from './sortEngine.js'
import { detectResolution, isRawDiscImage, resolutionLadder } from './releaseQuality.js'
import { compareReleaseCandidates, toRankCandidate } from './rankCandidates.js'
import { classifyDeliveryInspection, listedCandidate, listedFilesManifest, nzbFilesInspection } from './candidateInspection.js'
import { recalledEpisodeHdSource } from './hdSource.js'
import { nzbVariant } from './nzbVariant.js'
import { isUsenetIndexer } from './usenetIndexers.js'
import { releaseIndexFacts } from './releaseIndexSearch.js'
import { JOINED_FILE_POLICY, namesInstallmentsByPart, verifyExternalPlayerManifest } from './benchmarkVerifier.js'
import { existenceFailOpen } from './existenceFailOpen.js'
import { releaseEpisodeSpan } from './titleNormalize.js'
import { episodesFromFileName } from '../../anime/episodeFromName.js'
import { isDubOnlyRelease } from './viewingFactors.js'

// v7: the picker it drives may now take a release above the size ceiling when nothing in band survives — the smallest live one, or one
// within 1.25x of it for a named health reason (see oversizeHealthOverride in pick.js) — so attempts can carry sizeFallback. Each
// re-pick re-runs that override over the rows still alive, so a release the walk measured dead is never re-picked and never the release
// it measures from. Once an in-band attempt ends in anything but a proven-unusable outcome (see IN_BAND_UNUSABLE_REASONS), re-picks run
// with the strict ceiling. So do they when the pool holds an in-band row this walk can never deliver (an NZB, or a torrent without a v1
// infoHash) that the picker still accepts (see bandSurvivesOutsideWalk). And a narrowed re-pick that lands on the RAW / non-English
// pass keeps the oversized tier shut unless the full-pool pick itself came from that pass (see fullPoolFallbackLanguage). Every result
// carries sizeBandHold, which says whether (and why) the band was held, so an over_size_band ending gets accurate copy. The oversized
// tier admits only rows the listing verifier calls `verified` for the target (listingVerified in pick.js), proven from the
// catalog's literal titles (rawSearchTitles, or a production target's oversizeIdentity), with the alias-ownership ledger the target
// carries (aliasOwners: listAliasOwnershipIndex over the user's whole list and its relation nodes, the definition the benchmark applies
// to its frozen library; the ledgers are equal only when the list holds the library); every re-pick runs that same gate. No delivery
// was recorded under v7 before the gate landed, so the version is unchanged. v8: deletion safety. When the caller supplies
// `confirmExists`, every candidate whose identity is a nyaa / sukebei torrent is checked against nyaa itself before it is inspected
// (see nyaaExistence.js). A deleted torrent (404/410) is refused as `deleted_on_nyaa`, which proves it unusable, and the walk moves on;
// an unconfirmed one (network error, timeout, any other status) ends the walk with `existence_unconfirmed` and nothing delivered, so
// the next poll retries it and no oversized release is ever taken in its place. Every attempt then carries its `existence` receipt
// (null when the candidate has no nyaa identity). An unconfirmed candidate after an earlier files-verified, availability-unknown one
// ends the walk on that earlier one (`continuationReason: 'existence_unconfirmed'`), as running out of candidates would. A deleted
// listing leaves the pool in every form (its NZBs too), so it never holds the band. Trust is decided before the walk (the gate, filters.js); an Anime Tosho
// listing is no trust signal (owner 2026-11-03: one trust rule, listedTrust.js), and every candidate gets the same safety checks. v10: liveness and walk budget.
// - A torrent whose `private` flag is set and that announces no public tracker (an Anime Tosho
//   mirror of a BakaBT upload, its announce URL a personal passkey) is refused as
//   `private_tracker_only`, which proves it unusable: nobody outside that tracker can download
//   it. Checked on the inspected raw torrent, before its availability.
// - The inspector's tracker evidence may be a `seeder-scrape-v4` receipt (every public tracker
//   the torrent or the client announces to). Its zero is a dead swarm (`measured_zero`) when two
//   or more of the torrent's OWN trackers answered 0 and no tracker counted a seeder (client-only
//   trackers answer 0 for hashes they never saw, so their zeros are not evidence), so an Anime Tosho-only torrent nobody
//   seeds is refused (`dead_swarm`) instead of delivered with availability unknown.
// - A refusal decided before anything about the torrent is fetched (`deleted_on_nyaa`,
//   `not_trusted`) no longer spends one of the MAX_DELIVERY_ATTEMPTS inspections; those
//   refusals have their own budget, MAX_PREFLIGHT_REFUSALS.
// v11: packs judged by the bytes the walk downloads. A pick carrying `pick.selectedFilesSize`
//   (the picker sets it only under `packSizeBySelectedFiles`, which callers pass when streamed
//   download is on: a pack from the band, or from the pack tier between the band and the
//   oversized fallback) is measured once its file list is known: the bytes its one episode's
//   download fetches, the selected files plus every non-video file the client always fetches
//   (`selectedFilesSizeVerdict`), against the same ceiling. Above it, or a
//   pack-tier pick whose selection cannot be measured (the whole-torrent rule then stands), the
//   attempt is refused `over_size_band`, which proves it unusable for the band. That release is
//   not excluded: re-picks name it in `selectedFilesOverBand`, so the picker files it as
//   oversized and only the oversized fallback (smallest-first, the health override) can take
//   it, re-using this walk's inspection without spending another one, and there it is ordered
//   and reported by its measured bytes (`selectedFilesBytesPerEpisode`), never by the listing
//   average that read it in band. When its manifest
//   verified (`selectedFilesVerified`), that proof stands in for the fallback's listing-identity
//   gate: an unspanned season pack the listing verifier calls ambiguous was delivered in band
//   before, and must not become undeliverable for being measured more exactly. A pack-tier
//   attempt never holds the band: by the listing it was above the ceiling all along.
// Every result also carries `privatelyAvailable`: one record per release refused as `private_tracker_only` (see
// privatelyAvailableRecord), so the app keeps the fact that the episode exists on a private tracker without downloading it. No decision
// changes, so the version is unchanged.
// An NZB is screened (screenNzbDelivery) only on a listing the verifier calls `verified` for the target (`listingRefusal`): its
// files are never read, so a row the verifier only doubts, which the walk settles by its files, is refused for Usenet. The walk
// itself, the only delivery a benchmark records, decides as before, so the version is unchanged. A screen ending on a listing refusal
// reports that refusal, not a deletion (round 36); no decision changes. An NZB is also screened by the file list Anime Tosho catalogues
// for the torrent it posts, which then decides (round 36); the torrent walk is unchanged. The screened NZB reads its group's rows
// of the ranked listing as the walk's torrent does (`listedCandidate`, round 37); the walk is unchanged. An NZB whose own row names
// no nyaa listing is checked against the listing of the pool's torrent with its hash (`nzbSourceListed`), so a Usenet post of a
// torrent nyaa deleted is refused like the torrent; the walk is unchanged. The strict benchmark records the NZB fallback after a
// walk that delivered nothing from profile v17 on (`NZB_FALLBACK_VERSION`).
// v12: an in-band attempt whose fetched manifest reads ambiguous (`delivery_unproven`) no longer holds the size band: a re-poll
// reads the same files to the same verdict, so the band has no deliverable survivor and the oversized tier may run. A metadata
// timeout (`delivery_unavailable`) or an unmeasured swarm still holds.
// v13: the hold expires after one failed in-band attempt of any non-dead kind (`holdExpiresAfterOne`), a metadata timeout
// included: the oversized tier may run on the next re-pick. A release whose files verified with its swarm unmeasured is no failure
// (it is the walk's delivery if nothing better turns up in band), so it still holds. Holding the band for a transient failure ended the walk
// at over_size_band every poll for releases whose metadata never arrives (27 of the full run's 545 over_size_band shows were held by
// a metadata timeout alone and had a verified or listing-verified oversized copy). The tier still admits only verified rows, and
// `oversizeFallback: false` still refuses it.
// v14: up to 15 inspected attempts (was 7). Measured live on the 446 shows a v13 walk ended at delivery_attempt_limit: 59 delivered,
// 48 of them past the seventh attempt, all hand-reviewed right (2 unsure on episode-00 numbering); every inspection still verifies.
// v15: a release above the size preference is de-prioritised, never excluded. Callers that deliver through this walk pass
// `oversizeWalkProof`, and the picker then ranks the oversized torrents the listing verifier only doubts as a last tier, after every
// in-band, pack-tier and listing-verified oversized row; this walk's file proof decides them as it decides an in-band pack. Measured
// at 9a17c728: 116 size-blocked shows had no listing-verified oversized row, so the tier never opened, and 66 more ended no_seeders
// with only such rows. A release the walk already read and did not verify stays out; NZBs and hashless torrents never enter.
// Under the same flag a narrowed re-pick on the RAW / non-English pass (`fallbackLanguageOversize`) no longer shuts the oversized
// tiers: once the English rows have failed, the RAW pass's oversized rows come after its in-band ones (Issho ni H Shiyo: a pack
// whose verified files were refused for size was never returned to).
// v16: a release set aside for size whose files proved the target is never lost. Under `ledger.oversizeProvenReturn` (callers that
// deliver through this walk, benchmark profile v34), a walk that would end without a counted delivery (the attempt limit, the pool
// or the picker running out, a refused or repeated pick, or only a verified release whose swarm nobody counted) delivers instead the
// smallest release it refused `over_size_band` whose files verified and whose swarm was measured live: the attempt that refused it
// passed every other check (nyaa's deletion check, trust, the private-tracker and dead-swarm checks), so no inspection is spent and
// nothing is asked again. A verified release delivers in band exactly as before, and an existence check nyaa could not answer for
// an in-band pick still waits for the next poll unless a verified unknown-swarm release would have been delivered in its place.
// The result is `verified_delivery` with `continuationReason` the ending it replaced and `finalAttemptIndex` the set-aside attempt.
// v17: size orders, never refuses (`ledger.sizeOrdersOnly`, benchmark profile v34; the picker's side is in pick.js). No attempt
// holds a size band, so no re-pick is ever made strict for size and no row the walk cannot attempt holds one either; a pack whose
// selected files cannot be measured keeps its own outcome (its file-proof reason) instead of `over_size_band`; a pack measured
// above the ceiling is set aside and ranked again by its measured download, never excluded; and once the inspection budget is
// spent the walk still re-picks the releases it set aside whose files verified, which costs no inspection. The proven set-aside
// return of v16 stands behind all of it.
// Also under the flag, a stronger release is never passed over for a transient failure (the owner's rule: "never download a weaker
// release while a better one has not been settled"): once an attempt ends `delivery_unavailable` (its metadata timed out, or the
// inspection failed), no release of lower standing than it (`standingBelowPending`: identity, resolution, last-played group,
// SeaDex, pinned group, group standing) is delivered by this walk, neither verified, nor as the unknown-swarm fallback, nor as
// the proven set-aside return. Such an attempt reads `stronger_release_pending`, and a walk that delivers nothing for it ends
// `stronger_release_pending` (its natural ending in `continuationReason`), so the next poll retries the stronger release.
// Releases of the same standing still deliver.
// v18: a verified release whose swarm nobody could count stands (`ledger.uncountedStands`, benchmark profile v40; a session's
// paraphrase, not the owner's words: "unknown seeders count normally, and a proven stronger release is never dropped for a weaker
// one". His own words are about the list: "just with the badge of seeders unknown" (2026-11-02), "This should not be hidden but instead
// just shown as seeders unknown" (2026-11-05)). The index turns the hold off for counted copies (`countedBeforeUncounted`). The inspection has
// already asked every allowlisted tracker the torrent or the client announces to (seeder-scrape-v4). When none counted a
// seeder, and no tracker of the torrent's own announce list
// measured it at zero (`ownTrackerMeasuredZero`; a client-default tracker's zero is no measurement), the release is the walk's
// unknown-swarm fallback as before, and from v18 it outranks every later release of lower standing (`standingBelowPending`:
// identity, resolution, last-played group, SeaDex, pinned group, group standing; never size, score or seeders): a weaker release
// that verifies with a counted swarm is not delivered (`stronger_release_uncounted`), the walk stops and delivers the stronger
// uncounted one (`verified_delivery_availability_unknown`, `continuationReason` the same reason), and no weaker set-aside release
// stands in for it at the end of the walk either. A later release of equal or higher standing still wins on its counted swarm.
// v19 (unproven-stronger's v18 plus the size follow-ups): under `ledger.holdEveryWeaker` (benchmark profile v61) the transient
// hold covers every release weaker than one whose attempt ended transiently, not only one of lower standing: weaker is ranked
// below it by the picker's own comparator (`rankedBelowPending`: identity, standing, size order, MKV, score; `standingOrder`, the
// size preference in megabytes). Only a release the comparator cannot tell from it (a tie) still delivers; the next poll retries
// the stronger one. v18's uncounted-swarm hold keeps its own standing comparison.
// v20 (`ledger.healthOverSize`, owner 2026-11-01: "Yes, health wins"): a proven release set aside for its size (files verified,
// swarm counted live) is delivered in place of a weaker one when it clearly outranks it (`setAsideOutranks`): higher on identity or
// standing, else trusted against an untrusted one, else a clearly healthier counted swarm (`HEALTH_OVER_SIZE`: at least twice the
// seeders and at least three more). A delivery it outranks is not taken (`stronger_set_aside`), and the walk delivers the set-aside
// release with that continuation; the proven return at the end of a walk prefers such a release to the smallest one. Within
// comparable health and standing, size still orders as before. An uncounted swarm is never compared (it is no proven release).
// Owner 2026-11-01, "so you should use the proven entries more": every proven release the walk set aside competes so, whatever set
// it aside: its size, or a stronger release still unsettled (`stronger_release_pending`, held proven releases included). The hold
// itself stands: a walk that delivers nothing still ends `stronger_release_pending`; only a weaker delivery yields to them.
// Benchmark profile v81 (`ledger.walkPastCountLast`, same walk version): every re-pick of the walk takes last the rows whose listing
// states an episode past a movie's, OVA's or special's own count (pick.js `pastCountLast`), so the inspections reach the target's own
// names and packs first. Nothing is refused; the first pick (the caller's) is unchanged.
// `ledger.walkLooseNamesLast` (same walk version, 2026-11-06): once an inspected release that names the target only loosely
// (looseName.js `namesTargetLoosely`) proved not to be it (files contradicted or ambiguous), every later re-pick takes the loosely
// named rows after the outright-named ones (pick.js `looseNamesLast`), and a loosely named release left unsettled no longer holds an
// outright-named one back. Nothing is refused; the first pick is unchanged, and so is every walk that never proves a loose row wrong.
// v21 (`ledger.heldReturn`, benchmark profile v79; owner 2026-11-01: nothing waits on a source that does not answer): the mid-walk
// hold of v19 stands, but a walk that would end delivering nothing (the attempt limit, the pool or the picker running out) while
// it holds proven releases (files verified, swarm counted live) back for a stronger one that never settled delivers the best of
// them instead (`bestHeldRelease`): the English pass's before the RAW / non-English pass's (the picker's pass order), then by the
// picker's own comparator (identity, standing, size order, MKV, score), then v20's
// clearly-outranks rule (standing, trust, a clearly healthier counted swarm). Size only orders them. The result is
// `verified_delivery` with `continuationReason` the ending it replaced. An uncounted swarm is no proven release and still waits.
export const VERIFIED_SELECTION_VERSION = 'verified-selection-v21'
/**
 * The NZB fallback a walk that delivered nothing hands to (`screenNzbFallback`), as the strict benchmark records it: v1 is the
 * screen as of profile v17 (Anime Tosho's file list or the listing proves the episode, nyaa's deletion check of the listing the
 * NZB or its torrent names). Bump it with any change to what that screen delivers.
 */
export const NZB_FALLBACK_VERSION = 'nzb-fallback-v1'
/**
 * v2 (profile v30): the screen also asks Anime Tosho's exact-hash record of the dead torrents the pick or the walk refused that the
 * pool holds no NZB of (`deadHashNzbRows`): a nyaa-only row never brought Anime Tosho's NZB of the same files into the pool.
 */
export const NZB_FALLBACK_DEAD_HASH_VERSION = 'nzb-fallback-v2'
/**
 * v1 with the files screen (profile v36, branch-only; `usenetFileProof`): it reads each post's files as the walk reads a torrent's
 * (`nzbDeliveryInspection`), so an NZB downloads its selected files only, is sized by them, and one above the size preference is
 * ordered after every post that fits instead of being excluded.
 */
export const NZB_FALLBACK_FILES_VERSION = 'nzb-fallback-files-v1'
/** v2's dead-hash lookups with the files screen of `NZB_FALLBACK_FILES_VERSION` (the merged profile). */
export const NZB_FALLBACK_DEAD_HASH_FILES_VERSION = 'nzb-fallback-v2-files-v1'
/** That screen also after a verified delivery whose swarm nobody could count (`unknownSwarmUsenet`, owner rule I3; profile v65). */
export const NZB_FALLBACK_UNKNOWN_SWARM_VERSION = 'nzb-fallback-v2-files-unknown-swarm-v1'
/**
 * Dead torrents whose Anime Tosho record one fallback asks for. Measured on the 696 dead-swarm shows of integ-1b270bf1: the proven NZB
 * was the first uncovered dead hash for 5 of the 7 shows it reaches, the 2nd and 6th for the others.
 */
export const MAX_DEAD_HASH_NZB_LOOKUPS = 6
/** Inspected attempts (metadata fetched, files checked) one walk may spend. */
export const MAX_DELIVERY_ATTEMPTS = 15
/** Inspections the held parent-name phase gets of its own when the show's own rows spent the whole budget (p8-8-30-recover-three-lost). */
const PARENT_LEAD_ATTEMPTS = 4
/** Inspections the last-resort blind anthology fallback phase gets of its own, strictly after own-title and parent-name rows. */
const BLIND_ANTHOLOGY_ATTEMPTS = 25
/** Generic words ignored when extracting a target's distinguishing subtitle/format words beyond its parent's titles. */
const LEAD_GENERIC_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'anime', 'animation', 'series', 'season', 'part', 'cour', 'movie', 'film', 'episode', 'episodes', 'batch', 'complete', 'collection'])
const LEAD_EXTRA_MARKER_RE = /\b(?:mini(?:\s*anime)?|specials?|sp|ovas?|oads?|onas?|pilot|omake|extras?|bonus|picture\s*drama|shorts?|recap|digest|epilogue|prologue)\b/i
const LEAD_EXTRA_FORMATS = new Set(['OVA', 'ONA', 'SPECIAL'])

/**
 * Words in `target`'s own literal titles that do not appear in its parent's titles (or a stripped parent stem): e.g. `mini` for
 * `Ijiranaide, Nagatoro-san 2nd Attack Mini Anime`, `dawn` for `HELLSING: THE DAWN`, `pilot` for `TIGER & BUNNY Pilot`.
 */
function targetSpecificWords (target) {
  if (!target || typeof target !== 'object') return []
  const wordsOf = (text) => String(text || '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
  const parentTitles = (target.relatedTitles || [])
    .filter((relation) => relation?.relationType === 'PARENT')
    .flatMap((relation) => relation?.titles || [])
  if (!parentTitles.length) return []
  const parentWords = new Set(parentTitles.flatMap(wordsOf))
  const ownLiteral = [target.displayTitle, target.title, target.english, ...(target.rawSearchTitles || [])]
    .filter((t) => typeof t === 'string' && t.trim())
  const specific = new Set()
  for (const title of ownLiteral) {
    for (const word of wordsOf(title)) {
      if (word.length < 3 || /^\d+$/.test(word) || LEAD_GENERIC_WORDS.has(word)) continue
      if (!parentWords.has(word)) specific.add(word)
    }
  }
  return [...specific]
}

/**
 * How specifically a candidate's title matches `target` rather than its generic parent main series (used only in the held
 * parent-name fallback phase after the show's own rows failed):
 * - 2: title (minus leading `[Group]` tags) carries a distinguishing word from `target`'s own titles absent from its parent's
 *      (e.g. `Mini` in `[Anime-Releases] Ijiranaide, Nagatoro-san 2nd Attack - Mini Anime #01-12`, `Pilot` in `... + Pilot`);
 * - 1: `target` is an extra (OVA/ONA/SPECIAL) and the title carries an explicit extra/format marker (`Special`, `OVA`, `SP`,
 *      `Extras`, `Mini`, `Pilot`, ...) rather than being a plain main-series pack (`[Trix] ... S02`, `[BlackRabbit] ... S02`);
 * - 0: generic parent-series release.
 */
function leadSpecificity (item, target, specificWords) {
  const title = String(item?.title || '').replace(/^(?:\s*(?:\[[^\]]*\]|【[^】]*】))+/, ' ').trim()
  if (!title) return 0
  if (specificWords.length) {
    const tokens = new Set(title.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    if (specificWords.some((word) => tokens.has(word))) return 2
  }
  const fmt = String(target?.format || '').toUpperCase()
  if (LEAD_EXTRA_FORMATS.has(fmt) && LEAD_EXTRA_MARKER_RE.test(title)) return 1
  return 0
}
/**
 * Attempts whose file list was not to be had (`fetchReason: 'no_file_list'`: no .torrent and no stored list) one walk may make beside
 * its inspected ones (weekend item p8-8-23-no-try-without-list). Such an attempt read nothing, so it spends none of the
 * `MAX_DELIVERY_ATTEMPTS`: One Piece 1164-1180 ended "ran out of tries" with 12 to 15 of 15 tries on copies whose lists were never
 * read. The cap only bounds a pool of hundreds of unread copies; each copy is still tried once.
 */
export const MAX_UNLISTED_ATTEMPTS = 60
/**
 * Refusals made before any fetch (nyaa deleted the listing, untrusted listing) one walk may spend.
 * Each is one nyaa view request; the live arm's worst walks refused 4-6 deleted listings.
 */
export const MAX_PREFLIGHT_REFUSALS = 8
// `ledger.exactSinglesPastLimit` (the index; owner 2026-11-12, relayed, on Monogatari Series Second Season episode 6: "so why wouldnt
// you wodnload it": a download that delivers existed, `[HorribleSubs] Monogatari Series Second Season - 06 [720p].mkv`, and the walk
// stopped at 15 tries before reaching it). MUST: a walk never ends with nothing while an untried copy that names exactly this
// episode is left. Past the try limit the walk goes on over single-episode releases stating exactly the asked episode (no pack, no
// range), at most this many more; the file check still decides each one. Regression replay of that day: 33 of the 177 answers at the
// try limit still had such a row untried (a strict name filter; a floor).
export const EXACT_SINGLE_EXTRA_ATTEMPTS = 6

/**
 * In-band attempt outcomes that prove the release cannot work: a freshly measured dead
 * swarm, or a manifest that contradicts the target or fails torrent safety. Only these let
 * the picker's oversized tier stand in for the band. Every other outcome (metadata
 * unavailable or timed out, inspection threw, manifest unproven or ambiguous, availability
 * unmeasured or invalid) is not evidence the release is unusable, so the band still has a
 * survivor: re-picks keep the strict ceiling and end at over_size_band, which the poll
 * loop retries, instead of committing the episode to a far larger download. That was the
 * rule through verified-selection-v12; from v13 the hold expires after one such attempt
 * (`attemptHoldsSizeBand`), and this list is what older profiles replay.
 */
export const IN_BAND_UNUSABLE_REASONS = Object.freeze(['dead_swarm', 'contradicted_delivery', 'unsafe_torrent', NYAA_DELETED_REASON, 'private_tracker_only', 'over_size_band'])

/**
 * True when this attempt keeps the band alive, i.e. later re-picks must stay strict. A pick
 * from the pack tier (`pick.selectedFilesSize.pending`) never does: by its listing it was
 * above the ceiling, exactly like an oversized-fallback pick. Nor, from verified-selection-v12
 * (`unprovenUnusable`), does a release whose fetched files read ambiguous: the next poll reads
 * the same files.
 *
 * From verified-selection-v13 (`holdExpiresAfterOne`) no failed attempt does: the hold expires
 * once one in-band attempt has failed, whatever the kind (a metadata timeout, an inspection
 * that threw, invalid availability evidence), so the oversized tier may run on the next
 * re-pick. One outcome is not a failure and still holds: files verified with the swarm
 * unmeasured (`availability_unproven`). That release is the walk's delivery when nothing
 * better-evidenced is found in band (`verified_delivery_availability_unknown`), and an
 * oversized release must never displace it. The strict report replays older profiles with the
 * hold they were recorded under.
 */
export function attemptHoldsSizeBand (sizeFallback, reason, pendingPack = false, unprovenUnusable = true, holdExpiresAfterOne = true) {
  if (sizeFallback || pendingPack || IN_BAND_UNUSABLE_REASONS.includes(reason)) return false
  if (holdExpiresAfterOne) return reason === 'availability_unproven'
  return !(unprovenUnusable && reason === 'delivery_unproven')
}

/** Attempt outcomes the selected-files size refusal never overrides: each is already a stronger refusal. */
const SIZE_REFUSAL_PRECEDENCE = Object.freeze(['private_tracker_only', 'dead_swarm', 'unsafe_torrent', 'contradicted_delivery'])

/**
 * Bytes a streamed delivery downloads for the target's one episode, banded against the pick's
 * `selectedFilesSize` policy. The one definition the walk and the strict report's replay both
 * call.
 *
 * The selection is the inspection's (`deliverySelectedFileIndexes` over `manifest.files`),
 * and only a real subset counts: an empty, invalid or whole-pack-fallback selection, one
 * holding no video file (the torrent client then falls back to every video in the pack), or
 * a counted file without a byte length, is `unmeasured`.
 *
 * Counted are the selected files **and every non-video file in the torrent**: the client's
 * `selectWantedFiles` deselects only video files, so fonts, subtitles, external audio
 * (`.mka`), music (`.flac`), scans and archives always download with the episode. A BD box
 * whose episode file fits but whose commentary tracks and OST do not is not in band.
 *
 * Under `policy.ownFiles` (pick.js, `ledger.sizeByOwnFiles`; owner 2026-11-11: "by default you should only download the episode
 * and thats it") the download is the app's since 037ae4dd: the selected files and only the subtitle, font and audio files that
 * belong to the selected videos (episodeCompanions.js, the app's own rule). A pack's scans, music, archives and other episodes'
 * subtitles no longer count, because they no longer download.
 *
 * Everything counted is one episode's download. An AutoGrab target is one episode;
 * `wantedEpisodes` lists alternative numbers for it (seasonal, mapped, absolute, TV slot),
 * not several episodes, so dividing by them (or by the selected video files: a two-part
 * episode, a v1/v2 pair) would read the download smaller than it is.
 *
 * @param {any} policy `pick.selectedFilesSize`, or null when the pick carries none
 * @param {{ files?: any[], selectedFileIndexes?: any[], wholePackFallback?: boolean, wantedEpisodes?: any[] } | null | undefined} selection
 * @returns {null | { status: 'in_band' | 'over_band' | 'unmeasured', pending: boolean, bytes?: number, alwaysDownloadedBytes?: number, episodesDelivered?: number, bytesPerEpisode?: number, band?: string }}
 */
export function selectedFilesSizeVerdict (policy, selection) {
  if (!policy || typeof policy !== 'object') return null
  const pending = policy.pending === true
  const want = SIZE_BAND_NAMES.indexOf(policy.ceiling)
  const files = selection?.files
  const indexes = selection?.selectedFileIndexes
  if (want < 0 || !Array.isArray(files) || !Array.isArray(indexes) || !indexes.length || selection?.wholePackFallback === true ||
      new Set(indexes).size !== indexes.length ||
      !indexes.every(index => Number.isSafeInteger(index) && index >= 0 && index < files.length)) {
    return { status: 'unmeasured', pending }
  }
  const selected = new Set(indexes)
  // `ownFiles`: beside the selection only what belongs to its videos downloads; else every non-video file does.
  const companions = policy.ownFiles === true ? episodeCompanions(files, indexes) : null
  let bytes = 0
  let alwaysDownloadedBytes = 0
  let videos = 0
  for (let index = 0; index < files.length; index++) {
    const video = isVideoFilePath(String(files[index]?.path || files[index]?.name || ''))
    if (!selected.has(index) && (video || (companions && !companions.has(index)))) continue
    const length = Number(files[index]?.length)
    if (!Number.isSafeInteger(length) || length < 0) return { status: 'unmeasured', pending }
    bytes += length
    if (!selected.has(index)) alwaysDownloadedBytes += length
    if (selected.has(index) && video) videos++
  }
  if (bytes <= 0 || videos === 0) return { status: 'unmeasured', pending }
  const episodesDelivered = 1
  const bytesPerEpisode = bytes
  const band = sizeBand(bytesPerEpisode, policy.episodeMinutes, policy.units)
  const index = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (band))
  return { status: index >= 0 && index <= want ? 'in_band' : 'over_band', pending, bytes, alwaysDownloadedBytes, episodesDelivered, bytesPerEpisode, band }
}

/** The inspection fields `selectedFilesSizeVerdict` reads. */
export function inspectionFileSelection (inspection) {
  return {
    files: inspection?.manifest?.files,
    selectedFileIndexes: inspection?.deliverySelectedFileIndexes,
    wholePackFallback: inspection?.deliveryWholePackFallback,
    wantedEpisodes: inspection?.deliveryPlan?.wantedEpisodes
  }
}

/**
 * The reason of an attempt whose release passed every check and was set aside only for its size (benchmark profile v85,
 * `sizeSetAsideMark`): not delivered on this attempt, never refused. The walk re-picks it as the oversized tier, and a proven one
 * competes with every delivery (v16, v20).
 */
export const SIZE_SET_ASIDE_REASON = 'size_set_aside'

/**
 * The attempt outcome once the selected-files size verdict is applied: above the ceiling, or
 * a pack-tier pick nobody could measure, is refused `over_size_band` unless a stronger
 * refusal already stands. Shared by the walk and the strict report.
 *
 * `sizeRefused` is the set-aside mark the walk's `sizeRefused` set and the report's replay read. With `keepOwnReason` (profile v85,
 * `sizeSetAsideMark`, under `sizeOrdersOnly`; owner 2026-10-31: size is never a refusal) the attempt keeps its own decision and
 * reason (`delivery_unproven`, `availability_unproven`, `delivery_unavailable`), and a release that passed every check reads
 * `unproven` / `size_set_aside`: only the mark says it was set aside for size. Older profiles keep `over_size_band`, so their
 * recorded runs still replay.
 *
 * @param {string} decision
 * @param {string} reason
 * @param {ReturnType<typeof selectedFilesSizeVerdict>} verdict
 * @param {boolean} [unmeasuredRefuses] false from verified-selection-v17 (`sizeOrdersOnly`)
 * @param {boolean} [keepOwnReason] true under profile v85's `sizeSetAsideMark`
 * @returns {{ decision: string, reason: string, sizeRefused: boolean }}
 */
export function applySelectedFilesSize (decision, reason, verdict, unmeasuredRefuses = true, keepOwnReason = false) {
  // From v17 (`sizeOrdersOnly`) a selection nobody could measure is no size refusal: the attempt keeps its own outcome.
  const refuses = !!verdict && (verdict.status === 'over_band' || (unmeasuredRefuses && verdict.status === 'unmeasured' && verdict.pending))
  if (!refuses || SIZE_REFUSAL_PRECEDENCE.includes(reason)) return { decision, reason, sizeRefused: false }
  if (keepOwnReason) return decision === 'accepted' ? { decision: 'unproven', reason: SIZE_SET_ASIDE_REASON, sizeRefused: true } : { decision, reason, sizeRefused: true }
  return { decision: 'rejected', reason: 'over_size_band', sizeRefused: true }
}

/** An attempt outcome that settles nothing about the release: the next poll may read it (its metadata, its inspection). */
export const TRANSIENT_ATTEMPT_REASONS = Object.freeze(['delivery_unavailable'])
/** The walk's outcome for a release held back while a stronger one is unsettled (v17, `sizeOrdersOnly`). */
export const STRONGER_RELEASE_PENDING = 'stronger_release_pending'
/** Owner rule 44 (`preferSingle`): a verified joined multi-episode file waits for the walk's end, delivered only when no single-episode copy passes. */
export const JOINED_FILE_HELD = 'joined_file_held'
/**
 * Owner 2026-11-06 ("Seeded single episode", relayed by held-replay; `ledger.seededSingleOverBatch`): when both copies are trusted, a
 * verified single-episode copy (one video in its torrent) whose swarm is counted live beats a season batch (several videos) whose swarm
 * no listing counted (`item.seeders` null). The walk holds such a batch, once verified, while a trusted listing-seeded single-episode row
 * is still untried (`SEEDED_SINGLE_PENDING`), and delivers the batch unless such a single verifies; among held proven copies (v21) the
 * seeded single goes first. A wrong-season single (`Symphogear XV - 05` for G) is refused by its files and the batch still delivers.
 */
export const SEEDED_SINGLE_PENDING = 'seeded_single_pending'
/** The health floor (`ledger.healthFloor`): a verified copy with 1-2 counted seeders held while an untried acceptable copy with 10+ is left. */
export const HEALTHIER_COPY_PENDING = 'healthier_copy_pending'
/** A copy this weak is held (`HEALTH_FLOOR_WEAK` counted seeders or fewer) while one at least this healthy (`HEALTH_FLOOR_BETTER`) is untried. */
export const HEALTH_FLOOR_WEAK = 2
export const HEALTH_FLOOR_BETTER = 10
/** The walk's outcome for a verified release weaker than a stronger one whose swarm nobody could count (v18, `uncountedStands`). */
export const STRONGER_RELEASE_UNCOUNTED = 'stronger_release_uncounted'

/**
 * v18: whether a verified release whose swarm no tracker or peer counted stands against weaker releases: no tracker of its own
 * announce list measured it at zero (seederScrape.js `ownTrackerMeasuredZero`, over the inspection's receipt and the picker's).
 * The one definition the walk and the strict report's replay both call.
 * @param {any} item the pick's row
 * @param {any[]} receipts the attempt's tracker receipts
 * @param {Uint8Array | null} torrentPayload the inspected raw torrent
 */
export async function uncountedSwarmStands (item, receipts, torrentPayload) {
  return !await ownTrackerMeasuredZero(item, receipts, torrentPayload)
}

/**
 * The vertical resolution a release states: a tier the parse or the title names (detectResolution), else a frame size such as
 * `1920x1080`, else a tier glued to other words (`[BD_1080p]`, which `\b1080p\b` misses). 0 when it states none.
 * @param {any} row a standing row (`title`, `parsed`)
 */
function statedHeight (row) {
  const tier = detectResolution(row?.title, row?.parseObject || row?.parsed)
  if (tier) return Number(tier)
  const title = String(row?.title || '')
  const frame = title.match(/(?:^|[^0-9])\d{3,4}\s*[x×]\s*(\d{3,4})(?![0-9])/i)
  if (frame) return Number(frame[1])
  const glued = title.match(/(?:^|[^0-9a-z])(2160|1080|720|576|540|480)[pi](?![0-9a-z])/i)
  return glued ? Number(glued[1]) : 0
}

/**
 * v18: true when `row` (a release that verified with a counted swarm) is weaker than `uncounted` (the standing uncounted
 * fallback) on identity or standing (`standingBelowPending`), each row read with the resolution its name states. The
 * comparator's resolution term reads a tier word only (`1080p`), so a frame size (`1920x1080`) or a glued tier (`[BD_1080p]`)
 * read as no resolution and group standing decided alone: a named 720p MP4 held a no-name `(1920x1080 HEVC2 AAC) (Batch)`
 * (replay of cabe6132), and Soredemo's `[Hi10]_..._[BD_1080p]` lost to Anime-Koi's 720p. The stated resolution is handed to the
 * comparator as the row's parse, so the owner's order (resolution above group standing) holds with every other term as it
 * was. And it is held only when both names state a resolution and the counted one's is no better (by the preferred
 * resolution's ladder, else the higher): a name that states none may hide a better file (Naruto Shippuden Movie 2 `Bonds`
 * held a `(1920x1080)` file, Yu-Gi-Oh! SEVENS `1-92 All Episodes` a `[BD 1080p]` one), and a stated better resolution is not
 * traded for an uncounted lower one on a term above it (Kengan Ashura Part 2: the extras-entry term ranked an exact-title 720p
 * MP4 above VARYG's 1080p WEB-DL of the same episodes, recorded walks of full-d4dac591).
 * @param {any} uncounted standing row @param {any} row standing row @param {any} opts `standingOptions`
 */
export function belowUncounted (uncounted, row, opts) {
  const heightUncounted = statedHeight(uncounted)
  const heightRow = statedHeight(row)
  if (!heightUncounted || !heightRow) return false
  if (resolutionRank(heightRow, opts) < resolutionRank(heightUncounted, opts)) return false
  return standingBelowPending([withStatedResolution(uncounted)], withStatedResolution(row), opts)
}

/**
 * A stated height's place on the preferred resolution's ladder (lower is better; off the ladder after it), or, with no
 * preference, the higher the better.
 * @param {number} height @param {any} opts `standingOptions`
 */
function resolutionRank (height, opts) {
  const ladder = resolutionLadder(opts?.target?.resolution || opts?.settings?.resolution)
  return ladder.length ? (ladder.includes(String(height)) ? ladder.indexOf(String(height)) : ladder.length) : -height
}

/**
 * A standing row read with the resolution its name states (`statedHeight`) as its parse, so the comparator's resolution term reads
 * a frame size (`848x480`) or a glued tier (`[BD_1080p]`) too. A row stating none is unchanged.
 * @param {any} row
 */
function withStatedResolution (row) {
  const height = statedHeight(row)
  return height ? { ...row, parseObject: { ...(row?.parseObject || {}), video_resolution: `${height}p` } } : row
}

/**
 * The standing a delivery is compared on (v17): a pick result's row with its parse, as the comparator reads it, with the size
 * in bytes and the span the picker's size order reads (`toRankCandidate`), and the pool's line coverage the picker measured
 * (`lineRun`, `lineCoverage.js`).
 * @param {any} result a picker result (`item`, `parsed`)
 * @param {any} [target]
 */
export function standingRow (result, target = null) {
  const rank = toRankCandidate(result?.item, result?.parsed, { target })
  return { ...result?.item, parsed: result?.parsed, kind: result?.item?.kind === 'nzb' ? 'nzb' : 'torrent',
    size: rank.size, episodesCovered: rank.episodesCovered, ...(Number.isFinite(result?.lineRun) ? { lineRun: result.lineRun } : {}),
    ...(result?.legacyStanding === true ? { legacyStanding: true } : {}),
    ...(result?.withoutKnownEvidence === true ? { withoutKnownEvidence: true } : {}),
    ...(result?.spanBySize === true ? { spanBySize: true } : {}),
    ...(result?.withoutViewingFactors === true ? { withoutViewingFactors: true } : {}),
    ...(result?.nameWithoutStanding === true ? { nameWithoutStanding: true } : {}) }
}

/**
 * The options standing is compared under: the target, the settings and the mission's two group signals. A group store that
 * cannot be read is no group.
 * @param {any} target
 * @param {any} settings
 */
export function standingOptions (target, settings) {
  /** @type {{ lastPlayedGroup: string, preferredGroup: string, lastPlayedLine?: any }} */
  let groups = { lastPlayedGroup: '', preferredGroup: '' }
  try { if (target && settings) groups = groupPreferencesFor(target, settings) } catch {}
  // The size preference in the owner's megabytes, as the picker orders by it (`rankOptions`).
  return { target, settings, lastPlayedGroup: groups.lastPlayedGroup, lastPlayedLine: groups.lastPlayedLine || null, preferredGroup: groups.preferredGroup,
    preferredSizeBand: settings?.autoGrabSize || '', sizeBandUnits: 'megabytes' }
}

/**
 * True when some release whose attempt ended transiently (`pending`, standing rows) ranks strictly above `row` on identity or
 * the picker's standing order (`compareStandingOrder`: SeaDex, pinned group, line coverage, named, span fit, size order, known),
 * never on score: delivering `row` would take a weaker release while a stronger one is unsettled. The same order the picker
 * ranks by (night-run coordinator 2026-11-03), so no release is held behind one the picker ranks lower. The one definition the
 * walk and the strict report's replay both call.
 *
 * @param {any[]} pending
 * @param {any} row
 * @param {any} opts `standingOptions`
 */
export function standingBelowPending (pending, row, opts) {
  // A replay of a profile before v94 (`opts.legacyStanding`) holds by the standing it ran (`compareStanding`, known before size).
  const order = opts?.legacyStanding ? compareStanding : compareStandingOrder
  return pending.some(stronger => (compareIdentityPrelude(stronger, row, opts) || order(stronger, row, opts)) < 0)
}

/**
 * The row the picker's comparator reads (`toRankCandidate`) for a pick result, for the hold of v19.
 * @param {any} result a picker result (`item`, `parsed`)
 * @param {any} target
 */
export function rankRow (result, target) {
  const row = toRankCandidate(result?.item, result?.parsed, { target })
  // The line coverage the picker measured over the whole pool (`lineCoverage.js`): a rebuilt row cannot measure it again.
  if (Number.isFinite(result?.lineRun)) row.lineRun = result.lineRun
  // The size-order floor the picker set on an untrusted row under "Allowed" (pick.js `trustKeepsPlaceUnderAllowed`).
  if (Array.isArray(result?.sizeOrderFloor)) row.sizeOrderFloor = result.sizeOrderFloor
  // A pick of a pre-v94 replay (pick.js `legacyStanding`) is re-ranked by the rules it was picked under.
  if (result?.legacyStanding === true) row.legacyStanding = true
  if (result?.withoutKnownEvidence === true) row.withoutKnownEvidence = true
  if (result?.spanBySize === true) row.spanBySize = true
  if (result?.withoutViewingFactors === true) row.withoutViewingFactors = true
  if (result?.nameWithoutStanding === true) row.nameWithoutStanding = true
  return row
}

/**
 * The comparator options the v19 hold ranks under: the picker's own for an unattended pick (`standingOrder`, the size
 * preference in the owner's megabytes, the user's sort engine and trust order) plus the mission's group signals.
 * @param {any} target
 * @param {any} settings
 */
export function rankOptions (target, settings) {
  const standing = standingOptions(target, settings)
  return { ...standing, sortEngine: sortEngineFromSettings(settings), trustedFirst: settings?.trustedFirst !== false,
    preferredSizeBand: settings?.autoGrabSize || '', sizeBandUnits: 'megabytes', standingOrder: true }
}

/**
 * True when some release whose attempt ended transiently (`pending`, `rankRow`s) is ranked strictly above `row` by the
 * picker's comparator: `row` is weaker, and delivering it would take a weaker release while a stronger one is unsettled
 * (v19, `holdEveryWeaker`). A tie is no weaker. The one definition the walk and the strict report's replay both call.
 *
 * @param {any[]} pending
 * @param {any} row
 * @param {any} opts `rankOptions`
 */
export function rankedBelowPending (pending, row, opts) {
  return pending.some(stronger => compareReleaseCandidates(stronger, row, opts) < 0)
}

/**
 * The bytes a set-aside release downloads for the episode, by which the walk's proven-oversize return (v16) picks the smallest:
 * the selected files' measured bytes, else (a pack-tier pick whose selection could not be measured, so the whole torrent
 * downloads) the manifest's total, else Infinity. The one definition the walk and the strict report's replay both call.
 *
 * @param {ReturnType<typeof selectedFilesSizeVerdict>} verdict
 * @param {any[] | null | undefined} files the inspected manifest's files
 */
export function setAsideDownloadBytes (verdict, files) {
  if (verdict?.status === 'over_band' && Number.isFinite(verdict.bytesPerEpisode)) return verdict.bytesPerEpisode
  if (!Array.isArray(files) || !files.length) return Infinity
  let bytes = 0
  for (const file of files) {
    const length = Number(file?.length)
    if (!Number.isSafeInteger(length) || length < 0) return Infinity
    bytes += length
  }
  return bytes > 0 ? bytes : Infinity
}

/**
 * The set-aside release the proven-oversize return (v16) delivers, or null: among `proven` (attempt index and download bytes per
 * release, in attempt order), the smallest whose release no later attempt took up again (a later attempt of the same hash was
 * refused before or after its inspection, so its set-aside record no longer stands). Ties keep the earliest attempt.
 *
 * @param {Map<string, { index: number, bytes: number }>} proven
 * @param {string[]} attemptHashes the hash of every attempt, in order
 */
export function provenSetAsideAttempt (proven, attemptHashes) {
  let best = null
  for (const [hash, entry] of proven) {
    if (attemptHashes.slice(entry.index + 1).includes(hash)) continue
    if (!best || entry.bytes < best.bytes) best = entry
  }
  return best
}

/** The NZB screen's outcome for a post held because only its listing proved it (`ledger.nzbFileProvenFirst`). */
export const NZB_LISTING_ONLY_HELD = 'nzb_listing_only_held'

/** The file-proof and fetch endings a seeded copy can stop on, as `seededAttemptBlocker` reads them. */
const SEEDED_BLOCKERS = new Set(['delivery_unproven', 'contradicted_delivery', 'delivery_unavailable', 'unsafe_torrent'])

/**
 * The reason the last seeded copy the walk tried stopped on (its swarm counted live with a seeder, its files refused, unproven or not
 * fetched), or null when the walk tried none. Held-replay on build 275bddf2: 22,124 of 49,593 no_seeders answers had such an attempt.
 * @param {any[]} attempts the walk's attempts
 * @returns {string | null}
 */
export function seededAttemptBlocker (attempts) {
  for (let i = attempts.length - 1; i >= 0; i--) {
    const a = attempts[i]
    if (a?.availability?.status === 'measured_live' && Number(a.availability.seeders) > 0 && SEEDED_BLOCKERS.has(a.reason)) return a.reason
  }
  return null
}

/** The walk's outcome for a verified release a proven set-aside release outranks (v20, `healthOverSize`). */
export const STRONGER_SET_ASIDE = 'stronger_set_aside'
/**
 * v20: how much healthier a set-aside release's counted swarm must be to outrank another of equal standing: at least `ratio`
 * times its seeders (a zero counts as one) and at least `gap` more. Measured on the 10 walks of audit-1915c6e5-all that delivered
 * another release after a verified size set-aside: 2x/+3 takes 5 (5 vs 1, 102 vs 7, 27 vs 6, 17 vs 8, 14 vs 6), 3x takes 3, and
 * none of the 5 left (28 vs 9, 19 vs 13, 6 vs 7, 13 vs 7 trusted, 27 vs 27) is near the line.
 */
export const HEALTH_OVER_SIZE = Object.freeze({ ratio: 2, gap: 3 })

/**
 * The hashes some row of the pool lists as trusted. A torrent is the same bytes wherever it is listed, so nyaa's trusted listing
 * makes Anime Tosho's copy of it trusted too (Ooku: the walk took up the trusted Erai batch by its Anime Tosho row).
 * @param {any[]} items the discovery pool
 */
export function trustedHashes (items) {
  return new Set((Array.isArray(items) ? items : []).filter(item => item?.trusted === true && item?.kind !== 'nzb')
    .map(item => candidateHash(item)).filter(Boolean))
}

/**
 * What v20 compares a release on: its standing row, its counted seeders (null when not counted), and whether the tracker trusts
 * it (its own trusted flag, or a trusted row of the pool lists its hash). An Anime Tosho listing is no trust (owner 2026-11-03, one
 * trust rule: listedTrust.js): Ooku's EMBER batch was once admitted on one, against nyaa's trusted Erai batch.
 * @param {any} result a pick result
 * @param {any} availability the attempt's availability reading
 * @param {Set<string> | null} [trusted] `trustedHashes` of the pool
 */
export function healthView (result, availability, trusted = null) {
  const seeders = availability?.status === 'measured_live' && Number.isFinite(Number(availability?.seeders)) ? Number(availability.seeders) : null
  const hash = candidateHash(result?.item)
  return { standing: standingRow(result), seeders, trusted: result?.item?.trusted === true || (!!hash && !!trusted?.has(hash)) }
}

/**
 * v20: why the set-aside release `aside` clearly outranks `other` (both `healthView`s), or null. Identity and standing first
 * (`compareIdentityPrelude`, then the stated resolutions on the preferred one's ladder, then
 * `compareStanding` with `lineFit`: SeaDex, pinned group, line coverage, group standing); one ranked below never outranks. Then trust; then health (`HEALTH_OVER_SIZE`) over two counted swarms.
 * The one definition the walk and the strict report's replay both call.
 * @param {ReturnType<typeof healthView>} aside @param {ReturnType<typeof healthView>} other @param {any} opts `standingOptions`
 * @returns {'standing' | 'resolution' | 'trusted' | 'healthier' | null}
 */
export function setAsideOutranks (aside, other, opts) {
  if (aside?.standing?.fallbackLanguage === true && !other?.standing?.fallbackLanguage) return null
  // Each read with the resolution its name states: Valkyria Chronicles 3's `[Doki][848x480 h264 BD AAC]` read as no resolution, so
  // group standing alone ranked it over a proven 720p pack with 13 seeders against its 1 (pass-audit-1915c6e5 section 2).
  const a = withStatedResolution(aside.standing)
  const b = withStatedResolution(other.standing)
  const prelude = compareIdentityPrelude(a, b, opts)
  if (prelude > 0) return null
  if (prelude < 0) return 'standing'
  // Resolution gates standing (owner): two stated resolutions neither of which is the preferred one, by the preferred one's ladder.
  const heightA = statedHeight(a)
  const heightB = statedHeight(b)
  if (heightA && heightB && resolutionRank(heightA, opts) !== resolutionRank(heightB, opts)) {
    return resolutionRank(heightA, opts) < resolutionRank(heightB, opts) ? 'resolution' : null
  }
  // Continuity first (owner 2026-11-01), as the picker orders (`compareStandingOrder`): below SeaDex and the pin, a release that
  // carries the show's line outranks a lone one, and a lone one never outranks one that carries it, whatever their group standing.
  const order = compareStanding(a, b, opts?.legacyStanding ? opts : { ...opts, lineFit: true })
  if (order > 0) return null
  if (order < 0) return 'standing'
  if (aside.trusted !== other.trusted) return aside.trusted ? 'trusted' : null
  if (aside.seeders == null || other.seeders == null) return null
  return aside.seeders >= HEALTH_OVER_SIZE.ratio * Math.max(1, other.seeders) && aside.seeders - other.seeders >= HEALTH_OVER_SIZE.gap
    ? 'healthier' : null
}

/**
 * v20: of the set-aside candidates (`{ index, bytes, view }`), the one to deliver over `other`, or null when none outranks it. Among
 * several, the one that outranks the others on the same terms, then the most seeders, then the fewest bytes, then the earliest.
 * @param {Array<{ index: number, bytes: number, view: ReturnType<typeof healthView> }>} candidates
 * @param {ReturnType<typeof healthView>} other @param {any} opts
 */
export function outrankingSetAside (candidates, other, opts) {
  /** @type {any} */
  let best = null
  for (const candidate of candidates) {
    if (!setAsideOutranks(candidate.view, other, opts)) continue
    if (!best) { best = candidate; continue }
    const ahead = setAsideOutranks(candidate.view, best.view, opts)
    const behind = setAsideOutranks(best.view, candidate.view, opts)
    if (ahead && !behind) { best = candidate; continue }
    if (behind && !ahead) continue
    const seeders = (candidate.view.seeders ?? -1) - (best.view.seeders ?? -1)
    if (seeders > 0 || (seeders === 0 && (candidate.bytes < best.bytes || (candidate.bytes === best.bytes && candidate.index < best.index)))) best = candidate
  }
  return best
}

/**
 * v21 (`heldReturn`): of the proven releases a walk held back (`{ index, bytes, view, row }`, `row` the `rankRow` of its pick), the
 * one it delivers when it would otherwise end with nothing, or null. The picker's pass order comes first: a release of the RAW /
 * non-English pass (`fallbackLanguage`) only when the English pass held none, since the comparator does not read the pass. Within
 * the pass the picker's comparator orders them (a tie keeps the earliest attempt); one that clearly outranks that best on
 * standing, trust or health (`outrankingSetAside`) is delivered instead. The one definition the walk and the strict report's
 * replay both call.
 * @param {Array<{ index: number, bytes: number, view: ReturnType<typeof healthView>, row: any }>} candidates
 * @param {any} rankOpts `rankOptions` @param {any} standingOpts `standingOptions`
 */
export function bestHeldRelease (candidates, rankOpts, standingOpts) {
  const english = candidates.filter(candidate => !candidate.row?.item?.fallbackLanguage)
  const pass = english.length ? english : candidates
  /** @type {any} */
  let best = null
  for (const candidate of pass) {
    const order = best ? compareReleaseCandidates(candidate.row, best.row, rankOpts) : -1
    if (order < 0 || (order === 0 && candidate.index < best.index)) best = candidate
  }
  if (!best) return null
  return outrankingSetAside(pass, best.view, standingOpts) || best
}

const candidateHash = item => {
  const hash = String(item?.infoHash || '').trim().toLowerCase()
  return /^[a-f0-9]{40}$/.test(hash) ? hash : null
}

/** The hash this walk can deliver by, or null: NZBs and hashless torrents are never attempted. */
export const deliverableHash = item => item?.kind === 'nzb' ? null : candidateHash(item)

/**
 * True when the strict picker accepts an in-band release among the pool rows this walk can
 * never attempt. The picker's oversized tier runs only when the in-band tier yields nothing
 * alive, but every re-pick here is drawn from deliverable rows alone. Without this check a
 * dead in-band torrent would leave an in-band NZB (or hashless torrent) out of the re-pick
 * and the narrowed pool would open the oversized tier although the band still has a
 * survivor. Those rows carry no v1 hash, so the probe never scrapes a tracker.
 */
export async function bandSurvivesOutsideWalk (undeliverable, target, settings, pickLedger, picker = pickAcceptableRelease) {
  if (!undeliverable.length) return false
  // The band's own question: the pack tier is above the ceiling by its listing, so it is no survivor.
  // An NZB counts once proven (its listing or the file list it carries), never pending the screen's file list.
  const probe = await picker(undeliverable, target, settings, { ...pickLedger, oversizeFallback: false, packSizeBySelectedFiles: false, nzbFilesPending: false })
  return !!(probe?.ok && probe.item)
}

/**
 * The ledger a re-pick of the walk runs with: the caller's `ledger` plus what the walk has
 * learnt (the families of releases whose manifests were refused, the releases measured above
 * the ceiling by their selected files) and the two size-tier rules: a held band shuts the
 * oversized tier, and a narrowed re-pick (`narrowed`) whose full-pool pick did not come from
 * the RAW / non-English pass shuts that pass's oversized and pack tiers, unless the band is
 * held. The one definition the walk and the strict report's replay of it both call; the
 * undeliverable-row probe uses it with `holdSizeBand` and `narrowed` false.
 *
 * @param {any} ledger
 * @param {{ attemptedFamilies?: Record<string, number> | null, overBand?: Iterable<string>, overBandVerified?: Iterable<string>,
 *   overBandBytes?: Map<string, number>, holdSizeBand?: boolean, narrowed?: boolean, fullPoolFallbackLanguage?: boolean | null,
 *   autoGrabSize?: any }} state
 */
export function repickLedger (ledger, { attemptedFamilies = null, overBand = [], overBandVerified = [], overBandBytes = new Map(),
  holdSizeBand = false, narrowed = false, fullPoolFallbackLanguage = null, autoGrabSize = null } = {}) {
  let pickLedger = ledger
  if (attemptedFamilies && Object.keys(attemptedFamilies).length) {
    pickLedger = { ...ledger, deliveryAttemptedFamilies: { ...attemptedFamilies } }
  }
  const over = [...overBand]
  if (over.length) {
    const verified = [...overBandVerified]
    pickLedger = { ...pickLedger, selectedFilesOverBand: over,
      ...(verified.length ? { selectedFilesVerified: verified } : {}),
      ...(overBandBytes.size ? { selectedFilesBytesPerEpisode: Object.fromEntries(overBandBytes) } : {}) }
  }
  if (holdSizeBand) pickLedger = { ...pickLedger, oversizeFallback: false }
  if (narrowed && fullPoolFallbackLanguage !== true && !holdSizeBand && autoGrabSize && ledger?.oversizeFallback !== false) {
    pickLedger = { ...pickLedger, fallbackLanguageOversize: false }
  }
  return pickLedger
}

/**
 * A copy whose only doubt is a selected video proven by the show's native title and the asked number (benchmarkVerifier.js `nativeNumberedFileProof`, which marks
 * the file and leaves its verdict): no conflict, no other doubt than the file's own and a catalog record no one could read or that names no work, a safe file list,
 * the selected files known. Returns the inspection as it delivers (`verified`), or null. The walk takes such a copy only when nothing else passes.
 * @param {any} inspection
 */
export function nativeProvenInspection (inspection) {
  const proof = inspection?.verification
  if (proof?.verdict !== 'ambiguous' || (proof.conflicts || []).length) return null
  if (!(proof.uncertainties || []).every((/** @type {string} */ doubt) => NATIVE_SETTLED.has(doubt))) return null
  const videos = (proof.selectedFiles || []).filter((/** @type {any} */ file) => file?.video !== false)
  if (!videos.length || !videos.every((/** @type {any} */ file) => file?.verification?.nativeNumbered && !(file.verification.conflicts || []).length)) return null
  const safety = proof.torrentSafety?.verdict
  if (safety != null && !['accepted', 'deselected'].includes(safety)) return null
  if (safety == null && findDangerousTorrentFiles((inspection?.manifest?.files || []).map((/** @type {any} */ file) => file?.path || file?.name || '')).length) return null
  const proven = { ...inspection, verification: { ...proof, verdict: 'verified', uncertainties: [], nativeProven: true } }
  return classifyDeliveryInspection(proven) === 'accepted' ? proven : null
}
const NATIVE_SETTLED = new Set(['selected_file_identity_or_episode_unproven', 'catalog_reference_invalid', 'catalog_reference_unavailable', 'catalog_reference_ambiguous'])

/**
 * Fallback verification for a release that cannot play in Shiru's built-in player
 * (`raw_disc` BDMV/DVD-ISO/VIDEO_TS, `archive` `.rar`/`.7z`/`.zip`, or `legacy_container`
 * `.rmvb`/`.rm`/`.divx`/`.m2v`/`.dat`), but IS downloadable and playable in an external player
 * (MPV/VLC). Strictly R214-verified with zero dangerous files; only taken as a last resort
 * when no playable encode (torrent or Usenet) exists.
 * @param {any} item
 * @param {any} target
 * @param {any} inspection
 */
export function externalPlayerInspection (item, target, inspection) {
  if (!inspection?.manifest || !item || !target) return null
  const extProof = verifyExternalPlayerManifest(item, target, inspection.manifest)
  if (!extProof || extProof.verdict !== 'verified' || !extProof.selectedFileIndexes?.length) return null
  return {
    ...inspection,
    verification: extProof,
    deliverySelectedFileIndexes: extProof.selectedFileIndexes,
    deliveryWholePackFallback: false,
    externalPlayerOnly: true,
    externalPlayerReason: extProof.externalPlayerReason
  }
}
const MAX_EXTERNAL_PLAYER_ATTEMPTS = 3
const EXTERNAL_REASON_PRIORITY = { legacy_container: 0, archive: 1, raw_disc: 2 }

/**
 * A Usenet post's file check (`nzbDeliveryInspection`) proven by the torrent walk's last resort (`nativeProvenInspection`): the post's
 * files, or Anime Tosho's list of the torrent it posts, are named by the show's native title and a marked number and nothing else
 * doubts them. The same check as for a torrent, now also for posts (held-replay's 42 dead torrents with a post, 11 Nov: 16 posts read
 * and left unproven, the last resort never called for posts). Returns the file check as accepted, marked `nativeProven`, or null.
 * @param {any} files
 */
export function nzbNativeProvenFiles (files) {
  if (!files || files.verdict !== 'unproven' || files.source === 'archive' || !files.inspection) return null
  const proven = nativeProvenInspection(files.inspection)
  return proven ? { ...files, verdict: 'accepted', inspection: proven, nativeProven: true } : null
}
/** The screen's reason for a post held as proven by the native last resort until no other post delivers. */
export const NZB_NATIVE_HELD = 'nzb_native_proven_held'

export { classifyDeliveryInspection }

/**
 * What the app keeps about a release refused as `private_tracker_only`, or null when the
 * inspected raw torrent is not private-tracker-only. The one definition the walk and the
 * strict report's replay both call.
 *
 * Episodes come from the verified file selection when the manifest proved this target's
 * episode (`episodeEvidence: 'verified_files'`, with the selected file paths), else from the
 * listing's matched episode (`'listing'`). The size is the torrent's total, from its manifest
 * (or its raw info dictionary). The trackers are HOSTS only (`privateTrackerHosts`): the
 * announce URL carries the uploader's passkey and is never read into the record. The record
 * goes through `sanitizePrivatelyAvailable`, so nothing outside its fixed fields survives.
 *
 * @param {{ item: any, pick?: any, inspection: any, target?: any, seenAt?: string }} input
 */
export function privatelyAvailableRecord ({ item, pick = null, inspection, target = null, seenAt = new Date().toISOString() }) {
  const payload = inspection?.preparedPayload
  if (!(payload instanceof Uint8Array) || !privateTrackerOnly(payload)) return null
  const files = Array.isArray(inspection?.manifest?.files) ? inspection.manifest.files : null
  const manifestBytes = files?.length && files.every((/** @type {any} */ file) => Number.isSafeInteger(Number(file?.length)) && Number(file.length) >= 0)
    ? files.reduce((/** @type {number} */ sum, /** @type {any} */ file) => sum + Number(file.length), 0) : null
  // Number(null) is 0: a missing episode must stay missing, never read as episode 0.
  const episodeOf = (/** @type {unknown} */ value) => value == null || value === '' ? NaN : Number(value)
  const verified = classifyDeliveryInspection(inspection) === 'accepted' && Number.isFinite(episodeOf(target?.nextEpisode))
  const matched = episodeOf(pick?.winner?.matchedEpisode)
  const record = {
    name: item?.title || inspection?.manifest?.name || null,
    infoHash: candidateHash(item) || inspection?.manifest?.infoHash,
    totalBytes: manifestBytes ?? torrentAnnounceFacts(payload)?.totalBytes ?? null,
    episodes: verified ? [Number(target.nextEpisode)] : Number.isFinite(matched) ? [matched] : [],
    episodeEvidence: verified ? 'verified_files' : Number.isFinite(matched) ? 'listing' : 'unknown',
    selectedFiles: verified ? inspection.deliverySelectedFileIndexes.map((/** @type {number} */ index) => files?.[index]?.path || files?.[index]?.name) : [],
    trackerHosts: privateTrackerHosts(payload),
    source: item?.host || item?.source || null,
    seenAt
  }
  // The listing page: an Anime Tosho row's guid is its numeric id and its link a magnet or a
  // .torrent, so its page is `toshoUrl`. The first candidate the sanitizer accepts is kept.
  for (const listing of [item?.guid, item?.toshoUrl, item?.nyaaUrl, item?.link]) {
    const clean = sanitizePrivatelyAvailable({ ...record, listing })
    if (!clean || clean.listing) return clean
  }
  return sanitizePrivatelyAvailable({ ...record, listing: null })
}

/** Attempt outcomes that leave no acceptable public release behind them (see privateTrackerOnlyOutcome). */
const PRIVATE_ONLY_COMPANION_REASONS = Object.freeze(['private_tracker_only', 'dead_swarm', 'contradicted_delivery', 'unsafe_torrent', NYAA_DELETED_REASON, 'not_trusted'])
/** A failed walk whose found downloads' files were never read (`filesUnread` in selectVerifiedRelease); reasons.js `files_not_read`. */
export const FILES_NOT_READ_REASON = 'files_not_read'
/** Walk endings that do not show the pool was used up: a retry, a budget or a size stop may still find a public release. */
const PRIVATE_ONLY_OPEN_ENDINGS = Object.freeze([NYAA_EXISTENCE_UNCONFIRMED_REASON, 'delivery_attempt_limit', 'picker_unavailable',
  'invalid_candidate_hash', 'repeated_candidate_hash', 'over_size_band'])

/**
 * True when a failed walk's only acceptable releases are private-tracker-only: at least one
 * release was refused `private_tracker_only` (and recorded in `privatelyAvailable`), every
 * other attempt was proven unusable or wrong (dead swarm, contradicted or unsafe files,
 * deleted on nyaa, untrusted), the size band is not held, and the walk ran out of
 * candidates rather than stopping on a retry, a budget or the size ceiling. The app's
 * failure reason and the strict report's verdict category both come from this.
 *
 * @param {{ ok?: boolean, reason?: string | null, attempts?: Array<{ reason?: string }>, privatelyAvailable?: any[], sizeBandHold?: string | null } | null | undefined} walk
 */
export function privateTrackerOnlyOutcome (walk) {
  if (!walk || walk.ok !== false) return false
  if (!Array.isArray(walk.privatelyAvailable) || !walk.privatelyAvailable.length) return false
  if (walk.sizeBandHold || PRIVATE_ONLY_OPEN_ENDINGS.includes(String(walk.reason))) return false
  const attempts = Array.isArray(walk.attempts) ? walk.attempts : []
  return attempts.some(attempt => attempt?.reason === 'private_tracker_only') &&
    attempts.every(attempt => PRIVATE_ONLY_COMPANION_REASONS.includes(String(attempt?.reason)))
}

/** How recent the release index's own nyaa check must be to stand in for one nyaa cannot answer now (its daily deletion checks). */
export const RELEASE_INDEX_EXISTENCE_FRESH_MS = 24 * 3600 * 1000

/**
 * nyaa's answer on a candidate (`confirmExists`); a check that fails answers unknown. When nyaa cannot answer (down or slow), the
 * release index's own check of the release stands in if it found it present within RELEASE_INDEX_EXISTENCE_FRESH_MS (owner
 * 2026-11-01: the index's stored rows answer while nyaa is down; a release found deleted still fails closed, and the index never
 * lists one). Its receipt says so (`vouchedBy`), and keeps nyaa's own failed answer.
 */
async function existenceOf (confirmExists, item, target = null) {
  let receipt
  try { receipt = await confirmExists(item) } catch (error) { receipt = { verdict: 'unknown', error: String(error?.message || error) } }
  return target ? indexExistenceStandIn(receipt, releaseIndexFacts(target, candidateHash(item))?.existence) : receipt
}

/**
 * The receipt the walk acts on: nyaa's own, unless nyaa could not answer (`unknown`) and the index's check (`{ status, checkedAt }`)
 * found the release present within RELEASE_INDEX_EXISTENCE_FRESH_MS. Never turns a deleted or confirmed answer into anything else.
 * @param {any} receipt @param {{ status?: string, checkedAt?: string } | null | undefined} indexCheck @param {number} [now]
 */
export function indexExistenceStandIn (receipt, indexCheck, now = Date.now()) {
  if (receipt?.verdict !== 'unknown') return receipt
  const at = Date.parse(indexCheck?.checkedAt || '')
  if (indexCheck?.status !== 'present' || !Number.isFinite(at) || now - at > RELEASE_INDEX_EXISTENCE_FRESH_MS || at > now + 300000) return receipt
  return { verdict: 'exists', vouchedBy: 'release-index', checkedAt: indexCheck.checkedAt, nyaa: receipt }
}

/**
 * Rank the original discovery pool again after a bounded delivery-proof failure.
 * Exclusions live only in this invocation: a source outage never marks a swarm seen.
 * The inspector owns metadata retrieval and full manifest verification; every result
 * is retained so callers can independently replay the decision, including failures.
 */
export async function selectVerifiedRelease ({ items, target, settings, initialResult, fullPoolResult, ledger = {}, inspectCandidate, confirmExists = null, picker = pickAcceptableRelease, availabilityAsOf = null }) {
  if (typeof inspectCandidate !== 'function') throw new TypeError('inspectCandidate is required')
  if (availabilityAsOf != null && typeof availabilityAsOf !== 'function') throw new TypeError('availabilityAsOf must be a function')
  if (confirmExists != null && typeof confirmExists !== 'function') throw new TypeError('confirmExists must be a function')
  // Deep-page rows (`deepPage: true`, cascadeSearch.js `deepenSaturated`) are held behind the page-1 walk so they never
  // burn attempts or displace a working page-1 delivery; they open with a fresh attempt budget only when page-1 fails to
  // deliver a counted `verified_delivery`.
  const allItems = Array.isArray(items) ? items : []
  const deepItems = allItems.filter(item => item?.deepPage === true)
  if (deepItems.length && deepItems.length < allItems.length) {
    const primaryItems = allItems.filter(item => item?.deepPage !== true)
    if (initialResult?.ok && initialResult.item?.deepPage === true) {
      return selectVerifiedRelease({ items: deepItems, target, settings, initialResult, fullPoolResult, ledger, inspectCandidate, confirmExists, picker, availabilityAsOf })
    }
    const primary = await selectVerifiedRelease({ items: primaryItems, target, settings, initialResult, fullPoolResult, ledger, inspectCandidate, confirmExists, picker, availabilityAsOf })
    if (primary.ok && primary.reason === 'verified_delivery') return primary
    if (!primary.ok && primary.reason === NYAA_EXISTENCE_UNCONFIRMED_REASON && ledger?.existenceOutageGoesOn !== true) return primary
    const deep = await selectVerifiedRelease({ items: deepItems, target, settings, initialResult: null, ledger, inspectCandidate, confirmExists, picker, availabilityAsOf })
    if (deep.ok && (deep.reason === 'verified_delivery' || !primary.ok)) {
      const offset = primary.attempts?.length || 0
      const privatelyAvailable = [...(primary.privatelyAvailable || [])]
      for (const record of deep.privatelyAvailable || []) {
        if (!privatelyAvailable.some(prior => prior.infoHash === record.infoHash)) privatelyAvailable.push(record)
      }
      return {
        ...deep,
        attempts: [...(primary.attempts || []), ...(deep.attempts || [])],
        finalAttemptIndex: deep.finalAttemptIndex != null ? offset + deep.finalAttemptIndex : null,
        initialResult: primary.initialResult ?? deep.initialResult ?? null,
        privatelyAvailable
      }
    }
    if (!primary.ok && !primary.nativeFallback && deep.nativeFallback) {
      const offset = primary.attempts?.length || 0
      return {
        ...primary,
        nativeFallback: {
          ...deep.nativeFallback,
          attempts: [...(primary.attempts || []), ...(deep.nativeFallback.attempts || [])],
          finalAttemptIndex: deep.nativeFallback.finalAttemptIndex != null ? offset + deep.nativeFallback.finalAttemptIndex : null,
          initialResult: primary.initialResult ?? deep.nativeFallback.initialResult ?? null
        }
      }
    }
    if (!primary.ok && !primary.nativeFallback && !primary.externalPlayerFallback && deep.externalPlayerFallback) {
      const offset = primary.attempts?.length || 0
      return {
        ...primary,
        externalPlayerFallback: {
          ...deep.externalPlayerFallback,
          attempts: [...(primary.attempts || []), ...(deep.externalPlayerFallback.attempts || [])],
          finalAttemptIndex: deep.externalPlayerFallback.finalAttemptIndex != null ? offset + deep.externalPlayerFallback.finalAttemptIndex : null,
          initialResult: primary.initialResult ?? deep.externalPlayerFallback.initialResult ?? null
        }
      }
    }
    return primary
  }
  // N3 (owner 2026-11-05, "Yes, download anyway" / "Yes, server too"; `ledger.existenceFailOpen`): an existence Nyaa could not confirm is taken
  // like a confirmed one; only a confirmed deletion refuses (existenceFailOpen.js).
  if (ledger?.existenceFailOpen === true && typeof confirmExists === 'function') confirmExists = existenceFailOpen(confirmExists)
  // `items` is the whole discovery pool the initial pick ranked, NZB rows included: rows the walk cannot deliver still decide whether
  // the size band has a survivor. A release nyaa deleted leaves the pool whole (see the deleted branch below), so both are recomputed
  // there.
  let pool = Array.isArray(items) ? items : []
  let initialPool = pool
  // p8-8-30-recover-three-lost (the owner, 21 Nov 19:42: "land it but also try to recover the missing ones"; 22 Nov: "best of
  // both worlds"): the rows only the show's parent name found (`parentNameLead`, cascadeSearch) are held out of the walk's pool
  // until the show's own rows end it with no delivery: in the pool they changed how the own rows ranked (HELLSING OVA walked
  // Samir755, naiyas and DeadFish first, where it had walked [CBM] first) and their packs used the attempts before [AI-Raws] THE
  // DAWN #1. When they join after own rows fail, rows matching the target's distinguishing subtitle/format keywords are tried
  // before generic main-series packs so the held phase's budget reaches them (Nagatoro 2nd Attack Mini Anime).
  // Blind title-less anthology fallback rows (`blindAnthologyLead`, cascadeSearch R651/R669/R672) are held strictly behind BOTH
  // own-title rows and real parent-name leads so unrelated creator anthology packs never steal delivery attempt slots from real
  // candidates or mask a real `files_not_read` / `no_acceptable_release` ending with `delivery_attempt_limit`.
  let heldBlindAnthologies = pool.filter((item) => item?.blindAnthologyLead === true)
  if (heldBlindAnthologies.length) pool = pool.filter((item) => item?.blindAnthologyLead !== true)
  let inBlindAnthologyPhase = false
  let preBlindAnthologyReason = null
  let preBlindAnthologyBudgetHit = false
  let heldLeads = pool.filter((item) => item?.parentNameLead === true)
  if (heldLeads.length && heldLeads.length < pool.length) pool = pool.filter((item) => item?.parentNameLead !== true)
  else heldLeads = []
  let inLeadsPhase = false
  const specificWords = (heldLeads.length || ledger.walkParentNamesLoose === true) ? targetSpecificWords(target) : []
  const releaseLeads = () => {
    if (!heldLeads.length) return false
    pool = [...pool, ...heldLeads]
    heldLeads = []
    inLeadsPhase = true
    undeliverable = pool.filter(item => !deliverableHash(item))
    return true
  }
  const releaseBlindAnthologies = (priorReason = null, budgetHit = false) => {
    if (!heldBlindAnthologies.length || englishLeadsOnly || hasHeldDelivery()) return false
    preBlindAnthologyReason = priorReason
    preBlindAnthologyBudgetHit = budgetHit
    pool = [...heldBlindAnthologies]
    heldBlindAnthologies = []
    inLeadsPhase = false
    inBlindAnthologyPhase = true
    undeliverable = []
    budgetMax = inspected + BLIND_ANTHOLOGY_ATTEMPTS
    return true
  }
  let undeliverable = pool.filter(item => !deliverableHash(item))
  let undeliverableProbed = false
  const attempted = new Set()
  const attempts = []
  const attemptedFamilies = Object.create(null)
  let firstResult = initialResult
  // The discovery's own pick was made over the pool with the parent name's / blind anthology rows in it: with them held out, the walk picks again.
  let result = (heldLeads.length || heldBlindAnthologies.length) ? null : initialResult
  let inspection = null
  let reason = 'no_verified_release'
  /** @type {string | null} the reason shown for an ending whose `reason` is the re-pick's no_seeders (`seededAttemptBlocker`) */
  let shownReason = null
  let terminalResult = null
  let unknownFallback = null
  // The first verified copy nobody could count that was held back for a stronger unsettled one (`ledger.pendingNeverEmpty`, the walk's end).
  /** @type {any} */
  let heldUnknown = null
  // Owner rule 44: the first verified joined file (`... 031-060.mkv`), held for any single-episode copy (`JOINED_FILE_HELD`).
  let joinedFallback = null
  /** @type {Array<{ result: any, inspection: any, finalAttemptIndex: number, availability: any }>} copies proven only by a native-named file, in walk order */
  const nativeHeld = []
  /** @type {Array<{ result: any, inspection: any, finalAttemptIndex: number, availability: any, reason: string }>} verified external-player-only fallbacks (raw_disc / archive / legacy_container) */
  const externalPlayerHeld = []
  // Owner "Seeded single episode" (`ledger.seededSingleOverBatch`): the verified trusted unknown-swarm batch held for a seeded single.
  const seededSingleOverBatch = ledger.seededSingleOverBatch === true
  /** @type {{ result: any, inspection: any, finalAttemptIndex: number } | null} */
  let batchHeld = null
  // The health floor (coordinator #132 on the owner's "health beats size"; coverage of the 275bddf2 build: 4,607 delivered copies with 1-2 counted
  // seeders beside a copy of the show with 10+, e.g. Nodame Cantabile 7 [CBM] DVD 1 seeder over a BD 1080p with 37, Akira [Afro] 2 over [hydes] 104):
  // the first verified live copy is held when it is that weak and an untried copy the picker accepts has 10+ counted seeders. The walk goes on; a
  // healthier verified copy is delivered, else the held one. Never for the viewer's own line (`lastPlayedGroup`: continuity wins), never on a made-up
  // count (only counted rows take part), and nothing is refused for its size.
  const healthFloor = ledger.healthFloor === true
  /** @type {{ result: any, inspection: any, finalAttemptIndex: number, seeders: number } | null} */
  let weakHeld = null
  // p8-8-30-recover-three-lost: a verified fallback-language own copy waits while held parent-name leads are checked for an English release.
  /** @type {{ result: any, inspection: any, finalAttemptIndex: number } | null} */
  let fallbackHeld = null
  // English-only gate for the released `heldLeads` phase (from `fallbackHeld` or `holdForUncounted` on a `fallbackLanguage: true` own row),
  // plus the preserved `unknownFallback` when `holdForUncounted` opened the leads phase so a transient English lead cannot wipe it to `ok: false`.
  let englishLeadsOnly = false
  /** @type {{ result: any, inspection: any, finalAttemptIndex: number } | null} */
  let uncountedFallbackHeld = null
  const isEnglishResult = (/** @type {any} */ res) => !!res?.item && !res.item.fallbackLanguage
  let holdSizeBand = false
  // Why the band is held, for the failure copy: 'attempt' when an in-band release was tried and not proven unusable, 'undeliverable'
  // when only an in-band row this walk can never attempt (an NZB, or a hashless torrent) keeps it alive. A walk that ends at
  // over_size_band with this still null was not held: its in-band releases were proven unusable (or it never had one) and the picker
  // refused the larger rows on its own terms.
  /** @type {'attempt' | 'undeliverable' | null} */
  let sizeBandHold = null
  // Which language pass the full pool's pick came from. Every re-pick here is drawn from a narrower pool (deliverable rows minus
  // attempted hashes), so once the English rows are gone it falls through to the RAW / non-English pass, which the full pool never
  // reaches while it holds an accepted English row. Opening the oversized tier there would download a release the full-pool picker
  // refuses outright (it reports no_seeders). Only when the full-pool pick itself came from that pass may a narrowed re-pick open it
  // there. The caller's initialResult is the full-pool pick, unless the caller says otherwise with `fullPoolResult` (the NZB screen
  // hands over a re-pick from an already narrowed pool); without either, the walk's own first pick is the reference only when it saw
  // the whole pool (no undeliverable rows), else it holds.
  const reference = fullPoolResult !== undefined ? fullPoolResult : initialResult
  let fullPoolFallbackLanguage = reference ? !!(reference.ok && reference.item?.fallbackLanguage) : null
  let inspected = 0
  let unlisted = 0
  let refusedBeforeFetch = 0
  // E3 (`ledger.existenceOutageGoesOn`): a candidate nyaa could not vouch for was refused for this poll and the walk went on.
  let existenceOutage = false
  // v11: releases refused for their selected files' size, with the inspection that measured
  // them. They stay in the pool for the oversized fallback (see VERIFIED_SELECTION_VERSION).
  /** @type {Map<string, any>} */
  const sizeRefused = new Map()
  /** @type {Set<string>} the size-refused releases whose manifest verified */
  const sizeRefusedVerified = new Set()
  /** @type {Map<string, number>} the measured bytes per episode of a size-refused release */
  const sizeRefusedBytes = new Map()
  // v16: the size-refused releases that passed every other check (files verified, swarm measured live), by hash: the walk's
  // delivery when it would otherwise end without one. Never when the caller shut the oversized tier.
  // v17: size orders the walk and never ends it (see VERIFIED_SELECTION_VERSION).
  const sizeOrdersOnly = ledger.sizeOrdersOnly === true
  // v85: a release set aside for its size keeps its own outcome and carries the mark (`applySelectedFilesSize`).
  const sizeSetAsideMark = sizeOrdersOnly && ledger.sizeSetAsideMark === true
  const provenReturn = (ledger.oversizeProvenReturn === true || sizeOrdersOnly) && ledger.oversizeFallback !== false
  /** @type {Map<string, { index: number, bytes: number }>} */
  const sizeRefusedProven = new Map()
  // v17: the releases whose attempt ended transiently (standing rows), and whether a weaker delivery was held back for them.
  /** @type {any[]} */
  const pendingStronger = []
  let heldBack = false
  // `uncountedHoldsNoUsenet` (held-replay #164, 2026-11-10): whether a COUNTED copy (verified, its swarm measured live, or a proven set-aside
  // one) was held back for a stronger release still unsettled. A walk whose only holds were copies nobody could count ends
  // `stronger_release_pending` marked `heldUncountedOnly`, and the Usenet fallback runs as after a walk that ran out (nzbFallbackApplies):
  // a copy no tracker can count is no pass, so it must not keep a post its own files prove from being delivered (rec-replay run-e 8536/1-12
  // Fortune Arterial: [Chihiro] v2 verified, uncountable, held for [VCB-Studio] whose file list was missing, and the [project-gxs] post the
  // same walk delivers without that copy never ran).
  let heldCounted = false
  // v18: a verified release nobody could count stands against weaker ones (see VERIFIED_SELECTION_VERSION).
  const uncountedStands = ledger.uncountedStands === true
  // `ledger.countedBeforeUncounted` (the index; coordinator decision #167 on the owner's behalf, 2026-11-10, not his words): a copy
  // with a counted live swarm is never held behind one no tracker could count; the uncounted copy is the fallback only when no counted
  // copy verifies. The list keeps its order (the "Seeders unknown" badge, owner 2026-11-05).
  const countedFirst = ledger.countedBeforeUncounted === true
  // A replay of a profile before v94 (`ledger.legacyStanding`, the strict report): the hold and set-aside rules it ran.
  const legacyStanding = { ...(ledger.legacyStanding === true ? { legacyStanding: true } : {}),
    // A replay of v94 or v96 (`ledger.spanBySize`): a pack's span and whole size as they held by it.
    ...(ledger.spanBySize === true ? { spanBySize: true } : {}),
    // The picker's order under `ledger.curatedYieldsToSize` (sortEngine.js `curatedLead`): the walk holds and sets aside by the same standing.
    ...(ledger.curatedYieldsToSize === true ? { curatedYieldsToSize: true } : {}) }
  const standingOpts = sizeOrdersOnly || uncountedStands ? { ...standingOptions(target, settings), ...legacyStanding } : null
  // v19 (`holdEveryWeaker`): every release ranked below an unsettled one is held, not only one of lower standing.
  const holdEveryWeaker = sizeOrdersOnly && ledger.holdEveryWeaker === true
  const rankOpts = holdEveryWeaker ? { ...rankOptions(target, settings), ...legacyStanding } : null
  const pendingRowOf = (/** @type {any} */ pickResult) => {
    const row = holdEveryWeaker ? rankRow(pickResult, target) : standingRow(pickResult, target)
    row.fallbackLanguage = !!pickResult?.item?.fallbackLanguage
    return row
  }
  // `walkLooseNamesLast`: once an inspected release that names the target only loosely (looseName.js) proved not to be it (its
  // files contradicted the target or could not tell), every re-pick takes the loosely named rows after the rows that name the
  // target outright (pick.js `looseNamesLast`), and a loosely named release left unsettled holds no outright-named one back.
  // Nothing is refused. Natsume Yuujinchou (season 1) spent all 15 inspections on `Natsume Yuujinchou Shichi`, `Roku` and `Go`
  // rows; Five Star Stories on `Kekkon Yubiwa Monogatari` and `Tearmoon Teikoku Monogatari` (trustall A/B, 2026-11-06).
  const looseNamesLast = ledger.walkLooseNamesLast === true
  // `unconfirmedHoldsNothing` (2026-11-06; owner: "dont wait on any source"): a copy the caller's `confirmExists` took although nyaa
  // could not confirm it exists (its receipt marked `existenceUnconfirmed`, the index's N3 fail-open, existenceFailOpen.js)
  // and whose metadata then could not be fetched (`delivery_unavailable`) is not an unsettled stronger release: nothing about it was
  // learnt, so it holds no verified release back, neither mid-walk nor as the unknown-swarm fallback at the end. Before N3 the same
  // copy was refused unconfirmed and never inspected (E3), so it held nothing back either. Swallowed Star episode 1 (parity27 row
  // 117012): two such copies held the verified `[VipapkStudios]` episode and the walk ended `stronger_release_pending`, which no
  // Usenet fallback follows. A copy nyaa confirmed that fails transiently still holds as before.
  const unconfirmedHoldsNothing = ledger.unconfirmedHoldsNothing === true
  // `walkContradictedSiblingsLast` (2026-11-06): once a release's files contradicted the target, every later re-pick takes its
  // same-name siblings (`deliveryAttemptFamily`: same group and name, other resolution, codec or checksum; spans, sources and work
  // words keep families apart) after every other row (pick.js `contradictedFamiliesLast`), across the trust tiers, whose order the
  // picker's own family spread (`deliveryAttemptedFamilies`) does not cross. Nothing is refused. Takagi-san Water Slide (parity27 row
  // 101426): `[SubsPlease] / [Erai-raws] Karakai Jouzu no Takagi-san Movie (1080p)` contradicted, then their 720p and 480p copies
  // took 3 of the 15 inspections and the verified release was never reached.
  const contradictedSiblingsLast = ledger.walkContradictedSiblingsLast === true
  /** @type {Set<string>} families of releases whose files contradicted the target */
  const contradictedFamilies = new Set()
  let looseProved = false
  /** @type {Set<any>} the pending rows of loosely named releases */
  const pendingLoose = new Set()
  // `walkParentNamesLoose` (2026-11-08): an extra's rows named only by its parent's names (looseName.js `namesTargetByParentOnly`:
  // `My Hero Academia: Heroes Rising (2019)` for the film's special `... Epilogue Plus`) are a middle tier: once one of them proved not to
  // be the extra, every re-pick takes them after the rows naming the extra itself and before the loose ones (pick.js `parentNamesLast`),
  // and one left unsettled holds no own-named row back. A name joining two of the extra's own titles is its own. Reading them loose
  // outright (the first cut) lost the copies that name the extra by its parent only (parity27 150583 Yofukashi no Uta Mini, `[Anime-Releases]
  // Yofukashi no Uta - Mini #01-22`; 997 Sailor Moon S movie, `[Mangamannn] Bishoujo Senshi Sailor Moon S (1994)`).
  const parentTier = looseNamesLast && ledger.walkParentNamesLoose === true
  let parentProved = false
  // The parent tier applies only to the walk's last PARENT_RESERVE inspections: while a parent-named copy (a franchise pack) may still verify,
  // the order stands; once the parent route has failed and the budget is nearly spent, the extra's own copies get the reserved inspections
  // (coordinator #80 on owner R82 "Keep franchise packs", 2026-11-08: Conan movies, One Piece Episode of Luffy and Kakegurui had moved off
  // packs that verify; 126661 MHA Epilogue Plus spent all 15 on the film's packs).
  const PARENT_RESERVE = 2
  const budgetNearlySpent = () => Math.max(inspected, attempts.length) >= MAX_DELIVERY_ATTEMPTS - PARENT_RESERVE
  const parentLate = () => parentProved && budgetNearlySpent()
  // `walkTrustedLeadsLate` (index, 2026-11-09): for the same last inspections a trusted id lead is picked with the listed rows (pick.js
  // `trustedLeadsListed`): 13357 DxD Specials' trusted [FFF] packs sat behind 13 listed packs. From the first pick it cost verified answers
  // (19109 eps 1, 2, 5 ran out of inspections on lead packs) and moved 7 sample picks; here it only uses inspections nothing else proved.
  const trustedLeadsLate = () => ledger.walkTrustedLeadsLate === true && budgetNearlySpent()
  /** @type {Set<any>} the pending rows of releases named only by the parent */
  const pendingParent = new Set()
  const loosely = (/** @type {any} */ pickResult) => looseNamesLast && !!pickResult?.item &&
    namesTargetLoosely(pickResult.item, pickResult.parsed, target, { proof: rowProof(pickResult.item, target), joinedOwn: parentTier })
  const parentOnly = (/** @type {any} */ pickResult) => parentTier && !!pickResult?.item &&
    namesTargetByParentOnly(pickResult.item, pickResult.parsed, target, { proof: rowProof(pickResult.item, target) })
  const holdingPending = (/** @type {any} */ pickResult) => {
    const dropLoose = looseProved && pendingLoose.size && !loosely(pickResult)
    const dropParent = parentLate() && pendingParent.size && !loosely(pickResult) && !parentOnly(pickResult)
    const dropFallback = !pickResult?.item?.fallbackLanguage
    return dropLoose || dropParent || dropFallback
      ? pendingStronger.filter((row) => !(dropLoose && pendingLoose.has(row)) && !(dropParent && pendingParent.has(row)) && !(dropFallback && row.fallbackLanguage === true))
      : pendingStronger
  }
  const weakerThanPending = (/** @type {any} */ pickResult) => {
    if (!sizeOrdersOnly || !pendingStronger.length) return false
    const pending = holdingPending(pickResult)
    return pending.length > 0 && (holdEveryWeaker ? rankedBelowPending(pending, pendingRowOf(pickResult), rankOpts)
      : standingBelowPending(pending, standingRow(pickResult, target), standingOpts))
  }
  // v18: true when the unknown-swarm fallback stands and ranks strictly above `pickResult` on identity or standing.
  let unknownStands = false
  // Every caller asks it of a counted copy (a verified one measured live, or a proven set-aside one), so under `countedFirst` none is held,
  // except a RAW / non-English copy (`fallbackLanguage`) against an English uncounted one: the owner's "prefer subbed" (2026-11-06) comes
  // before the count (counted-first replay of 1fd4fe98: Marie & Gali ver. 2.0 went from [SpaceFish]'s subbed batch to Leopard-Raws).
  // Conversely, a non-English uncounted release never holds back an English candidate (`languageAbove`).
  const languageBelow = (/** @type {any} */ pickResult) => !!pickResult?.item?.fallbackLanguage && !unknownFallback?.result?.item?.fallbackLanguage
  const languageAbove = (/** @type {any} */ pickResult) => !pickResult?.item?.fallbackLanguage && !!unknownFallback?.result?.item?.fallbackLanguage
  const weakerThanUncounted = (/** @type {any} */ pickResult) => !languageAbove(pickResult) && (!countedFirst || languageBelow(pickResult)) && unknownStands && !!unknownFallback && !weakerThanPending(unknownFallback.result) &&
    belowUncounted(standingRow(unknownFallback.result, target), standingRow(pickResult, target), standingOpts)
  // v20: a proven set-aside release outranks a weaker delivery, and the smallest set-aside one (see VERIFIED_SELECTION_VERSION).
  const healthOverSize = sizeOrdersOnly && ledger.healthOverSize === true
  /** The proven set-aside releases no hold keeps back, or null when there are none. */
  const setAsideStanding = () => {
    if (!provenReturn || !sizeRefusedProven.size) return null
    const candidates = [...sizeRefusedProven].filter(([, entry]) => !weakerThanUncounted(attempts[entry.index].result))
    const standing = new Map(candidates.filter(([, entry]) => !weakerThanPending(attempts[entry.index].result)))
    if (standing.size !== candidates.length) { heldBack = true; heldCounted = true }
    return standing.size ? standing : null
  }
  /**
   * v20: the proven releases held back as `stronger_release_pending` (files verified, swarm counted live), by hash. They wait for
   * the stronger unsettled release, never for a weaker delivery (owner 2026-11-01: "so you should use the proven entries more").
   * @type {Map<string, { index: number, bytes: number }>}
   */
  const provenHeld = new Map()
  // The copy each attempt took up. An attempt that set the copy aside for its size again took nothing up (owner: size is never a
  // refusal): the Gargantia OVA's [Vivid] 1080p, set aside twice, stopped competing and the walk delivered the group's 720p (round 21).
  const attemptHashes = () => attempts.map(attempt => attempt.reason === SIZE_SET_ASIDE_REASON && attempt.sizeSetAside === true ? ''
    : candidateHash(attempt.result?.item) || '')
  const poolTrusted = healthOverSize ? trustedHashes(items) : null
  const viewOf = (/** @type {number} */ index) => healthView(attempts[index].result, attempts[index].availability, poolTrusted)
  const isFallbackEntry = (/** @type {{ index: number }} */ entry) => attempts[entry.index]?.result?.item?.fallbackLanguage === true
  /**
   * v20: every proven release the walk set aside, whatever for (its size, or a stronger release still unsettled), that no later
   * attempt took up again and no uncounted release stands above, with what it is compared on. A delivery competes with all of them.
   */
  const provenCompetitors = (/** @type {{ englishOnly?: boolean }} */ { englishOnly = false } = {}) => {
    const hashes = attemptHashes()
    return [...sizeRefusedProven, ...provenHeld]
      .filter(([hash, entry]) => (!englishOnly || !isFallbackEntry(entry)) && !hashes.slice(entry.index + 1).includes(hash) && !weakerThanUncounted(attempts[entry.index].result))
      .map(([, entry]) => ({ ...entry, view: viewOf(entry.index) }))
  }
  const provenSetAside = (/** @type {{ englishOnly?: boolean }} */ { englishOnly = false } = {}) => {
    const standing = setAsideStanding()
    if (!standing) return null
    const englishStanding = new Map([...standing].filter(([, entry]) => !isFallbackEntry(entry)))
    const activeStanding = englishOnly ? englishStanding : (englishStanding.size ? englishStanding : standing)
    if (!activeStanding.size) return null
    const smallest = provenSetAsideAttempt(activeStanding, attemptHashes())
    if (!healthOverSize || !smallest) return smallest
    return outrankingSetAside(provenCompetitors({ englishOnly: englishOnly || !isFallbackEntry(smallest) }), viewOf(smallest.index), standingOpts) || smallest
  }
  /** v20: the proven set-aside release that outranks a delivery seen as `view`, or null. */
  const strongerSetAside = (/** @type {ReturnType<typeof healthView>} */ view) =>
    outrankingSetAside(provenCompetitors({ englishOnly: !view?.standing?.fallbackLanguage }), view, standingOpts)
  /** A set-aside release as the walk's delivery, with `continuationReason` the reason it stands in. */
  const setAsideDelivery = (/** @type {{ index: number }} */ proven, /** @type {string} */ continuationReason, /** @type {any} */ terminal) => {
    const attempt = attempts[proven.index]
    return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery', result: attempt.result, inspection: attempt.inspection,
      attempts, initialResult: firstResult ?? null, terminalResult: terminal ?? null, finalAttemptIndex: proven.index, continuationReason,
      sizeBandHold, privatelyAvailable }
  }
  /** The set-aside proven release as the walk's delivery, in place of the ending `continuationReason`; null when there is none. */
  const provenDelivery = (/** @type {string} */ continuationReason, /** @type {any} */ terminal, /** @type {{ englishOnly?: boolean }} */ opts = {}) => {
    const proven = provenSetAside(opts)
    return proven ? setAsideDelivery(proven, continuationReason, terminal) : null
  }
  // v21: a walk that would end with nothing delivers the best proven release it held back (see VERIFIED_SELECTION_VERSION).
  const heldReturn = holdEveryWeaker && healthOverSize && ledger.heldReturn === true
  const bestHeldAny = (/** @type {{ englishOnly?: boolean }} */ opts = {}) => heldReturn
    ? bestHeldRelease(provenCompetitors(opts).map(entry => ({ ...entry, row: rankRow(attempts[entry.index].result, target) })), rankOpts, standingOpts)
    : null
  // A copy's videos, from its inspected manifest; trust as the walk reads it (`healthView`).
  const videosOf = (/** @type {any} */ inspection) => (inspection?.manifest?.files || []).filter((/** @type {any} */ file) => isVideoFilePath(file?.path || file?.name || '')).length
  const trustedResult = (/** @type {any} */ res) => res?.item?.trusted === true || (!!candidateHash(res?.item) && !!poolTrusted?.has(candidateHash(res?.item)))
  /** A verified trusted single-episode copy whose swarm was counted live with a seeder. */
  const seededSingle = (/** @type {any} */ attempt) => !!attempt && trustedResult(attempt.result) && videosOf(attempt.inspection) === 1 &&
    attempt.availability?.status === 'measured_live' && Number(attempt.availability?.seeders) > 0
  /** A verified trusted season batch no listing counted a swarm for. */
  const unknownSwarmBatch = (/** @type {any} */ attempt) => !!attempt && trustedResult(attempt.result) && videosOf(attempt.inspection) > 1 &&
    (attempt.result?.item?.seeders == null)
  /** An untried trusted pool row its listing counts a seeder for, named as one episode (no run, no batch word). */
  const seededSingleLeft = () => (items || []).some((/** @type {any} */ item) => {
    const hash = deliverableHash(item)
    if (!hash || attempted.has(hash) || !(item?.trusted === true || poolTrusted?.has(hash)) || !(Number(item?.seeders) > 0)) return false
    const title = String(item?.title || '')
    return !/\b(?:batch|complete|season\s*\d|vol(?:ume)?s?\.?\s*\d)\b/i.test(title) && !releaseEpisodeSpan(title) && episodesFromFileName(title).length === 1
  })
  // Among held proven copies, a seeded single goes before an unknown-swarm batch (the owner's rule), else v21's comparator decides.
  const bestHeld = (/** @type {{ englishOnly?: boolean }} */ opts = {}) => {
    const best = bestHeldAny(opts)
    if (!best || !seededSingleOverBatch || !unknownSwarmBatch(attempts[best.index])) return best
    const singles = provenCompetitors(opts).filter((entry) => seededSingle(attempts[entry.index]))
    return singles.length ? bestHeldRelease(singles.map(entry => ({ ...entry, row: rankRow(attempts[entry.index].result, target) })), rankOpts, standingOpts) : best
  }
  /** The health floor's held copy as the walk's delivery. */
  const weakHeldDelivery = (/** @type {any} */ terminal, /** @type {string | null} */ continuationReason) => {
    const held = /** @type {any} */ (weakHeld)
    attempts[held.finalAttemptIndex] = { ...attempts[held.finalAttemptIndex], decision: 'accepted', reason: 'verified_delivery' }
    return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery', result: held.result, inspection: held.inspection,
      finalAttemptIndex: held.finalAttemptIndex, attempts, initialResult: firstResult ?? null, terminalResult: terminal ?? null, continuationReason, sizeBandHold, privatelyAvailable }
  }
  /** The held copy, unless a proven copy set aside for its size is healthier: every exit of the walk asks this before an
   * availability-unknown copy (health-floor replay 0c2f121f: 98574 Hitori no Shita 2 ended on an unmeasured copy over its 2-seeder one). */
  const weakHeldUnlessHealthier = (/** @type {any} */ terminal) => {
    if (!weakHeld) return null
    const weakIsEnglish = isEnglishResult(weakHeld.result)
    const setAside = provenSetAside({ englishOnly: weakIsEnglish })
    if (!weakIsEnglish && setAside && !isFallbackEntry(setAside)) return null
    const asideSeeders = setAside ? Number(attempts[setAside.index]?.availability?.seeders) : NaN
    return asideSeeders > /** @type {any} */ (weakHeld).seeders ? null : weakHeldDelivery(terminal, HEALTHIER_COPY_PENDING)
  }
  /** The viewer's own line: the copy's group is the group last played for this show (`lastPlayedGroup`). */
  const ownLine = (/** @type {any} */ res) => {
    const last = String(standingOptions(target, settings).lastPlayedGroup || '').trim().toLowerCase()
    const group = String(res?.parsed?.releaseGroup || res?.item?.group || '').trim().toLowerCase()
    // An untrusted upload under a normally-trusted name is nobody's line (pick.js `nameWithoutStanding`).
    return !!last && !!group && last === group && res?.nameWithoutStanding !== true
  }
  /**
   * "Untrusted downloads: Last resort" in the walk (`ledger.trustedNotHeldForUntrusted`): a TRUSTED copy is not set aside for an
   * untrusted one, however much healthier that one is. The picker already puts every untrusted row after the trusted ones; the health
   * floor then held a trusted 1-2 seeder copy because an untrusted copy with 10+ was left, and the walk delivered the untrusted one
   * (parity run of 2026-11-11, Oni Chichi: trusted `[Doki]` BD with 1 seeder held, an untrusted batch with 23 delivered). Decided by the
   * coordinator on the owner's behalf, 2026-11-11, with the question put to the owner ("the trusted 1-seeder copy is delivered"; a
   * viewer who wants the other has 'Allowed', the per-show override and a hand download). THE ONE PLACE that says so: make this return
   * false and a weak trusted copy is held for any healthier copy again.
   * The index leaves the flag OFF by default since 2026-11-12 (coordinator's ruling 04:09, src/live/pipeline.mjs RI_TRUSTED_NOT_HELD=1 turns
   * it on): a trusted copy with 1-2 seeders gives way to a healthy one, a trusted healthy one first in the picker's order, else an
   * untrusted one, because the owner-approved scoreboard calls a 1-2 seeder pick beside a healthy copy nearly dead. Measured before the
   * ruling (replay nextpinreg2, 3,621 episodes): with the flag on, 107 picks moved to a trusted copy with 1 or 2 seeders.
   * It only narrows what counts as "healthier left" for a held copy that is trusted. A trusted copy counted at 0 seeders or one that
   * failed its file check is never held by the floor (it holds verified copies with 1-2 counted seeders only), so neither keeps an
   * untrusted copy back.
   */
  /** Trusted as the one trust rule reads it (the tracker's flag or a SeaDex listing on the row, the walk's own pool reading, or a group the
   * viewer trusts by name: listedTrust.js). */
  const trustedHere = (/** @type {any} */ item, /** @type {any} */ parsed = null) => item?.trusted === true ||
    (!!candidateHash(item) && !!poolTrusted?.has(candidateHash(item))) || isTrusted(item, parsed, trustedGroupsOf(settings))
  const trustedNotHeldForUntrusted = (/** @type {any} */ held) => ledger.trustedNotHeldForUntrusted === true &&
    untrustedPolicy(target || {}, settings || {}) === 'last' && trustedHere(held?.item, held?.parsed)
  /**
   * Owner R117 (2026-11-11, on a trusted lower-resolution copy ahead of a healthier untrusted 1080p: "depends on whetever the 1080p
   * was upsaclaed or not"): the walk cannot tell an upscale, so an untrusted copy whose name states a HIGHER resolution than the held
   * trusted copy's, up to the resolution the viewer asked for, still counts as the healthier copy, as before the narrowing above.
   * Regression replay nextpinreg (2026-11-12, 3,621 episodes): of the 155 picks the narrowing moved from an untrusted to a trusted
   * copy, 38 dropped resolution (a 1080p BD with 11 seeders for a 720p copy with 2). A copy stating no resolution is the lowest rung,
   * as on the resolution ladder: never a higher one, and below every stated one when it is the held copy.
   * When the upscale reading lands (round 27), an upscale stops counting here.
   */
  const statedTier = (/** @type {any} */ item, /** @type {any} */ parsed = null) => Number(detectResolution(String(item?.title || ''), parsed)) || 0
  const higherResolutionThan = (/** @type {any} */ item, /** @type {any} */ held, /** @type {any} */ parsed = null) => {
    const own = statedTier(held?.item, held?.parsed)
    const other = statedTier(item, parsed)
    return other > own && other <= (Number(target?.resolution) || Infinity)
  }
  // `ledger.preferredNotHeldForLower` (the index; owner R119, 2026-11-11: "still try to download the prefered resolution (or if its a
  // upscale then download the lower res (native)"): a weak copy at the viewer's preferred resolution is not held for a healthier copy
  // stating a LOWER resolution, unless the weak copy is a known upscale (SeaDex says so of the show, a pool row's `hdSource`, or its own
  // name does). A healthier copy of the same or a higher resolution, or one stating none, holds it as before.
  const preferredRes = String(target?.resolution || settings?.resolution || '').replace(/p$/i, '').trim()
  const resOf = (/** @type {any} */ item, /** @type {any} */ parsed = null) => Number(detectResolution(item?.title, parsed || item?.parsed || item?.parseObject)) || null
  const recalledHd = recalledEpisodeHdSource(target)
  const knownUpscale = (/** @type {any} */ item) => NAMED_UPSCALE.test(String(item?.title || '')) ||
    (recalledHd ? recalledHd === 'upscale' : pool.some((/** @type {any} */ row) => row?.hdSource === 'upscale'))
  const keepsPreferred = (/** @type {any} */ weak) => ledger.preferredNotHeldForLower === true && !!preferredRes &&
    resOf(weak?.item, weak?.parsed) === Number(preferredRes) && !knownUpscale(weak?.item)
  const heldSeedersOf = (/** @type {any} */ held, /** @type {number | null} */ counted = null) => {
    if (Number.isFinite(counted) && Number(counted) > 0) return Number(counted)
    return Number(held?.item?.seeders)
  }
  // `ledger.curatedFirstWhenWeak` (the index; owner 2026-11-11 and 2026-11-03, quoted at pick.js's seeder floor): a weak curated
  // (SeaDex-best) copy is never held for an ordinary one, only for a healthier copy that is curated too. Under "Allowed" a curated
  // best with 1 or 2 counted seeders gives way to any healthier copy (owner R309, pick.js `curatedGivesWay`). The last-used line is
  // never held at all (`ownLine`, as before).
  const curatedHoldOnly = (/** @type {any} */ held, /** @type {number | null} */ counted = null) => {
    if (ledger.curatedFirstWhenWeak !== true || held?.item?.seadexBest !== true) return false
    const seeders = heldSeedersOf(held, counted)
    const givesWay = untrustedPolicy(target || {}, settings || {}) === 'allow' && seeders > 0 && seeders < 3
    return !givesWay
  }
  /** True when `item` cannot replace `held` under the active trust, curation, and preferred-resolution hold rules. */
  const disallowedReplacement = (/** @type {any} */ item, /** @type {any} */ parsed, /** @type {any} */ held, /** @type {number | null} */ heldCounted = null) => {
    if (trustedNotHeldForUntrusted(held) && !trustedHere(item, parsed) && !higherResolutionThan(item, held, parsed)) return true
    if (curatedHoldOnly(held, heldCounted) && item?.seadexBest !== true) return true
    if (keepsPreferred(held)) {
      const res = resOf(item, parsed)
      if (res != null && res < Number(preferredRes)) return true
    }
    return false
  }
  /** An untried copy with at least HEALTH_FLOOR_BETTER counted seeders that the picker accepts for this episode. For a trusted held copy
   * under 'last', only a trusted one counts (`trustedNotHeldForUntrusted`), or an untrusted one of a higher resolution (`higherResolutionThan`).
   * @param {any} [held] the verified copy the floor would hold
   * @param {number | null} [heldCounted] the live tracker seeder count measured for `held` */
  const healthierLeft = async (/** @type {any} */ held = null, /** @type {number | null} */ heldCounted = null) => {
    const rows = pool.filter((/** @type {any} */ item) => {
      const hash = deliverableHash(item)
      if (!hash || attempted.has(hash) || item?.kind === 'nzb' || !(Number(item?.seeders) >= HEALTH_FLOOR_BETTER)) return false
      if (englishLeadsOnly && item?.fallbackLanguage === true) return false
      return !disallowedReplacement(item, item?.parsed || item?.parseObject, held, heldCounted)
    })
    if (!rows.length) return false
    try {
      const probe = await picker(rows, target, settings, repickLedger(ledger, { narrowed: true, fullPoolFallbackLanguage, autoGrabSize: settings?.autoGrabSize }))
      return !!(probe?.ok && probe.item && Number(probe.item.seeders) >= HEALTH_FLOOR_BETTER)
    } catch {
      return false
    }
  }
  /** The held batch as the walk's delivery (`SEEDED_SINGLE_PENDING` ended without a seeded single verifying). */
  const batchHeldDelivery = (/** @type {any} */ terminal, /** @type {string | null} */ continuationReason) => {
    const held = /** @type {any} */ (batchHeld)
    attempts[held.finalAttemptIndex] = { ...attempts[held.finalAttemptIndex], decision: 'accepted', reason: 'verified_delivery' }
    return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery', ...held, attempts,
      initialResult: firstResult ?? null, terminalResult: terminal ?? null, continuationReason, sizeBandHold, privatelyAvailable }
  }
  /** The verified fallback-language own copy held while checking held parent-name leads for an English release (p8-8-30-recover-three-lost). */
  const fallbackHeldDelivery = (/** @type {any} */ terminal, /** @type {string | null} */ continuation) => {
    const held = /** @type {any} */ (fallbackHeld)
    attempts[held.finalAttemptIndex] = { ...attempts[held.finalAttemptIndex], decision: 'accepted', reason: 'verified_delivery' }
    return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery', result: held.result, inspection: held.inspection,
      attempts, initialResult: firstResult ?? null, terminalResult: terminal ?? null, finalAttemptIndex: held.finalAttemptIndex,
      continuationReason: continuation ?? null, sizeBandHold, privatelyAvailable }
  }
  /** The verified joined-file copy held back for a single-episode copy (owner rule 44). */
  const joinedFallbackDelivery = (/** @type {any} */ terminal) => {
    const held = /** @type {any} */ (joinedFallback)
    const at = held.finalAttemptIndex
    attempts[at] = { ...attempts[at], decision: 'accepted', reason: 'verified_delivery' }
    return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery', ...held, attempts, initialResult: firstResult ?? null,
      terminalResult: terminal ?? null, continuationReason: JOINED_FILE_HELD, sizeBandHold, privatelyAvailable, joinedFile: true }
  }
  /** Releases refused as private_tracker_only: never delivered, but kept (hosts only, never the announce URL). */
  /** @type {any[]} */
  const privatelyAvailable = []
  // The held parent-name rows (`heldLeads`) get PARENT_LEAD_ATTEMPTS inspections of their own when the show's own rows spent the
  // whole budget with no delivery (alongside any untried own rows that specifically name the target's subtitle/format and sat
  // behind generic main-series rows, e.g. Nagatoro 2nd Attack Mini Anime's `[Anime-Releases] Mini Anime #01-12` in language fallback).
  let budgetMax = MAX_DELIVERY_ATTEMPTS
  const budgetSpent = () => inspected >= budgetMax || refusedBeforeFetch >= MAX_PREFLIGHT_REFUSALS || unlisted >= MAX_UNLISTED_ATTEMPTS
  // v17: past the budget, only a set-aside release whose files verified may still be re-picked (it costs no inspection).
  const setAsideOpen = () => sizeOrdersOnly && !result && [...sizeRefusedVerified].some(hash => !attempted.has(hash))
  // Past the try limit, exact single-episode releases of the asked episode are still tried (`EXACT_SINGLE_EXTRA_ATTEMPTS`).
  const exactSingle = (/** @type {any} */ item) => {
    const title = String(item?.title || '')
    if (!title || item?.isBatch === true || item?.kind === 'nzb' || releaseEpisodeSpan(title)) return false
    const stated = episodesFromFileName(title, { target })
    return stated.length === 1 && stated[0] === Number(target?.nextEpisode)
  }
  let exactExtra = 0
  let exactPass = false
  const exactOpen = () => ledger.exactSinglesPastLimit === true && !result && inspected >= budgetMax && refusedBeforeFetch < MAX_PREFLIGHT_REFUSALS &&
    exactExtra < EXACT_SINGLE_EXTRA_ATTEMPTS && pool.some((item) => { const hash = deliverableHash(item); return !!hash && !attempted.has(hash) && (!englishLeadsOnly || !item?.fallbackLanguage) && exactSingle(item) })
  let specificOwnRan = false
  let specificOwnBudgetRescue = false
  let extrasPackRescueRan = false
  const isCompleteExtrasOrBdPack = (/** @type {any} */ item) => {
    const t = String(item?.title || '')
    if (!t || item?.kind === 'nzb' || item?.seeders === 0) return false
    if (/\b(?:EP|S\d{1,2}E)\d{2,4}\b/i.test(t) && !/[+&]\s*(?:Movies?|OVAs?|Specials?|Extras?|Bonus)\b/i.test(t)) return false
    const hasExplicitBundle = /[+&]\s*(?:the\s+)?(?:OVAs?(?:x\d+|×\d+)?|OADs?|Specials?|SPs?|Extras?|Bonus)\b/i.test(t) ||
      /\b(?:OVAs?|OADs?)\s+(?:and|&|\+)\s+(?:Specials?|Extras?|Bonus)\b/i.test(t) ||
      /\b(?:Specials?|Extras?|Bonus)\s+(?:and|&|\+)\s+(?:OVAs?|OADs?)\b/i.test(t) ||
      /\b(?:Seasons?|Movies?)\b[^)\]]*,\s*(?:OVAs?|OADs?|Specials?|Extras?)\b/i.test(t) ||
      /\b(?:Complete\s+Collection|BD-?BOX)\b/i.test(t) ||
      (/\bBDRip\b/i.test(t) && /\[Fin\]/i.test(t))
    return hasExplicitBundle
  }
  const hasHeldDelivery = () => !!(batchHeld || weakHeld || provenSetAside() || joinedFallback || unknownFallback || bestHeld() || uncountedFallbackHeld || fallbackHeld || heldUnknown || nativeHeld.length)
  const leadsAtBudget = () => {
    if ((result?.ok && result.item) || refusedBeforeFetch >= MAX_PREFLIGHT_REFUSALS || unlisted >= MAX_UNLISTED_ATTEMPTS) return false
    if (heldLeads.length) {
      specificOwnRan = true
      const untriedSpecificOwn = pool.filter((item) => {
        const hash = deliverableHash(item)
        return hash && !attempted.has(hash) && leadSpecificity(item, target, specificWords) > 0
      })
      pool = [...untriedSpecificOwn, ...heldLeads]
      heldLeads = []
      inLeadsPhase = true
      undeliverable = pool.filter(item => !deliverableHash(item))
      budgetMax = inspected + PARENT_LEAD_ATTEMPTS
      return true
    }
    // R145-1: When no held parent leads exist and the regular walk budget expired with zero held delivery,
    // give untried rows whose title explicitly names the target's distinguishing subtitle/extra marker
    // (tier 2 -> tier 1) up to PARENT_LEAD_ATTEMPTS inspections so generic main-series packs cannot starve them.
    if (!specificOwnRan && !hasHeldDelivery() && ledger.walkParentNamesLoose === true && ledger.walkLooseNamesLast === true) {
      const untriedSpecificOwn = pool.filter((item) => {
        const hash = deliverableHash(item)
        return hash && !attempted.has(hash) && (!englishLeadsOnly || !item?.fallbackLanguage) && leadSpecificity(item, target, specificWords) > 0
      })
      if (untriedSpecificOwn.length) {
        specificOwnRan = true
        specificOwnBudgetRescue = true
        pool = untriedSpecificOwn
        inLeadsPhase = true
        undeliverable = []
        budgetMax = inspected + PARENT_LEAD_ATTEMPTS
        return true
      }
    }
    // R155-1: Final zero-drop rescue for OVA/ONA/SPECIAL targets when every prior phase spent its budget
    // with zero held delivery: inspect up to PARENT_LEAD_ATTEMPTS untried explicit franchise extras packs
    // (`+ OVAs + Specials`, `Complete Collection`, `BD-BOX`, `BDRip [Fin]`), keeping non-single-episode bundles
    // ahead of single TV episodes that merely happen to mention `Special` in a subtitle.
    if (!extrasPackRescueRan && !hasHeldDelivery() && ledger.walkParentNamesLoose === true && ledger.walkLooseNamesLast === true &&
        LEAD_EXTRA_FORMATS.has(String(target?.format || '').toUpperCase())) {
      const untriedExtrasPacks = initialPool.filter((item) => {
        const hash = deliverableHash(item)
        return hash && !attempted.has(hash) && isCompleteExtrasOrBdPack(item)
      })
      if (untriedExtrasPacks.length) {
        extrasPackRescueRan = true
        specificOwnBudgetRescue = true
        pool = untriedExtrasPacks
        inLeadsPhase = true
        undeliverable = []
        budgetMax = inspected + PARENT_LEAD_ATTEMPTS
        return true
      }
    }
    if (!inBlindAnthologyPhase && releaseBlindAnthologies('delivery_attempt_limit', true)) return true
    return false
  }
  while (!budgetSpent() || setAsideOpen() || exactOpen() || leadsAtBudget()) {
    if (!result) {
      const overBudget = budgetSpent()
      exactPass = overBudget && exactOpen()
      const remaining = pool.filter(item => {
        const hash = deliverableHash(item)
        return hash && !attempted.has(hash) && (!englishLeadsOnly || !item?.fallbackLanguage) && (!overBudget || sizeRefusedVerified.has(hash) || (exactPass && exactSingle(item)))
      })
      if (!remaining.length) {
        if (releaseLeads()) continue
        const endReason = attempts.length ? 'candidate_pool_exhausted' : 'no_valid_candidates'
        if (!inBlindAnthologyPhase && releaseBlindAnthologies(endReason, false)) continue
        reason = endReason; break
      }
      const learnt = { attemptedFamilies, overBand: [...sizeRefused.keys()],overBandVerified: sizeRefusedVerified, overBandBytes: sizeRefusedBytes }
      // Through v12 an in-band attempt that failed without proving the release unusable held the band here (see attemptHoldsSizeBand);
      // from v13 that hold expires after the one failed attempt, so the oversized tier may run on this re-pick. The re-pick pool
      // excludes rows the walk cannot deliver. If one of them
      // is an in-band release the picker accepts, the band has a survivor all the same. Probed once, at the first re-pick that could
      // otherwise open the oversized tier; a probe that throws holds.
      if (!sizeOrdersOnly && !holdSizeBand && !undeliverableProbed && undeliverable.length && settings?.autoGrabSize && ledger.oversizeFallback !== false) {
        undeliverableProbed = true
        try {
          holdSizeBand = await bandSurvivesOutsideWalk(undeliverable, target, settings, repickLedger(ledger, learnt), picker)
        } catch {
          holdSizeBand = true
        }
        if (holdSizeBand) sizeBandHold = 'undeliverable'
      }
      const narrowed = attempts.length > 0 || undeliverable.length > 0
      const repicked = repickLedger(ledger, { ...learnt, holdSizeBand, narrowed, fullPoolFallbackLanguage: extrasPackRescueRan ? true : fullPoolFallbackLanguage, autoGrabSize: settings?.autoGrabSize })
      // v81: rows stating an episode past the target's own count go to the back of this re-pick (pick.js `pastCountLast`).
      const pickLedger = ledger.walkPastCountLast === true || looseProved || parentLate() || trustedLeadsLate() || contradictedFamilies.size
        ? { ...repicked, ...(ledger.walkPastCountLast === true ? { pastCountLast: true } : {}), ...(looseProved ? { looseNamesLast: true } : {}),
            ...(parentLate() ? { parentNamesLast: true } : {}),
            ...(trustedLeadsLate() ? { trustedLeadsListed: true } : {}),
            ...(contradictedFamilies.size ? { contradictedFamiliesLast: [...contradictedFamilies] } : {}) }
        : repicked
      try {
        // In the held parent-name phase, prioritize rows whose title matches the target's distinguishing subtitle/format keywords
        // over generic main-series packs (tier 2 -> tier 1 -> full remaining pool) so generic packs do not burn the budget first.
        if (inLeadsPhase && !overBudget) {
          let picked = null
          for (const minTier of [2, 1]) {
            const tierRows = remaining.filter((item) => leadSpecificity(item, target, specificWords) >= minTier)
            if (tierRows.length && tierRows.length < remaining.length) {
              const candidate = await picker(tierRows, target, settings, pickLedger)
              if (candidate?.ok && candidate.item && (!englishLeadsOnly || !candidate.item.fallbackLanguage)) { picked = candidate; break }
            }
          }
          result = picked || await picker(remaining, target, settings, pickLedger)
        } else {
          result = await picker(remaining, target, settings, pickLedger)
        }
      } catch (error) {
        if (!unknownFallback && !uncountedFallbackHeld && !provenSetAside() && !bestHeld() && !fallbackHeld) throw error
        reason = 'picker_unavailable'
        break
      }
      if (fullPoolFallbackLanguage == null) fullPoolFallbackLanguage = !narrowed && !!(result?.ok && result.item?.fallbackLanguage)
      if (firstResult == null) firstResult = result
    }
    if ((!result?.ok || !result.item) && heldLeads.length && (!budgetSpent() || setAsideOpen())) {
      // The show's own rows gave nothing more: the parent name's rows join the pool and the walk re-picks with the attempts left.
      releaseLeads()
      result = null
      continue
    }
    if ((!result?.ok || !result.item) && !heldLeads.length && !inBlindAnthologyPhase && (!budgetSpent() || setAsideOpen()) &&
        releaseBlindAnthologies(result?.reason || 'no_acceptable_release', false)) {
      result = null
      continue
    }
    if ((!result?.ok || !result.item) && (exactPass || (specificOwnRan && !extrasPackRescueRan)) && leadsAtBudget()) {
      result = null
      continue
    }
    if (englishLeadsOnly && (!result?.ok || !result.item || result.item.fallbackLanguage === true)) {
      terminalResult = result?.ok ? null : result
      reason = result?.ok ? 'no_acceptable_release' : (result?.reason || 'no_acceptable_release')
      break
    }
    if (!result?.ok || !result.item) {
      terminalResult = result
      reason = result?.reason || 'no_acceptable_release'
      // `ledger.seededBlockerReason` (coordinator 2026-11-10; owner: what the screen says must be true): the re-pick over what is left
      // (every row listed at 0) says no_seeders, but a seeded copy was tried and its files failed: the walk's shown reason is that
      // blocker (`shownReason`). `reason` stays the re-pick's for every decision read from it (the Usenet fallback opens on no_seeders,
      // not on a contradiction: parity27 98104 lost its Usenet stage when the blocker replaced `reason`).
      if (reason === 'no_seeders' && ledger.seededBlockerReason === true) shownReason = seededAttemptBlocker(attempts)
      break
    }
    const hash = candidateHash(result.item)
    if (!hash) { reason = 'invalid_candidate_hash'; break }
    if (attempted.has(hash)) { reason = 'repeated_candidate_hash'; break }
    const exactTry = exactPass && budgetSpent() && !sizeRefused.has(hash) && exactSingle(result.item)
    if (budgetSpent() && !sizeRefused.has(hash) && !exactTry) { reason = 'delivery_attempt_limit'; break }
    if (exactTry) exactExtra++
    attempted.add(hash)
    // Deletion safety runs before anything touches the torrent: a release nyaa deleted is
    // never inspected, and one nyaa cannot vouch for right now is not delivered this poll.
    /** @type {any} */
    let existence = null
    if (confirmExists) {
      existence = await existenceOf(confirmExists, result.item, target)
      const gate = nyaaExistenceAttemptOutcome(existence)
      if (gate) {
        attempts.push({ result, inspection: null, decision: gate.decision, reason: gate.reason, availability: null, existence })
        if (gate.reason === NYAA_EXISTENCE_UNCONFIRMED_REASON) {
          // E3 (owner 2026-11-01: "dont wait, dont wait on any source just note the outage and return 0"), `ledger.existenceOutageGoesOn`:
          // nothing waits on nyaa. The unconfirmed release is refused for this poll (never inspected, never delivered; it stays
          // in `attempts` with its receipt) and the walk re-picks among the rest. The oversized tier stays shut as for the stop below
          // (a better release nyaa merely could not confirm is not replaced by an oversized one), and the preflight budget bounds the
          // walk. If nothing else delivers, the walk ends `existence_unconfirmed` (the note, zero rows); an availability-unknown or
          // proven set-aside release it held is delivered at the end as when the pool runs out. Its sibling pool rows are kept (it
          // is not known to be gone, unlike a deleted listing).
          if (ledger.existenceOutageGoesOn === true) {
            existenceOutage = true
            if (!sizeOrdersOnly) sizeBandHold = sizeBandHold || 'attempt'
            refusedBeforeFetch++
            result = null
            inspection = null
            continue
          }
          // Transient, not a verdict on the release: stop here. No re-pick runs, so the oversized tier cannot open in its place; the
          // band counts as held. Only the UNCONFIRMED torrent is refused: an earlier candidate that nyaa confirmed and whose files
          // verified (swarm unmeasured) is delivered exactly as the end of the walk would.
          if (!sizeOrdersOnly) sizeBandHold = sizeBandHold || 'attempt'
          // v16: a proven set-aside release beats the unknown-swarm one, and stands in once the unconfirmed pick is itself above
          // the ceiling. An unconfirmed in-band pick with nothing else to deliver still waits for the next poll.
          const aboveCeiling = !!result.pick?.sizeFallback || result.pick?.selectedFilesSize?.pending === true
          if (unknownFallback && weakerThanPending(unknownFallback.result)) { heldBack = true; heldUnknown ??= unknownFallback; unknownFallback = null }
          const uncounted = unknownFallback || uncountedFallbackHeld
          if (weakHeld && isEnglishResult(weakHeld.result)) {
            const held = weakHeldUnlessHealthier(null)
            if (held) return held
          }
          const provenEnglish = uncounted || aboveCeiling ? provenDelivery(NYAA_EXISTENCE_UNCONFIRMED_REASON, null, { englishOnly: true }) : null
          if (provenEnglish) return provenEnglish
          if (uncounted && isEnglishResult(uncounted.result)) {
            return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery_availability_unknown', ...uncounted, attempts,
              initialResult: firstResult ?? null, terminalResult: null, continuationReason: NYAA_EXISTENCE_UNCONFIRMED_REASON, sizeBandHold, privatelyAvailable }
          }
          const held = weakHeldUnlessHealthier(null)
          if (held) return held
          const proven = uncounted || aboveCeiling ? provenDelivery(NYAA_EXISTENCE_UNCONFIRMED_REASON, null) : null
          if (proven) return proven
          if (fallbackHeld) return fallbackHeldDelivery(null, NYAA_EXISTENCE_UNCONFIRMED_REASON)
          if (uncounted) {
            return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery_availability_unknown', ...uncounted, attempts,
              initialResult: firstResult ?? null, terminalResult: null, continuationReason: NYAA_EXISTENCE_UNCONFIRMED_REASON, sizeBandHold, privatelyAvailable }
          }
          return { version: VERIFIED_SELECTION_VERSION, ok: false, reason: NYAA_EXISTENCE_UNCONFIRMED_REASON, result: null, inspection: null, attempts, initialResult: firstResult ?? null, terminalResult: null, finalAttemptIndex: null, continuationReason: null, sizeBandHold, privatelyAvailable }
        }
        // Deleted: the listing is gone in every form. Drop each pool row naming it, or sharing the refused hash, NZBs included (as
        // screenNzbDelivery does). Otherwise the listing's NZB twin stays in `undeliverable` and holds the size band for a release that
        // can never be delivered, so the walk ended held every poll. A hold that came only from the undeliverable probe is re-derived
        // from the pruned rows at the next re-pick; a hold an attempt set stands.
        refusedBeforeFetch++
        // A torrent with no listing of its own was deleted under the listing Anime Tosho's record of its hash names.
        const deletedView = nyaaExistenceIdentity(result.item)?.viewUrl || existence?.url
        const refused = result.item
        const notDeleted = (item) => item !== refused && candidateHash(item) !== hash &&
          (!deletedView || nyaaExistenceIdentity(item)?.viewUrl !== deletedView)
        pool = pool.filter(notDeleted)
        initialPool = initialPool.filter(notDeleted)
        const pruned = pool.filter(item => !deliverableHash(item))
        if (pruned.length !== undeliverable.length) {
          undeliverable = pruned
          undeliverableProbed = false
          if (sizeBandHold === 'undeliverable') {
            holdSizeBand = false
            sizeBandHold = null
          }
        }
        result = null
        inspection = null
        continue
      }
    }
    // A release refused for its selected files' size and re-picked by the oversized fallback
    // was inspected already: that inspection stands, and no second one is spent.
    const remeasured = sizeRefused.has(hash)
    if (remeasured) {
      inspection = sizeRefused.get(hash)
    } else {
      inspected++
      try {
        inspection = await inspectCandidate(result.item, result)
      } catch (error) {
        inspection = { verification: { verdict: 'unavailable' }, reason: 'inspection_failed', error: String(error?.message || error) }
      }
      // A copy whose file list was not to be had read nothing: it gives its try back (`MAX_UNLISTED_ATTEMPTS` bounds these). Under
      // `ledger.unlistedFree` (the server's walk); without it every inspection spends a try, as before.
      if (ledger?.unlistedFree === true && inspection?.fetchReason === 'no_file_list') {
        inspected--
        unlisted++
      }
    }
    // One part of the asked episode whose other part is another upload of the pool (`titleIsPartOfPoolEpisode`, Detective Conan 219
    // "(PART1)", L0550): not the episode, whatever its file proves (owner R464). Refused as a part, so a walk left with only such
    // copies ends `part_only_episode`.
    if (inspection && titleIsPartOfPoolEpisode(String(result.item?.title || ''), (Array.isArray(items) ? items : []).map((/** @type {any} */ item) => String(item?.title || '')),
      Number(target?.nextEpisode), (name) => episodesFromFileName(name, { target }), target?.episodes) && !namesInstallmentsByPart(target)) {
      const verification = inspection.verification || {}
      inspection = { ...inspection, verification: { ...verification, verdict: 'contradicted',
        conflicts: [...new Set([...(verification.conflicts || []), 'selected_file_part_of_episode'])] } }
    }
    const rawInspection = inspection
    const availabilityReceipt = inspection?.seederScrape || result.item?.seederScrape
    // `availabilityAsOf` (strict benchmark only): judge a stored tracker receipt as of when it was taken, so a resumed or pinned row
    // reads the same swarm the receipt measured. The app passes nothing and judges every receipt against the clock.
    const availabilityAt = availabilityAsOf ? availabilityAsOf(availabilityReceipt) : null
    const availability = await seederAvailability(result.item, availabilityReceipt,
      inspection?.preparedPayload, Number.isFinite(availabilityAt) ? { asOfMs: availabilityAt } : undefined)
    // seederAvailability validates and decodes the exact receipt. Repeating that
    // digest here doubled the work for every inspected candidate.
    if (inspection?.seederScrape && availability.status === 'invalid_evidence') {
      inspection = { ...inspection, verification: { verdict: 'unavailable' }, fetchReason: 'invalid_seeder_scrape' }
    }
    // The raw torrent the inspector fetched: a private one with no public tracker cannot be
    // downloaded by anyone outside its own tracker, whatever its files or swarm.
    const privateOnly = inspection?.preparedPayload instanceof Uint8Array && privateTrackerOnly(inspection.preparedPayload)
    const deadSwarm = !privateOnly && availability.status === 'measured_zero'
    const fileVerdict = classifyDeliveryInspection(inspection)
    // Every release's file list is screened here as well, trusted or not (owner 2026-11-03: trust never bypasses the file
    // scanners): an inspection that left out its safety verdict (or could not scan) still cannot deliver a dangerous file. The
    // scanner's own 'accepted' or 'deselected' stands: 'deselected' downloads the episode with the flagged files left out (owner,
    // refusal audit N2: "deselect flagged files, only once provably safe"; unsafe-file-deselect-selftest).
    const unscreenedDanger = fileVerdict === 'accepted' && !['accepted', 'deselected'].includes(inspection?.verification?.torrentSafety?.verdict) &&
      findDangerousTorrentFiles((inspection?.manifest?.files || []).map((/** @type {any} */ file) => file?.path || file?.name || '')).length > 0
    const fileDecision = unscreenedDanger ? 'rejected' : fileVerdict
    const availabilityUnknown = ['unmeasured', 'measurement_missing', 'scrape_failed'].includes(availability.status)
    const pendingAvailability = !privateOnly && fileDecision === 'accepted' && availabilityUnknown
    const baseDecision = privateOnly || deadSwarm ? 'rejected'
      : pendingAvailability || availability.status === 'invalid_evidence' ? 'unproven' : fileDecision
    const baseReason = privateOnly ? 'private_tracker_only' : deadSwarm ? 'dead_swarm' : pendingAvailability ? 'availability_unproven'
      : availability.status === 'invalid_evidence' ? 'availability_invalid'
        : baseDecision === 'accepted' ? 'verified_delivery'
          : baseDecision === 'rejected' ? (unscreenedDanger || inspection?.verification?.torrentSafety?.verdict === 'rejected' ? 'unsafe_torrent' : 'contradicted_delivery')
            : inspection?.verification?.verdict === 'unavailable' ? 'delivery_unavailable' : 'delivery_unproven'
    // v11: a pack is judged by the files this delivery selects, once they are known.
    const sizeVerdict = selectedFilesSizeVerdict(result.pick?.selectedFilesSize, inspectionFileSelection(inspection))
    const sized = applySelectedFilesSize(baseDecision, baseReason, sizeVerdict, !sizeOrdersOnly, sizeSetAsideMark)
    const refusedForSize = sized.sizeRefused
    // v17: a verified release weaker than one still unsettled is not delivered this poll.
    const holdForStronger = sized.decision === 'accepted' && weakerThanPending(result)
    if (holdForStronger) { heldBack = true; heldCounted = true }
    // v18: nor is one weaker than a verified release nobody could count that stands.
    const holdForUncounted = sized.decision === 'accepted' && !holdForStronger && weakerThanUncounted(result)
    // v20: nor is one a proven set-aside release outranks; that release is delivered instead.
    const outranked = healthOverSize && sized.decision === 'accepted' && !holdForStronger && !holdForUncounted
      ? strongerSetAside(healthView(result, availability, poolTrusted)) : null
    const decision = holdForStronger || holdForUncounted || outranked ? 'unproven' : sized.decision
    const attemptReason = holdForStronger ? STRONGER_RELEASE_PENDING : holdForUncounted ? STRONGER_RELEASE_UNCOUNTED
      : outranked ? STRONGER_SET_ASIDE : sized.reason
    attempts.push({ result, inspection, decision, reason: attemptReason, availability, ...(confirmExists ? { existence } : {}),
      ...(sizeVerdict ? { selectedFilesSize: sizeVerdict } : {}), ...(sizeSetAsideMark && refusedForSize ? { sizeSetAside: true } : {}) })
    // A copy whose only doubt is its native-named file (`nativeProvenInspection`) waits for the end of the walk.
    const nativeProven = attemptReason === 'delivery_unproven' && !privateOnly && !deadSwarm ? nativeProvenInspection(rawInspection) : null
    if (nativeProven) nativeHeld.push({ result, inspection: nativeProven, finalAttemptIndex: attempts.length - 1, availability })
    // A non-playable format (DVD-ISO, archive, legacy .rmvb/.divx) that failed ordinary playable verification waits as a last-resort external-player fallback.
    if (!nativeProven && !privateOnly && !deadSwarm && (attemptReason === 'delivery_unproven' || attemptReason === 'contradicted_delivery' || attemptReason === 'delivery_unavailable') && rawInspection?.manifest) {
      const extIns = externalPlayerInspection(result.item, target, rawInspection)
      if (extIns) {
        externalPlayerHeld.push({ result, inspection: extIns, finalAttemptIndex: attempts.length - 1, availability, reason: extIns.externalPlayerReason })
      }
    }
    if (attemptReason === 'private_tracker_only') {
      const record = privatelyAvailableRecord({ item: result.item, pick: result.pick, inspection, target })
      if (record && !privatelyAvailable.some(prior => prior.infoHash === record.infoHash)) privatelyAvailable.push(record)
    }
    // v20: a proven release held for a stronger unsettled one still competes with every later delivery.
    if (healthOverSize && holdForStronger && availability.status === 'measured_live') {
      provenHeld.set(hash, { index: attempts.length - 1, bytes: setAsideDownloadBytes(sizeVerdict, rawInspection?.manifest?.files) })
    }
    // The set-aside release that outranks this delivery is delivered in its place.
    if (outranked) return setAsideDelivery(outranked, STRONGER_SET_ASIDE, null)
    if (holdForUncounted) {
      if (!englishLeadsOnly && heldLeads.length > 0 && result?.item?.fallbackLanguage === true) {
        englishLeadsOnly = true
        uncountedFallbackHeld ??= unknownFallback
        releaseLeads()
        budgetMax = Math.max(budgetMax, inspected + PARENT_LEAD_ATTEMPTS)
        result = null
        inspection = null
        continue
      }
      if (batchHeld) return batchHeldDelivery(null, SEEDED_SINGLE_PENDING)
      const held = weakHeldUnlessHealthier(null)
      if (held) return held
      // Every later pick ranks below this one, so the walk stops and delivers the stronger uncounted release, as the end of the
      // walk would (a stronger proven set-aside release still comes first).
      const proven = provenDelivery(STRONGER_RELEASE_UNCOUNTED, null, { englishOnly: isEnglishResult(unknownFallback?.result) })
      if (proven) return proven
      return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery_availability_unknown', ...unknownFallback, attempts,
        initialResult: firstResult ?? null, terminalResult: null, continuationReason: STRONGER_RELEASE_UNCOUNTED, sizeBandHold, privatelyAvailable }
    }
    if (!sizeOrdersOnly && attemptHoldsSizeBand(result.pick?.sizeFallback, attemptReason, result.pick?.selectedFilesSize?.pending === true)) {
      holdSizeBand = true
      sizeBandHold = 'attempt'
    }
    // v17: a release whose files did not verify can never be delivered, so under `sizeOrdersOnly` it is not set aside: it stays
    // attempted on its file-proof outcome, and never keeps the pool's English pass alive (Kyoukai no Kanata #0: two unproven
    // packs measured over the ceiling kept the RAW / non-English pass, and its only verified release, out of reach).
    if (refusedForSize && !remeasured && (!sizeOrdersOnly || fileVerdict === 'accepted')) {
      // Not excluded: only the oversized fallback may still take it (see v11 above).
      attempted.delete(hash)
      sizeRefused.set(hash, rawInspection)
      if (fileVerdict === 'accepted') sizeRefusedVerified.add(hash)
      // The oversized fallback orders and reports it by what it downloads, not by its listing.
      if (sizeVerdict?.status === 'over_band' && Number.isFinite(sizeVerdict.bytesPerEpisode)) sizeRefusedBytes.set(hash, sizeVerdict.bytesPerEpisode)
      // v16: refused for its size alone (`verified_delivery` before the size verdict, so its swarm counted a seeder).
      if (provenReturn && baseDecision === 'accepted' && availability.status === 'measured_live') {
        sizeRefusedProven.set(hash, { index: attempts.length - 1, bytes: setAsideDownloadBytes(sizeVerdict, rawInspection?.manifest?.files) })
      }
    }
    if (pendingAvailability && !refusedForSize && (!unknownFallback || (unknownFallback.result?.item?.fallbackLanguage === true && !result?.item?.fallbackLanguage))) {
      if (weakerThanPending(result)) {
        heldBack = true
        if (!heldUnknown || (heldUnknown.result?.item?.fallbackLanguage === true && !result?.item?.fallbackLanguage)) {
          heldUnknown = { result, inspection, finalAttemptIndex: attempts.length - 1 }
        }
      } else {
        unknownFallback = { result, inspection, finalAttemptIndex: attempts.length - 1 }
        unknownStands = uncountedStands && await uncountedSwarmStands(result.item,
          [inspection?.seederScrape, result.item?.seederScrape], inspection?.preparedPayload ?? null)
      }
    }
    // A release set aside for its size holds nothing back (before v85 its reason read `over_size_band`, never a transient one), nor
    // (`ledger.unconfirmedHoldsNothing`) one taken although nyaa could not confirm it exists (see `unconfirmedHoldsNothing` above).
    if (sizeOrdersOnly && TRANSIENT_ATTEMPT_REASONS.includes(attemptReason) && !remeasured && !refusedForSize &&
      !(unconfirmedHoldsNothing && existence?.existenceUnconfirmed === true)) {
      const row = pendingRowOf(result)
      pendingStronger.push(row)
      if (loosely(result)) pendingLoose.add(row)
      else if (parentOnly(result)) pendingParent.add(row)
    }
    // Owner rule 44 (`preferSingle`, a switch): a joined file is delivered only when no single-episode copy passes.
    if (decision === 'accepted' && JOINED_FILE_POLICY.preferSingle && (inspection?.verification?.selectedFiles || []).some((/** @type {any} */ file) => file?.joined)) {
      if (!joinedFallback || (joinedFallback.result?.item?.fallbackLanguage === true && !result?.item?.fallbackLanguage)) {
        joinedFallback = { result, inspection, finalAttemptIndex: attempts.length - 1 }
      }
      attempts[attempts.length - 1] = { ...attempts[attempts.length - 1], decision: 'unproven', reason: JOINED_FILE_HELD }
      result = null
      inspection = null
      continue
    }
    if (decision === 'accepted' && !fallbackHeld && heldLeads.length > 0 && result?.item?.fallbackLanguage === true) {
      fallbackHeld = { result, inspection, finalAttemptIndex: attempts.length - 1 }
      englishLeadsOnly = true
      attempts[attempts.length - 1] = { ...attempts[attempts.length - 1], decision: 'unproven', reason: STRONGER_RELEASE_PENDING }
      releaseLeads()
      budgetMax = Math.max(budgetMax, inspected + PARENT_LEAD_ATTEMPTS)
      result = null
      inspection = null
      continue
    }
    if (decision === 'accepted' && healthFloor) {
      const attempt = attempts[attempts.length - 1]
      const counted = attempt.availability?.status === 'measured_live' ? Number(attempt.availability?.seeders) : NaN
      if (!weakHeld && counted >= 1 && counted <= HEALTH_FLOOR_WEAK && !ownLine(result) && await healthierLeft(result, counted)) {
        weakHeld = { result, inspection, finalAttemptIndex: attempts.length - 1, seeders: counted }
        attempts[attempts.length - 1] = { ...attempt, decision: 'unproven', reason: HEALTHIER_COPY_PENDING }
        result = null
        inspection = null
        continue
      }
      // `ledger.floorHoldsUntilHealthy` (the index; top-band-100, 2026-11-12, replay tb100ab2 on 1,655 top-band episodes: 12 rows served
      // a held 1-2 seeder copy with a 10+ copy still untried; The Seven Deadly Sins: Revival of the Commandments, 10 episodes: `[OZR]` 2
      // seeders held for the trusted `[Holomux]` pack with 14, then a `[Chyuu]` single with 2 verified and ended the hold; the pack was
      // never asked, and it verifies). The hold is for a copy with HEALTH_FLOOR_BETTER seeders: a later verified copy that is weak itself
      // (HEALTH_FLOOR_WEAK or fewer, or uncounted) does not end it while such a copy is still untried. The healthier of the two stays
      // held and the walk goes on. A later verified copy with more than HEALTH_FLOOR_WEAK seeders is delivered as before (owner's "good":
      // only 0-2 seeders is nearly dead; no further ranking step, coordinator 2026-11-12).
      if (weakHeld && ledger.floorHoldsUntilHealthy === true && !(counted > HEALTH_FLOOR_WEAK)) {
        const later = { result, inspection, finalAttemptIndex: attempts.length - 1, seeders: counted }
        const laterAllowed = !disallowedReplacement(result?.item, result?.parsed, weakHeld.result, weakHeld.seeders)
        const keep = laterAllowed && counted > weakHeld.seeders ? later : weakHeld
        if (await healthierLeft(keep.result, keep.seeders)) {
          attempts[attempts.length - 1] = { ...attempt, decision: 'unproven', reason: keep === later ? HEALTHIER_COPY_PENDING : STRONGER_SET_ASIDE }
          weakHeld = keep
          result = null
          inspection = null
          continue
        }
      }
      // A later verified copy no healthier than the held one, or disallowed as a replacement for it (untrusted under
      // `trustedNotHeldForUntrusted`, non-curated under `curatedFirstWhenWeak`, or lower resolution under `preferredNotHeldForLower`):
      // the held one, which ranked above it, is delivered.
      if (weakHeld && (!(counted > weakHeld.seeders) || disallowedReplacement(result?.item, result?.parsed, weakHeld.result, weakHeld.seeders))) {
        attempts[attempts.length - 1] = { ...attempt, decision: 'unproven', reason: STRONGER_SET_ASIDE }
        return weakHeldDelivery(null, HEALTHIER_COPY_PENDING)
      }
    }
    if (decision === 'accepted' && seededSingleOverBatch) {
      const attempt = attempts[attempts.length - 1]
      // The owner's "Seeded single episode": a verified trusted batch no listing counted is held while a trusted seeded single is untried.
      if (!batchHeld && unknownSwarmBatch(attempt) && seededSingleLeft()) {
        batchHeld = { result, inspection, finalAttemptIndex: attempts.length - 1 }
        attempts[attempts.length - 1] = { ...attempt, decision: 'unproven', reason: SEEDED_SINGLE_PENDING }
        result = null
        inspection = null
        continue
      }
      // Held: only a seeded single replaces it; any other verified copy gives way to the batch, which ranked above it.
      if (batchHeld && !seededSingle(attempt)) {
        attempts[attempts.length - 1] = { ...attempt, decision: 'unproven', reason: STRONGER_SET_ASIDE }
        return batchHeldDelivery(null, SEEDED_SINGLE_PENDING)
      }
    }
    if (decision === 'accepted') return { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery', result, inspection, attempts, initialResult: firstResult, terminalResult: null, finalAttemptIndex: attempts.length - 1, continuationReason: null, sizeBandHold, privatelyAvailable }
    // Only an inspected manifest teaches us about naming similarity. Missing metadata and a measured dead swarm do not implicate a
    // different torrent's file identity, so those failures retain the ordinary ranking order.
    if (!deadSwarm && !privateOnly && inspection?.manifest && ['ambiguous', 'contradicted'].includes(inspection?.verification?.verdict)) {
      const itemFamily = deliveryAttemptFamily({ ...result.item, parsed: result.parsed })
      if (itemFamily) attemptedFamilies[itemFamily] = (attemptedFamilies[itemFamily] || 0) + 1
      if (itemFamily && contradictedSiblingsLast && inspection.verification.verdict === 'contradicted') contradictedFamilies.add(itemFamily)
      if (!looseProved && loosely(result)) looseProved = true
      else if (!parentProved && !loosely(result) && parentOnly(result)) parentProved = true
    }
    result = null
    inspection = null
  }
  if (inBlindAnthologyPhase) {
    if (preBlindAnthologyBudgetHit || specificOwnBudgetRescue) reason = 'delivery_attempt_limit'
    else if (preBlindAnthologyReason) reason = preBlindAnthologyReason
  } else if (budgetSpent() || specificOwnBudgetRescue) reason = 'delivery_attempt_limit'
  // v17: an unknown-swarm fallback recorded before a stronger release failed transiently is held back too.
  // `ledger.pendingNeverEmpty` (the index; owner 2026-11-12, relayed, on THE iDOLM@STER CINDERELLA GIRLS 2nd Season 12, whose verified
  // copy was dropped for a higher-ranked one with no file list yet: "so like cna you fix this"): it is kept (`heldUnknown`) and
  // delivered at the very end, when nothing else delivers, as v21 does for a counted copy. The walk still says what it waits for.
  if (unknownFallback && weakerThanPending(unknownFallback.result)) { heldBack = true; heldUnknown = unknownFallback; unknownFallback = null }
  // Pass 1: any verified English delivery always wins over any non-English fallback.
  // The verified batch held for a seeded single that never verified is delivered (owner's "Seeded single episode").
  if (batchHeld && isEnglishResult(batchHeld.result)) return batchHeldDelivery(terminalResult, SEEDED_SINGLE_PENDING)
  // The health floor's held copy, unless a proven copy set aside for its size is healthier.
  if (weakHeld && isEnglishResult(weakHeld.result)) {
    const heldWeak = weakHeldUnlessHealthier(terminalResult)
    if (heldWeak) return heldWeak
  }
  const provenEnglish = provenDelivery(reason, terminalResult, { englishOnly: true })
  if (provenEnglish) return provenEnglish
  // Owner rule 44: no single-episode copy passed (a copy nobody could count is no pass), so the joined file held back is delivered, its
  // span attached by the verifier, before an availability-unknown one (parity27 rows 9911, 21728, 1811).
  if (joinedFallback && isEnglishResult(joinedFallback.result)) {
    // A proven copy held back for a stronger one (v21) still comes first: it may be a single-episode copy.
    const heldFirst = bestHeld({ englishOnly: true })
    if (heldFirst) return setAsideDelivery(heldFirst, reason, terminalResult)
    return joinedFallbackDelivery(terminalResult)
  }
  // R160-2: Under `countedBeforeUncounted` (`countedFirst`), a counted live verified release held back for a stronger
  // unsettled one (v21 `bestHeld`) beats an uncounted `unknownFallback` in the same language pass.
  if (countedFirst) {
    const heldEnglishFirst = bestHeld({ englishOnly: true })
    if (heldEnglishFirst) return setAsideDelivery(heldEnglishFirst, reason, terminalResult)
  }
  if (unknownFallback && isEnglishResult(unknownFallback.result)) return { version: VERIFIED_SELECTION_VERSION, ok: true,
    reason: 'verified_delivery_availability_unknown', ...unknownFallback, attempts,
    initialResult: firstResult ?? null, terminalResult, continuationReason: reason, sizeBandHold, privatelyAvailable }
  // v21: nothing else delivers, so the best proven release held back for a stronger one that never settled does.
  const heldEnglish = bestHeld({ englishOnly: true })
  if (heldEnglish) return setAsideDelivery(heldEnglish, reason, terminalResult)
  if (uncountedFallbackHeld && isEnglishResult(uncountedFallbackHeld.result)) return { version: VERIFIED_SELECTION_VERSION, ok: true,
    reason: 'verified_delivery_availability_unknown', ...uncountedFallbackHeld, attempts,
    initialResult: firstResult ?? null, terminalResult, continuationReason: STRONGER_RELEASE_UNCOUNTED, sizeBandHold, privatelyAvailable }
  // Pass 2: non-English fallbacks (only when no verified English delivery exists).
  if (batchHeld) return batchHeldDelivery(terminalResult, SEEDED_SINGLE_PENDING)
  const heldWeak = weakHeldUnlessHealthier(terminalResult)
  if (heldWeak) return heldWeak
  const proven = provenDelivery(reason, terminalResult)
  if (proven) return proven
  if (fallbackHeld) return fallbackHeldDelivery(terminalResult, null)
  if (joinedFallback) {
    const heldFirst = bestHeld()
    if (heldFirst) return setAsideDelivery(heldFirst, reason, terminalResult)
    return joinedFallbackDelivery(terminalResult)
  }
  if (countedFirst) {
    const heldFirst = bestHeld()
    if (heldFirst) return setAsideDelivery(heldFirst, reason, terminalResult)
  }
  if (unknownFallback) return { version: VERIFIED_SELECTION_VERSION, ok: true,
    reason: 'verified_delivery_availability_unknown', ...unknownFallback, attempts,
    initialResult: firstResult ?? null, terminalResult, continuationReason: reason, sizeBandHold, privatelyAvailable }
  const held = bestHeld()
  if (held) return setAsideDelivery(held, reason, terminalResult)
  if (uncountedFallbackHeld) return { version: VERIFIED_SELECTION_VERSION, ok: true,
    reason: 'verified_delivery_availability_unknown', ...uncountedFallbackHeld, attempts,
    initialResult: firstResult ?? null, terminalResult, continuationReason: STRONGER_RELEASE_UNCOUNTED, sizeBandHold, privatelyAvailable }
  // ... and so does the verified copy nobody could count that was held back for one (`pendingNeverEmpty`): a walk that verified a
  // copy never ends with nothing because a stronger one is unsettled. The stronger one's missing part is still asked for, and the
  // episode is judged again when it arrives. Last of all, after Usenet: the walk ends as it would without it and carries the copy
  // (`pendingFallback`), and the caller delivers it only when Usenet certifies nothing either, as it does a native-named copy
  // (`nativeFallback` below). Delivered straight from here the walk ended "delivered, seeders unknown", which hands the Usenet stage
  // its stricter screen: parity27 row 20837 (Ao Haru Ride OVA) lost the post a walk ending "stronger release pending" certifies
  // (`heldUncountedOnly`, held-replay #164) to the uncounted torrent.
  const pendingFallback = ledger.pendingNeverEmpty === true && heldUnknown
    ? { version: VERIFIED_SELECTION_VERSION, ok: true, reason: 'verified_delivery_availability_unknown', ...heldUnknown, attempts,
        initialResult: firstResult ?? null, terminalResult, continuationReason: STRONGER_RELEASE_PENDING, sizeBandHold, privatelyAvailable }
    : null
  // The first copy proven only by its native-named file, a counted swarm before an uncounted one, never one weaker than a release still unsettled: the walk ends as it
  // would without it and carries it (`nativeFallback`), and the caller delivers it only when Usenet certifies nothing either (an English-subbed post beats an old raw rip:
  // Anmitsu Hime 6093/21, Majokko Megu-chan 3388/56 in the rebuild-1109 replay).
  const standingNative = nativeHeld.filter((entry) => !weakerThanPending(entry.result))
  const native = standingNative.find((entry) => entry.availability.status === 'measured_live') ||
    standingNative.find((entry) => ['unmeasured', 'measurement_missing', 'scrape_failed'].includes(entry.availability.status))
  // An episode that comes only in parts (owner R464): a copy refused as one split over several files (`selected_file_part_of_episode`),
  // every other attempt proven unusable or wrong, the walk not stopped on a hold, an outage or the size band: `part_only_episode`,
  // listed as "download manually, not supported". A whole copy found later (another torrent, a Usenet post) still delivers.
  const inParts = (/** @type {any} */ attempt) => (attempt?.inspection?.verification?.conflicts || []).includes('selected_file_part_of_episode') ||
    holdsEpisodeOnlyInParts((attempt?.inspection?.manifest?.files || []).map((/** @type {any} */ file) => file?.path || file?.name || ''),
      Number(target?.nextEpisode), (name) => episodesFromFileName(name, { target }), target?.episodes)
  const partOnly = !heldBack && !existenceOutage && !sizeBandHold && reason !== 'over_size_band' && attempts.length > 0 &&
    attempts.some(inParts) && attempts.every((attempt) => inParts(attempt) || PRIVATE_ONLY_COMPANION_REASONS.includes(String(attempt?.reason)))
  // Downloads found whose files were never read (the inspector's `no_file_list`: the server holds no .torrent of them yet), every other
  // attempt proven unusable or wrong, the walk not stopped on a hold, an outage or the size band: `files_not_read`, so the episode says
  // why nothing was checked (owner p8-8-23, 21 Nov: "figure something out for the sentence").
  const unread = (/** @type {any} */ attempt) => attempt?.reason === 'delivery_unavailable' && attempt?.inspection?.fetchReason === 'no_file_list'
  const nonBlindAttempts = attempts.filter((attempt) => attempt?.result?.item?.blindAnthologyLead !== true)
  const unreadScope = nonBlindAttempts.length ? nonBlindAttempts : attempts
  const filesUnread = !heldBack && !existenceOutage && !sizeBandHold && reason !== 'over_size_band' && reason !== 'delivery_attempt_limit' && unreadScope.some(unread) &&
    unreadScope.every((attempt) => unread(attempt) || PRIVATE_ONLY_COMPANION_REASONS.includes(String(attempt?.reason)))
  const ended = { version: VERIFIED_SELECTION_VERSION, ok: false, reason: heldBack ? STRONGER_RELEASE_PENDING : existenceOutage ? NYAA_EXISTENCE_UNCONFIRMED_REASON : partOnly ? PART_ONLY_EPISODE_REASON : filesUnread ? FILES_NOT_READ_REASON : reason, result: null, inspection: null, attempts,
    initialResult: firstResult ?? null, terminalResult, finalAttemptIndex: null, continuationReason: heldBack ? reason : null, sizeBandHold, privatelyAvailable,
    ...(shownReason && !heldBack && !existenceOutage ? { shownReason } : {}),
    ...(heldBack && !heldCounted && !existenceOutage && ledger.uncountedHoldsNoUsenet === true ? { heldUncountedOnly: true } : {}),
    ...(pendingFallback ? { pendingFallback } : {}) }
  if (native) {
    const at = native.finalAttemptIndex
    const counted = native.availability.status === 'measured_live'
    const nativeAttempts = attempts.slice()
    nativeAttempts[at] = { ...attempts[at], inspection: native.inspection, decision: counted ? 'accepted' : 'unproven', reason: counted ? 'verified_delivery' : 'availability_unproven' }
    return { ...ended, nativeFallback: { version: VERIFIED_SELECTION_VERSION, ok: true, reason: counted ? 'verified_delivery' : 'verified_delivery_availability_unknown', result: native.result,
      inspection: native.inspection, finalAttemptIndex: at, attempts: nativeAttempts, initialResult: firstResult ?? null, terminalResult, continuationReason: ended.reason, sizeBandHold, privatelyAvailable, nativeProven: true } }
  }
  // Last-resort external-player-only fallback (`raw_disc` / `archive` / `legacy_container`):
  // runs ONLY when no playable encode, nativeFallback, or pendingFallback verified and the walk is not paused on a hold/outage.
  if (!pendingFallback && !heldBack && !existenceOutage && ledger?.allowExternalPlayerFallback !== false) {
    const extAttempts = attempts.slice()
    const extAttempted = new Set(attempted)
    if (!externalPlayerHeld.some((entry) => entry.availability?.status === 'measured_live')) {
      const hasUntriedRawDisc = initialPool.some((item) => {
        const h = candidateHash(item)
        return h && !extAttempted.has(h) && isRawDiscImage(item?.title)
      })
      if (hasUntriedRawDisc) {
        const extLedger = { ...ledger, allowExternalPlayerFallback: true, oversizeFallback: true }
        for (let extTry = 0; extTry < MAX_EXTERNAL_PLAYER_ATTEMPTS; extTry++) {
          const remaining = initialPool.filter((item) => {
            const h = candidateHash(item)
            return h && !extAttempted.has(h) && isRawDiscImage(item?.title)
          })
          if (!remaining.length) break
          const extPick = await picker(remaining, target, settings, extLedger)
          if (!extPick?.ok || !extPick.item) break
          const h = candidateHash(extPick.item)
          if (!h || extAttempted.has(h)) break
          extAttempted.add(h)
          let extExistence = null
          if (confirmExists) {
            extExistence = await existenceOf(confirmExists, extPick.item, target)
            if (nyaaExistenceAttemptOutcome(extExistence)) continue
          }
          let extRaw = null
          try {
            extRaw = await inspectCandidate(extPick.item, extPick)
          } catch { continue }
          if (!extRaw?.manifest) continue
          const extReceipt = extRaw?.seederScrape || extPick.item?.seederScrape
          const extAt = availabilityAsOf ? availabilityAsOf(extReceipt) : null
          const extAvail = await seederAvailability(extPick.item, extReceipt, extRaw?.preparedPayload, Number.isFinite(extAt) ? { asOfMs: extAt } : undefined)
          const extPrivate = extRaw?.preparedPayload instanceof Uint8Array && privateTrackerOnly(extRaw.preparedPayload)
          if (extPrivate || extAvail.status === 'measured_zero' || extAvail.status === 'invalid_evidence') continue
          if (extAvail.status !== 'measured_live' && extPick.item?.seeders === 0) continue
          const extIns = externalPlayerInspection(extPick.item, target, extRaw)
          if (!extIns) continue
          const counted = extAvail.status === 'measured_live'
          extAttempts.push({
            result: extPick,
            inspection: extIns,
            decision: counted ? 'accepted' : 'unproven',
            reason: counted ? 'verified_delivery' : 'availability_unproven',
            availability: extAvail,
            ...(confirmExists ? { existence: extExistence } : {})
          })
          externalPlayerHeld.push({
            result: extPick,
            inspection: extIns,
            finalAttemptIndex: extAttempts.length - 1,
            availability: extAvail,
            reason: extIns.externalPlayerReason
          })
          if (counted) break
        }
      }
    }
    const extOrder = (entry) => (entry.availability?.status === 'measured_live' ? 0 : 10) + (EXTERNAL_REASON_PRIORITY[entry.reason] ?? 5)
    const standingExt = externalPlayerHeld
      .filter((entry) => ['measured_live', 'unmeasured', 'measurement_missing', 'scrape_failed'].includes(entry.availability?.status))
      .sort((a, b) => extOrder(a) - extOrder(b))
    const bestExt = standingExt[0] || null
    if (bestExt) {
      const at = bestExt.finalAttemptIndex
      const counted = bestExt.availability.status === 'measured_live'
      if (at < attempts.length) {
        extAttempts[at] = { ...attempts[at], inspection: bestExt.inspection, decision: counted ? 'accepted' : 'unproven', reason: counted ? 'verified_delivery' : 'availability_unproven' }
      }
      return {
        ...ended,
        externalPlayerFallback: {
          version: VERIFIED_SELECTION_VERSION,
          ok: true,
          reason: counted ? 'verified_delivery' : 'verified_delivery_availability_unknown',
          result: bestExt.result,
          inspection: bestExt.inspection,
          finalAttemptIndex: at,
          attempts: extAttempts,
          initialResult: firstResult ?? null,
          terminalResult,
          continuationReason: ended.reason,
          sizeBandHold,
          privatelyAvailable,
          externalPlayerOnly: true,
          externalPlayerReason: bestExt.reason
        }
      }
    }
  }
  return ended
}

/**
 * Deletion safety for an NZB pick (the walk above never attempts NZBs: the Usenet downloader
 * owns their delivery). An Anime Tosho / TsukiHime NZB posts the files of a nyaa torrent, so
 * one whose source listing nyaa deleted is the same, possibly harmful, payload. Before the NZB
 * is handed to SABnzbd / NZBGet its source listing gets the same per-sweep `confirmExists`:
 *
 *   exists / no nyaa source → `ok`, deliver this NZB
 *   deleted (404 / 410)     → refuse it and every pool row naming that listing (its torrent,
 *                             its other NZBs), re-pick from the rest; a torrent re-pick comes
 *                             back `ok` for the caller's verified walk, an NZB is screened again
 *   unconfirmed             → `existence_unconfirmed`: nothing delivered, no re-pick, so the
 *                             oversized tier never opens in its place; the next poll retries
 *
 * Nothing downloads an NZB's files before delivery, so before its existence is asked the file list Anime Tosho catalogues for
 * the torrent it posts (`fetchListedFiles(item)`: `{ infoHash, name, files }` or null) must pass the torrent walk's own
 * delivery check, or, with no such list, its listing must verify the target's episode (`listingRefusal` in pick.js, the gate
 * the picker applies too): an unproven or contradicted NZB is refused (`unread_delivery_unverified`, or the contradiction)
 * and the pick moves on without it.
 *
 * A pick that is not an NZB passes through untouched (the verified walk gates it).
 *
 * Every re-pick here ranks a narrowed pool, so it follows the walk's language rule: unless the
 * full-pool pick (`initialResult`) itself came from the RAW / non-English pass, the oversized
 * tier stays shut in that pass (`fallbackLanguageOversize: false`). A deleted English release
 * leaving the pool must not turn an oversized RAW row into a pick. The caller hands the walk
 * `initialResult` as `fullPoolResult`, so a screen re-pick is never mistaken for the full pool.
 *
 * The listing an NZB's deletion check asks about is its own `sourceNyaaUrl`, else that of the pool's torrent with its hash
 * (`nzbSourceListed`; `sourceListings`, by default `nzbSourceListings(items)`), else the one Anime Tosho's record of that hash names
 * (nyaaExistence.js `nyaaHashLookupApplies`: an unanswered lookup is `existence_unconfirmed`, as for a torrent).
 *
 * v2 (`ledger.usenetFileProof`, nzb-fallback-v2): an NZB is a manifest, and the screen reads it as the walk reads a torrent's. The
 * post's own file list (`fetchNzbManifest(item)`: nzbManifest.js `nzbManifest`, or null; AutoGrab fetches the NZB), else Anime
 * Tosho's file list of the torrent it posts, goes through the walk's inspection (`nzbDeliveryInspection`), which decides the proof
 * and the file selection; the delivery downloads that selection (`item.nzbSelection`), never the whole post. The selection is sized
 * as a torrent pack's (`nzbSelectionSizeVerdict`): above the ceiling the post is refused `over_size_band` but stays in the pool,
 * filed as measured above it, so it is offered again only by the picker's oversized tiers, after every post that fits. A post whose
 * content is only archive parts is proven by the archive set's own name alone, as a single episode's file name would prove it.
 *
 * @param {{ items: any[], target: any, settings: any, initialResult: any, ledger?: any,
 *   confirmExists: (item: any) => Promise<any>, fetchListedFiles?: ((item: any) => Promise<any>) | null, picker?: Function,
 *   sourceListings?: Map<string, string> | null, fetchNzbManifest?: ((item: any) => Promise<any>) | null }} opts
 * @returns {Promise<{ ok: boolean, reason: string | null, result: any, items: any[], attempts: any[], terminalResult: any }>}
 */
export async function screenNzbDelivery ({ items, target, settings, initialResult, ledger = {}, confirmExists, fetchListedFiles = null, picker = pickAcceptableRelease,
  sourceListings = null, fetchNzbManifest = null, unknownSwarm = false, walkSubOnly = false }) {
  if (typeof confirmExists !== 'function') throw new TypeError('confirmExists is required')
  let pool = Array.isArray(items) ? items : []
  const titles = pool.map((item) => item?.title)
  // The nyaa listing each NZB's deletion check asks about (`nzbSourceListed`): its own `sourceNyaaUrl`, else the listing of the
  // pool's torrent with its hash. `screenNzbFallback` hands over the full pool's, since the pool it screens holds NZBs only.
  const listings = sourceListings instanceof Map ? sourceListings : nzbSourceListings(pool)
  const sourced = (/** @type {any} */ item) => nzbSourceListed(item, listings)
  let result = initialResult
  const attempts = []
  const refused = (/** @type {string} */ reason) => ({ ok: false, reason, result: null, items: pool, attempts, terminalResult: null })
  const fullPoolFallbackLanguage = !!(initialResult?.ok && initialResult.item?.fallbackLanguage)
  // The one re-pick ledger the walk and the report's replay build (`repickLedger`), for a narrowed pool.
  const narrowedLedger = repickLedger(ledger, { narrowed: true, fullPoolFallbackLanguage, autoGrabSize: settings?.autoGrabSize })
  // v2 (`usenetFileProof`): the post's files decide, as a torrent's do in the walk (see `nzbDeliveryInspection`). A post refused for
  // the size of its selection stays in the pool, filed as measured above the ceiling, so only the oversized tiers can still take it.
  const fileProof = ledger?.usenetFileProof === true
  /** @type {Map<string, any>} the manifest read for each post (`sizeMeasureKey`), so a re-pick never fetches it again */
  const manifests = new Map()
  /** @type {Map<string, number | null>} posts refused for their selection's size: measured bytes per episode */
  const sizeRefused = new Map()
  /** @type {Set<string>} of those, the ones whose files verified */
  const sizeRefusedVerified = new Set()
  const repick = () => picker(pool, target, settings, !sizeRefused.size ? narrowedLedger
    : repickLedger(ledger, { narrowed: true, fullPoolFallbackLanguage, autoGrabSize: settings?.autoGrabSize, overBand: sizeRefused.keys(),
      overBandVerified: sizeRefusedVerified,
      overBandBytes: new Map([...sizeRefused].filter(([, bytes]) => Number.isFinite(bytes))) }))
  // `ledger.nzbFileProvenFirst` (round 21, parity27 98104 Chou Yuu Sekai): a post that passes only by its listing (no file list read)
  // waits while a post whose files could prove the episode is left; the certification refuses a listing-only delivery
  // (`usenet_files_unproven`). The first held one is delivered when none of the rest is.
  const filesFirst = fileProof && ledger?.nzbFileProvenFirst === true
  /** @type {any} */
  let listingHeld = null
  // A post whose files only the native last resort proves (`nzbNativeProvenFiles`) waits, as such a torrent waits for the end of the
  // walk; it is delivered when no other post is, before a post proven by its listing alone (which the certification refuses).
  /** @type {any} */
  let nativeHeld = null
  /** @type {any} */
  let unvouchedHeld = null
  const heldOr = (/** @type {any} */ failure, { allowUnvouched = true } = {}) => {
    const held = nativeHeld || (allowUnvouched ? unvouchedHeld : null) || listingHeld
    if (!held) return failure
    attempts.push({ ...held.attempt, decision: 'accepted', reason: 'nzb_delivery' })
    return { ok: true, reason: null, result: held.result, items: pool, attempts, terminalResult: null }
  }
  while (result?.ok && result.item?.kind === 'nzb') {
    if (attempts.length >= MAX_DELIVERY_ATTEMPTS) {
      return heldOr(refused('delivery_attempt_limit'))
    }
    // Nothing downloads an NZB's files before delivery: Anime Tosho's file list of the torrent it posts must prove the target, or
    // without one its listing (`listingRefusal`), each read with its group's rows of the listing the pick ranked, as the torrent walk
    // reads them (`listedCandidate`); a refused one alone leaves the pool and the pick moves on. Under v2 the NZB's own manifest
    // (`fetchNzbManifest`) is read first.
    const row = result.item
    const key = sizeMeasureKey(row)
    if (fileProof && fetchNzbManifest && !manifests.has(key)) {
      manifests.set(key, await Promise.resolve().then(() => fetchNzbManifest(row)).catch(() => null) || null)
    }
    // An NZB that arrived and holds nothing a downloader could use (`unusableNzbManifest`) is read as no manifest, as before, unless
    // `ledger.nzbUnusableRefused`: then the post is not delivered on Anime Tosho's file list (`nzbDeliveryInspection`).
    const read = fileProof ? manifests.get(key) || null : null
    const manifest = read?.unusable && ledger?.nzbUnusableRefused !== true ? null : read
    const listedFiles = !manifest && !row.listedFiles && await Promise.resolve().then(() => fetchListedFiles?.(row)).catch(() => null)
    result = { ...result, item: listedCandidate(listedFiles ? { ...row, listedFiles } : row, titles) }
    const matchedEpisode = result.pick?.winner?.matchedEpisode
    const files = fileProof ? nzbDeliveryInspection(result.item, target, { matchedEpisode, manifest }) : undefined
    // An indexer's post (ameNZB, aniNZB) has no Anime Tosho file list to fall back on: its own NZB's files prove it, or nothing does.
    const filesVerdict = files?.verdict ?? (isUsenetIndexer(row.host) ? 'unproven' : null)
    let refusal = listingRefusal(result.item, target, { matchedEpisode, ...(fileProof ? { filesVerdict } : {}) })
    // Refused only for its files, and the native last resort proves them: held (the first such post), never delivered before a post
    // proven outright. Its listing is read again with the proof, so a contradiction still refuses it; a deleted source does too.
    const native = refusal && !nativeHeld ? nzbNativeProvenFiles(files) : null
    if (native && !listingRefusal(result.item, target, { matchedEpisode, filesVerdict: 'accepted' })) {
      const nativeSize = nzbSelectionSizeVerdict(result.pick?.selectedFilesSize, native)
      const nativeSized = nativeSize ? applySelectedFilesSize('accepted', 'nzb_delivery', nativeSize, ledger?.sizeOrdersOnly !== true, false) : null
      const nativeExistence = nativeSized?.sizeRefused ? null : await existenceOf(confirmExists, sourced(result.item))
      if (!nativeSized?.sizeRefused && !nyaaExistenceAttemptOutcome(nativeExistence)) {
        const heldResult = { ...result, item: { ...result.item, nzbSelection: nzbSelectionOf(native) } }
        const heldAttempt = { result: heldResult, decision: 'accepted', reason: 'nzb_delivery', existence: nativeExistence, files: nzbFilesRecord(native),
          ...(nativeSize ? { selectedFilesSize: nativeSize } : {}) }
        attempts.push({ ...heldAttempt, decision: 'unproven', reason: NZB_NATIVE_HELD })
        nativeHeld = { result: heldResult, attempt: heldAttempt }
        pool = pool.filter(item => item !== row)
        if (!pool.length) return heldOr(null)
        result = await repick()
        continue
      }
    }
    // The selection a proven post downloads, measured as the walk measures a pack's (`selectedFilesSizeVerdict`).
    const sizeVerdict = files && !refusal ? nzbSelectionSizeVerdict(result.pick?.selectedFilesSize, files) : null
    // Under `sizeOrdersOnly` a selection nobody could measure keeps the post's own outcome, as in the walk.
    // v85 (`sizeSetAsideMark`): a post set aside for its size reads `unproven` / `size_set_aside` and carries the mark.
    const sizeSetAsideMark = ledger?.sizeOrdersOnly === true && ledger?.sizeSetAsideMark === true
    const sized = sizeVerdict ? applySelectedFilesSize('accepted', 'nzb_delivery', sizeVerdict, ledger?.sizeOrdersOnly !== true, sizeSetAsideMark) : null
    if (sized?.sizeRefused) {
      // Never excluded for size: a post measured above the ceiling once is offered again only by the oversized tiers.
      if (sizeRefused.has(key)) refusal = 'repeated_candidate'
      else {
        attempts.push({ result, decision: sized.decision, reason: sized.reason, existence: null, files: nzbFilesRecord(files), selectedFilesSize: sizeVerdict,
          ...(sizeSetAsideMark ? { sizeSetAside: true } : {}) })
        sizeRefused.set(key, sizeVerdict.status === 'over_band' ? sizeVerdict.bytesPerEpisode ?? null : null)
        if (files.verdict === 'accepted') sizeRefusedVerified.add(key)
        result = await repick()
        continue
      }
    }
    const existence = refusal ? null : await existenceOf(confirmExists, sourced(result.item))
    const gate = refusal ? { decision: 'rejected', reason: refusal } : nyaaExistenceAttemptOutcome(existence)
    if (!refusal && files?.verdict === 'accepted') result = { ...result, item: { ...result.item, nzbSelection: nzbSelectionOf(files) } }
    const attempt = { result, decision: gate?.decision || 'accepted', reason: gate?.reason || 'nzb_delivery', existence,
      ...(files ? { files: nzbFilesRecord(files) } : {}), ...(sizeVerdict ? { selectedFilesSize: sizeVerdict } : {}) }
    if (!gate && filesFirst && !files && (pool.length > 1 || listingHeld)) {
      // Passed by its listing alone: held while other posts are left, and the screen moves on; the last one left, with an earlier
      // one held, ends on the earlier (the picker's order among listing-only posts).
      attempts.push({ ...attempt, decision: 'unproven', reason: NZB_LISTING_ONLY_HELD })
      if (!listingHeld) listingHeld = { result, attempt }
      pool = pool.filter(item => item !== row)
      if (!pool.length) return heldOr(null)
      result = await repick()
      continue
    }
    if (!gate && unknownSwarm && filesFirst && (pool.length > 1 || unvouchedHeld)) {
      const dubOverSub = walkSubOnly && isDubOnlyRelease(String(result.item?.title || ''), result.parsed || null)
      const vouched = files?.verdict === 'accepted' && !!result.item?.nzbSelection &&
        (result.item.trusted === true || (existence?.verdict === 'exists' && existence?.existenceUnconfirmed !== true))
      if (!vouched || dubOverSub) {
        // After an unmeasured torrent, a post that cannot replace it (unvouched: untrusted without a confirmed Nyaa listing,
        // or dub-only over a subbed torrent) waits while another post in the pool can still prove and vouch for the episode.
        attempts.push({ ...attempt, decision: 'unproven', reason: dubOverSub ? NZB_DUB_OVER_SUB_REASON : NZB_NOT_FILE_PROVEN_REASON })
        if (!unvouchedHeld) unvouchedHeld = { result, attempt }
        pool = pool.filter(item => item !== row)
        if (!pool.length) return heldOr(null)
        result = await repick()
        continue
      }
    }
    attempts.push(attempt)
    if (!gate) return { ok: true, reason: null, result, items: pool, attempts, terminalResult: null }
    if (gate.reason === NYAA_EXISTENCE_UNCONFIRMED_REASON) {
      return heldOr(refused(NYAA_EXISTENCE_UNCONFIRMED_REASON), { allowUnvouched: false })
    }
    const deleted = !refusal && nyaaExistenceIdentity(sourced(row))?.viewUrl
    const before = pool.length
    pool = pool.filter(item => item !== row && (!deleted || nyaaExistenceIdentity(sourced(item))?.viewUrl !== deleted))
    // A screen ending on a listing refusal ends for that reason, not a deletion.
    if (pool.length === before) return heldOr(refused(refusal || 'repeated_candidate'))
    if (!pool.length) return heldOr(refused(refusal || 'candidate_pool_exhausted'))
    result = await repick()
  }
  if (!result?.ok || !result.item) {
    const last = attempts.at(-1)
    // A screen whose last post was set aside for its size ends as it did before v85 (`over_size_band`, worded by reasons.js as
    // nothing provable left, never as size), so its fallback endings replay unchanged.
    return heldOr({ ok: false, reason: !attempts.length ? (result?.reason || 'no_acceptable_release') : last.existence ? 'candidate_pool_exhausted'
      : last.sizeSetAside ? 'over_size_band' : last.reason,
      result: null, items: pool, attempts, terminalResult: result ?? null })
  }
  return { ok: true, reason: null, result, items: pool, attempts, terminalResult: null }
}

/**
 * The delivery check of a Usenet post by its files (the NZB screen's v2), or null when no file list can be read:
 *   - the NZB's own manifest (`manifest`, nzbManifest.js) when the caller read it, else Anime Tosho's file list of the torrent the
 *     post mirrors (`listedFilesManifest`): the walk's inspection of those files (`nzbFilesInspection`) decides the verdict and the
 *     selection, exactly as for an inspected torrent;
 *   - a post whose content is only archive parts (`manifest.archive`) hides its file names: only the set's own name can prove it,
 *     read as a single episode's file name (`listingVerified` with `single`), and it downloads whole. An obfuscated or batch-named
 *     set stays unproven, and so does one part of a set (`archive.complete === false`, nzbManifest.js `archiveSetComplete`): an
 *     indexer listing each posted file as its own release answers a fragment no downloader can extract;
 *   - an NZB that arrived and holds nothing a downloader could use (`manifest.unusable`, nzbManifest.js `unusableNzbManifest`; the
 *     screen hands it over only under `ledger.nzbUnusableRefused`) proves nothing, and Anime Tosho's file list is not read in its
 *     place: that list is the torrent's, and this post holds none of its files (Anime Tosho's NZB 155585, cut off inside its one
 *     video file, was delivered on the list, held-replay 2026-11-12).
 * @param {any} item
 * @param {any} target
 * @param {{ matchedEpisode?: any, manifest?: any }} [opts]
 * @returns {null | { source: 'nzb' | 'listed' | 'archive', verdict: string, inspection: any, manifest: any }}
 */
export function nzbDeliveryInspection (item, target, { matchedEpisode = item?.matchedEpisode, manifest = null } = {}) {
  if (manifest?.archive) {
    const proven = manifest.archive.complete !== false && !!manifest.archive.name &&
      listingVerified({ ...item, title: manifest.archive.name, isBatch: false }, target, true)
    return { source: 'archive', verdict: proven ? 'accepted' : 'unproven', inspection: null, manifest }
  }
  if (manifest?.unusable) return { source: 'nzb', verdict: 'unproven', inspection: null, manifest }
  const own = manifest?.files?.length ? manifest : null
  const files = own || listedFilesManifest(item)
  if (!files) return null
  const { verdict, inspection } = nzbFilesInspection(item, target, files, matchedEpisode)
  return { source: own ? 'nzb' : 'listed', verdict, inspection, manifest: own }
}

/**
 * The selected-files size verdict of a proven post (`nzbDeliveryInspection`) against the pick's `selectedFilesSize` policy, as the walk
 * measures a torrent pack's (`selectedFilesSizeVerdict`); an archive set is its whole size. null without a policy.
 * @param {any} policy
 * @param {any} files
 */
export function nzbSelectionSizeVerdict (policy, files) {
  if (!policy || typeof policy !== 'object' || !files) return null
  if (files.source !== 'archive') return selectedFilesSizeVerdict(policy, inspectionFileSelection(files.inspection))
  const bytes = Number(files.manifest?.archive?.bytes)
  const want = SIZE_BAND_NAMES.indexOf(policy.ceiling)
  if (want < 0 || !(bytes > 0)) return { status: 'unmeasured', pending: policy.pending === true }
  const band = sizeBand(bytes, policy.episodeMinutes, policy.units)
  const index = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (band))
  return { status: index >= 0 && index <= want ? 'in_band' : 'over_band', pending: policy.pending === true, bytes, alwaysDownloadedBytes: 0,
    episodesDelivered: 1, bytesPerEpisode: bytes, band }
}

/**
 * What a delivery of a proven post downloads (`item.nzbSelection`): the leaf names of the selected files, which the downloader maps
 * onto the NZB it fetches (nzbManifest.js `nzbSelectionByNames`), or the whole archive set.
 * @param {any} files `nzbDeliveryInspection`
 */
function nzbSelectionOf (files) {
  if (files.source === 'archive') return { source: 'archive', files: [], archive: true }
  const paths = files.inspection.manifest.files
  return { source: files.source, archive: false,
    files: files.inspection.deliverySelectedFileIndexes.map((/** @type {number} */ index) => String(paths[index]?.path || '').split('/').at(-1)) }
}

/** The screen's record of a post's file check: where the files came from, the verdict, the selected paths and per-file metadata (including joined spans). */
function nzbFilesRecord (files) {
  const paths = files.inspection?.manifest?.files || []
  const indexes = files.source === 'archive' ? [] : (files.inspection?.deliverySelectedFileIndexes || []).filter((/** @type {number} */ index) => Number.isSafeInteger(index))
  const joinedByIndex = new Map((files.inspection?.verification?.selectedFiles || [])
    .filter((/** @type {any} */ f) => f?.joined).map((/** @type {any} */ f) => [f.index, f.joined]))
  return { source: files.source, verdict: files.verdict, ...(files.nativeProven ? { nativeProven: true } : {}),
    selected: files.source === 'archive' ? [String(files.manifest?.archive?.name || '')]
      : indexes.map((/** @type {number} */ index) => String(paths[index]?.path || '')),
    selectedFiles: indexes.map((/** @type {number} */ index) => {
      const joined = joinedByIndex.get(index)
      return { index, path: paths[index]?.path ?? null, ...(joined ? { joined: { ...joined } } : {}) }
    }) }
}

/** Torrent-walk endings an NZB of the pool may still answer: the walk ran out of torrents it could deliver. */
const NZB_FALLBACK_ENDINGS = Object.freeze(['no_seeders', 'candidate_pool_exhausted', 'no_valid_candidates', 'delivery_attempt_limit',
  'no_acceptable_release', 'no_verified_release', 'repeated_candidate_hash', 'over_size_band', PART_ONLY_EPISODE_REASON, FILES_NOT_READ_REASON])
/** Walk outcomes that prove a torrent's files wrong or unsafe, or its listing deleted: an NZB posting it is no copy either. */
const NZB_FALLBACK_DISQUALIFYING = Object.freeze(['contradicted_delivery', 'unsafe_torrent', NYAA_DELETED_REASON, 'not_trusted'])
/** The walk's delivery of a verified torrent no tracker or peer could count (`unknownFallback` above). */
export const AVAILABILITY_UNKNOWN_REASON = 'verified_delivery_availability_unknown'
/** An unmeasured-swarm screen (`unknownSwarmUsenet`) whose post was not proven by its own files: the torrent stays the delivery. */
export const NZB_NOT_FILE_PROVEN_REASON = 'nzb_not_file_proven'
/**
 * Owner 2026-11-06 ("Prefer subbed", row 113864): a dub-only post never replaces an unmeasured torrent that is not dub-only for a viewer
 * who wants the original audio (`settings.audioLanguage`, Japanese by default, as the `dubOnly` score reads it): the torrent stays the
 * delivery. `[PrinceOtaku] Special 7 ... [English Dub]` over `[BakedFish] ... Tokunana - OVA [720p][AAC].mp4`.
 */
export const NZB_DUB_OVER_SUB_REASON = 'nzb_dub_over_sub'

/**
 * Whether a walk's ending lets Usenet answer at all (`screenNzbFallback`'s gate, whatever the pool holds): it ran out of deliverable
 * torrents, or (`unknownSwarmUsenet`) delivered one nobody could count.
 * @param {any} walk
 * @param {any} [ledger]
 */
export function nzbFallbackApplies (walk, ledger = {}) {
  const unknownSwarm = ledger?.unknownSwarmUsenet === true && ledger?.usenetFileProof === true && walk?.ok === true &&
    walk.reason === AVAILABILITY_UNKNOWN_REASON
  // A walk that held back only copies nobody could count (`heldUncountedOnly`, see `uncountedHoldsNoUsenet` in selectVerifiedRelease).
  const uncountedHold = ledger?.uncountedHoldsNoUsenet === true && walk?.ok === false && walk.reason === STRONGER_RELEASE_PENDING &&
    walk.heldUncountedOnly === true
  if (!walk || (!unknownSwarm && !uncountedHold && (walk.ok !== false || !NZB_FALLBACK_ENDINGS.includes(String(walk.reason))))) return false
  // Held by an in-band torrent the walk tried and could not rule out: the next poll may still deliver it. Through v1 a walk the
  // size preference ended without any hold stayed out too; under `usenetFileProof` no torrent worked there, and a post is sized and
  // ranked by its own files, so only the attempt's hold keeps Usenet out.
  return !(walk.reason === 'over_size_band' && (ledger?.usenetFileProof === true ? walk.sizeBandHold === 'attempt' : walk.sizeBandHold !== 'undeliverable'))
}

/**
 * After a torrent walk that delivered nothing, screen the pool's NZB rows as the first pick's screen would (`screenNzbDelivery`):
 * a dead or unproven swarm says nothing about the Usenet post of the same files, which Anime Tosho's file list must prove. Only a walk
 * that ran out of deliverable torrents falls back (never one waiting on nyaa or on an in-band torrent still pending), and an NZB
 * posting a torrent the walk proved wrong, unsafe or deleted stays out. Returns the screen's result, or null when nothing applies.
 *
 * `ledger.unknownSwarmUsenet` (owner rule I3, 2026-10-31: a delivery whose seeders nobody measured is no pass, route it to Usenet):
 * a walk that delivers a verified torrent no tracker or peer could count (`verified_delivery_availability_unknown`) is screened too,
 * with that torrent's hash first among the Anime Tosho lookups. Only a post proven by its own files (`usenetFileProof`, the
 * accepted attempt's `files.verdict`) and trusted (its tracker's mark, or nyaa confirming its listing) replaces the torrent; anything
 * else ends `nzb_not_file_proven` (or the screen's own ending) with `ok: false`, and the caller delivers the torrent as before.
 *
 * @param {{ walk: any, items: any[], target: any, settings: any, ledger?: any, confirmExists: Function, fetchListedFiles?: Function | null,
 *   fullPoolResult?: any, picker?: Function, fetchNzbManifest?: Function | null }} opts
 */
export async function screenNzbFallback ({ walk, items, target, settings, ledger = {}, confirmExists, fetchListedFiles = null, fullPoolResult = null,
  picker = pickAcceptableRelease, deadHashes = [], lookupHash = null, fetchNzbManifest = null }) {
  if (!nzbFallbackApplies(walk, ledger)) return null
  const unknownSwarm = ledger?.unknownSwarmUsenet === true && ledger?.usenetFileProof === true && walk?.ok === true &&
    walk.reason === AVAILABILITY_UNKNOWN_REASON
  const disqualified = new Set((walk.attempts || []).filter((attempt) => NZB_FALLBACK_DISQUALIFYING.includes(String(attempt?.reason)))
    .map((attempt) => String(attempt.result?.item?.infoHash || '').toLowerCase()).filter(Boolean))
  // v2: the NZBs Anime Tosho posted of the dead torrents the pool holds none of (`deadHashNzbRows`), screened like the pool's own. A
  // screen that asked about any keeps its result, even an empty one: those answers are part of what it decided on.
  // An indexer's NZB of a dead torrent carries no file list of its own: it may join only a screen that reads the NZB's files.
  const ownManifest = ledger?.usenetFileProof === true && typeof fetchNzbManifest === 'function'
  // The unmeasured torrent's own post is the likeliest copy of the same files: asked first.
  const unmeasured = unknownSwarm ? String(walk.result?.item?.infoHash || '').toLowerCase() : ''
  const asked = [...new Set([...(/^[a-f\d]{40}$/.test(unmeasured) ? [unmeasured] : []), ...deadTorrentHashes(deadHashes, walk.attempts)])]
  const lookup = typeof lookupHash === 'function'
    ? await deadHashNzbRows(items, asked.filter((hash) => !disqualified.has(hash)), lookupHash, { ownManifest })
    : { asked: 0, rows: [] }
  const added = lookup.rows
  const ended = (/** @type {string} */ reason, /** @type {any} */ terminalResult = null) => lookup.asked
    ? { ok: false, reason, result: null, items: [], attempts: [], terminalResult, added }
    : null
  const pool = [...(Array.isArray(items) ? items : []), ...added]
  const nzbs = pool.filter((item) => item?.kind === 'nzb' &&
    !disqualified.has(String(item.infoHash || '').toLowerCase()))
  if (!nzbs.length) return ended('no_acceptable_release')
  const fullPoolFallbackLanguage = !!(fullPoolResult?.ok && fullPoolResult.item?.fallbackLanguage)
  const initialResult = await picker(nzbs, target, settings,
    repickLedger(ledger, { narrowed: true, fullPoolFallbackLanguage, autoGrabSize: settings?.autoGrabSize }))
  if (!initialResult?.ok || initialResult.item?.kind !== 'nzb') return ended(initialResult?.reason || 'no_acceptable_release', initialResult ?? null)
  const walkSubOnly = unknownSwarm && String(settings?.audioLanguage || 'jpn') === 'jpn' &&
    !isDubOnlyRelease(String(walk.result?.item?.title || ''), walk.result?.parsed || null)
  // The screened pool holds NZBs only; their torrents' nyaa listings come from the whole pool.
  const screen = await screenNzbDelivery({ items: nzbs, target, settings, initialResult, ledger, confirmExists, fetchListedFiles, picker,
    sourceListings: nzbSourceListings(pool), fetchNzbManifest, unknownSwarm, walkSubOnly })
  // An unmeasured torrent is replaced only by a post its own files prove; otherwise it stays the delivery.
  // A dub-only post never replaces a torrent that is not one, for a viewer who wants the original audio (owner: "Prefer subbed").
  const dubOverSub = unknownSwarm && screen.ok && String(settings?.audioLanguage || 'jpn') === 'jpn' &&
    isDubOnlyRelease(String(screen.result?.item?.title || ''), screen.result?.parsed || null) &&
    !isDubOnlyRelease(String(walk.result?.item?.title || ''), walk.result?.parsed || null)
  const kept = unknownSwarm && screen.ok && (!nzbFileProven(screen) || dubOverSub)
    ? { ...screen, ok: false, reason: dubOverSub ? NZB_DUB_OVER_SUB_REASON : NZB_NOT_FILE_PROVEN_REASON, result: null, terminalResult: null }
    : screen
  return lookup.asked ? { ...kept, added } : kept
}

/**
 * Whether a screen's delivery may replace a verified torrent: a post its own files (or Anime Tosho's list of them) proved, in the
 * accepted last attempt, and trusted as that torrent is: marked trusted by its tracker, or its nyaa listing confirmed to exist (the
 * listing rule, listedTrust.js). An untrusted post nobody vouched for never replaces a delivery (Kamen no Maid Guy, 3616, replay
 * 2026-11-01: an Anime Tosho post with no confirmed listing displaced a verified torrent).
 */
function nzbFileProven (screen) {
  const last = screen?.attempts?.at(-1)
  const item = screen?.result?.item
  return !!screen?.ok && item?.kind === 'nzb' && last?.decision === 'accepted' && last.files?.verdict === 'accepted' &&
    !!item.nzbSelection && (item.trusted === true || last.existence?.verdict === 'exists')
}

/**
 * The dead torrents a fallback asks Anime Tosho about, in order, once each: the pick's `no_seeders` skips (rows it accepted and found
 * dead), then the walk's `dead_swarm` attempts.
 * @param {any[]} skips
 * @param {any[]} [attempts] the walk's attempts (its own, or the `usenetFallbackWalk` view)
 * @returns {string[]}
 */
export function deadTorrentHashes (skips, attempts = []) {
  const hashes = [
    ...(Array.isArray(skips) ? skips : []).filter((skip) => skip?.reason === 'no_seeders').map((skip) => skip.hash),
    ...(Array.isArray(attempts) ? attempts : []).filter((attempt) => attempt?.reason === 'dead_swarm')
      .map((attempt) => attempt.result?.item?.infoHash ?? attempt.infoHash)
  ].map((hash) => String(hash || '').toLowerCase()).filter((hash) => /^[a-f\d]{40}$/.test(hash))
  return [...new Set(hashes)]
}

/**
 * The NZB rows of dead torrents a pool lacks. A torrent found only on nyaa never brings the NZB Anime Tosho posted of its files into
 * the pool, so for each dead hash (`deadTorrentHashes`) with no NZB row, up to MAX_DEAD_HASH_NZB_LOOKUPS, Anime Tosho's exact-hash
 * record is asked (`lookupHash(hash)`: the mapped row, the request `toshoByHash` makes). One bound to that hash, carrying an NZB and the
 * torrent's file list, becomes its NZB row (`nzbVariant`). Nothing here delivers: the screen still proves, deletion-checks and trusts
 * each row as it does the pool's own NZBs.
 *
 * `lookupHash` may also answer an indexer's NZB of the torrent (ameNZB / aniNZB `info_hash=`, usenetIndexers.js `indexerHashRows`):
 * already an NZB row, stating that hash, with no file list. It is kept only with `ownManifest` (the screen reads the NZB's own files,
 * `usenetFileProof`), which then proves it or refuses it (`screenNzbDelivery`).
 * @param {any[]} items
 * @param {string[]} hashes
 * @param {(hash: string) => Promise<any>} lookupHash
 * @param {{ ownManifest?: boolean }} [opts]
 * @returns {Promise<{ asked: number, rows: any[] }>}
 */
export async function deadHashNzbRows (items, hashes, lookupHash, { ownManifest = false } = {}) {
  const covered = new Set((Array.isArray(items) ? items : []).filter((item) => item?.kind === 'nzb')
    .map((item) => String(item.infoHash || '').toLowerCase()))
  const asked = hashes.filter((hash) => !covered.has(hash)).slice(0, MAX_DEAD_HASH_NZB_LOOKUPS)
  const rows = []
  for (const hash of asked) {
    const row = await Promise.resolve().then(() => lookupHash(hash)).catch(() => null)
    if (!row?.nzbUrl || String(row.infoHash || '').toLowerCase() !== hash) continue
    if (row.kind === 'nzb' && isUsenetIndexer(row.host)) {
      if (ownManifest) rows.push(row)
      continue
    }
    if (row.listedFiles?.infoHash !== hash) continue
    rows.push(nzbVariant(row))
  }
  return { asked: asked.length, rows }
}

/**
 * The nyaa listing of every torrent in `items`, by v1 info hash: the listing an NZB of the same hash posts the files of. An Anime
 * Tosho NZB carries that listing itself (`sourceNyaaUrl`, `withNzbVariants`) only when Anime Tosho's own row named it; the same
 * hash merged from a nyaa row names it all the same.
 *
 * @param {any[]} items
 * @returns {Map<string, string>}
 */
export function nzbSourceListings (items) {
  /** @type {Map<string, string>} */
  const listings = new Map()
  for (const item of Array.isArray(items) ? items : []) {
    const hash = deliverableHash(item)
    const viewUrl = hash && nyaaExistenceIdentity(item)?.viewUrl
    if (viewUrl && !listings.has(hash)) listings.set(hash, viewUrl)
  }
  return listings
}

/**
 * Deletion safety for an NZB as strict as for its torrent: an NZB whose own row names no nyaa listing (`sourceNyaaUrl`) is checked
 * against the listing of the pool's torrent with its hash, which posts the same files (a torrent nyaa deleted can be malware, and so
 * is every Usenet post of it). Without either it has no nyaa identity, like a torrent from another tracker. Returns the row itself, or
 * a copy carrying that listing; the copy is only ever read by the deletion check.
 *
 * @param {any} item
 * @param {Map<string, string>} listings `nzbSourceListings` of the pool
 */
export function nzbSourceListed (item, listings) {
  if (item?.kind !== 'nzb' || item.sourceNyaaUrl) return item
  const viewUrl = listings?.get(candidateHash(item) || '')
  return viewUrl ? { ...item, sourceNyaaUrl: viewUrl } : item
}
