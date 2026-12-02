/**
 * What the search modal shows, decided outside the component so a selftest can hold it.
 *
 * Every function here is a rule from the owner's modal spec (2026-08 .. 2026-10) that used to
 * live inline in `TorrentResults.svelte` / `TorrentCard.svelte`, where nothing could test it:
 * the resolution relaxation (C7), hiding superseded revisions (B8), the unconfirmed-seeder
 * fold (C5), the per-episode size of a pack (C9), the release-page link (C12), the section
 * chip (C10) and which card wears the "Best Release" badge (C1).
 *
 * Plain-Node loadable: only pure grab modules are imported.
 */
import { matchesPreferredResolution, detectResolution, detectReleaseVersion, detectSourceClass, resolutionLadder } from './releaseQuality.js'
import { NAMED_UPSCALE } from './hdSource.js'
import { bytesPerEpisode, sizeMeasuresOneFile, releaseIdentity } from './variety.js'
import { foldAlnum } from './titleNormalize.js'

/**
 * Below this many rows at the chosen resolution the modal shows every resolution instead.
 *
 * Three, the same bar the modal already uses for "the list came back thin" (the ameNZB hint).
 * One or two rows is not a choice; a blank list at 1080p for a show that only exists at 720p
 * is the failure the owner reported.
 */
export const MIN_ROWS_AT_RESOLUTION = 3

/**
 * The resolution the modal applies, from the same source AutoGrab reads.
 *
 * AutoGrab gates on `settings.seasonal.resolution` (or the target's own), so the modal does
 * too; the toolbar's Quality menu is an override for this modal session only. The old source,
 * `rssQuality`, was a second setting with its own default, so the two could disagree about
 * what "my resolution" was without either being wrong by its own lights.
 *
 * @param {{ seasonal?: { resolution?: string } } | null | undefined} settings
 * @param {string | null | undefined} [override] the modal's session override; `''` = Any
 * @returns {string} '' for Any
 */
export function modalResolution (settings, override) {
  if (override != null) return String(override)
  return String(settings?.seasonal?.resolution ?? '')
}

/**
 * Keep the rows at the chosen resolution — unless too few are, then keep everything.
 *
 * AutoGrab's rule is a ladder (`resolutionLadder` in the picker): the preferred rung first,
 * then the others, never an empty answer while any release exists. The modal is a list, so
 * the same rule reads as: show the preferred rung when it is a real choice, otherwise show
 * all resolutions and say so. Ordering inside the relaxed list still puts the preferred
 * resolution first, because the comparator's identity prelude gates on the same setting.
 *
 * `count` decides what "too few" counts (the caller passes the rows that would reach the main
 * list — alive torrents — so a fold full of dead copies does not hold the filter shut).
 *
 * @template T
 * @param {T[]} rows
 * @param {string} wantRes '' for Any
 * @param {{ min?: number, count?: (rows: T[]) => number }} [opts]
 * @returns {{ rows: T[], relaxed: boolean, matched: number, wanted: string }}
 */
export function relaxResolution (rows, wantRes, opts = {}) {
  const list = Array.isArray(rows) ? rows : []
  const wanted = String(wantRes || '').replace(/p$/i, '')
  if (!wanted) return { rows: list, relaxed: false, matched: list.length, wanted: '' }
  const min = opts.min ?? MIN_ROWS_AT_RESOLUTION
  // `resolutionRung` (the upscale reading): a native copy of a show whose HD is an upscale is at the chosen resolution's place too.
  // R118 ("curated should win"): a curated best row (e.g. a 576p DVD download when the viewer asks for 1080p) is never dropped from the list.
  const at = list.filter((/** @type {any} */ r) => Number(r?.resolutionRung) === 2 ||
    (r?.seadexBest === true && !NAMED_UPSCALE.test(String(r?.title || ''))) ||
    matchesPreferredResolution(r?.title, r?.parseObject, wanted))
  const matched = typeof opts.count === 'function' ? opts.count(at) : at.length
  if (matched >= min) return { rows: at, relaxed: false, matched, wanted }
  return { rows: list, relaxed: true, matched, wanted }
}

