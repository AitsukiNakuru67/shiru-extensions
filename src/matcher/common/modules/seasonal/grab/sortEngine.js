/**
 * Editable torrent sort engine — simple (reorder) and advanced (weights) edit the same score.
 * Both modes use weighted scoring. Simple mode is a friendlier UI that rewrites weights from order.
 *
 * Hard gates before the weighted score — `compareSortPrelude`, in this order:
 *   - Alive (has seeders / playable)
 *   - An exact extras-entry identity, ahead of a broad parent-series bundle
 *   - An explicitly chosen resolution — gates everything below it
 *   - The group this show was last actually taken from (a decision the user made)
 *   - A sequel's row positively identified as its prequel, behind every other row
 *   - SeaDex, gated on alive
 *   - The group pinned in settings (a standing wish, weaker than either of the above)
 * Soft in the weighted score:
 *   - Freshness (newer upload). Revision number is not scored: it is one group's private
 *     history, and `supersededPenalty` already sinks the copy that group replaced.
 * Soft/implicit at the end:
 *   - Same-group higher revision → newer date → raw seeder count
 *
 * There is deliberately **no** "same fansub, higher revision always wins" gate: it made the
 * comparator non-transitive, so `Array.sort` returned different orders for the same rows in
 * a different starting order. See the note at the version term below.
 *
 * No import from `filters.js`. It used to pull in `groupLadder`, which it never called, and
 * that one dead line dragged the whole comparator into `filters.js` → `groupAffinity.js` →
 * `localStorage`. Ranking is pure arithmetic over rows; keep it that way.
 */
import { parseEpisodeField } from './episodeField.js'
import { foldAlnum, releaseEpisodeSpan, releaseSeasonFromTitle, releaseSeasonSpan, stripReleaseNoise, stripSeasonWords } from './titleNormalize.js'
// Safe: `variety.js` imports only `releaseQuality.js`, never this module, so no cycle.
import { sizeBand, bytesPerEpisode, sizeMeasuresOneFile, episodeMinutesForSize, sizeBandScale, isFilmTarget, filmsCoveredFromTitle, SIZE_BAND_NAMES } from './variety.js'
import { foldGroupFamily } from './groupFold.js'
import { groupStandingRank, statedGroup } from './knownGroup.js'
import { lineContinuityRank } from './releaseLine.js'
import { compareLineCoverage, lineCoversEntry } from './lineCoverage.js'
import {
  scoreSeedHealth,
  detectCodec,
  detectAudio,
  detectResolution,
  detectReleaseVersion,
  buildQualityBreakdown,
  matchesPreferredResolution,
  isDualAudioRelease,
  isSurroundAudioRelease
} from './releaseQuality.js'
import { isFansubGroup } from './fansubTier.js'
import { isUncensoredRelease, isHardsubRelease, isDubOnlyRelease, releaseHasChapters } from './viewingFactors.js'

/** @typedef {'alive' | 'seadex' | 'trusted' | 'group' | 'codec' | 'audio'} SortFactor */

/**
 * Editable simple-mode order.
 * Implicit (not listed): preferred resolution, Blu-ray-over-WEB, seeder tiebreak.
 * Blu-ray / Remux always rank above WEB; WEB-DL ranks above WEBRip inside the score.
 */
export const DEFAULT_SIMPLE_ORDER = /** @type {SortFactor[]} */ ([
  'alive',
  'seadex',
  'trusted',
  'group',
  'codec',
  'audio'
])

export const SORT_FACTOR_LABELS = {
  alive: 'Has seeders / playable',
  seadex: 'SeaDex curated',
  trusted: 'Trusted upload',
  group: 'Preferred fansub group',
  codec: 'Video codec',
  audio: 'Audio codec'
}

/** Template weights applied (scaled) when rebuilding from simple order. */
export const SIMPLE_FACTOR_WEIGHT_TEMPLATE = {
  alive: { deadPenalty: -150 },
  seadex: { seadexBest: 200, seadex: 120 },
  trusted: { trusted: 60 },
  group: { groupHit: 80 },
  codec: { codec: 40 },
  audio: { audio: 15 }
}

/** Advanced weights shown in settings (resolution / disc-vs-web / seeders are implicit). */
export const EDITABLE_ADVANCED_WEIGHTS = /** @type {const} */ ([
  'seadexBest',
  'seadex',
  'trusted',
  'groupHit',
  'groupMiss',
  'source',
  'codec',
  'audio',
  'fansub',
  'surround',
  'uncensored',
  'chapters',
  'hardsub',
  'dubOnly',
  // Editable because the removed "High quality" preset did nothing else: it set this to 0.
  // Exposing the number keeps that capability without a second concept to explain — the
  // preset was its only route, so deleting the presets without this would have removed the
  // behaviour rather than folding it in.
  'sizeEfficiency',
  'deadPenalty'
])

export const ADVANCED_WEIGHT_HELP = {
  seadexBest: 'Boost for SeaDex “best” picks',
  seadex: 'Boost for any SeaDex-curated release',
  trusted: 'Boost for trusted uploads (What counts as trusted)',
  groupHit: 'Boost when the fansub is in your preferred list',
  groupMiss: 'Score when the fansub is not preferred (usually 0)',
  source: 'Within WEB: WEB-DL (untouched) above WEBRip. Blu-ray always ranks above WEB.',
  codec: 'How strongly preferred video codecs matter',
  audio: 'How strongly audio quality matters',
  fansub: 'Boost for a fansub release',
  surround: 'Boost for 5.1 or 7.1 audio',
  uncensored: 'Boost for an uncensored release',
  chapters: 'Boost when the file has chapters',
  hardsub: 'Penalty for burnt-in subtitles',
  dubOnly: 'Penalty for a dub with no Japanese audio',
  deadPenalty: 'Penalty when a torrent has no seeders',
  supersededPenalty: 'Penalty when the same group released a newer revision (v2/v3) of this episode',
  sizeEfficiency: 'How much a smaller download matters, measured per episode. 0 ignores file size.'
}

/** @type {Record<string, number>} */
export const DEFAULT_ADVANCED_WEIGHTS = {
  seadexBest: 200,
  seadex: 120,
  trusted: 60,
  groupHit: 80,
  groupMiss: 0,
  codec: 40,
  /** Implicit — preferred resolution match (must outrank SeaDex best + encode) */
  resolution: 320,
  /** WEB-family weight (WEB-DL > WEBRip). Disc is a hard gate above WEB. */
  source: 20,
  /** Kept for migration / internal disc nuance among Remux vs BD */
  disc: 32,
  web: 16,
  audio: 15,
  /**
   * A second audio track (Japanese plus a dub). Small on purpose — owner C8: "a bonus, not
   * heavily wanted". Eight is less than one codec step and a sliver of the seed-health range,
   * so it settles near-ties and never carries a weaker release over a better one. Applied
   * only where the caller's settings carry `dualAudioBonus: true` (the search modal).
   */
  dualAudio: 0,
  /**
   * A fansub group's release (the Fansub tag, `isFansubGroup`). Owner 2026-11-02: a fansub is a
   * viewing factor like a Blu-ray source. Below one source step and below Trusted, so it picks
   * between comparable releases and never carries a WEB copy over a disc one.
   */
  fansub: 0,
  /** A 5.1 or 7.1 track (`isSurroundAudioRelease`): about one codec step. Owner 2026-11-02. */
  surround: 10,
  /**
   * Viewing factors (`viewingFactors.js`, owner 2026-11-02). Each picks between comparable releases: together with Fansub and
   * Surround they are capped at `VIEWING_FACTOR_CAP` either way, so they never carry a WEB copy over a Blu-ray one, and they sit
   * in the score, below the group standing.
   */
  uncensored: 20,
  /**
   * Chapters, so the opening and ending can be skipped; only where a file record says so. Off (0) until a reliable source
   * exists: owner 2026-11-03, "chapter info we can get only from torrent descriptions so i dont know if its realiable and
   * erai-raws dont have listed the chapter info but sometimes they have and sometimes they dont". The detector stays.
   */
  chapters: 0,
  hardsub: -30,
  /** An English dub with no Japanese track, for a viewer whose audio language is Japanese. */
  dubOnly: -30,
  /** Profile v99's Other audio weight. Its row is deleted (v99 rejected, owner 2026-11-04); the default stays only because the pinned v98
   * settings snapshot (seasonal-benchmark-report.mjs canonicalStrictAutograbPolicy) lists every weight and recorded runs are checked against it. */
  otherAudio: -30,
  seeders: 12,
  deadPenalty: -150,
  /**
   * Per revision above v1 (v2=+N, v3=+2N). **Zero, deliberately.**
   *
   * A revision number is a statement about one group's own history, not about quality: it
   * says this group published the same release before and corrected it. Scoring it compared
   * releases across groups on it, so a group that shipped four attempts outranked a group
   * that got it right once — Attack on Titan handed a v4 `+24` over every v1 in the pool for
   * no property a viewer can see.
   *
   * Within a group the comparison is real, and `supersededPenalty` below already makes it:
   * the copy its own group replaced sinks. That is the whole of what a version number can
   * honestly decide, so it is the only place it is spent.
   */
  version: 0,
  /** Cap for newer-upload soft boost (weaker than one version step). */
  freshness: 5,
  /**
   * Multiplier on the size band (see `sizeEfficiencyPoints`). 0 disables size entirely.
   *
   * 14 is the shipped value. It used to live in a "Balanced" preset that seeded this key,
   * with a "High quality" preset supplying 0 — and because nothing in the app ever set
   * `preset`, every install ran 14 while this default sat at 0. Folding the presets away
   * meant moving the real number here; leaving it at 0 would have silently moved everyone
   * onto the size-blind ranking they never chose.
   *
   * Still editable, so "ignore file size" remains one field away rather than a second
   * concept — see `EDITABLE_ADVANCED_WEIGHTS`.
   */
  sizeEfficiency: 14,
  /**
   * Applied when the same group published a higher revision of the same episode. Large
   * enough to sink a known-superseded release under a healthy sibling, which is what the
   * old hard version gate did — without the intransitivity that gate introduced.
   */
  supersededPenalty: -120,
  /**
   * Boost for a Usenet row when the torrent it is being compared against has a weak
   * swarm. Sized to overcome an ordinary quality gap but not a large one: Usenet is the
   * better answer for a 1-seeder show, not for every show.
   */
  usenetOverWeakSwarm: 70
}

/*
 * There are deliberately no sort presets.
 *
 * Two shipped once — "Balanced" and "High quality" — and they differed in exactly one
 * number, `sizeEfficiency`. The question they asked the user was "should a big Blu-ray beat
 * a small encode?", and the variety pass now answers it without asking: `diversifyTop`
 * reserves `BD_LEAD_SLOTS` at the head of the list for disc sources, so the best remux and
 * the best Blu-ray encode lead regardless of how the score weighs size. A preset that
 * promised to surface high-quality releases was promising something the display already
 * guarantees.
 *
 * They were also unreachable: no settings screen ever rendered them and nothing in the app
 * assigned `sortEngine.preset`, so every install ran the default and the second preset
 * existed only for A/B probes.
 */

