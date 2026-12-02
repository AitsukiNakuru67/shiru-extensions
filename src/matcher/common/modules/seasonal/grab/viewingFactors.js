/**
 * Viewing factors: what a release's name (or its file record) says about watching it, beyond resolution, source and codec.
 * Owner 2026-11-02: "really think about what else could be considered a better experience and worthy of promoting".
 *
 * Each detector feeds one score row in `formatScoreBreakdown` (sortEngine.js), editable and off at weight 0:
 * - Uncensored: the name says so, or it is a disc release of a show whose pool shows a censored broadcast;
 * - Hardsub: subtitles burnt into the picture (the name says so, or the source only ships them that way);
 * - Subtitle language: the viewer's subtitle language is among the release's, or it is multi-sub (non-English viewers only;
 *   English is what an English-translated release already carries, so it separates nothing);
 * - Dub only: an English dub with no Japanese track, for a viewer whose audio language is Japanese;
 * - Chapters: the file has chapters, so the opening and ending can be skipped (only where a file record carries MediaInfo).
 * A streaming-source bitrate tier (AMZN/NF/DSNP over CR/B-Global) was measured and dropped: on 54,000 single 1080p WEB episodes
 * of 2021+ in the Anime Tosho archive, CR is the largest per episode (median 1,387 MiB) against NF 888, DSNP 888 and AMZN 834.
 *
 * Imports only `releaseQuality.js`, so this stays loadable in the plain-Node selftest.
 */
import { detectSourceClass, isDualAudioRelease } from './releaseQuality.js'

const UNCENSORED = /(?:^|[^a-z])(?:uncensored|uncen|uncut[\s._-]?uncensored)(?![a-z])|無修正/i
const CENSORED = /(?:^|[^a-z])(?<!un)censored(?![a-z])/i

/** The name states an uncensored release. @param {string} [title] */
export function isUncensoredRelease (title) {
  return UNCENSORED.test(String(title || ''))
}

/**
 * Marks the disc releases of a pool whose rows show the show had a censored broadcast (`uncensoredSource`): some row states
 * "Uncensored" or "Censored". A Blu-ray of such a show is the uncensored master; one that states "Censored" itself is not
 * marked. A property of the pool, like `markSupersededVersions`, so the comparator stays per-row.
 * @param {any[]} rows
 * @returns {any[]} the same array
 */
export function markUncensoredSources (rows) {
  const list = Array.isArray(rows) ? rows : []
  const censoredShow = list.some((r) => isUncensoredRelease(r?.title) || CENSORED.test(String(r?.title || '')))
  for (const r of list) {
    if (!r || typeof r !== 'object') continue
    const title = String(r.title || '')
    const disc = ['bd', 'remux'].includes(detectSourceClass(title, r.parseObject || r.parsed || null))
    r.uncensoredSource = censoredShow && disc && !CENSORED.test(title)
  }
  return list
}

// Subtitles burnt in by the name, or by a source that ships them only that way (Bahamut, mainland Bilibili, YouTube channels
// such as Muse Asia and Ani-One). B-Global, Bilibili's international site, ships soft subtitles.
// `Baha` alone, never `Bahamut` (Shingeki no Bahamut is a title); `Muse Subs` names subtitles muxed from Muse, not its video.
const HARDSUB = /(?:^|[^a-z])(?:hard[\s._-]?sub(?:bed|s)?|hardcoded|burn(?:ed|t)[\s._-]?in)(?![a-z])|內嵌|内嵌|(?:^|[^a-z])(?:baha|bilibili(?![\s._-]*global)|youtube|muse(?:[\s._-]?asia)?(?![\s._-]*subs?\b)|ani-?one(?:[\s._-]?asia)?)(?![a-z])/i
const SOFTSUB = /(?:^|[^a-z])(?:soft[\s._-]?sub(?:bed|s)?|(?:without|no|non)[\s._-]?hard[\s._-]?sub(?:bed|s)?)(?![a-z])/i

/** @param {string} [title] */
export function isHardsubRelease (title) {
  const t = String(title || '')
  return HARDSUB.test(t) && !SOFTSUB.test(t)
}

/**
 * Subtitle language codes (the app's `subtitleLanguage` values) by the words and codes a name lists them with. Two-letter codes
 * count only inside a bracket that lists two or more languages (`[JP, PT-BR, EN]`), never alone.
 */
