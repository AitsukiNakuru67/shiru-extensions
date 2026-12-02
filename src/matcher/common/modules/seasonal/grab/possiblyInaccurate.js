/**
 * "Possibly inaccurate": releases that look like the target but that Shiru cannot prove.
 *
 * Three kinds of row land here, and none of them is ever crowned "Best Release" or taken by
 * AutoGrab:
 *
 *   - releases AutoGrab's verified walk inspected and refused for lack of proof only: the
 *     files read ambiguous for this episode (`delivery_unproven`), or the release was above
 *     the size ceiling and its files read ambiguous too (`over_size_band`, an oversized-tier
 *     pick or a pack-tier pick). A release the walk proved wrong (contradicted, unsafe),
 *     measured dead, found deleted on nyaa or could not read (metadata unavailable) is not
 *     "possibly" right and stays out;
 *   - the release index's name-only answers (its tier 5, about 90% precise), once the index
 *     API is hosted (`setReleaseIndexNameOnlySource`; nothing is connected until then);
 *   - the modal's own title near-misses (wrong season / episode, naming drift, fan re-dubs);
 *   - the modal's rows whose identity the shared judgement leaves undecided (`MODAL_IDENTITY_UNPROVEN`, modalJudge.js): the
 *     modal hides a release only when it is judged the wrong show or episode (owner, 2026-10-31);
 *   - the release index's stale rows: releases earlier monthly runs listed and the latest one no longer finds, kept at the top
 *     of the section with their own chip instead of dropped (owner 2026-11-03, `setReleaseIndexStaleSource`).
 *
 * The walk-refusal rule is shared with the strict benchmark (`scripts/benchmark-verdict.mjs`),
 * which counts the same shows apart from PASS. Nothing here feeds a decision: the walk has
 * already refused these releases, and the section only shows them.
 */

export const POSSIBLY_INACCURATE_TITLE = 'Possibly inaccurate'

/** Section badges, by the reason a row is in the section, in plain words (owner 2026-11-02: no internals). */
export const POSSIBLY_INACCURATE_BADGE = Object.freeze({
  // The files were read and did not show the episode; a big pack reads the same (its size is no part of the reason).
  files_unproven: 'Episode not confirmed',
  oversized_unproven: 'Episode not confirmed',
  index_name_only: 'Name match only',
  // The name matches, but it is also a related work's name and nothing else on the line tells them apart (`resolve.js`).
  shared_relation_alias: 'Maybe a related show',
  // `listingRefusal` (pick.js): an adult tracker's row for a non-adult show that nothing proves, and an NZB nothing can read.
  adult_tracker_unproven: 'Show not confirmed',
  unread_delivery_unverified: 'Episode not confirmed',
  // A pack naming no episode on a show numbered across TVDB's seasons (`One Piece - Season 13`, `Vol001`: modalJudge.js PACK_SLOT_UNPROVEN).
  pack_slot_unproven: 'Episode not confirmed',
  wrong_episode: 'Other episode?',
  wrong_season: 'Other season?',
  derivative_work: 'Fan re-dub',
  // Earlier index runs listed it, the latest doesn't (owner 2026-11-03: "a different colored label named stale").
  stale: 'Stale',
  // A proven file holding several episodes, set aside because a single-episode copy was found (owner R115, 2026-11-11: "If there are
  // exact episodes put the groups in possibly inaccurate").
  joined_file: 'Several episodes in one file'
})

/** The reason of the index's stale rows: first in the section, never taken by AutoGrab. */
export const STALE_REASON = 'stale'

/** The badge for a row of the section; any other title near-miss reads "Name differs". */
export function possiblyInaccurateBadge (reason) {
  return Object.hasOwn(POSSIBLY_INACCURATE_BADGE, String(reason)) ? POSSIBLY_INACCURATE_BADGE[reason] : 'Name differs'
}

/** The badge's chip class in the card palette (TorrentCard.svelte): Stale in its own colour, every other reason the caution one. */
export function possiblyInaccurateTone (reason) {
  return reason === STALE_REASON ? 'chip-bad' : 'chip-warn'
}