/** Preferred codec order (best first). More efficient codecs → smaller files at the same quality. */
export const DEFAULT_CODEC_ORDER = ['av1', 'hevc', 'avc', 'mpeg']

/** @param {{ seeders?: number, source?: { managed?: boolean }, managed?: boolean, kind?: 'torrent' | 'nzb', host?: string }} r */
export function aliveRank (r) {
  if (r?.source?.managed || r?.managed) return 1
  if (r?.kind === 'nzb') return 1
  if (r?.host === 'amenzb' || r?.host === 'aninzb') return 1
  // Unknown (null/undefined) is not dead — it is unmeasured. Feeds like SeaDex
  // ship no seeder count at all, and treating that as 0 would drop every row they
  // return into the unseeded fold sight unseen. Only an explicit 0 counts as dead.
  if (r?.seeders == null) return 1
  return Number(r.seeders) > 0 ? 1 : 0
}

/**
 * Is this torrent's swarm too thin to rely on?
 *
 * The threshold that decides whether a Usenet row is worth preferring. Deliberately the
 * same band `seedHealthPoints` already punishes, so the two rules cannot disagree about
 * what "weak" means. Unmeasured seeders are not weak — they are unknown.
 * @param {any} r
 */
export function swarmIsWeak (r) {
  if (!r || r.kind === 'nzb') return false
  if (r.seeders == null) return false
  return (Number(r.seeders) || 0) <= 2
}

/** @param {{ seadexBest?: boolean, seadex?: boolean }} r */
function seadexRank (r) {
  if (r?.seadexBest) return 2
  if (r?.seadex) return 1
  return 0
}

/**
 * The curated lead of a release in the automatic pick's standing (`compareStanding`, `compareStandingOrder`): SeaDex's rank for a
 * live copy. Under `curatedYieldsToSize` (the index's ledger; owner 2026-11-12, relayed: "yeah currated download should not win if
 * its oversized") a curated copy over the viewer's size preference has none: it is ordered as any other release, by its line, its
 * group and the size order, behind the copies that fit. Size still refuses nothing; a curated copy that fits, or one of unknown
 * size, keeps its lead, and so does every curated copy of a viewer with no size preference. The list a person browses is not this
 * order's (the modal sets no size preference: curated stays first there, sizes in view).
 * @param {any} r
 * @param {{ curatedYieldsToSize?: boolean, preferredSizeBand?: string, sizeBandUnits?: string, target?: any, spanBySize?: boolean }} [opts]
 */
function curatedLead (r, opts = {}) {
  if (!(aliveRank(r) > 0)) return 0
  const rank = seadexRank(r)
  if (!rank || opts.curatedYieldsToSize !== true) return rank
  return curatedOverSize(r, opts) ? 0 : rank
}

/**
 * A live curated copy over the viewer's size preference, as the automatic pick reads it (`curatedLead`): it loses its curated lead
 * there. The release window's card says so (modalCard.js `releaseCardLabels`, owner R279 / R456). False without a size preference.
 * @param {any} r
 * @param {{ preferredSizeBand?: string, sizeBandUnits?: string, target?: any, spanBySize?: boolean }} [opts]
 */
export function curatedOverSize (r, opts = {}) {
  if (!(aliveRank(r) > 0) || !seadexRank(r)) return false
  const place = sizeOrderPlace(r, opts.spanBySize ? opts : { ...opts, packHoldsTarget: true })
  return !!place && place[0] === 2
}

/**
 * Rebuild editable weights from simple priority order (top = strongest).
 * Keeps implicit resolution / seeders / groupMiss from previous or defaults.
 * @param {SortFactor[]} order
 * @param {Record<string, number>} [prev]
 * @returns {Record<string, number>}
 */
export function weightsFromSimpleOrder (order, prev = {}) {
  const weights = {
    ...DEFAULT_ADVANCED_WEIGHTS,
    ...prev,
    resolution: prev.resolution ?? DEFAULT_ADVANCED_WEIGHTS.resolution,
    seeders: prev.seeders ?? DEFAULT_ADVANCED_WEIGHTS.seeders,
    groupMiss: prev.groupMiss ?? DEFAULT_ADVANCED_WEIGHTS.groupMiss
  }

  const factors = (Array.isArray(order) ? order : DEFAULT_SIMPLE_ORDER)
    .filter((f) => SIMPLE_FACTOR_WEIGHT_TEMPLATE[f])
  const n = Math.max(1, factors.length)

  for (let i = 0; i < factors.length; i++) {
    // Top ≈ 100% of template, bottom ≈ 40%
    const t = (n - i) / n
    const scale = 0.4 + 0.6 * t
    const template = SIMPLE_FACTOR_WEIGHT_TEMPLATE[factors[i]]
    for (const [key, base] of Object.entries(template)) {
      weights[key] = Math.round(Number(base) * scale)
    }
  }
  return weights
}

/**
 * @returns {import('../types.js').SortEngineSettings}
 */
export function defaultSortEngine () {
  const simpleOrder = [...DEFAULT_SIMPLE_ORDER]
  return {
    mode: 'simple',
    simpleOrder,
    preferredCodecs: [...DEFAULT_CODEC_ORDER],
    weights: weightsFromSimpleOrder(simpleOrder, { ...DEFAULT_ADVANCED_WEIGHTS })
  }
}

/**
 * @param {string[]} order
 * @returns {SortFactor[]}
 */
function normalizeSimpleOrder (order) {
  /** @type {SortFactor[]} */
  const out = []
  for (const raw of order || []) {
    if (DEFAULT_SIMPLE_ORDER.includes(/** @type {SortFactor} */ (raw)) && !out.includes(/** @type {SortFactor} */ (raw))) {
      out.push(/** @type {SortFactor} */ (raw))
    }
  }
  for (const k of DEFAULT_SIMPLE_ORDER) {
    if (!out.includes(k)) out.push(k)
  }
  return out
}

/**
 * @param {import('../types.js').SortEngineSettings | null | undefined} raw
 * @returns {import('../types.js').SortEngineSettings}
 */
export function normalizeSortEngine (raw) {
  const base = defaultSortEngine()
  if (!raw || typeof raw !== 'object') return base
  const mode = raw.mode === 'advanced' ? 'advanced' : 'simple'
  const simpleOrder = normalizeSimpleOrder(Array.isArray(raw.simpleOrder) ? raw.simpleOrder : base.simpleOrder)
  const codecs = Array.isArray(raw.preferredCodecs) && raw.preferredCodecs.length
    ? raw.preferredCodecs.map(String)
    : base.preferredCodecs

  // Defaults first, the user's own weights on top — a value someone has deliberately
  // changed is never discarded.
  let weights = {
    ...base.weights,
    ...(raw.weights && typeof raw.weights === 'object' ? raw.weights : {})
  }
  if (weights.source == null) weights.source = DEFAULT_ADVANCED_WEIGHTS.source
  // Keep internal disc/web scales derived from source for scoring nuance
  weights.disc = Math.round(Number(weights.source) * 1.6)
  weights.web = Number(weights.source)

  // Simple mode keeps weights in sync with order (same scoring as advanced)
  if (mode === 'simple') {
    weights = weightsFromSimpleOrder(simpleOrder, weights)
    weights.source = weights.source ?? DEFAULT_ADVANCED_WEIGHTS.source
    weights.disc = Math.round(Number(weights.source) * 1.6)
    weights.web = Number(weights.source)
  }

  return { mode, simpleOrder, preferredCodecs: codecs, weights }
}

/**
 * @param {import('../types.js').SeasonalSettings | null | undefined} settings
 */
export function sortEngineFromSettings (settings) {
  return normalizeSortEngine(settings?.sortEngine)
}

/**
 * The gates that sit above every score — and above any sort axis the user picks.
 *
 * Split out because the torrent modal needs exactly this and nothing below it: when the
 * list is ordered by size or date, these still come first ("dead last, whatever the sort
 * mode"), but the weighted score must not. It restated the rule instead of calling it,
 * and the copy had already drifted — it ranked SeaDex without the alive gate and knew
 * nothing about the group affinity, so the same two rows ordered one way under "Best"
 * and another under "Newest".
 *
 * Returns 0 when none of the gates separate the two rows, which is the caller's signal to
 * fall through to whatever it ranks by.
 *
 * @param {any} a
 * @param {any} b
 * @param {{
 *   sortEngine?: import('../types.js').SortEngineSettings | null,
 *   settings?: import('../types.js').SeasonalSettings | null,
 *   target?: import('./types.js').GrabTarget | null,
 *   lastPlayedGroup?: string,
 *   preferredGroup?: string,
 *   preferredSizeBand?: string,
 *   sizeBandUnits?: string,
 *   oversizeSmallestFirst?: boolean
 * }} [opts]
 * @returns {number}
 */
/**
 * The release names a season the target did not ask for.
 *
 * Defence in depth behind the resolver, not a substitute for it. Every row reaching the
 * ranker has passed `resolveReleaseToTarget` and is *assumed* correct, and until now nothing
 * downstream could tell otherwise: this comparator ranks on seed health, encode quality and
 * group affinity, none of which correlate with naming the right season. Measured on the
 * mal-top corpus, the depth at which the first wrong-season row sat in an entry's ranked head
 * was essentially flat across positions 0–7 — a bad row was as likely to lead as to trail,
 * because nothing was sorting on it.
 *
 * Deliberately weaker than the resolver's own gate: it asks only the unambiguous question
 * (the release states a season, the target states a different one) and skips every identity
 * case the resolver argues about, because a mistake here costs ordering rather than the row.
 *
 * A release SeaDex lists for the target's own AniList id never contradicts it here (owner 2026-11-06, "Best first": a SeaDex
 * best release is tried before its SeaDex alternatives). SeaDex keys by AniList id, so a stated season is the release's own
 * numbering (`NieR Automata Ver1.1a - S01E13 [PMR]` for Part 2, which TVDB files as S01E13), as `identifiedAsThePrequel`
 * already reads a SeaDex row; the standing step (`seadexRank`) then puts the best before the alternatives.
 *
 * @param {any} c
 * @param {any} target
 */