/**
 * The release window's resolution place for one row under the upscale reading (owner R117 "an upscaled 1080p is not a real 1080p",
 * R118 "curated should win or otherwise the native resolution should win if its an upscale", R135), as the picker's ladder reads it
 * (pick.js `ledger.nativeOverUpscale`): 2 = a copy below 720p of a show whose HD copies are upscales (`hdSource` 'upscale'), unless it is
 * the HD master made smaller (a WEB-DL, WEBRip, Blu-ray or remux source that is not the curated best); 1 = the chosen resolution;
 * 0 = the rest; -1 = a copy whose own name says it is upscaled or AI-processed, whatever SeaDex says. Per row, so the order stays
 * transitive. Inert ('' chosen resolution, Any) as the resolution gate is.
 * @param {any} row
 * @param {string} wantRes
 * @param {'upscale' | 'real' | 'upscale-part' | null} reading `windowHdSource` of the episode
 * @returns {-1 | 0 | 1 | 2}
 */
export function resolutionRung (row, wantRes, reading) {
  const wanted = String(wantRes || '').replace(/p$/i, '')
  const title = String(row?.title || '')
  if (NAMED_UPSCALE.test(title)) return -1
  // R118 ("curated should win or otherwise the native resolution should win if its an upscale"), as the picker's `curatedBestPreferred`:
  // where HD is an upscale the curated best takes the top place whatever it states (the curated 1080p Blu-ray of an upscaled show), so
  // autoplay, which takes the head of this order, plays it and not a non-curated native copy (review-266). Outside an upscale reading a
  // curated best still holds the chosen resolution's place (rung 1, e.g. Gintama's 576p DVD curated copy beside 1080p rows), so it is
  // neither dropped nor outranked by plain 1080p copies, while the viewer's last-played group at 1080p keeps R13 ("Last used > Curated Best").
  if (wanted && row?.seadexBest === true) return reading === 'upscale' ? 2 : 1
  if (reading === 'upscale' && wanted) {
    const derived = row?.seadexBest !== true && ['webdl', 'webrip', 'bd', 'remux'].includes(detectSourceClass(title, row?.parseObject))
    const native = resolutionLadder(wanted).some((step) => Number(step) < 720 && matchesPreferredResolution(title, row?.parseObject, step))
    if (native && !derived) return 2
  }
  return matchesPreferredResolution(title, row?.parseObject, wanted) ? 1 : 0
}

/**
 * The episode a row states, as one number, or `null` for a pack / an unnumbered row.
 * @param {any} row
 */
function statedSingleEpisode (row) {
  const ep = row?.parseObject?.episode_number ?? row?.parsed?.episodeNumber
  if (Array.isArray(ep)) return ep.length === 1 ? Number(ep[0]) : null
  if (ep == null || ep === '') return null
  const n = Number(String(ep).replace(/v\d+$/i, ''))
  return Number.isFinite(n) ? n : null
}

/**
 * Hide a release its own group has replaced (v1 when the v2 is here), unless the newer copy
 * is dead and this one is the only live copy (owner B8).
 *
 * Keyed on group + the episode the release *states* + resolution, the same narrow key the
 * picker's `markOwnRevisions` uses (plus resolution: a 720p v1 is not replaced by a 1080p
 * v2). Packs state no single episode and are never hidden. The pool-wide `superseded` mark is
 * not used here: it keys on the resolved episode, so a group's v2 of one episode marks its
 * season pack too — fine as a score term, wrong as a reason to remove a row.
 *
 * @template T
 * @param {T[]} rows
 * @param {(row: T) => boolean} isAlive
 * @returns {{ visible: T[], hidden: T[] }}
 */
export function hideSupersededRevisions (rows, isAlive) {
  const list = Array.isArray(rows) ? rows : []
  const alive = typeof isAlive === 'function' ? isAlive : () => true
  /** @param {any} r */
  const keyOf = (r) => {
    const group = String(r?.parseObject?.release_group ?? r?.parsed?.releaseGroup ?? '').trim().toLowerCase()
    if (!group || group === 'no group') return null
    const ep = statedSingleEpisode(r)
    if (ep == null) return null
    return `${r?.kind || 'torrent'}|${group}|${ep}|${detectResolution(r?.title, r?.parseObject) || '?'}`
  }
  const meta = list.map((r) => ({ r, key: keyOf(r), version: detectReleaseVersion(/** @type {any} */ (r)?.title, /** @type {any} */ (r)?.parseObject) }))
  /** Newest version per key that has a live copy. @type {Map<string, number>} */
  const newestLive = new Map()
  for (const { r, key, version } of meta) {
    if (!key || !alive(r)) continue
    if (!(newestLive.get(key) >= version)) newestLive.set(key, version)
  }
  /** @type {T[]} */ const visible = []
  /** @type {T[]} */ const hidden = []
  for (const { r, key, version } of meta) {
    // Replaced only by a newer copy someone can actually download. A dead v2 replaces
    // nothing: hiding the live v1 behind it would leave the episode unreachable.
    if (key && newestLive.has(key) && version < /** @type {number} */ (newestLive.get(key))) hidden.push(r)
    else visible.push(r)
  }
  return { visible, hidden }
}

