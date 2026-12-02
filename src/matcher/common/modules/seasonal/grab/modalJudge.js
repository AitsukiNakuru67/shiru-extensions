/**
 * The torrent modal's judging step: turn a raw candidate pool into the ranked rows the
 * user sees.
 *
 * Its own module so a probe can compare it against AutoGrab without importing the search
 * driver, which reaches `@/modules/anime/anime.js` and from there the whole renderer.
 * Every reimplementation of a search step in this repo has drifted from the app at least
 * once, and a comparison built on a lookalike answers a question nobody asked.
 */
import { parseReleaseTitle, applyIndexerMetadata } from '@/modules/anime/anitomyParse.js'
import { acceptCandidate, rankingSettings, rankingTarget } from './filters.js'
import { preferenceRank, compareReleaseCandidates, toRankCandidate, markSupersededVersions, sizeToBytes } from './rankCandidates.js'
import { sortEngineFromSettings, computeRankScore } from './sortEngine.js'
import { parseEpisodeField } from './episodeField.js'
import { normalizeTorrentId } from './torrentId.js'
import { judgeRelease } from './identity.js'
import { ADULT_TRACKER_UNPROVEN, UNREAD_DELIVERY_UNVERIFIED } from './pick.js'
import { nyaaLog } from './searchLog.js'
import { hasPossibleTitleOverlap, releaseEpisodeSpan } from './titleNormalize.js'
import { isRawDiscImage } from './releaseQuality.js'
import { groupTrusted, isTrusted, trustedGroupsOf } from './listedTrust.js'
import { markUncensoredSources } from './viewingFactors.js'
import { viewerLanguages } from '../settings.js'
import { releaseIndexPrivateAnswers } from './privateReleases.js'
import { releaseIndexNameOnlyAnswers, releaseIndexStaleAnswers, sanitizePossiblyInaccurate, SEEDERS_UNMEASURED, STALE_REASON, staleListed } from './possiblyInaccurate.js'

const LOG_REJECT_SAMPLES = 12
const POSSIBLE_MATCH_CAP = 24
/** Reject reasons that can still be useful "maybe" rows for the modal fold. */
// `wrong_season` joins these: the show is right and only the installment is not, which is
// exactly the shape a user may want to override by hand.
const POSSIBLE_REJECT_REASONS = new Set(['no_match', 'wrong_episode', 'wrong_season', 'wrong_sibling', 'derivative_work'])
/**
 * The one reject reason that keeps its place in the section however many near-misses crowd it.
 *
 * A fan re-dub is refused for AutoGrab because it must commit unattended, not because the
 * row is junk — and the same veto also catches bundles that ship the re-dub *alongside*
 * the genuine episodes ("HELLSING Anime (2001-2018) - Complete ORIGINAL and ULTIMATE
 * (OVAs, The Dawn, Abridged)"). Someone choosing by hand can read a title and decide;
 * hiding these behind "only when nothing else matched" made them unreachable in exactly
 * the case that matters, since a well-served show always has something else. The section now
 * shows whenever it has rows; re-dubs lead its near-misses, so the cap never drops them.
 */
const ALWAYS_SURFACED_REJECT = 'derivative_work'
/**
 * Refusals that leave a release's identity undecided rather than judge it another show or episode. The modal and AutoGrab
 * share one judgement, and the modal hides a release only when that judgement says wrong show or wrong episode (owner,
 * 2026-10-31); these go to the "Possibly inaccurate" section, uncapped, like AutoGrab's own unproven refusals. Every other
 * refusal is a judgement: the resolver's `no_match` / `wrong_episode` / `wrong_season` / `wrong_sibling`, and every listing
 * conflict (`listingContradiction`, the verifier's contradicted verdict). Undecided: a name shared with a related work, an
 * adult-tracker row a non-adult target cannot prove, and an NZB whose delivered files nothing can read (`listingRefusal`).
 */
/**
 * A pack naming no episode or run, for an entry whose own numbering runs across TVDB seasons (One Piece, Detective Conan, Naruto
 * Shippuuden: the entry's episode is its absolute number, TVDB files it in a later season). `Season 13` means other episodes under
 * another scheme (`[Koten Gars] One Piece - Season 13 {S19 - Whole Cake}`, about 783-877, read as TVDB's season 13 holding 435), and a
 * volume (`One Piece Vol001`) says nothing of which episodes it holds (`placedBySeasonOrVolume`; a whole-series pack holds every one):
 * the name cannot place the episode, so its identity is undecided
 * until something beyond the name proves it (`rowProof`) or AutoGrab's walk reads its files (coordinator 2026-11-06, held-replay's case
 * One Piece 21/435).
 */