function contradictsTargetSeason (c, target) {
  const want = Number(target?.seasonHint)
  if (!Number.isFinite(want) || want <= 0) return false
  if (c?.seadex || c?.seadexBest || c?.item?.seadex || c?.item?.seadexBest || c?.host === 'seadex' || c?.item?.host === 'seadex') return false
  const declared = Number(c?.parseObject?.anime_season ?? c?.parseObject?.animeSeason)
  if (!Number.isFinite(declared) || declared <= 0) return false
  if (declared === want) return false
  // Nor is the season the catalogue files the key in, for an entry read as a first season throughout that has no sequel series
  // (benchmarkVerifier.js `keyCatalogSeason`: `One Piece Season 17 (Dress Rosa)` for key 639, TVDB's S17).
  const keySeason = Number(target?.mappedSeason)
  if (want === 1 && keySeason > 1 && declared === keySeason) {
    const related = target?.relatedTitles || []
    const own = Number(target?.year)
    const latePrequel = own > 0 && related.some((/** @type {any} */ r) => ['PREQUEL', 'PARENT'].includes(r?.relationType) && Number(r?.year) > own)
    if (latePrequel || !related.some((/** @type {any} */ r) => r?.relationType === 'SEQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))) return false
  }
  // A pack spanning the wanted season is not a contradiction — it contains it.
  const span = releaseSeasonSpan(String(c?.title || ''))
  if (span && want >= span.lo && want <= span.hi) return false
  return true
}

/**
 * The release is positively the sequel target's prequel (or carries it) — for sequel
 * targets only (`seasonHint` > 1).
 *
 * A sequel's pool mixes rows that name the season (`Tokyo Ghoul:re 2nd Season`) with rows
 * that carry nothing but the franchise name the sequel shares with the season before it.
 * The resolver has to keep the latter: a group that restarted its numbering for the new
 * season names its episodes exactly that way. Most such rows stay ambiguous, and ambiguity
 * alone moves nothing here — promoting every row that states a season put Part 2, recap,
 * mini-series and dub rows the resolver let through above a trusted release of the
 * requested episode. Only a row the prequel's own facts identify is demoted:
 *   - A pack whose stated run starts inside the prequel's episode count and ends past this
 *     entry's own count: `Tokyo Ghoul Re (01-24)` for a 12-episode sequel after a
 *     12-episode prequel, `Hataraku Maou-sama! - 01 ~ 13` for a 12-episode sequel after a
 *     13-episode one. A restarted-numbering batch of this entry cannot run past this
 *     entry's length, and a continued one (`13-24`) does not start inside the prequel.
 *   - A row published more than a month before the requested episode aired. It was the
 *     prequel's when it went up. Only when the target carries that airing time.
 * And only a row whose name equals a PREQUEL/PARENT relation's title, every `|` alias
 * included, that states no season or season span and is not SeaDex (keyed by AniList id).
 *
 * Per-row rank, so the comparator stays transitive; among rows that are all identified (or
 * none) nothing changes, and an entry whose only releases are identified still gets one.
 *
 * @param {any} c
 * @param {any} target
 * @returns {0 | 1}
 */
function identifiedAsThePrequel (c, target) {
  const want = Number(target?.seasonHint)
  if (!Number.isFinite(want) || want <= 1) return 0
  if (c?.seadex || c?.seadexBest || c?.item?.seadex || c?.item?.seadexBest) return 0
  const prior = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
    .filter((r) => ['PREQUEL', 'PARENT'].includes(String(r?.relationType || '').toUpperCase()))
  if (!prior.length) return 0
  const declared = Number(c?.parseObject?.anime_season ?? c?.parseObject?.animeSeason)
  if (Number.isFinite(declared) && declared > 0) return 0
  const title = String(c?.title || c?.item?.title || '')
  if (releaseSeasonFromTitle(title) != null || releaseSeasonSpan(title)) return 0
  const name = String(c?.parseObject?.animeTitle ?? c?.parseObject?.anime_title ?? '')
  const segments = name.split('|').map((seg) => foldAlnum(seg)).filter(Boolean)
  if (!segments.length) return 0
  const key = (t) => foldAlnum(stripSeasonWords(String(t || '')).body || String(t || ''))
  const owner = prior.find((r) => segments.every((seg) => (r.titles || []).some((t) => key(t) === seg)))
  if (!owner) return 0
  const priorEpisodes = Number(owner.episodes)
  const ownEpisodes = Number(target.episodes)
  const span = releaseEpisodeSpan(title)
  if (span && priorEpisodes > 0 && ownEpisodes > 0 &&
      span.lo <= priorEpisodes && span.hi > ownEpisodes) return 1
  const airedAt = Number(target.airedAt)
  const published = releaseDateMs(c) || releaseDateMs(c?.item)
  if (airedAt > 0 && published > 0 && published < airedAt - PREQUEL_UPLOAD_MARGIN_MS) return 1
  return 0
}

/** A month: wider than any pre-air leak or early streaming drop seen ahead of a broadcast. */
const PREQUEL_UPLOAD_MARGIN_MS = 30 * 24 * 60 * 60 * 1000

/**
 * An extras target is often published in a parent-series bundle, but that bundle is only a
 * fallback when an exact entry release exists. File selection can safely narrow ordinary
 * season packs by episode number; it cannot infer which of several S00/OVA siblings belongs
 * to a particular AniList extra when the pack has no shared numbering map.
 *
 * This is deliberately a per-row rank rather than a reject. A broad parent bundle remains
 * usable when it is the only available source, while an exact `Show OVA` release wins over
 * `Show S1 + S2 + OVA` before codec or swarm quality can silently choose the wider bundle.
 *
 * @param {any} candidate
 * @param {any} target
 * @returns {0 | 1}
 */
function extrasEntryIdentityRank (candidate, target) {
  const format = String(target?.format || '').toUpperCase()
  if (!['OVA', 'ONA', 'SPECIAL'].includes(format)) return 0
  // An ONA is an extra only beside a parent series (`extrasParentMedia`'s test): most ONAs are a series of their own (Tomodachi Game, To Be Hero,
  // Quanzhi Fashi), whose `Season 1` BD and `(2016)` batches are the entry's own releases, not a parent bundle (/rank autoplay 2026-11-11).
  if (format === 'ONA' && !(Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
    .some((r) => String(r?.relationType || '').toUpperCase() === 'PARENT')) return 0

  const aliases = [
    ...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : []),
    ...(Array.isArray(target?.titles) ? target.titles : [])
  ]
    .map((value) => foldAlnum(stripReleaseNoise(String(value || ''))))
    // A bare "OVA" / "Special" is a marker, not an identifying title.
    .filter((key) => key.length >= 8)
  if (!aliases.length) return 0

  const releaseKey = foldAlnum(stripReleaseNoise(String(candidate?.title || '')))
  return aliases.includes(releaseKey) ? 0 : 1
}

/**
 * R265-3: When a target's title names a decade/milestone anniversary ordinal (`10th`/`20th`/`30th`…),
 * a release carrying that ordinal ranks ahead of bare franchise batches that omit it. Per-row key.
 * @param {any} candidate
 * @param {any} target
 * @returns {number}
 */
function milestoneOrdinalRank (candidate, target) {
  const m = /\b((?:10|15|20|25|30|35|40|45|50)th)\b/i.exec(String(target?.title || target?.displayTitle || ''))
  if (!m) return 0
  const spaced = String(candidate?.title || '').replace(/[._]/g, ' ')
  return new RegExp(`\\b${m[1]}\\b`, 'i').test(spaced) ? 0 : 1
}

/**
 * The identity half of the prelude: the terms that say whether a row answers *this* request
 * at all, or answers the request the user already committed to — liveness, a season the
 * target did not ask for, an extras bundle versus the exact entry release, the chosen
 * resolution, and the season's run lock (`lastPlayedGroup`).
 *
 * Split out of `compareSortPrelude` so AutoGrab's oversized-tier health override
 * (`oversizeHealthOverride` in the picker) can require that a replacement is identity-equal
 * to the release it replaces: the override is a judgement about health among rows identity
 * cannot separate, never a way for a better-seeded wrong-season row to lead. Every term is a
 * per-row key, so equality here is an equivalence.
 *
 * @param {any} a
 * @param {any} b
 * @param {{ settings?: any, target?: any, lastPlayedGroup?: string }} [opts]
 * @returns {number}
 */
export function compareIdentityPrelude (a, b, opts = {}) {
  // Playable / seeded first — then the same Sum shown in CTRL+ALT
  const alive = aliveRank(b) - aliveRank(a)
  if (alive) return alive

  /**
   * A release naming the wrong season loses to one that does not — above every quality and
   * curation term, for the same reason the resolution gate sits high: it is not a worse
   * answer to the question, it is an answer to a different question. Among rows that all
   * contradict, ordering is untouched, so an entry whose whole pool is wrong still ranks
   * internally as before.
   */
  if (opts.target) {
    const wa = contradictsTargetSeason(a, opts.target) ? 1 : 0
    const wb = contradictsTargetSeason(b, opts.target) ? 1 : 0
    if (wa !== wb) return wa - wb

    // A direct entry release is a stronger delivery shape than a parent bundle with a
    // collection of indistinguishable extras. Keep this above quality and curation, but below
    // liveness: an unavailable exact torrent cannot serve the user at all.
    const ea = extrasEntryIdentityRank(a, opts.target)
    const eb = extrasEntryIdentityRank(b, opts.target)
    if (ea !== eb) return ea - eb

    const ma = milestoneOrdinalRank(a, opts.target)
    const mb = milestoneOrdinalRank(b, opts.target)
    if (ma !== mb) return ma - mb
  }

  /**
   * Resolution gates everything below it.
   *
   * A chosen resolution is a statement about what the display can actually show, so a
   * release failing it is not a worse answer — it is not an answer. That belongs above the
   * group and curation rules, not below. While it sat below, a pinned or last-played group
   * in the wrong resolution outranked a release the user could actually play, and the
   * modal's own display filter then dropped that winner from the list entirely — the same
   * disagreement that had AutoGrab choosing 480p and 2160p rows nobody could see.
   *
   * Inert when no resolution is chosen, which is the "Any" default.
   */
  const preferredRes = opts.target?.resolution || opts.settings?.resolution
  if (preferredRes) {
    // The release window's rows carry their place under the upscale reading (`resolutionRungs`, modalView.js `resolutionRung`):
    // a native copy of a show whose HD is an upscale before the chosen resolution, a copy named as upscaled after the rest.
    const rung = (/** @type {any} */ r) => opts.resolutionRungs === true && Number.isFinite(r?.resolutionRung) ? r.resolutionRung
      : (matchesPreferredResolution(r.title, r.parseObject, preferredRes) ? 1 : 0)
    const ra = rung(a)
    const rb = rung(b)
    if (ra !== rb) return rb - ra
  }

  /**
   * The group this show was last actually taken from — above SeaDex.
   *
   * A season watched half in Erai-raws and half in SubsPlease has mismatched subtitle
   * styling, naming and timing, which is more jarring than a marginally lower quality
   * score. This is the strongest evidence of what the user wants because they *acted* on
   * it — they played or queued that release. So it outranks a curated recommendation,
   * which is a stranger's opinion however well informed.
   *
   * Deliberately distinct from `preferredGroup` below. The two used to be one value, which
   * made them impossible to rank apart; `effectivePreferredGroup` in `groupAffinity.js` has
   * always drawn the distinction (`source: 'learned'` vs `'override'`) and the ranking
   * simply flattened it.
   *
   * Normalised through the same function as the candidates, so "Erai-raws" recorded from
   * one release matches "erai-raws" on another. Inert on a first episode.
   */
  const lastKey = foldGroupFamily(opts.lastPlayedGroup || '')
  if (lastKey) {
    const la = foldGroupFamily(standingGroupKey(a)) === lastKey ? 1 : 0
    const lb = foldGroupFamily(standingGroupKey(b)) === lastKey ? 1 : 0
    if (la !== lb) return lb - la
    // Inside that group, the encode the show was taken in: its resolution, then its size band (`releaseLine.js`, owner
    // 2026-11-01: "the most seemless and consistent"). Only orders the group's own rows; never refuses one.
    if (la && opts.lastPlayedLine) {
      const minutes = episodeMinutesForSize(opts.target || opts.media)
      const ca = lineContinuityRank(a, opts.lastPlayedLine, minutes)
      const cb = lineContinuityRank(b, opts.lastPlayedLine, minutes)
      if (ca !== cb) return ca - cb
    }
  }

  // A sequel's row that is positively its prequel goes behind every row that is not — see
  // `identifiedAsThePrequel`. Below resolution (a statement about what the display can
  // show) and below the last-played group: that group is the season's run lock, and the
  // resolver has already accepted its row as this episode. Above every size and curation
  // preference.
  if (opts.target) {
    const pa = identifiedAsThePrequel(a, opts.target)
    const pb = identifiedAsThePrequel(b, opts.target)
    if (pa !== pb) return pa - pb
  }
  return 0
}

/**
 * Group standing, the search modal's definition (`groupStandingRank`, knownGroup.js, the one list both read): 2 = a known group
 * (the fansub list, or a named simulcast ripper), 1 = any other named group, 0 = no name (no group, No Group, Anonymous,
 * Unknown, none, N/A). The middle level keeps a named encoder (VARYG, a BD remuxer nobody lists) above an anonymous upload. A
 * row may state it itself: `knownGroup: true` is 2, `false` is 0. Per row, so the order it feeds stays transitive.
 *
 * @param {any} r
 * @returns {0 | 1 | 2}
 */
export function knownGroupRank (r) {
  // An untrusted upload under a name whose uploads are normally trusted stands as any named, unknown uploader (`nameWithoutStanding`).
  if (r?.nameWithoutStanding === true) return 1
  if (r?.knownGroup === true) return 2
  if (r?.knownGroup === false) return 0
  return groupStandingRank(r)
}

/**
 * Standing: what the comparator knows about who made a release, below identity (alive, season, resolution, last-played
 * group, prequel) and above any size or score. SeaDex (alive) > the group pinned for the show > a known group > the rest.
 *
 * @param {any} a
 * @param {any} b
 * @param {{ preferredGroup?: string, lineFit?: boolean, target?: any }} [opts]
 */
export function compareStanding (a, b, opts = {}) {
  const seadexDelta = curatedLead(b, opts) - curatedLead(a, opts)
  if (seadexDelta) return seadexDelta
  const preferKey = foldGroupFamily(opts.preferredGroup || '')
  if (preferKey) {
    const pa = foldGroupFamily(standingGroupKey(a)) === preferKey ? 1 : 0
    const pb = foldGroupFamily(standingGroupKey(b)) === preferKey ? 1 : 0
    if (pa !== pb) return pb - pa
  }
  // `lineFit` (the walk's set-aside rules): line coverage below the pin, as AutoGrab's order reads it (`compareStandingOrder`).
  if (opts.lineFit) {
    const line = compareLineFit(a, b, opts.target)
    if (line) return line
  }
  return knownGroupRank(b) - knownGroupRank(a)
}

/**
 * A release holding more than its target: a stated span longer than the entry's episode count, or, for a film or one-episode
 * target, a season (`Call of Justice S01` for the 2012 film), a film count or a span over one (`Movies 1-17`), or a whole series.
 * @param {any} r
 * @param {any} target
 */
export function spanExceedsTarget (r, target) {
  if (!target) return false
  const count = Number(target.episodes)
  const covered = Number(r?.episodesCovered) || 1
  // Any entry with a known count: a stated span longer than the entry holds another work too (`Strike the Blood - 01 ~ 24`, the
  // TV season, for the 12-episode IV OVA). Count, not the last number, so a continued `13 ~ 24` still fits a 12-episode part.
  if (count > 0 && covered > count) return true
  if (!(isFilmTarget(target) || count === 1)) return false
  const title = String(r?.title || '')
  if (covered > 1) return true
  if (isFilmTarget(target) && filmsCoveredFromTitle(title) > 1) return true
  if (releaseSeasonFromTitle(title) != null) return true
  // A TV episode past 999 (`Detective Conan S01E1141 ... (Meitantei Conan Movie 14: Tenkuu no Lost Ship)`), which the season
  // reader's three-digit form does not take.
  if (/(?:^|[^A-Za-z0-9])S0*[1-9]\d?E\d{4}(?![0-9])/i.test(title)) return true
  return /complete\s+series|\bseasons?\s*\d+\s*(?:to|-|–|~|&|\+)\s*(?:season\s*)?\d+|\bS\d+\s*[-+~]\s*S?\d+\b/i.test(title)
}

/**
 * A span that holds another work or season instead of the target (`spanExceedsTarget`). For a series entry, a stated span
 * longer than the entry (`Strike the Blood - 01 ~ 24`, the TV season, for the 12-episode IV OVA). For a film or one-episode
 * target, a TV season or a TV episode (`Cyborg 009 - Call of Justice S01` for the 2012 film, `Detective Conan S01E1141 ...
 * (Movie 14: Tenkuu no Lost Ship)`), or a span that names no film, OVA or special; a pack that names them (`Complete Series
 * (Season 01 to 09+Movies+Specials+OVAs)`, `Movies 01-06`) may hold the target, and its file list decides.
 * @param {any} r
 * @param {any} target
 */
export function spanHoldsOtherWork (r, target) {
  if (!spanExceedsTarget(r, target)) return false
  if (!(isFilmTarget(target) || Number(target?.episodes) === 1)) return true
  const title = String(r?.title || '')
  if (/(?:^|[^A-Za-z0-9])S0*\d{1,2}E\d{1,4}(?![0-9])/i.test(title)) return true
  return !(filmsCoveredFromTitle(title) > 1 || /\b(?:movies?|films?|gekijou?ban|ova|oad|specials?)\b/i.test(title))
}

const STATED_FILM_COUNT = /\b(?:movies?|films?)\s*0*\d+\s*(?:-|~|–|&|to)\s*0*\d+|\b\d+\s*(?:movies|films)\b/i

/**
 * A pack's title naming more than its season: seasons together, a complete series, or films added. Not OVAs or specials
 * added: a few short extras leave the season's size per episode a fair guess (`86 Part 2 + Specials`, 45.7 GiB for 12).
 */
const HOLDS_MORE = /\bS\d{1,2}\s*[+&]\s*S?\d{1,2}\b|\bseasons?\s*\d+\s*(?:to|-|–|~|&|\+)\s*(?:season\s*)?\d+|\bcomplete\s+(?:series|collection|franchise)\b|[+&]\s*(?:movies?|films?)\b|\bmovies?\s*\d+\s*[-~–]\s*\d+/i

/**
 * OVAs, OADs or specials added to a series (`School Days + OVAs`, `Toradora! (BD Batch + OVA + Specials)`). For an OVA, special,
 * ONA or film target that is the part it wants, so the pack holds more than the target; for a TV season it is a few extras.
 */
const HOLDS_EXTRAS = /[+&]\s*(?:ovas?|oads?|oavs?|specials?|extras?)\b|\(\s*(?:ovas?|oads?|specials?)\s*\)/i

/**
 * Size per episode is a guess for this pack (`packHoldsTarget`): it holds more than the target (`spanExceedsTarget`, or its
 * title names more than one part: seasons together, a complete series, films added, or for a target outside a TV series the
 * extras added) and states no count of its own, so its whole size was divided by the target's length, or by nothing. A stated
 * episode range or film count (`01 ~ 24`, `Movies 1-17`) gives a real size per episode.
 * @param {any} r
 * @param {any} target
 */
function packSizeUnknownPerEpisode (r, target) {
  if (sizeMeasuresOneFile(r) || spanHoldsOtherWork(r, target)) return false
  const title = String(r?.title || '')
  const extrasTarget = isFilmTarget(target) || !['TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase())
  if (!spanExceedsTarget(r, target) && !HOLDS_MORE.test(title) && !(extrasTarget && HOLDS_EXTRAS.test(title))) return false
  // A film count the title states (`Movies 1-17`, `8 Films`); a bare plural is the size guess's floor of two, not a count.
  if (isFilmTarget(target)) return !STATED_FILM_COUNT.test(title)
  const covered = Number(r?.episodesCovered) || 1
  return covered <= 1 || covered === Number(target?.latestAired ?? target?.episodes)
}

/**
 * Line coverage as the standing order reads it (`compareStandingOrder` step 2), for every rule that weighs standing: a release
 * whose group carries the show first; a span holding another work counts as a lone release. 0 unless both rows are marked.
 * @param {any} a @param {any} b @param {any} [target]
 */
export function compareLineFit (a, b, target) {
  // A release holding another work too carries that work's line, not this one's.
  const exceeds = (/** @type {any} */ r) => !!target && spanExceedsTarget(r, target)
  return compareLineCoverage(exceeds(a) ? { lineRun: 1 } : a, exceeds(b) ? { lineRun: 1 } : b)
}

/**
 * AutoGrab's order between identity and score (`standingOrder`), first difference decides:
 * 1. SeaDex (alive), then the group pinned for the show (`compareStanding`'s first two keys);
 * 2. line coverage (`lineCoverage.js`): a release whose group carries the show past the wanted episode before one that stands
 *    alone (owner rule "AutoGrab continuity first");
 * 3. a named group before no name (owner 2026-10-30: a no-name release is never put first for being smaller);
 * 4. a span holding another work instead of a film or one-episode target (`spanHoldsOtherWork`: a TV season or episode);
 * 5. the size preference (`compareSizeOrder`): in band, unknown, then over it by least overshoot. A pack holding more than
 *    the target whose size per episode is only a guess (`packSizeUnknownPerEpisode`: seasons together, a series with its
 *    films, no stated count) is judged as in band: only the target's files download, and the walk weighs those (owner
 *    2026-11-03: "it could and should have done that becuase we are picking only one file from the pack", of a 387 GiB
 *    Dragon Ball Z series pack for one film);
 * 6. within a size class, a group carrying every episode of the entry before a partial line (`lineCoversEntry`), a pack
 *    holding the target and more included;
 * 7. a known group before a named one.
 * A pack holding the target never stands behind a smaller release for its size or its span; one holding another work, or a
 * wrong season, still does (step 4, identity, and the line: `compareLineFit`). A replay of v94 or v96 (`spanBySize`) ranks as
 * they ran: any span behind a release holding the target alone, the pack's whole size in the size order, and no span in the
 * whole-entry step. Size still never refuses; it only orders.
 * @param {any} a
 * @param {any} b
 * @param {{ preferredGroup?: string, preferredSizeBand?: string, sizeBandUnits?: string, target?: any, spanBySize?: boolean }} [opts]
 */
export function compareStandingOrder (a, b, opts = {}) {
  const seadexDelta = curatedLead(b, opts) - curatedLead(a, opts)
  if (seadexDelta) return seadexDelta
  const preferKey = foldGroupFamily(opts.preferredGroup || '')
  if (preferKey) {
    const pa = foldGroupFamily(releaseGroupKey(a)) === preferKey ? 1 : 0
    const pb = foldGroupFamily(releaseGroupKey(b)) === preferKey ? 1 : 0
    if (pa !== pb) return pb - pa
  }
  const line = compareLineFit(a, b, opts.target)
  if (line) return line
  const named = (knownGroupRank(b) > 0 ? 1 : 0) - (knownGroupRank(a) > 0 ? 1 : 0)
  if (named) return named
  const spanBySize = opts.spanBySize === true
  // Before a pack's size or line: a span holding another work instead of the target (v94/v96: any span).
  const otherWork = (/** @type {any} */ r) => spanBySize ? spanExceedsTarget(r, opts.target) : spanHoldsOtherWork(r, opts.target)
  if (opts.target) {
    const sa = otherWork(a) ? 1 : 0
    const sb = otherWork(b) ? 1 : 0
    if (sa !== sb) return sa - sb
  }
  const size = compareSizeOrder(a, b, spanBySize ? opts : { ...opts, packHoldsTarget: true })
  if (size) return size
  if (opts.target) {
    const whole = (/** @type {any} */ r) => !otherWork(r) && lineCoversEntry(r, opts.target) ? 1 : 0
    const wa = whole(a)
    const wb = whole(b)
    if (wa !== wb) return wb - wa
  }
  return knownGroupRank(b) - knownGroupRank(a)
}

/**
 * The size preference as an order only, below standing (`standingOrder`): releases within the ceiling first, then those of
 * unknown size, then those above it, the least overshoot first (a row its own group revised away behind the rest). Within
 * the ceiling size decides nothing: the score, with its own size points, does. Inert without `preferredSizeBand`.
 *
 * @param {any} a
 * @param {any} b
 * `packHoldsTarget` (AutoGrab's order, `compareStandingOrder`): a pack holding more than the target whose size per episode is
 * only a guess (`packSizeUnknownPerEpisode`) counts as in band: only the target's files download, and the walk weighs those.
 * A pack of the target alone keeps its size per episode (a 58 GiB remux of 12 episodes is 4.8 GiB an episode).
 *
 * @param {any} a
 * @param {any} b
 * @param {{ preferredSizeBand?: string, sizeBandUnits?: string, target?: any, packHoldsTarget?: boolean }} [opts]
 */
export function compareSizeOrder (a, b, opts = {}) {
  const want = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (opts.preferredSizeBand))
  if (want < 0) return 0
  const minutes = episodeMinutesForSize(opts.target)
  const sizeClass = (/** @type {any} */ r) => {
    if (opts.packHoldsTarget && opts.target && packSizeUnknownPerEpisode(r, opts.target)) return 0
    const i = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (sizeBand(bytesPerEpisode(r), minutes, opts.sizeBandUnits)))
    return i < 0 ? 1 : i <= want ? 0 : 2
  }
  // Place in the size order: the class, then (above the ceiling only) a row its group revised away behind the rest and the least
  // overshoot first. `sizeOrderFloor` (pick.js, `ledger.trustKeepsPlaceUnderAllowed`): an untrusted row stands no earlier here than the
  // best-placed trusted row of its pool.
  const place = (/** @type {any} */ r) => {
    const own = sizeOrderPlaceOf(sizeClass(r), r)
    const floor = r?.sizeOrderFloor
    return Array.isArray(floor) && compareSizePlaces(own, floor) < 0 ? floor : own
  }
  return compareSizePlaces(place(a), place(b))
}

/** @param {number} cls @param {any} r @returns {[number, number, number]} */
const sizeOrderPlaceOf = (cls, r) => cls === 2 ? [2, r?.revisedAway === true ? 1 : 0, Number(bytesPerEpisode(r)) || 0] : [cls, 0, 0]

/** @param {number[]} x @param {number[]} y */
const compareSizePlaces = (x, y) => (x[0] - y[0]) || (x[1] - y[1]) || (x[2] - y[2])

/**
 * A row's own place in the size order (`compareSizeOrder`, the same options), or null without a size preference. For pick.js, which
 * reads the best place among a pool's trusted rows (`sizeOrderFloor`).
 * @param {any} r
 * @param {{ preferredSizeBand?: string, sizeBandUnits?: string, target?: any, packHoldsTarget?: boolean }} [opts]
 * @returns {[number, number, number] | null}
 */
export function sizeOrderPlace (r, opts = {}) {
  const want = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (opts.preferredSizeBand))
  if (want < 0) return null
  if (opts.packHoldsTarget && opts.target && packSizeUnknownPerEpisode(r, opts.target)) return [0, 0, 0]
  const i = SIZE_BAND_NAMES.indexOf(/** @type {any} */ (sizeBand(bytesPerEpisode(r), episodeMinutesForSize(opts.target), opts.sizeBandUnits)))
  return sizeOrderPlaceOf(i < 0 ? 1 : i <= want ? 0 : 2, r)
}