/** "12 Oct", with the year when it isn't this one; '' for no date. @param {unknown} value @param {Date} [today] */
export function lastSeenDay (value, today = new Date()) {
  const d = new Date(/** @type {any} */ (value))
  if (!value || !Number.isFinite(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) }).format(d)
}

/** The walk's refusals the section shows (`walkUnprovenReason`). */
export const WALK_UNPROVEN_REASONS = Object.freeze(['files_unproven', 'oversized_unproven'])

/**
 * The walk's own delivery of a release whose files it verified but whose seeders no tracker or peer could count
 * (`verified_delivery_availability_unknown`, verifiedSelection.js). Not "possibly inaccurate": the modal shows it in its own
 * section, "Seeders not confirmed — check manually" (owner, 2026-11-01: "output them but in a different section for user to
 * check manually maybe they have seeds"). Kept in the same per-episode record so it reaches the modal the same way.
 */
export const SEEDERS_UNMEASURED = 'seeders_unmeasured'
/**
 * A joined multi-episode file the walk proved and held while a single-episode copy was still possible (`joined_file_held`,
 * verifiedSelection.js JOINED_FILE_HELD, owner rule 44 `preferSingle`), when a single-episode copy was then delivered: shown in the section
 * with its span (owner R115, 2026-11-11: "If there are exact episodes put the groups in possibly inaccurate"). Not a walk refusal for lack
 * of proof (`WALK_UNPROVEN_REASONS`, which the strict benchmark counts): its files were proven, only the single copy went first.
 */
export const JOINED_FILE = 'joined_file'
/** Every reason a stored record may carry. */
const RECORD_REASONS = Object.freeze([...WALK_UNPROVEN_REASONS, SEEDERS_UNMEASURED, JOINED_FILE])

/** Records kept per episode; the walk inspects at most 15 releases. */
const RECORD_CAP = 15

/**
 * Why a delivery attempt is "possibly inaccurate", or null: refused only because its files do
 * not prove the target's episode. `oversized` says the pick sat above the size ceiling (the
 * oversized tier or the pack tier); an attempt refused `over_size_band` is oversized by its
 * reason. The one definition the walk's record and the benchmark's bucket both read.
 *
 * @param {{ decision?: string, reason?: string, verdict?: string | null, oversized?: boolean }} attempt
 * @returns {'files_unproven' | 'oversized_unproven' | null}
 */
export function walkUnprovenReason ({ decision, reason, verdict, oversized = false } = {}) {
  if (decision === 'accepted' || verdict !== 'ambiguous') return null
  if (reason === 'over_size_band') return 'oversized_unproven'
  if (reason === 'delivery_unproven') return oversized ? 'oversized_unproven' : 'files_unproven'
  return null
}

/** True when the pick that produced an attempt sat above the size ceiling (`pick.js`). */
export function pickAboveCeiling (pick) {
  return !!pick && (!!pick.sizeFallback || pick.selectedFilesSize?.pending === true)
}

/**
 * True when a walk attempt was oversized: its pick sat above the ceiling, or the walk set it aside for its measured size (the
 * `sizeSetAside` mark, profile v85: the attempt then keeps its own reason, `delivery_unproven`, instead of `over_size_band`).
 * @param {{ sizeSetAside?: boolean } | null | undefined} attempt
 * @param {any} pick
 */
export function attemptOversized (attempt, pick) {
  return attempt?.sizeSetAside === true || pickAboveCeiling(pick)
}

const hashOf = (/** @type {unknown} */ value) => {
  const hash = String(value || '').trim().toLowerCase()
  return /^[a-f0-9]{40}$/.test(hash) ? hash : null
}

/**
 * The records the app keeps about one walk (`selectVerifiedRelease`): one per release it refused
 * for lack of proof, newest walk only. The delivered release is never one of them.
 *
 * @param {{ attempts?: any[], result?: any } | null | undefined} walk
 * @param {string} [seenAt]
 */