export const PACK_SLOT_UNPROVEN = 'pack_slot_unproven'
export const MODAL_IDENTITY_UNPROVEN = new Set(['shared_relation_alias', ADULT_TRACKER_UNPROVEN, UNREAD_DELIVERY_UNVERIFIED, PACK_SLOT_UNPROVEN])

/** The entry's own episode number is already the absolute one while TVDB files it past its first season. */
function numberingSpansTvdbSeasons (target) {
  const absolute = Number(target?.absoluteEpisode)
  return Number(target?.mappedSeason) > 1 && absolute > 0 && absolute === Number(target?.nextEpisode)
}

/**
 * The name places the pack by one season or volume number (`Season 13`, `S19`, `Vol001`, `Vol.01-06`) and claims no whole series: the
 * part of the show it holds depends on whose numbering it uses. A pack calling itself the whole show (`Bleach Complete Series`,
 * `[GHOST] Inuyasha (BD 1080p ...)`, `Get Backers [1080p]`) holds every episode and is no such pack (rank replay 2026-11-06).
 */
function placedBySeasonOrVolume (title, parsed) {
  const name = String(title || '')
  // `Whole Cake` is One Piece's arc, no whole series: only the series-wide words count.
  if (/\b(?:complete|(?:whole|full|entire)\s+series|all\s+episodes)\b/i.test(name)) return false
  const season = Number(parsed?.animeSeason ?? parsed?.anime_season)
  return (Number.isFinite(season) && season > 0) || /\bS\d{1,2}\b(?!\s*E\d)|\bseason\s*\d+|\bvol(?:ume)?\.?\s*\d+/i.test(name)
}



/**
 * Which episode one release is, for the modal: its parse and the identity judgement, with no viewer setting read (the target's
 * resolution and preferred group are not read here: `filters.js` and `sortEngine.js` read them, after this). The release index judges
 * this once per episode and keeps it (owner R99, 2026-11-09: "a request with a different priorities should simply rank episodes
 * differently"): `opts.identities` (hash -> this function's result) answers a release already judged, and `opts.onIdentity(hash,
 * result)` is told each one judged here. Without them, as the app runs it, every release is judged.
 * @returns {Promise<{ parsed: any, reject: string | null, episode?: any, proof?: string | null }>}
 */
async function modalIdentityOf (item, target, opts = {}) {
  const hash = String(item?.infoHash || '').toLowerCase()
  const kept = hash ? opts.identities?.get(hash) : null
  if (kept) return structuredClone(kept)
  const identity = await judgeModalIdentity(item, target)
  if (hash) opts.onIdentity?.(hash, identity)
  return identity
}

/** `modalIdentityOf`'s judgement. */
async function judgeModalIdentity (item, target) {
  let parsed
  try {
    parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
    if (parsed && !parsed.raw) parsed = { ...parsed, raw: { file_name: item.title } }
    else if (parsed?.raw && !parsed.raw.file_name) parsed.raw.file_name = item.title
  } catch {
    return { parsed: null, reject: 'parse' }
  }

  // The one identity judgement the picker asks (`judgeRelease`), at the picker's strictness: the listing's whole refusal (an
  // adult-tracker row a non-adult target cannot prove, an NZB whose delivery nothing can read), with the app's AutoGrab
  // readings of what the NZB screen fetches before delivery (client.js), and the picker's proof outside the name (`rowProof`).
  // A refusal that leaves identity undecided is shown, not hidden (`MODAL_IDENTITY_UNPROVEN`).
  const resolved = await judgeRelease(item, target, parsed, { listing: 'refusal', filesPending: true, manifestPending: true, gate: 'modal', proof: true })
  if (!resolved.ok) return { parsed, reject: resolved.reason || 'no_match' }

  // A pack whose name places no episode, on an entry numbered across TVDB seasons, proves nothing by its name (`PACK_SLOT_UNPROVEN`).
  const stated = parseEpisodeField(parsed.episodeNumber)
  if (stated.single == null && stated.lo == null && !releaseEpisodeSpan(String(item.title || '')) && !resolved.proof && numberingSpansTvdbSeasons(target) &&
    placedBySeasonOrVolume(item.title, parsed)) {
    return { parsed, reject: PACK_SLOT_UNPROVEN }
  }
  return { parsed, reject: null, episode: resolved.episode, proof: resolved.proof || null }
}