/** The earlier of two places in the size order. @param {number[] | null} x @param {number[] | null} y */
export const earlierSizePlace = (x, y) => !x ? y : !y ? x : (compareSizePlaces(x, y) <= 0 ? x : y)

/**
 * 1 for an MP4 release (its title or parsed extension says so), else 0: an unlisted container counts as MKV. MKV carries
 * styled subtitles, fonts and several audio tracks; MP4 carries none of them (B7).
 * @param {any} r
 * @returns {0 | 1}
 */
export function mp4Rank (r) {
  const ext = String(r?.parseObject?.file_extension || r?.parsed?.fileExtension || r?.parsed?.file_extension || '').toLowerCase()
  if (ext === 'mp4') return 1
  return /\.mp4\b|[[(\s_.-]mp4[\])\s_.-]|\bmp4\s*batch\b/i.test(String(r?.title || r?.item?.title || '')) ? 1 : 0
}

export function compareSortPrelude (a, b, opts = {}) {
  const identity = compareIdentityPrelude(a, b, opts)
  if (identity) return identity

  // Standing and size (`standingOrder`, AutoGrab from benchmark profile v34): `compareStandingOrder`. Then MKV over MP4 (B7),
  // still above the score.
  // A replay of a profile before v94 (`legacyStanding`, pick.js): the order it ran, standing then the size order.
  if (opts.standingOrder && opts.legacyStanding) return compareStanding(a, b, opts) || compareSizeOrder(a, b, opts) || (mp4Rank(a) - mp4Rank(b))
  if (opts.standingOrder) return compareStandingOrder(a, b, opts) || (mp4Rank(a) - mp4Rank(b))

  /**
   * Download-size preference — above SeaDex, only when the caller set one.
   *
   * Unattended picks (AutoGrab and context-menu downloads) pass `preferredSizeBand` so a
   * huge remux is not taken just because SeaDex curated it. The search modal leaves this
   * unset: SeaDex stays first there, and the person can see sizes and choose.
   *
   * This is only the ranking half. The picker (`pick.js`) does the tiering: it takes from
   * rows at or under the ceiling first, and only when none survive does it fall back to the
   * oversized rows, passing `oversizeSmallestFirst` so those order by bytes per episode
   * below. Two rules by design: closest-to-ceiling within the band, least-overshoot above.
   *
   * Sits below resolution and last-played group (things the user stated about *this*
   * show/season) and above curation (a stranger's quality pick that ignores download size).
   */
  if (opts.preferredSizeBand) {
    const minutes = episodeMinutesForSize(opts.target)
    // `sizeBandUnits` is set only by historical benchmark replays (decimal bands); every
    // production caller leaves it unset and bands in the default binary units.
    const bandA = sizeBand(bytesPerEpisode(a), minutes, opts.sizeBandUnits)
    const bandB = sizeBand(bytesPerEpisode(b), minutes, opts.sizeBandUnits)
    /**
     * The band is a **ceiling, not an exact match**. "Standard" is a statement about what is
     * too big, and a user who picks it plainly accepts a smaller encode — matching the band
     * exactly meant a pool holding only `mini` and `huge` rows tied on this gate and fell
     * through to raw score, which then chose the biggest release in the pool. Measured on
     * Hellsing Ultimate: a 63 GB remux beat an 8.5 GB encode because neither was `standard`.
     *
     * Rank is per-row (never a pairwise exemption) so the comparator stays transitive —
     * the same failure `markSupersededVersions` was extracted to avoid.
     */
    const rank = (band) => {
      /**
       * Unknown sits behind every measured in-band row and ahead of measured overflow.
       *
       * Ranking unknown with the wanted band (return 0) made a curated SeaDex row with no
       * published size beat a measured standard encode — and on Frieren, AutoGrab took an
       * UNKNOWN curated release while a STANDARD alternative existed. Unmeasured is not
       * "probably fine"; it is information we failed to obtain. Fill sizes for curated
       * rows upstream (`curatedSize.js`); until then, prefer anything actually measured
       * under the ceiling.
       */
      if (band === 'unknown') return SIZE_BAND_NAMES.length
      const i = SIZE_BAND_NAMES.indexOf(band)
      const want = SIZE_BAND_NAMES.indexOf(opts.preferredSizeBand)
      if (i < 0 || want < 0) return SIZE_BAND_NAMES.length
      // At or below the ceiling, closest first: "Standard" means standard, then mini, then
      // tiny — accepting a smaller encode without preferring one. A flat "at or below"
      // tied all three and let raw score hand a 250 MB rip to someone who asked for 1.5 GB.
      if (i <= want) return want - i
      /**
       * Above the ceiling: still ordered, still closest first, and always behind every row
       * that fits — and behind unmeasured rows too, so a known huge remux is never chosen
       * over "we don't know" when the preference is standard.
       *
       * Lumping the whole overflow at one rank made the preference vanish exactly when it
       * mattered. Nothing in a Hellsing Ultimate pool is `tiny`, so every row tied here and
       * the raw score decided — and the score's answer to "I want under 300 MB per episode"
       * was a 14.8 GB AV1 encode, the *largest* thing that survived the other gates.
       */
      return SIZE_BAND_NAMES.length + (i - want)
    }
    const ra = rank(bandA)
    const rb = rank(bandB)
    if (ra !== rb) return ra - rb

    /**
     * AutoGrab's oversized tier only (`oversizeSmallestFirst`): both rows measured above the
     * ceiling because nothing in band survived, and the picker takes the release that
     * overshoots least. Bands are too coarse for that (every such row is `huge`), so order
     * by exact bytes per episode — here, at the size preference's own height, so identity,
     * resolution and the last-played group above still decide first. Placed above them, a
     * slightly smaller release from another group broke the season's run lock.
     *
     * A row its own group has revised goes behind every other row first: a group's `- 04` is
     * the copy its `- 04v2` replaced, and being a few MB smaller is no reason to download
     * it. That reads `revisedAway` (`markOwnRevisions` in the picker: same group, same
     * *stated* episode), not the pool-level `superseded` mark, which keys every row of a
     * group on one episode — so a `v2` of anything marks its OVA bundle or season pack too.
     * As a hard key that reordered unrelated works on retained evidence (a Specials entry
     * went from the group's OVA bundle to a 60 GB TV batch). Both are per-row keys within
     * one rank, so the order stays transitive.
     */
    if (opts.oversizeSmallestFirst && ra > SIZE_BAND_NAMES.length) {
      const sa = a?.revisedAway === true ? 1 : 0
      const sb = b?.revisedAway === true ? 1 : 0
      if (sa !== sb) return sa - sb
      const bytes = bytesPerEpisode(a) - bytesPerEpisode(b)
      if (bytes) return bytes
    }
  }

  // A curated release that can actually be downloaded heads the list.
  //
  // SeaDex is a hand-comparison of every release for a show, which beats anything derivable
  // from a filename — so it outranks the weighted score rather than contributing to it. As
  // a score term (+200) a big enough stack of disc and codec points could outvote it, which
  // is exactly the judgement SeaDex already made, and made better.
  //
  // Gated on alive, because a curated torrent with a dead swarm is a recommendation nobody
  // can act on; those fall back to the ordinary ranking rather than heading a list with
  // something unplayable. Sits below resolution, last-played group, and (when set) the
  // download-size preference — and above the pinned group below, which is a standing wish
  // rather than a decision about this season.
  const aLive = aliveRank(a) > 0
  const bLive = aliveRank(b) > 0
  const seadexDelta = (bLive ? seadexRank(b) : 0) - (aLive ? seadexRank(a) : 0)
  if (seadexDelta) return seadexDelta

  /**
   * The group pinned in settings — below SeaDex.
   *
   * A standing preference, not a decision about this show: the user set it once and may
   * have forgotten. SeaDex has compared every release for *this* title, so where the two
   * disagree the curated pick is the better answer. Where the user has actually taken a
   * release, `lastPlayedGroup` above already settled it long before this point.
   */
  const preferKey = foldGroupFamily(opts.preferredGroup || '')
  if (preferKey) {
    const pa = foldGroupFamily(releaseGroupKey(a)) === preferKey ? 1 : 0
    const pb = foldGroupFamily(releaseGroupKey(b)) === preferKey ? 1 : 0
    if (pa !== pb) return pb - pa
  }

  return 0
}

