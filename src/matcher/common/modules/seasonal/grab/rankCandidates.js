/**
 * Shared ranking for Nyaa candidates (modal search + AutoGrab pick).
 * Sort order is driven by Seasonal → Sort Engine (simple reorder or advanced weights).
 *
 * `type: 'best'` marks the same Sort Engine winner as the top list / AutoGrab pick.
 */
import { groupLadder } from './filters.js'
import { isTrusted } from './listedTrust.js'
import { foldGroupFamily } from './groupFold.js'
import { scoreReleaseQuality, scoreSeedHealth } from './releaseQuality.js'
import { compareWithSortEngine, sortEngineFromSettings, aliveRank, enrichResultScores, detectReleaseVersion } from './sortEngine.js'
import { parseEpisodeField } from './episodeField.js'
import { isFilmTarget, filmsCoveredFromTitle } from './variety.js'
import { explicitEpisodeFromTitle } from '../../anime/episodeFromName.js'

const EPISODE_LABEL = String.raw`(?:ep|eps|episodes?)\.?\s*`
/** Where a bare closing range number may end: the title's end, a bracket or separator, a file extension, a release tag. */
const RANGE_END = String.raw`(?=\s*(?:$|[\[\](){}&+,_|]|\.(?:mkv|mp4|avi|webm|m4v)\b|(?:bd|dvd|web|dual|uncut|complete|batch|end|fin)\b))`
/** `Ep1 – Ep40`, `Episodes 01-12 [BD]`, `EP01~EP26`: see episodeSpanForSize. */
const LABELLED_EPISODE_RANGE = new RegExp(String.raw`(?:^|[^\p{L}])${EPISODE_LABEL}(0*\d{1,3})\s*[-–—~〜～]\s*` +
  String.raw`(?:${EPISODE_LABEL}(0*\d{1,3})(?!\d|\.\d|\s*[pi]\b|[pPxX×])|(0*\d{1,3})(?!\d|\.\d)${RANGE_END})`, 'iu')

/**
 * Episodes a release covers, for judging size per episode.
 *
 * Three sources, strongest first. An explicit `01-10` in the filename is exact. Failing
 * that, the indexer's own batch flag says whether this is a pack at all — which is the
 * distinction that matters, because a film and an untagged season pack look identical to a
 * filename parser (neither carries an episode number) and must not be treated alike: a
 * 5 GiB feature divided by a guessed cour length bands as if it were 400 MB.
 *
 * Only once a row is *known* to be a pack is the aired count used to divide it. Anything
 * else counts as one episode, which is the safe direction — it bands a release larger than
 * it may be, never smaller.
 *
 * @param {any} parsed
 * @param {any} item
 * @param {any} target
 * @returns {number}
 */