/**
 * Judge, rank and shape a candidate pool the way the torrent modal does.
 *
 * Exported so a probe can measure the modal against AutoGrab without owning a second
 * copy of these rules. Every reimplementation of a search step in this repo has drifted
 * from the app at least once, and a comparison built on a lookalike answers a question
 * nobody asked.
 *
 * The modal deliberately differs from `pickAcceptableRelease` here: it lists everything
 * that resolves to the episode (untrusted included, NZBs included whether or not Usenet
 * is configured) because the user is choosing, whereas AutoGrab must commit to one row
 * unattended and so applies the real trust setting, the seen/claimed ledger and the
 * delivery preference.
 *
 * @param {import('./types.js').NyaaItem[]} sourceItems
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * `opts.unproven` is what AutoGrab's verified walk recorded for this episode: releases it
 * inspected and refused only because their files do not prove it (`possiblyInaccurate.js`).
 * Those rows, and the release index's name-only answers, go to the "Possibly inaccurate"
 * section whatever this judge makes of them, so they are never ranked or crowned. A refused
 * release the search did not return this time is listed from the record itself.
 *
 * @param {{ usenetOn?: boolean, lastPlayedGroup?: string, lastPlayedLine?: import('./releaseLine.js').ReleaseLine | null, preferredGroup?: string, logContext?: { mediaId?: number, episode?: number }, unproven?: any[] }} [opts]
 * @returns {Promise<import('../../../../extensions').TorrentResult[]>}
 */