/**
 * @param {any} a
 * @param {any} b
 * @param {{
 *   trustedFirst?: boolean,
 *   sortEngine?: import('../types.js').SortEngineSettings | null,
 *   settings?: import('../types.js').SeasonalSettings | null,
 *   target?: import('./types.js').GrabTarget | null,
 *   lastPlayedGroup?: string,
 *   preferredGroup?: string,
 *   preferredSizeBand?: string,
 *   sizeBandUnits?: string,
 *   oversizeSmallestFirst?: boolean,
 *   standingOrder?: boolean
 * }} [opts]
 */
export function compareWithSortEngine (a, b, opts = {}) {
  const engine = normalizeSortEngine(opts.sortEngine)
  const scoreOpts = { ...opts, sortEngine: engine }

  const prelude = compareSortPrelude(a, b, opts)
  if (prelude) return prelude

  // Batches rank exactly like singles — a pack is not a worse release, it is a larger
  // container. Only the wanted episode's files are ever selected for download (see
  // `wantedEpisodeFileIndexes`), so picking one costs no extra bytes and the choice
  // stays a pure quality judgement.

  // There used to be a hard "same fansub → higher revision always wins" gate here. It made
  // the comparator non-transitive, which is not a stylistic problem: `Array.sort` with an
  // inconsistent comparator produces implementation-defined output, so the *same* rows in
  // a different array order sorted differently. Measured on Mushoku Tensei, where AutoGrab
  // and the modal picked different MTBB releases from an identical pool purely because
  // AutoGrab filters dead rows out before sorting and the shorter array happened to make
  // different comparisons:
  //
  //   MTBB v2 (3 seeders)  >  MTBB v1 (102 seeders)   [same group, version gate]
  //   MTBB v1 (102)        >  Sokudo AV1 (51)         [score]
  //   MTBB v2 (3)          <  Sokudo AV1 (51)         [score]  ← cycle
  //
  // Same-group revisions are a property of the pool (`supersededPenalty`), not a scored
  // term and not a cross-group tiebreak. A v4 from one group is not a better encode than
  // a v1 from another; it is the fourth time that group published the same episode.

  let sa = computeRankScore(a, scoreOpts)
  let sb = computeRankScore(b, scoreOpts)
  // Usenet has no swarm, so seed health cannot be compared across delivery kinds — the
  // same reason `seedersDelta` refuses to. Netting it out keeps equal-quality rows tied,
  // which is what lets the caller's delivery preference decide instead of a number that
  // only one side of the comparison even has.
  if ((a?.kind === 'nzb') !== (b?.kind === 'nzb')) {
    sa -= seedHealthPoints(a, engine.weights)
    sb -= seedHealthPoints(b, engine.weights)
    // …but the swarm is exactly why you would reach for Usenet, so it decides which way
    // the comparison leans — symmetrically. Against a *weak* swarm the NZB is the better
    // answer and gets the boost; against a healthy one the torrent is, because it needs no
    // provider account and streams while it downloads, so the NZB carries the same figure
    // as a penalty.
    //
    // One-directional it was not the stated rule at all, only a thumb on the scale for
    // Usenet: aniNZB's season packs outscored a 148-seeder torrent on encode tags alone
    // and took the top five rows of Spy x Family.
    //
    // Only on 'auto'. A user who has picked a delivery method has said which they want,
    // and a guess about swarm health does not get to overrule it — the same rule that puts
    // a chosen resolution above SeaDex.
    if ((opts.settings?.usenet?.preferDelivery || 'auto') === 'auto') {
      // A gate, not a weight. As a bounded nudge this lost to any large encode gap — a
      // Blu-ray NZB pack outscored a 148-seeder WEB torrent by 121 points against a 70
      // point thumb, so Usenet still took the top rows on shows with perfectly good
      // swarms. Usenet is the fallback for when torrents will not finish, so a healthy
      // torrent wins outright and the encode gap is argued out among the torrents.
      const aWeak = swarmIsWeak(a)
      const bWeak = swarmIsWeak(b)
      if (a?.kind === 'nzb' && !bWeak) return 1
      if (b?.kind === 'nzb' && !aWeak) return -1
      const nudge = Number(engine.weights.usenetOverWeakSwarm) || DEFAULT_ADVANCED_WEIGHTS.usenetOverWeakSwarm
      if (a?.kind === 'nzb') sa += nudge
      if (b?.kind === 'nzb') sb += nudge
    }
  }
  if (sb !== sa) return sb - sa

  // Standing order with a size preference (`standingOrder`): of two releases equal on everything above, the smaller one
  // first. Only between two measured sizes, so an unmeasured row keeps its place.
  if (opts.standingOrder && opts.preferredSizeBand) {
    const ba = bytesPerEpisode(a)
    const bb = bytesPerEpisode(b)
    if (Number.isFinite(ba) && ba > 0 && Number.isFinite(bb) && bb > 0 && ba !== bb) return ba - bb
  }

  // Same group only. Across groups a revision number is one group's private history and
  // must not decide the order; within a group it is the remaining signal once scores tie,
  // for the case where the pool-level superseded mark did not fire (different episode
  // keys, missing group on one side).
  if (releaseGroupKey(a) && releaseGroupKey(a) === releaseGroupKey(b)) {
    const va = detectReleaseVersion(a.title, a.parseObject)
    const vb = detectReleaseVersion(b.title, b.parseObject)
    if (va !== vb) return vb - va
  }

  const dateDelta = releaseDateMs(b) - releaseDateMs(a)
  if (dateDelta) return dateDelta

  // Equal on everything measurable, but one is Usenet and one is a torrent. Left tied,
  // the order came down to whichever happened to be first in the array — so the same
  // search could offer either, at random. Torrents win by default because they need no
  // provider account and stream while downloading; Usenet wins when the swarm is too thin
  // to rely on, or when the user has said they prefer it.
  const aNzb = a?.kind === 'nzb'
  const bNzb = b?.kind === 'nzb'
  if (aNzb !== bNzb) {
    const prefer = opts.settings?.usenet?.preferDelivery || 'auto'
    if (prefer === 'usenet') return aNzb ? -1 : 1
    if (prefer === 'torrent') return aNzb ? 1 : -1
    if (aNzb && swarmIsWeak(b)) return -1
    if (bNzb && swarmIsWeak(a)) return 1
    return aNzb ? 1 : -1
  }

  return seedersDelta(a, b)
}

