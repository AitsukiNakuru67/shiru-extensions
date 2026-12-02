/**
 * Regression fixtures from production misses (Nyaa empty / wrong pin / SeaDex bleed).
 * Assert systematic behaviours — show names are examples, not special-cased in code.
 */

/** @typedef {import('../titleNormalize.js')} */

/**
 * Meta nickname (remake/reboot) must lose to year / plain scene titles in search stems.
 * @type {Array<{
 *   id: string,
 *   inputTitles: string[],
 *   seasonHint?: number,
 *   mustIncludeStem: RegExp[],
 *   mustNotIncludeStem: RegExp[],
 *   primaryMustInclude?: RegExp[],
 *   episode?: number,
 *   absoluteEpisode?: number,
 *   mustMatchRelease?: string[]
 * }>}
 */
export const META_VS_YEAR_CASES = [
  {
    id: 'urusei-remake-vs-2022',
    inputTitles: [
      'Urusei Yatsura Remake Season 2',
      'Urusei Yatsura (2022) 2nd Season'
    ],
    seasonHint: 2,
    episode: 7,
    absoluteEpisode: 30,
    mustIncludeStem: [/urusei\s+yatsura\s+2022/i],
    mustNotIncludeStem: [/\bremake\b/i],
    primaryMustInclude: [/2022/i],
    mustMatchRelease: [
      '[SubsPlease] Urusei Yatsura (2022) - 30 (1080p) [4E1049B8].mkv',
      '[ASW] Urusei Yatsura (2022) - 30 [1080p HEVC x265 10Bit][AAC]',
      '[Erai-raws] Urusei Yatsura (2022) 2nd Season - 07 [1080p][HEVC]'
    ]
  },
  {
    id: 'generic-reboot-vs-year',
    inputTitles: [
      'Some Classic Reboot Season 2',
      'Some Classic (2019) 2nd Season'
    ],
    seasonHint: 2,
    episode: 3,
    absoluteEpisode: 15,
    mustIncludeStem: [/some\s+classic\s+2019/i],
    mustNotIncludeStem: [/\breboot\b/i],
    primaryMustInclude: [/2019/i],
    mustMatchRelease: [
      '[SubsPlease] Some Classic (2019) - 15 (1080p) [AABBCCDD].mkv'
    ]
  }
]

/**
 * Parsed / scene season tags must match AL "Nth Season" titles (and reject cross-season).
 * @type {Array<{
 *   id: string,
 *   alTitles: string[],
 *   seasonHint: number,
 *   mustMatch: string[],
 *   mustNotMatch: string[]
 * }>}
 */
export const SEASON_SYNONYM_CASES = [
  {
    id: 'ishura-s2-synonyms',
    alTitles: ['Ishura 2nd Season', 'Ishura Season 2'],
    seasonHint: 2,
    mustMatch: [
      'Ishura S2',
      '[EMBER] Ishura S02E01 [1080p] [Dual Audio HEVC WEBRip] (Ishura 2nd Season)',
      '[A-L] Ishura - S02E01 [1080p HEVC x265 10bit][Dual-Audio][Multi-Subs][weekly]',
      '[B0NES] Ishura (2024) - S02E01 (13) [1080p WEBRip AV1 AAC 2.0 Dual-Audio Multi-Subs] (Weekly)',
      '[Erai-raws] Ishura 2nd Season - 01 [1080p DSNP WEB-DL AVC AAC][MultiSub]',
      '[Erai-raws] Ishura 2nd Season - 12 [1080p DSNP WEB-DL AVC AAC][MultiSub]',
      '[ToonsHub] Ishura S02E01 1080p HULU WEB-DL AAC2.0 H.264'
    ],
    mustNotMatch: [
      'Ishura S1',
      '[EMBER] Ishura S01E01 [1080p] (Ishura)'
    ]
  },
  {
    id: 'short-title-s2-synonyms',
    alTitles: ['Frieren 2nd Season', 'Frieren Season 2'],
    seasonHint: 2,
    mustMatch: [
      'Frieren S2',
      '[Group] Frieren S02E03 [1080p] (Frieren 2nd Season)',
      '[Erai-raws] Frieren 2nd Season - 03 [1080p]'
    ],
    mustNotMatch: [
      'Frieren S1',
      '[Group] Frieren S01E03 [1080p]'
    ]
  }
]