export async function judgeModalResults (sourceItems, target, settings, opts = {}) {
  const usenetOn = !!opts.usenetOn
  // One clock for the rows no source dated: stamped one by one, two tied undated rows were ordered by the millisecond each was
  // judged in (the comparator's last tie-break is the date), so the same pool could list them either way.
  const judgedAt = Date.now()
  const { mediaId, episode } = opts.logContext || {}
  // Modal: list all episode matches — rank trusted/groups/resolution, don't hard-drop untrusted.
  // Same relaxation the picker applies; it was called `hardSettings` here and `softSettings`
  // there while zeroing exactly the same two fields, which made the pair read as opposites.
  const acceptSettings = { ...rankingSettings(settings), allowUntrustedDownloads: true }
  const acceptTarget = rankingTarget(target)
  // Private-tracker-only releases (owner 2026-11-03, R23): their own section after Usenet, never ranked, crowned, merged or downloaded.
  // One the search returned is taken out of the pool before anything is judged, so it is never Best, a crown or autoplay's row, and is
  // listed in the private section instead (index: the API's private set is drawn from its own pool; UI@47d34e51 skipped a listed one).
  const privateAnswers = releaseIndexPrivateAnswers(target)
  /** @type {Map<string, any>} */
  const listedPrivate = new Map()
  if (privateAnswers.length) {
    const privateHashes = new Set(privateAnswers.map((answer) => answer.infoHash))
    sourceItems = (sourceItems || []).filter((item) => {
      const hash = String(item?.infoHash || '').toLowerCase()
      if (!privateHashes.has(hash)) return true
      if (!listedPrivate.has(hash)) listedPrivate.set(hash, item)
      return false
    })
  }

  /** @type {Array<{ item: import('./types.js').NyaaItem, parsed: any, rank: number, quality: number }>} */
  const accepted = []
  /** @type {Array<{ item: import('./types.js').NyaaItem, parsed: any, reject: string }>} */
  const possiblePool = []
  // Releases nothing proves (walk refusals first, then the index's name-only answers), by hash.
  /** @type {Map<string, { reason: string, record?: any }>} */
  const unprovenByHash = new Map()
  // The walk's delivery whose swarm nobody could count is no "possibly inaccurate" row: its files were verified. It is marked
  // (`verifiedUnmeasured`) for the modal's "Seeders not confirmed" section instead.
  /** @type {Map<string, any>} */
  const unmeasuredByHash = new Map()
  for (const record of sanitizePossiblyInaccurate(opts.unproven)) {
    if (record.reason === SEEDERS_UNMEASURED) unmeasuredByHash.set(record.infoHash, record)
    else unprovenByHash.set(record.infoHash, { reason: record.reason, record })
  }
  // A name-only answer carries its name and size, so it is listed even when the search did not return it.
  for (const answer of releaseIndexNameOnlyAnswers(target)) {
    if (!unprovenByHash.has(answer.infoHash)) unprovenByHash.set(answer.infoHash, { reason: 'index_name_only', record: answer.title ? answer : undefined })
  }
  // The index's stale rows (earlier runs listed them, the latest doesn't): the newest fact about the release, so Stale wins over
  // any other reason, and the section lists them first (modalList.js). Except one Nyaa listed after the check that missed it
  // (`staleListed`): it is judged like a row this search returned, and added to the search's rows when it was missed here too
  // (owner 2026-11-07: "originally i wanted just to preserve things that were detected one time but the other one didnt"; shiru-ui
  // decisions #12b/#12c on his behalf). Stale is left for a release nobody could confirm since. And one this search returned is found
  // again, whatever the stored reason: it is judged like the rest (a build switch carries the old build's picks as 'not in the new
  // build', live 2026-11-08 03:07Z 21,9xx episodes, and 61 of 64 sampled were in the new build's own pool, 0 absent).
  const searched = new Set(sourceItems.map((item) => String(item?.infoHash || '').toLowerCase()).filter(Boolean))
  for (const answer of releaseIndexStaleAnswers(target)) {
    if (searched.has(answer.infoHash)) continue
    if (staleListed(answer) && answer.title) {
      if (!searched.has(answer.infoHash)) {
        searched.add(answer.infoHash)
        sourceItems = [...sourceItems, { title: answer.title, infoHash: answer.infoHash, size: answer.size, seeders: answer.seeders ?? 0, leechers: 0,
          downloads: 0, trusted: answer.trusted === true, kind: 'torrent', host: 'nyaa', pubDate: answer.pubDate || '' }]
      }
      continue
    }
    unprovenByHash.set(answer.infoHash, { reason: STALE_REASON, record: answer })
  }
  /** @type {Array<{ item: import('./types.js').NyaaItem, parsed: any, reject: string, uncertainties?: string[], lastSeenAt?: string | null, staleReason?: string | null }>} */
  const unprovenRows = []
  const unprovenOf = (/** @type {any} */ item) => unprovenByHash.get(String(item?.infoHash || '').toLowerCase())
  /** @type {Record<string, number>} */
  const skipCounts = { parse: 0, no_match: 0, wrong_episode: 0, wrong_season: 0, wrong_sibling: 0, remake: 0, derivative_work: 0, other: 0 }
  /** @type {Array<{ title: string, reason: string, parsedEp?: any, animeTitle?: string, group?: string }>} */
  const rejectSamples = []

  /**
   * @param {string} reason
   * @param {import('./types.js').NyaaItem} item
   * @param {any} [parsed]
   */
  const noteReject = (rawReason, item, parsed) => {
    // A listing contradiction names the work it points at (`wrong_sibling:5`, `listingContradiction`); the fold and the counts read
    // its kind, so a series' film refused by the relations still folds as the near-miss a resolver `wrong_sibling` is.
    const reason = String(rawReason).split(':')[0]
    const key = reason in skipCounts ? reason : 'other'
    skipCounts[key] = (skipCounts[key] || 0) + 1
    if (rejectSamples.length < LOG_REJECT_SAMPLES) {
      rejectSamples.push({
        title: item.title,
        reason,
        parsedEp: parsed?.episodeNumber,
        animeTitle: parsed?.animeTitle,
        group: parsed?.releaseGroup
      })
    }
    // Re-dubs keep their slot whatever else fills the pool. They are the rows the fold
    // exists to show here, so being crowded out at collection time would hide them for
    // good — the outer bound still stops a pathological pool from growing without limit.
    const budget = reason === ALWAYS_SURFACED_REJECT ? POSSIBLE_MATCH_CAP * 3 : POSSIBLE_MATCH_CAP * 2
    if (
      POSSIBLE_REJECT_REASONS.has(reason) &&
      possiblePool.length < budget &&
      hasPossibleTitleOverlap(item.title, target.titles || [])
    ) {
      possiblePool.push({ item, parsed, reject: reason })
    }
  }

  const judged = await Promise.all(sourceItems.map(async (item) => {
    // Which episode the release is, judged once per episode (`modalIdentityOf`); everything below is the viewer's filter and order.
    const identity = await modalIdentityOf(item, target, opts)
    if (identity.reject === 'parse') return { item, reject: 'parse' }
    const { parsed } = identity
    if (identity.reject) return { item, parsed, reject: identity.reject }
    const resolved = { ok: true, episode: identity.episode, proof: identity.proof || undefined }
    const stated = parseEpisodeField(parsed.episodeNumber)

    const parsedForFilter = { ...parsed, episodeNumber: resolved.episode }
    const verdict = acceptCandidate(item, parsedForFilter, acceptTarget, acceptSettings, { episodeResolved: true })
    if (!verdict.ok) {
      return { item, parsed: parsedForFilter, reject: verdict.reason || 'other' }
    }

    // Same factory AutoGrab builds through, so both hand the comparator identical objects.
    const engine = sortEngineFromSettings(settings)
    const candidate = toRankCandidate(item, parsedForFilter, {
      preferredResolution: target.resolution || settings.resolution,
      preferredCodecs: engine.preferredCodecs,
      preferenceRank: preferenceRank(parsedForFilter, target, settings, item),
      // The groups this viewer trusts by name count as trusted in the order, as in AutoGrab's (pick.js).
      trustedGroups: trustedGroupsOf(settings),
      // Same reason the batch flag below is taken from the untouched parse: the size band
      // and variety profile divide by the span, and `parsedForFilter` no longer has one.
      target,
      originalParsed: parsed
    })
    /**
     * Decided here, where the *original* parse is still in scope.
     *
     * `parsedForFilter.episodeNumber` has been rewritten to the target's episode, which
     * flattens a range: "01-12" becomes "4" and every pack then reads as a single episode.
     * `episodeSpanRank` works off the candidate, so it sees only the flattened value and
     * cannot tell. The indexer's own flag wins where it exists; otherwise infer from the
     * untouched parse.
     */
    candidate.isBatchRow = item.isBatch != null
      ? !!item.isBatch
      : parseEpisodeField(parsed.episodeNumber).single == null
    // A pack whose name states no episode or run has no count anyone proved: the candidate factory's span is then the target's
    // aired count. On a work with an episode count that is the work's length, a fair whole-season guess. On a work with none (an
    // airing long runner) a per-episode target has aired exactly up to the asked episode, so the guess IS the asked episode (One
    // Piece 21/435: `Vol002 DVDRip` and df68 `Season 13 - Part 1` carried 435, the card read ~4.6 MB/episode; coordinator
    // 2026-11-07). That guess is no count: the modal row says unknown (`episodesCovered: null`), the card then states no per-episode
    // size (modalView.js modalPackSpan), and the rank gate reads an unknown span as a pack. A /rank replay of the wider rule (every
    // unnumbered pack) reordered 28 finished shows' heads for nothing: their guess was the work's real length.
    candidate.spanUnproven = candidate.isBatchRow && stated.single == null && stated.lo == null &&
      !releaseEpisodeSpan(String(item.title || '')) && String(target?.format || '').toUpperCase() !== 'MOVIE' &&
      !(Number(target?.episodes) > 0) && Number(candidate.episodesCovered) === Number(target?.nextEpisode)
    // What proves it beyond its name (`rowProof`: the release index's hash, SeaDex's listing, the episode's own title), and
    // whether AutoGrab's walk verified its files with nobody able to count its swarm: the two facts that put a row with no
    // seeder count in "Seeders not confirmed" (modalView.js `splitUnmeasuredProven`). Neither admits anything here.
    if (resolved.proof) candidate.proof = resolved.proof
    if (unmeasuredByHash.has(String(item?.infoHash || '').toLowerCase())) candidate.verifiedUnmeasured = true
    return candidate
  }))

  for (const row of judged) {
    const unproven = unprovenOf(row.item)
    if (unproven) {
      unprovenRows.push({ item: row.item, parsed: row.parsed, reject: unproven.reason, uncertainties: unproven.record?.uncertainties, lastSeenAt: unproven.record?.lastSeenAt, staleReason: unproven.record?.staleReason })
      continue
    }
    if (row.reject && MODAL_IDENTITY_UNPROVEN.has(row.reject)) {
      unprovenRows.push({ item: row.item, parsed: row.parsed, reject: row.reject })
      continue
    }
    if (row.reject) {
      noteReject(row.reject, row.item, row.parsed)
      continue
    }
    accepted.push(row)
  }

  // Same pool-level pass AutoGrab runs, so both agree on which rows are obsolete.
  markSupersededVersions(accepted)
  markUncensoredSources(accepted)

  const trustedFirst = settings.trustedFirst !== false
  const engine = sortEngineFromSettings(settings)
  // The group affinity has to be applied here too, not only in the component that
  // re-sorts afterwards: `bestPref` below crowns the "Best Release" badge, and a badge
  // chosen by different rules than the list lands on a row that is not at the top.
  const rankOpts = { trustedFirst, sortEngine: engine, settings: { ...viewerLanguages(), ...settings }, target, lastPlayedGroup: opts.lastPlayedGroup, lastPlayedLine: opts.lastPlayedLine || null, preferredGroup: opts.preferredGroup }

  /**
   * "Best Release" badge = the Sort Engine's winner *among the releases that are not
   * already curated*.
   *
   * Curated rows carry their own "Curated Best" / "Curated Alt" badge and lead the list on
   * their own merit, so crowning one says nothing new — the useful answer sits one step
   * down: "and if you don't want the curated pick, which is best?". That is also the row
   * AutoGrab takes.
   *
   * Decided here rather than only in the component, because the component re-crowns solely
   * on its score-ordered modes. Under "Smallest" / "Newest" / "Oldest" / "Batch" it leaves
   * this value untouched, so a curated row crowned here would reach the card still marked
   * `best` and render both badges at once.
   */
  const ranked = [...accepted].sort((a, b) => compareReleaseCandidates(a, b, rankOpts))
  const bestPref = ranked.find((r) => !r.seadex && !(r.item?.seadexBest || r.item?.host === 'seadex')) || null

  // Display order matches AutoGrab pick (seed health included when Sort Engine weighs it)
  accepted.sort((a, b) => compareReleaseCandidates(a, b, rankOpts))

  nyaaLog('filter', {
    mediaId,
    episode,
    accepted: accepted.length,
    total: sourceItems.length,
    skipCounts,
    rejectSamples,
    acceptedSample: accepted.slice(0, 5).map(({ item, parsed, preferenceRank: rank, qualityScore, totalScore }) => ({
      title: item.title,
      ep: parsed.episodeNumber,
      group: parsed.releaseGroup,
      rank,
      qualityScore,
      totalScore,
      trusted: !!item.trusted,
      seeders: item.seeders
    }))
  })

  if (!accepted.length) {
    nyaaLog('empty', {
      reason: 'all_filtered',
      mediaId,
      episode,
      skipCounts,
      possibleMatches: possiblePool.length,
      hint: 'Check rejectSamples: no_match = title mismatch, wrong_episode = ep/S# mapping, remake = remake blocked'
    })
  }

  /**
   * @param {{ item: import('./types.js').NyaaItem, parsed?: any, preferenceRank?: number, qualityScore?: number, totalScore?: number, isBatchRow?: boolean, superseded?: boolean, _breakdown?: any, _axis?: any, _codec?: any, _audio?: any, proof?: string, verifiedUnmeasured?: boolean }} row
   * @param {{ possibleMatch?: boolean, rejectReason?: string, uncertainties?: string[], verifiedUnmeasured?: boolean, lastSeenAt?: string | null, staleReason?: string | null }} [extra]
   */
  const toModalRow = (row, extra = {}) => {
    const { item, preferenceRank: rank = 99, qualityScore = 0, totalScore = 0 } = row
    const rankScore = row.preferenceRank != null
      ? computeRankScore(row, rankOpts)
      : 0
    return {
      title: item.title,
      link: item.kind === 'nzb' ? (item.nzbUrl || item.link || '') : normalizeTorrentId(item),
      seeders: item.seeders == null ? null : (Number(item.seeders) || 0),
      // When the source counted them (the index's scrape); the card shows an old count as old.
      seedersAt: item.seedersAt ?? null,
      leechers: 0,
      // What the source listed (Nyaa's completed count); null when it lists none, never an invented 0.
      downloads: item.downloads == null ? null : (Number(item.downloads) || 0),
      hash: item.infoHash || '',
      size: sizeToBytes(item.size),
      date: item.pubDate ? new Date(item.pubDate) : new Date(judgedAt),
      // No source gave a date: `date` is the judge's clock, not an upload time.
      undated: !item.pubDate,
      // The card shows a dash for an undated release, never an invented "now" (UI@47d34e51); the order is unchanged.
      dateKnown: !!item.pubDate,
      accuracy: extra.possibleMatch ? 'low' : (rank <= 5 ? 'high' : 'medium'),
      type: !extra.possibleMatch && bestPref && item.infoHash && bestPref.item.infoHash === item.infoHash ? 'best' : 'alt',
      // The tracker's flag on the uploader, or a group the user trusts by name (`trustedBy: 'group'`, the card's tooltip). The viewer's
      // list is the request's settings (`trustedGroupsOf`): the API ranks for many viewers, never from one stored list.
      trusted: isTrusted(item, row.parsed, trustedGroupsOf(settings)),
      trustedBy: !item.trusted && groupTrusted(item, row.parsed, trustedGroupsOf(settings)) ? 'group' : undefined,
      remake: !!item.remake,
      /**
       * Whole-disc image rather than a playable encode. Still listed (AutoGrab refuses it
       * separately); the card badge is what tells a person looking at the list.
       */
      rawDisc: isRawDiscImage(item.title, row.parsed),
      batch: !!row.isBatchRow,
      // The pack's span and whether `size` is already one file: the card's "~X/ep" and the
      // modal comparator's size term divide by these, as AutoGrab's do.
      episodesCovered: row.spanUnproven ? null : row.episodesCovered,
      sizeIsPerFile: !!item.sizeIsPerFile,
      // The listing page for "Open listing page" (releasePageUrl reads these).
      nyaaUrl: item.nyaaUrl,
      guid: /^https?:\/\//i.test(String(item.guid || '')) ? item.guid : undefined,
      qualityScore,
      totalScore,
      preferenceRank: rank,
      rankScore,
      superseded: !!row.superseded,
      _breakdown: row._breakdown,
      _axis: row._axis,
      _codec: row._codec,
      _audio: row._audio,
      kind: item.kind === 'nzb' ? 'nzb' : 'torrent',
      nzbUrl: item.nzbUrl || (item.kind === 'nzb' ? item.link : undefined),
      usenetUnconfigured: item.kind === 'nzb' && !usenetOn,
      seadex: !!item.seadex,
      seadexBest: !!item.seadexBest,
      // What SeaDex says of the show's HD copies: the window's upscale reading (modalList.js, hdSource.js `windowHdSource`).
      ...(item.hdSource ? { hdSource: item.hdSource } : {}),
      host: item.host,
      fallbackLanguage: !!item.fallbackLanguage,
      languageLabel: item.languageLabel,
      toshoUrl: item.toshoUrl,
      parseObject: row.parsed || undefined,
      possibleMatch: !!extra.possibleMatch,
      rejectReason: extra.rejectReason || undefined,
      // What the walk's file check left open, for the section's why line (possiblyInaccurateWhy).
      uncertainties: extra.uncertainties?.length ? extra.uncertainties : undefined,
      // A stale row's last sighting in the index (the Stale chip's hover).
      lastSeenAt: extra.lastSeenAt || undefined,
      // Why the index no longer serves it (its staleReason), worded by possiblyInaccurateWhy.
      staleReason: extra.staleReason || undefined,
      // Proof beyond the name, and AutoGrab's verified-but-uncounted delivery (see the judged rows above).
      proof: row.proof || undefined,
      verifiedUnmeasured: !!(row.verifiedUnmeasured || extra.verifiedUnmeasured)
    }
  }

  const mapped = accepted.map((row) => toModalRow(row))
  // AutoGrab's verified-but-uncounted delivery the search did not return this time: shown from the walk's record, in the same
  // "Seeders not confirmed" section. A release the search returned is judged as any row (above), never added twice.
  const judgedHashes = new Set(judged.map((row) => String(row.item?.infoHash || '').toLowerCase()).filter(Boolean))
  for (const [infoHash, record] of unmeasuredByHash) {
    if (judgedHashes.has(infoHash)) continue
    const item = { title: record.title || infoHash, infoHash, size: record.size, seeders: record.seeders }
    let parsed = null
    try {
      parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
      if (parsed) parsed = { ...parsed, raw: { ...(parsed.raw || {}), file_name: item.title } }
    } catch {}
    mapped.push(toModalRow({ item, parsed, preferenceRank: 99, qualityScore: 0, totalScore: 0 }, { verifiedUnmeasured: true }))
  }
  // The "Possibly inaccurate" section, shown whenever it has rows (owner, 2026-10-29). First the
  // releases nothing proves although they look like this episode (the walk refused their files,
  // or the index names them by name only), each from the search row when the pool has it, else
  // from the walk's record. Then the title near-misses (wrong season / episode, naming drift,
  // fan re-dubs). Every row is `possibleMatch`: the component keeps them out of the ranked list,
  // so none is crowned "Best Release" or reached by autoplay.
  // Foreign/RAW rows that already resolved stay in their own fold via fallbackLanguage.
  const inPool = new Set(unprovenRows.map((row) => String(row.item.infoHash || '').toLowerCase()))
  for (const [infoHash, { reason, record }] of unprovenByHash) {
    if (!record || inPool.has(infoHash)) continue
    // A stale row carries the index's upload date (`uploaded`); a walk record has none.
    const item = { title: record.title || infoHash, infoHash, size: record.size, seeders: record.seeders, pubDate: record.pubDate || '' }
    // Parsed like every search row: the card and the resolution filter read the parse.
    let parsed = null
    try {
      parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
      if (parsed) parsed = { ...parsed, raw: { ...(parsed.raw || {}), file_name: item.title } }
    } catch {}
    unprovenRows.push({ item, parsed, reject: reason, uncertainties: record.uncertainties, lastSeenAt: record.lastSeenAt, staleReason: record.staleReason })
  }
  const nearMisses = [...possiblePool.filter((row) => row.reject === ALWAYS_SURFACED_REJECT),
    ...possiblePool.filter((row) => row.reject !== ALWAYS_SURFACED_REJECT)].slice(0, POSSIBLE_MATCH_CAP)
  const surfacing = [...unprovenRows, ...nearMisses]
  if (surfacing.length) {
    const seen = new Set(mapped.map((r) => r.hash || r.link || r.title))
    for (const row of surfacing) {
      const key = row.item.infoHash || row.item.link || row.item.title
      if (seen.has(key)) continue
      seen.add(key)
      mapped.push(toModalRow(
        { item: row.item, parsed: row.parsed, preferenceRank: 99, qualityScore: 0, totalScore: 0 },
        { possibleMatch: true, rejectReason: row.reject, uncertainties: row.uncertainties, lastSeenAt: row.lastSeenAt, staleReason: row.staleReason }
      ))
    }
  }

  // Private-tracker-only releases (owner 2026-11-03: "kept anyways but displayed in its own section that is shown after usenet"): no
  // magnet, no NZB, so nothing in the app can download them; the tracker's domain is all that is shown (`privateTracker`).
  const listedHashes = new Set(mapped.map((r) => String(r.hash || '').toLowerCase()).filter(Boolean))
  for (const answer of privateAnswers) {
    if (listedHashes.has(answer.infoHash)) continue
    const listed = listedPrivate.get(answer.infoHash)
    const item = { title: answer.title, infoHash: answer.infoHash, size: answer.size ?? listed?.size ?? null, seeders: null, pubDate: answer.pubDate || listed?.pubDate || '', kind: 'torrent' }
    let parsed = null
    try {
      parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
      if (parsed) parsed = { ...parsed, raw: { ...(parsed.raw || {}), file_name: item.title } }
    } catch {}
    mapped.push({ ...toModalRow({ item, parsed, preferenceRank: 99, qualityScore: 0, totalScore: 0 }), link: '', nzbUrl: undefined, trusted: false,
      trustedBy: undefined, host: answer.tracker, privateTracker: answer.tracker })
  }

  return mapped.filter((r) => r.link || r.hash || r.nzbUrl)
}
