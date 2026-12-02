/**
 * Variety ordering for the search modal.
 *
 * The comparator in `sortEngine.js` answers "which release is best?". That is the right
 * question for unattended grabbing, which picks exactly one thing and nobody is watching —
 * but it is the wrong question for a list a person is reading. Ranked purely by score, the
 * top of the list fills with near-identical releases: five encodes of the same source from
 * five groups, differing by a few points nobody can see. Somebody who wants a 400 MB
 * mini-encode, or a 20 GB remux, has to scroll past all of it.
 *
 * So the ranking is left exactly as it is and the *display* is diversified: the top slots are
 * chosen to span as many kinds of release as the results contain. Nothing here changes what
 * a download picks — every download still takes the comparator's best.
 *
 * Only `releaseQuality.js` is imported, which has no imports of its own, so this stays
 * loadable in the plain-Node selftest.
 */
import { detectCodec, detectSourceClass, isRawDiscImage } from './releaseQuality.js'
// Generated data, no imports of its own — keeps this module loadable in the plain-Node selftest.
// Via the tier, not the generated data file — the tier's set is refreshed from GitHub at
// startup, so importing the raw seed here would pin the head to whatever was last scraped.
import { isFansubGroup } from './fansubTier.js'
// No imports of its own either, so the selftest can still load this file under plain Node.
import { foldAlnum } from './titleNormalize.js'
import { foldGroupFamily } from './groupFold.js'
import { isKnownGroup } from './knownGroup.js'
// Imports only `releaseQuality.js`.
import { subtitleLanguages, streamingService, isDubOnlyRelease, isHardsubRelease } from './viewingFactors.js'

/**
 * The most leading slots the ladder's sections may claim. Beyond them, pure comparator order.
 *
 * Twenty (owner: "head may be up to 20"). The sections are chosen by *identity* (the release
 * last selected, SeaDex, fansubs, the disc pair, the ripper roles), and on a
 * recent-but-finished popular show those populations all exist at once.
 */
export const VARIETY_TOP_N = 20

/**
 * Slots pinned for disc sources: two, of different category.
 *
 * Blu-ray is pinned because it is a better *source* outright rather than a better encode of
 * the same source — a different master, not a judgement call. Two slots, not more: a popular
 * show can have forty Blu-ray encodes, and letting them take the shelf reproduces exactly
 * the uniformity this exists to break. The two differ in category (remux vs encode, or
 * codec / size band) so the pair is a choice, not the same row twice.
 */
export const BD_LEAD_SLOTS = 2

/**
 * Slots reserved for actual fansub groups.
 *
 * Three, up from the single slot the variety pass reserved. One slot answers "does a fansub
 * of this exist"; it does not let anyone *choose* between fansubs, which on a show with a
 * living fansub scene is the choice that matters most. Three is affordable now the head is
 * twenty, and is bounded rather than "all fansubs" because on a popular back-catalogue show
 * the fansub population runs to dozens — enough to consume the whole head and leave every
 * section below it unrendered.
 */
export const FANSUB_SLOTS = 3

/**
 * Slots for the rippers' section: one per role in `RIPPER_ROLES`, decided from the pool rather than by group name.
 * A role nothing in the pool fits leaves its slot to the rest of the list.
 */
export const RIPPER_SLOTS = 4

/** The ripper section's roles, in claiming order (see section 5 of `arrangeLadder`). */
export const RIPPER_ROLES = Object.freeze(['simulcast', 'languages', 'small', 'only here'])

/** Source classes the disc section pins. */
const DISC_SOURCES = new Set(['bd', 'remux'])
/**
 * The ripper roles whose place is kept for a group (owner R425, 2026-11-14), each group's folded name; a role's first listed group the
 * pool has takes it (`small`: ASW, else EMBER; R260: "prefer ASW, show EMBER if ASW is absent").
 */
const KEPT_RIPPER_PLACES = Object.freeze({ simulcast: ['subsplease'], languages: ['erairaws'], small: ['asw', 'ember'] })

/**
 * Size-per-episode boundaries for a *24-minute* TV episode, in bytes, by unit system.
 *
 * The names are user-facing — they label the download-size preference — and the boundaries
 * match how releases actually cluster: sub-300 MiB micro-encodes, ~500 MiB mini-encodes,
 * the ~1.4 GiB standard WEB release, and everything Blu-ray-sized above that.
 *
 * Megabytes (`megabytes`) are what AutoGrab bands in from 2026-10-31 (pick.js `sizeOrdersOnly`, benchmark profile v34), in
 * the owner's words: "standard 1500 MB or below", mini under 500 MB, tiny under 300 MB, so the standard ceiling includes
 * 1500 MB itself; the settings screen states the same. Since the size preference only orders releases there, a release just
 * over it is tried later, never refused. Binary units (tiny 300 MiB, mini 500 MiB, standard 1.5 GiB, strict) stay the code
 * default for every other caller and for benchmark profiles v13-v33.
 * The decimal set (300 / 500 / 1500 MB, strict) was the default until
 * 2026-10-19 and stays only so benchmark profiles recorded under it replay exactly. It sat
 * just under the release it is named after: a SubsPlease / Erai-raws 1080p episode is
 * 1.4 GiB = 1503 MB, 0.2% over a 1500 MB ceiling, and 17% of the size refusals measured on
 * the 360-show live arm (140 of 802, in 69 shows) fit under 1.5 GiB per 24 minutes.
 *
 * The standard ceiling is 1.5 GiB, not 2 GB: a 2 GB ceiling swept in the low end of the
 * Blu-ray encodes the band exists to exclude. The settings screen states the same numbers.
 *
 * Movies and shorts are not 24 minutes. Callers pass the media's AniList `duration` so
 * `sizeBand` scales these ceilings linearly — otherwise every feature film (4–8 GB encodes)
 * lands in `huge` and AutoGrab's "standard" preference never finds a match.
 */