/**
 * Ordinal "Nth Season" queries (Erai-raws) must land in the Nyaa budget.
 * @type {Array<{
 *   id: string,
 *   alTitles: string[],
 *   seasonHint: number,
 *   episode: number,
 *   absoluteEpisode?: number,
 *   mustQuery: RegExp[],
 *   maxQueries?: number
 * }>}
 */
export const ORDINAL_SEASON_QUERY_CASES = [
  {
    id: 'ishura-2nd-season-dashed',
    alTitles: ['Ishura 2nd Season'],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 13,
    mustQuery: [/ishura\s+(?:2nd\s+season|S2|Season\s+2|II)/i],
    maxQueries: 4
  },
  {
    id: 'generic-3rd-season-dashed',
    alTitles: ['Horizon Show 3rd Season'],
    seasonHint: 3,
    episode: 5,
    mustQuery: [/horizon\s+show\s+3rd\s+season/i],
    maxQueries: 4
  }
]

/**
 * Absolute (continuous) episode dashed queries must fit Nyaa's 4-query budget.
 * @type {Array<{
 *   id: string,
 *   searchQueries: string[],
 *   seasonHint: number,
 *   episode: number,
 *   absoluteEpisode: number,
 *   maxQueries?: number
 * }>}
 */
export const ABSOLUTE_EP_BUDGET_CASES = [
  {
    id: 'urusei-abs-30-in-budget',
    // Single season form so continuous absolute keeps a Nyaa slot (dual Erai uses 4 alone).
    searchQueries: ['urusei yatsura 2022 S2'],
    seasonHint: 2,
    episode: 7,
    absoluteEpisode: 30,
    maxQueries: 4
  },
  {
    id: 'ishura-abs-13-in-budget',
    searchQueries: ['ishura S2'],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 13,
    maxQueries: 4
  },
  {
    id: 'generic-abs-in-budget',
    searchQueries: ['skeleton knight S2'],
    seasonHint: 2,
    episode: 2,
    absoluteEpisode: 14,
    maxQueries: 4
  }
]

/**
 * SeaDex single-file fallback must not treat other episodes as ep1/movie packs.
 * @type {Array<{ file: string, episode: number, allow: boolean, movie?: boolean }>}
 */
export const SEADEX_SINGLE_FILE_CASES = [
  { file: 'Dead Dead DEMONS DESTRUCTION - S00E01 (WEB) [E0B65685].mkv', episode: 1, allow: true },
  { file: 'Dead Dead DEMONS DESTRUCTION - S01E01 (WEB) [07FE1].mkv', episode: 1, allow: true },
  { file: 'Dead Dead DEMONS DESTRUCTION - S01E02 (WEB) [B38968C7].mkv', episode: 1, allow: false },
  { file: 'Dead Dead DEMONS DESTRUCTION - S01E05 (WEB) [315575FD].mkv', episode: 1, allow: false },
  { file: 'Some Movie Title (WEB).mkv', episode: 1, allow: true },
  { file: 'Some Movie Title (WEB).mkv', episode: 2, allow: false },
  // Fallback is ep1/movie only — numbered other eps must not ride ep1
  { file: 'Show - 03 (WEB).mkv', episode: 1, allow: false },
  { file: 'Show - 03 (WEB).mkv', episode: 3, allow: false }
]

/**
 * Sort-engine pin must follow Sum points (not a seeder hard-gate).
 * Examples shaped like Summer Pockets Erai WEB-DL AVC vs WEBRip HEVC.
 * @type {Array<{
 *   id: string,
 *   a: { title: string, seeders: number },
 *   b: { title: string, seeders: number },
 *   prefer: 'a' | 'b'
 * }>}
 */
export const SORT_SCORE_ORDER_CASES = [
  {
    id: 'hevc-beats-avc-despite-fewer-seeds',
    a: {
      title: '[Erai-raws] Summer Pockets - 04 [1080p][Multiple Subtitle][CR WEB-DL][AVC][AAC].mkv',
      seeders: 11
    },
    b: {
      title: '[Erai-raws] Summer Pockets - 04 [1080p][Multiple Subtitle][CR WEBRip][HEVC][EAC3].mkv',
      seeders: 5
    },
    prefer: 'b'
  },
  {
    id: 'equal-quality-more-seeds-wins',
    a: {
      title: '[SubsPlease] Generic Show - 01 (1080p) [HEVC][AAC].mkv',
      seeders: 3
    },
    b: {
      title: '[SubsPlease] Generic Show - 01 (1080p) [HEVC][AAC].mkv',
      seeders: 40
    },
    prefer: 'b'
  }
]