/**
 * The key that makes two rows copies of one release, looser than `releaseIdentity`.
 *
 * The same upload reaches the pool from several indexes, re-hashed or re-titled: a CRC added
 * or dropped, `.mkv` on the end, a revision tag. `dedupeByIdentity` (hash or exact folded
 * title) catches the exact repeats; this catches the copies.
 * @param {any} row
 */
export function releaseCopyKey (row) {
  const title = String(row?.title || '')
    .replace(/\[[0-9a-f]{8}\]/gi, ' ')
    .replace(/\.(?:mkv|mp4|avi|m4v|webm)$/i, '')
  const folded = foldAlnum(title)
  return folded ? `${releaseIdentity(row).kind}:${folded}` : ''
}

/**
 * Split off the copies whose seeders nobody measured (owner C5: "Unconfirmed-seeder copies
 * in a separate folded tab").
 *
 * A row with `seeders == null` still counts normally (B5): it is unknown, not dead. What
 * folds is a *duplicate copy* with no count — when another copy of the same release has a
 * measured count, or, among copies all unmeasured, every one after the first. The first-ranked
 * copy stays in the list, so the release itself is never hidden.
 *
 * @template T
 * @param {T[]} rows ranked best-first
 * @returns {{ rows: T[], unconfirmed: T[] }}
 */
export function splitUnconfirmedCopies (rows) {
  const list = Array.isArray(rows) ? rows : []
  const unmeasured = (/** @type {any} */ r) => r?.seeders == null && r?.kind !== 'nzb'
  /** Keys with at least one measured copy. */
  const measured = new Set()
  for (const r of list) {
    const k = releaseCopyKey(r)
    if (k && !unmeasured(r)) measured.add(k)
  }
  const kept = new Set()
  /** @type {T[]} */ const out = []
  /** @type {T[]} */ const unconfirmed = []
  for (const r of list) {
    const k = releaseCopyKey(r)
    if (k && unmeasured(r) && (measured.has(k) || kept.has(k))) {
      unconfirmed.push(r)
      continue
    }
    if (k) kept.add(k)
    out.push(r)
  }
  return { rows: out, unconfirmed }
}

/**
 * Whether a torrent row belongs in "Seeders not confirmed — check manually" (owner, 2026-11-01: "output them but in a different
 * section for user to check manually maybe they have seeds"): something beyond its name stands behind it, AutoGrab's walk
 * verified its files (`verifiedUnmeasured`) or a proof admits it (`proof`: the release index's hash, SeaDex's listing, the
 * episode's own title), and nobody has a seeder count for it, the listing showing none (`null`) or zero. A dead row nothing
 * proves stays "Unseeded"; a row whose count is above zero is in the list. The section only shows rows: it proves nothing.
 * @param {any} r
 */
export function unmeasuredProven (r) {
  if (!r || r.kind === 'nzb' || r.possibleMatch || r.usenetUnconfigured) return false
  if (!r.verifiedUnmeasured && !r.proof) return false
  return r.seeders == null || Number(r.seeders) === 0
}

/**
 * Split the torrent rows of the "Seeders not confirmed" section off the rest (`unmeasuredProven`), order kept.
 * @template T
 * @param {T[]} rows
 * @returns {{ rows: T[], unmeasured: T[] }}
 */
export function splitUnmeasuredProven (rows) {
  const list = Array.isArray(rows) ? rows : []
  return { rows: list.filter((r) => !unmeasuredProven(r)), unmeasured: list.filter((r) => unmeasuredProven(r)) }
}

/**
 * Split the Usenet rows (an NZB, or a row offered only over Usenet) off the torrents, by kind. Never by key: Anime Tosho lists
 * a release's NZB under the torrent's own info hash, and a hash key took every torrent with a Usenet copy out of the list with
 * its NZB (Tsuihou Sareta ep 3, 2026-11-01: SubsPlease / Erai-raws / ASW gone, one card left). The torrent stays in the
 * torrent list; its Usenet copy is the card's DIRECT button and the NZB row in the Usenet section.
 * @template T
 * @param {T[]} rows
 * @returns {{ usenet: T[], torrents: T[] }}
 */