const MB = 1000 * 1000
const MIB = 1024 * 1024
const SIZE_BANDS_AT_24MIN = Object.freeze({
  binary: Object.freeze([
    ['tiny', 300 * MIB],
    ['mini', 500 * MIB],
    ['standard', 1536 * MIB]
  ]),
  decimal: Object.freeze([
    ['tiny', 300 * MB],
    ['mini', 500 * MB],
    ['standard', 1500 * MB]
  ]),
  // The third field: the ceiling itself is in the band ("1500 MB or below").
  megabytes: Object.freeze([
    ['tiny', 300 * MB],
    ['mini', 500 * MB],
    ['standard', 1500 * MB, true]
  ])
})

/** The unit systems a caller may band in. `megabytes` is AutoGrab's from 2026-10-31; `decimal` is for historical replays. */
export const SIZE_BAND_UNITS = /** @type {const} */ (['binary', 'decimal', 'megabytes'])
/** Binary units (MiB / GiB) since 2026-10-19; AutoGrab passes `megabytes` (pick.js `pickSizeBandUnits`). */
export const DEFAULT_SIZE_BAND_UNITS = 'binary'

/**
 * @param {string | null | undefined} units
 * @returns {ReadonlyArray<[string, number]>}
 */
function sizeBandRows (units) {
  return /** @type {any} */ (SIZE_BANDS_AT_24MIN[/** @type {'binary' | 'decimal' | 'megabytes'} */ (SIZE_BAND_UNITS.includes(/** @type {any} */ (units)) ? units : DEFAULT_SIZE_BAND_UNITS)])
}

/** Runtime the hardcoded band ceilings were measured against. */
export const REFERENCE_EPISODE_MINUTES = 24

/** Fallback when AniList left `duration` null on a movie entry. */
const MOVIE_DURATION_FALLBACK = 90

/** The bands a user can ask AutoGrab to prefer, smallest first. */
export const SIZE_BAND_NAMES = /** @type {const} */ (['tiny', 'mini', 'standard', 'huge'])

/**
 * How far to stretch the 24-minute band ceilings for this runtime.
 *
 * @param {number | null | undefined} episodeMinutes
 * @returns {number}
 */
export function sizeBandScale (episodeMinutes) {
  const m = Number(episodeMinutes)
  if (!Number.isFinite(m) || m <= 0) return 1
  // Clamp absurd AniList outliers (multi-hour "episodes", 0-minute stubs) so ceilings stay sane.
  const clamped = Math.min(Math.max(m, 1), 240)
  return clamped / REFERENCE_EPISODE_MINUTES
}

/**
 * The per-episode byte ceiling of a band at this runtime, or `null` for a band with no
 * ceiling (`huge`) or an unknown name. Rounded to whole bytes; evidence only — `sizeBand`
 * keeps comparing against the unrounded figure.
 *
 * @param {string} band
 * @param {number | null | undefined} [episodeMinutes]
 * @param {string} [units] `SIZE_BAND_UNITS`; defaults to `DEFAULT_SIZE_BAND_UNITS`
 * @returns {number | null}
 */
export function sizeBandCeilingBytes (band, episodeMinutes, units = DEFAULT_SIZE_BAND_UNITS) {
  const row = sizeBandRows(units).find(([name]) => name === band)
  return row ? Math.round(Number(row[1]) * sizeBandScale(episodeMinutes)) : null
}

/**
 * Best available episode runtime for size banding.
 *
 * Prefers AniList `duration`. When that is missing on a MOVIE, assume ~90 minutes so a
 * feature film is not judged against 24-minute TV ceilings (which would call every encode
 * "huge").
 *
 * @param {{ duration?: number | null, format?: string | null } | null | undefined} mediaOrTarget
 * @returns {number}
 */
export function episodeMinutesForSize (mediaOrTarget) {
  const d = Number(mediaOrTarget?.duration)
  if (Number.isFinite(d) && d > 0) return d
  const fmt = String(mediaOrTarget?.format || '').toUpperCase()
  if (fmt === 'MOVIE') return MOVIE_DURATION_FALLBACK
  return REFERENCE_EPISODE_MINUTES
}

/**
 * Whether this target is a film, for the purpose of dividing bytes by episodes.
 *
 * A film is one thing. Every "how many episodes does this cover" guess has to stop short
 * of it, because dividing a feature by a guessed cour length understates it by an order of
 * magnitude — a 13 GiB remux of a 106-minute film read as 1.1 GiB "per episode" and banded
 * `standard`, so the size preference that exists to refuse it waved it through.
 *
 * Format is the reliable signal; `episodes`/`latestAired` are frequently null on film
 * entries, which is exactly when the cour guess fires.
 *
 * @param {{ format?: string | null } | null | undefined} target
 * @returns {boolean}
 */
export function isFilmTarget (target) {
  return String(target?.format || '').toUpperCase() === 'MOVIE'
}

/** Collection words that mean "more than one film" without saying how many. */
const FILM_COLLECTION_RX = /all\s+movies?\b|complete\s+movie|movie\s+series|full\s+series|\bcomplete\b|\bmovies\b|\bcollection\b/i
/**
 * Series lengths that are stated as a word rather than a number.
 * @type {Array<[RegExp, number]>}
 */