export function possiblyInaccurateFromWalk (walk, seenAt = new Date().toISOString()) {
  const delivered = hashOf(walk?.result?.item?.infoHash)
  /** @type {any[]} */
  const records = []
  // A delivery whose swarm nobody could count: kept first, so the cap never drops it (`SEEDERS_UNMEASURED`).
  if (delivered && walk?.reason === 'verified_delivery_availability_unknown') {
    const item = walk.result.item
    records.push({ infoHash: delivered, title: item?.title, reason: SEEDERS_UNMEASURED, size: item?.size, seeders: item?.seeders, seenAt })
  }
  for (const attempt of Array.isArray(walk?.attempts) ? walk.attempts : []) {
    const item = attempt?.result?.item
    // A joined file held for a single-episode copy that was then delivered (R115): listed with the span its file states.
    if (delivered && attempt?.reason === 'joined_file_held') {
      const infoHash = hashOf(item?.infoHash)
      const joined = (attempt?.inspection?.verification?.selectedFiles || []).map((/** @type {any} */ file) => file?.joined).find(Boolean)
      if (infoHash && infoHash !== delivered && !records.some((prior) => prior.infoHash === infoHash)) {
        records.push({ infoHash, title: item?.title, reason: JOINED_FILE, size: item?.size, seeders: item?.seeders, seenAt,
          span: joined ? { lo: joined.lo, hi: joined.hi } : null })
      }
      continue
    }
    const reason = walkUnprovenReason({
      decision: attempt?.decision,
      reason: attempt?.reason,
      verdict: attempt?.inspection?.verification?.verdict,
      oversized: attemptOversized(attempt, attempt?.result?.pick)
    })
    const infoHash = hashOf(item?.infoHash)
    if (!reason || !infoHash || infoHash === delivered || records.some((prior) => prior.infoHash === infoHash)) continue
    records.push({ infoHash, title: item?.title, reason, size: item?.size, seeders: item?.seeders, seenAt,
      uncertainties: attempt?.inspection?.verification?.uncertainties })
  }
  return sanitizePossiblyInaccurate(records)
}

/** The inspection's open questions a record keeps: bounded codes (`manifest_unproven_season_numbering`). */
export function uncertaintyCodes (list) {
  return [...new Set((Array.isArray(list) ? list : []).map((code) => String(code ?? '').trim())
    .filter((code) => /^[a-z0-9_:]{1,80}$/.test(code)))].slice(0, 8)
}

/**
 * Why a row sits in the section: one plain sentence for the badge's tooltip, or '' when the badge already says it. What the file check left open stays in the record
 * (`uncertainties`) and out of the words (owner 2026-11-02: no internals).
 * @param {string | undefined} reason the row's `rejectReason`
 * @param {string[] | undefined} [_uncertainties] the record's `uncertainties`, not worded
 * @param {{ lastSeenAt?: string | null, staleReason?: string | null } | null} [row] a stale row's last sighting and the index's reason
 */
export function possiblyInaccurateWhy (reason, _uncertainties = [], row = null) {
  if (reason === STALE_REASON) return staleWhy(row?.staleReason, row?.lastSeenAt)
  if (reason === 'files_unproven' || reason === 'oversized_unproven' || reason === 'unread_delivery_unverified') return 'Its files don\'t show which episode it is.'
  // Every other badge says it all (owner 2026-11-02: no tooltip repeats its label), so it carries no sentence.
  if (reason === 'adult_tracker_unproven') return 'From an adult site, and nothing confirms the show.'
  if (reason === 'pack_slot_unproven') return 'Its name doesn\'t say which episodes it holds.'
  // R115: the file holds this episode among others; a single-episode copy was found, so it is not the pick.
  if (reason === JOINED_FILE) {
    const span = row?.span
    return Number.isSafeInteger(span?.lo) && Number.isSafeInteger(span?.hi) ? `Holds episodes ${span.lo}-${span.hi} in one file; a single-episode download was picked.`
      : 'Holds several episodes in one file; a single-episode download was picked.'
  }
  return ''
}