const LANGUAGE_TOKENS = {
  eng: ['eng', 'english'],
  por: ['por', 'ptbr', 'portuguese', 'português', 'portugues', 'legendado'],
  spa: ['spa', 'esp', 'esla', 'eses', 'spanish', 'español', 'espanol', 'castellano', 'latino'],
  ger: ['ger', 'deu', 'german', 'deutsch'],
  fre: ['fre', 'fra', 'french', 'français', 'francais', 'vostfr'],
  ita: ['ita', 'italian', 'italiano'],
  rus: ['rus', 'russian'],
  ara: ['ara', 'arabic'],
  pol: ['pol', 'polish', 'napisy', 'plsub'],
  chi: ['chi', 'chs', 'cht', 'chinese', 'big5', '简', '繁'],
  kor: ['kor', 'korean'],
  idn: ['ind', 'idn', 'indonesian'],
  dut: ['dut', 'nld', 'dutch'],
  cze: ['cze', 'ces', 'czech'],
  hun: ['hun', 'hungarian', 'felirat'],
  rum: ['rum', 'ron', 'romanian'],
  swe: ['swe', 'swedish'],
  nor: ['nor', 'norwegian'],
  dan: ['dan', 'danish'],
  fin: ['fin', 'finnish'],
  gre: ['gre', 'ell', 'greek'],
  slo: ['slo', 'slk', 'slovak']
}
const TWO_LETTER = { en: 'eng', pt: 'por', es: 'spa', de: 'ger', fr: 'fre', it: 'ita', ru: 'rus', ar: 'ara', pl: 'pol', zh: 'chi', ko: 'kor', id: 'idn', nl: 'dut', cs: 'cze', hu: 'hun', ro: 'rum', sv: 'swe', no: 'nor', da: 'dan', fi: 'fin', el: 'gre', sk: 'slo', jp: 'jpn', ja: 'jpn' }
const TOKEN_LANGUAGE = new Map(Object.entries(LANGUAGE_TOKENS).flatMap(([code, words]) => words.map((w) => [w, code])))
const MULTI_SUB = /(?:^|[^a-z])(?:multi(?:ple)?[\s._-]?sub(?:title)?s?|multisubs?|multi[\s._-]?lang(?:uage)?s?)(?![a-z])/i
// A language word naming an audio track, not subtitles: `English Dub`, `ENG Audio`, `Dual Audio`.
const AUDIO_PHRASE = /(?:^|[^a-z])[a-z]+[\s._-]?(?:dub(?:bed)?|audio)(?![a-z])/gi

/**
 * The subtitle languages a release names, and whether it says multi-sub.
 * @param {string} [title]
 * @returns {{ codes: Set<string>, multi: boolean }}
 */
export function subtitleLanguages (title) {
  const t = String(title || '').replace(AUDIO_PHRASE, ' ')
  const codes = new Set()
  for (const word of t.toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}]+)?/gu) || []) {
    // `PT-BR` and `ES-LA` as written, else the code before a region (`POR-BR`, `SPA-LA`).
    const key = [word.replace(/-/g, ''), word.split('-')[0]].find((k) => k.length >= 3 && TOKEN_LANGUAGE.has(k))
    if (key) codes.add(TOKEN_LANGUAGE.get(key))
  }
  for (const [, inside] of t.matchAll(/[[(]([^\])]{2,120})[\])]/g)) {
    const items = inside.toLowerCase().split(/[\s,+/|&:;]+/).filter(Boolean)
    const named = items.filter((i) => TWO_LETTER[i.replace(/-.*/, '')] || TOKEN_LANGUAGE.has(i.replace(/-/g, '')))
    if (named.length < 2) continue
    for (const i of items) {
      const code = TWO_LETTER[i.replace(/-.*/, '')]
      if (code && code !== 'jpn') codes.add(code)
    }
  }
  return { codes, multi: MULTI_SUB.test(t) }
}

/**
 * Whether a release carries the viewer's subtitle language beyond what an English-translated release carries anyway: it names
 * that language, or says multi-sub without a list that leaves it out. Always false for English viewers.
 * @param {string} [title]
 * @param {string} [language] the app's `subtitleLanguage` (`'eng'`, `'por'`, …)
 */
export function carriesViewerSubtitles (title, language = 'eng') {
  const lang = String(language || 'eng').toLowerCase()
  if (lang === 'eng' || lang === 'jpn' || lang === 'none') return false
  const { codes, multi } = subtitleLanguages(title)
  if (codes.has(lang)) return true
  return multi && [...codes].every((c) => c === 'eng')
}