const FILM_COUNT_WORDS = [[/\btrilogy\b/i, 3], [/\b(?:tetralogy|quadrilogy)\b/i, 4], [/\bpentalogy\b/i, 5]]

/**
 * `Movies 1 - 8`, and nothing that merely looks like it.
 *
 * Both numbers are fenced with `(?!\w)` / `(?<!\w)` because a release name is mostly
 * numbers: `Movie 1 - 1080p` read 1–10 and `Movie 1 - 2010` read 1–20, so a *single* film
 * got divided by ten or twenty and banded `tiny` — the exact promotion of an oversized
 * remux this whole path exists to stop, arrived at from the other side.
 */
const FILM_RANGE_RX = /movies?\s*(?<!\w)(\d{1,2})(?!\w)\s*[-–—~]+\s*(?<!\w)(\d{1,2})(?!\w)/i

/** Nothing sane covers more films than this; past it the match was a coincidence. */
const MAX_FILMS_IN_PACK = 20

/** All a plural marker promises. Used as the divisor when the title states no count. */
const MIN_FILMS_IN_COLLECTION = 2

/**
 * How many films a release covers, read off its title.
 *
 * Only consulted for a film target, where AniList says the entry is one movie of a given
 * runtime and the release may still be the whole set. `Kara no Kyoukai (All Movies)` is
 * 4.9 GiB of *eight* films — judged against one film's 50 minutes that is 105 MB/min and
 * bands `huge`, when the honest figure is 15 MB/min and bands `mini`.
 *
 * Three answers, and the third is the important one:
 * - a stated count (`Movies 1 - 8`, `6 Movies`, `Trilogy`) → that number
 * - nothing collection-ish → `1`, an ordinary single film
 * - a collection word with no number (`All Movies`, `Complete Movie Series`) → `2`
 *
 * Two, not "unknown". A plural marker guarantees at least two films and says nothing more,
 * and two is that guarantee — the *floor*, so the row bands larger than it may be and never
 * smaller, which is the direction `episodeSpanForSize` already commits to a few lines up.
 *
 * Reporting it unmeasured instead reads as the humbler answer and is not: `unknown` ranks
 * at `SIZE_BAND_NAMES.length`, **ahead of every measured overflow row**. A 58 GiB
 * `[ALL MOVIES]` pack would have overtaken a measured 13 GiB feature by declining to say
 * anything about itself — the same promotion-by-silence the band ceiling exists to stop.
 * Guessing a franchise length would be the cour guess again; taking the floor is not a
 * guess, and the two rows this was reported against clear it: `Kara no Kyoukai (All
 * Movies)` at 4.9 GiB and `Broken Blade (Complete Movie Series)` at 3.6 GiB both band
 * `standard` over two, while the 41 and 58 GiB collections stay `huge` over the same two.
 *
 * @param {string} title
 * @returns {number} films covered — a stated count, else 2 for a collection, else 1
 */
export function filmsCoveredFromTitle (title) {
  const s = String(title || '')
  if (!s) return 1
  const range = s.match(FILM_RANGE_RX)
  if (range) {
    const lo = Number(range[1])
    const hi = Number(range[2])
    const span = hi - lo + 1
    if (lo >= 1 && hi >= lo && span <= MAX_FILMS_IN_PACK) return span
  }
  const counted = s.match(/\b(\d{1,2})\s*movies\b/i)
  if (counted) {
    const n = Number(counted[1])
    if (n > 0 && n <= MAX_FILMS_IN_PACK) return n
  }
  for (const [rx, n] of FILM_COUNT_WORDS) if (rx.test(s)) return n
  return FILM_COLLECTION_RX.test(s) ? MIN_FILMS_IN_COLLECTION : 1
}

/**
 * Rough size class per episode.
 *
 * Per episode, not per file: a 20 GB season pack and a 20 GB single episode are wildly
 * different things, and banding on total size would call them the same. Bands are coarse on
 * purpose — the point is only to notice that two releases are *different kinds of thing*,
 * not to rank them.
 *
 * @param {number} bytesPerEpisode
 * @param {number | null | undefined} [episodeMinutes] AniList duration; scales the 24-min ceilings
 * @param {string} [units] `SIZE_BAND_UNITS`; defaults to `DEFAULT_SIZE_BAND_UNITS`
 * @returns {'tiny' | 'mini' | 'standard' | 'huge' | 'unknown'}
 */
export function sizeBand (bytesPerEpisode, episodeMinutes, units = DEFAULT_SIZE_BAND_UNITS) {
  const n = Number(bytesPerEpisode)
  if (!Number.isFinite(n) || n <= 0) return 'unknown'
  const scale = sizeBandScale(episodeMinutes)
  for (const [name, ceiling, inclusive] of sizeBandRows(units)) {
    if (n < ceiling * scale || (inclusive && n <= ceiling * scale)) return /** @type {any} */ (name)
  }
  return 'huge'
}

/**
 * What kind of release this is, for the purpose of telling it apart from another.
 *
 * Source, codec and size band together — the three axes a viewer actually chooses between.
 * Resolution is deliberately excluded: it is already a hard gate above the score when the
 * user has picked one, so spreading across it would offer resolutions they ruled out.
 *
 * @param {any} candidate
 * @param {number | null | undefined} [episodeMinutes]
 * @returns {string}
 */