/**
 * A stale row's hover words, from the index's `staleReason` (src/live/episode-answers.mjs staleReasonOf; stale audit 2026-11-06: every
 * stale row then read "not in the newest Shiru answer" while all were still listed). A reason the words do not know (an older row, a
 * build switch) keeps the older "Not seen since <day>".
 * @param {string | null | undefined} staleReason @param {string | null | undefined} lastSeenAt @param {Date} [today]
 */
export function staleWhy (staleReason, lastSeenAt, today = new Date()) {
  const day = lastSeenDay(lastSeenAt, today)
  const why = String(staleReason || '')
  const said = why.startsWith('still found, another copy') ? 'Still listed, but a newer check picked another copy.'
    : why.startsWith('still found, nothing') ? 'Still listed, but the newest check picked nothing for this episode.'
      : why === 'refused: no_seeders' ? 'The newest check found no seeders.'
        : why.startsWith('refused:') ? 'The newest check turned it down.'
          : why.startsWith('tried, not delivered') ? 'The newest check opened it and could not confirm the episode.'
            : why === 'no longer found' ? 'The newest check no longer finds it.'
              // A build switch (src/live/build-import.mjs carryStale): live 2026-11-07, 22,8xx rows read "Not seen since 7 Nov".
              : why === 'not in the new build' ? 'The latest full re-check of the catalog no longer finds it.'
                : ''
  if (!said) return day ? `Not seen since ${day}` : ''
  return day ? `Last picked ${day}. ${said}` : said
}

/**
 * The fixed fields of a stored record, or nothing: the ledger re-reads every record it is
 * handed through this, so a malformed event cannot store more.
 * @param {unknown} list
 */
export function sanitizePossiblyInaccurate (list) {
  if (!Array.isArray(list)) return []
  /** @type {any[]} */
  const out = []
  for (const row of list) {
    const infoHash = hashOf(row?.infoHash)
    const reason = String(row?.reason || '')
    if (!infoHash || !RECORD_REASONS.includes(reason) || out.some((prior) => prior.infoHash === infoHash)) continue
    const seeders = Number(row?.seeders)
    out.push({
      infoHash,
      title: String(row?.title || '').slice(0, 500),
      reason,
      size: typeof row?.size === 'number' || typeof row?.size === 'string' ? row.size : null,
      seeders: Number.isFinite(seeders) && seeders >= 0 ? seeders : null,
      seenAt: typeof row?.seenAt === 'string' ? row.seenAt.slice(0, 40) : null,
      uncertainties: uncertaintyCodes(row?.uncertainties),
      // The episodes a joined file holds (`joined_file`): `{ lo, hi }`, whole numbers, lo below hi.
      ...(reason === JOINED_FILE && Number.isSafeInteger(row?.span?.lo) && Number.isSafeInteger(row?.span?.hi) && row.span.lo < row.span.hi
        ? { span: { lo: row.span.lo, hi: row.span.hi } } : {})
    })
    if (out.length >= RECORD_CAP) break
  }
  return out
}

/** @type {((target: any) => Array<{ btih: string, name?: string, size?: number | string | null }>) | null} */
let nameOnlySource = null

/**
 * Connect (or, with null, disconnect) the release index's name-only answers (tier 5):
 * `(target) => [{ btih, name, size }]`. The app connects the hosted index API here once it exists;
 * until then nothing is connected ("API only, wait for hosting"). These answers are about 90%
 * precise, so they are shown in the section and never accepted.
 */
export function setReleaseIndexNameOnlySource (fn) {
  nameOnlySource = typeof fn === 'function' ? fn : null
}

/**
 * The index's name-only answers for the target's episode, as `{ infoHash, title, size }`: the name
 * and size let the section list a release the search did not return. None when nothing is
 * connected, and none when the source fails.
 */