export function splitUsenetRows (rows) {
  const list = Array.isArray(rows) ? rows : []
  const isUsenet = (/** @type {any} */ r) => r?.kind === 'nzb' || !!r?.usenetUnconfigured
  return { usenet: list.filter(isUsenet), torrents: list.filter((r) => !isUsenet(r)) }
}

/**
 * The route a click on a modal row downloads by: `'nzb'` or `'torrent'` (owner 2026-11-01: "make a setting that would allow
 * for default setting to download from NZB or torrent"; right-click picks the other). The setting is the one AutoGrab's
 * tie-break reads (`usenet.preferDelivery`), so the modal and AutoGrab never prefer different routes. An NZB row is Usenet; a
 * torrent with no Usenet copy, or with Usenet unable to download, is a torrent. Otherwise: "Prefer Usenet" takes the NZB,
 * "Prefer torrent" the torrent, and "Auto" the torrent while its swarm is alive and the NZB when it is dead.
 * @param {any} row
 * @param {{ usenetReady?: boolean, prefer?: string, alive?: boolean }} [opts]
 * @returns {'nzb' | 'torrent'}
 */
export function modalDeliveryRoute (row, opts = {}) {
  if (row?.kind === 'nzb') return 'nzb'
  if (!row?.nzbUrl || !opts.usenetReady) return 'torrent'
  if (opts.prefer === 'usenet') return 'nzb'
  if (opts.prefer === 'torrent') return 'torrent'
  return opts.alive === false ? 'nzb' : 'torrent'
}

/** How long a seeder count the user checked by hand stands in for the listing's missing one. */
export const SEEDER_CHECK_TTL_MS = 24 * 60 * 60 * 1000
const SEEDER_CHECKS_KEY = 'shiru:seederChecks'
const SEEDER_CHECKS_CAP = 500

/**
 * The seeder counts checked by hand (owner, 2026-10-31: "expose a check seeders button that will do that and save the new
 * seeders"), by info hash: `{ seeders, at }`. Stored in `localStorage`, bounded, newest kept.
 * @returns {Record<string, { seeders: number, at: number }>}
 */