export function varietyProfile (candidate, episodeMinutes) {
  const title = candidate?.title || ''
  const parsed = candidate?.parseObject || candidate?.parsed || null
  const source = detectSourceClass(title, parsed)
  // Assumed rather than `unknown`: an untagged release is AVC, the score already treats it
  // as AVC, and a separate `unknown` bucket would offer a viewer "the other kind" that is in
  // fact the same kind — while making a genuinely different kind wait behind it.
  const codec = detectCodec(title, parsed, { assumeDefaults: true })
  return `${source}|${codec}|${sizeBand(bytesPerEpisode(candidate), episodeMinutes)}`
}

/**
 * Whether this row is a release a viewer could be choosing between kinds of.
 *
 * This started as "did we read a source or a codec off the title?", which caught the thing
 * it was aimed at — measured on Death Note and Cowboy Bebop, raw disc images (`[BDMV] Death
 * Note`, `Steins;Gate 2xBD50 2xBD25`) were taking places in the top five despite containing
 * no playable episode file — and also caught something it was never aimed at. A plain
 * `[Group] Show - 04 [1080p]` names neither source nor codec, so **the single most common
 * shape of release on Nyaa** was ruled unreadable and passed over for a slot, in favour of
 * whatever row happened to spell out `x265`.
 *
 * Both halves are now stated directly instead of inferred from silence: an untagged release
 * is AVC (`varietyProfile`), and a raw disc dump is recognised by name (`isRawDiscImage`).
 * What is left is the actual question — is there an episode in here to watch?
 *
 * A release still ranks normally when this is false; it just cannot *claim a variety slot*.
 *
 * @param {any} candidate
 * @returns {boolean}
 */
export function isIdentifiable (candidate) {
  const title = candidate?.title || ''
  const parsed = candidate?.parseObject || candidate?.parsed || null
  return !isRawDiscImage(title, parsed)
}

/**
 * Whether `size` is already one episode's bytes.
 *
 * Torrentio resolves a specific file inside the torrent and reports that file's size, not
 * the torrent's. Dividing that figure by the pack span counts the division twice and hands
 * a complete-series row a per-episode size ~25× better than it earned — measured on Attack
 * on Titan, `[Trix] … (S01-04 + OVAs) (COMPLETE)` arrived as 322 MB covering 25 episodes.
 *
 * The explicit flag is the source of truth (`mapTorrentioStream` sets it). `host ===
 * 'torrentio'` is the fallback so a ledger written before the flag existed still scores
 * honestly on replay, which is what the live browse page does with every probe so far.
 *
 * @param {any} candidate
 * @returns {boolean}
 */
export function sizeMeasuresOneFile (candidate) {
  if (candidate?.sizeIsPerFile || candidate?.item?.sizeIsPerFile) return true
  const host = candidate?.host || candidate?.item?.host
  return host === 'torrentio'
}

/**
 * Size per episode — a pack's total divided by what it covers.
 *
 * Exported because `sortEngine.js` needs the same arithmetic for the download-size
 * preference, and two copies of it would drift.
 *
 * @param {any} candidate
 * @returns {number}
 */
export function bytesPerEpisode (candidate) {
  const size = Number(candidate?.size)
  if (!Number.isFinite(size) || size <= 0) return 0
  if (sizeMeasuresOneFile(candidate)) return size
  const eps = Number(candidate?.episodesCovered)
  return Number.isFinite(eps) && eps > 1 ? size / eps : size
}

/**
 * Folded group name, or `''` when the release is not attributed to one.
 *
 * Unattributed releases must not share a key. Upstream folds everything it cannot identify
 * to the single label "No Group", and treating that as one group would cap a whole pool of
 * unrelated releases at one slot — suppressing variety among exactly the rows that most
 * need spreading. Measured on real pools, "No Group" is the *majority* key, so this is the
 * common case rather than an edge one.
 *
 * @param {any} candidate
 * @returns {string}
 */
function groupKey (candidate) {
  const g = candidate?.parseObject?.release_group ??
    candidate?.parsed?.releaseGroup ??
    candidate?.releaseGroup ?? ''
  const folded = String(g).trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  return folded === 'nogroup' || folded === 'unknown' ? '' : folded
}


/**
 * What makes two rows the same release.
 *
 * Two axes, because neither alone covers the pool:
 *
 * - **infoHash** is the only thing that catches the real cross-host case. The same torrent
 *   arrives from Nyaa, AnimeTosho and SeaDex under *three different titles* — that
 *   disagreement is precisely why `mergeByHash` exists and why the title that survives its
 *   merge was worth fixing. A title comparison cannot see through it.
 * - **The folded title** catches what the hash cannot: rows that carry no hash at all
 *   (some Usenet), and genuine re-uploads of one release under two hashes.
 *
 * The fold is deliberately loose — `foldAlnum`, the same folding `fansubTier` uses — but not
 * lossy in the ways that matter here. It keeps every alphanumeric, so the group, the
 * resolution and the CRC all survive: `[MTBB] … (BD 1080p)` and `[MTBB] … (BD 720p)` stay
 * distinct, as do two groups' encodes of the same film. What it drops is punctuation and
 * spacing, which is exactly where two hosts' renderings of one release differ.
 *
 * `kind` scopes both. An NZB and a torrent of the same release are not duplicates: they are
 * two ways of obtaining it, they live in different sections, and only one may be reachable.
 *
 * @param {any} candidate
 * @returns {{ kind: string, hash: string, title: string }}
 */
export function releaseIdentity (candidate) {
  const kind = String(candidate?.kind || 'torrent').toLowerCase()
  const hash = String(candidate?.infoHash ?? candidate?.hash ?? '').trim().toLowerCase()
  return { kind, hash, title: foldAlnum(candidate?.title || '') }
}

