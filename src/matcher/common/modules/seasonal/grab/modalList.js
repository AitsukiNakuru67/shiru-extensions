/**
 * The torrent modal's list: the extension rows of one episode parsed, deduped, ranked and cut into the modal's sections.
 *
 * It lived in TorrentResults.svelte's module script, where nothing outside the app could reach it. It is its own module so the
 * web search (`web/`, owner 2026-11-02: "a web version of the same search engine shiru uses - no drift - used from the same
 * codebase") lists an episode with this very code. The modal passes its `settings.seasonal`; the web passes its own copy of the
 * same settings (same defaults, `seasonal/defaults.js`). `scripts/web-search-drift-selftest.mjs` fails if the web build carries a
 * copy of this or any other ranking module.
 */
import { scoreReleaseQuality } from './releaseQuality.js'
import { aliveRank, totalReleaseScore } from './rankCandidates.js'
import { enrichResultScores, sortEngineFromSettings } from './sortEngine.js'
import { arrangeLadder, crownBestRelease, dedupeByIdentity, episodeMinutesForSize } from './variety.js'
import { compareModalCandidates } from './modalCompare.js'
import { relaxResolution, hideSupersededRevisions, splitUnconfirmedCopies, releaseCopyKey, modalPackSpan, splitUnmeasuredProven, splitUsenetRows, readSeederChecks, applySeederCheck, mergeSeederChecks, meritRankContext, leadRecommended, resolutionRung } from './modalView.js'
import { releaseIndexClient } from './releaseIndexClient.js'
import { STALE_REASON } from './possiblyInaccurate.js'
import { lastGroupFor, lastLineFor } from './groupAffinity.js'
import { windowHdSource } from './hdSource.js'
import { anitomyscript } from '@/modules/anime/anitomyParse.js'
import { applyInferredReleaseGroup, isWeakReleaseGroup } from '@/modules/anime/anitomyGroup.js'
import { cleanFileName } from '@/modules/anime/cleanFileName.js'
import { dedupeResults } from '@/modules/extensions/resultDedupe.js'

/** @typedef {import('../../../../extensions').TorrentResult} Result */

/**
 * Extension results that name the same release, merged (`resultDedupe.js`), keyed by the cleaned name.
 * @param {Result[]} entries
 */
export function dedupe (entries) {
  return dedupeResults(entries, (title) => cleanFileName(title))
}

/**
 * A source's rows as the modal receives them (the extension handler's step): deduped, each parsed by Anitomy with the group
 * re-read from the name (unbracketed groups such as VARYG).
 * @param {Result[]} results
 */
export async function parseSourceResults (results) {
  const deduped = dedupe(results)
  if (!deduped.length) return []
  const parseObjects = await anitomyscript(deduped.map(r => r.title))
  deduped.forEach((r, i) => {
    r.parseObject = parseObjects[i]
    // Belt-and-suspenders: re-apply from torrent title (unbracketed groups like VARYG).
    applyInferredReleaseGroup(r.parseObject, r.title)
  })
  return deduped
}

/**
 * The two group signals, kept apart for *ranking*.
 *
 * The comparator places SeaDex between them: a group the user actually took outranks a
 * curated pick, a group merely pinned in Fix the search does not. And only the taken one
 * may fill the ladder's "recently selected" section. The cards still blend them for the
 * PINNED / LAST USED badge, which is a different question.
 * @param {number} [mediaId]
 */
export function rankGroupsFor (mediaId, seasonal) {
  return {
    lastPlayedGroup: lastGroupFor(mediaId)?.group || '',
    // The rest of the line it was taken in (`releaseLine.js`): inside that group the order is AutoGrab's continuity, so the
    // "Recently selected" row is the release AutoGrab would take next.
    lastPlayedLine: lastLineFor(mediaId),
    preferredGroup: seasonal?.perShow?.[mediaId]?.preferredGroup || ''
  }
}

/**
 * Everything the modal comparator reads, built once per sort.
 *
 * `settings` carries the modal's effective resolution in place of AutoGrab's, so the
 * identity prelude's resolution gate (the rule AutoGrab ranks by) gates on what this list
 * shows. Without an override the two are the same setting (owner B4).
 * @param {any} media the searched media (its episode count sizes packs, A2)
 * @param {boolean} trustedFirst @param {string} wantRes @param {any} [seasonalSettings] the app's `settings.seasonal`
 * @param {any} [target] @param {{ lastPlayedGroup?: string, lastPlayedLine?: any, preferredGroup?: string } | null} [groups] the two group signals handed in
 *   (`sortModalResults` `given.groups`); null: read from the app's own store (`rankGroupsFor`)
 */