function episodeSpanForSize (parsed, item, target) {
  const film = isFilmTarget(target)
  const films = film ? filmsCoveredFromTitle(item?.title || '') : 1
  /**
   * A film that says how many films it is outranks the episode field, because on a film
   * that field is not an episode count at all — it is a chapter index, a franchise
   * position, or a version (`Chapter 1`, `Movie 5`, `3.0+1.01`).
   *
   * Measured: Anitomy reads `Kara No Kyoukai Movies 1 - 8 & Remix` as the single episode
   * `8`, so `field.single` returned 1 four lines down and 17 GiB of eight films was banded
   * as one — the stated-count branch below never ran on the only production row that
   * states a count. Conservative, but the branch was not earning its keep.
   *
   * Only a count *above one* jumps the queue. A title reading as a single film proves
   * nothing the episode field does not read better, so it falls through.
   */
  if (film && films > 1) return films
  // Anitomy sometimes keeps only the opener of `- 25 ~ 48 [720p]`.
  // The complete explicit range is stronger than that lossy single number.
  // Require the episode delimiter and a metadata/end boundary, excluding years,
  // pixel dimensions and numeric episode subtitles. Films retain their own count.
  if (!film) {
    // Scene packs pad episode fields (0001 ~ 0123). Padding must not turn
    // their explicit span into one giant episode. Four significant digits are a long runner's run (`Detective Conan - 0754 ~ 1132`,
    // read as one episode with three, pin batch 8); a pair of years (`- 2010 ~ 2015`) is no run and is skipped, as releaseEpisodeSpan
    // skips one, so a year range still cannot become a divisor.
    const range = String(item?.title || '').match(/\s[-–—]\s+(0*\d{1,4})\s*[-–—~〜～]\s*(0*\d{1,4})(?=\s*(?:$|[\[(]))/)
    if (range && !(Number(range[1]) >= 1900 && Number(range[2]) >= 1900)) {
      const lo = Number(range[1])
      const hi = Number(range[2])
      // An explicitly invalid range is not an unlabelled season pack. Do not
      // fall through to the target-length guess when Anitomy drops that field.
      // Zero may be a prologue/bonus. Count only the positive episodes the range
      // guarantees, rather than treating a valid 00-25 pack as one giant file.
      return hi > lo ? hi - Math.max(1, lo) + 1 : 1
    }
    // A range the title itself labels as episodes: `Season 1 Ep1 – Ep40`, `Episodes 01-12`,
    // `EP01~EP26`. Anitomy keeps only the opener when the dash is an en dash, and the pack was
    // banded as one 5 GiB episode. The label rules out years and pixel sizes. A closing number
    // with its own label (`– Ep40`) is an episode; a bare one must end at a metadata or title
    // boundary, as in the unlabelled range above, because a single episode's numeric subtitle
    // reads the same (`Episode 7 - 100 Years Later`, `Ep 06 - 12 Angry Men`, `EP 03 - 4K
    // Remaster`, `Ep 1 - 2nd Season`) and would band one 1.4 GB file as dozens of episodes.
    // A resolution (`Ep 05 - 720p`) is never an episode.
    const labelled = String(item?.title || '').match(LABELLED_EPISODE_RANGE)
    if (labelled) {
      const lo = Number(labelled[1])
      const hi = Number(labelled[2] ?? labelled[3])
      if (hi > lo) return hi - Math.max(1, lo) + 1
    }
  }
  // Anitomy reads series/season ordinals in real batch titles as episode numbers:
  // "Samurai 7 (Complete)" becomes episode 7 and "2nd Season" becomes episode 2.
  // The saved exact torrents for both contain full seasons, yet the old single-number
  // branch below divided their total size by one and rejected them as huge. A known
  // batch without an explicit single-episode address must use the target's aired span;
  // an explicit S01E07 / Ep 07 / "- 07" still takes the single-file path below.
  if (!film && item?.isBatch === true && item?.episodeAddressed !== true &&
      !explicitEpisodeFromTitle(item?.title || '')) {
    const aired = Number(target?.latestAired ?? target?.episodes)
    if (Number.isFinite(aired) && aired > 1) return aired
  }
  const raw = parsed?.episode_number ?? parsed?.episodeNumber
  const field = parseEpisodeField(raw)
  if (field.lo != null && field.hi != null && field.hi >= field.lo) {
    // Episode zero and fractional recaps do not prove another full-length TV
    // episode's worth of bytes. Keep the denominator positive and integral.
    return Math.max(1, Math.floor(field.hi) - Math.max(1, Math.ceil(field.lo)) + 1)
  }
  if (field.single != null) return 1
  /**
   * No episode number. That is either a pack or a film, and the target settles it: a show
   * with more than one episode has no single-file release covering all of it *except* a
   * pack, while a film's target has nothing to divide by in the first place.
   *
   * The indexer's batch flag is stronger where it exists, but it only ships on AnimeTosho
   * rows — the Nyaa copy of the same release carries nothing, which is why keying on the
   * flag alone still left Hellsing Ultimate's `bonkai77` pack banded as one 8 GiB file.
   */
  // A film target is measured in films, never in a guessed cour. AnimeTosho marks
  // multi-file film releases (feature + extras) as batches, and the 12 below then read a
  // 13 GiB remux as 1.1 GiB per episode — under the `standard` ceiling, so the size gate
  // passed it. The title says whether this is one film or the whole set; a set with no
  // stated count divides by two, the floor a plural marker guarantees, which keeps the
  // "larger than it may be, never smaller" direction the rest of this function takes.
  if (film) return films
  const aired = Number(target?.latestAired ?? target?.episodes)
  const isSeries = Number.isFinite(aired) && aired > 1
  if (item?.isBatch === true) return isSeries ? aired : 1
  // Episode-addressed metadata can name an unnumbered single. Its missing title
  // token does not establish that it contains the whole target season.
  if (item?.episodeAddressed === true) return 1
  return isSeries ? aired : 1
}

export { aliveRank }

/**
 * Build the one shape the comparator understands.
 *
 * The ranking reads `title`, `parseObject`, `date` and `seeders` off the candidate to
 * score resolution, disc-vs-web, codec, audio, bit depth, release version and freshness.
 * Callers used to assemble their own objects, and AutoGrab's carried the release under
 * `item`/`parsed` instead — so every one of those axes scored against `undefined` and
 * came out identical for every candidate. AutoGrab silently degenerated to
 * "alive → trusted → most seeders" while the modal ranked on the full score, and the two
 * disagreed on 8 of 12 shows despite calling the same comparator.
 *
 * Going through here is what makes that class of bug impossible rather than merely fixed.
 *
 * @param {import('./types.js').NyaaItem} item
 * @param {any} parsed anitomy parse, with `episodeNumber` already resolved to the target
 * @param {{ preferredResolution?: string, preferredCodecs?: string[], preferenceRank?: number, target?: any, originalParsed?: any, extra?: Record<string, any> }} [opts]
 */
/**
 * Mark releases their own group has already replaced.
 *
 * "Same fansub, v2 supersedes v1" is a real and strong signal — a v2 is a fix, so the v1
 * is known-broken. It used to be a pairwise gate inside the comparator, which made the
 * comparator non-transitive: v2 beat v1 by version, v1 beat another group's release by
 * score, and that release beat the v2. `Array.sort` with a cycle like that returns
 * implementation-defined output, so the same rows in a different order sorted differently
 * and AutoGrab and the modal picked different MTBB releases from an identical pool.
 *
 * Expressed as a property of the *pool* instead, the rule survives intact and the
 * comparator stays a total order: a v1 is only obsolete because a higher version of the
 * same thing exists, which is a fact about the set, not about the pair being compared.
 *
 * @param {any[]} candidates rank candidates, mutated in place
 * @returns {any[]} the same array
 */
export function markSupersededVersions (candidates, { trustGuards = false } = {}) {
  /** @type {Map<string, number>} */
  const best = new Map()
  // `trustGuards` (pick.js, `ledger.trustedNameNeedsTrust`): a row marked `nameWithoutStanding` (an untrusted upload under a normally
  // trusted name) revises nothing, and a trusted row is revised only by a trusted one.
  /** @type {Map<string, number>} */
  const bestTrusted = new Map()
  const keyOf = (c) => {
    const group = String(
      c?.parseObject?.release_group ||
      c?.parsed?.releaseGroup ||
      // The benchmark ledger stores the group at the top level, not under a parse.
      // Without this, every accepted row looks unattributed and earlier revisions
      // stay in the ranked list instead of folding away.
      c?.group ||
      c?.releaseGroup ||
      ''
    ).trim().toLowerCase()
    if (!group) return null
    // Scoped to the episode as well: a group's v2 of episode 5 says nothing about its
    // episode 6, and a batch is not a revision of a single. The episode is the one the
    // release STATES (`statedEpisode`, from the untouched parse): the pickers overwrite
    // `parsed.episodeNumber` with the target's resolved episode, so a group's "01-12" batch
    // read as episode 3 and its single "03v2" marked the whole batch superseded.
    const stated = c?.statedEpisode !== undefined ? c.statedEpisode : (
      c?.parsed?.episodeNumber ??
      c?.parseObject?.episode_number ??
      c?.episodeNumber ??
      c?.episode ??
      null
    )
    const ep = JSON.stringify(typeof stated === 'string' && /^\d+$/.test(stated) ? Number(stated) : stated)
    return `${group}|${ep}`
  }
  // A picker and the modal both run this over every accepted release. Parse each
  // title's revision and serialize its episode only once; the second pass needs
  // the frozen values, not another round of title/episode parsing.
  const metadata = candidates.map(c => {
    const k = keyOf(c)
    if (!k) return { key: null, version: null }
    const version = detectReleaseVersion(c.title, c.parseObject)
    if (!(trustGuards && c?.nameWithoutStanding === true)) {
      if (!best.has(k) || version > best.get(k)) best.set(k, version)
      if (c?.trusted === true && (!bestTrusted.has(k) || version > bestTrusted.get(k))) bestTrusted.set(k, version)
    }
    return { key: k, version }
  })
  candidates.forEach((candidate, index) => {
    const { key, version } = metadata[index]
    const over = trustGuards && candidate?.trusted === true ? bestTrusted.get(key) : best.get(key)
    candidate.superseded = key ? version < over : false
  })
  return candidates
}

/**
 * Nyaa ships size as a display string; AnimeTosho and the local cache ship bytes.
 * @param {string|number|null|undefined} size
 * @returns {number} bytes, 0 when unknown
 */
export function sizeToBytes (size) {
  if (typeof size === 'number' && Number.isFinite(size)) return size
  const s = String(size || '').trim()
  if (!s) return 0
  const m = s.match(/^([\d.]+)\s*(KiB|MiB|GiB|TiB|KB|MB|GB|TB|B)?$/i)
  if (!m) return 0
  const n = Number(m[1])
  if (!Number.isFinite(n)) return 0
  const mult = {
    B: 1, KB: 1e3, KIB: 1024, MB: 1e6, MIB: 1024 ** 2,
    GB: 1e9, GIB: 1024 ** 3, TB: 1e12, TIB: 1024 ** 4
  }[(m[2] || 'B').toUpperCase()] || 1
  return Math.round(n * mult)
}

export function toRankCandidate (item, parsed, opts = {}) {
  const kind = item?.kind === 'nzb' ? 'nzb' : 'torrent'
  const seadex = !!(item?.seadex || item?.seadexBest || item?.host === 'seadex')
  const candidate = {
    item,
    parsed,
    // Read by every quality axis. `parseObject` is the field name the scorer and the UI
    // both use; `parsed` alone is not enough.
    title: item?.title || '',
    parseObject: parsed,
    // Freshness is a real term in the score. Sorting rows that have no date and then
    // rendering rows that do meant the number on the CTRL+ALT breakdown was not the
    // number the list had been ordered by.
    date: item?.pubDate ?? item?.date ?? null,
    // NZB has no swarm: `null` reads as "unmeasured" everywhere (alive, seed health,
    // seeder tiebreak), whereas 0 would read as "dead" and bury every NZB.
    seeders: kind === 'nzb' ? null : (item?.seeders ?? null),
    // Read by the size-efficiency term. Nyaa reports it as a human string ("1.4 GiB") and
    // the scorer needs bytes; without this the Balanced preset scored every candidate 0
    // for size and behaved exactly like High quality.
    size: sizeToBytes(item?.size),
    // Copied, not left on `item` alone: `bytesPerEpisode` and the size-efficiency term
    // both read the candidate, and a nested-only flag is how a Torrentio pack's 322 MB
    // file size got divided by 25 episodes on any path that did not keep `item`.
    sizeIsPerFile: !!item?.sizeIsPerFile,
    // The tracker's flag on the uploader, or a group the user trusts by name (`isTrusted`; `opts.trustedGroups` is the viewer's list).
    trusted: isTrusted(item, parsed, Array.isArray(opts.trustedGroups) ? opts.trustedGroups : undefined),
    seadex: !!item?.seadex,
    seadexBest: !!item?.seadexBest,
    ...(item?.hdSource ? { hdSource: item.hdSource } : {}),
    kind,
    host: item?.host,
    preferenceRank: opts.preferenceRank ?? 50,
    /**
     * How many episodes this release covers, so size can be judged per episode.
     *
     * `bytesPerEpisode` divides by this and falls back to the whole file when it is absent —
     * which it always was here, so every pack was banded by its *total* size. A ten-episode
     * batch at 800 MB an episode read as an 8 GB "huge" release, and the download-size
     * preference steered away from exactly the packs it should have chosen. Measured on
     * Hellsing Ultimate: a trusted 1080p pack the report bands `standard` lost to a `huge`
     * one because the gate could not see the division.
     *
     * Only an *explicit* span counts. `episodesCovered` also guesses a cour length for a
     * release carrying no episode number at all, which is right for an untagged season pack
     * and badly wrong here: a film has no episode number either, so a 5 GiB feature was
     * divided by twelve and banded as if it were 400 MB. Guessing is safe when the answer
     * only labels a row; it is not safe when it decides what gets downloaded.
     *
     * Read off `opts.originalParsed` when the caller has it, because `parsed` here is the
     * *filter* parse: both callers overwrite `episodeNumber` with the target's resolved
     * episode before building the candidate, which flattens a span — "01-12" becomes "3" and
     * every pack then measures as a single episode. That silently disabled the whole
     * download-size preference for packs. Measured live on Hellsing Ultimate: all five
     * surviving rows (0.71–6.35 GB/ep) collapsed to one episode each, so every one banded
     * `huge`, the band gate tied them, and raw score handed AutoGrab the biggest release in
     * the pool no matter which preference was set.
     */
    episodesCovered: episodeSpanForSize(opts.originalParsed || parsed, item, opts.target || null),
    // The episode the title itself states, before the resolved episode overwrote it in
    // `parsed`; what a revision supersedes is keyed on it (markSupersededVersions).
    ...(opts.originalParsed ? { statedEpisode: opts.originalParsed.episodeNumber ?? opts.originalParsed.episode_number ?? null } : {}),
    ...(opts.extra || {})
  }
  enrichResultScores(candidate, {
    preferredResolution: opts.preferredResolution,
    preferredCodecs: opts.preferredCodecs,
    seadex
  })
  return candidate
}

/**
 * Prefer preferred fansub groups / resolution. Lower = better.
 * All Preferred Groups (and per-show preferred) share the same rank — list order does not matter.
 * @param {any} parsed
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{ title?: string, releaseGroup?: string } | null} [item]
 * @returns {number}
 */
export function preferenceRank (parsed, target, settings, item = null) {
  const ladder = groupLadder(target, settings)
  const group = String(parsed?.releaseGroup || item?.releaseGroup || '').trim()
  const groupFamily = foldGroupFamily(group)
  let rank = 50
  if (ladder[0] == null) rank = 10
  else if (ladder.some((g) => g != null && foldGroupFamily(g) === groupFamily)) rank = 0
  else rank = 40
  const wantRes = String(target.resolution || settings.resolution || '')
  if (wantRes) {
    const got = String(parsed?.videoResolution || item?.title || '')
    if (!got.includes(wantRes) && !got.includes(`${wantRes}p`)) rank += 5
  }
  return rank
}

/**
 * @param {string} [title]
 * @param {any} [parsed]
 * @param {{ preferredResolution?: string, preferredCodecs?: string[], assumeDefaults?: boolean, seeders?: number | null }} [opts]
 */
export function totalReleaseScore (title, parsed = null, opts = {}) {
  // Seed health is torrent-only; omit seeders (or pass null) for NZB / unknown.
  return scoreReleaseQuality(title, parsed, opts) + scoreSeedHealth(opts.seeders)
}

/**
 * @param {number} [seeders]
 * @returns {{ tier: 'dead' | 'low' | 'ok' | 'good', warn: boolean, label: string | null }}
 */
export function seederTier (seeders) {
  // Unmeasured — the UI offers a scrape rather than claiming a number.
  if (seeders == null) return { tier: 'unknown', warn: false, label: 'Seeders unknown' }
  const n = Number(seeders) || 0
  if (n <= 0) return { tier: 'dead', warn: true, label: 'No seeders' }
  if (n <= 3) return { tier: 'low', warn: true, label: 'Low speed' }
  if (n <= 19) return { tier: 'ok', warn: false, label: null }
  return { tier: 'good', warn: false, label: null }
}

/**
 * Full list / AutoGrab / "Best Release" comparison (seed health included in totalScore).
 * @param {CandidateLike} a
 * @param {CandidateLike} b
 * @param {{ trustedFirst?: boolean, sortEngine?: import('../types.js').SortEngineSettings | null, settings?: import('../types.js').SeasonalSettings | null, target?: any, lastPlayedGroup?: string, lastPlayedLine?: import('./releaseLine.js').ReleaseLine | null, preferredGroup?: string, preferredSizeBand?: string, sizeBandUnits?: string, oversizeSmallestFirst?: boolean, standingOrder?: boolean }} [opts]
 */
export function compareReleaseCandidates (a, b, opts = {}) {
  const engine = opts.sortEngine || sortEngineFromSettings(opts.settings)
  return compareWithSortEngine(a, b, {
    trustedFirst: opts.trustedFirst,
    // Under "Allowed" (pick.js `trustAlike`, owner R421) the trust flag adds no points.
    ...(opts.trustAlike ? { trustAlike: true } : {}),
    sortEngine: engine,
    settings: opts.settings,
    target: opts.target,
    // Forwarded explicitly. This wrapper is what production calls; when it silently
    // dropped the option, the group-affinity feature was inert in both the modal and
    // AutoGrab while a test that called `compareWithSortEngine` direct kept passing.
    // Both group signals go through — they rank at different heights, either side of SeaDex.
    lastPlayedGroup: opts.lastPlayedGroup,
    // The rest of the line that group was taken in (`releaseLine.js`).
    lastPlayedLine: opts.lastPlayedLine,
    preferredGroup: opts.preferredGroup,
    preferredSizeBand: opts.preferredSizeBand,
    sizeBandUnits: opts.sizeBandUnits,
    oversizeSmallestFirst: opts.oversizeSmallestFirst,
    // Standing (SeaDex, pinned group, known group) before the size preference; see `compareStanding`.
    standingOrder: opts.standingOrder,
    // A replay of a profile before v94 (pick.js `legacyStanding`): the order it ran. Forwarded like the rest, or the replay
    // ranks by the continuity order and every older row's recorded pick reads as a mismatch.
    ...(opts.legacyStanding ? { legacyStanding: true } : {}),
    // A replay of v94 or v96 (pick.js `spanBySize`): a pack's span and whole size as they ranked it.
    ...(opts.spanBySize ? { spanBySize: true } : {}),
    // The index's ledger (pick.js): a curated copy over the size preference has no curated lead (sortEngine.js `curatedLead`).
    ...(opts.curatedYieldsToSize ? { curatedYieldsToSize: true } : {})
  })
}

/**
 * @typedef {Object} CandidateLike
 * @property {number} [seeders]
 * @property {boolean} [trusted]
 * @property {boolean} [seadex]
 * @property {boolean} [seadexBest]
 * @property {number} [preferenceRank]
 * @property {number} [qualityScore] codec/source quality only
 * @property {number} [totalScore] quality + seed health
 * @property {{ managed?: boolean }} [source]
 * @property {boolean} [managed]
 * @property {'torrent' | 'nzb'} [kind]
 * @property {string} [host]
 */