/** Same named release across codec/resolution/checksum variants. This is an
 * inspection-order hint, never identity proof or a reason to discard a torrent.
 * Episode/season spans, work words, sources and audio labels remain distinct.
 */
export function deliveryAttemptFamily (candidate) {
  const title = String(candidate?.title || '')
  const explicitGroup = candidate?.parsed?.releaseGroup || candidate?.parseObject?.release_group ||
    candidate?.releaseGroup || candidate?.group || title.match(/^\s*\[([^\]]+)\]/)?.[1] || ''
  const group = foldAlnum(explicitGroup)
  if (!group || /^(?:nogroup|unknown|1080p|720p|480p|hevc|avc|av1|bd|raw)$/.test(group)) return null
  const stem = title
    .replace(/\[[a-f\d]{8}\]/gi, '')
    .replace(/\b\d{3,4}\s*[x×]\s*\d{3,4}\b/gi, '')
    .replace(/\b(?:2160|1080|720|576|540|480|360)[pi]\b/gi, '')
    .replace(/\b(?:HEVC|AVC|AV1|[xh][ .]?26[45]|Hi10|(?:8|10|12)[ -]?bits?)\b/gi, '')
    .replace(/\bv\d+\b/gi, '')
    .replace(/\.(?:mkv|mp4|avi|m4v|webm)$/i, '')
  return `${candidate?.kind || 'torrent'}:${group}:${foldAlnum(stem)}`
}

/**
 * Drop repeats, keeping the first occurrence of each release.
 *
 * Order-sensitive on purpose: call it on an already-ranked list and the copy that survives is
 * the best-ranked one. Called before crowning for the same reason — crowning a row that dedup
 * is about to remove would leave the list with no "Best Release" badge at all.
 *
 * Both keys are recorded for every surviving row, not just the one that matched. A hashed row
 * and a hashless row of the same release only meet on the title, so a hashed row that never
 * registered its title would let its hashless twin through behind it.
 *
 * Unlike `diversifyTop`, this genuinely removes rows. That is the point — a repeat is not a
 * badly-placed row, it is the same thing twice — but it means it must run over the whole list
 * a section is drawn from, never over a head, or the removed row reappears from behind.
 *
 * @param {any[]} rows
 * @returns {any[]}
 */
export function dedupeByIdentity (rows) {
  const list = Array.isArray(rows) ? rows : []
  const seenHashes = new Set()
  const seenTitles = new Set()
  /** @type {any[]} */
  const out = []
  for (const row of list) {
    const { kind, hash, title } = releaseIdentity(row)
    const hashKey = hash ? `${kind}:${hash}` : ''
    const titleKey = title ? `${kind}:${title}` : ''
    if (hashKey && seenHashes.has(hashKey)) continue
    if (titleKey && seenTitles.has(titleKey)) continue
    if (hashKey) seenHashes.add(hashKey)
    if (titleKey) seenTitles.add(titleKey)
    out.push(row)
  }
  return out
}

/**
 * Arrange the head of an already-ranked list as an explicit section ladder.
 *
 * Takes the comparator's order as given — every candidate's *quality* judgement is already
 * made, and this only chooses which of the good ones to show first. The list is never
 * filtered: everything not promoted keeps its ranked position behind the arranged head, so
 * no release becomes unreachable.
 *
 * Six sections, each with a stated reason to exist, claiming in order:
 *
 * | # | Section  | Slots | Rule                                                         |
 * |---|----------|-------|--------------------------------------------------------------|
 * | 1 | recent   | 0–1   | the release last selected, else its group (never a pin)      |
 * | 2 | seadex   | 0–n   | curated rows, alive only                                     |
 * | 3 | fansub   | 0–3   | `isFansubGroup`; distinct profiles first, then best score    |
 * | 4 | disc     | 0–2   | two disc rows of different category (remux/encode, codec, size) |
 * | 5 | ripper   | 0–4   | one row per ripper role: simulcast, languages, small, only here |
 * | 6 | (none)   | rest  | plain comparator order                                       |
 *
 * **A claimed row is removed from the pool and cannot be claimed again.** That is what makes
 * the section badge in the card meaningful — exactly one section applies to any row — and it
 * is why the sections rarely sum to their maximum. They overlap heavily: the recently
 * selected row is nearly always a row some later section would have taken anyway, and SeaDex
 * curates fansub encodes and Blu-ray releases, so promoting it above section 3 means the
 * fansub slots hold the *second* through *fourth* best fansubs. That is intended.
 *
 * Section 6 is the comparator's own order, nothing rearranged (owner, 2026-10-30: "the rest
 * by points"). It used to be a variety fill keyed on source|codec|size band, and the size
 * band in that key is what let a no-name 280 MiB row jump ahead of every named group for
 * being "a new kind": size reordered the list through the back door the standing order
 * closes at the front.
 *
 * @param {any[]} ranked already sorted best-first
 * @param {{ lastGroup?: string, recent?: (candidate: any) => boolean, curated?: (candidate: any) => boolean, topN?: number, bdLead?: number, fansubSlots?: number, ripperSlots?: number, episodeMinutes?: number | null, audioLanguage?: string }} [opts]
 * @returns {any[]}
 */