// An English dub by name, a bare `[Dub]`, or a dub stream (`SimulDub`, `FuniDub`, `CR-Dub`). Never `Chinese Dub`: a donghua's
// Chinese track is its original audio.
const DUB = /(?:^|[^a-z])(?:(?:eng(?:lish)?|us)[\s._-]?dub(?:bed|s)?|simul[\s._-]?dub|funi[\s._-]?dub|cr[\s._-]?dub)(?![a-z])|[[(]\s*(?:eng(?:lish)?[\s._-]?)?dub(?:bed)?\s*[\])]/i
// A bare `ENG` as the audio field between ` - ` and the resolution: NanDesuKa's Funimation and Crunchyroll dubs
// (`Shingeki no Kyojin - S04E24 - ENG 1080p WEB H.264 -NanDesuKa (FUNi)`). Their subbed copies carry no language tag and
// dual releases say ` - DUAL 1080p`. Checked 2026-11-03 against Anime Tosho's MediaInfo: 20 of 20 such releases carry English
// audio only, 20 of 20 untagged ones carry Japanese. The standalone ` - ` keeps a subtitle list (`[ESP-ENG 1080p]`) out.
const BARE_ENG_AUDIO = /\s-\s+ENG(?:\s+UNCUT)?\s+\d{3,4}p\b/
const JAPANESE_AUDIO = /(?:^|[^a-z])(?:jap(?:anese)?|jpn|ja)(?:[\s._-]?(?:audio|dub))?(?![a-z])|(?:^|[^a-z])(?:multi|triple)[\s._-]?audio(?![a-z])/i

/**
 * An English dub with no Japanese track: the name states a dub and neither a second audio track nor Japanese audio.
 * @param {string} [title]
 * @param {any} [parsed]
 */
export function isDubOnlyRelease (title, parsed = null) {
  const t = String(title || '')
  if (!DUB.test(t) && !BARE_ENG_AUDIO.test(t)) return false
  if (isDualAudioRelease(t, parsed) || /dual[\s._-]?audio/i.test(t)) return false
  return !JAPANESE_AUDIO.test(t)
}

/**
 * A MediaInfo report (`files[].info.mediainfo` on an Anime Tosho record) with a chapter menu: a `Menu` section holding two or
 * more timestamp lines (`00:01:30.000 : en:Opening`).
 * @param {string} [mediainfo]
 */
export function mediainfoHasChapters (mediainfo) {
  const sections = String(mediainfo || '').replace(/\r/g, '').split(/\n\s*\n/)
  return sections.some((s) => /^Menu\b/m.test(s) && (s.match(/^\s*\d{1,2}:\d{2}:\d{2}[.,]\d{3}\s*:/gm) || []).length >= 2)
}

/**
 * The release has chapters: stated on the row (`chapters: true`, as a release index could precompute it), or in the MediaInfo
 * of a file record the row carries. Unknown reads as no.
 * @param {any} row
 */
export function releaseHasChapters (row) {
  if (row?.chapters === true || row?.item?.chapters === true) return true
  const files = row?.files || row?.item?.files || row?.sourceFiles || []
  return Array.isArray(files) && files.some((f) => mediainfoHasChapters(f?.info?.mediainfo || f?.mediainfo))
}

const SERVICES = [
  ['AMZN', /(?:^|[^a-z0-9])(?:amzn|amazon)(?![a-z0-9])/i],
  ['NF', /(?:^|[^a-z0-9])(?:nf|netflix)(?![a-z0-9])/i],
  ['DSNP', /(?:^|[^a-z0-9])(?:dsnp|disney\+?)(?![a-z0-9])/i],
  ['CR', /(?:^|[^a-z0-9])(?:cr|crunchyroll)(?![a-z0-9])/i],
  ['HIDIVE', /(?:^|[^a-z0-9])(?:hidi(?:ve)?)(?![a-z0-9])/i],
  ['B-Global', /(?:^|[^a-z0-9])(?:b-?global|bili(?:bili)?)(?![a-z0-9])/i],
  ['ADN', /(?:^|[^a-z0-9])adn(?![a-z0-9])/i],
  ['ABEMA', /(?:^|[^a-z0-9])abema(?![a-z0-9])/i],
  ['iQIYI', /(?:^|[^a-z0-9])iqiyi(?![a-z0-9])/i],
  ['Baha', /(?:^|[^a-z0-9])baha(?![a-z0-9])/i],
  ['YouTube', /(?:^|[^a-z0-9])(?:youtube|yt)(?![a-z0-9])/i]
]

/**
 * The streaming service a WEB release names as its source (`AMZN`, `CR`, …), or `''`. The first named wins.
 * @param {string} [title]
 */
export function streamingService (title) {
  const t = String(title || '')
  return SERVICES.find(([, re]) => re.test(t))?.[0] || ''
}