export function rankContext (media, trustedFirst, wantRes, seasonalSettings, target = null, groups = null) {
  const seasonal = seasonalSettings || {}
  return {
    trustedFirst,
    // The episode's target (coordinator owner-proxy decision #13.1, 2026-11-07): the identity prelude's season and extras gates read it
    // (sortEngine.js compareIdentityPrelude); without it the list, its crowns and autoplay ranked a wrong season or a parent bundle
    // as AutoGrab never would (One Piece 435 autoplayed a Whole Cake pack). Null where no target is known: the order as before.
    ...(target ? { target } : {}),
    sortEngine: sortEngineFromSettings(seasonal),
    // The modal's own score rules; AutoGrab's score sets neither: `dualAudioBonus` (C8), and
    // `healthOverSize` (A4: size points stay below one seed-health step).
    settings: { ...seasonal, resolution: wantRes, dualAudioBonus: true, healthOverSize: true },
    // A row's `resolutionRung` (set by the list, the upscale reading) is its resolution step; a row without one is read as before.
    resolutionRungs: true,
    media,
    // The settings as stored, for the score fields a row may be missing (`asCandidate`).
    seasonal,
    ...(groups ? { lastPlayedGroup: groups.lastPlayedGroup || '', lastPlayedLine: groups.lastPlayedLine ?? null, preferredGroup: groups.preferredGroup || '' } : rankGroupsFor(media?.id, seasonal))
  }
}

/**
 * The modal's order: AutoGrab's prelude (alive, season, resolution, last played, SeaDex,
 * pinned group), then the group standing (known group > named > no name), then the score.
 *
 * The standing sits above the score so its size points can never carry a no-name release
 * over a known group (owner A4 / audit "modal no-name first"). It is one shared function
 * (`knownGroup.js`) so AutoGrab's prelude can call the same rule.
 * @param {Result} a @param {Result} b @param {ReturnType<typeof rankContext>} rank
 */
export function compareModal (a, b, rank) {
  return compareModalCandidates(asCandidate(a, rank.media, rank.seasonal), asCandidate(b, rank.media, rank.seasonal), rank)
}

/**
 * Not a duplicate of `toRankCandidate`, and it cannot call it.
 *
 * The factory builds a candidate from a raw `NyaaItem` plus its anitomy parse. By the
 * time a row reaches this component it has already been through `judgeModalResults` and
 * is a mapped `TorrentResult` — a different shape, with the item and the parse flattened
 * away. Feeding one to the factory would produce a candidate with empty quality inputs.
 *
 * What it does instead is fill in the score fields the mapped row may be missing, so the
 * comparator sees the same numbers on both sides. It is a shim for one shape, not a
 * second implementation of the ranking.
 */
function asCandidate (result, media = null, seasonal = {}) {
  const engine = sortEngineFromSettings(seasonal)
  if (!result._breakdown) {
    enrichResultScores(result, {
      preferredResolution: seasonal?.resolution,
      preferredCodecs: engine.preferredCodecs,
      seadex: !!result.seadex
    })
  }
  const qualityScore = typeof result.qualityScore === 'number'
    ? result.qualityScore
    : scoreReleaseQuality(result.title, result.parseObject, {
      preferredResolution: seasonal?.resolution,
      preferredCodecs: engine.preferredCodecs,
      assumeDefaults: !result.seadex
    })
  const totalScore = typeof result.totalScore === 'number'
    ? result.totalScore
    : totalReleaseScore(result.title, result.parseObject, {
      preferredResolution: seasonal?.resolution,
      preferredCodecs: engine.preferredCodecs,
      assumeDefaults: !result.seadex,
      seeders: result.seeders
    })
  return {
    ...result,
    seeders: result.seeders,
    trusted: result.trusted,
    seadex: result.seadex,
    seadexBest: result.seadexBest,
    // Never invent preference from Best badge — that caused list/badge desync
    preferenceRank: result.preferenceRank ?? 50,
    qualityScore,
    totalScore,
    source: result.source,
    // A pack that states no range is sized per episode from the show's episode count (A2),
    // the same figure its card shows; otherwise its span as judged.
    episodesCovered: modalPackSpan(result, media)
  }
}