export function arrangeLadder (ranked, opts = {}) {
  const list = Array.isArray(ranked) ? ranked.slice() : []
  // Stale tags are worse than none: these rows survive a re-sort, and a badge naming a
  // section that no longer claimed the row would be a confident lie rather than a gap.
  for (const c of list) if (c && typeof c === 'object') c.ladderSection = null
  if (list.length < 3) return list

  const topN = Math.max(0, opts.topN ?? VARIETY_TOP_N)
  const bdLead = Math.max(0, opts.bdLead ?? BD_LEAD_SLOTS)
  const fansubSlots = Math.max(0, opts.fansubSlots ?? FANSUB_SLOTS)
  const ripperSlots = Math.max(0, opts.ripperSlots ?? RIPPER_SLOTS)
  const episodeMinutes = opts.episodeMinutes
  if (!topN) return list

  /**
   * Curation is passed in rather than read here.
   *
   * "Alive" lives in `rankCandidates.js`, which pulls in most of the grab module; importing
   * it would cost this file the plain-Node loadability the selftest depends on. The caller
   * already holds both facts, so it states the predicate instead.
   */
  const isCurated = typeof opts.curated === 'function' ? opts.curated : () => false
  // The exact release last selected for this show, when the caller can recognise it.
  const isRecent = typeof opts.recent === 'function' ? opts.recent : () => false
  // Family fold so a learned HorribleSubs preference still claims a SubsPlease row (and
  // the reverse) — same simulcast lineage, different era.
  const lastKey = foldGroupFamily(opts.lastGroup || '')

  /** @type {any[]} */
  const pool = list
  const slots = topN

  const taken = new Set()
  /** @type {any[]} */
  const arranged = []

  /**
   * Per-row facts, computed once.
   *
   * Every predicate below runs inside a `findIndex`, so each was re-deriving its answer on
   * roughly `topN × pool` rows — about a thousand regex passes over titles for a 100-row
   * pool, per search, to produce values that cannot change while the loop runs. Keyed by the
   * row object, so identity is the cache key and nothing needs invalidating.
   *
   * @type {Map<any, { profile: string, source: string, disc: boolean, identifiable: boolean, group: string, fansub: boolean }>}
   */
  const facts = new Map()
  const factsFor = (candidate) => {
    let f = facts.get(candidate)
    if (!f) {
      const title = candidate?.title || ''
      const parsed = candidate?.parseObject || candidate?.parsed || null
      const source = detectSourceClass(title, parsed)
      const rawGroup = candidate?.parseObject?.release_group ??
        candidate?.parsed?.releaseGroup ?? candidate?.releaseGroup ?? ''
      f = {
        profile: varietyProfile(candidate, episodeMinutes),
        source,
        disc: DISC_SOURCES.has(source),
        identifiable: !isRawDiscImage(title, parsed),
        group: groupKey(candidate),
        fansub: isFansubGroup(rawGroup)
      }
      facts.set(candidate, f)
    }
    return f
  }

  /**
   * @param {any} candidate
   * @param {number} index
   * @param {string | null} [section] the ladder section claiming it; `null` is section 6,
   *   which deliberately carries no badge — the absence is the signal.
   */
  const claim = (candidate, index, section = null) => {
    taken.add(index)
    if (candidate && typeof candidate === 'object') candidate.ladderSection = section
    arranged.push(candidate)
  }

  /**
   * First unclaimed row satisfying `want`, in ranked order.
   * @param {(candidate: any, index: number) => boolean} want
   */
  const firstFree = (want) => pool.findIndex((c, idx) => !taken.has(idx) && want(c, idx))

  /**
   * Section 1 — recently selected: the exact release last taken for this show, else the
   * group it was last taken from.
   *
   * One row, not all of that group's rows: the point is that the choice already made is
   * visible and reachable, not that one group takes the shelf. It costs the ladder almost
   * nothing, because this row is nearly always one a later section would have claimed
   * anyway; the only thing it spends is that it does not appear a second time.
   *
   * Only something the user *took* fills it. A group pinned in Fix the search is a standing
   * wish and ranks through the comparator (below SeaDex); callers pass the learned group
   * here, never the blended "effective" one, or a pin would wear the "recent" badge on a
   * show the user has never downloaded.
   */
  if (arranged.length < slots) {
    let i = firstFree((c) => isRecent(c))
    if (i < 0 && lastKey) i = firstFree((c) => foldGroupFamily(factsFor(c).group) === lastKey)
    if (i >= 0) claim(pool[i], i, 'recent')
  }

  /**
   * Section 2 — curated rows, alive only, unbounded.
   *
   * Above fansubs rather than below, which is the one ordering choice here with a visible
   * consequence: SeaDex usually *is* the best fansub encode, so section 3 holds the second
   * through fourth best. Unbounded because a curator naming two or three releases for a show
   * is stating that all of them are worth seeing, and truncating that says otherwise.
   */
  while (arranged.length < slots) {
    const i = firstFree((c) => isCurated(c))
    if (i < 0) break
    claim(pool[i], i, 'seadex')
  }

  /**
   * Section 3 — fansubs, three slots, distinct kinds preferred.
   *
   * Fansub releases are a different kind of thing from the re-encodes that dominate a modern
   * pool: an original translation with typeset signs and songs, rather than a re-mux of a
   * streaming service's subtitles. They are also rare — a handful of groups still working, a
   * few releases each — so on score alone they are buried under fifty rips of the same
   * episode, which is exactly the uniformity this pass exists to break.
   *
   * Three from *different* profiles before three from the same one: a group's 1080p and
   * 720p encodes of one release are two rows saying the same thing, and spending the whole
   * section on them buries the other groups this section exists to surface. When there is
   * no unseen profile left the cap falls back to best score, so the slots still fill.
   */
  let fansubsTaken = 0
  const fansubProfiles = new Set()
  while (fansubsTaken < fansubSlots && arranged.length < slots) {
    let i = firstFree((c) => factsFor(c).fansub && !fansubProfiles.has(factsFor(c).profile))
    if (i < 0) i = firstFree((c) => factsFor(c).fansub)
    if (i < 0) break
    fansubProfiles.add(factsFor(pool[i]).profile)
    claim(pool[i], i, 'fansub')
    fansubsTaken++
  }

  /**
   * Section 4 — two pinned disc rows of different category.
   *
   * The first is the best remux, else the best Blu-ray encode. Each further slot takes the
   * best disc row of a category not yet pinned: the other source first (a remux beside an
   * encode), then any disc row whose codec or size band differs. So a show with no remux
   * still gets two — say a 1080p HEVC mini-encode beside a standard AVC one — where the old
   * remux-then-encode pair stopped at one.
   *
   * Blu-ray is pinned at all because it is a better *source* outright rather than a better
   * encode of the same source. Two slots, not more: a popular show can have forty Blu-ray
   * encodes. A raw disc dump never claims one; it holds no playable episode.
   */
  const discProfiles = new Set()
  const discSources = new Set()
  const pinnableDisc = (c) => factsFor(c).disc && factsFor(c).identifiable
  for (let n = 0; n < bdLead && arranged.length < slots; n++) {
    let i = n === 0 ? firstFree((c) => pinnableDisc(c) && factsFor(c).source === 'remux') : -1
    if (i < 0) i = firstFree((c) => pinnableDisc(c) && !discSources.has(factsFor(c).source))
    if (i < 0) i = firstFree((c) => pinnableDisc(c) && !discProfiles.has(factsFor(c).profile))
    if (i < 0) break
    discProfiles.add(factsFor(pool[i]).profile)
    discSources.add(factsFor(pool[i]).source)
    claim(pool[i], i, 'disc')
  }

  /**
   * Section 5 — the rippers, one row per role (`RIPPER_ROLES`), decided from the pool; three roles keep their place for the group
   * the owner expects there (R425: SubsPlease simulcast, Erai-raws languages, ASW else EMBER small), when the pool has it.
   *
   * Owner 2026-11-02: "it should contain also diversity like ASW for small re-encodes, erai-raws for more languages than
   * just english (multi-sub), subsplease for predictability and everything in between like VARYG for releases that are no
   * where else". A ripper row is a release of a named group that is not a disc source and holds a playable episode; each
   * role takes the best-ranked row that fits it from a group the section has not shown yet:
   * - simulcast: the known group with the most rows here, preferring the untouched stream's size band (the standard one); a
   *   fansub is not a known group (`groupCategory`, owner 2026-11-03): it has its own section;
   * - languages: the most subtitle languages, at least three or a stated multi-sub;
   * - small: a known group's re-encode in the lowest size band below standard;
   * - only here: a streaming source, or a single stated episode, that no other ripper row has.
   * A role nothing fits leaves its slot to section 6. Modal only: AutoGrab picks by the comparator alone.
   * Hardsubbed rows take no role, nor do dub-only rows unless the viewer's audio language is not Japanese (`opts.audioLanguage`):
   * measured on 382 recorded pools, an English-dub row otherwise took the simulcast or small role.
   */
  const dubsWanted = !!opts.audioLanguage && opts.audioLanguage !== 'jpn'
  const ripperRow = (c) => !factsFor(c).disc && factsFor(c).identifiable && factsFor(c).group !== '' &&
    !isHardsubRelease(c?.title) && (dubsWanted || !isDubOnlyRelease(c?.title, c?.parseObject || null))
  const ripperGroups = new Set()
  let rippersTaken = 0
  // The groups a role's place is kept for (owner R425, 2026-11-14: "people expect erai-raws and subsplease and ASW (or ember
  // alternatively) so make them appear in predictable spots on every show if it has them"): a show with one of them shows its row
  // in that role's place, its best one fitting the role else its best ripper row; the first group listed that has a row takes it
  // (ASW, else EMBER). A show with none of them fills the place by what the rows offer, as before ("other varied releases").
  // A kept group is the one its role's place is for, so another role's fill by offer never takes it (Erai-raws, the most-rowed known
  // group of a show without SubsPlease, still stands in the languages place, not the simulcast one).
  const openRow = (c, idx) => !taken.has(idx) && ripperRow(c) && !ripperGroups.has(factsFor(c).group)
  // A kept group's own row may be its Blu-ray re-encode (EMBER's `[BDRip] [1080p Dual Audio HEVC 10 bits]` on a film): its place is the
  // group's, so its disc rows count for it; every other group's disc rows stay section 4's.
  const keptRow = (c, idx) => !taken.has(idx) && !ripperGroups.has(factsFor(c).group) && factsFor(c).identifiable && factsFor(c).group !== '' &&
    !isHardsubRelease(c?.title) && (dubsWanted || !isDubOnlyRelease(c?.title, c?.parseObject || null))
  /** @type {Record<string, string>} */
  const keptFor = {}
  for (const [role, names] of Object.entries(KEPT_RIPPER_PLACES)) {
    const name = names.find((n) => pool.some((c, idx) => keptRow(c, idx) && factsFor(c).group === n))
    if (name) keptFor[role] = name
  }
  const claimRole = (role, want, better = null) => {
    if (rippersTaken >= ripperSlots || arranged.length >= slots) return
    const expected = keptFor[role] ? [keptFor[role]] : []
    const elsewhere = new Set(Object.entries(keptFor).filter(([other]) => other !== role).map(([, name]) => name))
    const open = (c, idx) => openRow(c, idx)
    const fits = (c, idx) => open(c, idx) && want(c) && !elsewhere.has(factsFor(c).group)
    const best = (/** @type {(c: any, idx: number) => boolean} */ ok) => {
      let at = -1
      pool.forEach((c, idx) => { if (ok(c, idx) && (at < 0 || (better && better(c, pool[at]) < 0))) at = idx })
      return at
    }
    let i = -1
    for (const name of expected) {
      const own = (c, idx) => keptRow(c, idx) && factsFor(c).group === name
      i = best((c, idx) => own(c, idx) && want(c))
      if (i < 0) i = best(own)
      if (i >= 0) break
    }
    if (i < 0) i = best(fits)
    if (i < 0) return
    ripperGroups.add(factsFor(pool[i]).group)
    claim(pool[i], i, 'ripper')
    pool[i].ladderRole = role
    rippersTaken++
  }
  const ripperFacts = new Map()
  const ripperFactsFor = (c) => {
    let f = ripperFacts.get(c)
    if (!f) {
      const subs = subtitleLanguages(c?.title)
      const parsed = c?.parseObject || c?.parsed || null
      const episode = String(parsed?.episode_number ?? parsed?.episodeNumber ?? '')
      f = {
        known: isKnownGroup(c?.parseObject?.release_group ?? c?.parsed?.releaseGroup ?? c?.releaseGroup ?? ''),
        band: sizeBand(bytesPerEpisode(c), episodeMinutes),
        languages: subs.codes.size || (subs.multi ? 3 : 0),
        service: streamingService(c?.title),
        // `04` and `4` are one episode.
        episode: /^\d+(?:\.\d+)?$/.test(episode) ? String(Number(episode)) : ''
      }
      ripperFacts.set(c, f)
    }
    return f
  }
  const ripperPool = pool.filter((c, idx) => !taken.has(idx) && ripperRow(c))
  const rowsOfGroup = new Map()
  for (const c of ripperPool) if (ripperFactsFor(c).known) rowsOfGroup.set(factsFor(c).group, (rowsOfGroup.get(factsFor(c).group) || 0) + 1)
  const standardKnown = ripperPool.some((c) => ripperFactsFor(c).known && ripperFactsFor(c).band === 'standard')
  claimRole('simulcast', (c) => ripperFactsFor(c).known && (!standardKnown || ripperFactsFor(c).band === 'standard'),
    (a, b) => (rowsOfGroup.get(factsFor(b).group) || 0) - (rowsOfGroup.get(factsFor(a).group) || 0))
  claimRole('languages', (c) => ripperFactsFor(c).languages >= 3, (a, b) => ripperFactsFor(b).languages - ripperFactsFor(a).languages)
  const smallBands = SIZE_BAND_NAMES.slice(0, SIZE_BAND_NAMES.indexOf('standard'))
  claimRole('small', (c) => ripperFactsFor(c).known && smallBands.includes(ripperFactsFor(c).band),
    (a, b) => SIZE_BAND_NAMES.indexOf(ripperFactsFor(a).band) - SIZE_BAND_NAMES.indexOf(ripperFactsFor(b).band))
  const groupsWith = (key) => {
    const seen = new Map()
    for (const c of ripperPool) {
      const v = ripperFactsFor(c)[key]
      if (!v) continue
      if (!seen.has(v)) seen.set(v, new Set())
      seen.get(v).add(factsFor(c).group)
    }
    return seen
  }
  const ripperGroupCount = new Set(ripperPool.map((c) => factsFor(c).group)).size
  const services = groupsWith('service')
  const episodes = groupsWith('episode')
  const onlyHere = (c) => [['service', services], ['episode', episodes]].some(([key, seen]) => {
    const v = ripperFactsFor(c)[key]
    return v && seen.get(v).size === 1 && ripperGroupCount > 1
  })
  claimRole('only here', onlyHere)

  // 6. Everything else, in the comparator's order. Unbadged — the absence is the signal.
  const rest = pool.filter((_, idx) => !taken.has(idx))
  return [...arranged, ...rest]
}