export function releaseIndexNameOnlyAnswers (target) {
  if (!nameOnlySource || !target) return []
  try {
    const rows = nameOnlySource(target)
    /** @type {Array<{ infoHash: string, title: string | null, size: number | string | null }>} */
    const out = []
    for (const row of Array.isArray(rows) ? rows : []) {
      const infoHash = hashOf(row?.btih)
      if (!infoHash || out.some((prior) => prior.infoHash === infoHash)) continue
      out.push({ infoHash, title: typeof row?.name === 'string' && row.name.trim() ? row.name.trim().slice(0, 500) : null,
        size: typeof row?.size === 'number' || typeof row?.size === 'string' ? row.size : null })
    }
    return out
  } catch {
    return []
  }
}

/** @type {((target: any) => Array<{ btih: string, name?: string, size?: number | string | null, seeders?: number | null, lastSeenAt?: string | null, uploaded?: string | null }>) | null} */
let staleSource = null

/** Connect (or, with null, disconnect) the release index's stale rows for an episode (`releaseIndexClient.js` `staleRows`). */
export function setReleaseIndexStaleSource (fn) {
  staleSource = typeof fn === 'function' ? fn : null
}

/**
 * Whether Nyaa listed a stale release after the check that missed it: a Nyaa check that found it, made at or after it went missing
 * (`staleSince`, else its last sighting). Such a release is no unknown: it is shown where its own checks place it, not as Stale, and
 * the index logs the miss as a search bug. Stale is left for a release nobody could confirm since (owner 2026-11-07: "originally i
 * wanted just to preserve things that were detected one time but the other one didnt"; shiru-ui decisions #12b/#12c on his behalf).
 * @param {{ existence?: { status?: string | null, checkedAt?: string | null } | null, staleSince?: string | null, lastSeenAt?: string | null } | null} row
 */
export function staleListed (row) {
  if (row?.existence?.status !== 'present') return false
  const checked = Date.parse(String(row.existence.checkedAt || ''))
  if (!Number.isFinite(checked)) return false
  const since = Date.parse(String(row.staleSince || row.lastSeenAt || ''))
  return !Number.isFinite(since) || checked >= since
}

/**
 * The index's stale rows for the target's episode, as `{ infoHash, title, size, seeders, lastSeenAt }`: listed by earlier runs, not
 * by the latest. Shown first in the section, never taken. None when nothing is connected, and none when the source fails.
 */
export function releaseIndexStaleAnswers (target) {
  if (!staleSource || !target) return []
  try {
    /** @type {Array<{ infoHash: string, title: string | null, size: number | string | null, seeders: number | null, lastSeenAt: string | null, pubDate: string }>} */
    const out = []
    const rows = staleSource(target)
    for (const row of Array.isArray(rows) ? rows : []) {
      const infoHash = hashOf(row?.btih)
      if (!infoHash || out.some((prior) => prior.infoHash === infoHash)) continue
      const seeders = Number(row?.seeders)
      out.push({ infoHash, title: typeof row?.name === 'string' && row.name.trim() ? row.name.trim().slice(0, 500) : null,
        size: typeof row?.size === 'number' || typeof row?.size === 'string' ? row.size : null,
        seeders: row?.seeders != null && Number.isFinite(seeders) && seeders >= 0 ? seeders : null,
        lastSeenAt: typeof row?.lastSeenAt === 'string' ? row.lastSeenAt.slice(0, 40) : null,
        staleReason: typeof row?.staleReason === 'string' ? row.staleReason.slice(0, 80) : null,
        staleSince: typeof row?.staleSince === 'string' ? row.staleSince.slice(0, 40) : null,
        // Its last Nyaa check (the index's existence state): decides whether it is shown as Stale (`staleListed`).
        existence: row?.existence && typeof row.existence === 'object'
          ? { status: typeof row.existence.status === 'string' ? row.existence.status : null, checkedAt: typeof row.existence.checkedAt === 'string' ? row.existence.checkedAt.slice(0, 40) : null }
          : null,
        nyaa: Number.isSafeInteger(row?.nyaa) && row.nyaa > 0 ? row.nyaa : null,
        trusted: typeof row?.trusted === 'boolean' ? row.trusted : null,
        pubDate: typeof row?.uploaded === 'string' ? row.uploaded.slice(0, 40) : '' })
    }
    return out
  } catch {
    return []
  }
}