/**
 * @param {Result[]} results
 * @param {string} sort no longer read: the list has one order (kept so the app, the web page and the parity test keep their call)
 * @param {boolean} [trustedFirst]
 * @param {string} [wantRes] the modal's effective resolution (`modalResolution`): '1080' | '720' | … | '' (Any)
 * @param {any} [media] the searched media: this module-scope function cannot read the instance's `search` prop
 * @param {((row: Result) => boolean) | null} [recent] recognises the release last selected for this episode
 * @param {any} [seasonal] the app's `settings.seasonal` (the web search passes its own copy of the same settings)
 * @param {any} [target] the episode's grab target, when the caller has one (src/live/pipeline.mjs /rank)
 * @param {{ groups?: { lastPlayedGroup?: string, lastPlayedLine?: any, preferredGroup?: string }, seederChecks?: Record<string, any>, now?: number } | null} [given]
 *   what the order reads from outside its rows, handed in: the two group signals, the viewer's seeder checks and the clock they are
 *   read against. With it this function reads no store (the app's remembered group, its own and the shared seeder checks): the
 *   ordering of a published list for a viewer (owner 2026-11-12: re-ordering happens in the app) calls it so. Null: as before.
 */
export function sortModalResults (results, sort, trustedFirst = true, wantRes = '', media = null, recent = null, seasonal = {}, target = null, given = null) {
  // Private-tracker-only releases (`privateTracker`, modalJudge.js) are their own section and take no part in anything else: no
  // ranking, merging or crown (owner 2026-11-03: "displayed in its own section that is shown after usenet").
  const list = Array.isArray(results) ? results : null
  const privateResults = dedupeByIdentity((list || []).filter((r) => r?.privateTracker))
  return { ...sortListedResults(list && list.filter((r) => !r?.privateTracker), sort, trustedFirst, wantRes, media, recent, seasonal, target, given), privateResults }
}