/**
 * 0 = one episode, 1 = a pack (explicit range, or no episode number at all — a season
 * rip). Read off the anitomy parse rather than the title text so it agrees with what
 * the resolver used to accept the row in the first place.
 *
 * Not a sort key: batches and singles rank together. This exists so callers can tell
 * the two apart — the download path selects files out of a pack, and the search ladder
 * uses it to decide whether it has the episode itself yet.
 * @param {any} r
 * @returns {number}
 */
export function episodeSpanRank (r) {
  const raw = r?.parseObject?.episode_number ??
    r?.parseObject?.episodeNumber ??
    r?.episodeNumber
  const field = parseEpisodeField(raw)
  if (field.single != null) return 0
  return 1
}

/** @param {any} a @param {any} b */
function seedersDelta (a, b) {
  if (a?.kind === 'nzb' || b?.kind === 'nzb') return 0
  return (Number(b.seeders) || 0) - (Number(a.seeders) || 0)
}

/**
 * @param {any} r
 * @returns {string}
 */
/**
 * The group a row's STANDING is read from: its release group, or none for a row marked `nameWithoutStanding` (pick.js: an untrusted
 * upload under a name whose uploads are normally Nyaa-trusted; security audit 2026-11-11: "nyaa can host false malware releases for a
 * while masquerading as known groups"). Such a row matches neither the group last used for the show nor the group pinned for it; the
 * name still labels it everywhere else (`releaseGroupKey`: revisions, lines, the displayed group).
 * @param {any} r
 */