export function readSeederChecks () {
  try {
    const parsed = JSON.parse(globalThis.localStorage?.getItem(SEEDER_CHECKS_KEY) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * Save checked counts (`{ hash: seeders }`), each stamped now.
 * @param {Record<string, number>} counts
 * @param {number} [now]
 */
export function saveSeederChecks (counts, now = Date.now()) {
  const map = readSeederChecks()
  for (const [hash, seeders] of Object.entries(counts || {})) {
    const h = String(hash || '').toLowerCase()
    const n = Number(seeders)
    if (/^[a-f0-9]{40}$/.test(h) && Number.isFinite(n) && n >= 0) map[h] = { seeders: n, at: now }
  }
  const entries = Object.entries(map).sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0)).slice(0, SEEDER_CHECKS_CAP)
  try { globalThis.localStorage?.setItem(SEEDER_CHECKS_KEY, JSON.stringify(Object.fromEntries(entries))) } catch {}
}

/**
 * The user's own hand checks with the counts other users shared through the release index (owner 2026-11-01: one user's Check
 * seeders updates the count for everyone): per hash, the more recent check wins.
 * @param {Record<string, { seeders: number, at: number }>} local
 * @param {Record<string, { seeders: number, at: number }>} shared
 */
export function mergeSeederChecks (local, shared) {
  const out = { ...(local || {}) }
  for (const [hash, check] of Object.entries(shared || {})) {
    if (!out[hash] || Number(out[hash].at) < Number(check.at)) out[hash] = check
  }
  return out
}

/**
 * Put a recent hand check on a row whose listing has no count or zero: its `seeders` and `seedersCheckedAt`. A count the listing
 * itself measured above zero is never replaced; a check older than `SEEDER_CHECK_TTL_MS` is ignored.
 * @param {any} row
 * @param {Record<string, { seeders: number, at: number }>} checks
 * @param {number} [now]
 */
export function applySeederCheck (row, checks, now = Date.now()) {
  const hash = String(row?.hash || row?.infoHash || '').toLowerCase()
  const check = hash ? checks?.[hash] : null
  if (!check || now - Number(check.at) > SEEDER_CHECK_TTL_MS) return row
  if (row.seeders != null && Number(row.seeders) > 0) return row
  row.seeders = check.seeders
  row.seedersCheckedAt = check.at
  return row
}

/**
 * The modal's row sections, in the view `sortResults` builds (TorrentResults.svelte).
 */
export const MODAL_SECTIONS = Object.freeze(['results', 'unmeasuredResults', 'unconfirmedResults', 'usenetResults', 'foreignResults',
  'possibleResults', 'deadResults'])

/**
 * A row's identity across re-sorts: what the sections are keyed by. The kind is part of it: Anime Tosho lists a release's NZB
 * under the torrent's own info hash, and a hash-only key held each torrent in its NZB's Usenet place, marked "Now seeded"
 * (2026-11-01). @param {any} r
 */
export const viewRowKey = (r) => {
  const id = String(r?.hash || r?.link || r?.nzbUrl || r?.title || '').toLowerCase()
  return id ? `${r?.kind === 'nzb' || r?.usenetUnconfigured ? 'nzb' : 'torrent'}:${id}` : ''
}

/**
 * Each row's section and badges in a view, by key, taken before a re-sort re-tags the shared row objects.
 * @param {any} view
 * @returns {Map<string, { section: string, ladderSection: any, type: any }>}
 */
export function snapshotView (view) {
  /** @type {Map<string, { section: string, ladderSection: any, type: any }>} */
  const out = new Map()
  for (const section of MODAL_SECTIONS) {
    for (const r of view?.[section] || []) {
      const k = viewRowKey(r)
      if (k && !out.has(k)) out.set(k, { section, ladderSection: r?.ladderSection ?? null, type: r?.type })
    }
  }
  return out
}

/**
 * A row never jumps to another section at the moment of an action (owner, 2026-11-01: "there is a ux issue with immedietally
 * moving a show thats in a set section to another"). After an in-place action (Check seeders, a queue that changes the learned
 * group, Find links, the background link enrichment), the view keeps every row where it was: its section, its position and its
 * badges, with the fresh row object (the new count, links, trust) in that place. A row whose fresh section differs carries it as
 * `pendingSection` (`pendingSectionNote`). Rows the fresh view has and the held one did not go to their fresh section, at its end.
 * The caller re-buckets on the next fresh render only: a new search, reopening the modal, or a sort or resolution the user picks.
 * @param {any} previous the view on screen
 * @param {any} fresh the same results sorted now
 * @param {Map<string, { section: string, ladderSection: any, type: any }>} snapshot `snapshotView(previous)`, taken before the re-sort
 */
export function holdSections (previous, fresh, snapshot) {
  /** @type {Map<string, { section: string, row: any }>} */
  const freshRows = new Map()
  for (const section of MODAL_SECTIONS) {
    for (const r of fresh?.[section] || []) {
      const k = viewRowKey(r)
      if (k && !freshRows.has(k)) freshRows.set(k, { section, row: r })
    }
  }
  /** @type {Record<string, any[]>} */
  const out = {}
  const placed = new Set()
  for (const section of MODAL_SECTIONS) {
    out[section] = (previous?.[section] || []).map((old) => {
      const k = viewRowKey(old)
      const now = freshRows.get(k)
      const row = now?.row || old
      const was = snapshot.get(k)
      if (was) {
        row.ladderSection = was.ladderSection
        row.type = was.type
      }
      if (now && now.section !== section) row.pendingSection = now.section
      else delete row.pendingSection
      placed.add(k)
      return row
    })
  }
  for (const [k, { section, row }] of freshRows) {
    if (placed.has(k)) continue
    delete row.pendingSection
    out[section].push(row)
  }
  return { ...fresh, ...out, resolution: previous?.resolution ?? fresh?.resolution, hiddenRevisions: previous?.hiddenRevisions ?? fresh?.hiddenRevisions }
}

/**
 * What a held row's `pendingSection` means, one short line on its card; '' when it moves nowhere.
 * @param {any} row
 */
export function pendingSectionNote (row) {
  switch (row?.pendingSection) {
    case undefined: case null: case '': return ''
    case 'results': return 'Now seeded: moves to the list on the next search'
    case 'deadResults': return 'No seeders found: moves to Unseeded on the next search'
    case 'unmeasuredResults': return 'Seeders not confirmed: moves on the next search'
    case 'unconfirmedResults': return 'Uncounted copy: moves on the next search'
    default: return 'Moves to another section on the next search'
  }
}

/**
 * Per-episode size of a row for the card, and whether it is an estimate (owner C9).
 *
 * A pack's figure is its total over the episodes it covers — an estimate, so it carries a
 * `~`. A size that already measures one file (Torrentio) is exact. Single-episode rows are
 * their own size and need no per-episode line at all.
 *
 * A pack that states no range ("Season 1 + OVAs") has no span the ranking may divide by — the
 * comparator refuses to guess one, rightly, since a guess there decides a download. A label is
 * not a decision, so here such a pack is divided by the show's episode count, still with `~`.
 *
 * @param {any} row
 * @param {{ episode?: number | null, format?: string | null, mediaEpisodes?: number | null }} [ctx]
 * @returns {{ perEpisode: number, estimate: boolean, onlyEpisode: number | null } | null}
 */
export function packEpisodeSize (row, ctx = {}) {
  if (!row?.batch) return null
  if (String(ctx.format || '').toUpperCase() === 'MOVIE') return null
  const onlyEpisode = ctx.episode ?? null
  if (sizeMeasuresOneFile(row)) {
    const exact = bytesPerEpisode(row)
    return exact ? { perEpisode: exact, estimate: false, onlyEpisode } : null
  }
  const span = modalPackSpan(row, { format: ctx.format, episodes: ctx.mediaEpisodes })
  const size = Number(row?.size)
  if (span > 1 && Number.isFinite(size) && size > 0) return { perEpisode: size / span, estimate: true, onlyEpisode }
  // Nothing to divide by: a per-episode figure would just restate the total.
  return { perEpisode: 0, estimate: true, onlyEpisode }
}

/**
 * How many episodes the modal divides a pack's size by: the span it states, else the show's
 * episode count. Read by the card's `~size/ep` and by the modal's score (A2), so the two cannot
 * disagree.
 *
 * A pack that states no range ("Season 1 + OVAs") carries `episodesCovered: 1`: AutoGrab's
 * candidate factory refuses to guess a span, rightly, since there a guess decides a download.
 * The modal only orders and labels, and the modal passes no target, so the score divided the
 * pack's full size by one — a 17.5 GiB season pack scored as a 17.5 GiB episode, last on size.
 *
 * @param {any} row
 * @param {{ format?: string | null, episodes?: unknown }} [media]
 * @returns {number} the span (1 when there is nothing to divide by)
 */
export function modalPackSpan (row, media = {}) {
  const covered = Number(row?.episodesCovered)
  if (Number.isFinite(covered) && covered > 1) return covered
  if (!row?.batch || sizeMeasuresOneFile(row)) return Number.isFinite(covered) && covered > 0 ? covered : 1
  if (String(media?.format || '').toUpperCase() === 'MOVIE') return 1
  const episodes = Number(media?.episodes)
  return Number.isFinite(episodes) && episodes > 1 ? episodes : 1
}

/**
 * The release's own listing page, for "Open listing page" (owner C12). Any http(s) page the
 * row carries, most informative first: AnimeTosho (it lists the mirrors), then the nyaa
 * listing, then the feed's guid when that is a page.
 * @param {any} row
 * @returns {string}
 */
export function releasePageUrl (row) {
  for (const url of [row?.toshoUrl, row?.pageUrl, row?.nyaaUrl, row?.sourceNyaaUrl, row?.guid]) {
    if (/^https?:\/\//i.test(String(url || ''))) return String(url)
  }
  return ''
}

/**
 * The site a release is listed on, for the Raw list's Source column (owner 2026-11-03: "Shouldnt this like say nyaa or
 * animetosho"): the listing the row links to, Nyaa before Anime Tosho, `Usenet` for an NZB. Every row comes through the
 * built-in "Shiru" source, so that name only restates the obvious; it is the last fallback.
 * @param {any} row
 * @returns {string}
 */
export function releaseHostLabel (row) {
  if (row?.kind === 'nzb') return 'Usenet'
  for (const url of [row?.nyaaUrl, row?.sourceNyaaUrl, row?.pageUrl, row?.toshoUrl, row?.guid, row?.link]) {
    const s = String(url || '').toLowerCase()
    if (!/^https?:\/\//.test(s)) continue
    if (s.includes('sukebei.nyaa.si')) return 'Sukebei'
    if (/(^|\/\/|\.)nyaa\.si\b/.test(s)) return 'Nyaa'
    if (s.includes('animetosho.')) return 'Anime Tosho'
  }
  return String(row?.host || row?.source?.name || '')
}

/**
 * The info hash a tracker scrape can ask about, lowercased, or `''`. Only a 40-hex v1 hash is
 * scrapeable; an NZB, a magnet-less RSS row or a base32 hash is not.
 * @param {any} row
 * @returns {string}
 */
export function scrapeableHash (row) {
  if (row?.kind === 'nzb') return ''
  const h = String(row?.hash || row?.infoHash || '').toLowerCase()
  return /^[0-9a-f]{40}$/.test(h) ? h : ''
}

/** Chip text per ladder section (owner C10); section 6 carries none. */
export const LADDER_SECTION_LABELS = Object.freeze({
  recent: 'Recent',
  seadex: 'SeaDex',
  // Owner 2026-11-01: "make it only fansub, blu-ray".
  fansub: 'Fansub',
  disc: 'Blu-ray',
  // The simulcast rippers' section carries no chip (owner 2026-11-02: "remove label simulcast pick").
  ripper: ''
})

/** @param {string | null | undefined} section */
export function ladderSectionLabel (section) {
  return (section && /** @type {any} */ (LADDER_SECTION_LABELS)[section]) || ''
}

/**
 * The same release, by hash when both rows have one, else by link. Two hashless rows never
 * match on an empty hash — the bug that hid every hashless row behind a hashless "best" (C3).
 * @param {any} a
 * @param {any} b
 */
export function sameRelease (a, b) {
  if (!a || !b) return false
  const ha = String(a.hash || '').toLowerCase()
  const hb = String(b.hash || '').toLowerCase()
  if (ha && hb) return ha === hb
  return !!a.link && a.link === b.link
}

/**
 * The rank context the Best release is crowned in: the modal's own, without the group last used. That group leads the
 * comparator's order (continuity, as AutoGrab takes it), so crowning there made the last-used release the Best one on every
 * show already watched (owner 2026-11-03: "last used isnt exactly best so best sshould still bve displayed below last played").
 * @template {{ lastPlayedGroup?: string, lastPlayedLine?: any }} R
 * @param {R} rank
 * @returns {R}
 */
export function meritRankContext (rank) {
  return { ...rank, lastPlayedGroup: '', lastPlayedLine: null }
}

/**
 * The head of Recommended: the release last used (the ladder's "recent" row), then SeaDex's Curated Best, then the Best
 * release, then the rest in order (owner 2026-11-03: "it should be still Last used > Curated Best > Best", which replaces
 * 2026-11-02's "Curated Best first"). A row that is two of these takes the first place it fits. Returns a new array.
 * @template T
 * @param {T[]} rows the arranged ladder, or the list in a sort the ladder does not arrange
 * @param {{ recent?: boolean }} [opts] `recent: false` when the ladder did not run: a row's `ladderSection` is then stale
 * @returns {T[]}
 */
export function leadRecommended (rows, opts = {}) {
  const rest = Array.isArray(rows) ? rows.slice() : []
  const recent = opts.recent !== false
  /** @type {T[]} */ const lead = []
  for (const want of [(/** @type {any} */ r) => recent && r?.ladderSection === 'recent', (/** @type {any} */ r) => r?.seadex && r?.seadexBest, (/** @type {any} */ r) => r?.type === 'best']) {
    const at = rest.findIndex(want)
    if (at >= 0) lead.push(...rest.splice(at, 1))
  }
  return [...lead, ...rest]
}

/**
 * The card type a ranked row renders with (C1): the "Best Release" badge sits on the crowned
 * row in its place in the ladder, never on a separate first card. Crowned means
 * `crownBestRelease`'s pick, so a curated SeaDex row never wears it — it has its own
 * "Curated" badge. The autoplay countdown is a separate thing (`isAutoplayRow`): it follows
 * the audio-language pick, which can be a curated row.
 *
 * @param {any} row
 * @returns {'best' | 'default'}
 */
export function displayCardType (row) {
  return row?.type === 'best' && !row?.seadex ? 'best' : 'default'
}

/**
 * The row autoplay would take, which wears the countdown wherever it sits.
 * @param {any} row
 * @param {any} best the autoplay pick, or null while it resolves
 */
export function isAutoplayRow (row, best) {
  return !!best && sameRelease(row, best)
}