/** `sortModalResults` over every row a public tracker or Usenet lists. */
function sortListedResults (results, sort, trustedFirst = true, wantRes = '', media = null, recent = null, seasonal = {}, target = null, given = null) {
  const empty ={ results: [], usenetResults: [], deadResults: [], unmeasuredResults: [], foreignResults: [], possibleResults: [], unconfirmedResults: [], hiddenRevisions: 0, resolution: { relaxed: false, matched: 0, wanted: '' } }
  if (!results) return empty
  const engine = sortEngineFromSettings(seasonal)
  const rank = rankContext(media, trustedFirst, wantRes, seasonal, target, given ? (given.groups || {}) : null)
  const parsedRows = Array.from(dedupe(results)).map(result => {
    if (!result.parseObject) result.parseObject = {}
    // Re-infer from the torrent title — Anitomy often misses unbracketed groups like VARYG.
    applyInferredReleaseGroup(result.parseObject, result.title || result.parseObject.file_name || '')
    if (isWeakReleaseGroup(result.parseObject.release_group, result.title || result.parseObject.file_name)) {
      result.parseObject = { ...result.parseObject, release_group: 'No Group' }
    }
    enrichResultScores(result, {
      preferredResolution: wantRes,
      preferredCodecs: engine.preferredCodecs,
      seadex: !!result.seadex
    })
    return result
  })
  // Seeder counts the user checked by hand (owner: "save the new seeders"), for rows whose listing has none or zero.
  // With the counts other users shared through the release index: the most recent check of a release wins.
  // (`given`: the checks and their clock come in; no store is read.)
  const seederChecks = given ? (given.seederChecks || {}) : mergeSeederChecks(readSeederChecks(), releaseIndexClient()?.sharedSeederChecks() || {})
  for (const row of parsedRows) given && Number.isFinite(given.now) ? applySeederCheck(row, seederChecks, given.now) : applySeederCheck(row, seederChecks)
  // The upscale reading (owner R117, R118, R135; the automatic pick's `nativeOverUpscale`): each row's place among the resolutions,
  // read by the resolution filter below and by the comparator's resolution step (`resolutionRungs`).
  const hdReading = windowHdSource(parsedRows, target)
  for (const row of parsedRows) row.resolutionRung = resolutionRung(row, wantRes, hdReading)
  /**
   * Resolution: AutoGrab's rule, not a hard filter (owner B4 / C7).
   *
   * The rows at the chosen resolution, while they are a real choice; when fewer than
   * `MIN_ROWS_AT_RESOLUTION` live torrents are, every resolution is shown and the list says
   * so. A hard filter here left a blank list at 1080p for a show that only exists at 720p,
   * while AutoGrab's ladder would have taken the 720p.
   */
  const resolution = relaxResolution(parsedRows, wantRes, {
    count: (rows) => rows.filter((r) => r.kind !== 'nzb' && !r.usenetUnconfigured && !r.possibleMatch && !r.fallbackLanguage && aliveRank(r) > 0).length
  })
  /**
   * A release its own group replaced (the v1 beside its v2) is hidden, unless the newer copy
   * is dead and this is the only live one (owner B8). AutoGrab only scores it down.
   */
  const revisions = hideSupersededRevisions(resolution.rows, (r) => aliveRank(r) > 0)
  const deduped = revisions.visible
  // "Possibly inaccurate": releases nothing proves (AutoGrab's walk refused their files, title
  // near-misses). Their own section whenever there are any; never ranked, crowned or autoplayed.
  // The index's stale rows lead it (owner 2026-11-03: "put it in possibly inaccurate at the very top"), the rest keep their order.
  const possibleResults = [...deduped.filter((r) => r.possibleMatch && r.rejectReason === STALE_REASON),
    ...deduped.filter((r) => r.possibleMatch && r.rejectReason !== STALE_REASON)]
  const possibleKeys = new Set(possibleResults.map((r) => r.hash || r.link || r.title))
  // Three buckets, each rendered in its own section. Usenet is split out whether or
  // not it is configured — the difference is only whether its section starts open.
  // Unseeded torrents are separated too: they are never playable right now, so they
  // would otherwise pad the main list with dead entries.
  // Non-English / RAW rows come only from the last-resort widened search, and are
  // never mixed into the main list: they are shown so a show with no English release
  // has *something*, which only helps if what they are is unmissable.
  const foreignResults = deduped.filter((r) => r.fallbackLanguage && !possibleKeys.has(r.hash || r.link || r.title))
  const foreignKeys = new Set(foreignResults.map((r) => r.hash || r.link || r.title))
  /**
   * Usenet is its own section, whether or not it is configured.
   *
   * NZBs used to rank in the main list beside torrents once Usenet was switched on, on the
   * argument that a collapsed section is unreachable in practice. The section ladder
   * settles it the other way: obtaining a release over Usenet is a different *kind* of
   * thing from a swarm — no seeders, no health, different failure modes, a separate
   * downloader — and mixing the two means every section below section 1 has to reason
   * about rows that may not be obtainable at all. What made the old fold unreachable was
   * that it stayed shut even when Usenet was ready; it now opens on exactly that.
   */
  // By kind (`splitUsenetRows`): a torrent sharing its info hash with its own NZB stays a torrent.
  const byKind = splitUsenetRows(deduped)
  const usenetResults = byKind.usenet
    .filter((r) => !possibleKeys.has(r.hash || r.link || r.nzbUrl || r.title))
  const torrents = byKind.torrents
    .filter((r) => !foreignKeys.has(r.hash || r.link || r.title))
    .filter((r) => !possibleKeys.has(r.hash || r.link || r.title))
  /**
   * "Seeders not confirmed — check manually" (owner, 2026-11-01: "output them but in a different section for user to check
   * manually maybe they have seeds"): releases AutoGrab's walk verified or a proof stands behind, with no seeder count
   * (`unmeasuredProven`, modalView.js). Shown whenever it has rows; a hand check above zero moves a row back into the list.
   */
  const unmeasured = splitUnmeasuredProven(torrents)
  // `aliveRank` already returns 1 for NZBs — they have no swarm to be dead.
  const deadResults = unmeasured.rows.filter((r) => aliveRank(r) === 0)
  const deadKeys = new Set(deadResults.map((r) => r.hash || r.link || r.title))
  const visible = unmeasured.rows.filter((r) => !deadKeys.has(r.hash || r.link || r.title))
  // One order: the Best comparator. The Sort menu and its Batch / Seeders / Smallest / Newest / Oldest orders are gone (owner
  // 2026-11-03: "maybe the sort menu is useless entirely"); a column order is the Raw list's job. With one order the Best
  // crown below can never be skipped (the Batch sort used to leave the list with no crown at all).
  const ranked = [...visible].sort((a, b) => compareModal(a, b, rank))

  /**
   * No release appears twice. Applied here, after ranking and before anything reads the
   * list, for two reasons: the survivor of a duplicate pair is then the better-ranked one,
   * and crowning has not run yet — crowning a row that dedup then removes would leave the
   * list with no "Best Release" badge at all.
   *
   * It runs over the whole list rather than the arranged head, because `diversifyTop` only
   * reorders: a duplicate removed from the head would reappear immediately behind it.
   */
  /**
   * Copies of a listed release whose seeders nobody measured fold into their own section
   * (owner C5). Unmeasured is not dead — a lone unmeasured release stays in the list and
   * counts normally (B5) — but a second, uncounted copy of something already listed only
   * pads the list.
   */
  const copies = splitUnconfirmedCopies(dedupeByIdentity(ranked))
  const sorted = copies.rows

  // "Best Release" badge on the top sorted playable non-curated hit (matches CTRL+ALT Sum).
  // Shared with the audit probe so the two cannot disagree about which row is crowned.
  // Crowned on merit: the group last used leads `sorted` and gets its own row in front of Best (`leadRecommended`).
  const merit = meritRankContext(rank)
  crownBestRelease(rank.lastPlayedGroup ? [...sorted].sort((a, b) => compareModal(a, b, merit)) : sorted)

  /**
   * Arrange the head of the list as the section ladder.
   *
   * Applied *after* crowning, so the "Best Release" badge stays on the release the
   * comparator actually rates highest even when the ladder shows something else first. The
   * two answer different questions: the badge says which is best, the order says what your
   * options are.
   *
   * The crowned row is not force-pinned into the head: that would insert an unnamed section
   * into a list whose whole point is that every position has a stated reason. AutoGrab ranks
   * the same pool with its own picker; the release it would take next for a show already
   * taken in a group heads section 1 ("Recently selected"), because both order that group by
   * the line the show was taken in (`releaseLine.js`).
   */
  const diversified = arrangeLadder(sorted, {
    // Scale the fansub section's size-band profile by this title's runtime.
    episodeMinutes: episodeMinutesForSize(media),
    // Section 1: the release last selected, else the group last actually taken from.
    // Never the Fix-the-search pin: that is a standing wish, ranked by the comparator.
    recent: typeof recent === 'function' ? recent : undefined,
    lastGroup: rank.lastPlayedGroup,
    // Section 2. Alive is part of the predicate, not an afterthought — a curated pick
    // nobody is seeding is a recommendation the list cannot honour.
    curated: (r) => !!r.seadex && aliveRank(r) > 0
  })

  // The folded sections are deduped too — "no repeat" is about the modal, not the main
  // list. Deferred to here rather than done at the filter above, because the key sets that
  // keep the buckets disjoint are built from those arrays: dropping a row before they are
  // built would let its twin fall through into the main list instead of out of the modal.
  // The list opens with the release last used, SeaDex's Curated Best, then the Best release (owner 2026-11-03: "Last used >
  // Curated Best > Best"); the ladder's sections follow.
  return {
    results: withUncountedCopies(leadRecommended(diversified), copies.unconfirmed),
    usenetResults: dedupeByIdentity(usenetResults),
    deadResults: dedupeByIdentity(deadResults),
    unmeasuredResults: dedupeByIdentity(unmeasured.unmeasured),
    foreignResults: dedupeByIdentity(foreignResults),
    possibleResults: dedupeByIdentity(possibleResults),
    unconfirmedResults: [],
    hiddenRevisions: revisions.hidden.length,
    resolution: { relaxed: resolution.relaxed, matched: resolution.matched, wanted: resolution.wanted }
  }
}

/**
 * Put each uncounted copy back in the list, right under its release (owner 2026-11-02: "Unconfirmed seeders should be
 * merged to recommended ... just with the badge of seeders unknown"). `splitUnconfirmedCopies` set it aside only because no
 * index counted its seeders; its card says "Seeders unknown". A copy whose release is not listed goes last.
 * @template T @param {T[]} rows @param {T[]} copies
 */
export function withUncountedCopies (rows, copies) {
  if (!copies?.length) return rows
  const out = rows.slice()
  for (const copy of copies) {
    const key = releaseCopyKey(copy)
    let at = -1
    for (let i = out.length - 1; i >= 0; i--) if (releaseCopyKey(out[i]) === key) { at = i; break }
    if (at < 0) out.push(copy)
    else out.splice(at + 1, 0, copy)
  }
  return out
}