/**
 * Put the "Best Release" badge on exactly one row: the best match that is not a curated pick.
 *
 * SeaDex rows are already marked as curated and lead the list on their own merit, so the
 * badge is most useful one step down — it answers "and if you don't want the curated one,
 * which is best?". That is also the row AutoGrab will take.
 *
 * Extracted from the component because the rule was wrong there in a way a unit test catches
 * instantly and a reading does not. The loop skipped SeaDex rows with a bare `continue`, so a
 * SeaDex row that `judgeModalResults` had already crowned kept `type: 'best'` while a second
 * row was crowned as well — **two** Best Release badges on the same list, on 16 of 30 shows
 * measured. Skipping a row for crowning and leaving its stale badge in place are different
 * things, and the `continue` conflated them.
 *
 * Mutates `type` in place, matching how the rows are rendered.
 *
 * @param {any[]} rows display rows in final ranked order
 * @returns {any[]} the same array
 */
export function crownBestRelease (rows) {
  const list = Array.isArray(rows) ? rows : []
  let crowned = false
  for (const r of list) {
    // Curated rows never take the badge — but they must still lose a stale one.
    //
    // Packs are *not* excluded. The old code skipped `type === 'batch'`, which nothing ever
    // set, so the branch was dead; turning batch detection on would have made two thirds of
    // all rows ineligible. The comparator ranks a pack equally with a single episode on
    // purpose — only the wanted episode's files are downloaded out of one — so the best
    // release genuinely can be a pack.
    if (r?.seadex) {
      if (r?.type === 'best') r.type = 'alt'
      continue
    }
    if (!crowned) { r.type = 'best'; crowned = true } else if (r.type === 'best') r.type = 'alt'
  }
  return list
}