function standingGroupKey (r) {
  return r?.nameWithoutStanding === true ? '' : releaseGroupKey(r)
}

function releaseGroupKey (r) {
  // A release tag the parser took for the group gives way to the name after it (`statedGroup`; not in a pre-v94 replay).
  const stated = (/** @type {string} */ raw) => r?.legacyStanding === true ? raw : statedGroup(raw, r?.title || r?.item?.title)
  const g = stated(String(
    r?.parseObject?.release_group ||
    r?.parseObject?.releaseGroup ||
    r?.releaseGroup ||
    r?.group ||
    // AutoGrab candidates keep the parse under `parsed`. Without this the group-affinity
    // key and the same-group version gate both read empty for every one of them, so a
    // recorded preference could never match anything.
    r?.parsed?.releaseGroup ||
    r?.parsed?.release_group ||
    ''
  )).trim().toLowerCase()
  if (!g || g === 'no group' || g === 'nogroup') return ''
  return g
}

/**
 * @param {any} r
 * @returns {number}
 */
function releaseDateMs (r) {
  const raw = r?.date ?? r?.pubDate
  if (raw == null || raw === '') return 0
  const t = new Date(raw).getTime()
  return Number.isFinite(t) ? t : 0
}

/**
 * Soft boost for recently uploaded torrents (proxy for newer source).
 * Capped below one `version` step so v2 still beats a brand-new v1.
 * @param {any} date
 * @param {number} [cap]
 * @param {number} [now] epoch milliseconds; strict replay supplies its frozen clock
 * @returns {number}
 */
export function freshnessPoints (date, cap = DEFAULT_ADVANCED_WEIGHTS.freshness, now = Date.now()) {
  const max = Math.max(0, Number(cap) || 0)
  if (!max) return 0
  const t = date != null && date !== '' ? new Date(date).getTime() : NaN
  if (!Number.isFinite(t)) return 0
  const referenceNow = Number.isFinite(Number(now)) ? Number(now) : Date.now()
  const ageDays = (referenceNow - t) / 86_400_000
  if (ageDays < 0) return max
  if (ageDays < 14) return max
  if (ageDays < 45) return Math.round(max * 0.6)
  if (ageDays < 120) return Math.round(max * 0.3)
  if (ageDays < 400) return Math.round(max * 0.1)
  return 0
}

/**
 * Swarm health as rank points.
 *
 * This used to score a flat 0, labelled "(tiebreak)" — and since two different releases
 * essentially never tie on the weighted score, seeders decided nothing at all. The result
 * was a list whose top row was routinely a near-dead exotic encode: sLaX with 1 seeder
 * above MegaMTBB with 98, Valenciano with 2 above Judas with 153. A torrent nobody is
 * seeding is not the best result however good the encode, because it may never finish.
 *
 * Deliberately *not* `scoreSeedHealth` (which stays as the `totalScore` component it
 * always was). That curve steps at 5/9/19 seeders, which would make 5-vs-11 seeders
 * override a real codec difference — a distinction with no practical meaning. This one is
 * flat across every swarm big enough to actually download from, and only punishes the
 * band where completion is genuinely in doubt.
 *
 * Dead torrents score 0 here: `deadPenalty` already covers them, and `aliveRank` has
 * already sorted them last, so a third penalty would only be double-counting.
 *
 * @param {any} result
 * @param {Record<string, number>} [weights]
 * @returns {number}
 */
/**
 * How many episodes a release actually contains.
 *
 * Needed because size only means something per episode: 24 GiB is extravagant for one
 * episode and unremarkable for a 12-episode Blu-ray box. Read off the parsed episode
 * range where there is one, and otherwise assumed to be a season for anything the span
 * rank calls a pack.
 *
 * @param {any} r
 * @param {any} [target]
 * @returns {number}
 */
export function episodesCovered (r, target = null) {
  const film = isFilmTarget(target)
  const films = film ? filmsCoveredFromTitle(r?.title || '') : 1
  // A stated film count beats the episode field, which on a film is a chapter index rather
  // than a span — Anitomy reads `Movies 1 - 8 & Remix` as the single episode 8. Same rule
  // and same reasoning as `episodeSpanForSize`; see the comment there.
  if (film && films > 1) return films
  const raw = r?.parseObject?.episode_number ?? r?.parseObject?.episodeNumber ?? r?.episodeNumber
  const field = parseEpisodeField(raw)
  if (field.lo != null && field.hi != null && field.hi >= field.lo) return field.hi - field.lo + 1
  if (episodeSpanRank(r) === 1) {
    // A film carries no episode number, so it reaches here looking exactly like an
    // untagged pack — and the cour guess below then divided a feature by 12. What it
    // *is* divided by has to be films, and the title is the only place that says how
    // many: `Kara no Kyoukai (All Movies)` is one AniList movie entry and eight films.
    // Same call as `episodeSpanForSize` on the AutoGrab side, because two copies of "how
    // many episodes is this" drifting apart is what made the two paths disagree before.
    if (film) return films
    const aired = Number(target?.latestAired)
    // A season's worth is the right assumption for an untagged pack; 12 is the median
    // cour length and is only used when the target cannot say.
    return Number.isFinite(aired) && aired > 1 ? aired : 12
  }
  return 1
}

const GIB = 1024 ** 3

/**
 * Bytes per episode the size-efficiency term actually scores, so the label cannot state
 * a different figure.
 *
 * Prefers the span the candidate already carries (`toRankCandidate` resolved it from the
 * original parse). Recomputing from `parseObject` is the fallback for a bare `{ title,
 * size }` and for film collections whose count lives only in the title. Torrentio sizes
 * skip the division: they already measure one file.
 *
 * @param {any} result
 * @param {any} [target]
 * @returns {number}
 */
function bytesPerEpisodeForScore (result, target = null) {
  const bytes = Number(result?.size) || 0
  if (bytes <= 0) return 0
  if (sizeMeasuresOneFile(result)) return bytes
  const carried = Number(result?.episodesCovered)
  const span = Number.isFinite(carried) && carried > 0
    ? carried
    : Math.max(1, episodesCovered(result, target))
  return bytes / span
}

/**
 * Reward releases that are small for what they are.
 *
 * Nothing in the score used to look at file size at all, so a 4.2 GiB MTBB encode and an
 * 18.7 GiB izzybell encode of the same film were judged purely on codec and audio tags —
 * and the 18.7 GiB one won. For most people that is the wrong answer: it is four times the
 * download and the difference is invisible without a reference display.
 *
 * Off unless the sort engine gives it weight, which is what separates the two presets:
 * Balanced turns it on, High quality leaves it at zero and keeps the old behaviour.
 *
 * @param {any} result
 * @param {Record<string, number>} [weights]
 * @param {any} [target]
 * @returns {number}
 */
export function sizeEfficiencyPoints (result, weights = DEFAULT_ADVANCED_WEIGHTS, target = null) {
  const weight = Number(weights.sizeEfficiency) || 0
  if (!weight) return 0
  const base = sizeEfficiencyBand(result, target)
  return base == null ? 0 : Math.round(base * weight)
}

/**
 * The size band the efficiency term scores, -4 (remux-sized) .. 3 (an efficient encode), or
 * `null` when the size is unknown or implausibly small.
 * @param {any} result
 * @param {any} [target]
 * @returns {number | null}
 */
function sizeEfficiencyBand (result, target = null) {
  const bytes = Number(result?.size) || 0
  if (bytes <= 0) return null
  const perEpisode = bytesPerEpisodeForScore(result, target)
  // Scale the 24-minute TV ceilings by runtime. A 4 GiB movie encode is efficient, not a remux.
  const scale = sizeBandScale(episodeMinutesForSize(target))
  // Implausibly small means the metadata is wrong, not that the encode is brilliant.
  // Below this floor the release is scored as if size were unknown.
  if (perEpisode < 80 * 1024 * 1024 * scale) return null
  // Bands for a 1080p episode at the media's runtime. An efficient modern encode lands near
  // 0.5 GiB×scale, a WEB rip near 1.4×scale, and anything past 3×scale GiB is a remux.
  if (perEpisode <= 0.5 * GIB * scale) return 3
  if (perEpisode <= 1.0 * GIB * scale) return 2
  if (perEpisode <= 1.8 * GIB * scale) return 1
  if (perEpisode <= 3 * GIB * scale) return 0
  if (perEpisode <= 6 * GIB * scale) return -2
  return -4
}

/**
 * Size points that can never outweigh one step of seed health (owner: "size should not be a
 * refusal", and a healthier copy beats a smaller weaker one). The search modal's score
 * (`settings.healthOverSize`). With the shipped weights the default size term spans 98 points
 * (-56..+42) against health steps of 4 (+0 / +4 / +8), so a 5-seeder 280 MiB row outranked a
 * 150-seeder 1.4 GiB one on size alone. Here the band maps onto 0 .. one health step minus one:
 * size still orders otherwise-equal releases, smaller first, and never crosses a health step.
 * @param {any} result
 * @param {Record<string, number>} weights
 * @param {any} [target]
 */
export function sizePointsBelowHealth (result, weights = DEFAULT_ADVANCED_WEIGHTS, target = null) {
  if (!(Number(weights.sizeEfficiency) || 0)) return 0
  const base = sizeEfficiencyBand(result, target)
  if (base == null) return 0
  const step = Math.round(4 * ((Number(weights.seeders) || DEFAULT_ADVANCED_WEIGHTS.seeders) / DEFAULT_ADVANCED_WEIGHTS.seeders))
  const ceiling = Math.max(0, step - 1)
  return Math.round(((base + 4) / 7) * ceiling)
}

export function seedHealthPoints (result, weights = DEFAULT_ADVANCED_WEIGHTS) {
  if (result?.kind === 'nzb') return 0
  // Unmeasured is not unhealthy — SeaDex ships no seeder count at all.
  if (result?.seeders == null) return 0
  const n = Number(result.seeders) || 0
  const scale = (Number(weights.seeders) || DEFAULT_ADVANCED_WEIGHTS.seeders) / DEFAULT_ADVANCED_WEIGHTS.seeders
  let base
  if (n <= 0) base = 0
  else if (n <= 2) base = -60
  else if (n <= 19) base = 0
  else if (n <= 99) base = 4
  else base = 8
  return Math.round(base * scale)
}

/**
 * Rank points for a result — must match formatScoreBreakdown().total.
 * @param {any} result
 * @param {{ sortEngine?: any, settings?: any, target?: any }} [opts]
 * @returns {number}
 */
export function computeRankScore (result, opts = {}) {
  return formatScoreBreakdown(result, opts).total
}

/**
 * Attach axis scores + breakdown for UI / sorting.
 * @param {any} result
 * @param {{ preferredResolution?: string, preferredCodecs?: string[], seadex?: boolean }} [opts]
 */
export function enrichResultScores (result, opts = {}) {
  const assumeDefaults = !opts.seadex && !result.seadex
  const breakdown = buildQualityBreakdown(result.title, result.parseObject, {
    preferredResolution: opts.preferredResolution,
    preferredCodecs: opts.preferredCodecs,
    assumeDefaults
  })
  result._breakdown = breakdown
  result._axis = breakdown
  result._codec = breakdown.codecId || detectCodec(result.title, result.parseObject)
  result._audio = breakdown.audioId || detectAudio(result.title, result.parseObject)
  result.qualityScore = breakdown.total
  result.totalScore = breakdown.total + scoreSeedHealth(result.seeders)
  return result
}

/** A codec's points (owner R435): AV1 35, HEVC 1, AVC and any other 0. */
export const FORMAT_CODEC_POINTS = Object.freeze({ av1: 35, hevc: 1, avc: 0, mpeg: 0 })

/**
 * How far the viewing rows (Fansub, Surround, Uncensored, Chapters, Hardsub, Dub only) may move a score, either way. Set when a
 * Blu-ray copy scored 100 more than any web one; since R435 the source scores nothing and the cap only bounds the stack.
 */
export const VIEWING_FACTOR_CAP = 49
const VIEWING_LABELS = new Set(['Fansub', 'Surround', 'Uncensored', 'Chapters', 'Hardsub', 'Dub only'])

/**
 * The viewing-factor rows of one release (`viewingFactors.js`); a weight of 0 turns its row off. The subtitle and dub rows read
 * the viewer's languages (`settings.subtitleLanguage`, `settings.audioLanguage`; English subtitles and Japanese audio when the
 * caller passes none).
 * @param {any} result
 * @param {Record<string, number>} w
 * @param {any} [settings]
 * @returns {Array<{ label: string, points: number }>}
 */
function viewingFactorRows (result, w, settings = null) {
  /** @type {Array<{ label: string, points: number }>} */
  const rows = []
  const weight = (key) => Number(w[key] ?? DEFAULT_ADVANCED_WEIGHTS[key]) || 0
  const title = result.title
  const add = (label, key, holds) => { const pts = weight(key); if (pts && holds()) rows.push({ label, points: pts }) }
  add('Uncensored', 'uncensored', () => result.uncensoredSource === true || isUncensoredRelease(title))
  // No subtitle-language row: owner 2026-11-03, "nah dont do that".
  add('Chapters', 'chapters', () => releaseHasChapters(result))
  add('Hardsub', 'hardsub', () => isHardsubRelease(title))
  add('Dub only', 'dubOnly', () => String(settings?.audioLanguage || 'jpn') === 'jpn' && isDubOnlyRelease(title, result.parseObject))
  return rows
}

/**
 * Structured score rows for CTRL+ALT hover (mirrors weighted ranking contributions).
 * @param {any} result
 * @param {{ sortEngine?: any, settings?: any, target?: any }} [opts]
 * @returns {{ rows: Array<{ label: string, points: number }>, total: number }}
 */
export function formatScoreBreakdown (result, opts = {}) {
  const engine = normalizeSortEngine(opts.sortEngine)
  const w = engine.weights || DEFAULT_ADVANCED_WEIGHTS
  const preferredRes = opts.target?.resolution || opts.settings?.resolution
  const b = result._breakdown || buildQualityBreakdown(result.title, result.parseObject, {
    preferredResolution: preferredRes,
    preferredCodecs: engine.preferredCodecs,
    assumeDefaults: !result.seadex
  })

  /** @type {Array<{ label: string, points: number }>} */
  const rows = []

  if (!aliveRank(result) && result.kind !== 'nzb') {
    rows.push({ label: 'No seeders', points: Number(w.deadPenalty) || DEFAULT_ADVANCED_WEIGHTS.deadPenalty })
  }
  if (result.seadexBest) {
    rows.push({ label: 'Curated best', points: Number(w.seadexBest) || DEFAULT_ADVANCED_WEIGHTS.seadexBest })
  } else if (result.seadex) {
    rows.push({ label: 'Curated alt', points: Number(w.seadex) || DEFAULT_ADVANCED_WEIGHTS.seadex })
  }
  // `trustAlike` (pick.js, owner R421): under "Allowed" a trusted upload is weighed as an untrusted one.
  if (result.trusted && opts.trustAlike !== true) {
    rows.push({ label: 'Trusted', points: Number(w.trusted) || DEFAULT_ADVANCED_WEIGHTS.trusted })
  }

  const resLabel = detectResolution(result.title, result.parseObject) || '?'
  if (preferredRes) {
    const match = matchesPreferredResolution(result.title, result.parseObject, preferredRes)
    rows.push({
      label: match ? `Res ${resLabel} ✓` : `Res ${resLabel}`,
      // Non-matching preferred tier scores 0 so list order matches “always prefer my resolution”
      points: match ? (Number(w.resolution) || DEFAULT_ADVANCED_WEIGHTS.resolution) : 0
    })
  } else if (b.resolution) {
    rows.push({ label: `Res ${resLabel}`, points: Math.round((Number(b.resolution) || 0) * ((Number(w.resolution) || DEFAULT_ADVANCED_WEIGHTS.resolution) / 30)) })
  }

  if (result.preferenceRank != null && result.preferenceRank < 40) {
    rows.push({ label: 'Preferred group', points: Number(w.groupHit) || DEFAULT_ADVANCED_WEIGHTS.groupHit })
  }

  // Format points (owner R435, 2026-11-14; data and decision in choice-x6-flag-points): AV1 gets a boost, HEVC and AVC none but
  // HEVC just above AVC; a Blu-ray / Remux, web or fansub copy and a 10-bit or Dual audio tag get no points of their own, since
  // the list has its own places for those kinds (the disc lead places, the sections).
  if (b.codecId) {
    rows.push({
      label: `Codec ${b.codecId.toUpperCase()}${b.codecAssumed ? '*' : ''}`,
      // The owner's figures as they stand, in either mode (the simple order's codec weight is 24); a codec weight set to 0 turns it off.
      points: Number(w.codec) === 0 ? 0 : (FORMAT_CODEC_POINTS[b.codecId] ?? 0)
    })
  }
  if (b.audioId) {
    rows.push({
      label: `Audio ${b.audioId.toUpperCase()}${b.audioAssumed ? '*' : ''}`,
      points: Math.round((Number(b.audio) || 0) * ((Number(w.audio) || 15) / 5))
    })
  }
  // The search modal's rule (owner C8), so only its callers opt in (`settings.dualAudioBonus`):
  // AutoGrab's score, and every recorded profile replayed against it, stay as they were.
  if (opts.settings?.dualAudioBonus === true && isDualAudioRelease(result.title, result.parseObject)) {
    // `??`, not `||`: a weight set to 0 turns the bonus off rather than restoring the default.
    const dual = Number(w.dualAudio ?? DEFAULT_ADVANCED_WEIGHTS.dualAudio) || 0
    if (dual) rows.push({ label: 'Dual audio', points: dual })
  }
  // `??`, not `||`, for both: a weight set to 0 turns the row off. Neither in a replay of a profile before v94 (`legacyStanding`).
  const fansubGroup = result.legacyStanding === true ? '' : result.parseObject?.release_group ?? result.releaseGroup ?? ''
  if (fansubGroup && isFansubGroup(String(fansubGroup))) {
    const pts = Number(w.fansub ?? DEFAULT_ADVANCED_WEIGHTS.fansub) || 0
    if (pts) rows.push({ label: 'Fansub', points: pts })
  }
  if (result.legacyStanding !== true && isSurroundAudioRelease(result.title, result.parseObject)) {
    const pts = Number(w.surround ?? DEFAULT_ADVANCED_WEIGHTS.surround) || 0
    if (pts) rows.push({ label: 'Surround', points: pts })
  }
  // Not in a replay of a profile before the viewing rows (`withoutViewingFactors`, pick.js).
  const viewing = result.withoutViewingFactors === true ? [] : viewingFactorRows(result, w, opts.settings)
  rows.push(...viewing)
  // Fansub, Surround and the viewing rows together stay inside the cap, so no stack of them crosses a source step.
  const viewingSum = rows.filter((r) => VIEWING_LABELS.has(r.label)).reduce((sum, r) => sum + r.points, 0)
  if (Math.abs(viewingSum) > VIEWING_FACTOR_CAP) {
    rows.push({ label: 'Viewing cap', points: Math.sign(viewingSum) * VIEWING_FACTOR_CAP - viewingSum })
  }

  // Its own group has published a higher revision of this exact episode, so this is the
  // copy with the bug in it. Set by `markSupersededVersions` as a property of the pool,
  // which is what lets the preference exist without making the comparator non-transitive.
  if (result.superseded) {
    rows.push({
      label: 'Superseded by newer revision',
      points: Number(w.supersededPenalty) || DEFAULT_ADVANCED_WEIGHTS.supersededPenalty
    })
  }

  const ver = detectReleaseVersion(result.title, result.parseObject)
  if (ver > 1) {
    const step = Number(w.version) || DEFAULT_ADVANCED_WEIGHTS.version
    // Weight is zero on purpose. A 0-point "v4" row on the page would look like the
    // axis still decides something.
    if (step) rows.push({ label: `v${ver}`, points: (ver - 1) * step })
  }

  const freshCap = Number(w.freshness) || DEFAULT_ADVANCED_WEIGHTS.freshness
  // A normal interactive pick observes the current clock.  The benchmark supplies a
  // frozen target clock so a release sitting on a 14/45/120/400-day threshold cannot win
  // during the crawl and lose when its saved pool is independently replayed later.
  const fresh = freshnessPoints(result.date ?? result.pubDate, freshCap, opts.target?.rankingNow)
  if (fresh) {
    rows.push({ label: 'Newer upload', points: fresh })
  }

  // The modal's score keeps size below one health step (`healthOverSize`, A4); AutoGrab's is unchanged.
  const sizePts = opts.settings?.healthOverSize === true
    ? sizePointsBelowHealth(result, w, opts.target)
    : sizeEfficiencyPoints(result, w, opts.target)
  if (sizePts) {
    // Same division the points were computed from, so the label cannot state a figure the
    // score did not use.
    const perEp = bytesPerEpisodeForScore(result, opts.target) / GIB
    rows.push({ label: `Size ${perEp.toFixed(2)}GiB/ep`, points: sizePts })
  }

  const seedPts = seedHealthPoints(result, w)
  if (result.kind !== 'nzb') {
    const seeds = result.seeders == null ? null : (Number(result.seeders) || 0)
    rows.push({ label: seeds == null ? 'Seeders unknown' : `Seeders ${seeds}`, points: seedPts })
  }

  const total = rows.reduce((sum, row) => sum + (Number(row.points) || 0), 0)
  return { rows, total }
}

export { detectReleaseVersion }
