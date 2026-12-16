/**
 * Title variant expansion + folded compare for AL ↔ Nyaa naming drift.
 * Search queries: romaji → english → latin synonyms/overrides. Never CJK/native.
 * @see docs/autograb-design-sheet.md §5.1
 */
import { explicitEpisodeFromTitle } from '../../anime/episodeFromName.js'

const SEASON_RE = /\b(?:(\d+)(?:st|nd|rd|th)\s*season|season\s*s?\s*(\d+)|s\s*(\d{1,2}))\b/gi
/**
 * "Season" in the languages regional scene groups actually label with. Recognition only —
 * these are **never** used to build a search query. Extra spellings cost rows against
 * Nyaa's 75-row cap for no gain, but a release we already hold (Torrentio answers by
 * Kitsu id, so its rows arrive whatever language they are in) has to be matchable or it
 * reads as a total miss. "Siamo Fatti Così … Stagione 01" was rejected purely because
 * `Stagione` stayed glued to the title.
 */
const FOREIGN_SEASON_RE = /\b(?:stagione|saison|temporada|staffel|sezon(?:as|u|ie)?|sezona|sezone|сезон|시즌|季)\s*(\d{1,2})?\b/gi
/**
 * Roman season markers: trailing, or before dashed episode / brackets (Overlord II - 01). Not one a hyphen joins to the word
 * after it (`Lord El-Melloi II-sei`, the second): a name. Not a lone `X` (round 26, coordinator #410): every catalog title closing in one
 * names its work by the letter (`Sonic X`, `Gundam X`, `Samurai X`, `BEYBLADE X`, `To Be Hero X`: 55 titles, none a tenth season), and so do
 * the release names (71 names before a lone X in data/releases.jsonl, all titles). After an extras word the X still counts (`Hellsing
 * Ultimate OVA X`, `Volume X`: the tenth installment; the adjudicated season corpus rows 777-108 and 11077-371).
 */
const ROMAN_SEASON_RE = /\s+\b(II|III|IV|V|VI|VII|VIII|IX|(?<=\b(?:OVA|OAD|OAV|Vol\.?|Volume|Specials?|SP)\s+)X)\b(?=\s*$|\s*[-–~[(])(?![-–]\p{L})/iu
/**
 * The reading the search texts keep (the numeral list through round 25, a closing `X` included): a search only gathers candidates, and the
 * texts it asks with are recorded with their answers (the parity pack's store). Round 26's reading above changed them for 67 of 5,451
 * probed targets (`"triage X 2015"|...` became `"Triage X - Recollection XOXO"...`, `lesson double X` became `lesson double x`), and
 * the parity run lost Triage X OVA, Galaxy Angel X and Lesson XX to store misses. Identity reads the name as above; the query builders
 * (searchQueries.js `buildSearchQueries`, baselineOrSearch.js `buildLanguageFallbackQueries`) run inside `withSearchReading`.
 */
const ROMAN_SEASON_SEARCH_RE = /\s+\b(II|III|IV|V|VI|VII|VIII|IX|X)\b(?=\s*$|\s*[-–~[(])(?![-–]\p{L})/iu
let searchReading = 0
/** Runs a synchronous query builder with the search reading of a closing roman numeral. @template T @param {() => T} build @returns {T} */
export function withSearchReading (build) {
  searchReading++
  try { return build() } finally { searchReading-- }
}
/** Whether a query builder is running (`withSearchReading`): aliasOwnership.js `canonicalTitle` reads a closing `x` as before then. */
export const searchReadingOn = () => searchReading > 0
const LONE_X_RE = /(?:^|[^\p{L}\p{N}])X(?![\p{L}\p{N}])/iu
/**
 * Whether the two readings can differ for these titles: one carries a lone `X` word. Anywhere in the title, not only at its end: the
 * title expansion cuts stems (`Samurai X: Review Special` gives `samurai X`), and a stem closing in the `X` is read both ways.
 * @param {any[]} titles
 */
export const closingXReadsDiffer = (titles) => (titles || []).some((title) => LONE_X_RE.test(String(title || '')))
/**
 * The installment index a release states for an *extra* — `Hellsing Ultimate OVA III`,
 * `Shingeki no Kyojin OAD - 07`, `… OVA 2`.
 *
 * Extras entries are numbered by AniList one per installment, and the extras-pack shortcut in
 * `resolve.js` accepts on kind alone — so `HELLSING OVA` (wanting the first) took OVA II, III
 * and X, and `Shingeki no Kyojin Gaiden: Kuinaki` took OAD 06 and 07. Anitomy reads the dashed
 * Arabic form as an episode but leaves the Roman one empty, which is why this reads both.
 *
 * Only a number *attached to the extras marker* counts. A bare trailing digit elsewhere is the
 * franchise's own numbering and is somebody else's question.
 *
 * @param {string} title
 * @returns {number | null}
 */
export function extraInstallmentNumber (title) {
  const t = normalizeSeasonScript(String(title || ''))
  const m = t.match(/\b(?:OVA|OAV|OAD|Special|SP)s?\s*[-–—:]?\s*(\d{1,2}|[IVXivx]{1,5})\b/i)
  if (!m) return null
  const raw = m[1]
  if (/^\d+$/.test(raw)) {
    const n = Number(raw)
    return n > 0 && n < 100 ? n : null
  }
  const n = ROMAN_TO_INT[raw.toLowerCase()]
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * `Show OVA 4 - 01`, `Show_OVA_3_Ep03`, `Show OAD 2 Episode 1`: a count of 2-9 on the extras marker
 * with an episode marker after it is the extras series (its installment), the marker its episode.
 *
 * @param {string} title
 * @returns {{ installment: number, episode: number } | null}
 */
export function extraSeriesEpisode (title) {
  const m = /\b(?:OVA|OAV|OAD|ONA|Specials?)s?[\s.]*([2-9])(?![0-9])(?:\s+[-–—~]\s*|[\s.]*(?:Ep(?:isode)?|E)\.?\s*)0*(\d{1,3})(?![0-9])/i.exec(String(title || '').replace(/_/g, ' '))
  return m ? { installment: Number(m[1]), episode: Number(m[2]) } : null
}

/**
 * The installments a work's own names state: `Show OVA 2`, `Dai 4-ki`, `Season 3`, `3rd Season`,
 * `Show Vol. 2`, a closing `Show 4` or `Show IV`. `extrasOnly`: only an extras series' own count
 * (`OVA 2`, `Dai 4-ki`), not the franchise season a name closes on (`Show II` with an OVA 2 of its own).
 *
 * @param {string[]} titles
 * @param {boolean} [extrasOnly]
 * @returns {Set<number>}
 */
export function namedInstallments (titles, extrasOnly = false) {
  const out = new Set()
  for (const title of titles || []) {
    const t = String(title || '')
    for (const m of t.matchAll(extrasOnly ? /\b(?:ova|oad|oav|ona|specials?|dai)\s*0*([1-9])(?![0-9])/gi
      : /\b(?:ova|oad|oav|ona|specials?|season|dai|vol(?:ume)?\.?|part)\s*0*([1-9])(?![0-9])|\b([1-9])(?:st|nd|rd|th)\s+season\b|\s([1-9])\s*$/gi)) out.add(Number(m[1] || m[2] || m[3]))
    const roman = !extrasOnly && /\s(II|III|IV|V|VI|VII|VIII|IX)\s*$/.exec(t)
    if (roman) out.add(ROMAN_TO_INT[roman[1].toLowerCase()])
  }
  return out
}

const ROMAN_TO_INT = {
  ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10
}
/** Inverse of ROMAN_TO_INT for season-tagged Nyaa stems (Erai uses II, SubsPlease uses S2). */
export const INT_TO_ROMAN = {
  2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X'
}

/**
 * Unicode Roman numerals (U+2160-217F) — single codepoints, not the ASCII letters every
 * season regex here matches on. Donghua groups use them as a matter of course: GM-Team
 * ships `Rakshasa Street Ⅱ` and `The Rule of Burning Sun Ⅱ`, which parsed as *no season
 * at all* while the ASCII `II` spelling parsed as 2. Both forms have to read the same or
 * the season check rejects the only release that exists.
 */
const UNICODE_ROMAN = {
  'Ⅰ': 'I', 'Ⅱ': 'II', 'Ⅲ': 'III', 'Ⅳ': 'IV', 'Ⅴ': 'V', 'Ⅵ': 'VI',
  'Ⅶ': 'VII', 'Ⅷ': 'VIII', 'Ⅸ': 'IX', 'Ⅹ': 'X', 'Ⅺ': 'XI', 'Ⅻ': 'XII',
  'ⅰ': 'I', 'ⅱ': 'II', 'ⅲ': 'III', 'ⅳ': 'IV', 'ⅴ': 'V', 'ⅵ': 'VI',
  'ⅶ': 'VII', 'ⅷ': 'VIII', 'ⅸ': 'IX', 'ⅹ': 'X', 'ⅺ': 'XI', 'ⅻ': 'XII'
}
const UNICODE_ROMAN_RE = /[Ⅰ-Ⅻⅰ-ⅻ]/g
/** CJK numerals, enough for a season count. */
const CJK_DIGITS = { 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
/**
 * `第N季` / `第N部` / `第N期` — the Chinese and Japanese way of writing "season N", with the
 * number *before* the marker. `FOREIGN_SEASON_RE` looks for a digit *after* `季`, so the
 * whole form read as seasonless and `第` and the digit stayed glued to the body.
 */
const CJK_SEASON_RE = /第\s*([0-9]{1,2}|[十零一二三四五六七八九]{1,3})\s*[季部期]/g
/** Half-season labels (`第2.5季`) — ceil to the next whole season fansubs use as S03. */
const CJK_HALF_SEASON_RE = /第\s*(\d{1,2})\s*\.\s*5\s*[季部期]/g

/** @param {string} raw */
function cjkNumber (raw) {
  const s = String(raw || '').trim()
  if (/^[0-9]+$/.test(s)) return Number(s)
  // 十 = 10, 十N = 1N, N十 = N0, N十M = NM. Nothing here needs to count past 99.
  const ten = s.indexOf('十')
  if (ten === -1) {
    let n = 0
    for (const ch of s) {
      if (!(ch in CJK_DIGITS)) return NaN
      n = n * 10 + CJK_DIGITS[ch]
    }
    return s ? n : NaN
  }
  const head = s.slice(0, ten)
  const tail = s.slice(ten + 1)
  const tens = head === '' ? 1 : CJK_DIGITS[head]
  const ones = tail === '' ? 0 : CJK_DIGITS[tail]
  if (!Number.isFinite(tens) || !Number.isFinite(ones)) return NaN
  return tens * 10 + ones
}

/**
 * Rewrite the season markers that are spelled in another script into the ASCII forms the
 * rest of this module already understands. Recognition only — nothing here is ever used
 * to *build* a query, so it costs no rows against Nyaa's 75-row cap.
 * @param {string} title
 * @returns {string}
 */
const PINYIN_DIGITS = ['yi', 'er', 'san', 'si', 'wu', 'liu', 'qi', 'ba', 'jiu', 'shi']
const JP_ORDINAL_KI = {
  ichi: 1, ni: 2, san: 3, yon: 4, shi: 4, go: 5, roku: 6, nana: 7, shichi: 7, hachi: 8, kyuu: 9, kyu: 9, ku: 9, juu: 10, ju: 10
}
export function normalizeSeasonScript (title) {
  const text = String(title || '')
  return memoTitle(seasonScriptCache, text, () => text
    .replace(UNICODE_ROMAN_RE, (ch) => ` ${UNICODE_ROMAN[ch]} `)
    // Half seasons before the integer form so `第2.5季` / `Season 2.5` are not eaten
    // as season 2. Fansubs number those cours as S03.
    .replace(CJK_HALF_SEASON_RE, (m, n) => {
      const v = Number(n) + 1
      return Number.isFinite(v) && v > 1 ? ` Season ${v} ` : m
    })
    .replace(/\bseasons?\s*(\d{1,2})\s*\.\s*5\b/gi, (m, n) => {
      const v = Number(n) + 1
      return Number.isFinite(v) && v > 1 ? ` Season ${v} ` : m
    })
    .replace(/\b(\d{1,2})\s*\.\s*5(?:st|nd|rd|th)?\s*season\b/gi, (m, n) => {
      const v = Number(n) + 1
      return Number.isFinite(v) && v > 1 ? ` Season ${v} ` : m
    })
    .replace(CJK_SEASON_RE, (m, n) => {
      const v = cjkNumber(n)
      return Number.isFinite(v) && v > 0 ? ` Season ${v} ` : m
    })
    // Bare CJK sequel season marker (`こぎみゅん2期`, `進撃の巨人2期`, `3季`) without `第` (digits 2-9 only, not ranges or 学期).
    .replace(/(?<![0-9０-９\-–~～第学])([2-9])[期季](?![0-9０-９\-–~～])/gu, ' Season $1 ')
    // The same in pinyin (`Gintama Di Si Ji`, 第四季) and Japanese romaji (`Dai Yon-ki`, 第4期).
    .replace(/\bdi\s+(yi|er|san|si|wu|liu|qi|ba|jiu|shi)\s+ji\b/gi, (m, n) => ` Season ${PINYIN_DIGITS.indexOf(n.toLowerCase()) + 1} `)
    .replace(/\bdai[\s-]+(ichi|ni|san|yon|shi|go|roku|nana|shichi|hachi|kyuu|kyu|ku|juu|ju)[\s-]*ki\b/gi, (m, n) => ` Dai ${JP_ORDINAL_KI[n.toLowerCase()]}-ki `)
    .replace(/\s{2,}/g, ' ')
    .trim())
}

/**
 * English ordinal for "2nd Season" / "3rd Season" fansub titles (Erai-raws style).
 * @param {number} n
 * @returns {string}
 */
export function seasonOrdinalLabel (n) {
  const x = Number(n)
  if (!Number.isFinite(x) || x < 1 || x > 30) return ''
  const mod100 = x % 100
  const mod10 = x % 10
  const suf = (mod100 >= 11 && mod100 <= 13)
    ? 'th'
    : mod10 === 1 ? 'st' : mod10 === 2 ? 'nd' : mod10 === 3 ? 'rd' : 'th'
  return `${x}${suf}`
}

/**
 * Prefer SubsPlease "S2", then ordinal "2nd Season", then Roman "II" for stem ranking.
 * @param {string} q
 * @returns {number}
 */
function seasonSearchFormRank (q) {
  if (/\bS\d{1,2}\b/i.test(q)) return 0
  if (/\b\d+(?:st|nd|rd|th)\s+season\b/i.test(q)) return 1
  if (/\bseason\s+\d+\b/i.test(q)) return 2
  if (/\b(?:II|III|IV|V|VI|VII|VIII|IX|X)\b/i.test(q)) return 3
  return 4
}
const PARTICLE_WO = /\bwo\b/gi
/** Hiragana, katakana, CJK ideographs, Hangul — never useful for Nyaa search. */
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/
const TV_MARKER_RE = /(?:\s*[\(\[]\s*tv\s*[\)\]]|\s+\btv\b)\s*$/i
/** Split subtitle only when both sides look like real title chunks (keep "Re:Zero"). */
const SUBTITLE_SPLIT_RE = /\s*[:：]\s+|\s*,\s+|\s+[—–]\s+|\s+-\s+/

/**
 * Short trailing arc labels from dash/colon sequels ("… - SOTSU", "…: … Sotsu").
 * Used so season>1 keeps bare Erai bodies instead of forced S{n}.
 * @param {string} title
 * @returns {string[]} folded alnum tails
 */
function namedArcTailsFromTitle (title) {
  const s = String(title || '').trim()
  if (!s) return []
  /** @type {string[]} */
  const out = []
  const push = (tok) => {
    const t = String(tok || '').trim()
    if (!t || /^(?:no|wa|wo|ga|ni|to|the|of|and|a|an|for|with|from|into|you|your)$/i.test(t)) {
      return
    }
    if (/\d/.test(t) || /^(?:II|III|IV|V|VI|VII|VIII|IX|X)$/i.test(t)) return
    const k = foldAlnum(t)
    if (k.length < 3 || k.length > 12) return
    if (!out.includes(k)) out.push(k)
  }
  const dash = s.match(/\s[-–—]\s*([A-Za-z][A-Za-z0-9']{2,15})[!?.…]*\s*$/)
  if (dash?.[1]) push(dash[1])
  const colon = s.match(/^[^:：]+[:：]\s*(.+)$/)
  if (colon?.[1]) {
    const subToks = colon[1]
      .split(/\s+|[-–—]/)
      .map((w) => w.trim())
      .filter(Boolean)
    if (subToks.length >= 2) push(subToks[subToks.length - 1])
  }
  // Two-token "Franchise ArcName" (Noragami Aragoto) — arc name isolates S2 on Nyaa.
  const two = s.match(/^([A-Za-z][\w']{3,24})\s+([A-Za-z][\w']{4,12})[!?.…]*$/)
  if (two?.[2] && !/^(?:Season|Part|Cour|Movie|Special|World|Return|Life|Girl|Boys|Days)$/i.test(two[2])) {
    push(two[2])
  }
  // ALLCAPS arc tokens (Noragami ARAGOTO)
  for (const tok of s.split(/\s+/).filter(Boolean)) {
    const letters = tok.replace(/[^A-Za-z]/g, '')
    if (/^[A-Z]{4,12}$/.test(letters) && !/^(?:SEASON|PART|COUR|MOVIE)$/i.test(letters)) {
      push(letters)
    }
  }
  return out
}

/**
 * Collect named arc tails across a title pool (English dash/colon → romaji bare).
 * @param {string[]} titles
 * @returns {Set<string>}
 */
function collectNamedArcTails (titles) {
  /** @type {Set<string>} */
  const tails = new Set()
  for (const t of titles || []) {
    for (const k of namedArcTailsFromTitle(t)) tails.add(k)
  }
  return tails
}

/**
 * ani.zip / AL trailing meta qualifiers ("Urusei Yatsura Remake") that almost
 * never appear on Nyaa — prefer year titles / plain names when both exist.
 * Official titles that *contain* these words ("Bokutachi no Remake", "Remake Our Life")
 * are not meta nicknames.
 */
const META_TITLE_TOKEN_RE = /\b(?:remake|reboot|recap|digest|revival)\b/i

/**
 * True when a search stem is a trailing meta nickname (burns Nyaa query slots).
 * @param {string} q
 */
export function isMetaSearchStem (q) {
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim()
  if (!META_TITLE_TOKEN_RE.test(body)) return false
  const toks = body.split(/\s+/).filter(Boolean)
  if (!toks.length) return false
  // Bare "Remake" / "Reboot"
  if (toks.length === 1) return true
  // Trailing English qualifier only ("Show Remake", "Urusei Yatsura Remake Season 2"
  // after season strip → "… Remake"). Mid/leading uses are official titles.
  const last = toks[toks.length - 1]
  if (!/^(?:remake|reboot|recap|digest|revival)$/i.test(last)) return false
  const head = toks.slice(0, -1)
  if (!head.length) return true
  // JP particle + Remake is the official romaji ("Bokutachi no Remake"), not a tag.
  if (/^(?:no|wa|wo|ga|ni|to|de|mo)$/i.test(head[head.length - 1])) return false
  return foldAlnum(head.join('')).length >= 4
}

/** English movie/special subtitle junk that extends an otherwise good scene stem. */
const SUBTITLE_JUNK_RE =
  /\b(?:first\s+encounter|the\s+movie|movie|picture\s+drama|recap|digest|compilation|animated\s+tv\s+series|forbidden\s+secrets|you\s+can(?:[''`´]|\s*)?t\s+escape|ospite\s+indesiderato|la\s+maxime|mother\s+and\s+children)\b/i

/**
 * True when a stem looks like a movie/special English subtitle extension.
 * @param {string} q
 */
export function isSubtitleJunkStem (q) {
  return SUBTITLE_JUNK_RE.test(stripSeasonWords(String(q || '')).body || q)
}

/** Romance/locale AL synonyms that almost never appear on Nyaa. */
const ROMANCE_LOCALE_STEM_RE =
  /\b(?:ospite|indesiderato|pasozyt|maxime|spirala|uma\s+vida|o\s+lobo|imortal|ganhei|outro\s+mundo|imbativel|apelao|as\s+ben[cç]a\w*|ben[cç][aã]os?|un\s+mundo\s+maravill\w*|sois\s+beni|b[eé]ni\s+monde|neste\s+mundo\s+maravilh\w*|minha\s+hist[oó]ria|hist[oó]ria\s+de\s+amor|mon\s+histoire|histoire\s+d|amour\s+avec|chant\s+des\s+r[eê]ves|le\s+chant\s+des|honjaman|kosmiczni|natreci|all\s+stars\s+season)\b/i

/**
 * @param {string} q
 */
export function isRomanceLocaleStem (q) {
  return ROMANCE_LOCALE_STEM_RE.test(stripSeasonWords(String(q || '')).body || q)
}

/**
 * Localized gloss extensions of a short bare title ("uzumaki spirala",
 * "beastars o lobo bom") — prefer the bare franchise token for Nyaa.
 * Not ordinary English scene titles ("mekakucity actors").
 * @param {string} q
 * @param {string[]} [pool]
 */
export function isTranslationExtensionStem (q, pool = []) {
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  if (toks.length < 2) return false
  const head = foldAlnum(toks[0])
  // "K eine weitere Geschichte" loses to "K Project" when bare "K" is a real title.
  // Keep official English expansions ("C³ - CubexCursedxCurious") — not locale glosses.
  if (head.length <= 2 && toks.length >= 3) {
    const restToks = toks.slice(1).filter((t) => t !== '-' && t !== '–')
    // Glued scene brands (CubexCursedxCurious), not long locale words (Geschichte).
    const hasGluedScene = restToks.some(
      (t) => foldAlnum(t).length >= 8 && /[a-z][A-Z]/.test(t)
    )
    const looksLocale =
      /[àâäéèêëïîôùûüçñœ]/i.test(restToks.join(' ')) ||
      restToks.some((t) =>
        /^(?:eine|weitere|geschichte|der|die|das|von|und|the|a|an|de|la|le|el|los|las)$/i.test(t)
      )
    const bareInPool = pool.some((other) => isUltraShortBrand(other) && foldAlnum(other) === head)
    if (bareInPool && looksLocale && !hasGluedScene) {
      const qFold = foldAlnum(body)
      const hasCompactAlt = pool.some((other) => {
        if (other === q) return false
        const ob = String(stripSeasonWords(other).body || other).trim()
        const ot = ob.split(/\s+/).filter(Boolean)
        const ok = foldAlnum(ob)
        const otherHead = foldAlnum(String(ot[0] || '').split(/[-_/]/)[0] || '')
        if (otherHead !== head) return false
        if (!isLatinSearchable(ob) || isSubtitleJunkStem(ob)) return false
        // Compact franchise form (K Project / K-Project), not another long gloss.
        return ot.length <= 3 && ok.length <= head.length + 12 && qFold.length > ok.length + 6
      })
      if (hasCompactAlt) return true
    }
  }
  // "Elfen Song" / "Elfic Song" glosses of glued "elfenlied" (head may be < 6)
  // Keep official spaced forms that fold to the same compound ("Elfen Lied" ≡ elfenlied).
  if (toks.length === 2 && /^(?:song|lied)$/i.test(toks[1]) && head.length >= 4) {
    const gluedSelf = foldAlnum(`${toks[0]}${toks[1]}`)
    if (
      pool.some((other) => {
        if (other === q) return false
        return foldAlnum(stripSeasonWords(other).body || other) === gluedSelf
      })
    ) {
      return false
    }
    if (
      pool.some((other) => {
        if (other === q) return false
        const ok = foldAlnum(stripSeasonWords(other).body || other)
        if (ok.length < 8 || ok === foldAlnum(body)) return false
        if (ok.startsWith(head)) return true
        // Near-spelling heads (elfic ≈ elfen) vs glued compound prefix
        if (ok.length < head.length) return false
        const pref = ok.slice(0, head.length)
        let diff = 0
        for (let i = 0; i < head.length; i++) if (pref[i] !== head[i]) diff++
        return diff <= 2
      })
    ) {
      return true
    }
  }
  // Short franchise tokens only (Uzumaki, Beastars) — not "spy classroom" heads
  if (head.length < 6 || head.length >= 12) return false
  // Two-token: localized gloss tails are short (Spirala); long romaji (okarishimasu) is not
  if (toks.length === 2) {
    if (String(toks[1]).length > 10) return false
    // English scene nouns are the real title, not a locale gloss
    if (
      /^(?:actors?|days?|project|chronicles?|adventures?|records?|diary|files?|wars?|tales?|legends?|story|stories|girls?|boys?|city|island|academy|high|school|season|fortress|labyrinth|magic)$/i.test(
        toks[1]
      )
    ) {
      return false
    }
    // Brand + spin-off tag ("konosuba bakuen") when the tag appears in a JP-particle
    // romaji dump — not a locale gloss of the bare franchise nick.
    const tail = foldAlnum(toks[1])
    if (
      tail.length >= 4 &&
      pool.some((other) => {
        if (other === q) return false
        const ob = String(stripSeasonWords(other).body || other).trim()
        if (!/\b(?:no|wa|wo|ga|ni|o)\b/i.test(ob)) return false
        const ok = foldAlnum(ob)
        return ok.includes(head) && ok.includes(tail) && ok.length > head.length + tail.length + 4
      })
    ) {
      return false
    }
    // Longer Hepburn tails ("yamemasu") are franchise compounds of a comma-split head
    // crumb ("Yuusha" from "Yuusha, Yamemasu") — not locale glosses (spirala ≤7 / romance).
    if (tail.length >= 8 && !isRomanceLocaleStem(q)) {
      return false
    }
  }
  if (toks.length >= 3) {
    const rest = toks.slice(1)
    // Full romaji dumps after a glued nick ("eiyuuou bu wo kiwameru") — not glosses.
    // Include "de" (Itsuka Ano Umi de) — also a Romance preposition, but JP romaji
    // arcs must not be demoted as "KanColle" translation extensions.
    if (rest.some((t) => /^(?:no|wa|wo|ga|ni|to|mo|ya|kara|made|de)$/i.test(t))) return false
    // Require a Romance/Germanic article — NOT English "the" (Parasyte the Maxim).
    const hasEuroArticle = rest.some((t) =>
      /^(?:o|a|os|as|do|da|dos|das|el|la|los|las|le|les|un|une|der|die|das|dem|den|ein|eine)$/i.test(t)
    )
    if (!hasEuroArticle) return false
  }
  return pool.some((other) => {
    if (other === q) return false
    const ot = String(stripSeasonWords(other).body || other)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    // Bare single-token only — not matching the head of a longer title
    return ot.length === 1 && foldAlnum(ot[0]) === head
  })
}

/**
 * Short single-token stems that are proper suffixes of a longer compound in the pool
 * ("monogatari" ⊂ "bakemonogatari") — pollute Nyaa with franchise-wide false hits.
 * @param {string} q
 * @param {string[]} [pool]
 */
export function isCompoundSuffixStem (q, pool = []) {
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  if (toks.length !== 1) return false
  const key = foldAlnum(body)
  // Borderline scene lengths only — longer singles are usually the real title
  if (key.length < 8 || key.length > 14) return false
  // `Franchise: Entry` — what follows the separator is a whole title, not a word carved
  // out of one. AniDB and ani.zip write franchise entries that way, so dropping the
  // entry's own name ("Mazinkaiser" under "Mazinger: Mazinkaiser") leaves only a
  // spelling no release uses, and the show audits as having no index hits at all.
  // "princess" under "Fena: Pirate Princess" is still a fragment: one word of the
  // segment, not the segment.
  //
  // Asked of the whole pool rather than of each parent in turn, because the same title
  // also reaches here with its separator already folded away ("Mazinger Mazinkaiser"),
  // and that spelling alone would go on vetoing the entry name.
  const isFranchiseEntryName = (pool || []).some((other) => {
    const segments = String(other || '').split(/\s*[:~]\s*|\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean)
    return segments.length >= 2 && foldAlnum(segments[segments.length - 1]) === key
  })
  if (isFranchiseEntryName) return false
  return pool.some((other) => {
    if (other === q) return false
    const ob = String(stripSeasonWords(String(other || '').trim()).body || other || '').trim()
    const ot = ob.split(/\s+/).filter(Boolean)
    const ok = foldAlnum(ob)
    // Glued compound parent: bakemonogatari ⊃ monogatari
    if (ot.length === 1) return ok.length >= key.length + 3 && ok.endsWith(key)
    if (ot.length >= 2 && foldAlnum(ot[ot.length - 1]) === key) {
      // Synonym bags that *repeat* the title ("Ace Bartender Bartender") are not
      // compound parents — dropping "Bartender" there rejects every Nyaa row named
      // for the show (AL 1589 audited as seadex_only with 136 no_match rows).
      if (ot.filter((w) => foldAlnum(w) === key).length >= 2) return false
      // "enen no shouboutai" / "ao no …" — noun after JP particle is a crumb
      if (ot.length >= 3 && /^(?:no|wa|wo|ga|ni)$/i.test(ot[ot.length - 2])) return true
      // Brand + distinctive nick ("bang dream yumemita") — keep the nick,
      // but never keep generic narrative/genre suffix nouns ("monogatari", "densetsu", "chronicles").
      const GENERIC_SUFFIX_NOUNS = /^(?:monogatari|densetsu|chronicles?|adventures?|boukenki|tankenki|gakuen|gekijou|collection|anthology|animation|memories|fantasia|paradise)$/i
      const prefix = ot.slice(0, -1)
      if (
        !GENERIC_SUFFIX_NOUNS.test(key) &&
        prefix.length >= 1 &&
        prefix.length <= 2 &&
        prefix.every((w) => foldAlnum(w).length <= 6) &&
        !prefix.some((w) => /^(?:no|wa|wo|ga|ni|de|to|the|a|an|of)$/i.test(w))
      ) {
        return false
      }
      return true
    }
    return false
  })
}

/**
 * Arc fragments that end on a function word ("tower of god return of the") —
 * almost never appear on Nyaa; prefer the shorter franchise stem.
 * @param {string} q
 */
export function isTruncatedArcStem (q) {
  const body = stripSeasonWords(String(q || '').trim()).body || String(q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  const last = toks[toks.length - 1] || ''
  if (/^(?:the|a|an|of|and|or|to|for|in|on|at|by|as|with|from)$/i.test(last)) {
    // Artistic mora spacing ("So Ra No Wo To") ends on Hepburn "to"/"a"/"o" —
    // not English preposition truncation ("return of the").
    const shortToks = toks.filter((t) => t.length <= 2).length
    if (
      toks.length >= 4 &&
      shortToks >= Math.ceil(toks.length * 0.6) &&
      !toks.some((t) => t.length >= 5) &&
      /^(?:to|a|o)$/i.test(last)
    ) {
      return false
    }
    return true
  }
  // Cut mid-emphasis ("the 100 girlfriends who really" ← full title continues)
  if (toks.length >= 4 && /^(?:really|very|so|just|even|still)$/i.test(last)) return true
  return false
}

/**
 * Descriptive English extensions ("viral hit how to fight") — prefer the compact scene title.
 * @param {string} q
 * @param {string[]} [pool]
 */
export function isDescriptiveExtensionStem (q, pool = []) {
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim().toLowerCase()
  const toks = body.split(/\s+/).filter(Boolean)
  if (toks.length < 4) return false
  if (!/\b(?:how\s+to|way\s+to|guide\s+to)\b/i.test(body)) return false
  const alnum = foldAlnum(body)
  return pool.some((other) => {
    if (other === q) return false
    const ob = foldAlnum(stripSeasonWords(other).body || other)
    return ob.length >= 6 && alnum.startsWith(ob) && alnum.length > ob.length + 5
  })
}

/**
 * Short single-token scene nicknames (nigoriri, kanokari) — fine as match keys,
 * but they burn the Nyaa query budget when multi-word stems exist.
 * Season tags are stripped first so "kanokari s3" / "kanokari 3rd Season" count as cryptic.
 * @param {string} q
 * @returns {boolean}
 */
export function isCrypticSearchNick (q) {
  const body = stripSeasonWords(String(q || '').trim()).body || String(q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  // Single token under 12 alnum chars (kokoroco, korezombie, jigokuraku), or "nick N"
  // with a tiny head. Official romaji scene brands (jigokuraku) stay in the live
  // cheap/expand bag unless they are fold-prefix nicks of a longer readable title.
  if (toks.length === 1) return foldAlnum(body).length < 12
  if (toks.length === 2 && /^\d{1,2}$/.test(toks[1]) && foldAlnum(toks[0]).length < 12) return true
  // ani.zip two-token nicks with a long head + tiny tail ("ichigeki ane") —
  // require tail ≤3 so real romaji like "kaizoku oujo" / "dodge danko" stay searchable.
  if (
    toks.length === 2 &&
    !/^\d/.test(toks[0]) &&
    toks[0].length >= 6 &&
    toks[1].length <= 3 &&
    foldAlnum(body).length < 16
  ) {
    return true
  }
  return false
}

/**
 * Calendar premiere years that appear as scene tags — not sci-fi brand years (2099).
 * @param {number} n
 */
function isAnimePremiereYear (n) {
  return Number.isFinite(n) && n >= 1980 && n <= 2027
}

/**
 * File-dimension tokens that look like 4-digit identity numbers but never name a show.
 * Bare `1080` appears once brackets/units are stripped; it is not Yamato 2199.
 */
const TECH_DIMENSION_TOKENS = new Set([
  '480', '576', '640', '720', '960', '1080', '1280', '1440', '1920', '2160', '3840'
])

/**
 * A 4-digit token that identifies an entry rather than a premiere year or a file dimension.
 * Sci-fi brand years (`Yamato 2199`, `Gundam 0079`) and padded UC years sit here;
 * `releaseIdentityTokens` drops every `/^\d{3,}$/` as noise, which is right for episode
 * pads and wrong for these.
 *
 * The calendar window here is wider than `isAnimePremiereYear` (1980+): scene tags routinely
 * carry 1960s/70s premieres (`Cleopatra 1970`, `Perrine 1978`), and those are still calendar
 * years, not brand years. Query shaping keeps the narrower window so pre-1980 tokens stay
 * searchable; this gate only needs to know "not a sci-fi brand year".
 * @param {string} t
 */
function isTitleIdentityNumberToken (t) {
  const s = String(t || '')
  if (!/^\d{4}$/.test(s)) return false
  if (TECH_DIMENSION_TOKENS.has(s)) return false
  const n = Number(s)
  if (Number.isFinite(n) && n >= 1960 && n <= 2027) return false
  return true
}

/**
 * Scene titles often include a premiere year: "Show (2022)".
 * Sci-fi brand years ("Maou 2099") also match the digit pattern but are not tags.
 * @param {string} q
 */
export function hasYearSearchTag (q) {
  const s = String(q || '')
  for (const m of s.matchAll(/\(\s*((?:19|20)\d{2})\s*\)|\b((?:19|20)\d{2})\b/g)) {
    const y = Number(m[1] || m[2])
    if (isAnimePremiereYear(y)) return true
  }
  return false
}

/**
 * Drop premiere-year tokens for episode AND-queries (Erai rarely puts "2025" in the title).
 * Keep sci-fi brand years ("Maou 2099") so dashed queries stay distinctive.
 * @param {string} q
 * @returns {string}
 */
export function stripYearSearchTag (q) {
  return String(q || '')
    .replace(/\(\s*((?:19|20)\d{2})\s*\)/g, (full, y) => (isAnimePremiereYear(Number(y)) ? ' ' : full))
    .replace(/\b((?:19|20)\d{2})\b/g, (full, y) => (isAnimePremiereYear(Number(y)) ? ' ' : full))
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Year tag on a short crumb ("alchemist 2009") — must not beat remake titles
 * like "fullmetal alchemist brotherhood". Real year stems keep multi-word bodies
 * ("sorairo utility 2025"). Brand years ("Maou 2099") are not premiere tags.
 * @param {string} q
 */
export function isWeakYearStem (q) {
  if (!hasYearSearchTag(q)) return false
  const body = stripYearSearchTag(q)
  const toks = String(body || '').trim().split(/\s+/).filter(Boolean)
  const len = foldAlnum(body).length
  return toks.length === 1 && len < 14
}

/**
 * Drop "(K-プロジェクト)" style CJK glosses so "K-Project (…)" stays searchable.
 * @param {string} title
 */
/**
 * The subtitle a title's head spells by its initials (`Da Capo III` of `D.C.III: Da Capo III`, `Red Data Girl` of `RDG: Red
 * Data Girl`; a numeral counts whole): the same name written out, or null.
 * @param {string} title
 */
export function spelledOutTitle (title) {
  const [, head, rest] = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(title || '')) || []
  const words = String(rest || '').match(/[A-Za-z0-9]+/g) || []
  return words.length > 1 && head.replace(/[^A-Za-z0-9]/g, '').toUpperCase() ===
    words.map((w) => /^(?:[IVX]+|\d+)$/.test(w) ? w : w[0].toUpperCase()).join('') ? rest.trim() : null
}

export function stripCjkParentheticals (title) {
  return String(title || '')
    .replace(/\([^)]*[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff][^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Single-letter / 2-char scene brands (K, X, F) — match-only; never bare Nyaa queries.
 * @param {string} title
 */
export function isUltraShortBrand (title) {
  const s = String(title || '').trim()
  if (!s || /\s/.test(s)) return false
  if (CJK_RE.test(s)) return false
  const fa = foldAlnum(s)
  return fa.length >= 1 && fa.length <= 2 && /^[a-z0-9]+$/i.test(fa)
}

/**
 * One-word titles too short for the length gate on the query funnel (BEM, Gyo, pet).
 *
 * `createBaselineTitles` drops anything under four characters, which for these shows
 * means the *only* title is discarded and the entry produces no Nyaa query at all —
 * BEM and pet both audited as `no_index_hits` while Erai-raws was carrying them the
 * whole time. They cannot be searched bare (a one-word phrase is prefix-matched, and
 * `"BEM"` returns 75 rows of ABEMA WEB-DLs), but `anchoredEpisodePhrases` already
 * pins a one-word title to the episode number, and `"BEM - 01"` is exact.
 *
 * Separate from `isUltraShortBrand`, which stays at ≤2: that one also gates the
 * match side, where a two-character key is a different risk from a three.
 * @param {string} title
 */
export function isShortBrandTitle (title) {
  const s = String(title || '').trim()
  if (!s || /\s/.test(s)) return false
  if (CJK_RE.test(s)) return false
  const fa = foldAlnum(s)
  return fa.length >= 1 && fa.length <= 3 && /^[a-z0-9]+$/i.test(fa)
}

/**
 * @param {string} title
 * @returns {boolean}
 */
export function isLatinSearchable (title) {
  const s = stripCjkParentheticals(title)
  if (!s) return false
  if (CJK_RE.test(s)) return false
  // Reject mostly-numeric / resolution-like junk
  if (/^\d+(\.\d+)?$/.test(s)) return false
  const fa = foldAlnum(s)
  // Digit-hyphen brands ("009-1") fold to digits only but are real titles.
  if (/^\d{2,4}-\d{1,2}$/.test(s.trim())) return fa.length >= 3
  // X/1999 → x1999; need real letters somewhere (not "1999" alone).
  if (fa.length < 3 || !/[a-z]/i.test(fa)) return false
  // Reject Thai / Arabic / Cyrillic / etc. mixed into "latin" titles from mappings.
  const letters = s.match(/\p{L}/gu) || []
  const latin = s.match(/[A-Za-z]/g) || []
  if (letters.length >= 4 && latin.length < Math.ceil(letters.length * 0.85)) return false
  return latin.length >= 1
}

/**
 * @param {string} title
 * @returns {string}
 */
export function foldDiacritics (title) {
  return String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

const punctuationCache = new Map()
// These folds are pure and are called repeatedly for the same frozen aliases, release
// headlines, and manifest paths during independent replay. Keep the caches bounded so a
// long-lived desktop process cannot retain an unbounded catalogue. Set
// SHIRU_NO_TITLE_CACHE=1 when running the semantic A/B self-check.
const alnumCache = new Map()
const seasonScriptCache = new Map()
const seasonWordsCache = new Map()
/** The same, under the search reading (`withSearchReading`). */
const seasonWordsSearchCache = new Map()
const configuredTitleCacheMax = Number(typeof process !== 'undefined' ? process.env?.SHIRU_TITLE_CACHE_MAX : NaN)
const TITLE_CACHE_MAX = Number.isSafeInteger(configuredTitleCacheMax) && configuredTitleCacheMax >= 128
  ? Math.min(configuredTitleCacheMax, 32768)
  : 8192
const TITLE_CACHE_OFF = typeof process !== 'undefined' && !!process.env?.SHIRU_NO_TITLE_CACHE

function memoTitle (cache, key, build) {
  if (TITLE_CACHE_OFF || key.length > 2048) return build()
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const value = build()
  if (cache.size >= TITLE_CACHE_MAX) cache.clear()
  cache.set(key, value)
  return value
}

// R342-1: Cyrillic/Greek confusable lookalike letters accidentally typed inside Latin words
// (e.g. AniList `Juuоu Mujin Dandivine` with Cyrillic U+043E `о`). Only fold when immediately
// adjacent to an ASCII Latin letter so genuine Russian/Greek titles stay untouched.
const LATIN_HOMOGLYPH_MAP = {
  '\u0410': 'A', '\u0412': 'B', '\u0415': 'E', '\u041A': 'K', '\u041C': 'M', '\u041D': 'H',
  '\u041E': 'O', '\u0420': 'P', '\u0421': 'C', '\u0422': 'T', '\u0425': 'X', '\u0406': 'I',
  '\u0430': 'a', '\u0435': 'e', '\u043E': 'o', '\u0440': 'p', '\u0441': 'c', '\u0445': 'x',
  '\u0443': 'y', '\u0456': 'i', '\u0458': 'j',
  '\u0391': 'A', '\u0392': 'B', '\u0395': 'E', '\u0396': 'Z', '\u0397': 'H', '\u0399': 'I',
  '\u039A': 'K', '\u039C': 'M', '\u039D': 'N', '\u039F': 'O', '\u03A1': 'P', '\u03A4': 'T',
  '\u03A7': 'X', '\u03BF': 'o', '\u03B1': 'a', '\u03B5': 'e', '\u03B9': 'i', '\u03BA': 'k', '\u03BD': 'v'
}
const LATIN_HOMOGLYPH_RE = /(?<=[A-Za-z])[\u0410\u0412\u0415\u041A\u041C\u041D\u041E\u0420\u0421\u0422\u0425\u0406\u0430\u0435\u043E\u0440\u0441\u0445\u0443\u0456\u0458\u0391\u0392\u0395\u0396\u0397\u0399\u039A\u039C\u039D\u039F\u03A1\u03A4\u03A7\u03BF\u03B1\u03B5\u03B9\u03BA\u03BD]|[\u0410\u0412\u0415\u041A\u041C\u041D\u041E\u0420\u0421\u0422\u0425\u0406\u0430\u0435\u043E\u0440\u0441\u0445\u0443\u0456\u0458\u0391\u0392\u0395\u0396\u0397\u0399\u039A\u039C\u039D\u039F\u03A1\u03A4\u03A7\u03BF\u03B1\u03B5\u03B9\u03BA\u03BD](?=[A-Za-z])/g

function foldLatinHomoglyphs (text) {
  return String(text || '').replace(LATIN_HOMOGLYPH_RE, (ch) => LATIN_HOMOGLYPH_MAP[ch] || ch)
}

/**
 * @param {string} title
 * @returns {string}
 */
export function foldPunctuation (title) {
  const text = String(title || '')
  // Candidate and file verification repeatedly folds the same frozen aliases.
  // Cache only pure string results, with bounded entry count and key length.
  const cacheable = text.length <= 2048
  if (cacheable && punctuationCache.has(text)) return punctuationCache.get(text)
  const folded = foldDiacritics(foldLatinHomoglyphs(text))
    .normalize('NFKD')
    .toLowerCase()
    // German eszett (`Weiß kreuz Glühen` → `weiss kreuz gluhen`, matching ASCII `Weiss Kreuz Gluhen`).
    .replace(/ß/g, 'ss')
    // Season markers ×× / × (Kakegurui ××) → xx / x for Nyaa latin search
    .replace(/××/g, ' xx ')
    .replace(/×/g, ' x ')
    .replace(/[☆★✦✧＊*]/g, ' ')
    // Scene lines glue words with underscores (`Kouchou_sensei_to_kujira`); treat like spaces
    // so foldAlnum meets hyphenated AniList spellings. `_-_` dual-language alts are stripped
    // earlier in `stripReleaseNoise`.
    .replace(/_/g, ' ')
    // British / American spelling for theatre anthologies (`Comic Deformed Theatre`).
    .replace(/\btheatre\b/g, 'theater')
    // Adverb vs adjective on the same deformed-theatre OVA label.
    .replace(/\bcomically\b/g, 'comic')
    .replace(/[~"'`“”‘’「」『』【】—–\-_:!?.,/\\[\](){}]/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/\s+/g, ' ')
    .trim()
  if (cacheable) {
    if (punctuationCache.size >= 8192) punctuationCache.delete(punctuationCache.keys().next().value)
    punctuationCache.set(text, folded)
  }
  return folded
}

/**
 * @param {string} title
 * @returns {string}
 */
export function foldAlnum (title) {
  const text = String(title || '')
  return memoTitle(alnumCache, text, () => foldPunctuation(text).replace(/[^a-z0-9]+/g, ''))
}

/**
 * Decorative marks an AniList title carries that release names spell inconsistently.
 *
 * Deliberately not added to `foldPunctuation` beside `☆★✦✧＊*`, because unlike those these
 * *do* appear in release names — every one of the 41 rows nyaa returns for `yuru yuri ♪`
 * carries one. Folding them away globally would be a plain loss of a real token, and for
 * `Yuru Yuri♪♪` the `♪♪` is the season-2 marker.
 *
 * What is true is that the folded spelling is a search **superset**: a stem with the mark
 * only matches rows that spell it the same way, while the folded stem matches both. Measured
 * on nyaa, same stem, only the mark differing:
 *
 *   Yuru Yuri♪♪                 19 rows  →  75 folded
 *   Oyakodon♥Oppai Tokumori…     0       →   6
 *   Hinagiku … Youkoso ♡         0       →   3
 *
 * So the fold belongs in the *stem ladder* as an extra query, not in the shared normalizer.
 * `♀ ♂ ※ 〇` are left out: they read as words rather than ornament, and `〇` is a real
 * numeral in Japanese text.
 *
 * `foldAlnum` already strips all of these, so match keys are unaffected either way.
 */
const DECORATIVE_MARK_RE = /[♥♡❤♪♫♬∽◆●▲■]/g

/**
 * The same stem with decorative marks read as spaces, or null when it adds nothing.
 * @param {string} q
 * @returns {string | null}
 */
export function decorativeMarkVariant (q) {
  const s = String(q || '')
  // Only `replace` touches the global regex — `test` on it would carry `lastIndex` between
  // calls and answer differently for the same input on alternate invocations.
  const folded = s.replace(DECORATIVE_MARK_RE, ' ').replace(/\s+/g, ' ').trim()
  return folded && folded !== s ? folded : null
}

/** A hyphen joining two alphanumeric runs — the shape that lives *inside* a Nyaa token. */
const INNER_HYPHEN_RE = /([A-Za-z0-9]{2,})-([A-Za-z0-9]{2,})/g
/**
 * Private-use sentinel: survives NFKD and is in no punctuation class foldPunctuation strips.
 * Written as an escape on purpose - as a raw literal it is invisible in a diff, and one copy
 * through an editor that drops private-use codepoints would silently glue the two runs.
 */
const HYPHEN_SENTINEL = '\uE000'

/**
 * A stem that keeps the title's inner hyphens, where the normal fold turns them into spaces.
 *
 * Nyaa phrase search ignores punctuation *except* a hyphen with no spaces around it: that one
 * sits inside the token, so `"Tamashii-hen"` matches `Shirogane no Tamashii-hen` while
 * `"Tamashii hen"` and `"Tamashiihen"` both return nothing. `foldPunctuation` spaces every
 * hyphen, so 1,331 of the 1,332 hyphenated entries in the MAL-top corpus had no stem that
 * could match a release spelling the hyphen. Measured, same title, only the hyphen differing:
 *
 *   Go-toubun no Hanayome        0 rows  →  75 hyphenated
 *   Gaikotsu Shotenin Honda-san  0       →   6
 *   Kuroko no Basket … NG-shuu   0       →   3
 *   Tenchi Muyo! Ryo-Ohki        6       →   0   ← the spaced spelling is the right one here
 *
 * That last row is why this is emitted *beside* the spaced stem rather than replacing it:
 * neither spelling is universally correct, because it depends on how releases chose to write
 * the title. Same reasoning as [decorativeMarkVariant].
 *
 * Gated on the joined token being long enough to discriminate. A two-run hyphen like `e-1`
 * costs a query slot out of a budget the 75-row cap already makes scarce, and buys a token
 * too short to narrow anything.
 *
 * @param {string} title Raw title, before folding — the stem has already lost the hyphen.
 * @returns {string | null}
 */
export function hyphenatedStemVariant (title) {
  const s = String(title || '')
  const joined = []
  const guarded = s.replace(INNER_HYPHEN_RE, (_m, a, b) => {
    joined.push(`${a}${b}`)
    return `${a}${HYPHEN_SENTINEL}${b}`
  })
  if (!joined.length) return null
  // Distinctiveness gate: at least one hyphen-joined token worth spending a slot on.
  if (!joined.some((t) => foldAlnum(t).length >= 6)) return null
  const folded = foldPunctuation(guarded).split(HYPHEN_SENTINEL).join('-').replace(/\s+/g, ' ').trim()
  return folded && folded !== foldPunctuation(s) ? folded : null
}

/**
 * Season spellings for an ordinal that sits *inside* a title rather than at its end.
 *
 * The season-form expansion appends `2nd Season` / `S2` / `II` to a stem, which covers the
 * ordinary `Show 2` shape. It cannot reach a title whose number is followed by more name:
 * AniList calls the Kuroko no Basket blooper reels `Kuroko no Basket 2 NG-shuu`, nyaa carries
 * `Kuroko no Basket 2nd Season NG-shuu (Complete)`, and the two never meet. That entry is the
 * highest-ranked miss in the mal-top corpus (#3019), and its sibling `3 NG-shuu` (#3667)
 * returns no rows at all because the query never states the form the release uses.
 *
 * Emits both directions so a title written either way finds the other. The digit has to be a
 * plausible season (1–9, and never the whole head) and the tail has to be a real word, which
 * keeps this off `Macross 7 Plus`-style identity numbers — those carry no season sense and
 * `Show 7 Plus` is not `Show 7th Season Plus`. Gated further on the head already looking like
 * a franchise name (≥ 6 folded characters).
 *
 * @param {string} title
 * @returns {string[]}
 */
export function midTitleSeasonVariants (title) {
  const s = String(title || '').trim()
  const m = s.match(/^(.*[A-Za-z].*?)\s+([1-9])\s+([A-Za-z][^\s].*)$/)
  if (!m) return []
  const [, head, digit, tail] = m
  if (foldAlnum(head).length < 6) return []
  // A number inside a name is identity, not season evidence. Only the explicit
  // blooper-collection suffix motivating this expansion supports this convention.
  if (!/^NG[- ]shuu\b/i.test(tail)) return []
  // A tail that is itself a season word means the number was already the season marker and
  // the ordinary expansion owns it (`Show 2 Season`).
  if (/^(?:season|cour|part|nd|rd|st|th)\b/i.test(tail)) return []
  const n = Number(digit)
  const ord = seasonOrdinalLabel(n)
  const out = [
    ord ? `${head} ${ord} Season ${tail}` : `${head} Season ${n} ${tail}`,
    `${head} S${n} ${tail}`
  ]
  const roman = INT_TO_ROMAN[n]
  if (roman) out.push(`${head} ${roman} ${tail}`)
  return out.filter((t) => t !== s)
}

/**
 * Disc-volume spellings of a title that ends in a bare installment number.
 *
 * AniList numbers the three `CYBORG009 CALL OF JUSTICE` parts `1`, `2`, `3`; the only rips on
 * nyaa are `[Thanks88@U2][BDMV][CYBORG009 CALL OF JUSTICE][Vol.1]` and its siblings. The two
 * spellings never meet, so all three entries are misses (#8296, #9327, #9470) even though the
 * exact release sits in the index — three entries recovered by one string rule.
 *
 * Only a *trailing* number, and only with a franchise-length head, so this stays off titles
 * where the digit is identity rather than an index (`Macross 7` has no `Vol.7`, and would
 * simply never match one). Emitting a key that matches nothing costs a comparison; the risk
 * worth avoiding is the opposite — a key so generic it matches the wrong work — and a
 * `Vol.N` suffix on a full title cannot do that.
 *
 * @param {string} title
 * @returns {string[]}
 */
export function volumeNumberVariants (title) {
  const m = String(title || '').trim().match(/^(.*[A-Za-z].*?)\s+([1-9]\d?)$/)
  if (!m) return []
  const [, head, n] = m
  if (foldAlnum(head).length < 8) return []
  // A head ending in a structural word means the number is a *season*, not a disc index —
  // and rewriting it produces phrases no release will ever carry. Caught by the live-query
  // corpus: `jigokuraku Season 2` became `jigokuraku Season Vol.2`, and those strings then
  // evicted the real `jigokuraku S2` / `2nd Season` forms from the 75-row query budget.
  // A phrase that matches nothing is not free; it costs the slot a working one needed.
  if (/\b(?:season|cour|part|vol|volume|chapter|episode|ep|s)$/i.test(head.trim())) return []
  return [`${head} Vol.${n}`, `${head} Vol. ${n}`, `${head} Volume ${n}`]
}

/**
 * Folded lookup keys for a title, progressively dropping trailing parentheticals.
 *
 * Catalogues annotate titles and rarely agree on how. fansubdb lists `Nichijou (TV)`,
 * `Hunter x Hunter (2011) (Series remake)` and `Kimetsu no Yaiba (Aniplex Saturday Night
 * Block)`, while AniList carries `Nichijou` and `Hunter x Hunter (2011)`. A single exact
 * fold matches none of those pairs — measured against the fansub archive, plain `foldAlnum`
 * missed Nichijou, Hunter x Hunter and Kimetsu no Yaiba, all of which are present.
 *
 * Emitting one key per strip level lets the two sides meet wherever their annotations happen
 * to run out, in either direction. Most specific first, so a caller taking the first hit
 * prefers `hunterxhunter2011` over the bare `hunterxhunter` that also matches the 1999 run.
 *
 * @param {string} title
 * @returns {string[]} folded keys, most specific first, deduped
 */
export function foldedTitleKeys (title) {
  const out = []
  let cur = String(title || '').trim()
  for (let i = 0; i < 4 && cur; i++) {
    const key = foldAlnum(cur)
    if (key && !out.includes(key)) out.push(key)
    const stripped = cur.replace(/\s*\([^()]*\)\s*$/, '').trim()
    if (stripped === cur) break
    cur = stripped
  }
  return out
}

/**
 * Prefer internal-hyphen brand forms when foldAlnum matches (EX-ARM over exarm).
 * Nyaa indexes "Ex-Arm"; glued "exarm" misses.
 * Does NOT apply to Hepburn syllable splits (Hyou-ka) — those prefer glued.
 * @param {string} a
 * @param {string} b
 * @returns {boolean} true if `a` should replace `b`
 */
export function preferHyphenatedBrand (a, b) {
  const fa = foldAlnum(a)
  const fb = foldAlnum(b)
  if (!fa || fa !== fb || fa.length > 12) return false
  // Digit/letter brands with a hyphen (EX-ARM / ex-arm), not Hepburn "Hyou-ka"
  if (!/[A-Za-z0-9]{2,}-[A-Za-z0-9]{2,}/.test(String(a || ''))) return false
  const bHy = /[A-Za-z0-9]{2,}-[A-Za-z0-9]{2,}/.test(String(b || ''))
  return !bHy
}

/**
 * Prefer dash-arc English ("Bear - Punch!") over glued ("Bear Punch!") when foldAlnum
 * matches — named-arc detection and Erai bare bodies need the dash form.
 * @param {string} a
 * @param {string} b
 * @returns {boolean} true if `a` should replace `b`
 */
export function preferDashArcTitle (a, b) {
  const fa = foldAlnum(a)
  const fb = foldAlnum(b)
  if (!fa || fa !== fb) return false
  const dash = (s) => /\s[-–—]\s*[A-Za-z][A-Za-z0-9']{2,15}[!?.…]*\s*$/.test(String(s || ''))
  return dash(a) && !dash(b)
}

/**
 * Prefer glued Hepburn over hyphen syllable splits (Hyouka over Hyou-ka).
 * Nyaa indexes "Hyouka"; spaced "hyou ka" from foldPunctuation misses.
 * @param {string} a
 * @param {string} b
 * @returns {boolean} true if `a` should replace `b`
 */
export function preferGluedHepburn (a, b) {
  const fa = foldAlnum(a)
  const fb = foldAlnum(b)
  if (!fa || fa !== fb || fa.length > 16) return false
  const hepburnHy = (s) => /[A-Za-z]{2,6}-[a-z]{1,4}\b/.test(String(s || ''))
  return !hepburnHy(a) && hepburnHy(b)
}

/**
 * Prefer compound romaji over syllable-spaced duplicates
 * ("Kijin Gentoushou" over "Kijin Gentou Shou") when foldAlnum matches.
 * Does NOT prefer fully glued blobs ("kijingentoushou") over real multi-word titles.
 * @param {string} a
 * @param {string} b
 * @returns {boolean} true if `a` should replace `b`
 */
export function preferDenserTitle (a, b) {
  const fa = foldAlnum(a)
  const fb = foldAlnum(b)
  if (!fa || fa !== fb) return false
  const ta = String(a || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const tb = String(b || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!ta.length || !tb.length) return false
  // Never collapse spaced season/year tags ("ko S2", "ko 2024 S2") into glued
  // Nyaa-starving forms ("kos2", "ko2024s2") — same foldAlnum, worse queries.
  // Still prefer glued franchise bodies ("overlord S2" over "over lord S2").
  const seasonOrYear = (s) =>
    /\b(?:S\d{1,2}|II|III|IV|V|\d{4}|(?:\d+)(?:st|nd|rd|th)\s+Season|Season\s+\d+)\b/i.test(s)
  if (seasonOrYear(a) || seasonOrYear(b)) {
    const aBody = String(stripSeasonWords(a).body || a)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    const bBody = String(stripSeasonWords(b).body || b)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    if (aBody.length === 1 && bBody.length > 1) return true
    if (bBody.length === 1 && aBody.length > 1) return false
    return ta.length > tb.length
  }
  if (ta.length >= tb.length) return false
  // Glue short Hepburn mora: "eiyuu ou" → "eiyuuou" (SubsPlease scene nick)
  // Also "hyou ka" → "hyouka"
  if (ta.length === 1 && tb.length === 2) {
    const MORA =
      /^(?:ou|uu|aa|ee|ii|ai|ei|oi|ui|ya|yo|yu|wo|n|ka|ki|ku|ke|ko|sa|shi|su|se|so|ta|chi|tsu|te|to|na|ni|nu|ne|no|ha|hi|fu|he|ho|ma|mi|mu|me|mo|ra|ri|ru|re|ro|wa|ga|gi|gu|ge|go)$/i
    if (MORA.test(tb[1]) && tb[0].length >= 3 && fa === foldAlnum(tb.join(''))) return true
  }
  // a must be reachable by joining Hepburn syllable splits of b
  let cur = tb.join(' ')
  const target = ta.join(' ')
  for (let i = 0; i < 4 && cur !== target; i++) {
    const next = romajiSyllableJoinVariants(cur)[0]
    if (!next) break
    cur = next.toLowerCase()
  }
  return cur === target
}

/** English / JP particles that must not be glued into compounds. */
const COMPACT_STOP = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'from',
  'wa', 'wo', 'o', 'ga', 'ni', 'no', 'de', 'mo', 'to', 'ya', 'e', 'ka'
])

/**
 * @param {string} title
 * @returns {string}
 */
export function foldParticles (title) {
  const folded = foldPunctuation(title)
  const toks = folded.split(/\s+/).filter(Boolean)
  const shortToks = toks.filter((t) => t.length <= 2).length
  // Artistic mora spacing ("so ra no wo to"): "wo" is a syllable of "woto", not a particle.
  if (
    toks.length >= 4 &&
    shortToks >= Math.ceil(toks.length * 0.6) &&
    !toks.some((t) => t.length >= 5)
  ) {
    return folded
  }
  return folded.replace(PARTICLE_WO, 'o')
}

/**
 * Drop JP/English filler particles so `Ushio to Tora` and `Ushio and Tora` share a key.
 * Only used as an extra `titlesLooselyMatch` key — never for search queries.
 * @param {string} title
 */
function foldMatchFillers (title) {
  return foldPunctuation(title)
    .replace(/\b(?:to|wa|ga|wo|o|no|ni|de|and|of|the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Soft English plural fold for match keys only.
 * `Transformers Legend of Micron` ↔ `Transformers: Legends of the Microns`.
 * Only long tokens (≥5) lose a trailing `s`, so short words (`as`, `is`, `us`) stay.
 * @param {string} title
 */
function foldMatchFillerPlurals (title) {
  return foldMatchFillers(title)
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t.length >= 5 ? t.replace(/s$/i, '') : t))
    .join(' ')
}

/**
 * R275-1: Companion English `-ies` → `-y` plural fold (`Alps Stories: My Annette` ↔
 * `The Alps Story - My Annette`, `Memories` ↔ `Memory`, `Diaries` ↔ `Diary`). Kept
 * alongside `foldMatchFillerPlurals` so `-ie` stems (`movies` ↔ `movie`) keep their key.
 * @param {string} title
 */
function foldMatchFillerPluralsY (title) {
  return foldMatchFillers(title)
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t.length >= 6 && !/^series$/i.test(t) && /[bcdfghjklmnpqrstvwxz]ies$/i.test(t)
      ? t.replace(/ies$/i, 'y')
      : (t.length >= 5 ? t.replace(/s$/i, '') : t)))
    .join(' ')
}

/**
 * Scene `VS` ↔ catalog `Versus` (`A-Ko The VS` ↔ `A-Ko The Versus: Blue Side`).
 * @param {string} title
 */
function foldVsVersus (title) {
  return foldPunctuation(title).replace(/\bvers(?:us)?\b/gi, 'vs')
}

/**
 * Known mid-title series alias: `Beast Wars Second …` / `Strike the Blood Second`
 * ↔ their Roman-numeral release spellings. Ordinary words such as `Second Raid`,
 * `Second Plate`, and `Second Life` are never rewritten.
 * @param {string} title
 */
function foldSecondIi (title) {
  return foldPunctuation(title).replace(/^(beast wars|strike the blood) second\b/i, '$1 II')
}

/**
 * Pinyin zh/ch drift on a whole token (`Tai Yi Jian Xian Zhuan` ↔ `… Chuan`).
 * @param {string} title
 */
function foldZhuanChuan (title) {
  return foldPunctuation(title).replace(/\bzhuan\b/gi, 'chuan')
}

/**
 * Remove spaces inside long romanized tokens (Jidou Hanbaiki → Jidouhanbaiki).
 * Conservative: only joins adjacent long alpha tokens (skips wa/o/ni/ga/…).
 * @param {string} title
 * @returns {string}
 */
export function compactCompounds (title) {
  const folded = foldPunctuation(title)
  /** Short Hepburn morae / JP tails that fansub nicks glue (eiyuu ou → eiyuuou). */
  const MORA = /^(?:ou|uu|aa|ee|ii|ai|ei|oi|ui|ya|yo|yu|wo|n)$/i
  // Omit "you" — Erai keeps "Sasayaku You ni…" spaced; gluing starves Nyaa (≠ eiyuuou).
  const JP_TAIL =
    /^(?:shou|chou|jou|tou|dou|kou|hou|sou|rou|mou|nou|ryu|ryo|kyo|shu|chu|tsu|chi|shi)$/i
  return folded.replace(/\b([a-z]{3,})\s+([a-z]{2,8})\b/g, (m, a, b) => {
    if (COMPACT_STOP.has(a) || COMPACT_STOP.has(b)) return m
    // Do not glue ordinary romaji/English pairs ("gimai seikatsu") — Nyaa needs spaces.
    if (b.length <= 2 && MORA.test(b)) return a + b
    if (JP_TAIL.test(b)) return a + b
    return m
  })
}

/**
 * AL stylized mora spacing ("So Ra No Wo To") → Hepburn scene form ("Sora no Woto").
 * Join adjacent short non-particle tokens; keep mid JP particles as separators.
 * @param {string} stem
 * @returns {string[]}
 */
function artisticMoraJoinVariants (stem) {
  const toks = String(stem || '').trim().split(/\s+/).filter(Boolean)
  if (toks.length < 4) return []
  const shortToks = toks.filter((t) => t.length <= 2).length
  if (shortToks < Math.ceil(toks.length * 0.6)) return []
  // Real English / compound titles have longer tokens — leave them alone.
  if (toks.some((t) => t.length >= 5)) return []
  // Clear mid-title particles only — "wo"/"to"/"o" are often mora syllables here.
  const KEEP = /^(?:no|wa|ga|ni|de)$/i
  // Never glue season/year markers into the prior mora ("ko"+"S2" → "kos2").
  const SEASON_OR_YEAR = /^(?:S\d{1,2}|\d{4}|II|III|IV|V|VI|VII|VIII|IX|X)$/i
  /** @type {string[]} */
  const out = []
  /** @type {string[]} */
  let buf = []
  const flush = () => {
    if (!buf.length) return
    out.push(buf.join(''))
    buf = []
  }
  for (const t of toks) {
    if (KEEP.test(t) || SEASON_OR_YEAR.test(t)) {
      flush()
      out.push(KEEP.test(t) ? t.toLowerCase() : t)
    } else {
      buf.push(t.toLowerCase())
    }
  }
  flush()
  if (out.length < 2 || out.length >= toks.length) return []
  const joined = out.join(' ')
  if (!joined || foldAlnum(joined) !== foldAlnum(stem)) return []
  if (joined === String(stem).trim().toLowerCase()) return []
  return [joined]
}

/**
 * Join trailing Hepburn syllable splits for Nyaa ("gentou shou" → "gentoushou").
 * Only when the split looks like romanized Japanese morphology — not English pairs
 * like "dodge danko".
 * @param {string} stem
 * @returns {string[]}
 */
function romajiSyllableJoinVariants (stem) {
  const toks = String(stem || '').trim().split(/\s+/).filter(Boolean)
  if (toks.length < 2) return []
  /** Common trailing morphemes / long-vowel romanization markers. */
  const JP_TAIL =
    /^(?:shou|chou|jou|tou|dou|kou|hou|sou|rou|mou|nou|you|ryu|ryo|kyo|shu|chu|tsu|chi|shi)$/i
  /** Long-vowel / digraph endings — not bare "ai"/"ei" substrings (false-joins "gimai seikatsu"). */
  const JP_MARK = /(?:ou|uu|aa|ee|ii)$|^(?:kyo|shu|chu|tsu|chi|shi)/i
  /** @param {string} t */
  const okTok = (t) => {
    const s = t.toLowerCase()
    if (COMPACT_STOP.has(s) || s.length < 3 || s.length > 8) return false
    return JP_TAIL.test(s) || JP_MARK.test(s)
  }
  const a = toks[toks.length - 2]
  const b = toks[toks.length - 1]
  // Require a JP tail on the right, or long-vowel marks on both sides.
  if (!(JP_TAIL.test(b) || (okTok(a) && okTok(b)))) return []
  if (!okTok(a) || !okTok(b)) return []
  return [[...toks.slice(0, -2), a + b].join(' ')]
}

/**
 * Inverse of glued Hepburn compounds for Nyaa: "ameiro" → "ame-iro" / "ame iro".
 * Erai often hyphenates color tails (Ame-iro) that AL writes glued.
 * Keep the tail list tight — broad JP suffixes false-split urusei/musou/gentoushou.
 * @param {string} stem
 * @returns {string[]}
 */
function romajiHyphenSplitVariants (stem) {
  const toks = String(stem || '').trim().split(/\s+/).filter(Boolean)
  /** @type {string[]} */
  const out = []
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (!/^[a-z]{5,18}$/i.test(t)) continue
    const m = t.match(/^([a-z]{2,12})(iro)$/i)
    if (!m) continue
    const head = m[1]
    const tail = m[2]
    // Color/iro heads are Hepburn words (ame, sora) — reject false splits like
    // HigeHiro → higeh|iro (head ends in consonant other than n).
    if (head.length < 2 || !/[aeioun]$/i.test(head)) continue
    const rest = (form) => [...toks.slice(0, i), form, ...toks.slice(i + 1)].join(' ')
    out.push(rest(`${head}-${tail}`), rest(`${head} ${tail}`))
  }
  return out
}

/**
 * Glue spaced/hyphen *iro compounds for Nyaa ("sora iro" / "Sora-iro" → "sorairo").
 * @param {string} stem
 * @returns {string[]}
 */
function romajiIroGlueVariants (stem) {
  const s = String(stem || '').trim()
  if (!s) return []
  const glued = s
    .replace(/\b([a-z]{2,12})\s+iro\b/gi, '$1iro')
    .replace(/\b([a-z]{2,12})-iro\b/gi, '$1iro')
  return glued !== s ? [glued] : []
}

/**
 * Erai spaces JP compounds AL glues ("mahoutsukai" → "mahou tsukai",
 * "ooyukiumi" → "ooyuki umi"). Keep the suffix list tight — broad JP suffixes
 * false-split long scene nicks.
 * @param {string} stem
 * @returns {string[]}
 */
function romajiCompoundSpaceVariants (stem) {
  const toks = String(stem || '').trim().split(/\s+/).filter(Boolean)
  /** @type {string[]} */
  const out = []
  // Agent / geography tails Erai indexes spaced; AL often glues.
  const suffixes = ['tsukai', 'umi']
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (!/^[a-z]{6,24}$/i.test(t)) continue
    for (const suf of suffixes) {
      const re = new RegExp(`^([a-z]{3,14})(${suf})$`, 'i')
      const m = t.match(re)
      if (!m) continue
      const head = m[1]
      // Hepburn noun heads end in a vowel or n (mahou, ooyuki…)
      if (!/[aeioun]$/i.test(head)) continue
      // Avoid tiny heads ("a umi") and near-whole-token tails
      if (head.length < 4) continue
      const rest = [...toks.slice(0, i), `${head} ${m[2]}`, ...toks.slice(i + 1)].join(' ')
      out.push(rest)
    }
  }
  return out
}

/**
 * When foldAlnum ties, prefer hyphen / spaced Hepburn splits for Nyaa tokenization.
 * @param {string} a
 * @param {string} b
 */
function preferNyaaSplitForm (a, b) {
  if (foldAlnum(a) !== foldAlnum(b)) return false
  const fa = foldAlnum(a)
  const aBody = stripSeasonWords(a).body || a
  const bBody = stripSeasonWords(b).body || b
  // Glued Latin brands (Overlord) must beat space-splits from alt titles
  // ("Over Lord") — including when both carry S{n}/II season tags.
  if (foldAlnum(aBody) === foldAlnum(bBody)) {
    const aParts = String(aBody).trim().split(/[\s-]+/).filter(Boolean)
    const bParts = String(bBody).trim().split(/[\s-]+/).filter(Boolean)
    if (Math.min(aParts.length, bParts.length) === 1 && Math.max(aParts.length, bParts.length) === 2) {
      const spaced = aParts.length === 2 ? aParts : bParts
      const gluedLen = foldAlnum(aParts.length === 1 ? aBody : bBody).length
      const splitHasHyphen = /-/.test(aBody) || /-/.test(bBody)
      // Short hyphen brands (EX-ARM) prefer the split; long English halves prefer glued
      if (
        !splitHasHyphen &&
        gluedLen >= 6 &&
        spaced.some((t) => t.length >= 4)
      ) {
        return aParts.length === 1
      }
    }
  }
  // Collapse 2-token Hepburn mora only (hyou ka → hyouka). Keep stylized
  // 3-token scene titles spaced (dan da dan).
  if (fa.length <= 10) {
    const aToks = String(a).trim().split(/[\s-]+/).filter(Boolean).length
    const bToks = String(b).trim().split(/[\s-]+/).filter(Boolean).length
    if (Math.min(aToks, bToks) === 1 && Math.max(aToks, bToks) === 2) {
      const aSplit = /[\s-]/.test(a)
      const bSplit = /[\s-]/.test(b)
      // Short brand splits (ex arm ← EX-ARM) beat glued "exarm"
      const splitForm = aSplit ? a : b
      const parts = String(splitForm).trim().split(/[\s-]+/).filter(Boolean)
      if (
        parts.length === 2 &&
        parts.every((t) => t.length >= 2 && t.length <= 4)
      ) {
        if (aSplit && !bSplit) return true
        if (!aSplit && bSplit) return false
      }
      if (!aSplit && bSplit) return true
      if (aSplit && !bSplit) return false
    }
  }
  const sepScore = (s) => (String(s).match(/[-\s]/g) || []).length
  return sepScore(a) > sepScore(b)
}

/**
 * Dedupe key for search stems. Hyphen/space *iro splits stay distinct from glued
 * forms — SubsPlease indexes "Ameiro" while Erai indexes "Ame-iro".
 * Spaced JP compounds (mahou tsukai / ooyuki umi) stay distinct from AL glues.
 * Syllabic-n runs collapse so "Enn Enn" ↔ "Enen" share a key (prefer shorter).
 * @param {string} q
 */
export function searchQueryDedupeKey (q) {
  const s = String(q || '')
  const alnum = foldAlnum(s)
  if (/\b[a-z]{2,12}-iro\b/i.test(s) || /\b[a-z]{2,12}\s+iro\b/i.test(s)) {
    return `iro-split:${alnum}`
  }
  if (/\b[a-z]{3,14}\s+(?:tsukai|umi)\b/i.test(s)) {
    return `compound-split:${alnum}`
  }
  return alnum.replace(/n{2,}/g, 'n')
}

/**
 * @param {string} title
 * @returns {string}
 */
export function stripTvMarker (title) {
  return String(title || '').replace(TV_MARKER_RE, '').replace(/\s+/g, ' ').trim()
}

/**
 * A cataloguing label wedged between the franchise head and the real subtitle, as in
 * AniList's "Dr. STONE Special Episode – RYUSUI". No release is named that way; they ship
 * as "Dr. Stone - Ryuusui". Left in place the label poisons both ends — the head stem
 * becomes "Dr. STONE Special Episode", which matches nothing, and it takes the query budget
 * slot that "dr stone ryusui" needed, so an entry that also carries a clean romaji title
 * ends up searching *worse* than if the English title were missing.
 *
 * Only strips when a subtitle separator follows, so a title genuinely ending in the word
 * ("… Magikarte Special") keeps it.
 * @param {string} title
 * @returns {string}
 */
export function stripEpisodeLabelInfix (title) {
  return String(title || '')
    .replace(/\s+(?:Special|Bonus|Extra)\s+Episodes?(?=\s*[:：–—-]\s+)/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * @param {string} title
 * @returns {{ body: string, season: number | null }}
 */
export function stripSeasonWords (title) {
  const text = String(title || '')
  const cache = searchReading > 0 ? seasonWordsSearchCache : seasonWordsCache
  const romanRe = searchReading > 0 ? ROMAN_SEASON_SEARCH_RE : ROMAN_SEASON_RE
  if (!TITLE_CACHE_OFF && text.length <= 2048) {
    const cached = cache.get(text)
    if (cached !== undefined) return { ...cached }
  }
  let season = null
  // Part/Cour N are arc/cour subdivisions (New World Part 2), not AL season numbers —
  // strip from the body but never treat them as season.
  let body = normalizeSeasonScript(title)
    .replace(/\b(?:part|cour)\s*\d+\b/gi, ' ')
    // A worded season *range* has to come off as a unit, before `SEASON_RE` can take
    // "Seasons 1" and leave the range's other end glued to the body. "Zhen Wu Dianfeng
    // Seasons 1-4" stripped to "Zhen Wu Dianfeng -4", which matches no title anyone
    // holds, so the worded spelling of a multi-season box never reached the season test
    // at all — while the scene spelling "S01-S04" strips clean and does. Same statement,
    // two spellings, two outcomes.
    //
    // The high end is recorded as the season, which is what the `S01-S04` path already
    // does (its `SEASON_RE` matches both ends and the last one wins). Callers that must
    // not read a range as a single season ask `releaseSeasonSpan`, and this pattern is
    // deliberately the same one that function uses, so the two cannot drift apart.
    .replace(/\bseasons?\s*(\d{1,2})\s*[-–]\s*(\d{1,2})\b/gi, (_, lo, hi) => {
      season = Math.max(Number(lo), Number(hi))
      return ' '
    })
    .replace(/\b(?:seasons?|saisons?|stagion[ei]|temporadas?|staffeln?)\s*(\d{1,2})((?:\s*(?:&|and|et|\+)\s*(?:(?:S|seasons?|saisons?|stagion[ei]|temporadas?|staffeln?)\s*)?\d{1,2})+)\b/gi, (_, first, rest) => {
      const nums = [Number(first), ...[...rest.matchAll(/\d{1,2}/g)].map((m) => Number(m[0]))].filter((n) => Number.isFinite(n) && n > 0)
      if (nums.length >= 2) season = Math.max(...nums)
      return ' '
    })
    .replace(/第?\s*(\d{1,2})\s*[-–~～]\s*(\d{1,2})\s*[季期]/gu, (_, lo, hi) => {
      const a = Number(lo); const b = Number(hi)
      if (a > 0 && b > a) season = b
      return ' '
    })
    // "Season 2.5" / "2.5th Season": AniList half-seasons that fansubs ship as S03.
    // Must run before `SEASON_RE`, which would otherwise take "Season 2" and leave ".5".
    .replace(/\bseasons?\s*(\d{1,2})\s*\.\s*5\b/gi, (_, n) => {
      const v = Number(n) + 1
      if (Number.isFinite(v) && v > 1) season = v
      return ' '
    })
    .replace(/\b(\d{1,2})\s*\.\s*5(?:st|nd|rd|th)?\s*season\b/gi, (_, n) => {
      const v = Number(n) + 1
      if (Number.isFinite(v) && v > 1) season = v
      return ' '
    })
    .replace(SEASON_RE, (_, a, b, c) => {
      const n = Number(a || b || c)
      if (Number.isFinite(n) && n > 0) season = n
      return ' '
    })
    .replace(FOREIGN_SEASON_RE, (_, n) => {
      const v = Number(n)
      if (Number.isFinite(v) && v > 0) season = season || v
      return ' '
    })
    .replace(/\s+/g, ' ')
    .trim()

  const roman = body.match(romanRe)
  if (roman?.[1]) {
    const n = ROMAN_TO_INT[String(roman[1]).toLowerCase()]
    if (n) {
      season = season || n
      body = body.replace(romanRe, '').replace(/\s+/g, ' ').trim()
    }
  }
  const result = { body, season }
  if (!TITLE_CACHE_OFF && text.length <= 2048) {
    if (cache.size >= TITLE_CACHE_MAX) cache.clear()
    cache.set(text, { ...result })
  }
  return result
}

/**
 * True when a stem already states which season it is, in any of the forms our own stem
 * builders emit. Appending another season marker to one of these produces a string no
 * release carries — "mushokutensei s2p2 Season 2", "mushoku tensei ii S2".
 *
 * The glued scene form (`s2p2`) needs its own test: `stripSeasonWords` looks for `\bs2\b`
 * and the trailing `p2` denies it the word boundary, so the season is invisible to it.
 * @param {string} stem
 */
export function declaresSeasonAlready (stem) {
  const s = String(stem || '').trim()
  if (!s) return false
  const worded = stripSeasonWords(s).season
  if (Number.isFinite(worded) && worded > 0) return true
  // Scene-glued season/part token: "s2", "s02p2", "s2p2" as a whole word.
  if (/(?:^|\s)s\d{1,2}(?:\s*p\d{1,2})?(?=\s|$)/i.test(s)) return true
  const part = partSplitNumber(s)
  return Number.isFinite(part) && part > 1
}

/**
 * A stem whose last word is a structural marker left without its number — "… Jobless
 * Reincarnation Season", "… Part". Produced when a stem builder trims the digits off a
 * title like "… Season 2 (2024)". Useless as a query and, once season forms are appended
 * to it, the source of strings like "… Reincarnation season 2nd Season".
 * @param {string} stem
 */
export function isDanglingStructuralStem (stem) {
  const s = String(stem || '').trim()
  // Only a *trailing* marker can be dangling, and only when nothing numbers it.
  // "Ishura 2nd Season" and "Attack on Titan Final Season" are real titles; it is
  // "Jobless Reincarnation Season" — an ordinary word then a bare marker — that is not.
  const m = /(\S+)\s+(?:season|part|cour|saison|stagione|temporada|staffel)\s*$/i.exec(s)
  if (!m) return false
  return !/^(?:\d+(?:st|nd|rd|th)?|first|second|third|fourth|fifth|sixth|final|last|new)$/i.test(m[1])
}

/**
 * How many `!` / `?` a title ends with, ignoring trailing space and closing brackets.
 *
 * Only these two marks: `.`, `~` and `-` are ordinary punctuation in release names and
 * counting them would fire on almost everything.
 * @param {string} title
 * @returns {number}
 */
export function trailingMarkRun (title) {
  const m = /([!?]+)\s*$/.exec(String(title || '').trim())
  return m ? m[1].length : 0
}

/**
 * Does the release name a *different* entry of a franchise that numbers its seasons with
 * repeated punctuation?
 *
 * `Hataraku Maou-sama!` and `Hataraku Maou-sama!!` are seasons 1 and 2, and the marks are
 * the only thing telling them apart. Punctuation is folded away before matching — which is
 * load-bearing, because Nyaa spells these titles every possible way — so season 1 matched
 * a season 2 target and AutoGrab picked Chihiro's 2013 season 1 Blu-ray for it.
 *
 * Deliberately one-directional and conservative:
 *   - a release with **no** marks is never rejected. Most releases drop the punctuation
 *     entirely, and treating "absent" as "different" would reject the correct release far
 *     more often than the wrong one;
 *   - the comparison is only against target titles with the *same* folded stem, so
 *     "The Devil Is a Part-Timer!" in the same list is irrelevant to a romaji release;
 *   - at least one of those same-stem titles must itself carry marks, so this cannot fire
 *     on a franchise that does not use the convention.
 *
 * @param {string} releaseTitle the parsed anime title, not the whole release name
 * @param {string[]} targetTitles the show's match forms
 * @returns {boolean} true when the release is a different entry
 */
export function punctuationSeasonMismatch (releaseTitle, targetTitles) {
  const relMarks = trailingMarkRun(releaseTitle)
  // Says nothing → tells us nothing.
  if (!relMarks) return false
  const relFold = foldAlnum(releaseTitle)
  if (!relFold) return false
  /** @type {Set<number>} */
  const sameStem = new Set()
  for (const t of targetTitles || []) {
    if (foldAlnum(t) === relFold) sameStem.add(trailingMarkRun(t))
  }
  if (!sameStem.size) return false
  if (sameStem.has(relMarks)) return false
  // The show must actually use the convention; a target spelled only without marks
  // cannot tell us that a marked release belongs to a different entry.
  return [...sameStem].some((n) => n > 0)
}

/**
 * Is the number the parser read as an episode actually part of the show's own name?
 *
 * Numbered film series are titled with a trailing entry number — "Break Blade 5",
 * "Kara no Kyoukai 3", "Gundam F91 II". Anitomy sees a bare trailing digit and reports it
 * as the episode, so a movie whose target episode is 1 gets a release parsed as episode 5
 * and is thrown out as `wrong_episode`. Observed on Break Blade 5, where it rejected both
 * copies of the correct film and left only a dead 0-seeder row that omitted the number.
 *
 * Decided entirely from the target's own titles, so there is no per-franchise list: if a
 * title we are searching for ends in exactly this number, and the release spells that
 * title out in full, the digit is name text and not an episode. Requiring the full
 * matched form is what keeps "Show 2 - 05" (title number *and* episode) working — there
 * the parsed episode is 5, which is not the title's trailing 2.
 *
 * @param {string} releaseTitle raw release name
 * @param {string[]} targetTitles the show's match forms
 * @param {number} episode the number anitomy reported
 * @returns {boolean}
 */
export function numberBelongsToTitle (releaseTitle, targetTitles, episode) {
  const n = Number(episode)
  if (!Number.isFinite(n) || n <= 0) return false
  // `3x3 Eyes`: the brand digit is not an episode index.
  if (compoundBrandDigitIsTitleIdentity(releaseTitle, targetTitles, n)) return true
  const hay = foldAlnum(releaseTitle)
  if (!hay) return false
  for (const t of targetTitles || []) {
    const title = String(t || '').trim()
    // The number has to be one of the title's own words — "Break Blade 5" or the 100 in
    // "Mob Psycho 100 REIGEN", not the 10 inside "…100". A trailing digit is the common
    // shape (numbered film series) but not the only one: a franchise number sitting in
    // the middle costs the parser the rest of the title as well, so it reads
    // "Mob Psycho 100 Reigen Shirarezaru …" as episode 100 of "Mob Psycho".
    //
    // Half-season labels (`Season 2.5`, expand's folded `2 5`, `DNAxCAT 2.5`) must not
    // claim the leading integer: otherwise an S02 release waives the season gate against
    // a 2.5→S03 target because "2" appears inside "2.5" / "2 5" on both sides.
    const withoutHalf = title
      .replace(new RegExp(`\\bseasons?\\s*${n}\\s*\\.\\s*5\\b`, 'gi'), ' ')
      .replace(new RegExp(`\\b${n}\\s*\\.\\s*5(?:st|nd|rd|th)?\\s*season\\b`, 'gi'), ' ')
      .replace(new RegExp(`(?:^|\\D)${n}\\s*\\.\\s*5(?=\\D|$)`, 'g'), ' ')
      .replace(new RegExp(`(?:^|\\D)${n}\\s+5(?=\\D|$)`, 'g'), ' ')
    // A code the title writes zero-padded to three or more digits (`Ultraviolet: Code 044`, `MS IGLOO: Mokushiroku 0079`, `Cyborg 009`)
    // is the number too; not a two-digit pad (`07-Ghost`), which is how an episode is written as well. A value below ten counts like
    // any other (version after 2026-11-13): `[TSHS-HnG] Cyborg 009 (1968)` was read as episode 9 of the 1968 series and refused for
    // every other episode (trace of the once-delivered downloads: 12 episodes with nothing). 25 catalogue entries carry such a code.
    const colonHead = /^(.*\p{L}{2,}.*?\s0*(\d+))\s*[:：]\s+\S/u.exec(title)
    const zeroPadColonHead = !!(colonHead && Number(colonHead[2]) === n &&
      !/\b(?:ep(?:isode)?|ova|oad|oav|sp(?:ecial)?|part|cour|vol(?:ume)?)\s*0*\d+\s*$/i.test(colonHead[1]) &&
      hay.includes(foldAlnum(colonHead[1])) && explicitEpisodeFromTitle(releaseTitle)?.episode !== n)
    if (!new RegExp(`(?:^|\\D)${n}(?:\\D|$)`).test(withoutHalf) &&
        !(new RegExp(`(?:^|\\D)0+${n}(?:\\D|$)`).test(withoutHalf) && (withoutHalf.match(new RegExp(`(?:^|\\D)(0+${n})(?:\\D|$)`))?.[1].length ?? 0) >= 3) &&
        !zeroPadColonHead) continue
    if (zeroPadColonHead) return true
    // And the release has to actually carry that whole form, number included. This is
    // what keeps "Show 2 - 05" (title number *and* episode) working: there the parsed
    // episode is 5, which is not a word of the title at all.
    if (hay.includes(foldAlnum(title))) return true
    // The head before a title's subtitle closing on the number (`Akuyaku Reijou Level 99` of `Akuyaku Reijou Level 99: Watashi wa Ura
    // Boss ...`), spelled whole with a word before the number: the release names the work by that head, number included. Not when the
    // release states that number as its episode besides (`Danganronpa 3 - Despair Arc - 03` of `Danganronpa 3: ...`: episode 3 of the
    // head's work, which the name check decides as before; batch-5 gate hunt9_prefix).
    const head = /^(.*\p{L}{2,}.*?\s(\d+))\s*[:：]\s+\S/u.exec(title)
    if (head && Number(head[2]) === n && hay.includes(foldAlnum(head[1])) && explicitEpisodeFromTitle(releaseTitle)?.episode !== n) return true
    // Extras marker drift: AniList `Teekyuu 7 Specials` vs fansub `Teekyuu 7 - OVA`.
    // After dropping the format word both sides still have to spell the same head+digit.
    const titleNoFmt = withoutHalf.replace(/\s+(?:OVAs?|OADs?|OAVs?|Specials?|SPs?)\s*$/i, '').trim()
    if (titleNoFmt && titleNoFmt !== withoutHalf.trim()) {
      if (!new RegExp(`(?:^|\\D)${n}(?:\\D|$)`).test(titleNoFmt)) continue
      const releaseNoFmt = String(releaseTitle || '').replace(
        /\b(?:OVAs?|OADs?|OAVs?|Specials?|SPs?)\b/gi,
        ' '
      )
      if (foldAlnum(releaseNoFmt).includes(foldAlnum(titleNoFmt))) return true
    }
  }
  return false
}

/**
 * Cour/Part split number from a title blob (Part 2 / Cour 2), or null.
 * @param {string} title
 * @returns {number | null}
 */
export function partSplitNumber (title) {
  const m = String(title || '').match(/\b(?:part|cour)\s*(\d+)\b/i)
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) && n > 0 ? n : null
}

const PART_ROMAN = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10
}
const ORDINAL_WORDS = { first: '1st', second: '2nd', third: '3rd', fourth: '4th', fifth: '5th', sixth: '6th', seventh: '7th', eighth: '8th', ninth: '9th', tenth: '10th' }
const NUMBER_WORDS = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' }

/**
 * A season spelled in words written in digits: `Second Season` -> `2nd Season`, `Season Two` -> `Season 2`, so `SEASON_RE`
 * (`stripSeasonWords`) reads it the way it reads `2nd Season` / `Season 2` / `S2`. Only next to the word "season": `Second
 * Raid` and `Lupin the Third` stay names.
 * @param {string} title
 * @returns {string}
 */
export function seasonWordsInDigits (title) {
  return String(title || '')
    .replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)(\s+season)\b/gi, (_, w, s) => ORDINAL_WORDS[w.toLowerCase()] + s)
    .replace(/\b(season\s+)(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, (_, s, w) => s + NUMBER_WORDS[w.toLowerCase()])
}

/**
 * Part/Cour index stated on a title, Arabic or Roman (`Part I` / `Part 3`).
 * Null when absent — `Lupin III` alone is the franchise name, not Part 3.
 * @param {string} title
 * @returns {number | null}
 */
function statedPartNumber (title) {
  const arabic = partSplitNumber(title)
  if (arabic != null) return arabic
  const m = String(title || '').match(/\b(?:part|cour)\s*(x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/i)
  if (!m) return null
  const n = PART_ROMAN[String(m[1]).toLowerCase()]
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Language keys whose titles releases actually use. Everything else is a translation. */
const SEARCHABLE_TITLE_LANGS = /^(?:x-jat|en|ja-latn)/i

/**
 * Folded keys of every ani.zip title in a language releases never use.
 *
 * AniList `synonyms` is an untagged bag that mixes scene nicknames with translations
 * into a dozen languages. ani.zip carries the same strings keyed by language, so it can
 * say which of them are translations — no word lists, no guessing at diacritics.
 * @param {any} mappings
 * @returns {Set<string>}
 */
export function localeTitleKeys (mappings) {
  /** @type {Set<string>} */
  const out = new Set()
  const titles = mappings?.titles
  if (!titles || typeof titles !== 'object') return out
  for (const [lang, value] of Object.entries(titles)) {
    if (SEARCHABLE_TITLE_LANGS.test(lang)) continue
    const key = foldAlnum(String(value || ''))
    if (key && key.length >= 4) out.add(key)
  }
  return out
}

/**
 * A title written in a language releases are never named in.
 *
 * Nyaa's English-translated category is what this app searches, so a Spanish or Polish
 * spelling can only ever cost query budget. Two independent signals: ani.zip says the
 * string is a translation, or it carries letters outside ASCII — AniList romaji and
 * English are plain ASCII, so accents mean a localisation.
 * @param {string} title
 * @param {Set<string>} [knownLocaleKeys]
 */
export function isNonSearchableLocaleTitle (title, knownLocaleKeys) {
  const s = String(title || '').trim()
  if (!s) return false
  if (knownLocaleKeys?.has(foldAlnum(s))) return true
  // Non-ASCII *letters* only. Symbols are not a language: C³, Ranma ½ and
  // SPY×FAMILY are real names, while ó/ã/ł/ì mean the string was localised.
  return /\p{L}/u.test(s.replace(/[\u0000-\u007F]/g, ''))
}

/**
 * The show's names in their original script, for matching only.
 *
 * The counterpart to `titlesFromAniMappings`, which keeps the latin spellings a query can
 * use and drops everything else. This keeps exactly what that one throws away, because a
 * row named `[GM-Team][国漫][镇魂街 第2季 …]` has no latin name to match on and is otherwise
 * indistinguishable from noise.
 *
 * @param {any} media AniList media
 * @param {any} [mappings] ani.zip mappings
 * @returns {string[]}
 */
export function nativeTitlesFor (media, mappings, episode) {
  /** @type {string[]} */
  const out = []
  /** @param {unknown} t */
  const push = (t) => {
    const s = String(t || '').trim()
    if (!s || !CJK_RE.test(s)) return
    if (!out.includes(s)) out.push(s)
  }
  push(media?.title?.native)
  // AniList files the Chinese name of a donghua under `synonyms` as often as under
  // `native`, and ani.zip carries a `ja` / `zh` key the latin collector discards.
  for (const s of media?.synonyms || []) push(s)
  const mapped = mappings?.titles
  if (mapped && typeof mapped === 'object') {
    for (const v of Object.values(mapped)) {
      if (Array.isArray(v)) for (const x of v) push(x)
      else push(v)
    }
  }
  // A native title ending in a season mark (`无上神帝 第二季`, `镇魂街 第2季`, `… 第二期`) also stands in its bare form: Chinese releases
  // of a later season name the work without the mark (`[国漫]无上神帝第216集`), as the latin titles get their season forms. The season
  // itself stays the target's (its season hint). Where a related work is named by that bare form itself (the first season `无上神帝`,
  // 64 episodes), a release of the bare name may be that work's: the bare form counts only for an episode past that work's count
  // (`episode`: the target's own number; without one it is not added), so no first-season copy is read as a second-season episode
  // (weekend item p5-5-12-bare-native-title).
  for (const title of [...out]) {
    const bare = title.replace(NATIVE_SEASON_MARK, '').trim()
    if (bare === title || bare.length < 2 || out.includes(bare)) continue
    const holders = (media?.relations?.edges || []).map((edge) => edge?.node).filter((node) => node && node.id !== media?.id &&
      [node.title?.native, ...(node.synonyms || [])].some((name) => String(name || '').trim() === bare))
    if (!holders.length) { push(bare); continue }
    const past = Number(episode) > 0 && holders.every((node) => Number(node.episodes) > 0 && Number(episode) > Number(node.episodes))
    if (past) push(bare)
  }
  return out
}

/** A season mark closing a native title: `第二季`, `第2季`, `第二期`, `第 3 部` (first-season `第一季` too). */
const NATIVE_SEASON_MARK = /\s*第\s*[一二三四五六七八九十百\d]+\s*[季期部]\s*$/u

export function titlesFromAniMappings (mappings) {
  const titles = mappings?.titles
  if (!titles || typeof titles !== 'object') return []
  /** @type {string[]} */
  const preferredKeys = ['x-jat', 'en', 'en-us', 'en-gb', 'ja-latn']
  const seen = new Set()
  /** @param {unknown} t @param {string[]} bucket */
  const push = (t, bucket) => {
    const s = String(t || '').trim()
    if (!isLatinSearchable(s)) return
    const key = foldAlnum(s)
    if (!key || key.length < 4) return
    if (seen.has(key)) {
      const idx = bucket.findIndex((x) => foldAlnum(x) === key)
      if (idx >= 0 && preferHyphenatedBrand(s, bucket[idx])) bucket[idx] = s
      else if (idx >= 0 && preferGluedHepburn(s, bucket[idx])) bucket[idx] = s
      return
    }
    seen.add(key)
    bucket.push(s)
  }
  /** @type {string[]} */
  const preferred = []
  /** @type {string[]} */
  const other = []
  for (const k of preferredKeys) {
    if (titles[k]) push(titles[k], preferred)
  }
  for (const [k, v] of Object.entries(titles)) {
    if (preferredKeys.includes(k)) continue
    // Digit-hyphen brands often live only under `ja` (`009-1`) while x-jat drops the
    // hyphen (`0091`) and fails isLatinSearchable — keep the hyphenated form.
    if (/^ja$/i.test(k) && /^\d{2,4}-\d{1,2}$/.test(String(v || '').trim())) {
      push(v, preferred)
      continue
    }
    // Skip CJK / Arabic / Cyrillic locale keys — including latin romanizations
    // (e.g. Korean "Sin-ui Tap") that almost never appear on Nyaa.
    if (/^(ja|ko|zh|th|ar|ru|x-kot|x-zht)/i.test(k)) continue
    // Skip other localized European translations for search — they produce
    // useless Nyaa stems (e.g. "kuldetes", "misiunea" for Mission: Yozakura Family).
    if (/^(cs|sk|pl|hu|ro|es|pt|fr|de|it|nl|sv|no|da|fi|tr|uk|bg|hr|sr|sl|el|he|id|vi|ms|lt|lv|et)/i.test(k)) continue
    push(v, other)
  }
  // Prefer readable scene titles over cryptic single-token nicknames (e.g. "nigoriri"
  // / "kanokari s3" before "Rent-a-Girlfriend"), then shorter stems within each tier.
  const byLen = (a, b) => {
    const aCryptic = isCrypticSearchNick(a)
    const bCryptic = isCrypticSearchNick(b)
    if (aCryptic !== bCryptic) return aCryptic ? 1 : -1
    return a.length - b.length || a.localeCompare(b)
  }
  return [...preferred.sort(byLen), ...other.sort(byLen)]
}

/**
 * Alternate forms: full title, without (TV), primary before subtitle separator,
 * and distinctive short tails (Dodge Danko, 100-nin no Kanojo).
 * @param {string} title
 * @returns {string[]}
 */
export function titleStems (title) {
  const raw = String(title || '').trim()
  if (!raw) return []
  const noTv = stripEpisodeLabelInfix(stripTvMarker(raw))

  /** @type {string[]} */
  const ordered = []
  const seen = new Set()
  const push = (t) => {
    const s = String(t || '').trim()
    if (!s || seen.has(s)) return
    seen.add(s)
    ordered.push(s)
  }

  // Prefer pre-colon / pre-comma head first — Nyaa AND-search fails on full AL romaji
  const parts = (noTv || raw).split(SUBTITLE_SPLIT_RE).map((p) => p.trim()).filter(Boolean)
  let usedHead = false
  if (parts.length >= 2) {
    const head = parts[0]
    const rest = parts.slice(1).join(' ')
    if (head.length >= 6 && rest.length >= 4 && isLatinSearchable(head)) {
      // Enrich short heads with the start of the subtitle (Grow Up Show + Himawari…)
      const allRest = rest.split(/\s+/).filter(Boolean)
      // Avoid mid-phrase cuts ("Let's Meet at" ← Sea); extend past trailing
      // prepositions and short JP particles ("Itsuka Ano Umi" ← de).
      let restWords = allRest.slice(0, 3)
      while (
        restWords.length >= 3 &&
        restWords.length < allRest.length &&
        /^(?:the|a|an|of|and|or|to|for|in|on|at|by|as|with|from|de|no|wo|o|ga|ni|wa|to)$/i.test(
          restWords[restWords.length - 1] || ''
        )
      ) {
        restWords = allRest.slice(0, restWords.length + 1)
      }
      // Finish an English noun phrase after `of the/a/an`: the 3-word window plus the
      // article-extend above stops at the first noun (`… Legend of the Hungry`), dropping
      // the distinctive second noun scene indexes on (`Hungry Wolf`, `Demon Womb`).
      if (
        restWords.length >= 4 &&
        restWords.length < allRest.length &&
        /^(?:the|a|an)$/i.test(restWords[restWords.length - 2] || '') &&
        /^(?:of)$/i.test(restWords[restWords.length - 3] || '') &&
        (allRest[restWords.length] || '').length >= 3 &&
        !/^(?:the|a|an|of|and|or|to|for|in|on|at|by|as|with|from)$/i.test(
          allRest[restWords.length] || ''
        )
      ) {
        restWords = allRest.slice(0, restWords.length + 1)
      }
      // If the *next* leftover token is a short JP particle, keep it too.
      if (
        restWords.length < allRest.length &&
        /^(?:de|no|wo|o|ga|ni|wa|to)$/i.test(allRest[restWords.length] || '')
      ) {
        restWords = allRest.slice(0, restWords.length + 1)
      }
      // The 3-word window drops a trailing sci-fi brand year ("… Yamato 2199" → "… Yamato"),
      // which both loses the entry's identity and lets the parent franchise claim its rows.
      const brandYearTail = allRest[allRest.length - 1]
      if (
        brandYearTail &&
        isTitleIdentityNumberToken(brandYearTail) &&
        !restWords.some((w) => foldAlnum(w) === foldAlnum(brandYearTail))
      ) {
        restWords = [...restWords, brandYearTail]
      }
      let enrichedPushed = false
      if (restWords.length && restWords.some((w) => w.length >= 4)) {
        const enriched = `${head} ${restWords.join(' ')}`.trim()
        if (isLatinSearchable(enriched)) {
          push(enriched)
          enrichedPushed = true
        }
        // First subtitle segment alone (`Gotchanime` out of `Gotchard…: Gotchanime -
        // Furasu Koukou…`). Scene groups often translate the long JP tail while keeping
        // the coined brand token; the 3-word enriched stem then fails containment.
        const firstSeg = parts[1]
        if (
          firstSeg &&
          !/\s/.test(firstSeg) &&
          foldAlnum(firstSeg).length >= 4 &&
          foldAlnum(firstSeg).length <= 16 &&
          !restWords.every((w) => foldAlnum(w) === foldAlnum(firstSeg))
        ) {
          const headPlusBrand = `${head} ${firstSeg}`.trim()
          if (isLatinSearchable(headPlusBrand)) push(headPlusBrand)
        }
        // Keep trailing dash-arc labels ("… - SOTSU") that are their own subtitle
        // segment — not the last word of a long comma subtitle (Eiyuuou, Bu wo…).
        const lastSeg = parts[parts.length - 1]
        const arcTail = allRest[allRest.length - 1]
        if (
          lastSeg &&
          !/\s/.test(lastSeg) &&
          allRest.length > 3 &&
          arcTail &&
          foldAlnum(lastSeg) === foldAlnum(arcTail) &&
          !restWords.some((w) => foldAlnum(w) === foldAlnum(arcTail)) &&
          foldAlnum(arcTail).length >= 3 &&
          foldAlnum(arcTail).length <= 12
        ) {
          const withArc = `${enriched} ${arcTail}`.trim()
          if (isLatinSearchable(withArc)) push(withArc)
        }
      }
      // A one-word head split off a comma/colon is a crumb, not a title: "Watashi,
      // Nouryoku wa…" yields bare "Watashi", which phrase-matches half of Nyaa. The
      // enriched stem above already covers everything the crumb would reach, and any
      // one-word title that genuinely stands alone (Steins;Gate) is in the official
      // title list anyway — this only drops the derived duplicate.
      if (!(enrichedPushed && !/\s/.test(head))) push(head)
      usedHead = true
    }
  }

  // Distinctive short tails only when there is no subtitle head
  // (otherwise tails like "Majutsushi Boukenroku" steal the primary stem)
  if (!usedHead) {
    for (const t of distinctiveTitleTails(noTv || raw)) push(t)
  } else {
    // Still pick embedded patterns like "100-nin no Kanojo" from the full line
    const nin = (noTv || raw).match(/\b(\d[\d,]*-nin\s+no\s+[A-Za-z][A-Za-z'-]*)\b/i)
    if (nin?.[1] && isLatinSearchable(nin[1])) push(nin[1])
  }

  push(raw)
  if (noTv) push(noTv)
  return ordered
}

/**
 * Short distinctive suffixes humans type into Nyaa (“Dodge Danko”, “100-nin no Kanojo”).
 * Only for long titles — never invent weak tails from English generics.
 * @param {string} title
 * @returns {string[]}
 */
export function distinctiveTitleTails (title) {
  const raw = String(title || '').trim()
  if (!raw) return []
  /** @type {string[]} */
  const out = []
  const seen = new Set()
  const push = (t) => {
    const s = String(t || '').trim()
    if (!s || !isLatinSearchable(s)) return
    const key = foldAlnum(s)
    if (!key || key.length < 8 || key.length > 28 || seen.has(key)) return
    seen.add(key)
    out.push(s)
  }

  const nin = raw.match(/\b(\d[\d,]*-nin\s+no\s+[A-Za-z][A-Za-z'-]*)\b/i)
  if (nin?.[1]) push(nin[1])

  const words = raw
    .replace(/[!?.,/\\[\](){}]/g, ' ')
    .split(/[\s_/]+/)
    .map((w) => w.trim())
    .filter(Boolean)

  // Single distinctive last token (yumemita) after a short / stylized brand prefix.
  // Morphology only: length, ALLCAPS / mixed-caps branding — never franchise name lists.
  // Multi-word lowercase titles ("Otome Kaijuu Caramelise") keep the full stem, not the last word.
  if (words.length >= 2 && words.length <= 3 && foldAlnum(raw).length >= 14) {
    let last = words[words.length - 1]
    if (/^(?:II|III|IV|V|VI|VII|VIII|IX|X|S?\d{1,2})$/i.test(last) && words.length >= 3) {
      last = words[words.length - 2]
    }
    const prefix = words.slice(0, words[words.length - 1] === last ? -1 : -2)
    const alnum = (w) => String(w || '').replace(/[^A-Za-z0-9]/g, '')
    /** Short tokens or stylized brands (BanG, AKB, LiSA). */
    const brandish = (w) => {
      const clean = alnum(w)
      if (!clean) return false
      if (clean.length <= 4) return true
      if (/^[A-Z0-9]{2,}$/.test(clean)) return true
      const letters = clean.replace(/[^A-Za-z]/g, '')
      if (letters.length < 3) return false
      const upper = [...letters].filter((c) => c >= 'A' && c <= 'Z').length
      return upper / letters.length >= 0.5
    }
    const shortPrefix = (w) => alnum(w).length <= 6
    const structuralLast = /^(?:season|special|movie|series|part|cour|ova|ona|adventure|high-?school|academy|princess|chronicles?|university|revolution|collection|generation|animation|paradise|memories|legends?|kingdom|theater|theatre|stories)$/i
    const shortHyphenCompound = /-/.test(last) && last.split('-').every((part) => alnum(part).length <= 6)
    if (
      last.length >= 8 &&
      prefix.length >= 1 &&
      prefix.length <= 2 &&
      prefix.some(brandish) &&
      prefix.every(shortPrefix) &&
      !structuralLast.test(last) &&
      !shortHyphenCompound
    ) {
      push(last)
    }
  }

  // Already short enough for Nyaa — don't invent a weaker 2-word tail
  if (foldAlnum(raw).length < 22) return out

  // Function words + structural tokens only (no franchise / genre denylists).
  const weak = new Set([
    'no', 'wa', 'wo', 'ga', 'o', 'to', 'ni', 'de', 'the', 'of', 'a', 'an', 'and', 'in',
    'season', 'part', 'cour', 'series', 'movie', 'special', 'ova', 'ona',
    'world', 'another', 'girl', 'girls', 'boy', 'boys', 'love', 'story'
  ])
  let w = [...words]
  // Strip trailing season markers (and the word "Season"/"Part" before a number)
  for (;;) {
    if (!w.length) break
    const last = w[w.length - 1]
    if (/^(?:II|III|IV|V|VI|VII|VIII|IX|X|S?\d{1,2})$/i.test(last)) {
      w = w.slice(0, -1)
      continue
    }
    if (/^(?:season|part|cour)$/i.test(last)) {
      w = w.slice(0, -1)
      continue
    }
    break
  }
  // 2-word tails only when a Japanese particle bridges the long prefix
  // (Honoo no Toukyuujo Dodge Danko). Blocks Re:Zero → "Isekai Seikatsu".
  if (w.length >= 5) {
    const before = w.slice(0, -2)
    const hasParticleBridge = before.some((x) => /^(?:no|wo|o|ga)$/i.test(x))
    if (hasParticleBridge) {
      const tail2 = w.slice(-2).join(' ')
      const parts = tail2.split(/\s+/)
      if (
        parts.length === 2 &&
        parts.every((p) => p.length >= 4) &&
        !parts.some((p) => weak.has(p.toLowerCase()))
      ) {
        push(tail2)
      }
    }
  }
  return out
}

/**
 * Fansub spelling drift for Nyaa search (Caramelise ↔ Carameliser).
 * @param {string} stem
 * @returns {string[]}
 */
export function searchSpellingVariants (stem) {
  const s = String(stem || '').trim()
  if (!s) return []
  /** @type {string[]} */
  const out = [s]
  const push = (v) => {
    const t = String(v || '').trim()
    if (t && t !== s && !out.includes(t)) out.push(t)
  }
  // Caramelise ↔ Carameliser (Nyaa). Do NOT rewrite paradise/precise/promise.
  if (
    /\b([a-z]{3,}[lnmc])ise\b/i.test(s) &&
    !/\b([a-z]{3,}[lnmc])iser\b/i.test(s) &&
    !/\b(?:paradise|precise|promise|premise|surmise|expertise)\b/i.test(s)
  ) {
    push(s.replace(/\b([a-z]{3,}[lnmc])ise\b/gi, '$1iser'))
  }
  if (/\b([a-z]{3,}[lnmc])iser\b/i.test(s)) {
    push(s.replace(/\b([a-z]{3,}[lnmc])iser\b/gi, '$1ise'))
  }
  if (/\b([a-z]{3,})ize\b/i.test(s)) {
    push(s.replace(/\b([a-z]{3,})ize\b/gi, '$1ise'))
  }
  // Robo ↔ Robot (Combattler V scene names; Japanese ロボ ↔ English Robot).
  if (/\bRobo\b/i.test(s) && !/\bRobot\b/i.test(s)) {
    push(s.replace(/\bRobo\b/gi, 'Robot'))
  }
  if (/\bRobot\b/i.test(s)) {
    push(s.replace(/\bRobot\b/gi, 'Robo'))
  }
  // Keep the alias allow-list narrow: a generic Second → II rewrite corrupts real names.
  if (/^(beast wars|strike the blood) second\b/i.test(s)) {
    push(s.replace(/^(beast wars|strike the blood) second\b/i, '$1 II'))
  }
  // Known release alias, not a general English pluralization rule.
  if (/^transformers legend of micron$/i.test(s)) {
    push('transformers legends of microns')
    push('transformers legends of the microns')
  }
  // Restore title decimals lost to foldPunctuation ("2 5 dimensional…" → "2.5 dimensional…")
  const spacedDec = /^(\d+)\s+(\d)\s+(.+)$/.exec(s)
  if (spacedDec) {
    push(`${spacedDec[1]}.${spacedDec[2]} ${spacedDec[3]}`)
  }
  for (const v of artisticMoraJoinVariants(s)) push(v)
  for (const v of romajiSyllableJoinVariants(s)) push(v)
  for (const v of romajiHyphenSplitVariants(s)) push(v)
  for (const v of romajiIroGlueVariants(s)) push(v)
  for (const v of romajiCompoundSpaceVariants(s)) push(v)
  // Hepburn mora glue: "Hyou-ka" / "hyou ka" → "hyouka" (Nyaa); not EX-ARM
  const MORA =
    /^(?:ka|ki|ku|ke|ko|sa|shi|su|se|so|ta|chi|tsu|te|to|na|ni|nu|ne|no|ha|hi|fu|he|ho|ma|mi|mu|me|mo|ya|yu|yo|ra|ri|ru|re|ro|wa|wo|n|ga|gi|gu|ge|go|za|ji|zu|ze|zo|da|de|do|ba|bi|bu|be|bo|pa|pi|pu|pe|po)$/i
  if (/^[A-Za-z]{2,6}-[a-z]{1,4}$/i.test(s)) {
    const [, a, b] = /^([A-Za-z]{2,6})-([a-z]{1,4})$/i.exec(s) || []
    if (a && b && MORA.test(b) && !/^[A-Z0-9]+$/.test(a)) push(a + b)
  }
  {
    const toks = s.split(/\s+/).filter(Boolean)
    if (
      toks.length === 2 &&
      MORA.test(toks[1]) &&
      foldAlnum(toks[0]).length >= 3 &&
      foldAlnum(toks[0]).length <= 6
    ) {
      push(`${toks[0]}${toks[1]}`)
    }
  }
  return out
}

/** Tails that order a work rather than name one — eliding onto them names nothing. */
const POSITIONAL_TAIL_RE =
  /^(?:zenpen|kouhen|chuuhen|kanketsu-?hen|joukan|gekan|part|cour|season|movie|film|ova|oav|ona|special|specials|episode|ep|final|complete|series|chapter|vol|volume|prologue|epilogue|extra|extras|omake)\b/i

/**
 * The form a release uses when AniList keeps the whole franchise chain in one title.
 *
 * AniList's canonical name walks the chain — "Soukyuu no Fafner: Dead Aggressor - THE
 * BEYOND" — while the scene names only its ends: "Soukyuu no Fafner: The Beyond". The
 * interior segment ("Dead Aggressor") is the entire difference, and it is enough to
 * defeat the matcher: the shared fold prefix is 15 characters where the franchise-head
 * rule wants 20, so the row is refused outright.
 *
 * Rebuilding head + tail restores the release's own spelling. It is *narrower* than the
 * title it derives from, not looser: "Soukyuu no Fafner THE BEYOND" refuses the unrelated
 * "Soukyuu no Fafner - Dead Aggressor - Exodus", which the full canonical title accepts
 * through that same prefix rule.
 *
 * Three guards keep it from manufacturing a title that names the wrong work:
 *  - a one-word head split off a comma is a crumb, not a franchise. "Kanojo,
 *    Okarishimasu" is one name, and a bare "Kanojo" head collapses the 2nd-Season and
 *    the base "Date Movie" entries onto the same string.
 *  - a positional tail orders a work instead of naming one. "Sailor Moon: Eternal -
 *    Kouhen" and "Sailor Moon: Cosmos - Kouhen" both elide to "Sailor Moon Kouhen".
 *  - a tail that merely restates the head adds nothing ("Etotama … - Etotama Pretty
 *    Gekijou").
 *
 * Added to the match set, never to `searchPriority` — so it cannot become a search *stem*
 * and cannot fan out into extra requests. It does still reach the OR-query builder, which
 * reads `target.titles`, and that is wanted here: the whole point is that this is the
 * spelling the release uses, so asking for it finds rows the canonical title never did.
 * The cost is bounded because it goes in as a quoted phrase rather than a bare stem, and
 * a phrase cannot degrade into the prefix search that produces a flood.
 *
 * Known limitation: this assumes the *tail* carries the distinguishing name and the
 * interior is a shared sub-brand, which is Fafner's shape. Where that is inverted — "Fire
 * Emblem Heroes - Book II - Chibi Playhouse" vs "- Holiday - Chibi Playhouse", where the
 * middle distinguishes and the tail is shared — two siblings elide onto one string. Both
 * of those are official-upload entries with no tracker rows to mis-assign, and a sweep of
 * 7149 catalogued entries found no variant colliding with any other entry's real title.
 *
 * @param {string} title
 * @returns {string[]}
 */
export function elidedSegmentTitles (title) {
  const raw = String(title || '').trim()
  if (!raw) return []
  const parts = raw.split(SUBTITLE_SPLIT_RE).map((p) => p.trim()).filter(Boolean)
  // Two segments are an ordinary "Show: Subtitle" — there is no interior to drop.
  if (parts.length < 3) return []
  const head = parts[0]
  const tail = parts[parts.length - 1]
  if (foldAlnum(head).length < 6 || !isLatinSearchable(head)) return []
  if (head.split(/\s+/).filter(Boolean).length < 2) return []
  const tailBody = String(stripSeasonWords(tail).body || tail).trim()
  if (foldAlnum(tailBody).length < 5) return []
  if (POSITIONAL_TAIL_RE.test(tailBody)) return []
  if (foldAlnum(tailBody).startsWith(foldAlnum(head))) return []
  const out = `${head} ${tail}`.trim()
  if (!out || foldAlnum(out) === foldAlnum(raw)) return []
  return [out]
}

// What may close a spaced run (`- 01 - 12`): the line's end, an extension, a tag, a bar before another name, a joiner, or copy words (`END`, `v2`, `BD`,
// `DC`, `(1080p)`). Any other text after it is the episode's title (`- 05 - 12 Days Later`, `- 05 - 12 (Days Later)`, `- 05 - 12
// DAYS LATER`, `- 05 - 12 'Days'`). A tilde never sets a title off, so only words close its run (`- 01 ~ 04 (GP Version)`); nor does
// an episode label before it (`Episodes 01 - 12 (Alias)`, `Ep 14 - 26 | Alias`): a bracket or a bar after a labelled run closes it.
const RUN_COPY = String.raw`(?:v\d+|end|fin|final|complete|full|batch|bd|bdrip|blu-?ray|dvd|dvdrip|web|web-?dl|webrip|hdtv|tv|dc|hd|sd|\d{3,4}p|\d{3,4}x\d{3,4}|4k|hevc|avc|av1|x26[45]|h\.?26[45]|aac|ac3|flac|opus|dual|multi|raw|eng|jpn|sub(?:bed|s)?|dub(?:bed)?|uncut|uncensored|remux|\d{1,2}bit|hi10p?)`
// A count of volumes or discs right before a number (`Vol 01-04`, `Vol. 2`, `Volumes 1~3`, `Disc 1-4`): it numbers discs, not episodes.
const VOLUME_COUNT_BEFORE = /\b(?:vol(?:ume)?s?|dis[ck]s?)\.?\s*$/i

/**
 * Whether a name states BD/DVD volumes or discs (`(Vol 01-04)`, `Vol.1-3`, `Disc 2`). A volume holds a disc's worth of episodes,
 * which varies from release to release, so such a name is a pack whose episodes only its files state.
 *
 * @param {string} title
 * @returns {boolean}
 */
export function statesVolumes (title) {
  return /\b(?:vol(?:ume)?s?|dis[ck]s?)\.?\s*0*\d{1,2}(?!\d)/i.test(String(title || ''))
}

// A word naming extras or films right before a run (`Specials 01-05`, `SP 1-6`, `OVA 01-03`, `Movies 1-19`, `NCOP 1-2`): it counts those.
const KIND_HEADED_RUN = /\b(?:specials?|sps?|ova[sv]?|oads?|onas?|movies?|films?|extras?|ex|bonus(?:es)?|omake|nc(?:op|ed)s?|pvs?|cms?|previews?|trailers?|recaps?)\.?\s*#?$/i

// A note inside a bracket on the episodes a part of the release is for or that it lacks, up to a run (`for 1-17`, `missing eps 1-12, 37-`).
const BRACKET_NOTE_RUN = /(?:\b(?:for|except|excluding|missing|without|minus|sans)|\bw\/o)\s+(?:(?:eps?|episodes?)\.?\s*)?(?:\d{1,4}\s*(?:[-~–—,&+]|to\b|and\b)\s*)*$/i
/** The text after the last bracket `line` opens and does not close (empty when every bracket is closed). */
function openBracketText (line) {
  const open = []
  for (let i = 0; i < line.length; i++) {
    if ('([【{'.includes(line[i])) open.push(i)
    else if (')]】}'.includes(line[i])) open.pop()
  }
  return open.length ? line.slice(open[open.length - 1] + 1) : ''
}

const SPACED_RUN_CLOSE = new RegExp(String.raw`^(?:\s*(?:$|\.[a-z0-9]{2,4}$|[[【)\]】}|]|[-–—~+&]|\(\s*${RUN_COPY}(?:[\s,.+-]+${RUN_COPY})*\s*\))|\s+${RUN_COPY}(?![\p{L}\d'’]))`, 'iu')

/**
 * The episode range a pack declares in its own name.
 *
 * Anitomy reads "- 01 ~ 12" as the single episode 1, so a complete-run batch looks like a
 * first-episode file to every caller downstream. The part gate then reads it as a prior
 * cour and refuses it for a later-part target, even though the batch plainly contains
 * that part. Counterpart to `releaseSeasonSpan`, for episodes.
 *
 * Either endpoint may carry a re-release version tag. A group that re-cut one episode of a
 * batch numbers the range from the version it shipped: `[JR-F]Dragonaut ~The Resonance~
 * 01v2 - 02` is episodes 1 and 2 in one 347 MiB torrent, twice the size of the same group's
 * standalone `- 01`. Without the `v` the range reader walks past `01v2` and the trailing
 * `- 02` reads as the only episode stated, so a batch that contains the wanted episode
 * looks like a single file of the wrong one.
 *
 * The `Ep` marker may carry a trailing dot, which is the same failure with a different
 * spelling. `Ep.01-02` glued reads as a pack downstream only because anitomy declines to
 * name an episode for it; add spaces — `… Haha Sange Ep.01 - 02` — and anitomy names
 * episode 1 while the dot stops the range reader dead, so the trailing `- 02` becomes the
 * only episode stated. The `Haha Sange` entry is two episodes and carries four sibling rows
 * spelling the identical batch as `Ep.01-02`, which is the whole difference.
 *
 * The dot binds to the marker rather than floating free, so a bare `.` before a digit is
 * still not a range start. Measured over every release title in the corpora: 1,593 strings
 * gain a span, all of them the `Ep.NN-NN` convention, and only three already had one —
 * `Ep.29-32 [Pack 08-10]` and `(ep.1-4of4)` both move off a tag that was never the episode
 * range and onto the one the release states.
 *
 * A numeral one of `ownTitles` closes on is the name's, not a range start: `White Album 2 - 07`
 * and `Attack No. 1 - 009` state one episode each; nor is a pair the name spells (`Ranma 1-2 2024 S01E01`
 * for `Ranma 1/2`).
 *
 * A spaced joiner whose second number opens words is an episode followed by its title, not a run: `- 05 - 12
 * Days Later`, `S01E05 - 12 Days Later`, and the `S06E01 - 114` absolute a season-numbered line appends. Over
 * every release name in the corpora each such span was wrong (`Kaguya-sama ... 2 - 12 END` included); a glued
 * run keeps its words (`16-20 Super Cut`, `176-178 Remastered`), and so does a marked end (`E06 - E10 Dual Audio`) or a
 * tag after it (`01 - 12 END`, `Full Batch`, `22 - 25 v2`, `21 - 24 DC`).
 *
 * @param {string} title
 * @param {string[]} [ownTitles] the target's own names
 * @returns {{ lo: number, hi: number } | null}
 */
export function releaseEpisodeSpan (title, ownTitles = []) {
  const t = String(title || '')
  if (!t) return null
  const numeralNames = ownTitles.map(foldAlnum).filter((key) => /\D\d{1,2}$/.test(key))
  const pairNames = ownTitles.map((name) => /^(.*\D)(\d{1,3})\s*[/~-]\s*(\d{1,3})(?!\d)/.exec(name)).filter(Boolean)
    .map((p) => ({ head: foldAlnum(p[1]), lo: Number(p[2]), hi: Number(p[3]) }))
  // Explicit season/episode ranges bind the first E to its season, unlike the
  // free-number grammar below. A range-ending codec/resolution is not an episode. The end may state its season again, the same one
  // (`Against.The.Sky.Supreme.(Ni.Tian.ZhiZun).S01E001-S01E253`); a run into another season (`S01E01-S02E05`) is no span of one.
  const seasonRun = /(?:^|[^A-Za-z0-9])(?:S(\d{1,2})E|\d{1,2}x)(\d{1,3})(?:v\d{1,2})?(?:[-–—~]E?|\s*[-–—~]\s*E|\s*[-–—~]\s*S(\d{1,2})E)(\d{1,3})(?:v\d{1,2})?(?=$|[^A-Za-z0-9])/i.exec(t)
  if (seasonRun && Number(seasonRun[2]) > 0 && Number(seasonRun[4]) > Number(seasonRun[2]) &&
      (seasonRun[3] == null || (seasonRun[1] != null && Number(seasonRun[3]) === Number(seasonRun[1])))) {
    return { lo: Number(seasonRun[2]), hi: Number(seasonRun[4]) }
  }
  // Joined multi-episode files with explicit episode label (`Ep03+Ep04`, `E01&E02`, `Eps_01&02`, `Episodes 1 & 2`):
  // unambiguous episode span because the pair carries an explicit episode marker, bounded to <=12 episodes.
  const markedJoinedRun = /(?:^|[[(\s_.-])(?:(?:ep\.?|e)(\d{1,4})(?:v\d{1,2})?\s*[+&]\s*(?:ep\.?|e)(\d{1,4})|(?:eps?|episodes?)\.?[\s._-]*(\d{1,4})(?:v\d{1,2})?\s*[+&]\s*(?:(?:eps?|e)\.?[\s._-]*)?(\d{1,4}))(?:v\d{1,2})?(?=$|[^A-Za-z0-9])/i.exec(t)
  if (markedJoinedRun) {
    const lo = Number(markedJoinedRun[1] || markedJoinedRun[3])
    const hi = Number(markedJoinedRun[2] || markedJoinedRun[4])
    if (lo >= 1 && hi > lo && hi - lo <= 12) return { lo, hi }
  }
  // R267-1: Dual-numbered seasonal(absolute) episode range (`Episodes 01(22) - 04(25)`):
  // both endpoints carry parenthetical absolute numbers whose difference equals the seasonal span (`25 - 22 === 4 - 1`).
  const dualParenRun = /(?:^|[^\p{L}\d])(?:(?:episodes?|eps?\.?)\s*)?0*(\d{1,3})\s*\(\s*0*(\d{1,4})\s*\)\s*[-–—~]\s*0*(\d{1,3})\s*\(\s*0*(\d{1,4})\s*\)(?!\d)/iu.exec(t)
  if (dualParenRun) {
    const e1 = Number(dualParenRun[1]), a1 = Number(dualParenRun[2])
    const e2 = Number(dualParenRun[3]), a2 = Number(dualParenRun[4])
    if (e1 >= 1 && e2 > e1 && a1 > e1 && a2 > a1 && (a2 - a1) === (e2 - e1)) {
      return { lo: e1, hi: e2 }
    }
  }
  // R346-3: Dot/separator-delimited explicit `E`/`EP`-prefixed ranges on both ends (`Show.E001-E485.(EFC)`, `Show.EP01-EP24.1080p`).
  const bothMarkedRun = /(?:^|[^A-Za-z0-9])(?:ep\.?|e)0*(\d{1,4})(?:v\d{1,2})?\s*[-–—~]\s*(?:ep\.?|e)0*(\d{1,4})(?:v\d{1,2})?(?=$|[^A-Za-z0-9])/i.exec(t)
  if (bothMarkedRun) {
    const lo = Number(bothMarkedRun[1])
    const hi = Number(bothMarkedRun[2])
    const tail = t.slice(bothMarkedRun.index + bothMarkedRun[0].length)
    if (lo >= 1 && hi > lo && !/^\.\d(?!\d{2,3}p\b)/i.test(tail)) return { lo, hi }
  }
  // CJK kanji episode range (`第01話-第52話`, `第1集~第24集`, `第01-52話`): unambiguous episode span.
  const cjkEpSpan = /第\s*0*(\d{1,4})\s*[話话集回]?\s*[-–—~～]\s*第?\s*0*(\d{1,4})\s*[話话集回]/u.exec(t)
  if (cjkEpSpan) {
    const lo = Number(cjkEpSpan[1])
    const hi = Number(cjkEpSpan[2])
    if (lo >= 0 && hi > lo) return { lo, hi }
  }
  // R450-1: Bracketed/parenthesized `[A of B]` / `(A of B)` batch count (`[50 of 50]`, `[12 of 24]`, `A >= 2`, `A <= B`):
  // means episodes `1..A` of a `B`-episode run (not single episode `A`).
  const ofTotalBatch = /[\[(]\s*0*([1-9]\d{0,3})\s+of\s+0*([1-9]\d{0,3})\s*[\])]/i.exec(t)
  if (ofTotalBatch) {
    const a = Number(ofTotalBatch[1])
    const b = Number(ofTotalBatch[2])
    if (a >= 2 && a <= b) return { lo: 1, hi: a }
  }
  const re = /(?:^|[[(\s_-])(?:(?:E|EP|Ep|ep)\.?|#)?\s?(\d{1,4})(?:v\d{1,2})?(\s*(?:~|-|–|—|to)\s*)((?:E|EP|Ep|ep)\.?|#)?\s?(\d{1,4})(?:v\d{1,2})?(?![\d.])/g
  let best = null
  let headed = null
  let m
  while ((m = re.exec(t)) !== null) {
    const lo = Number(m[1])
    const hi = Number(m[4])
    const tail = t.slice(m.index + m[0].length)
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) continue
    // A descending pair is a numbered *name* meeting the range's first endpoint, not a range:
    // `Kiratto Pri☆chan Season 3 - 01 - 07` reads as 3→1 here and `Hakushon Daimaou 2020 - 01
    // - 20` as 2020→1. Skipping the match would also consume the `01`, and the real range
    // starts there — the trailing `- 07` alone then looks like the only episode stated, and a
    // seven-episode batch reads as a single file of episode 7. Resume one character in so the
    // second number gets to be a range start in its own right.
    // So is a season's or part's count (`Show Season 1 - 15`, `Show Part 2 - 14`, the last of a list `Show Season 1 + 2 - 03`): it
    // numbers no episode; nor is an airing date (`[aired 03-05]`). Nor is a volume's or disc's (`(Vol 01-04) [BDRip]`, `Vol. 2 - 05`):
    // a BD volume holds as many episodes as its disc does, so only the torrent's files say which.
    const before = t.slice(0, m.index + m[0].indexOf(m[1]))
    // A glued run binds tighter than a spaced joiner: in `Batch 6 - 126-148` (`Show 5 - 61~64`) the second number opens the run
    // `126-148`, and the number before the spaced dash counts something else (a batch, a season, the name's own numeral).
    // Nor is a date's month and day (`2015-07-19`) a run.
    if ((/\s/.test(m[2]) && /^[-–—~]\d/.test(tail)) || /(?:19|20)\d{2}[-–.]$/.test(before)) {
      re.lastIndex = m.index + 1
      continue
    }
    // A spaced dash before a zero-padded number of another width than the one before it: the name's own numeral, then the episode
    // (`Soul Land 2 - Douluo Dalu 2 - 053`, coordinator #160: read as the run 2-53 and verified for episode 26 of 52). A run pads both
    // ends alike (`01 - 12`, `001-203`, `1 - 26`); an episode word heading it still makes it one (`Episodes 01 - 014`). Over build 275bddf2's
    // 29,134 names with such a dash, 2,907 read differently, each the name's numeral before an episode (`Log Horizon 2 - 03`, `Steins Gate 0 -
    // 01 ~ 23` now 1-23, not 0-1).
    const loText = m[1]
    const hiText = m[4]
    if (/\s/.test(m[2]) && !m[3] && /^0\d/.test(hiText) && loText.length !== hiText.length && !/\b(?:ep|eps|episodes?)\.?\s*$/i.test(before)) {
      re.lastIndex = m.index + 1
      continue
    }
    if (hi <= lo || /\b(?:seasons?|saison|stagione|temporada|staffel|part|cour|arcs?|aired|on\s?air)\s*$|\b(?:seasons?\s*|s)\d{1,2}\s*[+&,]\s*$/i.test(before) ||
      VOLUME_COUNT_BEFORE.test(before) ||
      numeralNames.some((key) => foldAlnum(before + m[1]).endsWith(key)) ||
      pairNames.some((p) => p.lo === lo && p.hi === hi && p.head && foldAlnum(before).endsWith(p.head)) ||
      (/\s/.test(m[2]) && !m[3] && !SPACED_RUN_CLOSE.test(tail) && !(/\b(?:ep|eps|episodes?)\.?\s*$/i.test(before) && /^\s*[([{|]/.test(tail)) &&
        (/[-–—]/.test(m[2]) || /^\s+\p{L}/u.test(tail)))) {
      re.lastIndex = m.index + 1
      continue
    }
    // A pair of years ("2020-2026") and a resolution pair are not an episode range.
    if (lo >= 1900 && hi >= 1900) continue
    if (/^\s*(?:p\b|i\b|x\d)/i.test(tail)) continue
    // A number with letters glued on is a word of the name or subtitle, not an episode:
    // `Show 06 - 20min Walk From ...` is episode 6 with a duration in its subtitle.
    // (A CJK counter glued on, `01-12話`, is the range's own episode word, and `1-4of4` states
    // the range's total; nor is a glued `TV` closing it, `[386-412TV]`, the run's own kind word.)
    if (/^(?:['’]s\b|(?![話话集回巻])\p{L})/u.test(tail) && !/^of\s*\d/i.test(tail) && !/^TV(?=$|[\])}\s_.-])/.test(tail)) continue
    // Nor is a pair opening the name before its words (`2-5 Jigen no Ririsa - 01`): the name's own numbers.
    if (!t.slice(0, m.index).replace(/^(?:\s*\[[^\]]*\])+/, '').trim() && /^\s+[A-Za-z]/.test(tail)) continue
    // Nor is a run a bracketed note says a part of the release is for, or what it lacks (`(+ MS VI for 1-17)`, `(missing eps 1-12,
    // 37-41)`): it names no run the release holds.
    if (BRACKET_NOTE_RUN.test(openBracketText(before))) continue
    // A run a kind word heads (`+ Specials 01-05`, `OVA 1-3`, `Movies 1-19`) numbers those extras: beside a run no such word heads
    // (`Show 09-10 + Specials 01-05`), the episodes' run is the other one. A name stating extras' runs alone keeps the widest of them.
    if (KIND_HEADED_RUN.test(before)) {
      if (!headed || hi - lo > headed.hi - headed.lo) headed = { lo, hi }
      continue
    }
    if (!best || hi - lo > best.hi - best.lo) best = { lo, hi }
  }
  if (best || headed) return best || headed
  // R351-2 / R488-2: Consecutive unmarked two-episode ampersand pair (`Show 09 & 10.mkv`, `Show - 01 & 02 [720p]`, `Show 1&2`),
  // evaluated after explicit dash ranges so packs like `Show 01 - 11 + [Group] 12 & 13` keep their primary `01 - 11` span.
  const ampPairRe = /(?:^|[[(\s_.-])0*(\d{1,3})(?:v\d{1,2})?\s*&\s*0*(\d{1,3})(?:v\d{1,2})?(?=$|\.(?:mkv|mp4|avi|ogm|m4v|webm|ts)\b|[\s\]\[()_])/gi
  let ampM
  while ((ampM = ampPairRe.exec(t)) !== null) {
    const lo = Number(ampM[1])
    const hi = Number(ampM[2])
    if (!(lo >= 1 && hi === lo + 1 && hi <= 999)) continue
    const before = t.slice(0, ampM.index + ampM[0].indexOf(ampM[1]))
    if (/(?:season|seasons|saison|saisons|stagione|stagioni|temporada|temporadas|staffel|staffeln|part|parts|cour|cours|vol\.?|volume|volumes|disc|discs|bd|dvd|ova|ovas|movie|movies|film|films|special|specials|series|s)(?:\s+\d{1,2}\s*,)*\s*$/i.test(before)) continue
    if (/\d\.$/.test(before) || /(?:19|20)\d{2}\s*[-–—]?\s*$/.test(before)) continue
    if (ownTitles.some((n) => new RegExp(`\\b0*${lo}\\s*&\\s*0*${hi}\\b`, 'i').test(String(n || '')))) continue
    return { lo, hi }
  }
  return null
}

/**
 * Collect prioritized latin titles for search + broader set for match.
 * Never includes native/CJK for search.
 * @param {{ title?: { romaji?: string | null, english?: string | null, userPreferred?: string | null, native?: string | null }, synonyms?: string[] } | null | undefined} media
 * @param {{ titleOverrides?: string[] }} [perShow]
 * @param {{ mappingTitles?: string[] }} [opts]
 * @returns {{
 *   searchPriority: string[],
 *   matchTitles: string[]
 * }}
 */
export function collectTitleSources (media, perShow = {}, opts = {}) {
  const overrides = [...new Set(
    [...(perShow.titleOverrides || [])]
      .map(String)
      .map((s) => s.trim())
      .filter(Boolean)
  )]
  const mappingTitles = (opts.mappingTitles || []).map(String).map((s) => s.trim()).filter(Boolean)
  const romaji = media?.title?.romaji ? String(media.title.romaji).trim() : ''
  const english = media?.title?.english ? String(media.title.english).trim() : ''
  const userPreferred = media?.title?.userPreferred ? String(media.title.userPreferred).trim() : ''
  const rawSynonyms = (media?.synonyms || []).map(String).map((s) => s.trim()).filter(Boolean)
  // AniList `synonyms` mixes scene nicknames with translations into a dozen languages.
  // Releases in the English-translated category this app searches are never named in
  // Spanish or Polish, so those spellings can only spend query budget. Dropped from the
  // *search* list only — they stay matchable, which costs nothing and risks nothing.
  const localeKeys = opts.localeTitleKeys instanceof Set ? opts.localeTitleKeys : undefined
  const synonyms = rawSynonyms.filter((t) => !isNonSearchableLocaleTitle(t, localeKeys))

  /** Search order: overrides → romaji → english → ani.zip en/x-jat → latin synonyms → userPreferred */
  /** @type {string[]} */
  const searchPriority = []
  const seen = new Set()

  function pushSearch (t) {
    const cleaned = stripCjkParentheticals(t) || t
    if (isUltraShortBrand(cleaned)) return // match-only; query builder needs longer stems
    if (!isLatinSearchable(cleaned)) return
    const key = foldAlnum(cleaned)
    if (!key || key.length < 3) return
    const idx = searchPriority.findIndex((x) => foldAlnum(x) === key)
    if (idx >= 0) {
      // Same letters: keep denser compound ("Gentoushou" over "Gentou Shou")
      if (preferDenserTitle(cleaned, searchPriority[idx])) searchPriority[idx] = cleaned
      else if (preferHyphenatedBrand(cleaned, searchPriority[idx])) searchPriority[idx] = cleaned
      else if (preferDashArcTitle(cleaned, searchPriority[idx])) searchPriority[idx] = cleaned
      else if (preferGluedHepburn(cleaned, searchPriority[idx])) searchPriority[idx] = cleaned
      return
    }
    seen.add(key)
    searchPriority.push(cleaned)
  }

  /** @param {string} t */
  const arcFranchiseHead = (t) => {
    const s = String(t || '')
    if (!/[?？:：]\s*\S/.test(s)) return ''
    return foldAlnum(s.split(/[?？:：]/)[0] || '')
  }
  const alArcHeads = [romaji, english]
    .map(arcFranchiseHead)
    .filter((h) => h.length >= 4)

  for (const t of overrides) pushSearch(t)
  // ani.zip en/x-jat before long AniList romaji (shorter scene stems for Nyaa),
  // except colon-arc mappings that share a franchise head with AL — those often use
  // alternate romanizations (Fuyuin vs Touin) while Erai indexes the AL English arc
  // ("Arknights - Perish in Frost").
  /** @type {string[]} */
  const metaMappings = []
  /** @type {string[]} */
  const deferredArcMappings = []
  for (const t of mappingTitles) {
    if (isMetaSearchStem(t)) {
      metaMappings.push(t)
      continue
    }
    const head = arcFranchiseHead(t)
    if (head && alArcHeads.includes(head)) deferredArcMappings.push(t)
    else pushSearch(t)
  }
  // Official English arc titles before romaji when present (Erai scene lines).
  // Detect via colon-arc + English function words only — never franchise-specific
  // content words (keeps Arknights "Perish in Frost" via "in", not a perish/frost list).
  const enArc =
    english &&
    /[?？:：]\s*\S/.test(english) &&
    /\b(?:the|of|in|and|a|an|to|for|with|from|into|your)\b/i.test(english)
  if (enArc) {
    pushSearch(english)
    pushSearch(romaji)
  } else {
    pushSearch(romaji)
    pushSearch(english)
  }
  for (const t of deferredArcMappings) pushSearch(t)
  for (const t of synonyms) pushSearch(t)
  pushSearch(userPreferred)
  for (const t of metaMappings) pushSearch(t)

  /** Match set: all latin sources (still no CJK — Nyaa releases are latin). */
  /** @type {Set<string>} */
  const matchTitles = new Set()
  /** The entry's own names. Never droppable: a release spelled exactly like one of
   * these IS this show, and losing one rejects every row the search found. */
  const authoritative = new Set()
  // **Unfiltered** synonyms here, unlike the search list. That asymmetry is the point:
  // locale spellings are dropped from queries because they only spend budget, but they
  // must stay matchable. The old reasoning — "a row only reaches the matcher because
  // some query returned it, so it already matched on its English part" — stopped holding
  // when the ID-addressed hosts arrived. Torrentio answers `kitsu:<id>` with whatever
  // exists for that exact show, no title involved, so its rows can be named only in
  // Italian or Polish. Filtering those spellings out here rejects releases we are already
  // holding, and the show reads as having nothing.
  for (const t of [...overrides, ...mappingTitles, romaji, english, ...rawSynonyms, userPreferred]) {
    const cleaned = stripCjkParentheticals(t)
    let kept = ''
    if (isLatinSearchable(cleaned)) kept = cleaned
    else if (isUltraShortBrand(cleaned)) kept = cleaned
    else if (isLatinSearchable(t)) kept = t
    else if (isUltraShortBrand(t)) kept = t
    if (!kept) continue
    matchTitles.add(kept)
    if (t === romaji || t === english || t === userPreferred || overrides.includes(t)) {
      authoritative.add(kept)
    }
  }
  // The spelling a release uses when AniList carries the whole franchise chain. Derived
  // from the entry's own names, so it is authoritative for the same reason they are —
  // and match-only, never pushed into `searchPriority`.
  for (const t of [romaji, english, userPreferred, ...overrides]) {
    for (const elided of elidedSegmentTitles(t)) {
      matchTitles.add(elided)
      authoritative.add(elided)
    }
    // R151-1: Colon-branded romaji titles embedding a parenthesized English gloss
    // (`Re:Zero kara Hajimeru Kyuukei Jikan (Break Time) 2nd Season` → `Re:Zero Break Time 2nd Season`):
    // release groups shorten the Japanese bridge phrase directly to `<Brand> <Gloss> <Suffix>`.
    const pg = /^([A-Za-z0-9]+:[A-Za-z0-9]+)\s+[A-Za-z][A-Za-z0-9\s'-]{4,}\(\s*([A-Za-z][A-Za-z0-9 '-]{3,30})\s*\)(\s+.+)?$/.exec(String(t || '').trim())
    if (pg) {
      const gloss = pg[2].trim()
      if (!/^(?:tv|ova|oad|ona|bd|dvd|movie|film|specials?|recap|part\s*\d+|season\s*\d+|\d{4})$/i.test(gloss)) {
        const collapsed = `${pg[1]} ${gloss}${pg[3] || ''}`.replace(/\s+/g, ' ').trim()
        if (collapsed.length >= 8) {
          pushSearch(collapsed)
          matchTitles.add(collapsed)
          authoritative.add(collapsed)
        }
      }
    }
  }
  // Drop locale glosses of ultra-short brands when a compact franchise alt exists.
  // Synonyms and third-party mappings only — those are the noisy sources. A truncated
  // mapping stem ("hatenkou") otherwise reads as the "compact franchise alt" and evicts
  // the romaji it was truncated from ("Hatenkou Yuugi"), leaving nothing to match on.
  const glossPool = [...matchTitles]
  for (const t of [...matchTitles]) {
    if (authoritative.has(t)) continue
    if (isTranslationExtensionStem(t, glossPool)) matchTitles.delete(t)
  }
  for (let i = searchPriority.length - 1; i >= 0; i--) {
    if (isTranslationExtensionStem(searchPriority[i], glossPool)) {
      searchPriority.splice(i, 1)
    }
  }

  // A short one-word gloss cannot be searched for. Nyaa prefix-matches a phrase's last
  // term, so a single-word phrase is *all* last term and silently degrades into a prefix
  // search: `"bridge"` returned 247 rows for `Fengyu Lang Qiao` and matched none of them.
  // Worse than useless — the 75-row cap is per query, so the flood evicts rows the precise
  // stems did find.
  //
  // Only a *synonym* / mapping gloss, and only when a real multi-word stem survives to do
  // the work. The entry's own names are never dropped (a show genuinely called `Bleach`
  // has nothing else), and neither is the sole remaining stem, since a flood still beats
  // no query at all.
  //
  // Match set too: leaving the word matchable used to be "free", but ani.zip's franchise
  // nickname for `Bakugan Battle Brawlers` is bare `Bakugan`, and that accepted every
  // other Bakugan entry (Battle Planet, New Vestroia) as if it were this show. Same shape
  // as a colon-head kept out of matchKeys in `expandOne` — the head finds rows; the entry
  // name is what accepts them.
  //
  // Both live under the same `hasMultiWordStem` guard on purpose: the drop is only safe
  // while something longer can still do the work, and the nickname is only *droppable*
  // because a multi-word authoritative name exists to be the head of — which is the same
  // condition, read from the other end.
  const hasMultiWordStem = searchPriority.some((t) => String(t || '').trim().split(/\s+/).length > 1)
  if (hasMultiWordStem) {
    for (let i = searchPriority.length - 1; i >= 0; i--) {
      const t = searchPriority[i]
      if (authoritative.has(t)) continue
      if (String(t || '').trim().split(/\s+/).length > 1) continue
      // Long single words ("Bakemonogatari") are specific enough that the prefix match
      // costs nothing; it is the short ones that swallow the feed.
      if (foldAlnum(t).length >= 10) continue
      searchPriority.splice(i, 1)
    }
    for (const t of [...matchTitles]) {
      if (authoritative.has(t)) continue
      const nickWords = String(t || '').trim().split(/\s+/).filter(Boolean)
      if (nickWords.length !== 1) continue
      const key = foldAlnum(t)
      if (!key || key.length >= 10) continue
      // Only the franchise-head shape: "Bakugan" ahead of "Bakugan Battle Brawlers".
      // Locale one-word glosses ("Bridge" for Fengyu Lang Qiao) are not prefixes of the
      // authoritative name and must stay matchable for id-addressed hosts.
      const isFranchiseNickname = [...authoritative].some((auth) => {
        const authWords = String(auth || '').trim().split(/\s+/).filter(Boolean)
        if (authWords.length < 2) return false
        return foldAlnum(authWords[0]) === key
      })
      if (isFranchiseNickname) matchTitles.delete(t)
    }
  }

  // Capcom's Western OVA catalogue title. AniList English is truncated to `Dark Warrior`
  // while every scene rip indexes `Night Warriors Darkstalkers' Revenge`.
  {
    const authFolds = [...matchTitles].map((t) => foldAlnum(t))
    if (
      authFolds.some((k) => k === 'darkwarrior' || k === 'makyuusenjou' || k === 'makyusenjou')
    ) {
      for (const a of [
        'Night Warriors',
        'Night Warriors Darkstalkers Revenge',
        'Darkstalkers Revenge'
      ]) {
        matchTitles.add(a)
        pushSearch(a)
      }
    }
  }

  return {
    searchPriority,
    matchTitles: [...matchTitles]
  }
}

/**
 * Expand one raw title into folded match keys + ranked search query stems.
 * Match keys keep bare forms for resolve; search stems omit bare season-1 when season > 1.
 * @param {string} raw
 * @param {{ seasonHint?: number }} [opts]
 * @returns {{ matchKeys: string[], queryStems: string[] }}
 */
/**
 * A long name followed by a short acronym-shaped tag: `Ghost in the Shell SAC`,
 * `Kabukichou Sherlock OVA`, `Kidou Senshi Gundam G40`, `Lie Yang Tiandao II`.
 *
 * AniList uses this shape for the same reason it uses a colon subtitle — to name one
 * entry inside a franchise. Genuine subtitles ("Stand Alone Complex", 18 chars) sit
 * past the 4-char ceiling; a title that is *only* an acronym (FLCL) has no long prefix
 * to split off. Both are untouched.
 */
const TRAILING_ENTRY_TAG_RE = /^(.{10,}?)\s+([A-Z0-9]{2,4})$/

function expandOne (rawInput, opts = {}) {
  // Drop the catalogue label before anything derives from the title, so it cannot reach
  // the query builder — `titleStems` alone is not enough, the folded whole title is also
  // a query candidate and it outranks the good stem. The original stays a match key
  // below, for the rare release that copies the AniList line verbatim.
  const original = String(rawInput || '').trim()
  const raw = stripEpisodeLabelInfix(original)
  const labelStripped = !!original && original !== raw
  /** @type {Set<string>} */
  const matchKeys = new Set()
  if (labelStripped) matchKeys.add(original)
  /** @type {string[]} */
  const queryStems = []
  const forcedSeason = Number(opts.seasonHint)
  const seasonKnown = Number.isFinite(forcedSeason) && forcedSeason > 1

  // The text before a colon is the franchise, not the entry: "Evangelion" out of
  // "Evangelion: 2.0 You Can (Not) Advance", "Ghost in the Shell" out of "…: Stand
  // Alone Complex". Widening the *query* with it is what finds scene releases that
  // drop the subtitle, but accepting a release on it alone makes every entry in a
  // franchise interchangeable — two Evangelion films resolved to the same TV episode
  // that way. Query-only: it never enters matchKeys.
  //
  // A comma is the same shape arriving by another door: `Welcome to Japan, Ms. Elf!
  // Mini Anime` contributed bare `Welcome to Japan` to the match bag, so the parent
  // series' episode 1 satisfied the Mini-Anime extras entry. Keep it query-only.
  //
  // A dash counts too, but only once the "Special Episode" label has been stripped: that
  // label is proof the tail names an entry inside the franchise, so "Dr. STONE" must stay
  // query-only or the main series matches the special — which is how the two ended up
  // resolving to the same torrent. A bare dash is not proof of anything on its own; plenty
  // of shows just have one in their name ("Miss Monochrome - The Animation"), and treating
  // those heads as franchise crumbs stops their own releases from matching.
  const rawHead = String(raw || '').split(
    labelStripped ? /[?？:：]|\s*,\s+|\s+[—–-]\s+/ : /[?？:：]|\s*,\s+/
  )
  const headKey = rawHead.length > 1 ? foldAlnum(rawHead[0] || '') : ''
  // Same problem, no colon needed: `stripTvMarker` (used inside `titleStems`) turns
  // "Ghost in the Shell TV" into a bare "Ghost in the Shell" stem — a real AniList
  // synonym, meant to disambiguate this TV entry from the franchise's films, that
  // instead became the one match key generic enough to also accept a same-named
  // *unrelated* release ("Ghost in the Shell 1995", a different production). "TV" is
  // marking an entry within the franchise, exactly like a colon subtitle does — strip
  // it for search, never for acceptance.
  const tvStripped = stripTvMarker(String(raw || ''))
  const tvStrippedKey = tvStripped !== String(raw || '').trim() ? foldAlnum(tvStripped) : ''
  // The *head* left when a short trailing entry tag is removed — "Ghost in the Shell"
  // out of "Ghost in the Shell SAC", "Kabukichou Sherlock" out of "… OVA". Same job as
  // `headKey` and `tvStrippedKey`: the head names the franchise, not this entry, so it
  // must not become a match key.
  //
  // It is the head that is head-only, never the tagged spelling itself. Vetoing the
  // tagged form instead emptied the match bag of every entry whose names *all* carry a
  // tag — 93 `… OVA` entries in the 2020+ non-TV corpus alone, plus `… II`, `… PV`,
  // `… CM`, `… EX` — so releases named exactly like the entry (`[Erai-raws] Kabukichou
  // Sherlock - OVA`) had nothing left to match against and audited as no_match. What
  // that veto was really protecting against is a release that *omits* the tag passing
  // as the entry; `entryTagOmitted` in `titlesLooselyMatch` is where that belongs,
  // because it is a property of the comparison, not of the bag.
  //
  // Pure digit tags are sci-fi brand years (Yamato 2199, Gundam 0079), not entry tags.
  const rawTagMatch = String(raw || '').trim().match(TRAILING_ENTRY_TAG_RE)
  const tagStrippedKey =
    rawTagMatch && foldAlnum(rawTagMatch[1]).length >= 10 && !/^\d+$/.test(rawTagMatch[2] || '')
      ? foldAlnum(rawTagMatch[1])
      : ''
  const isFranchiseHead = (s) => {
    const k = foldAlnum(s || '')
    if (!k) return false
    if (k === foldAlnum(raw || '')) return false
    if (headKey && k === headKey) return true
    if (tvStrippedKey && k === tvStrippedKey) return true
    if (tagStrippedKey && k === tagStrippedKey) return true
    return false
  }

  for (const stem of titleStems(raw)) {
    const cleanedStem = stripCjkParentheticals(stem) || stem
    if (isUltraShortBrand(cleanedStem)) {
      // Match-only: bare "K"/"X"/"F" accept HorribleSubs-style releases; never query.
      matchKeys.add(cleanedStem)
      matchKeys.add(foldAlnum(cleanedStem))
      continue
    }
    if (!isLatinSearchable(cleanedStem)) continue
    const headOnly = isFranchiseHead(cleanedStem)
    const { body, season } = stripSeasonWords(cleanedStem)
    const partOnly = partSplitNumber(cleanedStem) || partSplitNumber(raw)
    // Cour/Part 2+: the Part-stripped body ("oshiri tantei 7", "5 oku nen button") only
    // returns prior-cour / franchise rows that `releaseMatchesTargetTitles` rejects. Emitting
    // them as match keys or search stems is pure query_flood — keep Part/Cour-tagged forms.
    const partStrippedBare =
      Number.isFinite(partOnly) && partOnly > 1 && body ? foldAlnum(body) : ''
    const isPartStrippedBare = (v) => {
      if (!partStrippedBare) return false
      if ((partSplitNumber(v) || 0) > 1) return false
      return foldAlnum(stripSeasonWords(v).body || v) === partStrippedBare
    }
    const addMatch = (v) => {
      if (headOnly) return
      if (isPartStrippedBare(v)) return
      matchKeys.add(v)
    }
    addMatch(cleanedStem)

    const seasonNum = seasonKnown ? forcedSeason : (opts.seasonHint || season)
    if (body && isLatinSearchable(body)) addMatch(body)
    if (body && isUltraShortBrand(body)) addMatch(body)

    const punct = foldPunctuation(cleanedStem)
    const particle = foldParticles(cleanedStem)
    const compact = compactCompounds(cleanedStem)
    const bodyParticle = foldParticles(body || cleanedStem)
    const bodyCompact = compactCompounds(body || cleanedStem)
    const alnum = foldAlnum(cleanedStem)

    for (const v of [punct, particle, compact, bodyParticle, bodyCompact]) {
      if (v && v.length >= 4) addMatch(v)
    }
    // Single-token brands only — never add fully glued multi-word dumps ("oshinoko2ndseason")
    // as match/search titles; those starve Nyaa tokenization.
    if (alnum && alnum.length >= 4 && !/\s/.test(String(cleanedStem || ''))) addMatch(alnum)

    // Search stems: readable (spaced) forms — Nyaa tokenizes on spaces.
    // When season > 1, only emit S{n} / Roman stems so we don't also hit season-1 releases.
    const primary = (bodyParticle || particle || punct).trim()
    /** @param {string} q */
    const pushQuery = (q) => {
      // headOnly is deliberately NOT checked here. It exists to keep a bare colon-head
      // ("Evangelion" out of "Evangelion: 2.0…") out of matchKeys, so a sibling franchise
      // entry can't satisfy this target — verified empirically that this alone stops the
      // false accept. Also excluding the head from search, tried once for a flood-prone
      // franchise (Balala the Fairies — bare head returns every other Balala season and
      // zero hits for the entry itself), broke ordinary colon-subtitle shows that scene
      // groups release under exactly that short head (Rakudai Kenja no Gakuin Musou,
      // FMA Brotherhood): those need it as the PRIMARY query, not excluded. One boolean
      // can't serve recall and precision at once here — matchKeys already owns precision.
      if (isPartStrippedBare(q)) return
      for (const v of searchSpellingVariants(q)) {
        if (!v) continue
        // "… Jobless Reincarnation Season" with the number trimmed off is not a title
        // anyone released under; it only spends query budget and match time.
        // R511-2: Preserve literal catalog titles that genuinely end in "Season"/"Part" (`Prism Season`).
        if (isDanglingStructuralStem(v) && foldAlnum(v) !== foldAlnum(raw)) continue
        if (isPartStrippedBare(v)) continue
        // Single-token brands (Keijo) are under 6 chars after "!!!!!!!!" strip
        const toks = String(v).trim().split(/\s+/).filter(Boolean)
        const alnum = foldAlnum(v)
        if (v.length >= 6 || (toks.length === 1 && alnum.length >= 3)) queryStems.push(v)
      }
    }
    if (seasonNum && seasonNum > 1) {
      const base = (bodyParticle || particle || primary).trim()
      const ord = seasonOrdinalLabel(seasonNum)
      /** @param {string} stemBase */
      const pushSeasonForms = (stemBase) => {
        if (!stemBase || stemBase.length < 6) return
        // A base that already states its season must not be given another. Measured on
        // Mushoku Tensei II Part 2, this alone produced strings no release will ever use:
        // "mushokutensei s2p2 Season 2", "mushokutensei s2p2 2nd Season", "… s2p2 II",
        // "mushoku tensei ii S2". They cost match time and, worse, are extra chances to
        // match the wrong thing.
        if (declaresSeasonAlready(stemBase)) return
        // Erai / AL: "Title 2nd Season" — must be searchable, not only S2/II
        if (ord) {
          pushQuery(`${stemBase} ${ord} Season`)
          matchKeys.add(`${stemBase} ${ord} Season`)
          // Match-only alias; skip as a separate Nyaa stem (burns the 4-query budget)
          matchKeys.add(`${stemBase} Season ${seasonNum}`)
        } else {
          pushQuery(`${stemBase} Season ${seasonNum}`)
          matchKeys.add(`${stemBase} Season ${seasonNum}`)
        }
        // Scene / SubsPlease: S{n}
        pushQuery(`${stemBase} S${seasonNum}`)
        matchKeys.add(`${stemBase} S${seasonNum}`)
        const roman = INT_TO_ROMAN[seasonNum]
        if (roman) {
          matchKeys.add(`${stemBase} ${roman}`)
          // Always search Roman — Erai often indexes "II" not "2nd Season" (Gaikotsu).
          pushQuery(`${stemBase} ${roman}`)
        }
      }
      // Arc subtitle titles already isolate the season — Erai uses the arc body
      // without "2nd Season" / S{n}:
      // - colon/question arcs (Science Future / of the Dead)
      // - slash franchise arcs (Fate/kaleid …)
      // - season-coded tokens (2wei / zwei / 3rei / drei — Prisma Illya)
      // - dash-arc sequels (Higurashi: When They Cry - SOTSU)
      // - ALLCAPS arc tails (Noragami ARAGOTO)
      // - xx / ×× season marks (Kakegurui ××)
      const declaredSeason = stripSeasonWords(raw).season
      const partNum = partSplitNumber(raw)
      const seasonCodedArc = /\b(?:2wei|zwei|3rei|drei)\b/i.test(raw)
      const dashArcTok = String(raw).match(
        /\s[-–—]\s*([A-Za-z][A-Za-z0-9']{2,15})[!?.…]*\s*$/
      )?.[1]
      const dashArc = !!dashArcTok
      const xxSeasonMark = /\bxx\b/i.test(base) || /××/.test(String(raw || ''))
      // AL often writes named sequels as "Franchise ARCNANE" (Noragami ARAGOTO).
      const allCapsArcTok = String(raw)
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => t.replace(/[^A-Za-z]/g, ''))
        .find((t) => /^[A-Z]{4,12}$/.test(t) && !/^(?:SEASON|PART|COUR|MOVIE)$/i.test(t))
      const allCapsArc =
        !!allCapsArcTok &&
        foldAlnum(base).includes(foldAlnum(allCapsArcTok)) &&
        base.split(/\s+/).filter(Boolean).length >= 2
      const isColonArc =
        !declaredSeason &&
        (/[?？:：]\s*\S/.test(raw) ||
          /\/\s*\S/.test(raw) ||
          seasonCodedArc ||
          dashArc ||
          allCapsArc) &&
        base.split(/\s+/).filter(Boolean).length >= (allCapsArc ? 2 : 3) &&
        // Franchise-head stems from dash splits ("Bear" from "Bear - Punch!") must
        // still get S{n}; only the arc-bearing body stays bare for Erai.
        (!dashArcTok || foldAlnum(base).includes(foldAlnum(dashArcTok)))
      if (xxSeasonMark && !declaredSeason) {
        // "Kakegurui xx" → franchise season forms (Erai: Kakegurui 2nd Season)
        const xxBody = base.replace(/\bxx\b/gi, ' ').replace(/\s+/g, ' ').trim()
        if (xxBody && foldAlnum(xxBody).length >= 6) {
          pushQuery(`${xxBody} xx`)
          matchKeys.add(`${xxBody} xx`)
          pushSeasonForms(xxBody)
        } else {
          pushSeasonForms(base)
        }
      } else if (isColonArc) {
        pushQuery(base)
        matchKeys.add(base)
        // Distinctive short arc tails for long Fate/Prisma-style dumps
        if (seasonCodedArc) {
          const toks = base.split(/\s+/).filter(Boolean)
          if (toks.length >= 4) {
            const mid = toks.slice(-4).join(' ')
            if (foldAlnum(mid).length >= 12) pushQuery(mid)
          }
          const tail = toks.slice(-2).join(' ')
          if (/\b(?:2wei|zwei|3rei|drei)\b/i.test(tail) && foldAlnum(tail).length >= 8) {
            pushQuery(tail)
          }
        }
        // Colon + trailing season digit ("Kakegurui: Compulsive Gambler 2"):
        // Erai indexes franchise "Kakegurui 2nd Season", not the long English bare.
        const trailNum = base.match(/^(.+?)\s+(\d{1,2})$/)
        if (
          trailNum &&
          Number(trailNum[2]) === seasonNum &&
          foldAlnum(trailNum[1]).length >= 16
        ) {
          const head = String(raw).split(/[:：]/)[0].trim()
          const headBody = (stripSeasonWords(foldParticles(foldPunctuation(head))).body || head)
            .replace(/\s+/g, ' ')
            .trim()
          if (headBody && foldAlnum(headBody).length >= 6) pushSeasonForms(headBody)
        }
      } else {
        // "PSYCHO-PASS 2" already carries the season digit — keep bare for Erai and
        // fan season forms off the franchise head (avoid "psycho pass 2 S2").
        const trailNum = base.match(/^(.+?)\s+(\d{1,2})$/)
        const trailSeason =
          trailNum &&
          !declaredSeason &&
          Number(trailNum[2]) === seasonNum &&
          foldAlnum(trailNum[1]).length >= 6
            ? trailNum[1].trim()
            : ''
        if (trailSeason) {
          pushQuery(base)
          matchKeys.add(base)
          pushSeasonForms(trailSeason)
        } else {
          pushSeasonForms(base)
          if (bodyCompact && bodyCompact !== base) pushSeasonForms(bodyCompact)
        }
      }
      // Part/Cour 2+ on multi-token arc bodies (New World Part 2) — not franchise
      // heads ("Dr. Stone Season 3 Part 2" → body "dr stone").
      if (
        partNum != null &&
        partNum > 1 &&
        base &&
        base.split(/\s+/).filter(Boolean).length >= 2
      ) {
        pushQuery(`${base} Part ${partNum}`)
        pushQuery(`${base} Cour ${partNum}`)
        matchKeys.add(`${base} Part ${partNum}`)
        matchKeys.add(`${base} Cour ${partNum}`)
      }
    } else {
      if (primary) pushQuery(primary)
      if (bodyCompact && bodyCompact !== primary) pushQuery(bodyCompact)
      // Part/Cour 2+ without a season digit (Sugar Apple Fairy Tale Part 2).
      const partOnly = partSplitNumber(raw)
      const partBase = (bodyParticle || particle || primary).trim()
      if (
        partOnly != null &&
        partOnly > 1 &&
        partBase &&
        partBase.split(/\s+/).filter(Boolean).length >= 2
      ) {
        pushQuery(`${partBase} Part ${partOnly}`)
        pushQuery(`${partBase} Cour ${partOnly}`)
        matchKeys.add(`${partBase} Part ${partOnly}`)
        matchKeys.add(`${partBase} Cour ${partOnly}`)
      }
    }
  }

  // A season ordinal sitting *inside* the name — `Kuroko no Basket 2 NG-shuu` against nyaa's
  // `Kuroko no Basket 2nd Season NG-shuu`. Applied to the finished key set rather than at
  // each builder, because the shape can arrive from AniList, a synonym or a mapping title and
  // the rewrite is the same for all three. Match keys only for the forms this entry could
  // already reach; one query too, since the sibling with no rows at all needs the release's
  // own spelling stated to find anything.
  for (const key of [...matchKeys]) {
    for (const v of midTitleSeasonVariants(key)) matchKeys.add(v)
    for (const v of volumeNumberVariants(key)) matchKeys.add(v)
  }
  // One query, and only for a digit that reads as a sequel. Season 1 is almost never
  // written `1st Season`, and every extra phrase competes for the 75-row cap — so the other
  // spellings stay match-only, where they cost nothing but a comparison.
  for (const stem of [...queryStems]) {
    const [first] = midTitleSeasonVariants(stem)
    if (first && /\s[2-9]\s/.test(` ${stem} `) && !queryStems.includes(first)) queryStems.push(first)
  }

  // Filtered once at the exit rather than at each of the ~15 `matchKeys.add` sites: a
  // trailing bare "Season"/"Part" is never a title, whichever builder produced it —
  // except when the raw catalog title itself literally ends in that word (`Prism Season`, R511-2).
  const rawFold = foldAlnum(raw)
  return { matchKeys: [...matchKeys].filter((k) => !isDanglingStructuralStem(k) || foldAlnum(k) === rawFold), queryStems }
}

/**
 * Drop longer queries that only extend a shorter kept stem (same season tag).
 * Keeps "gaikotsu kishi sama S2" and drops "... tadaima isekai ... S2".
 * Does not let ultra-short heads ("grow up show") erase distinctive longer stems.
 * @param {string[]} queries
 * @param {{ namedArcTails?: Set<string>, franchiseHeadKeys?: Set<string> }} [opts]
 * @returns {string[]}
 */
function dropSupersetSearchQueries (queries, opts = {}) {
  const namedArcTails = opts.namedArcTails instanceof Set ? opts.namedArcTails : new Set()
  const byLen = [...queries].sort((a, b) => foldAlnum(a).length - foldAlnum(b).length)
  /** @type {string[]} */
  const kept = []
  /** Supersets removed above, kept for the franchise-head rescue below. */
  /** @type {string[]} */
  const dropped = []
  for (const q of byLen) {
    const { body } = stripSeasonWords(q)
    const bodyKey = foldAlnum(body || q)
    if (!bodyKey) continue
    const isSuperset = kept.some((k) => {
      const { body: kb } = stripSeasonWords(k)
      const kBody = foldAlnum(kb || k)
      if (!(bodyKey.startsWith(kBody) && bodyKey.length > kBody.length)) return false
      // Keep near-equal spelling variants (caramelise ↔ carameliser)
      if (bodyKey.length - kBody.length <= 3) return false
      // Cryptic nicks ("kokoroco") must not erase readable titles ("kokoro connect")
      if (isCrypticSearchNick(k) && !isCrypticSearchNick(q)) return false
      // Year-only extensions are intentional Nyaa stems ("Sorairo Utility 2025")
      if (hasYearSearchTag(q) && !hasYearSearchTag(k)) {
        const qNoYear = foldAlnum(String(body || q).replace(/\b(?:19|20)\d{2}\b/g, ''))
        if (qNoYear === kBody) return false
      }
      // Short/generic heads must not erase longer distinctive stems
      const shortToks = String(kb || k).trim().split(/\s+/).filter(Boolean).length
      if ((shortToks < 3 || kBody.length < 12) && bodyKey.length - kBody.length > 6) return false
      // Named dash/colon arc labels ("… sotsu") isolate sequels — keep them.
      const qToks = String(body || q).trim().split(/\s+/).filter(Boolean)
      const kToks = String(kb || k).trim().split(/\s+/).filter(Boolean)
      if (qToks.length === kToks.length + 1) {
        const extra = foldAlnum(qToks[qToks.length - 1] || '')
        if (namedArcTails.has(extra)) return false
      }
      return true
    })
    if (isSuperset) {
      dropped.push(q)
      continue
    }
    kept.push(q)
  }
  /**
   * A franchise head alone cannot stand for one entry.
   *
   * "Balala the Fairies: Magic Star Fate Castle" collapses to the bare head, which returns
   * every other Balala season and nothing for this entry — audited as query_flood. Restoring
   * the shortest dropped superset gives the entry one query that names it.
   *
   * Deliberately narrow: it fires only when *nothing* entry-specific survived, so titles
   * that already keep a distinctive stem (Gaikotsu S2, Madome, FMA Brotherhood) are
   * untouched. The head keeps its place — `searchStemRank` orders these afterwards, so
   * shows whose head is the real release name still lead with it.
   */
  const headKeys = opts.franchiseHeadKeys instanceof Set ? opts.franchiseHeadKeys : new Set()
  if (headKeys.size && kept.length && kept.every((k) => headKeys.has(foldAlnum(stripSeasonWords(k).body || k)))) {
    // One rescue per surviving head, not one globally. A two-title show (English +
    // romanized native, say) has two distinct heads; picking only the single shortest
    // dropped superset overall can rescue one language's entry-specific query while
    // leaving the other bare — measured on "Balala the Fairies" (EN) vs "Balala Xiao
    // Moxian" (pinyin), where the naive global rescue kept only the pinyin one.
    for (const headKey of new Set(kept.map((k) => foldAlnum(stripSeasonWords(k).body || k)))) {
      const rescue = dropped
        .filter((q) => {
          const qKey = foldAlnum(stripSeasonWords(q).body || q)
          return !headKeys.has(qKey) && qKey.startsWith(headKey)
        })
        // Shortest wins — the tightest entry-specific extension of this exact head.
        .sort((a, b) => foldAlnum(a).length - foldAlnum(b).length)[0]
      if (rescue) kept.push(rescue)
    }
  }
  return queries.filter((q) => kept.includes(q))
}

/**
 * Rank search stems: prefer specific mid-length titles over ultra-short heads
 * and over full AL romaji dumps. 2-token proper tails (Dodge Danko) stay first-class.
 * @param {string} q
 * @returns {[number, number]}
 */
function searchStemRank (q) {
  const body = stripSeasonWords(q).body || q
  const toks = String(body).trim().split(/\s+/).filter(Boolean)
  const len = foldAlnum(body).length
  // band 0 = good, 1 = weak-short, 2 = tiny / meta nickname / cryptic nick
  let band = 0
  if (isMetaSearchStem(q) || isCrypticSearchNick(q) || isTruncatedArcStem(q)) band = 2
  else if (len < 8) band = 2
  // Distinctive single tokens (yumemita) and 2-token tails (Dodge Danko)
  else if (toks.length === 1 && len >= 8) band = 0
  else if (toks.length === 2 && toks.every((t) => t.length >= 4)) band = 0
  else if (toks.length < 3 || len < 12) band = 1
  // Slight preference for year-tagged scene stems when otherwise equal —
  // but not weak crumbs ("alchemist 2009").
  const yearBoost = hasYearSearchTag(q) && !isWeakYearStem(q) ? -1 : 0
  return [band, yearBoost, len]
}

/**
 * Prefer stems that came from earlier forSearch / searchPriority titles
 * (ani.zip en/x-jat before long AniList romaji dumps).
 * @param {string} q
 * @param {string[]} searchList
 * @returns {number}
 */
function searchStemOrigin (q, searchList) {
  const body = foldAlnum(stripSeasonWords(q).body || q)
  if (!body) return searchList.length + 1
  let best = searchList.length
  for (let i = 0; i < searchList.length; i++) {
    const src = foldAlnum(stripSeasonWords(searchList[i]).body || searchList[i])
    if (!src || src.length < 4) continue
    if (body === src) {
      best = Math.min(best, i)
      continue
    }
    // Short nick of a longer source ("kokoroco" ⊂ "kokoro connect")
    if (src.startsWith(body) && src.length > body.length) {
      best = Math.min(best, i)
      continue
    }
    // Near spelling only — do NOT let movie extensions ("oshi no ko mother…")
    // inherit the franchise title's early searchPriority index.
    if (body.startsWith(src) && body.length - src.length <= 3) {
      best = Math.min(best, i)
    }
  }
  return best
}

/**
 * Build search / match variants from prioritized latin titles.
 * @param {string[]} rawTitles  Prefer collectTitleSources().searchPriority / matchTitles
 * @param {{ seasonHint?: number, forSearch?: string[] }} [opts]
 * @returns {{ titles: string[], searchQueries: string[] }}
 */
export function expandTitleVariants (rawTitles, opts = {}) {
  /** @type {Set<string>} */
  const titles = new Set()
  /** @type {string[]} */
  const orderedQueries = []
  const seenQuery = new Set()
  const seasonHint = Number(opts.seasonHint)
  const seasonKnown = Number.isFinite(seasonHint) && seasonHint > 1
  // Fewer queries when season-tagged — each stem can fan out into API hits.
  // Allow room for S{n} + Roman (II) of the primary stem, plus one alt title.
  // Season >1 keeps S{n} + ordinal + Roman (+ english alts) in the stem pool.
  // Fewer queries when season-tagged — each stem can fan out into API hits.
  // Season 1 needs room for english + romaji + one alt (not squeezed to 4).
  // Season >1 keeps S{n} + ordinal + Roman (+ english alts) in the stem pool.
  const maxQueries = seasonKnown ? 8 : 6

  const searchList = (opts.forSearch?.length ? opts.forSearch : rawTitles)
    .filter(isLatinSearchable)
    // Redundant catalog translations are one season, not two (Shana II (Second)).
    .map(t => t.replace(/\bII\s*\(Second\)/gi, 'II'))
  // Dash-English may be fold-deduped out of forSearch ("Bear Punch!" vs "Bear - Punch!")
  // but match titles still carry the dash form Erai/named-arc detection needs.
  const namedArcTails = seasonKnown
    ? collectNamedArcTails([...searchList, ...(rawTitles || [])])
    : new Set()

  /** @param {string} q */
  const pushOrderedQuery = (q) => {
    const key = searchQueryDedupeKey(q)
    // Allow short scene titles ("mono", "nana") — exact-match only downstream.
    if (!key || foldAlnum(q).length < 3) return
    if (!isLatinSearchable(q) && !/^[a-z0-9. \-]+$/i.test(q)) return
    if (CJK_RE.test(q)) return
    if (seenQuery.has(key)) {
      // Prefer "2.5 dimensional…" over folded "2 5 dimensional…" for Nyaa.
      // Prefer compound romaji over syllable-spaced duplicates.
      const idx = orderedQueries.findIndex((prev) => searchQueryDedupeKey(prev) === key)
      if (idx >= 0) {
        const prev = orderedQueries[idx]
        if (/\d+\.\d+/.test(q) && !/\d+\.\d+/.test(prev)) orderedQueries[idx] = q
        else if (preferNyaaSplitForm(q, prev)) orderedQueries[idx] = q
        else if (preferDenserTitle(q, prev)) orderedQueries[idx] = q
        else if (preferHyphenatedBrand(q, prev)) orderedQueries[idx] = q
        else if (preferGluedHepburn(q, prev)) orderedQueries[idx] = q
        // Hepburn join of artistic mora spacing ("Sora no Woto" over "So Ra No Wo To")
        else if (
          foldAlnum(q) === foldAlnum(prev) &&
          (() => {
            const qt = String(q).trim().split(/\s+/).filter(Boolean)
            const pt = String(prev).trim().split(/\s+/).filter(Boolean)
            return (
              qt.length >= 2 &&
              qt.length < pt.length &&
              pt.length >= 4 &&
              pt.filter((t) => t.length <= 2).length >= Math.ceil(pt.length * 0.6) &&
              qt.every((t) => t.length >= 2)
            )
          })()
        ) {
          orderedQueries[idx] = q
        }
        // Spaced brand fold of a hyphen title ("ex arm" from EX-ARM) beats glued "exarm"
        else if (
          foldAlnum(q) === foldAlnum(prev) &&
          foldAlnum(q).length <= 10 &&
          String(q).trim().split(/\s+/).filter(Boolean).length === 2 &&
          String(prev).trim().split(/\s+/).filter(Boolean).length === 1 &&
          String(q)
            .trim()
            .split(/\s+/)
            .every((t) => t.length >= 2 && t.length <= 4)
        ) {
          orderedQueries[idx] = q
        }
        // Same syllabic-n key: prefer shorter ("Enen" over "Enn Enn")
        else if (foldAlnum(q).length < foldAlnum(prev).length) orderedQueries[idx] = q
      }
      return
    }
    seenQuery.add(key)
    orderedQueries.push(q)
  }

  for (const raw of searchList) {
    const { matchKeys, queryStems } = expandOne(raw, opts)
    for (const k of matchKeys) titles.add(k)
    for (const q of queryStems) pushOrderedQuery(q)
  }

  // English dash/colon arcs ("… - SOTSU") → bare romaji bodies without forced S{n}.
  // Romaji titles rarely carry the dash, so promote from the shared arc tail.
  // Also two-token Franchise+Arc (Noragami Aragoto) when the arc tail is known.
  if (namedArcTails.size) {
    for (const raw of searchList) {
      if (stripSeasonWords(raw).season) continue
      const folded = foldParticles(foldPunctuation(raw)).replace(/\s+/g, ' ').trim()
      const body = (stripSeasonWords(folded).body || folded).replace(/\s+/g, ' ').trim()
      const toks = body.split(/\s+/).filter(Boolean)
      if (toks.length < 2) continue
      const last = foldAlnum(toks[toks.length - 1] || '')
      if (!namedArcTails.has(last)) continue
      pushOrderedQuery(body)
      titles.add(body)
    }
  }

  // Also expand any extra match-only titles (latin + ultra-short brands), and the subtitle the head spells out (`spelledOutTitle`).
  for (const raw of rawTitles.filter(Boolean)) {
    const cleaned = stripCjkParentheticals(raw) || raw
    if (!isLatinSearchable(cleaned) && !isUltraShortBrand(cleaned)) continue
    for (const k of [cleaned, spelledOutTitle(cleaned)].filter(Boolean).flatMap((title) => expandOne(title, opts).matchKeys)) titles.add(k)
  }

  /**
   * Franchise heads present in this title set — the text before a colon *or a spaced dash*,
   * which every entry in the franchise shares.
   *
   * AniList writes the same "franchise, then entry" shape both ways, and a title that used
   * the dash lost its entry-specific query entirely: `dropSupersetSearchQueries` binned
   * "dr stone ryusui" as a superset of the bare "dr stone", and only a head listed here
   * rescues it. "Dr. STONE - RYUSUI" searched Nyaa for the whole franchise and nothing else,
   * while the colon spelling of the same title searched for both.
   *
   * Query-side only — this set never reaches matchKeys, so widening it cannot make two
   * entries in a franchise interchangeable the way the head key in `expandOne` can.
   */
  const franchiseHeadKeys = new Set()
  for (const t of searchList) {
    // Same strip as `expandOne`, or the head reads "Dr. STONE Special Episode" and never
    // matches the "dr stone" query it is supposed to rescue the entry stem from.
    const base = stripEpisodeLabelInfix(String(t || ''))
    const parts = base.split(/[?？:：]|\s+[—–-]\s+/)
    if (parts.length > 1) {
      const head = foldAlnum(parts[0] || '')
      if (head && head !== foldAlnum(base)) franchiseHeadKeys.add(head)
    }
  }
  let searchQueries = dropSupersetSearchQueries(
    orderedQueries.filter((q) => foldAlnum(q).length >= 3),
    { namedArcTails, franchiseHeadKeys }
  )
  // Prefer non-meta / non-cryptic / non-subtitle-junk stems, year tags, Erai ordinals, …
  const stemPool = searchQueries
  searchQueries = [...searchQueries]
    .sort((a, b) => {
      const shortTitleKeys = new Set(
        searchList
          .map((t) => {
            const toks = String(t || '')
              .trim()
              .split(/\s+/)
              .filter(Boolean)
            if (toks.length !== 1) return ''
            if (stripSeasonWords(t).season) return ''
            const k = foldAlnum(t)
            return k.length >= 4 && k.length < 10 ? k : ''
          })
          .filter(Boolean)
      )
      /** @param {string} q */
      const demote = (q) => {
        if (isMetaSearchStem(q) || isSubtitleJunkStem(q) || isTruncatedArcStem(q)) return 1
        if (isRomanceLocaleStem(q)) return 1
        if (isWeakYearStem(q)) return 1
        if (isCompoundSuffixStem(q, stemPool)) return 1
        if (isDescriptiveExtensionStem(q, stemPool)) return 1
        if (isTranslationExtensionStem(q, stemPool)) return 1
        // Space-split English brands with a trailing season digit ("over lord 2")
        // lose to glued scene forms ("overlord II" / S2) — demote before season-form logic.
        {
          const raw = String(q || '').trim()
          const trail = raw.match(/^(.+?)\s+([2-9]\d?)$/i)
          if (trail && !/\bS\d{1,2}\b/i.test(raw) && !/\b(?:II|III|IV|V)\b/i.test(raw)) {
            const head = trail[1].trim()
            const parts = head.split(/\s+/).filter(Boolean)
            if (
              parts.length === 2 &&
              parts.every((t) => t.length >= 4) &&
              !/-/.test(head)
            ) {
              const glued = foldAlnum(parts.join(''))
              if (
                glued.length >= 6 &&
                stemPool.some((g) => {
                  const gb = String(stripSeasonWords(g).body || g).trim()
                  return (
                    foldAlnum(gb) === glued &&
                    gb.split(/\s+/).filter(Boolean).length === 1
                  )
                })
              ) {
                return 1
              }
            }
          }
        }
        // Long colon-English + trail digit ("… compulsive gambler 2") loses to franchise
        // season forms ("kakegurui 2nd Season") — must demote early (before origin).
        {
          const trail = String(stripSeasonWords(q).body || q).match(/^(.+?)\s+(\d{1,2})$/)
          if (
            trail &&
            foldAlnum(trail[1]).length >= 16 &&
            Number(trail[2]) >= 2 &&
            seasonSearchFormRank(q) >= 4
          ) {
            const body = foldAlnum(trail[1])
            if (
              stemPool.some((other) => {
                if (seasonSearchFormRank(other) >= 4) return false
                const ob = foldAlnum(stripSeasonWords(other).body || other)
                return ob.length >= 6 && ob.length <= 14 && body.startsWith(ob)
              })
            ) {
              return 1
            }
          }
        }
        // Prefer the season form used by AL/mapping titles:
        // "PSYCHO-PASS 2" → digit; "Date A Live II" → Roman (Erai indexes II).
        {
          const ROMAN_MAP = { II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 }
          /** @type {'digit'|'roman'|''} */
          let primarySeasonForm = ''
          for (const t of searchList) {
            const s = String(t || '').trim()
            if (/\b(?:II|III|IV|V|VI|VII|VIII|IX|X)\b/i.test(s)) {
              primarySeasonForm = 'roman'
              break
            }
            if (/\s+[2-9]$|\s+1[0-9]$/.test(s) && !/[?？:：]/.test(s)) {
              primarySeasonForm = 'digit'
              break
            }
          }
          const sw = stripSeasonWords(q)
          const body = String(sw.body || '').trim()
          const romanTok = (String(q).match(/\b(II|III|IV|V|VI|VII|VIII|IX|X)\b/i) || [])[1]
          const sn =
            sw.season ||
            (romanTok ? ROMAN_MAP[romanTok.toUpperCase()] || 0 : 0)
          if (body && sn > 1 && primarySeasonForm) {
            const digitBare = `${body} ${sn}`
            const romanBare = INT_TO_ROMAN[sn] ? `${body} ${INT_TO_ROMAN[sn]}` : ''
            const hasDigitBare = stemPool.some((other) => {
              if (foldAlnum(other) !== foldAlnum(digitBare)) return false
              if (/\bS\d{1,2}\b/i.test(other)) return false
              if (/\b\d+(?:st|nd|rd|th)\s+season\b/i.test(other)) return false
              if (/\b(?:II|III|IV|V|VI|VII|VIII|IX|X)\b/i.test(other)) return false
              // "over lord 2" is not a real digit-season title when glued "overlord" exists
              const oRaw = String(stripSeasonWords(other).body || other).trim()
              const oHead = oRaw.replace(/\s+[2-9]\d?$/i, '').trim()
              const oParts = oHead.split(/\s+/).filter(Boolean)
              if (
                oParts.length === 2 &&
                oParts.every((t) => t.length >= 4) &&
                !/-/.test(oHead)
              ) {
                const glued = foldAlnum(oParts.join(''))
                if (
                  stemPool.some((g) => {
                    const gb = String(stripSeasonWords(g).body || g).trim()
                    return (
                      foldAlnum(gb) === glued &&
                      gb.split(/\s+/).filter(Boolean).length === 1
                    )
                  })
                ) {
                  return false
                }
              }
              return true
            })
            const hasRomanBare =
              !!romanBare &&
              stemPool.some(
                (other) =>
                  foldAlnum(other) === foldAlnum(romanBare) &&
                  /\b(?:II|III|IV|V|VI|VII|VIII|IX|X)\b/i.test(other)
              )
            const isSOrOrd =
              /\bS\d{1,2}\b/i.test(q) ||
              /\b\d+(?:st|nd|rd|th)\s+season\b/i.test(q) ||
              /\bseason\s+\d+\b/i.test(q)
            const isRomanForm = !!romanTok
            const isDigitForm =
              foldAlnum(q) === foldAlnum(digitBare) && !isSOrOrd && !isRomanForm
            if (primarySeasonForm === 'digit' && hasDigitBare && (isSOrOrd || isRomanForm)) {
              return 1
            }
            // Roman AL titles (Date A Live II): prefer II over digit / S2 / ordinal twins.
            if (primarySeasonForm === 'roman' && hasRomanBare && (isDigitForm || isSOrOrd)) {
              return 1
            }
          }
        }
        if (isCrypticSearchNick(q)) {
          // Short AL titles (Uzumaki, Mono, Beastars) are not budget-burning nicks —
          // but ani.zip glued prefix-nicks ("kokoroco" ⊂ "kokoro connect") still demote.
          const k = foldAlnum(stripSeasonWords(q).body || q)
          const toks = String(stripSeasonWords(q).body || q)
            .trim()
            .split(/\s+/)
            .filter(Boolean)
          if (toks.length === 1 && shortTitleKeys.has(k)) {
            const isGluedPrefixNick = stemPool.some((other) => {
              if (other === q || isCrypticSearchNick(other)) return false
              // Gloss extensions of this bare head are promotion signal, not proof of a nick
              if (isTranslationExtensionStem(other, stemPool)) return false
              if (isRomanceLocaleStem(other)) return false
              const oraw = String(stripSeasonWords(other).body || other).trim()
              const ok = foldAlnum(oraw)
              if (!(ok.startsWith(k) && ok.length > k.length + 3)) return false
              // Bare "uzumaki" + "uzumaki spirala" share the head token — keep bare.
              // Glued "kokoroco" + "kokoro connect" do not — demote the nick.
              const headTok = foldAlnum(oraw.split(/\s+/).filter(Boolean)[0] || '')
              return headTok !== k
            })
            if (isGluedPrefixNick) return 1
            // Dead ani.zip nick ("maogaku"): JP-particle franchise exists and the nick
            // does not appear inside any readable stem — demote so Erai romaji can lead.
            const deadSceneNick =
              k.length < 10 &&
              stemPool.some((other) => {
                if (isCrypticSearchNick(other)) return false
                const body = String(stripSeasonWords(other).body || other).trim()
                const ot = body.split(/\s+/).filter(Boolean)
                return ot.length >= 3 && /\b(?:no|wa|wo|ga|ni)\b/i.test(body)
              }) &&
              !stemPool.some((other) => {
                if (other === q || isCrypticSearchNick(other)) return false
                return foldAlnum(stripSeasonWords(other).body || other).includes(k)
              })
            if (deadSceneNick) return 1
            return 0
          }
          return 1
        }
        return 0
      }
      const ma = demote(a)
      const mb = demote(b)
      if (ma !== mb) return ma - mb
      // JP-particle colon-arc bares beat English franchise+subtitle season forms of
      // the same head (KanColle: Itsuka… vs KanColle Season 2: Let's Meet…).
      // Only when season>1 and an English season-tagged sibling shares the head —
      // do not promote every long romaji dump with "no/de/wo".
      const jpColonArcRank = (q) => {
        if (!seasonKnown) return 1
        const body = String(stripSeasonWords(q).body || q).trim()
        const toks = body.split(/\s+/).filter(Boolean)
        const head = foldAlnum(toks[0] || '')
        if (
          toks.length < 4 ||
          seasonSearchFormRank(q) < 4 ||
          head.length < 6 ||
          head.length > 12 ||
          !/\b(?:no|de|wo|ga|ni|wa)\b/i.test(toks.slice(1).join(' '))
        ) {
          return 1
        }
        const hasEnSeason = stemPool.some((other) => {
          if (seasonSearchFormRank(other) >= 4) return false
          const ob = String(stripSeasonWords(other).body || other).trim()
          const ot = ob.split(/\s+/).filter(Boolean)
          return (
            ot.length >= 4 &&
            foldAlnum(ot[0] || '') === head &&
            !/\b(?:no|de|wo|ga|ni|wa)\b/i.test(ob)
          )
        })
        return hasEnSeason ? 0 : 1
      }
      const jpa = jpColonArcRank(a)
      const jpb = jpColonArcRank(b)
      if (jpa !== jpb) return jpa - jpb
      // Demote short franchise+season stems when a longer arc-specific bare exists
      // ("dr stone 4th Season" loses to "dr stone science future").
      const franchisePenalty = (q) => {
        const body = foldAlnum(stripSeasonWords(q).body || q)
        if (!body || seasonSearchFormRank(q) >= 4) return 0
        const qBody = String(stripSeasonWords(q).body || q).trim()
        const qToks = qBody.split(/\s+/).filter(Boolean)
        const longerArc = stemPool.some((other) => {
          if (seasonSearchFormRank(other) < 4) return false
          const oraw = String(stripSeasonWords(other).body || other).trim()
          // Long English + trailing season digit ("… compulsive gambler 2") is not a
          // season-isolating arc — franchise "kakegurui 2nd Season" must stay preferred.
          if (/^.+\s+[2-9]\d?$/.test(oraw) && foldAlnum(oraw).length >= 20) return false
          const ob = foldAlnum(oraw)
          if (ob.startsWith(body) && ob.length > body.length + 3) return true
          // Shared franchise head: JP-particle colon-arc bare beats English subtitle S{n}
          // ("kancolle itsuka ano umi de" > "kancolle let s meet at sea S2").
          const oToks = oraw.split(/\s+/).filter(Boolean)
          if (
            qToks.length >= 4 &&
            oToks.length >= 4 &&
            foldAlnum(qToks[0] || '') === foldAlnum(oToks[0] || '') &&
            foldAlnum(qToks[0] || '').length >= 6 &&
            /\b(?:no|de|wo|o|ga|ni|wa|to)\b/i.test(oraw) &&
            !/\b(?:no|de|wo|o|ga|ni|wa|to)\b/i.test(qBody)
          ) {
            return true
          }
          return false
        })
        return longerArc ? 1 : 0
      }
      const fa = franchisePenalty(a)
      const fb = franchisePenalty(b)
      if (fa !== fb) return fa - fb
      // Prefer bare arc bodies over forced S{n}/II of the same body
      // (Higurashi … Sotsu bare beats … Sotsu S2 when English carries - SOTSU).
      // Part/Cour stems share the franchise body after strip — ignore them here.
      const seasonTwinPenalty = (q) => {
        if (seasonSearchFormRank(q) >= 4) return 0
        if (/\b(?:part|cour)\s*\d+\b/i.test(q)) return 0
        const body = foldAlnum(stripSeasonWords(q).body || q)
        if (!body) return 0
        const hasBareTwin = stemPool.some((other) => {
          if (seasonSearchFormRank(other) < 4) return false
          if (/\b(?:part|cour)\s*\d+\b/i.test(other)) return false
          return foldAlnum(stripSeasonWords(other).body || other) === body
        })
        return hasBareTwin ? 1 : 0
      }
      const sta = seasonTwinPenalty(a)
      const stb = seasonTwinPenalty(b)
      if (sta !== stb) return sta - stb
      // Space-split English brands ("over lord" / "over lord 2") lose to glued
      // scene forms ("overlord S2") — Nyaa indexes Overlord, not Over Lord.
      const spaceSplitBrandPenalty = (q) => {
        const body = String(stripSeasonWords(q).body || q).trim()
        const trail = String(q || '').trim().match(/^(.+?)\s+([2-9])$/i)
        const head = trail ? trail[1].trim() : body
        const parts = head.split(/\s+/).filter(Boolean)
        if (parts.length !== 2) return 0
        if (parts.some((t) => t.length < 4)) return 0
        if (/-/.test(head)) return 0
        const glued = foldAlnum(parts.join(''))
        if (glued.length < 6) return 0
        const hasGlued = stemPool.some((other) => {
          const ob = String(stripSeasonWords(other).body || other).trim()
          if (foldAlnum(ob) !== glued) return false
          return ob.split(/\s+/).filter(Boolean).length === 1
        })
        return hasGlued ? 1 : 0
      }
      const ssa = spaceSplitBrandPenalty(a)
      const ssb = spaceSplitBrandPenalty(b)
      if (ssa !== ssb) return ssa - ssb
      // Prefer Hepburn long-o "…daimaou" over AL "…daimao" / spaced "dai mao"
      // when both bodies exist (foldAlnum differs only by trailing u).
      const hepburnOuPenalty = (q) => {
        const k = foldAlnum(stripSeasonWords(q).body || q)
        if (!k || k.length < 8 || !k.endsWith('o') || k.endsWith('ou')) return 0
        return stemPool.some(
          (other) => foldAlnum(stripSeasonWords(other).body || other) === `${k}u`
        )
          ? 1
          : 0
      }
      const hoa = hepburnOuPenalty(a)
      const hob = hepburnOuPenalty(b)
      if (hoa !== hob) return hoa - hob
      // Long colon-English + trail digit ("… compulsive gambler 2") loses to franchise
      // season forms ("kakegurui 2nd Season") that Erai actually indexes.
      const longTrailDigitPenalty = (q) => {
        if (seasonSearchFormRank(q) < 4) return 0
        const trail = String(stripSeasonWords(q).body || q).match(/^(.+?)\s+(\d{1,2})$/)
        if (!trail) return 0
        const body = foldAlnum(trail[1])
        if (body.length < 16) return 0
        const sn = Number(trail[2])
        if (!Number.isFinite(sn) || sn < 2) return 0
        return stemPool.some((other) => {
          if (seasonSearchFormRank(other) >= 4) return false
          const ob = foldAlnum(stripSeasonWords(other).body || other)
          return ob.length >= 6 && ob.length <= 14 && body.startsWith(ob)
        })
          ? 1
          : 0
      }
      const lta = longTrailDigitPenalty(a)
      const ltb = longTrailDigitPenalty(b)
      if (lta !== ltb) return lta - ltb
      // Prefer short remake/arc qualifiers over truncated franchise heads
      // ("fullmetal alchemist brotherhood" > "fullmetal alchemist").
      // Do not demote compact heads for long English dumps ("jobless reincarnation").
      const extensionPenalty = (q) => {
        const rawBody = String(stripSeasonWords(q).body || q).trim()
        const body = foldAlnum(rawBody)
        const toks = rawBody.split(/\s+/).filter(Boolean)
        if (!body || body.length < 8 || toks.length < 2) return 0
        const hasQualifierExt = stemPool.some((other) => {
          if (other === q) return false
          const oraw = String(stripSeasonWords(other).body || other).trim()
          const ob = foldAlnum(oraw)
          const ot = oraw.split(/\s+/).filter(Boolean)
          if (!(ob.startsWith(body) && ob.length >= body.length + 6)) return false
          const extra = ot.slice(toks.length)
          return extra.length === 1 && foldAlnum(extra[0]).length >= 8
        })
        return hasQualifierExt ? 1 : 0
      }
      const ea = extensionPenalty(a)
      const eb = extensionPenalty(b)
      if (ea !== eb) return ea - eb
      // Prefer non-year twin when a Part/Cour-split sibling exists for the same body
      // ("new world" > "new world 2023"). Keep year remakes (Sorairo Utility 2025).
      const yearTwinPenalty = (q) => {
        if (!hasYearSearchTag(q) || isWeakYearStem(q)) return 0
        const partSplitNearby = searchList.some((t) => (partSplitNumber(t) || 0) > 1)
        if (!partSplitNearby) return 0
        const bare = foldAlnum(stripYearSearchTag(stripSeasonWords(q).body || q))
        if (!bare) return 0
        const hasTwin = stemPool.some((other) => {
          if (other === q || hasYearSearchTag(other)) return false
          return foldAlnum(stripSeasonWords(other).body || other) === bare
        })
        return hasTwin ? 1 : 0
      }
      const yta = yearTwinPenalty(a)
      const ytb = yearTwinPenalty(b)
      if (yta !== ytb) return yta - ytb
      const ya = hasYearSearchTag(a) && !isWeakYearStem(a) ? 0 : 1
      const yb = hasYearSearchTag(b) && !isWeakYearStem(b) ? 0 : 1
      if (ya !== yb) return ya - yb
      const sa = seasonSearchFormRank(a)
      const sb = seasonSearchFormRank(b)
      if (sa !== sb) return sa - sb
      // Among season-tagged stems, prefer shorter franchise bodies over English arc
      // extensions ("tower of god S2" > "tower of god workshop battle S2").
      // Require ≥3 tokens so "girlfriend" does not beat "girlfriend girlfriend".
      if (sa < 4 && sb < 4) {
        const bodyA = stripSeasonWords(a).body || a
        const bodyB = stripSeasonWords(b).body || b
        const ba = foldAlnum(bodyA)
        const bb = foldAlnum(bodyB)
        const ta = String(bodyA).trim().split(/\s+/).filter(Boolean).length
        const tb = String(bodyB).trim().split(/\s+/).filter(Boolean).length
        // Prefer short franchise S{n} over long English-subtitle S{n}
        // ("kakegurui S2" > "kakegurui compulsive gambler S2").
        if (
          ta <= 2 &&
          tb >= 3 &&
          ba.length >= 6 &&
          bb.startsWith(ba) &&
          bb.length > ba.length + 6
        ) {
          return -1
        }
        if (
          tb <= 2 &&
          ta >= 3 &&
          bb.length >= 6 &&
          ba.startsWith(bb) &&
          ba.length > bb.length + 6
        ) {
          return 1
        }
        // Single-token heads that are prefixes of multi-token titles are too generic
        // ("girlfriend S2" vs "girlfriend girlfriend S2" / "kanojo mo kanojo S2").
        if (ta === 1 && tb >= 2 && bb.startsWith(ba) && bb.length > ba.length + 3) return 1
        if (tb === 1 && ta >= 2 && ba.startsWith(bb) && ba.length > bb.length + 3) return -1
        if (
          ba &&
          bb &&
          (ba.startsWith(bb) || bb.startsWith(ba)) &&
          ba.length !== bb.length &&
          Math.min(ta, tb) >= 3 &&
          Math.min(ba.length, bb.length) >= 10
        ) {
          return ba.length - bb.length
        }
      }
      const oa = searchStemOrigin(a, searchList)
      const ob = searchStemOrigin(b, searchList)
      if (oa !== ob) return oa - ob
      const [ba, ya2, la] = searchStemRank(a)
      const [bb, yb2, lb] = searchStemRank(b)
      return ba - bb || ya2 - yb2 || la - lb || a.length - b.length || a.localeCompare(b)
    })
  // Drop meta nicknames entirely when a real stem exists (still kept in match titles).
  const nonMeta = searchQueries.filter((q) => !isMetaSearchStem(q))
  if (nonMeta.length) searchQueries = nonMeta
  // Drop movie/special subtitle extensions when a clean stem exists.
  const nonJunk = searchQueries.filter((q) => !isSubtitleJunkStem(q))
  if (nonJunk.length) searchQueries = nonJunk
  // Romance locale / translation gloss stems stay demoted via sort — not hard-dropped,
  // so short bare titles (uzumaki / beastars) can still win over gloss extensions.
  // Drop truncated arc fragments when a clean stem exists ("return of the" vs "tower of god").
  const nonTrunc = searchQueries.filter((q) => !isTruncatedArcStem(q))
  if (nonTrunc.length) searchQueries = nonTrunc
  const nonDesc = searchQueries.filter((q) => !isDescriptiveExtensionStem(q, searchQueries))
  if (nonDesc.length) searchQueries = nonDesc
  // Drop compound-suffix franchise crumbs ("monogatari") when the full compound exists.
  const nonSuffix = searchQueries.filter((q) => !isCompoundSuffixStem(q, searchQueries))
  if (nonSuffix.length) searchQueries = nonSuffix
  // Drop weak year crumbs when a real stem exists ("alchemist 2009" vs Brotherhood).
  const nonWeakYear = searchQueries.filter((q) => !isWeakYearStem(q))
  if (nonWeakYear.length) searchQueries = nonWeakYear
  // Cryptic nicks (kanokari / nigoriri) stay demoted via sort above — do not hard-drop
  // them here: distinctive short tails like "yumemita" share the same length band.
  // When the primary readable stem is a long romaji dump (≥5 tokens), or short
  // English (3–4) beside a long romaji, promote one scene nick (≥6 alnum) into
  // slot 2 so Erai/SubsPlease "madome" / "eiyuuou" queries run.
  // Mid JP phrase primary (2 toks) that is a tail of a long dump → same (oreshura).
  // Spelling variants: a stem only matches rows that spell it the way the stem does, and for
  // two characters the app's fold picks a spelling releases may not use — a decorative mark
  // (`Yuru Yuri♪♪`) and an inner hyphen (`Go-toubun no Hanayome`). Neither spelling is right
  // in general, so each variant runs *beside* its parent rather than replacing it.
  //
  // `pushOrderedQuery` cannot carry these: its dedupe key is `foldAlnum`, which erases both
  // characters, so the two spellings collide there and only one would survive.
  //
  // The hyphen form is rebuilt from the raw title, not from the stem — by stem time the
  // hyphen is already a space and its position is unrecoverable. It is kept only when the
  // spaced spelling it pairs with is a stem we are actually running.
  const spellingVariants = new Set()
  for (const q of searchQueries) {
    const mark = decorativeMarkVariant(q)
    if (mark && !searchQueries.includes(mark)) spellingVariants.add(mark)
  }
  /** @type {Map<string, string>} parent stem → hyphenated spelling of the same stem */
  const hyphenFor = new Map()
  for (const raw of searchList) {
    const hy = hyphenatedStemVariant(raw)
    if (!hy) continue
    const spaced = hy.replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
    if (!searchQueries.includes(spaced) || searchQueries.includes(hy)) continue
    if (!hyphenFor.has(spaced)) { hyphenFor.set(spaced, hy); spellingVariants.add(hy) }
  }

  const expanded = []
  for (const q of searchQueries) {
    expanded.push(q)
    const mark = decorativeMarkVariant(q)
    if (mark && spellingVariants.has(mark) && !expanded.includes(mark)) expanded.push(mark)
    const hy = hyphenFor.get(q)
    if (hy && !expanded.includes(hy)) expanded.push(hy)
  }

  // A variant is an extra spelling of a stem we already run, so it must never cost us a stem
  // we do not. Past ~a dozen phrases the 75-row cap starts evicting the rows that matched,
  // which is the budget `maxQueries` exists to hold — so shed variants from the tail until
  // the list fits, and only then let the cap apply to real stems.
  searchQueries = expanded
  while (searchQueries.length > maxQueries) {
    const lastVariant = searchQueries.map((q, i) => (spellingVariants.has(q) ? i : -1)).filter((i) => i >= 0).pop()
    if (lastVariant == null) break
    searchQueries = searchQueries.filter((_, i) => i !== lastVariant)
  }

  searchQueries = searchQueries.slice(0, maxQueries)
  const primaryToks = String(stripSeasonWords(searchQueries[0] || '').body || searchQueries[0] || '')
    .trim().split(/\s+/).filter(Boolean).length
  const primaryKey = foldAlnum(stripSeasonWords(searchQueries[0] || '').body || searchQueries[0] || '')
  const hasLongRomaji = orderedQueries.some((q) => {
    const toks = String(stripSeasonWords(q).body || q).trim().split(/\s+/).filter(Boolean)
    return toks.length >= 6 && !isCrypticSearchNick(q)
  })
  const primaryInLongDump =
    primaryKey.length >= 8 &&
    orderedQueries.some((q) => {
      const toks = String(stripSeasonWords(q).body || q).trim().split(/\s+/).filter(Boolean)
      if (toks.length < 6 || isCrypticSearchNick(q)) return false
      const k = foldAlnum(q)
      return k.includes(primaryKey) && k.length > primaryKey.length + 8
    })
  if (
    primaryToks >= 5 ||
    (searchQueries[1] && String(stripSeasonWords(searchQueries[1]).body || '').split(/\s+/).filter(Boolean).length >= 5) ||
    (primaryToks >= 3 && primaryToks <= 4 && hasLongRomaji) ||
    (primaryToks === 2 && hasLongRomaji && primaryInLongDump)
  ) {
    const nick = orderedQueries.find((q) => {
      const body = stripSeasonWords(q).body || q
      const toks = String(body).trim().split(/\s+/).filter(Boolean)
      const n = foldAlnum(body).length
      return toks.length === 1 && n >= 6 && n < 14
    })
    if (nick && !searchQueries.some((q) => foldAlnum(q) === foldAlnum(nick))) {
      searchQueries = [searchQueries[0], nick, ...searchQueries.slice(1)].filter(Boolean)
      // de-dupe preserving order
      const seen = new Set()
      searchQueries = searchQueries.filter((q) => {
        const k = foldAlnum(q)
        if (seen.has(k)) return false
        seen.add(k)
        return true
      }).slice(0, maxQueries)
    }
  }

  if (!searchQueries.length) {
    searchQueries = searchList
      .slice(0, 2)
      .map((t) => {
        const folded = foldParticles(t)
        if (seasonKnown && folded.length >= 6) return `${folded} S${seasonHint}`
        return folded
      })
      .filter((q) => q.length >= 5)
  }

  // Generated season syntax must never repeat a season already in the stem.
  // Literal catalog names remain available to provider-specific title queries.
  searchQueries = searchQueries.filter(q => {
    const markers = q.match(/\b(?:S\d{1,2}|\d{1,2}(?:st|nd|rd|th)\s+Season|Season\s+\d{1,2}|II|III|IV|VI|VII|VIII|IX)\b/gi) || []
    return markers.length <= 1
  })

  // Drop compound-suffix crumbs from match titles (Ore Monogatari ⊈ via "Monogatari").
  const titleList = [...titles]
  const matchClean = titleList.filter((t) => !isCompoundSuffixStem(t, titleList))

  return {
    titles: matchClean.length ? matchClean : titleList,
    searchQueries
  }
}

/**
 * Drop CJK / Hangul so mixed Nyaa titles like "漢字 / Romaji Title" still match.
 * @param {string} title
 * @returns {string}
 */
export function stripCjk (title) {
  // Must be global — a non-/g CJK_RE only strips the first character, leaving
  // "Bartender バーテンダー" as "Bartender ーテンダー" which never match-folds.
  return String(title || '')
    .replace(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/g, ' ')
    .replace(/\s*[\/|｜︱‖∣│¦]\s*/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Nyaa RSS often entity-encodes apostrophes ("W&#39;z").
 * @param {string} s
 */
export function decodeHtmlEntities (s) {
  return String(s || '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const n = Number.parseInt(h, 16)
      return Number.isFinite(n) ? String.fromCodePoint(n) : ''
    })
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
}

/**
 * Drop trailing markers that are not part of the show's identity but trip the
 * remake-qualifier guard once folded into the match key.
 *
 * Observed failures this exists for:
 *   - `Ojii-san no Lamp - Special` — trailing extras marker made endsWith fail
 *   - `… Odyssey (Captain Harlock)` — alias parenthetical made startsWith+rest≥8 reject
 *   - `Towa No Quon Movie 3` / `Towanoquon Movie 1-6` — "Movie N" looked like a remake
 *   - `Yuru Camp△ (Laid-Back Camp) … + OVAs` — English alias + extras same trap
 *   - `Wolf's Rain (Serie + Ova)` — pack marker in parens same trap
 *   - `Gintama: Dai Hanseikai | Anime Gintama Daihanseikai` — pipe alt-title lengthened
 *     the folded key and tripped the remake-qualifier guard
 *   - `Lupin III - Master File 3DCG` — the 3DCG pilot only exists on the 40th-anniversary
 *     Master File BD; groups name the disc, AniList names the pilot
 *
 * Season parentheticals ("2nd Season") stay; they are stripped later by
 * `stripSeasonWords`. Called from `latinMatchForm` so both sides of a compare see it.
 *
 * @param {string} title
 * @returns {string}
 */
export function stripTrailingMatchNoise (title) {
  let s = String(title || '').trim()
  if (!s) return ''
  // Broken leading group tag when the opening `[` was lost: `TardS] Yoru no Hi`.
  s = s.replace(/^[A-Za-z][\w.-]{1,24}\]\s+/u, '')
  // Film-series installment markers: "Movie 3", "Movie 1-6", "Films 1~6".
  s = s.replace(/\s+(?:Movies?|Films?|Gekijou(?:ban)?)\s*\d{1,2}(?:\s*[-~–]\s*\d{1,2})?\s*$/i, ' ')
  // Trailing extras marker after a dash/colon: "Show - Special", "Show: OVA".
  // Also `Show - OVA - Batch` (DeadFish Mazinkaiser SKL): format then pack tag.
  s = s.replace(
    /\s*[-–:~]\s*(?:Specials?|OVAs?|OADs?|ONAs?|SPs?|Extras?|Bonus)(?:\s*[-–:~]\s*(?:Batch|Complete|Int[eé]grale?))?\s*$/i,
    ' '
  )
  s = s.replace(/\s*[-–:~]\s*(?:Batch|Complete|Int[eé]grale?)\s*$/i, ' ')
  // Bare pack tag with no dash (`Mobile Suit SD Gundam Batch`, `Show The Completed Series`) — same noise as `- Batch`.
  s = s.replace(/\s+(?:Batch|(?:the\s+)?Completed?\s+(?:Series|Collection)|Complete|Int[eé]grale?)\s*$/i, ' ')
  // Format tag after a dash: "Onboro Film (Broken Down Film) - Movie".
  s = s.replace(/\s+[-–—]\s+(?:Movies?|Films?)\s*$/i, ' ')
  // Pack "series + extras" suffixes: "+ OVAs", "+ Specials", "+ Movie + OVAs".
  s = s.replace(/\s*[+&]\s*(?:Specials?|OVAs?|OADs?|ONAs?|SPs?|Movies?|Films?|Extras?|Bonus)\b.*$/i, ' ')
  // Anniversary / premium disc tails pad past short-title equality (`Macross XX - from
  // 20th Anniversary Premium`).
  s = s.replace(
    /\s+[-–—]\s+from\s+\d{1,2}(?:st|nd|rd|th)\s+anniversary(?:\s+premium)?\b.*$/i,
    ' '
  )
  s = s.replace(/\s+\b(?:anniversary|premium)\s+(?:edition|disc|bd|dvd|box)\b.*$/i, ' ')
  // Disc remux labels pad the remake-qualifier rest (`Magical Play 3D DVD Remux` vs
  // AniList `3D Magical Play`) past every containment threshold.
  s = s.replace(/\b(?:DVD|BD|LD|Blu-?Ray)\s*-?\s*Remux(?:es)?\b/gi, ' ')
  s = s.replace(/\bRemux(?:es)?\b/gi, ' ')
  // Lupin III 40th-anniversary BD packaging: "Master File" is the disc, not the work.
  // Without this, `Lupin III - Master File 3DCG` never equals AniList `Lupin III 3DCG`.
  s = s.replace(/\bMaster\s+File\b/gi, ' ')
  // Trailing production year left after noise strip (`Bocchi the Rock! Re:Re: 2024`).
  // Kept, it pads the remake-qualifier rest past 8 characters and refuses the entry's
  // own BD when a bilingual line also repeated the subtitle. Bound to 1980–2039 so a
  // brand year that is the title (`Luger Code 1951`) is not eaten.
  s = s.replace(/\s+(?:19[89]\d|20[0-3]\d)\s*$/g, ' ')
  // Creator / staff credit after a dash: `Oval X Over - Hiroyuki Imaishi`. Runs after
  // the year strip so `… Imaishi 2005` still matches. Both tokens must be long (≥6) so
  // English arc subtitles (`… Ren - The Rikka Wars`) and `PREFIX - Detective Conan`
  // documentary lines are not eaten as person names.
  s = s.replace(/\s+[-–—]\s+[A-Z][a-z]{5,}(?:\s+[A-Z]\.)?\s+[A-Z][a-z]{5,}\s*$/u, ' ')
  // Hash episode / range markers (`Petit Seka #01-10`) are pack labeling, not title text.
  // Left in, the folded key becomes `petitseka0110` and misses every AniList spelling.
  s = s.replace(/#\d{1,3}(?:\s*[-–〜~]\s*\d{1,3})?\b/g, ' ')
  // Locale/quality stripping can leave a dangling dash (`Luger Code 1951 - VOSTFR` →
  // `Luger Code 1951 -`); that orphan is not part of the name.
  s = s.replace(/\s*[-–—:~]+$/g, ' ')
  // Pipe-separated alt title: "Show | Anime Show Alt". Keep the left (primary) name;
  // the right side only lengthens the folded key and trips the remake-qualifier guard.
  // Include vertical/presentation forms (`︱` U+FE31) used on adult-index rows
  // (`Kegareboshi ao ︱ Falling Star Azure`).
  s = s.replace(/\s*[|｜︱‖∣│¦].*$/u, ' ')
  // Trailing parentheticals: drop aliases and pack markers; keep years and season tags
  // for `stripSeasonWords` (a bare year is already noise-stripped elsewhere).
  s = s.replace(/\s*\(([^)]*)\)\s*$/g, (full, inner) => {
    const t = String(inner || '').trim()
    if (!t) return ' '
    if (/^\d{4}$/.test(t)) return ' '
    if (/\b(?:\d+(?:st|nd|rd|th)\s+)?seasons?|cour|part|tv\b/i.test(t)) return full
    // Alias ("Captain Harlock") or pack note ("Serie + Ova", "Laid-Back Camp").
    return ' '
  })
  return s.replace(/\s+/g, ' ').trim()
}

/**
 * Remove fansub brackets, technical parentheticals, episode tokens, and extensions.
 * Keeps title-like parentheticals (e.g. "(Show 2nd Season)") for matching.
 * @param {string} title
 * @returns {string}
 */
/**
 * Bracket payload that could be the work's name rather than a group/tech/episode tag.
 *
 * Only consulted as a fallback — see `stripReleaseNoise`. Telling a title from a tag by
 * shape alone is not possible: `[Anime Time]`, `[Complete Batch]` and `[Beryl and
 * Sapphire]` are the same shape, so any test that keeps the third keeps the other two.
 * This one is deliberately permissive and leans on the caller only reaching for it when
 * the line has no title outside the brackets at all.
 *
 * @param {string} inner
 * @returns {string | null}
 */
function bracketTitleContent (inner) {
  const s = String(inner || '').trim()
  if (!s) return null
  if (/^\d{3,4}p(?:[_\s-].*)?$/i.test(s)) return null
  if (/^EP?\s*\d{1,3}(?:\s*[-~–]\s*\d{1,3})?$/i.test(s)) return null
  if (/^\d{1,3}\s*[-~–]\s*\d{1,3}$/.test(s)) return null
  // Underscore-joined tech stacks (`1080P_HEVC_AAC`) are not titles.
  if (/\d{3,4}p[_-]/i.test(s) && /(?:HEVC|AVC|AAC|FLAC|EAC3|X264|X265)/i.test(s)) return null
  if (
    /^(?:WEB|WEBRIP|WEB-?DL|BLURAY|BD(?:RIP)?|HEVC|AVC|AV1|AAC|FLAC|EAC3|OPUS|X264|X265|H\.?26[45]|10[\s-]?BIT|REMUX|HDR|NF|AMZN|DSNP|CR|HULU|WEEKLY|BATCH|HARDSUB|SOFTSUBS?|MULTI-?SUBS?|CHS|CHT|GB|BIG5|JP|ENG|DUAL|CHI|MKV|MP4)$/i.test(
      s
    )
  ) {
    return null
  }
  // Language / track tags are often multi-word (`Multiple Subtitle`, `Dual Audio`) and
  // would otherwise look like a title — keeping them turned every Erai line into
  // "Show Multiple Subtitle" and broke containment against the bare work name.
  if (
    /\b(?:subtitles?|subs?|softsubs?|hardsubs?|dual[- ]?audio|multi[- ]?audio|multi[- ]?subs?|english|japanese|chinese|mandarin|cantonese)\b/i.test(
      s
    )
  ) {
    return null
  }
  if (/\b(?:\d{3,4}p|HEVC|AVC|AAC|FLAC|EAC3|WEB-?DL|WEBRIP|BDRIP|X264|X265|H\.?26[45]|10[\s-]?BIT)\b/i.test(s)) {
    return null
  }
  // Fansub group tags: one token, no spaces (`Guodongsubs`, `Erai-raws`, `YMDR`).
  if (/^[A-Za-z][\w.-]*$/.test(s) && !/\s/.test(s)) return null
  if (!/[A-Za-z]{3,}/.test(s)) return null
  if (!/\s/.test(s) && s.length < 8) return null
  return s
}

/**
 * Everything `stripReleaseNoise` does after the brackets are gone.
 *
 * Split out so the bracket payloads can be run through the same pipeline when they turn
 * out to hold the title.
 *
 * @param {string} text
 * @returns {string}
 */
function stripNonBracketNoise (text) {
  return String(text || '')
    .replace(/\(([^)]*)\)/g, (_, inner) => {
      const s = String(inner || '').trim()
      if (!s) return ' '
      // Pure year / episode-in-parens / meta tags
      if (/^\d{4}$/.test(s)) return ' '
      if (/^\d{1,3}(?:v\d+)?$/i.test(s)) return ' '
      if (/^(?:weekly|batch|incomplete|end|final|ova|oad|specials?)$/i.test(s)) return ' '
      if (/\b(?:WEB|WEBRIP|WEB-?DL|BLURAY|BD(?:RIP)?|DUAL|MULTI|HEVC|AVC|AV1|AAC|FLAC|EAC3|OPUS|X264|X265|H\.?26[45]|10[\s-]?BIT|REMUX|HDR|NF|AMZN|DSNP|CR|HULU|WEEKLY|BATCH)\b/i.test(s)) {
        return ' '
      }
      // Season / cour qualifiers stay — "Show (2nd Season)" is how some groups label.
      if (/\b(?:\d+(?:st|nd|rd|th)\s+)?seasons?|cour|part\b/i.test(s)) return ` ${s} `
      // Drop Title-Case aliases ("Captain Harlock") and pack notes ("Serie + Ova",
      // "Laid-Back Camp"). Keeping those fed the remake-qualifier guard a longer folded
      // key and rejected the exact release we wanted. Lowercase descriptive subtitles
      // ("one more time") stay — they are part of the work's name on the release line.
      //
      // Exception: `(old OAVs + Comic Deformed Theatre)` names the OVA after the joiner.
      // Dropping the whole paren left only `Ushio and Tora` and missed the deformed short.
      if (/[+]/.test(s) || /\b(?:series?|ovas?|specials?|batch|complete)\b/i.test(s)) {
        const after = String(s)
          .split(/\s*[+&]\s*/)
          .pop()
          ?.trim()
        if (
          after &&
          /^[A-Z]/.test(after) &&
          foldAlnum(after).length >= 12 &&
          !/\b(?:ovas?|oads?|specials?|batch|complete|series?|old)\b/i.test(after)
        ) {
          return ` ${after} `
        }
        return ' '
      }
      // Group / encode tags (`neo1024`, `ARR2`) — not work names.
      if (!/\s/.test(s) && /\d/.test(s) && !/^\d{4}$/.test(s)) return ' '
      if (/^[A-Z]/.test(s) && /[A-Za-z]{3,}/.test(s) && (/\s/.test(s) || s.length >= 6)) return ' '
      if (/[A-Za-z]{3,}/.test(s) && (/\s/.test(s) || s.length >= 6)) return ` ${s} `
      return ' '
    })
    // Scene SxxExx / dotted SxxExx left in the stem after bracket strip
    .replace(/\bS\d{1,2}E\d{1,3}\b/gi, ' ')
    // Fansub English episode titles — left in the stem they trip titlesLooselyMatch's
    // remake-qualifier guard (prefix + rest≥8 rejects as if "Brotherhood"):
    //   "Bakugan Battle Brawlers 03 SUB - Just Do What You Want"
    //   "Show Name - 03 - Episode Title Here"
    // Require a lang tag (SUB/DUB/…) or the double-dash " - NN - Title" shape so
    // movie subtitles after brand digits (`Gundam 00 - A Wakening…`) stay intact.
    .replace(
      /\b(\d{1,3}(?:v\d+)?)(?:\s+(?:SUB|DUB|RAW|ENG(?:LISH)?(?:[-\s]?SUB)?|JP(?:G)?))\s*[-–—]\s+.+$/i,
      ' $1 '
    )
    .replace(/\s[-–]\s*\d{1,3}(?:v\d+)?(?:\s+(?:SUB|DUB|RAW))?\s*[-–—]\s+.+$/i, ' ')
    // Trailing fansub episode dashes: "Show - 01" / "Show - 13v2"
    .replace(/\s[-–]\s*\d{1,3}(?:v\d+)?\b/gi, ' ')
    // R354-1: Glued episode-span + bonus tails (`#01-06+All Episodes Stream`, `TV 01-26+Pilot+Promo`, `01-12+OVA+Specials`).
    .replace(/(?:\s+(?:TV|ONA|OVA))?\s+#?\d{1,4}\s*[-~–—]\s*\d{1,4}(?:\s*\+\s*(?:All\s+Episodes?(?:\s+Stream)?|Pilot|Promo|PV|CM|Specials?|OVAs?|OADs?|Extras?|Bonus(?:es)?|Movies?|NCOP|NCED))+(?=\s|$)/gi, ' ')
    // Unbracketed tech tokens (ToonsHub-style flat names). A word opening the name and joined by a dot to the name word after it is
    // the name's own (`Opus.COLORs - 01`, the series `Opus.COLORs`, not the codec before `COLORs`): a tag follows the name it tags.
    // A streamer's audio and language tags too (`AMZN WEB-DL JPN DDP2.0 H.264`, ToonsHub's): left in, they ran on the work's name.
    .replace(/(?:\s+[-–—]\s+)?\bMULTI[\s-]+AUDIO(?:\s*\/\s*SUBS?)?\b/gi, ' ')
    .replace(/\b(?:\d{3,4}p|\d{2,3}(?:\.\d+)?fps|WEB-?DL|WEBRIP|BLURAY|BD(?:RIP)?|HEVC|AVC|AV1|AAC(?:\d(?:\.\d)?)?|DDP(?:\d(?:\.\d)?)?|DD\d\.\d|FLAC|EAC3|OPUS|X264|X265|H\.?26[45]|10[\s-]?BIT|DUAL(?:-AUDIO)?|MULTI(?:-?SUBS?)?|ENG(?:LISH)?(?:-SUB)?|JPN|VOSTFR|VOSTF|VFF?|VFQ|NF|AMZN|DSNP|CR|HULU)\b/gi,
      (token, at, line) => /^[^\p{L}\p{N}]*$/u.test(line.slice(0, at)) && /^\.\p{L}{2,}/u.test(line.slice(at + token.length)) && /^\p{L}/u.test(token) ? token : ' ')
    .replace(/\.(?:mkv|mp4|avi|ts|m2ts|webm)$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function stripReleaseNoise (title) {
  /** @type {string[]} */
  const bracketed = []
  // Underscore-joined scene names (`Kouchou_sensei_to_kujira_-_Il_preside…`): spaces for
  // matching, and `_-_` as a bilingual alt separator (same role as `|`).
  const decoded = decodeHtmlEntities(String(title || ''))
    .replace(/_+/g, ' ')
    .replace(/\s+-\s+/g, ' - ')
    // R338-1: stray malformed leading group tag missing its opening `[` (`Bird] Terra Live - 05v2 ...`).
    .replace(/^\s*[^\s[\]()]{2,24}\]\s+/, '')
  const outside = decoded.replace(/\[([^\]]*)\]/g, (_, inner) => {
    const kept = bracketTitleContent(inner)
    if (kept) bracketed.push(kept)
    return ' '
  })
  // Italian / secondary alt after a spaced dash that follows the primary stem, when the
  // right side is Romance-article Title-ish and the left already looks like a full title.
  // Deliberately omits English `The` — arc subtitles (`Ren - The Rikka Wars`) must stay.
  const noAlt = outside.replace(
    /^(.{8,}?)\s+-\s+((?:Il|La|Le|Les|El|Los|Las|Der|Die|Das)\s+[A-Za-z].+)$/u,
    '$1'
  )
  const stem = stripNonBracketNoise(noAlt)
  // Ordinary scene naming puts the work outside the brackets and the group inside
  // (`[Anime Time] Vinland Saga - 01`). Merging both in prepends the group to the stem,
  // and containment against a short title then fails on the extra words — "Anime Time
  // Vinland Saga" stopped matching "Vinland Saga" at all.
  if (/[A-Za-z]{3,}/.test(stem)) return stem
  // Nothing latin survived, so the title is in the brackets or nowhere. Chinese and
  // Japanese groups write whole lines this way:
  // `[Guodongsubs][XiaoLv He XiaoLan][Beryl and Sapphire][EP1-72][1080P]`. The group
  // tag rides along with the title here, which costs nothing — an empty stem matched
  // nothing at all.
  return stripNonBracketNoise(bracketed.join(' ')) || stem
}

/**
 * Best latin-only form for matching (full strip, or longest latin segment).
 * @param {string} title
 * @returns {string}
 */
export function latinMatchForm (title) {
  const cleaned = stripTrailingMatchNoise(stripReleaseNoise(String(title || '').trim()))
  if (!cleaned) return ''
  if (isUltraShortBrand(cleaned)) return cleaned
  if (isLatinSearchable(cleaned)) return cleaned
  const stripped = stripCjk(cleaned)
  if (isUltraShortBrand(stripped)) return stripped
  if (isLatinSearchable(stripped)) return stripped
  // Split on common bilingual separators and pick the longest latin chunk
  const parts = cleaned.split(/\s*[\/|｜︱‖∣│¦]\s*/u)
  let best = ''
  for (const p of parts) {
    const s = stripCjk(p)
    if (isUltraShortBrand(s) && s.length > best.length) best = s
    else if (isLatinSearchable(s) && s.length > best.length) best = s
  }
  return best
}

/**
 * Numbered film-series installment from metadata titles (`Towa no Quon 3: …` → 3).
 *
 * Same shape `installmentHead` recognises for search. Only a standalone one/two-digit
 * number after a letter — `Mob Psycho 100` and `Ranma 1/2` keep theirs out. Used to set
 * `absoluteEpisode` on single-entry movie targets so `Movie 3` / `Movie 1-6` resolve to
 * the right film instead of any franchise-head hit.
 *
 * @param {string[]} titles
 * @returns {number | null}
 */
export function installmentNumberFromTitles (titles) {
  for (const title of titles || []) {
    // Kara no Kyoukai / Garden of sinners chapter films — "Chapter 3: …" is the
    // installment index, not a trailing bare digit after the franchise head.
    const chapter = String(title || '').match(/\b(?:Chapter|Chapitre|第)\s*(\d{1,2})\b/i)
    if (chapter) {
      const n = Number(chapter[1])
      if (Number.isFinite(n) && n >= 1 && n <= 99) return n
    }
    const m = String(title || '').match(/^(.*[A-Za-z])\s+(\d{1,2})(?:\s*[:~]\s+|\s+[-–—]\s+|$)/)
    if (!m) continue
    // Studio catalog tags ("Ghibli Movie 10") and bare "Movie 3" synonyms are not
    // installment titles — treating them as abs poisoned Whisper of the Heart.
    // Same for "K-On! Episode 14" / "Hourou Musuko Episode 10": TV-slot synonyms on
    // OVA/Special entries, not film installment indexes.
    if (
      /\b(?:movies?|films?|gekijou(?:ban)?|ovas?|oads?|onas?|specials?|episodes?|eps?)\s+\d{1,2}\s*$/i.test(
        String(title)
      )
    ) {
      continue
    }
    const n = Number(m[2])
    if (!(Number.isFinite(n) && n >= 1 && n <= 99)) continue
    const headToks = m[1].trim().split(/\s+/).filter(Boolean).length
    // Short bare "Brand N" (DAICON 4, Macross 7, Wild 7) is title identity — not Movie N.
    // Numbered film series keep a colon subtitle or Chapter/Movie wording
    // (`Break Blade 5: …`, `Towa no Quon 3: …`).
    const looksInstallment = (titles || []).some((t) => {
      const s = String(t || '')
      if (new RegExp(`\\b(?:Chapter|Chapitre|Movies?|Films?)\\s*${n}\\b`, 'i').test(s)) return true
      // Colon after the digit counts only for multi-word franchise heads
      // (`Break Blade 5: …`, `Towa no Quon 3: …`) — not short brands (`Macross 7: …`).
      const colonInst = s.match(new RegExp(`^(.*[A-Za-z])\\s+${n}\\s*[:：]`))
      if (colonInst) {
        const toks = colonInst[1].trim().split(/\s+/).filter(Boolean).length
        if (toks >= 2) return true
      }
      return false
    })
    if (!looksInstallment && headToks < 3) continue
    return n
  }
  return null
}

/**
 * Season number from a bare trailing franchise digit when mappings / `S2` / `2nd Season`
 * wording are absent — e.g. AniList `Thunderbolt Fantasy: Touriken Yuuki 4` while fansubs
 * ship `Thunderbolt Fantasy S4`.
 *
 * Movies and single-episode entries keep that digit as an installment absolute instead
 * (`Broken Blade 5`, `Towa no Quon 3`), so they are excluded here.
 *
 * Part/Cour digits are never seasons (`Oshiri Tantei 7 Part 2` must not become S2 via the
 * trailing `2`, and the franchise `7` after Part strip is the show name — not `S7`).
 *
 * @param {{ format?: string, episodes?: number, title?: { romaji?: string, english?: string, userPreferred?: string }, synonyms?: string[] } | null | undefined} media
 * @returns {number | null}
 */
export function seasonHintFromTrailingDigit (media) {
  if (!media) return null
  const format = String(media.format || '').toUpperCase()
  const eps = Number(media.episodes)
  if (format === 'MOVIE' || eps === 1) return null
  const rawTitles = [
    media.title?.romaji,
    media.title?.english,
    media.title?.userPreferred,
    media.title?.native,
    ...(media.synonyms || [])
  ].filter(Boolean)
  // Cour/Part splits use expand + partHint; do not invent an S{n} from Part's digit or
  // from a leftover series ordinal ("Oshiri Tantei 7" after stripping "Part 2").
  if (rawTitles.some((t) => /\b(?:part|cour)\s*\d+\b/i.test(String(t)))) return null
  // Donghua native titles declare the season in CJK (`完美世界 第五季`) where the romaji
  // is a short `Brand N` below the Latin headToks floor. `normalizeSeasonScript` already
  // rewrites that into `Season N`; without reading it here every cour past the first
  // arrived with no seasonHint and no absolute offset, so continuous-numbered packs of
  // the same production failed the year gate as remakes.
  for (const title of rawTitles) {
    const declared = declaredSeasonFromMediaTitle(title)
    if (Number.isFinite(declared) && declared > 1) return declared
  }
  for (const title of rawTitles) {
    const m = String(title || '').match(/^(.*[A-Za-z])\s+(\d{1,2})$/)
    if (!m) continue
    // "Hourou Musuko Episode 10" is a TV-slot synonym on a Specials entry — not S10.
    // Nor is `Dou Po Cangqiong Specials 3` season 3: the number counts that kind's installments.
    if (/\b(?:episodes?|eps?|specials?|ovas?|oads?|oavs?)\s+\d{1,2}\s*$/i.test(String(title))) continue
    const head = m[1].trim()
    const n = Number(m[2])
    if (!(Number.isFinite(n) && n > 1)) continue
    // Bare "Macross 7" / "Wild 7" — the digit is the show name, not Season 7.
    // Thunderbolt Fantasy: Touriken Yuuki 4 keeps a colon arc (or a long head).
    const hasColonArc = /[:：]/.test(String(title))
    const headToks = head.split(/\s+/).filter(Boolean).length
    if (!hasColonArc && headToks < 3) continue
    return n
  }
  return null
}

/**
 * `Movie 3` / `Movie 1-6` / `Film 2` installment declared on a release line.
 * @param {string} title
 * @returns {{ single: number | null, lo: number | null, hi: number | null }}
 */
export function movieInstallmentFromRelease (title) {
  const m = String(title || '').match(
    /\b(?:Movies?|Films?|Gekijou(?:ban)?)\s*(\d{1,2})(?:\s*[-~–]\s*(\d{1,2}))?\b/i
  )
  if (m) {
    const a = Number(m[1])
    const b = m[2] != null ? Number(m[2]) : NaN
    if (Number.isFinite(b)) {
      return { single: null, lo: Math.min(a, b), hi: Math.max(a, b) }
    }
    if (Number.isFinite(a)) return { single: a, lo: null, hi: null }
  }
  // Chapter films (Kara no Kyoukai) number the same way on scene releases.
  const chapter = String(title || '').match(/\b(?:Chapter|Chapitre|第)\s*(\d{1,2})\b/i)
  if (chapter) {
    const n = Number(chapter[1])
    if (Number.isFinite(n)) return { single: n, lo: null, hi: null }
  }
  return { single: null, lo: null, hi: null }
}

/**
 * Franchise complete / intégrale movie packs covering every chapter film.
 * Used when an installment target (abs > 1) matches the franchise head but the
 * release has no `Movie N` / `Chapter N` token — still a valid way to get that film.
 * @param {string} title
 */
export function isFranchiseCompleteMoviePack (title) {
  const s = String(title || '')
  if (!s) return false
  if (
    /\b(?:full\s*series|int[eé]grale|complete\s*(?:collection|series|box(?:\s*set)?)?|all\s*(?:movies?|films?|chapters?)|movies?\s*(?:collection|box)|filmography)\b/i.test(s)
  ) {
    return true
  }
  // Movie/Film 1–N spanning ≥3 entries is a franchise box, not a single film.
  const mov = movieInstallmentFromRelease(s)
  return mov.lo != null && mov.hi != null && mov.hi - mov.lo >= 2
}

/**
 * Drop complete-pack vocabulary so `Kara no Kyoukai Full Series INTEGRALE` can
 * title-match the franchise head the same way a bare chapter release would.
 * @param {string} title
 * @returns {string}
 */
export function stripFranchisePackMarkers (title) {
  return String(title || '')
    .replace(
      /\b(?:full\s*series|int[eé]grale|complete\s*(?:collection|series|box(?:\s*set)?)?|all\s*(?:movies?|films?|chapters?)|movies?\s*(?:collection|box)|filmography)\b/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Franchise head before a colon/dash chapter subtitle.
 *
 * Chapter films keep AniList titles like `Kara no Kyoukai: Tsuukaku Zanryuu` while
 * complete boxes only say `Kara no Kyoukai` / `The Garden of Sinners`. Matching the
 * head alone recovers those packs without accepting a bare head for a *single*
 * unlabeled chapter rip (that path still requires `isFranchiseCompleteMoviePack`).
 *
 * @param {string[]} titles
 * @returns {string[]}
 */
export function franchiseHeadTitles (titles) {
  /** @type {string[]} */
  const out = []
  const seen = new Set()
  for (const title of titles || []) {
    const s = String(title || '').trim()
    if (!s) continue
    const heads = [
      s.replace(/\s*[:：].*$/u, '').trim(),
      s.replace(/\s+[-–—]\s+(?:Chapter|Chapitre|Movie|Film)\b.*$/iu, '').trim(),
      // Part/Cour film series: keep the arc head before Part N
      // (`Tamayura: Sotsugyou Shashin Part 2 - Hibiki` → `Tamayura: Sotsugyou Shashin`).
      s.replace(/\s+(?:Part|Cour)\s*\d{1,2}\b.*$/iu, '').trim(),
      s.replace(/\s+[-–—]\s+(?:Part|Cour)\s*\d{1,2}\b.*$/iu, '').trim()
    ]
    for (const head of heads) {
      if (!head || head === s) continue
      const key = foldAlnum(head)
      if (!key || key.length < 8 || seen.has(key)) continue
      seen.add(key)
      out.push(head)
    }
  }
  return out
}

/**
 * Reduced stems for the last-resort query, when the full titles matched nothing anywhere.
 *
 * A long AniList title is frequently longer than anything the scene ever typed. Nobody
 * uploads `Soukyuu no Fafner: Dead Aggressor - THE BEYOND` or `Douluo Dalu: Ayin Fuhuo` —
 * they upload `Soukyuu no Fafner` and `Douluo Dalu`, with the entry buried inside a
 * franchise pack. Probing a sample of 36 entries that had audited as "nothing exists on
 * any index", ten of them answered a stem like this with live rows.
 *
 * These are leads, not hits: `Douluo Dalu` returns the main series, which may or may not
 * contain the special the target actually wants. That is the resolver's problem, and
 * deliberately so — the alternative is not finding out at all. The floor of 8 folded
 * characters is what keeps a reduction from collapsing into a one-word prefix search.
 *
 * @param {string[]} titles
 * @returns {string[]} stems that differ from every input title, most specific first
 */
export function parentSearchStems (titles) {
  /** @type {string[]} */
  const out = []
  const seen = new Set((titles || []).map((t) => foldAlnum(t)).filter(Boolean))
  for (const title of titles || []) {
    const s = String(title || '').trim()
    if (!s) continue
    const reduced = [
      // Subtitle after a colon, or after a spaced dash — the two ways AniList joins an
      // arc name onto its franchise.
      s.replace(/\s*[:：].*$/u, ''),
      s.replace(/\s+[-–—]\s+.*$/u, ''),
      // `KING OF PRISM -Your Endless Call-`: the whole subtitle sits inside dashes.
      // R716-1: require whitespace before the opening dash (and non-word/end after the closing dash) so
      // word-internal hyphenated compounds (`Giboshi-ke go Ikkou-sama`, `Ryoutsu-ke San-dai`, `Arale-chan - ...`)
      // are not chopped mid-word before trailing form markers (`Special`, `OVA`, etc.) strip cleanly.
      s.replace(/\s+[-–—](?!\s)[^-–—]+(?<!\s)[-–—](?=\s|[^\p{L}\p{N}]|$).*$/u, ''),
      // Trailing form markers and installment digits, which the scene folds into the
      // franchise release rather than naming separately.
      // `Pilot` (`TIGER & BUNNY Pilot`, inside `[Commie] Tiger & Bunny (1-25 Complete) + Pilot`), `Episode 0` / `Prologue`
      // (`SOS TV Walpurgis Night Fever Episode 0`), and `(The) Animation` (`Saki Biyori Animation`) too: open-work 8.30 / R692-1.
      s.replace(/\s+(?:OVAs?|ONAs?|Specials?|Movie|Film|Picture\s+Drama|Recap|Mini\s*Anime|Pilot|Prologue|Episode\s*0{1,2}|(?:The\s+)?Animation)\b.*$/iu, ''),
      // R654-2: Trailing Mk/Mark installment marker (`Mobile Suit SD Gundam Mk. IV` → `Mobile Suit SD Gundam`).
      s.replace(/\s+M(?:k\.?|ark)\s*[-–—.\s]?(?:[IVX]{1,4}|\d{1,2})\b.*$/iu, ''),
      // Numbered franchise film (`Pokemon Movie 6`, `Naruto Movie 3`): `<Franchise> Movies` finds the franchise film collection.
      // Preserve an accented spelling of `<Franchise>` from the show's own titles (`Pokémon Movies` alongside `Pokemon Movie 6`).
      ...((() => {
        const m = /^(.+?)\s+movie\s+0*\d{1,2}$/i.exec(s)
        if (!m || foldAlnum(m[1]).length < 5) return []
        const head = m[1].trim()
        const headKey = foldAlnum(head)
        const accented = (titles || []).map((t) => String(t || '').trim().split(/\s*[:：\-–—]\s*/)[0].trim())
          .find((p) => p !== head && foldAlnum(p) === headKey)
        return accented ? [`${accented} Movies`, `${head} Movies`] : [`${head} Movies`]
      })()),
      stripSeasonWords(s).body.replace(/\s+\d{1,2}$/u, '')
    ]
    for (const raw of reduced) {
      const head = String(raw || '').replace(/\s{2,}/g, ' ').trim()
      if (!head || head === s) continue
      const key = foldAlnum(head)
      const bareFilm = foldAlnum(head.replace(/^(?:gekijou?ban|eiga)\s+/i, ''))
      if (!key || key.length < 8 || seen.has(key) || (bareFilm && bareFilm !== key && seen.has(bareFilm))) continue
      seen.add(key)
      out.push(head)
    }
  }
  return out
}

/**
 * Drop `Movie N` / `Chapter N` (and a leftover bare `Chapter` after anitomy eats the
 * digit) so installment releases still title-match the franchise head.
 * @param {string} title
 */
export function stripFilmInstallmentMarkers (title) {
  return String(title || '')
    .replace(
      /\b(?:Movies?|Films?|Gekijou(?:ban)?|Chapter|Chapitre|第)\s*\d{1,2}(?:\s*[-~–]\s*\d{1,2})?\b/gi,
      ' '
    )
    .replace(/\b(?:Chapter|Chapitre)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * True when a Roman numeral that `releaseSeasonFromTitle` would read is actually part of
 * the show's own name (`Combattler V`, `Mobile Suit Gundam ZZ` is Arabic — but `V`/`II`
 * as a franchise suffix). Without this, Combattler V reads as season 5 and every release
 * of the one show that exists is rejected as the wrong season.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function romanSeasonIsTitleIdentity (releaseTitle, targetTitles) {
  const raw = normalizeSeasonScript(releaseTitle).replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ')
  // An explicit Arabic season tag is never "the name".
  if (/\bS(?:eason)?\s*\d{1,2}\b/i.test(raw)) return false
  if (/\b(?:seasons?|saison|stagione|temporada|staffel)\s*\d{1,2}\b/i.test(raw)) return false
  const m = raw.match(ROMAN_SEASON_RE)
  if (!m?.[1]) return false
  const tok = String(m[1])
  // Same Roman word in a target title — end ("Combattler V") or mid ("Lupin III 3DCG").
  // Requiring end-only missed every Lupin III release: III sits before "3DCG" / "Master File".
  const re = new RegExp(`(?:^|\\s)${tok}(?=\\s|$|\\s*[:~(\\-])`, 'i')
  return (targetTitles || []).some((t) => re.test(String(t || '').replace(/\[[^\]]*\]/g, ' ')))
}

/**
 * Whether a title's closing numeral (`numeral`: `V`, `X`, `II`) belongs to the work's *name* rather than numbering a season:
 * every catalog form of the title carries it (romaji, English, native: `Chou Denji Robo Combattler V`, `Combattler V`,
 * `超電磁ロボ コン・バトラーV`), and the catalog records the work's relations with no prequel or parent among them, so there is no
 * earlier season for the numeral to count on from (`Sonic X`, `Voltes V`, `BEYBLADE X`).
 *
 * The string alone cannot say it: `Overlord II` and `Log Horizon II` carry their numeral in every form too. What separates
 * them is the prequel AniList records. Relations not given (an empty or missing list) answer nothing, so the numeral stays a
 * season there.
 *
 * @param {any} media an AniList media (title, relations)
 * @param {string} numeral the Roman numeral the title closes with
 * @returns {boolean}
 */
export function titleNumeralIsShowName (media, numeral) {
  const token = String(numeral || '').trim()
  if (!/^[IVX]+$/.test(token)) return false
  const edges = media?.relations?.edges
  if (!Array.isArray(edges) || !edges.length) return false
  if (edges.some((edge) => edge?.relationType === 'PREQUEL' || edge?.relationType === 'PARENT')) return false
  const forms = [media?.title?.romaji, media?.title?.english, media?.title?.native]
    .map((title) => String(title || '').normalize('NFKC').trim()).filter(Boolean)
  const re = new RegExp(`(?<![A-Za-z0-9])${token}(?![A-Za-z0-9])`)
  return forms.length > 0 && forms.every((title) => re.test(title))
}

/**
 * True when `seasonNum` is a title-identity digit on the target (Macross 7 / Wild 7),
 * not a Season N tag. Mirrors `romanSeasonIsTitleIdentity` for Arabic digits that
 * `releaseSeasonFromTitle` otherwise lifts as seasons.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @param {number} seasonNum
 * @returns {boolean}
 */
export function arabicSeasonIsTitleIdentity (releaseTitle, targetTitles, seasonNum) {
  const n = Number(seasonNum)
  if (!(Number.isFinite(n) && n > 1 && n <= 99)) return false
  const raw = String(releaseTitle || '')
  if (/\bS(?:eason)?\s*\d{1,2}\b/i.test(raw)) return false
  if (/\b(?:seasons?|saison|stagione|temporada|staffel)\s*\d{1,2}\b/i.test(raw)) return false
  // `3x3 Eyes`: anitomy lifts the brand digit as season/episode 3.
  if (compoundBrandDigitIsTitleIdentity(raw, targetTitles, n)) return true
  return (targetTitles || []).some((t) => {
    const m = String(t || '').match(new RegExp(`^(.*[A-Za-z])\\s+${n}(?:\\s*[:~]|\\s+[-–—]|$)`, 'i'))
    if (!m) return false
    const headToks = m[1].trim().split(/\s+/).filter(Boolean).length
    // Same boundary as seasonHintFromTrailingDigit: short bare "Name N" is the name.
    return !/[:：]/.test(String(t)) && headToks < 3
  })
}

/**
 * True when `digit` is only the brand compound `NxN` / `N×N` shared by release and
 * target (`3x3 Eyes`). Anitomy reports those as season/episode N.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @param {number} digit
 * @returns {boolean}
 */
export function compoundBrandDigitIsTitleIdentity (releaseTitle, targetTitles, digit) {
  const n = Number(digit)
  if (!(Number.isFinite(n) && n >= 1 && n <= 9)) return false
  const brand = new RegExp(`(?:^|\\D)${n}\\s*[x×]\\s*${n}(?:\\D|$)`, 'i')
  if (!brand.test(String(releaseTitle || ''))) return false
  return (targetTitles || []).some((t) => brand.test(String(t || '')))
}

/**
 * Parenthetical anthology inventories (`… (Broken down film, …, Memory, …)`) list
 * constituent shorts. Ordinary title match refuses short names inside long lines;
 * this recovers the pack when it literally names the target.
 *
 * Also recovers unlabeled Tezuka experimental / sakuhin anthologies for classic
 * short films that only exist inside those packs on Nyaa.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function anthologyListsTargetTitle (releaseTitle, targetTitles) {
  const raw = String(releaseTitle || '')
  const m = raw.match(/\(([^)]{40,})\)/)
  if (m) {
    const items = m[1]
      .split(/[,;/|]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3)
    if (items.length >= 4) {
      for (const t of targetTitles || []) {
        const want = String(t || '').trim()
        if (want.length < 4) continue
        const wf = foldAlnum(want)
        if (wf.length < 4) continue
        for (const item of items) {
          const itemFa = foldAlnum(item)
          if (itemFa === wf) return true
          if (titlesLooselyMatch(item, want)) return true
        }
      }
    }
  }
  // Unparenthesized festival bills: `3 Short Films: A Bite of Bone/ Anxious Body/ Bird
  // in the Peninsula`. Same inventory, no wrapping parens, slash-separated.
  {
    const bill = String(raw).match(/\b(?:short\s+films?|films?|shorts)\s*:\s*(.+)$/i)
    if (bill) {
      const items = bill[1]
        .split(/\s*\/\s*/)
        .map((s) => s.trim())
        .filter((s) => foldAlnum(s).length >= 8)
      if (items.length >= 3) {
        for (const t of targetTitles || []) {
          const want = String(t || '').trim()
          const wf = foldAlnum(want)
          if (wf.length < 8) continue
          if (items.some((item) => foldAlnum(item) === wf)) return true
        }
      }
    }
  }
  // Dual packs join two titled works with `&` / `+`:
  // `[Alex28] Runway de Waratte Mini Anime SP1-42 & Chiyuki no Fashion Check SP1-9`
  // The headline is the first work; the second is only named after the joiner, so the
  // primary title gate never sees it. Require both sides to look like titles (≥10 folded)
  // so a quality tag (`FLAC & AAC`) cannot manufacture a hit.
  //
  // `Season 1 + Specials` is not a dual pack — the right half is a pack marker. Segments
  // that open on season/extra/quality vocabulary are dropped. A shorter segment also
  // cannot claim a longer target (`Scrap Diary` ⊈ `Scrap Diary 3` / FETISH DOLL).
  {
    const PACK_HEAD_RE =
      /^(?:season\s*\d|specials?|ovas?|oads?|oavs?|movies?|films?|extras?|uncensored|censored|bdrips?|web-?dl|hevc|x26[45]|dvd|bluray|remux)\b/i
    const dual = raw
      .replace(/\[[^\]]*\]/g, ' ')
      .split(/\s*(?:&|\+)\s+/)
      .map((s) => s.trim())
      .filter((s) => {
        const f = foldAlnum(s)
        if (f.length < 10) return false
        const head = String(s || '')
          .replace(/^\(+/, '')
          .trim()
        return !PACK_HEAD_RE.test(head)
      })
    if (dual.length >= 2) {
      for (const t of targetTitles || []) {
        const want = String(t || '').trim()
        if (want.length < 4) continue
        const wantF = foldAlnum(want)
        // Short one-word brands (`Dwelling`) appear as ordinary English inside episode
        // titles; dual-pack recovery is for named works, not dictionary words.
        if (wantF.length < 10) continue
        for (const item of dual) {
          if (!titlesLooselyMatch(item, want)) continue
          // Segment must be at least as specific as the target name.
          if (foldAlnum(item).length >= wantF.length) return true
        }
        // Split identity across the joiner: `Green Green DVD Special Footage Pack +
        // Character DVD` never puts the whole AniList name on one side. Require every
        // content token of a long target (≥3 tokens, fold ≥16) to appear on the line.
        const wantToks = releaseIdentityTokens(want).filter((tok) => tok.length >= 3)
        if (wantToks.length >= 3 && wantF.length >= 16) {
          const lineToks = new Set(releaseIdentityTokens(raw))
          if (wantToks.every((tok) => lineToks.has(tok))) return true
        }
      }
    }
  }
  // Tezuka experimental / sakuhin anthologies that omit the per-film inventory.
  // These volumes are the only public rips of many 1960s shorts (`Memory`, `Jumping`).
  if (
    /\b(?:Tezuka|手塚)\b/i.test(raw) &&
    /\b(?:Experimental|Jikken|Sakuhin|作品|Animation\s+Hen|Short\s+Films?|Films?\s+Collection)\b/i.test(raw)
  ) {
    return (targetTitles || []).some((t) => {
      const want = String(t || '').trim()
      if (want.length < 4) return false
      if (foldAlnum(raw).includes(foldAlnum(want))) return true
      // One-word short brands: the unlabeled experimental volume is the release.
      const wf = foldAlnum(want)
      return !/\s/.test(want) && wf.length >= 4 && wf.length <= 10
    })
  }
  // Slash inventories outside parentheses: `3 Short Films: A Bite of Bone/ Anxious Body/
  // Bird in the Peninsula`. Same job as the parenthetical inventory above.
  {
    const parts = raw
      .replace(/\[[^\]]*\]/g, ' ')
      .split(/\s*\/\s*/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3)
    if (parts.length >= 3) {
      const items = parts.map((p, i) =>
        i === 0
          ? p
              .replace(/^.*?\b(?:short\s+)?films?\s*:\s*/i, '')
              .replace(/^.*?:\s+/, '')
              .trim()
          : p
      )
      for (const t of targetTitles || []) {
        const want = String(t || '').trim()
        if (want.length < 4) continue
        const wf = foldAlnum(want)
        if (wf.length < 8) continue
        for (const item of items) {
          if (!item) continue
          if (foldAlnum(item) === wf) return true
          if (titlesLooselyMatch(item, want)) return true
        }
      }
    }
  }
  return false
}

/**
 * Alias segments a scene row carries *beside* its headline name.
 *
 * Web-rip groups (ToonsHub, VARYG, Gecko, DouQi, Tsundere-Raws, …) publish under the
 * streaming service's English name and append the original title as a tail — inside a
 * trailing parenthetical, or after a `|`:
 *
 *   [ToonsHub] Elegy for the Henchmen Fist of the North Star S01E16 … (Hokuto no Ken:
 *              Kenou-gun Zako-tachi no Banka Part 2, Multi-Subs)
 *   [gugugaga] Gratitude of the Crane in Timeless (Tsuru ga Mau Yoru ni) [Web 1080p AAC]
 *   [DouQi]    Legend of Xianwu (Xian Wu Chuan | Xianwu Dizun) [01-26 END] [1080p]
 *
 * Anitomy reports the headline as `animeTitle` and either drops the tail or swallows it
 * whole, so the ordinary title gate is never shown the one spelling that would match —
 * the entry's own AniList title, spelled out in full, sitting right there on the row.
 *
 * @param {string} releaseTitle full release line
 * @returns {string[]} candidate alias strings, longest first
 */
export function releaseAliasSegments (releaseTitle) {
  const raw = String(releaseTitle || '')
  if (!raw) return []
  // Leading `[Group]` is the fansub tag, not an alias. Matching it let `[Monorail] Just
  // Because!` satisfy a film literally titled `Monorail`.
  const body = raw.replace(/^\s*\[[^\]]*\]\s*/, '')
  const groups = []
  // Delimited groups only. A bare line is the release's own name, and splitting that on
  // punctuation would turn every subtitle into a claim to be a separate work.
  for (const m of body.matchAll(/\(([^()]{2,})\)/g)) groups.push(m[1])
  for (const m of body.matchAll(/\[([^[\]]{2,})\]/g)) groups.push(m[1])
  // `|` is unambiguous as an alt-title separator in scene names, so the whole line may be
  // split on it — that is how Gecko/HuangSubs attach the romaji name to an English one.
  if (body.includes('|')) for (const part of body.split('|')) groups.push(part)
  if (/\s\/\s/.test(body)) for (const part of body.split(/\s+\/\s+/)) groups.push(part)
  const out = new Set()
  for (const g of groups) {
    for (const seg of String(g).split(/[,;|/、･·]|\s[-–—]\s/)) {
      const s = seg.replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim()
      if (s) out.add(s)
    }
  }
  return [...out].sort((a, b) => b.length - a.length)
}

/**
 * True when one of the release's alias segments *is* one of the target's own titles.
 *
 * Deliberately exact fold-equality, never containment. An alias tail is precisely where
 * a franchise lists its other entries, so containment here would hand every sub-arc its
 * parent's releases: `Fei Ren Zai: Lichun Pian` has to keep refusing `(非人哉; Fei Ren
 * Zai)`, and it does, because the two strings are not equal. The same reason rules out
 * matching a segment against a *prefix* of a title or vice versa.
 *
 * A floor of 6 folded characters keeps decoration (`Movie`, `Batch`, `Dual-Audio`, a
 * bare year) from ever being long enough to collide with a real title.
 *
 * This answers "does the row name this work" only. Season, part and episode gates all
 * run afterwards on the full line, so an alias tail naming the franchise head cannot
 * smuggle a sequel's episode past them.
 *
 * A dash inside a tail can join a name to its own subtitle as well as separate two names: `(Shingeki no Kyojin - The Final
 * Season)` names the Final Season, and its head alone is the season-1 entry's title. So a name read off one side of a dash counts
 * only when no other side carries a sequel marker (`SEQUEL_MARKER_WORD_RE`: final, second, next, ...) that none of the entry's own
 * names carries; any other side (`TV Series [2000]`, a translation such as `The Buried Tree Devil`) leaves it a name. The item read
 * whole (`Shingeki no Kyojin - The Final Season` for an entry filed `Shingeki no Kyojin: The Final Season`) counts as one name.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function releaseAliasNamesTarget (releaseTitle, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return false
  const wanted = new Set()
  for (const t of targetTitles) {
    const fa = foldAlnum(t)
    if (fa.length >= 6) wanted.add(fa)
  }
  if (!wanted.size) return false
  const named = (/** @type {string} */ s) => { const fa = foldAlnum(s); return fa.length >= 6 && wanted.has(fa) }
  const latinWords = (/** @type {string} */ s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  const ownWords = new Set(targetTitles.flatMap(latinWords))
  const addsInstallment = (/** @type {string} */ s) => latinWords(s).some((w) => SEQUEL_MARKER_WORD_RE.test(w) && !ownWords.has(w))
  for (const item of releaseAliasItems(releaseTitle)) {
    if (named(item)) return true
    const sides = item.split(/\s[-–—]\s/).map((s) => s.trim()).filter(Boolean)
    if (sides.length <= 1) continue
    if (sides.some((side, i) => named(side) && sides.every((other, j) => j === i || !addsInstallment(other)))) return true
  }
  return false
}

/** Installment words an own name may carry (`Kanketsu-hen`, `Season 3`, `Part 2`). */
const INSTALLMENT_IN_NAME_RE = /^(?:hen|kanketsu|season|part|cour)$/

/**
 * The headline is one of the entry's own names with an installment of its own added (`Attack on Titan: The Final Season`,
 * `Shingeki no Kyojin (The Final Season)`, `Attack on Titan (Shingeki no Kyojin) The Final Season`): what is left once every own
 * name is taken out carries a sequel marker (`SEQUEL_MARKER_WORD_RE`: final, second, next, zero, gaiden, ii, ...) that no own
 * name carries. Such a headline names a later installment of the name, and an alias tail that is the bare name (`| Shingeki no
 * Kyojin`, `(Attack on Titan - 60)`) adds nothing that makes the row this entry's (resolve.js `namedByAlias`). Any other leftover
 * (an episode title, `Full Original Series`, a long romaji the catalog lacks) says nothing about the installment and is no veto.
 * False when the headline holds no own name whole (`Elegy for the Henchmen Fist of the North Star`, whose tail carries the
 * identity), or no latin words.
 * @param {string} headline the parsed title
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function headlineAddsInstallment (headline, targetTitles) {
  const words = (/** @type {string} */ s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  const head = words(headline)
  if (!head.length) return false
  // Own names in latin script: a title written in another script (`スレイヤーズ EVOLUTION-R`) read as its latin fragment is no name; a
  // symbol inside a latin title (`Saiki Kusuo no Ψ-nan`) is not another script.
  const latinOnly = (/** @type {string} */ t) => !/[Ѐ-ӿ֐-ۿ฀-๿ᄀ-ᇿ぀-ヿ㐀-鿿가-힯ｦ-ﾟ]/.test(String(t || ''))
  const names = [...new Set((targetTitles || []).filter(latinOnly).map((t) => words(t).join(' ')).filter((n) => n.replace(/ /g, '').length >= 6))]
    .sort((a, b) => b.length - a.length)
  let rest = ` ${head.join(' ')} `
  let found = false
  for (const name of names) {
    const at = rest.indexOf(` ${name} `)
    if (at < 0) continue
    found = true
    // The headline holds an own name that is itself an installment (`Saiki Kusuo no Psi-nan: Kanketsu-hen`): it names this entry's
    // installment, and a gloss beside it (`Final Arc`) adds none.
    if (name.split(' ').some((w) => INSTALLMENT_IN_NAME_RE.test(w) || SEQUEL_MARKER_WORD_RE.test(w))) return false
    rest = rest.split(` ${name} `).join(' ')
  }
  if (!found) return false
  const ownWords = new Set(names.flatMap((n) => n.split(' ')))
  return rest.trim().split(' ').filter(Boolean).some((w) => SEQUEL_MARKER_WORD_RE.test(w) && !ownWords.has(w))
}

/**
 * The alias items of a release line as `releaseAliasSegments` reads them, before the split on a dash (which
 * `releaseAliasNamesTarget` weighs itself): each delimited group split on the list separators, entities decoded.
 * @param {string} releaseTitle
 * @returns {string[]}
 */
function releaseAliasItems (releaseTitle) {
  const body = String(releaseTitle || '').replace(/^\s*\[[^\]]*\]\s*/, '')
  const groups = []
  for (const m of body.matchAll(/\(([^()]{2,})\)/g)) groups.push(m[1])
  for (const m of body.matchAll(/\[([^[\]]{2,})\]/g)) groups.push(m[1])
  if (body.includes('|')) for (const part of body.split('|')) groups.push(part)
  if (/\s\/\s/.test(body)) for (const part of body.split(/\s+\/\s+/)) groups.push(part)
  const out = new Set()
  for (const g of groups) {
    for (const seg of String(g).split(/[,;|/、･·]/)) {
      const s = seg.replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim()
      if (s) out.add(s)
    }
  }
  return [...out]
}

/**
 * The release's own name where an original-script alias follows it: the line before a ` / `, `／` or ` - ` the native name opens,
 * or before a parenthetical in that script, its tags dropped (`Hatsu Inu The Animation [Engsub] / 初犬 The Animation`, `Suki de
 * Suki de, Suki de The Animation (好きで好きで, すきで THE ANIMATION) 01-02`). Anitomy keeps the alias in the title, so the title gate
 * never reads the name alone. Null when no native-script alias follows a latin name.
 * @param {string} releaseTitle
 * @returns {string | null}
 */
export function headlineBesideNativeAlias (releaseTitle) {
  const body = decodeHtmlEntities(String(releaseTitle || '')).replace(/^\s*(?:\[[^\]]*\]\s*)+/, '')
  const at = [...body.matchAll(/\s[/\-–—]\s|／|\([^()]*\)|\[[^[\]]*\]/g)].find((m) => /^[([]/.test(m[0])
    ? CJK_RE.test(m[0])
    : CJK_RE.test(body.slice(m.index + m[0].length).split(/\s[/\-–—]\s|[[(]/)[0]))
  if (!at) return null
  const head = body.slice(0, at.index).replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
  return head && !CJK_RE.test(head) ? head : null
}

/**
 * Scene and product vocabulary. A tail carries these for packaging reasons, so they are
 * never evidence about *which* work the row is — `Kasumin Season 1` beside a `Kasumin`
 * headline says nothing at all, and reading `Season` as a word of the tail's own made it
 * look like a different work.
 */
const RELEASE_VOCAB_RE =
  /^(?:seasons?|parts?|cour|series|complete|batch|movies?|films?|ovas?|oads?|oavs?|onas?|specials?|episodes?|dual|audio|multi|subs?|subbed|dubs?|dubbed|hardsubs?|softsubs?|remux|bluray|bdrip|dvdrip|webrip|webdl|hevc|avc|x264|x265|aac|flac|opus|ddp|uncensored|repack|raws?|vol|volume|disc|extras|english|japanese|chinese|korean)$/

/**
 * The row's alias tail names a *sibling* of this entry, so the headline is packaging.
 *
 * A franchise head that is also the head of every sibling season satisfies the title
 * gate for all of them at once: the entry's own name is that head with a qualifier
 * glued on the front, which is suffix containment, which `titlesLooselyMatch` allows.
 * `Catch! Teenieping` therefore matches Twinkle / Secret / Dessert / Princess Catch!
 * Teenieping, and season 1's episode 1 was accepted by six entries. Lupin III ⊂ Lupin
 * III: Part 6 and Kanojo Okarishimasu ⊂ its Date Movie are the same shape — most of the
 * hand-maintained do-not-assign list is this one defect, filed one show at a time.
 *
 * Which of the siblings a row belongs to is written on the row. Web-rip groups publish
 * under the head and put the real work name in a parenthetical or after a `|`, exactly
 * the tail `releaseAliasSegments` reads. When that tail names a work and the work is not
 * this target, the tail is the identity and the head is the container.
 *
 * Narrow on purpose, because the containing direction is also how a release legitimately
 * shortens a subtitled title (`Unlimited Blade Works` for `Fate/stay night: Unlimited
 * Blade Works`). Four conditions have to hold together:
 *   - the entry never goes by the headline itself (no fold-equal title), and
 *   - some target title *is* the headline with ≥3 characters of qualifier in front, and
 *   - that qualifier appears nowhere on the row — the word this entry owns and its
 *     siblings do not is the whole evidence that the row is its, so a row that utters
 *     it is kept whatever else it carries, and
 *   - the tail names the franchise in different words: it shares a word with the
 *     headline and adds one of its own. `(Catch! Tiniping)` beside a `Catch! Teenieping`
 *     headline is a competing spelling of the work; `(Japanese Dub)` and `(Multi-Subs)`
 *     share nothing and never reach the veto.
 *
 * Transliteration is why the tail is compared word-wise rather than by loose match:
 * Teenieping and Tiniping are the same name and no fold in this file unifies them.
 *
 * A tail that *is* this entry under another spelling is not a sibling, so the test
 * against the target's own names is the loose one, not the exact one
 * `releaseAliasNamesTarget` uses. `[Royal Space Force Wings of the Honneamise]` sits
 * beside a `Honneamise no Tsubasa` headline with the entry filed as `Royal Space Force:
 * The Wings of Honnêamise` — a word order and an article apart, and the same film.
 *
 * That reprieve cannot be granted on the strength of the very containment being judged,
 * or nothing is ever vetoed: `Catch! Tiniping` loosely matches `Banjjagbanjjag Catch!
 * Tiniping` for the same reason the headline matched it. So a tail that relates to the
 * entry's name only by wearing a qualifier in front of it is not a spelling of the
 * entry — it is the head again, and the veto stands.
 *
 * @param {string} releaseTitle full release line
 * @param {string} headline the parsed title the gate matched on
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function releaseAliasNamesSibling (releaseTitle, headline, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return false
  const head = foldAlnum(headline)
  if (head.length < 6) return false
  const rowFold = foldAlnum(releaseTitle)
  /** `inner` is `outer` with ≥3 characters of qualifier glued on the front. */
  const qualifiedSuffixOf = (inner, outer) =>
    outer.length - inner.length >= 3 && outer.endsWith(inner)
  const owned = new Set()
  const qualifiers = []
  for (const t of targetTitles) {
    const fa = foldAlnum(t)
    if (!fa) continue
    // The entry goes by the bare head. Then the head is its identity, not a container.
    if (fa === head) return false
    if (fa.length >= 6) owned.add(fa)
    if (qualifiedSuffixOf(head, fa)) qualifiers.push(fa.slice(0, fa.length - head.length))
  }
  if (!qualifiers.length) return false
  // Row says `Twinkle` — it is Twinkle's, and the head is beside the point.
  for (const q of qualifiers) if (rowFold.includes(q)) return false

  const words = (s) =>
    new Set(
      String(s || '')
        .split(/[^a-z0-9]+/i)
        .map((w) => foldAlnum(w))
        .filter((w) => w.length >= 4 && !RELEASE_VOCAB_RE.test(w))
    )
  const headWords = words(headline)
  if (!headWords.size) return false
  for (const seg of releaseAliasSegments(releaseTitle)) {
    const fa = foldAlnum(seg)
    if (fa.length < 10 || fa === head || owned.has(fa)) continue
    let shared = false
    let ofItsOwn = false
    for (const w of words(seg)) {
      if (headWords.has(w)) shared = true
      else ofItsOwn = true
    }
    if (!(shared && ofItsOwn)) continue
    const namesThisEntry = targetTitles.some((t) => {
      const ft = foldAlnum(t)
      return ft && !qualifiedSuffixOf(fa, ft) && titlesLooselyMatch(seg, t)
    })
    if (namesThisEntry) continue
    return true
  }
  return false
}

/**
 * True when the release names this chapter film specifically (Epilogue / Shuushou /
 * Chapter 8 / Movie N), not only the franchise head. Lets installment targets accept a
 * labeled single-chapter rip without requiring a full-series pack marker.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @param {number} abs
 * @returns {boolean}
 */
export function releaseNamesInstallmentFilm (releaseTitle, targetTitles, abs) {
  const n = Number(abs)
  if (!(Number.isFinite(n) && n > 1)) return false
  const raw = String(releaseTitle || '')
  const rawFa = foldAlnum(raw)
  if (!rawFa) return false

  for (const t of targetTitles || []) {
    const title = String(t || '').trim()
    if (!title) continue
    // Colon subtitle is the chapter identity (`…: Epilogue`, `…: Shuushou`).
    const colonParts = title.split(/[:：]/)
    if (colonParts.length >= 2) {
      const sub = colonParts.slice(1).join(' ').trim()
      const subFa = foldAlnum(sub)
      if (subFa.length >= 6 && (rawFa.includes(subFa) || titlesLooselyMatch(raw, sub))) {
        return true
      }
    }
    // English "Chapter N" in both title and release.
    const ch = title.match(/\bChapter\s*(\d{1,2})\b/i)
    if (ch && Number(ch[1]) === n && new RegExp(`\\bChapter\\s*${n}\\b`, 'i').test(raw)) {
      return true
    }
  }

  // `Kara no Kyoukai 8: Shuushou` / `Movie 3` beside a matching franchise head.
  const mov = movieInstallmentFromRelease(raw)
  if (mov.single === n || (mov.lo != null && mov.hi != null && n >= mov.lo && n <= mov.hi)) {
    const heads = franchiseHeadTitles(targetTitles)
    const packTitles = heads.length ? [...targetTitles, ...heads] : targetTitles
    if (releaseMatchesTargetTitles(raw, packTitles) || heads.some((h) => titlesLooselyMatch(raw, h))) {
      return true
    }
  }
  return false
}

/**
 * Soften Hepburn drift (Toukyuujo ↔ Toukyuujyo) by dropping y before a vowel,
 * and long-vowel ee/ei pairs (Juubee-chan ↔ Juubei-chan).
 *
 * @param {string} title
 * @returns {string}
 */
export function foldRomanization (title) {
  return foldAlnum(title)
    .replace(/y(?=[aeiou])/g, '')
    .replace(/ee/g, 'ei')
}

/**
 * Collapse wapuro long vowels: `Ryuusui` → `rusui`, `Hoozuki` → `hozuki`, `Toukyou` → `toko`.
 *
 * Long vowels get written three ways and all three are in live use for the same show —
 * macron (`Ryūsui`, AniList romaji), doubled letter (`Ryuusui`, wapuro / most fansubs), and
 * bare (`Ryusui`, English releases). `foldAlnum` already strips the macron to a bare vowel,
 * so only the doubled spelling drifts, and it drifts away from *both* of the others.
 *
 * This is a separate key rather than a change to `foldRomanization` on purpose. Collapsing
 * in place shortens every key, which silently moves titles across the length thresholds in
 * `titlesLooselyMatch` — measured against the probe corpus that dropped 39 acceptances that
 * have nothing to do with romanization. As an extra key it can only ever add a match.
 * @param {string} title
 * @returns {string}
 */
export function foldLongVowels (title) {
  return foldRomanization(title)
    .replace(/ou/g, 'o')
    .replace(/uu/g, 'u')
    .replace(/oo/g, 'o')
}

/**
 * Extra Hepburn / fansub drift for match keys only.
 *
 * - Drop connector `yori` ("Kotoura-san Yori - Haruka no Heya").
 * - On romaji-looking titles: l↔r, shima↔jima, soft `u` between consonants
 *   ("Parol no Mirai Shima" ↔ "Paroru no Miraijima").
 *
 * @param {string} title
 * @returns {string}
 */
export function softHepburnFold (title) {
  const spaced = foldPunctuation(String(title || '')).replace(/\byori\b/gi, ' ')
  let s = foldRomanization(spaced)
  if (/\b(?:no|wo|ga|ni|to|wa|o|de|mo|yori)\b/i.test(spaced)) {
    s = s.replace(/l/g, 'r')
    s = s.replace(/shima/g, 'jima')
    s = s.replace(/([bcdfghjkmnpqrstvwxyz])u(?=[bcdfghjkmnpqrstvwxyz])/g, '$1')
  }
  return s
}

/**
 * Shared folded prefix length — same franchise entry with different subtitle tails
 * ("Chuunibyou…Ren: Saisei…" ↔ "…Ren - The Rikka Wars").
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function commonFoldPrefixLen (a, b) {
  const n = Math.min(a.length, b.length)
  let i = 0
  while (i < n && a.charAt(i) === b.charAt(i)) i++
  return i
}

/**
 * Words that name the *medium* rather than the work, in either language. Longer than the
 * format tags in `TITLE_NOISE_TOKENS`, and only ever consulted by `divergentBrandWords`,
 * where a medium word on one side and its translation on the other reads as two rival
 * brands: AniList's `… FULLDIVE - Opening Eizou` against the release's `… FULLDIVE -
 * Opening video` is one opening, named twice. `Opening` and `Ending` are deliberately
 * absent — those distinguish two real extras from each other.
 */
const MEDIUM_WORDS = new Set(['video', 'eizou', 'eizo', 'animation', 'anime'])

/**
 * The word a string continues with once `foldedPrefixLen` folded characters are consumed,
 * or `''` when the prefix stops mid-word. Folding drops the spaces, so the boundary has to
 * be read back off the unfolded form.
 * @param {string} raw
 * @param {number} foldedPrefixLen
 * @returns {string}
 */
function wordAfterFoldedPrefix (raw, foldedPrefixLen) {
  const s = String(raw || '')
  let seen = 0
  for (let i = 0; i < s.length; i++) {
    if (/[a-z0-9]/i.test(s.charAt(i))) seen++
    if (seen < foldedPrefixLen) continue
    const rest = s.slice(i + 1)
    // Mid-word: the very next character continues the token the prefix cut through.
    if (/^[a-z0-9]/i.test(rest)) return ''
    return (rest.match(/[a-z0-9]+/i) || [''])[0]
  }
  return ''
}

/**
 * Two titles that share a long prefix and then name *different brands*.
 *
 * `Super Electromagnetic` is 20 folded characters and is the shared English gloss of two
 * unrelated Robot Romance shows, so the shared-prefix branch married Combattler V to a
 * Voltes V release. Raising the threshold instead cost 64 real matches on the probe corpus
 * (`The Island of Giant Insects` ↔ `… Movie`, `Kimetsu no Yaiba` ↔ `… Mugen Ressha-hen`)
 * and recovered nothing, because the legitimate pairs sit in the same 20-23 band.
 *
 * What separates them is where the two strings go next. A subtitle the other side merely
 * omits continues mid-word, or into release noise (`WEB`, `BD`) and format words the
 * matcher already knows are not names. Two brands diverge into two *content* words, each
 * missing from the other side entirely — `Robo Combattler` against `Machine Voltes`.
 *
 * @param {string} a unfolded latin match form
 * @param {string} b unfolded latin match form
 * @param {number} prefix shared folded prefix length
 * @returns {boolean}
 */
function divergentBrandWords (a, b, prefix) {
  const wa = wordAfterFoldedPrefix(a, prefix)
  const wb = wordAfterFoldedPrefix(b, prefix)
  // A brand is a word. Short continuations are tags ("OVA", "WEB", "II"), anything
  // carrying a digit is an episode number, a resolution, or a CRC the bracket keeper let
  // through (`[7D25ADF1]`), and `TITLE_NOISE_TOKENS` is the format vocabulary the matcher
  // already knows never names a show — `… Giant Insects Movie` is the same work as
  // `… Giant Insects`, so the entry's own `Movie` must not read as a rival brand.
  const isBrandWord = (w) =>
    /^[A-Za-z]{4,}$/.test(w) &&
    !TITLE_NOISE_TOKENS.has(w.toLowerCase()) &&
    !MEDIUM_WORDS.has(w.toLowerCase())
  if (!isBrandWord(wa) || !isBrandWord(wb)) return false
  const mentions = (hay, word) => {
    const w = foldAlnum(word)
    return String(hay || '')
      .split(/[^A-Za-z0-9]+/)
      .some((t) => foldAlnum(t) === w)
  }
  // A word the other side also uses is a shared descriptor, not a competing name.
  return !mentions(b, wa) && !mentions(a, wb)
}

/**
 * Tight compare for AL ↔ Nyaa titles. Avoids short-substring false positives.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
/**
 * True when two titles are made of exactly the same tokens in a different order.
 *
 * Deliberately strict — this is a reordering test, not a similarity test:
 *  - identical multisets, so a repeated word must repeat on both sides
 *  - at least 4 tokens and 16 folded characters, which keeps short generic titles out
 *  - a different order is required; equal strings are already handled by fold equality
 *
 * @param {string} a
 * @param {string} b
 */
function tokenPermutationMatch (a, b) {
  const toks = (s) => String(s || '')
    .split(/[\s\-_:/~.,]+/)
    .map((t) => foldAlnum(t))
    .filter(Boolean)
  const ta = toks(a)
  const tb = toks(b)
  // Three tokens cover `Magical Play 3D` ↔ `3D Magical Play`. Four was the original floor
  // for long Italian reorderings; keep that stricter length bar when ≥4.
  if (ta.length < 3 || ta.length !== tb.length) return false
  if (!ta.every((t) => t.length >= 2)) return false
  const sa = [...ta].sort()
  const sb = [...tb].sort()
  const joined = sa.join('')
  if (ta.length === 3 && joined.length < 12) return false
  if (ta.length >= 4 && joined.length < 16) return false
  if (ta.join('') === tb.join('')) return false
  return sa.every((t, i) => t === sb[i])
}

/**
 * Per-string derived forms for `titlesLooselyMatch`, computed once.
 *
 * Every value here depends on one title only, but the function is called for each
 * (release × target-title) pair — so on a show with 84 target titles and a 134-row pool
 * the same 84 strings were re-folded 134 times each. Profiled: 11,256 calls, 2195ms, and
 * the whole pass runs three times per search (acceptance gate, pick, ranking). Caching
 * turns that into 218 derivations.
 *
 * Keyed by the raw string, so the cache is shared across shows — target titles repeat
 * heavily within a franchise and release names repeat across queries.
 */
const MATCH_FORM_CACHE = new Map()
/** Titles are short and the set is bounded by a session's searches; evict oldest wholesale. */
const MATCH_FORM_CACHE_MAX = 4000

/**
 * Escape hatch for verifying the cache is behaviourally inert. A memo that changes
 * results is worse than a slow search, and "it looked the same" is not a proof — this
 * lets the same process run both ways and diff the decisions.
 */
const MATCH_FORM_CACHE_OFF = typeof process !== 'undefined' && !!process.env?.SHIRU_NO_MATCH_CACHE

/** @param {string} title */
function matchForms (title) {
  const key = String(title || '')
  const hit = MATCH_FORM_CACHE_OFF ? null : MATCH_FORM_CACHE.get(key)
  if (hit) return hit
  const latin = latinMatchForm(key)
  const forms = {
    latin,
    short: latin ? isUltraShortBrand(latin) : false,
    searchable: latin ? isLatinSearchable(latin) : false,
    stripped: /** @type {{ body: string, season: number|null }} */ ({ body: '', season: null }),
    season: null,
    body: '',
    keys: /** @type {string[]} */ ([])
  }
  if (latin) {
    const stripped = stripSeasonWords(latin)
    forms.stripped = stripped
    forms.season = stripped.season
    forms.body = foldAlnum(stripped.body || latin)
    // Scene lines write "X the Movie" while AniList often drops the article
    // ("New Initial D Movie: BATTLE DIGEST"). Keep both folds so either spelling hits.
    // Cataloguing "X the Movie: Subtitle" (Doraemon) also needs the Movie label itself
    // dropped — but only when it introduces a subtitle or ends the stem, so a title
    // that is genuinely about a movie keeps the word mid-name.
    const noTheMovie = latin.replace(/\bthe\s+(?=movie\b|film\b)/gi, '')
    const noMovieCatalog = latin.replace(/\b(?:the\s+)?movies?\b(?=\s*[:：]|$)/gi, ' ')
    // Mid-title film label: `Otoppe Movie Papa Don't Cry` ↔ AniList `Otoppe: Papa Don't Cry`.
    const noMovieWord = latin.replace(/\b(?:gekijouban|movies?|films?)\b/gi, ' ')
    forms.keys = [
      foldAlnum(latin),
      foldRomanization(latin),
      foldLongVowels(latin),
      softHepburnFold(latin),
      foldParticles(latin).replace(/\s+/g, ''),
      foldMatchFillers(latin).replace(/\s+/g, ''),
      foldMatchFillerPlurals(latin).replace(/\s+/g, ''),
      foldMatchFillerPluralsY(latin).replace(/\s+/g, ''),
      foldAlnum(foldVsVersus(latin)),
      foldAlnum(foldSecondIi(latin)),
      foldAlnum(foldZhuanChuan(latin)),
      // Capcom OVA typo seen on scene rows (`Darkstlakers` ↔ `Darkstalkers`).
      foldAlnum(latin.replace(/\bdarkstlakers?\b/gi, 'darkstalkers')),
      // R485-1: Japanese katakana loanword `ロボ` romanized `Robo` vs English `Robot`
      // (`Chou-Gattai Majutsu Robo Ginguiser` ↔ `Chogattai Majutsu Robot Ginguiser`).
      ...(latin.replace(/\brobots?\b/gi, '').replace(/[^A-Za-z0-9]/g, '').length >= 8
        ? [
            foldRomanization(latin.replace(/\brobots?\b/gi, 'robo')),
            foldLongVowels(latin.replace(/\brobots?\b/gi, 'robo'))
          ] : []),
      // R491-2: Japanese directional particle `へ` romanized `he` vs `e` alongside Hepburn long-vowel fold
      // (`Miracle Train: Oedo-sen e Youkoso` ↔ `Miracle Train ~Ooedo-sen he Youkoso~`).
      ...(/\bhe\b/i.test(latin) && latin.replace(/[^A-Za-z0-9]/g, '').length >= 10 && latin.trim().split(/\s+/).length >= 3
        ? [foldLongVowels(latin.replace(/\bhe\b/gi, 'e'))] : []),
      compactCompounds(latin).replace(/\s+/g, ''),
      foldAlnum(noTheMovie),
      foldAlnum(noMovieCatalog),
      foldAlnum(noMovieWord),
      // One numbering written three ways: `Lupin III Part V` ↔ `Lupin III: PART 5`, `the Third` ↔ `the 3rd`.
      foldAlnum(latin.replace(/\b(part|cour)\s*(x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/gi, (m, w, r) => `${w} ${PART_ROMAN[r.toLowerCase()]}`)
        .replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/gi, (w) => ORDINAL_WORDS[w.toLowerCase()]))
    ].filter((k) => k.length >= 5)
  }
  if (MATCH_FORM_CACHE_OFF) return forms
  if (MATCH_FORM_CACHE.size >= MATCH_FORM_CACHE_MAX) MATCH_FORM_CACHE.clear()
  MATCH_FORM_CACHE.set(key, forms)
  return forms
}

/**
 * Soft title overlap for the modal's "Possible matches" fold.
 *
 * Stricter matching rejected the row (`no_match` / season gate / Part gate), but the
 * release still shares distinctive title tokens with the target — e.g. absolute-numbered
 * franchise rips (`… Zorori Episode 50`) for an AniList season entry. These are often
 * wrong, occasionally right under weird naming; show them folded, never in the main list.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function hasPossibleTitleOverlap (releaseTitle, targetTitles) {
  const relRaw = String(releaseTitle || '').trim()
  if (!relRaw || relRaw.length < 6) return false
  // Index noise that survived extended/Tokyo text search.
  if (/^(?:everything|amv|misc|various|collection)$/i.test(relRaw)) return false
  if (/\bno-intro\b|\broms?\b|\bnds?\b|\bnintendo\b/i.test(relRaw)) return false

  const rel = foldAlnum(relRaw)
  if (!rel || rel.length < 6) return false

  for (const t of targetTitles || []) {
    const body = foldAlnum(stripSeasonWords(t).body || t)
    if (body.length >= 10 && rel.includes(body)) return true

    const toks = String(stripSeasonWords(t).body || t)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((x) => x.length >= 4 && !/^(?:season|part|cour|anime|the|and|with|from|show|film|movie)$/i.test(x))
    const distinctive = toks.filter((x) => x.length >= 5)
    if (!distinctive.length) continue

    let hit = 0
    for (const tok of distinctive) {
      if (rel.includes(foldAlnum(tok))) hit++
    }
    // One long distinctive token, or two shorter ones.
    if (distinctive.some((tok) => tok.length >= 10 && rel.includes(foldAlnum(tok)))) return true
    if (hit >= 2) return true
  }
  return false
}

const looseMatchCache = new Map()
const LOOSE_MATCH_CACHE_MAX = Math.max(256, Math.min(16384, TITLE_CACHE_MAX * 4))
const LOOSE_MATCH_CACHE_OFF = TITLE_CACHE_OFF || (typeof process !== 'undefined' && !!process.env?.SHIRU_NO_LOOSE_MATCH_CACHE)

/**
 * The matcher is pure for a given pair of strings, but the report replays the same release
 * against overlapping title sets several times. Cache only bounded, short keys so this does
 * not turn a long-lived desktop process into an unbounded catalogue.
 */
export function titlesLooselyMatch (a, b) {
  const left = String(a || '')
  const right = String(b || '')
  const key = JSON.stringify([left, right])
  if (!LOOSE_MATCH_CACHE_OFF && key.length <= 4096) {
    const cached = looseMatchCache.get(key)
    if (cached !== undefined) return cached
    const result = titlesLooselyMatchUncached(left, right)
    if (looseMatchCache.size >= LOOSE_MATCH_CACHE_MAX) looseMatchCache.clear()
    looseMatchCache.set(key, result)
    return result
  }
  return titlesLooselyMatchUncached(left, right)
}

function titlesLooselyMatchUncached (a, b) {
  const fa = matchForms(a)
  const fb = matchForms(b)
  const la = fa.latin
  const lb = fb.latin
  if (!la || !lb) return false
  const shortOk = (fa.short || fa.searchable) && (fb.short || fb.searchable)
  if (!shortOk) return false

  // Stated Part/Cour markers that disagree — `Lupin III Part I` must not contain-match
  // `Lupin III: Part III` just because `parti` is a fold prefix of `partiii`.
  {
    const pa = statedPartNumber(la)
    const pb = statedPartNumber(lb)
    if (pa != null && pb != null && pa !== pb) return false
  }

  // Season-normalized bodies: "Show S2" ↔ "Show 2nd Season" ↔ "Show Season 2"
  // Exact fold equality only (incl. K/X/F); containment stays gated below.
  const sa = fa.stripped
  const sb = fb.stripped
  const bodyA = fa.body
  const bodyB = fb.body
  // `stripSeasonWords` reports one season for a whole range — "Zhen Wu Dianfeng S01-S04"
  // comes back as season 4 — so the veto below reads a multi-season pack as a claim to be
  // the *last* season and refuses it for every earlier one. The range is the opposite
  // claim: the release holds all of them. `releaseSeasonSpan` is what reads it correctly,
  // and callers already consult it — but only *after* this function has said yes, so the
  // pack never got that far. Measured on The Peak of True Martial Arts 3, where the S01-S04
  // box was the only release of the season on any index.
  const spanA = releaseSeasonSpan(la)
  const spanB = releaseSeasonSpan(lb)
  /** Seasons that are stated and genuinely disagree — a span holding the other side agrees. */
  const seasonsConflict = () => {
    if (!(sa.season && sb.season && sa.season !== sb.season)) return false
    if (spanA && sb.season >= spanA.lo && sb.season <= spanA.hi) return false
    if (spanB && sa.season >= spanB.lo && sa.season <= spanB.hi) return false
    return true
  }
  if (bodyA && bodyB && bodyA.length >= 1 && bodyA === bodyB) {
    if (seasonsConflict()) return false
    return true
  }

  // Same words, different order. A two-part title gets written either way round —
  // "Siamo Fatti Così - Esplorando il Corpo Umano" is also released as
  // "Esplorando.Il.Corpo.Umano.Siamo.Fatti.Così", and separator-based splitting cannot
  // recover the halves once the parser has flattened the dots.
  //
  // Requiring the token multisets to be *identical* is what makes this safe: a partial
  // overlap is a franchise crumb ("Monogatari" in twelve unrelated shows) and stays out.
  // Two genuinely different shows built from exactly the same four+ words, differing
  // only in order, is not a thing that happens.
  if (tokenPermutationMatch(sa.body || la, sb.body || lb)) {
    if (seasonsConflict()) return false
    return true
  }

  // Same franchise head, different subtitle: AniList keeps the full OVA name while
  // fansubs ship a short arc ("The Rikka Wars"). Require a long shared prefix and
  // leftover tails on *both* sides so a shorter parent title ("Chuunibyou…Shitai!")
  // cannot claim the Ren OVA release via prefix alone.
  {
    const foldedA = softHepburnFold(la)
    const foldedB = softHepburnFold(lb)
    const prefix = commonFoldPrefixLen(foldedA, foldedB)
    if (prefix >= 20 && foldedA.length > prefix + 3 && foldedB.length > prefix + 3) {
      if (seasonsConflict()) return false
      if (divergentBrandWords(la, lb, prefix)) return false
      return true
    }
  }

  // Ultra-short brand as first token: "F (Formula-1)", "X (1996)", "K Project"
  if (fa.short || fb.short) {
    const short = fa.short ? la : lb
    const long = fa.short ? lb : la
    if (fa.short && fb.short) return false
    const longToks = String(stripSeasonWords(long).body || long)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    // A separator ends the brand only when what follows is not a word: "X/1999" and
    // "F-1" are a one-letter brand plus a numeric qualifier. "K-On!" is a single
    // lexical unit, and splitting it manufactures a bare "K" that matches the show
    // "K" — every hyphenated title starting with the same letter would come back as
    // a hit for a single-letter target.
    const firstTok = String(longToks[0] || '')
    const sep = firstTok.search(/[-_/]/)
    const head = foldAlnum(
      sep > 0 && !/[a-z]/i.test(firstTok.charAt(sep + 1))
        ? firstTok.slice(0, sep)
        : firstTok
    )
    return head === foldAlnum(short)
  }
  if (!fa.searchable || !fb.searchable) return false

  // Single-token brands 6–9 letters (`Windaria`, `Memory`, `Jigazou`): the equality
  // gate below rejects every release that adds Movie/year tags. Allow when the brand
  // is a whole token of the longer side — not a prefix crumb (`One` ⊂ `One Piece`).
  //
  // One-word titles that are also ordinary words will match unrelated shows that merely
  // contain the word, and that cannot be fixed here. AniList's English title for the 1997
  // `Berserk` is the bare word, so `Boushoku no Berserk` (2023) matches it. Two narrowings
  // were measured against the probe corpus and both are worse than the collision:
  //  * requiring the brand to be the longer side's *head* token, and
  //  * requiring every other token to be a release/format tag (`Windaria Movie 1986`),
  // each of which cost ~1850 correct acceptances across ~36k real release names with zero
  // new rejections of anything wrong. The branch's actual load is short alt titles from
  // ani-mappings — `takagi`, `nanoha`, `Pretear`, `DieBuster` — sitting mid-line inside the
  // full official title, which is structurally identical to the Berserk collision. Nothing
  // in *these two strings* separates them, and per-franchise hardcoding is out (the global
  // title-override list was deliberately removed — see `titleOverrides.js`).
  //
  // So the separation happens one level up, where the whole target title set is in hand:
  // `unaccountedBrandContext` rejects a release that reached this branch and still names a
  // word the entry has never gone by, bound to the brand as a possessive. Keep this branch
  // permissive; that check is what makes it safe.
  {
    const oneTok = (s) =>
      String(s || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length === 1
    for (const [shortF, longF] of [
      [fa, fb],
      [fb, fa]
    ]) {
      if (!oneTok(shortF.latin)) continue
      const sk = shortF.body || foldAlnum(shortF.latin)
      if (sk.length < 6 || sk.length > 9) continue
      const longLatin = String(stripSeasonWords(longF.latin).body || longF.latin)
      const toks = longLatin
        .split(/[^a-z0-9]+/i)
        .map((t) => foldAlnum(t))
        .filter(Boolean)
      if (toks.includes(sk)) {
        if (seasonsConflict()) return false
        return true
      }
    }
  }

  // Two-token short synonyms as consecutive tokens in the longer side:
  // `IQ Psycho` inside `Telepathist IQ Psycho OVA`. Length-bounded so ordinary
  // two-word crumbs (`Love Song`) cannot claim every release that utters them.
  {
    for (const [shortF, longF] of [
      [fa, fb],
      [fb, fa]
    ]) {
      const st = String(shortF.latin || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      if (st.length !== 2) continue
      const sk = foldAlnum(shortF.latin)
      if (sk.length < 7 || sk.length > 11) continue
      const longToks = String(longF.latin || '')
        .split(/[^a-z0-9]+/i)
        .map((t) => foldAlnum(t))
        .filter(Boolean)
      // Longer side must carry real head text beyond the two-token nick (`Telepathist …
      // IQ Psycho`), not an episode title that merely utters the phrase.
      if (longToks.length < 3) continue
      const a = foldAlnum(st[0])
      const b = foldAlnum(st[1])
      // Refuse when the two-token phrase is the *whole* of a short English title that is
      // also an ordinary episode-name crumb (`Self Portrait` inside Cat's Eye).
      if (/^(?:self|dad|mom|love|death|life|girl|boy|dark|blue|red|last|first|next)$/i.test(st[0])) {
        continue
      }
      // `THE FOOL !` / `The Dark` — article + short noun is an episode-title crumb mid-line
      // (`Lord of Mysteries … The Fool` against Kawamoto-adjacent `THE FOOL !`).
      if (/^(?:the|a|an)$/i.test(st[0]) && foldAlnum(st[1]).length <= 6) continue
      for (let i = 0; i < longToks.length - 1; i++) {
        // Must sit after a head token (`Telepathist IQ Psycho`), not be the head of a
        // subtitled work (`Dr. Stone` ⊂ `Dr. STONE: RYUSUI`).
        if (i === 0) continue
        if (longToks[i] === a && longToks[i + 1] === b) {
          if (seasonsConflict()) return false
          return true
        }
      }
    }
  }

  const keysA = fa.keys
  const keysB = fb.keys

  for (const ka of keysA) {
    for (const kb of keysB) {
      if (ka === kb) return true

      // Short titles: equality only (prevents "One" ⊂ "One Piece", "Kai" ⊂ …).
      // Exception: an 8–9 char nick that is the *whole suffix* of a much longer official
      // title (`Petit Seka` ⊂ `Project Sekai: Colorful Stage! Petit Seka`).
      if (ka.length < 10 || kb.length < 10) {
        const shortKey = ka.length <= kb.length ? ka : kb
        const longKey = ka.length > kb.length ? ka : kb
        if (
          shortKey.length >= 8 &&
          shortKey.length < 10 &&
          longKey.endsWith(shortKey) &&
          longKey.length - shortKey.length >= 10
        ) {
          if (seasonsConflict()) return false
          return true
        }
        // Same colon-alternate waiver as the remake guard, for 8–9 char heads
        // (`Candy Boy` ↔ `Candy Boy: Side Story For Archive`).
        if (
          shortKey.length >= 8 &&
          shortKey.length < 10 &&
          longKey.startsWith(shortKey) &&
          longKey.length - shortKey.length >= 8 &&
          colonAlternateSubtitleRest(la, lb, shortKey)
        ) {
          if (seasonsConflict()) return false
          return true
        }
        // Volume/side disc labels on short heads after VS↔Versus fold:
        // `A-Ko The VS` ⊂ `A-Ko The Versus: Blue Side` → rest `blueside`.
        if (
          shortKey.length >= 8 &&
          shortKey.length < 10 &&
          longKey.startsWith(shortKey) &&
          /^(?:blue|grey|gray|red|black|white|green|gold)side\d*$/i.test(
            longKey.slice(shortKey.length)
          )
        ) {
          if (seasonsConflict()) return false
          return true
        }
        continue
      }

      if (ka.includes(kb) || kb.includes(ka)) {
        const shorter = Math.min(ka.length, kb.length)
        const longer = Math.max(ka.length, kb.length)
        const shortKey = ka.length <= kb.length ? ka : kb
        const longKey = ka.length > kb.length ? ka : kb
        // Prefix / suffix containment — common for "Dodge Danko" ⊂ full romaji line
        if (
          shorter >= 10 &&
          (ka.endsWith(kb) || kb.endsWith(ka) || ka.startsWith(kb) || kb.startsWith(ka))
        ) {
          // Reject short franchise crumbs inside other compounds / series lines:
          // "monogatari" ⊂ "oremonogatari" / "monogatariseries…" (Bakemonogatari false hits).
          // Still allow longer distinctive nicks embedded in long release lines (rest ≥10).
          if (shorter < 14) {
            // Same "…episode…" exception as the remake-qualifier guard below: a 13-char
            // brand (`momentarylily`) plus `Episode 14` was rejected here before that
            // guard could see it, so the SPECIAL synonym never matched its own TV-slot
            // release (`Momentary Lily - 14`).
            //
            // Extras markers are the same shape: `Ningyo no Kizu OVA` is the entry itself
            // under an OVA label, not a remake of `Ningyo no Kizu`. Without this, every
            // short-title OVA whose AniList name omits the marker was refused as soon as
            // the release wrote it.
            if (longKey.startsWith(shortKey) && longKey.length - shortKey.length >= 3) {
              const rest = longKey.slice(shortKey.length)
              if (
                !rest.startsWith('episode') &&
                !/^(?:ovas?|oads?|oavs?|specials?|sps?|minis?(?:anime)?)$/i.test(rest) &&
                !/^(?:blue|grey|gray|red|black|white|green|gold)side\d*$/i.test(rest) &&
                !colonAlternateSubtitleRest(la, lb, shortKey)
              ) {
                continue
              }
            }
            if (longKey.endsWith(shortKey)) {
              const rest = longKey.length - shortKey.length
              if (rest >= 3 && rest < 10) continue
            }
          }
          // Remake / arc qualifiers: "fullmetalalchemist" ⊈ "…brotherhood"
          // (2003 vs Brotherhood). Rest ≥8 keeps caramelise↔carameliser (rest 1).
          // Exception: "…final" ⊂ "…finalepisode…" is the same finale ONA subtitle
          // ("Eureka Seven AO Final" vs "…Final Episode - Lord Don't Slow Me Down"),
          // not a remake qualifier.
          // Volume/side labels (`Blue Side`, `Grey Side`) are disc names of the same
          // OVA (`A-Ko The Versus: Blue Side`), not remakes.
          if (longKey.startsWith(shortKey) && longKey.length - shortKey.length >= 8) {
            const rest = longKey.slice(shortKey.length)
            if (rest.startsWith('episode')) return true
            if (/^(?:blue|grey|gray|red|black|white|green|gold)side\d*$/i.test(rest)) return true
            // Official AniList alternate subtitle (`TWO ON THE ROAD: Itsumo Futari de`)
            // is not a remake qualifier. Product-type subtitles (`…: Mittsu no Kiraboshi
            // - The Animation`) still separate the OVA from its parent TV head.
            if (colonAlternateSubtitleRest(la, lb, shortKey)) return true
            continue
          }
          return true
        }
        // Long distinctive stems (14+) are safe even inside a longer release line
        // unless they are a remake-qualifier prefix (handled above via startsWith).
        if (shorter >= 14) {
          if (longKey.startsWith(shortKey) && longKey.length - shortKey.length >= 8) {
            const rest = longKey.slice(shortKey.length)
            if (rest.startsWith('episode')) return true
            if (colonAlternateSubtitleRest(la, lb, shortKey)) return true
            continue
          }
          return true
        }
        // Require substantial overlap; reject tiny stems inside long titles
        if (shorter >= 12 && shorter / longer >= 0.6) return true
        if (shorter >= 16 && shorter / longer >= 0.5) return true
      }
    }
  }

  // Trailing bare format tag on one side only: `Six Angels ONA` ↔ `Six Angels`.
  // Pack ranges after the tag (`ONA 01-06`) are disc labeling, not a different work.
  // Both sides carrying the tag (`… OVA` ↔ `… OVA`) keep equality above. Numbered
  // parent episodes that match an extras entry via this path are refused later by
  // `releaseIsBareExtrasParent`. CM/PV are the same shape for collab commercials
  // (`Evangelion x KATE CM` ↔ fansub `Evangelion x Kate Tokyo: …`).
  {
    const FORMAT_TAIL =
      /\s+(?:ONAs?|OVAs?|OADs?|OAVs?|Specials?|CMs?|PVs?)(?:\s+\d{1,3}(?:\s*[-–〜~]\s*\d{1,3})?)?\s*$/i
    for (const [longL, shortL] of [
      [la, lb],
      [lb, la]
    ]) {
      if (!FORMAT_TAIL.test(longL) || FORMAT_TAIL.test(shortL)) continue
      const trimmed = longL.replace(FORMAT_TAIL, '').replace(/\s+/g, ' ').trim()
      if (!trimmed) continue
      if (foldAlnum(trimmed) === foldAlnum(shortL)) return true
      if (normalizeLeadingNumberWord(foldAlnum(trimmed)) === normalizeLeadingNumberWord(foldAlnum(shortL))) {
        return true
      }
      // Collab commercial: after dropping CM/PV, require a Brand×Partner stem that is a
      // real prefix of the longer release (not a lone franchise crumb).
      const tf = foldAlnum(trimmed)
      const sf = foldAlnum(shortL)
      if (
        tf.length >= 12 &&
        /\bx\b/i.test(trimmed) &&
        sf.startsWith(tf) &&
        sf.length - tf.length >= 3
      ) {
        if (seasonsConflict()) return false
        return true
      }
    }
  }

  // Leading number-word ↔ digit: `Six Angels` ↔ `6 Angels`. Same token multiset after
  // normalizing the head number; refuses longer titles that merely contain the digit.
  {
    const na = normalizeLeadingNumberWord(foldAlnum(sa.body || la))
    const nb = normalizeLeadingNumberWord(foldAlnum(sb.body || lb))
    // `6angels` is 7 chars; keep a floor so one-digit brands (`6`) cannot match everything.
    if (na && nb && na === nb && na.length >= 7) {
      if (seasonsConflict()) return false
      return true
    }
  }

  // Director / staff credit after a dash: `Oval X Over - Hiroyuki Imaishi` ↔ `Oval x Over`.
  // Kept out of `latinMatchForm` so arc tails and work names after a dash survive.
  {
    for (const [longL, shortL] of [
      [la, lb],
      [lb, la]
    ]) {
      if (!longerIsStaffCreditOf(longL, shortL)) continue
      if (seasonsConflict()) return false
      return true
    }
  }

  return false
}

/**
 * Longer latin is exactly `short - Given Family` (or Given Middle Family): a staff
 * credit, not an arc/work subtitle. Arc lines lead with The/A/An or use work words
 * (`Detective Conan`, `The Rikka Wars`).
 *
 * @param {string} longLatin
 * @param {string} shortLatin
 * @returns {boolean}
 */
function longerIsStaffCreditOf (longLatin, shortLatin) {
  const m = String(longLatin || '').match(
    /^(.*?)\s+[-–—]\s+([A-Z][a-z]+(?:\s+[A-Z][a-z.]+){1,2})\s*$/u
  )
  if (!m) return false
  if (foldAlnum(m[1]) !== foldAlnum(shortLatin)) return false
  const toks = m[2].split(/\s+/).filter(Boolean)
  if (toks.length < 2 || toks.length > 3) return false
  if (/^(?:The|A|An)$/i.test(toks[0])) return false
  for (const t of toks) {
    if (
      /^(?:Detective|Wars?|Saga|Story|Tales?|Movie|Film|Episode|Part|Side|Special|Chronicles?|Adventures?|Legends?|Return|Final|Rebirth|Versus|Vs)$/i.test(
        t
      )
    ) {
      return false
    }
  }
  return true
}

/**
 * Remake-qualifier rest is only an AniList alternate subtitle after a colon
 * (`TWO ON THE ROAD: Itsumo Futari de`), not a product-type or story-arc subtitle
 * (`Detective Conan: The Story of Ai Haibara`, `Otome…: … The Animation`).
 *
 * @param {string} la
 * @param {string} lb
 * @param {string} shortKey
 * @returns {boolean}
 */
function colonAlternateSubtitleRest (la, lb, shortKey) {
  for (const [longL, shortL] of [
    [la, lb],
    [lb, la]
  ]) {
    const m = String(longL || '').match(/^(.+?)\s*[:：]\s+(.+)$/)
    if (!m) continue
    if (foldAlnum(m[1]) !== shortKey) continue
    // Short side must be exactly the head — not `Head Movies` via a Movie-stripped key.
    if (foldAlnum(shortL) !== shortKey) continue
    const sub = m[2]
    // Tiny alternate tags (`Dr. STONE: RYUSUI`) are remake/arc identity, not soft aliases.
    if (foldAlnum(sub).length < 10) continue
    if (/\b(?:the\s+animation|ovas?|oads?|movies?|films?|specials?)\b/i.test(sub)) continue
    // Nor a story-arc subtitle: a tale word, leading in English (`The Story of ...`) or closing in romaji (`... Monogatari`, the
    // Japanese word for "tale"), is a word of the language, not of any one franchise.
    if (/^(?:the\s+)?(?:story|tale|ballad|legend|chronicles?|saga)\b|\bmonogatari\b/i.test(sub)) continue
    return true
  }
  return false
}

/** @type {Record<string, string>} */
const LEADING_NUMBER_WORDS = {
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12'
}

/**
 * Fold a leading number-word to its digit so `Six Angels` and `6 Angels` share a key.
 * @param {string} folded already foldAlnum'd
 */
function normalizeLeadingNumberWord (folded) {
  const s = String(folded || '')
  if (!s) return ''
  for (const [word, digit] of Object.entries(LEADING_NUMBER_WORDS)) {
    if (s.startsWith(word) && s.length > word.length) {
      return digit + s.slice(word.length)
    }
  }
  return s
}

/**
 * A release line spelling as `dot Word` the dot that opens a word of one of the target's own titles (`.hack//G.U. Trilogy` written
 * `Dot Hack G.U. Trilogy`, `dot_hack_GU`), with that dot written back (`.hack G.U. Trilogy`); the line unchanged otherwise. Only the
 * target's own dotted words are read so, and only on the release side: searches and folding keep the catalog's spelling (a title
 * holding `[.jp]` must not search for `dot jp`).
 * @param {string} line
 * @param {string[]} targetTitles
 * @returns {string}
 */
export function dotWordRespelled (line, targetTitles) {
  const text = String(line || '')
  if (!/dot/i.test(text)) return text
  const words = new Set()
  for (const title of targetTitles || []) {
    for (const m of String(title || '').matchAll(/(?:^|[^A-Za-z0-9])\.([A-Za-z][A-Za-z0-9]*)/g)) words.add(m[1].toLowerCase())
  }
  let out = text
  for (const word of words) {
    out = out.replace(new RegExp(`(^|[^A-Za-z0-9])dot[\\s._-]+(${word})(?![A-Za-z0-9])`, 'gi'), (m, lead, w) => `${lead}.${w}`)
  }
  return out
}

/**
 * True when the release line is two of the entry's own titles stuck together.
 *
 * Scene rows sometimes prefix a compacted English synonym onto the romaji
 * (`Endsky Tsui no Sora` = `End Sky` + `Tsui no Sora`). Containment then reads the
 * prefix as a remake qualifier and refuses. Exact concatenation of two folded titles
 * from the match bag is unambiguous — random franchise crumbs cannot satisfy it.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 */
export function releaseIsTitleConcatenation (releaseTitle, targetTitles) {
  const rel = foldAlnum(latinMatchForm(releaseTitle) || releaseTitle)
  if (!rel || rel.length < 12) return false
  const folds = [...new Set(
    (targetTitles || [])
      .map((t) => foldAlnum(latinMatchForm(t) || t))
      .filter((f) => f && f.length >= 5)
  )]
  for (let i = 0; i < folds.length; i++) {
    for (let j = 0; j < folds.length; j++) {
      if (i === j) continue
      const a = folds[i]
      const b = folds[j]
      if (a.length < 5 || b.length < 6) continue
      if (rel === a + b || rel === b + a) return true
    }
  }
  return false
}

/**
 * Season declared on a release line (S02E01 / S2 / 2nd Season), before noise strip.
 * @param {string} title
 * @returns {number | null}
 */
/**
 * The season range a multi-season pack covers, if it declares one.
 *
 * "S1 + S2 + OVA + Movie" and "Season 1-3 + Specials" hold every season at once, so
 * reading one season off them and comparing it to the target rejects a release that
 * genuinely contains the wanted episode.
 * @param {string} title
 * @returns {{ lo: number, hi: number } | null}
 */
/**
 * A release title listing three or more episodes and runs after its name (`[TardS] Hololive - Holo no Graffiti 3, 5, 9-10, ..., 53,
 * 55-81 (WEB 1080p)`), read through its one item holding one of `episodes`: the title with the whole list replaced by that item
 * (`... Holo no Graffiti 55-81 (WEB 1080p)`), or null where there is no such list or no item holds them. A run written backwards
 * (`31-27`) holds nothing.
 * @param {string} title
 * @param {number[]} episodes
 */
export function episodeListItemLine (title, episodes) {
  const text = String(title || '')
  let m = /(?<![\d.,])(\d{1,4}(?:\s*-\s*\d{1,4})?)((?:\s*,\s*\d{1,4}(?:\s*-\s*\d{1,4})?){2,})(?![\d.]|\s*,\s*\d)/.exec(text)
  // R465-2: Also match 2-item comma-separated episode lists when at least one item is an explicit
  // ascending range (`01-21,25`, `1-5,7-9`), rejecting thousand separators (`1,000`), year spans (`1999-2001,2003`),
  // and season/volume/part lists (`Seasons 1-2, 4`).
  if (!m) {
    const m2 = /(?<![\d.,])(\d{1,4}(?:\s*-\s*\d{1,4})?)(\s*,\s*\d{1,4}(?:\s*-\s*\d{1,4})?)(?![\d.]|\s*,\s*\d)/.exec(text)
    if (m2 && m2[0].includes('-')) {
      const before = text.slice(0, m2.index)
      if (!/\b(?:seasons?|saisons?|stagion[ei]|temporadas?|staffeln?|vol(?:ume)?s?|parts?|cour|discs?|bd|dvd)\s*$/i.test(before)) {
        const parts = m2[0].split(',').map((item) => item.trim().split('-').map((n) => Number(n.trim())))
        const [aLo, aHi = aLo] = parts[0]
        const [bLo, bHi = bLo] = parts[1]
        if (aLo >= 1 && aLo <= aHi && aHi <= 1900 && bLo > aHi && bLo <= bHi && bHi <= 1900 && (aLo < aHi || bLo < bHi)) {
          m = m2
        }
      }
    }
  }
  if (!m) return null
  const wanted = (episodes || []).map(Number).filter((n) => Number.isInteger(n) && n > 0)
  const hit = m[0].split(',').map((item) => item.trim()).find((item) => {
    const [lo, hi = lo] = item.split('-').map((n) => Number(n.trim()))
    return lo <= hi && wanted.some((n) => n >= lo && n <= hi)
  })
  if (!hit) return null
  return `${text.slice(0, m.index)}${hit.replace(/\s*-\s*/, '-')}${text.slice(m.index + m[0].length)}`
}

export function releaseSeasonSpan (title) {
  const t = normalizeSeasonScript(title)
  // Plural only: "Seasons 1-3" is a pack. Singular "Season 2 - 05" is episode adjacency
  // (Season 2, episode 05) — treating it as a span soft-accepted every S2E05 as a pack.
  const range = t.match(/\b(?:Seasons|Saisons|Stagioni|Temporadas|Staffeln)\s*(\d{1,2})\s*[-–]\s*(\d{1,2})\b/i)
  if (range) return { lo: Math.min(+range[1], +range[2]), hi: Math.max(+range[1], +range[2]) }
  // R482-3 / R671-1: Tight unpadded singular `Season 1-N` (no spaces around `-`, starting at 1, unpadded 2..12)
  // on a non-video pack release carrying a disc/pack/codec/audio tag or `with specials/ovas/movies/extras`
  // (`Gregory Horror Show Season 1-4 DVD-RIP mkv`, `Maria-sama ga Miteru season 1-4 with specials`).
  if (!/\.(?:mkv|mp4|avi|ogm|m4v|ts|wmv|webm)$/i.test(t.trim()) &&
      /\b(?:dvd(?:rip)?|bd(?:rip|remux|box)?|blu-?ray|web-?(?:dl|rip)?|complete|batch|collection|1080p|720p|480p|2160p|x264|x265|hevc|av1|dual|multi|audio|sub(?:s|bed)?|dub(?:bed)?|with\s+(?:specials?|ovas?|movies?|extras?))\b/i.test(t)) {
    const tightS1 = t.match(/\b(?:Season|Saison|Stagione|Temporada|Staffel)\s+1[-–]([2-9]|1[0-2])\b(?![-–]\d)/i)
    if (tightS1) return { lo: 1, hi: Number(tightS1[1]) }
  }
  const cjkRange = t.match(/第?\s*(\d{1,2})\s*[-–~～]\s*(\d{1,2})\s*[季期]/u)
  if (cjkRange && +cjkRange[1] > 0 && +cjkRange[2] > +cjkRange[1]) return { lo: +cjkRange[1], hi: +cjkRange[2] }
  // A singular run joined on to what else the package holds (`Season 1-4+OVAs+Movies`, `S1 - 3 + Movies`, `Season 01-05 + Specials`)
  // is a span too: an episode after a season is no run of a few rising numbers that a word is added to. Not a spaced padded number (`S1 - 03 + 04`).
  const joinedRun = /\bS(?:eason)?\s*(\d{1,2})\s*[-–]\s*([1-9]\d?)\s*[+&]\s*\p{L}/iu.exec(t)
  if (joinedRun && +joinedRun[2] > +joinedRun[1]) return { lo: +joinedRun[1], hi: +joinedRun[2] }
  const tightPaddedJoinedRun = /\bS(?:eason)?\s*0*([1-9]\d?)[-–]0*([1-9]\d?)\s*[+&]\s*\p{L}/iu.exec(t)
  if (tightPaddedJoinedRun && +tightPaddedJoinedRun[2] > +tightPaddedJoinedRun[1]) {
    return { lo: +tightPaddedJoinedRun[1], hi: +tightPaddedJoinedRun[2] }
  }
  // "S01-S04" / "S1 to S5" / "Season 1 to 5" is the same statement as "Seasons 1-4" — both ends carry the season range.
  const sRange = t.match(/\bS\s*(\d{1,2})\s*(?:[-–]|\bto\b)\s*S\s*(\d{1,2})\b/i)
  if (sRange && +sRange[2] > +sRange[1]) return { lo: +sRange[1], hi: +sRange[2] }
  const wordToRange = t.match(/\b(?:Seasons?|Saisons?|Stagion[ei]|Temporadas?|Staffeln?)\s*(\d{1,2})\s+to\s+(?:(?:Seasons?|Saisons?|S)\s*)?(\d{1,2})\b/i)
  if (wordToRange && +wordToRange[2] > +wordToRange[1]) return { lo: +wordToRange[1], hi: +wordToRange[2] }
  // R115-3: "S01E001-S04E143" spans multiple seasons when the start and end seasons differ.
  const sxeRange = t.match(/\bS(\d{1,2})E\d{1,4}\s*[-–~]\s*S(\d{1,2})E\d{1,4}\b/i)
  if (sxeRange && +sxeRange[1] !== +sxeRange[2]) return { lo: Math.min(+sxeRange[1], +sxeRange[2]), hi: Math.max(+sxeRange[1], +sxeRange[2]) }
  // "season 1 & 2" / "Season 1 and 2" / "Saison 1&2" / "Season 1+2+3" / "Season 1, 2 & 3" — read the whole chain when not trailed by `{Part N}`.
  const sw = '(?:Seasons?|Saisons?|Stagion[ei]|Temporadas?|Staffeln?)'
  const andChain = t.match(
    new RegExp(`\\b${sw}\\s*(\\d{1,2})((?:\\s*(?:&|and|et|\\+|\\/)\\s*(?:(?:S|${sw})\\s*)?\\d{1,2})+|\\s*(?:,\\s*(?:(?:S|${sw})\\s*)?\\d{1,2})+\\s*(?:&|and|et|\\+)\\s*(?:(?:S|${sw})\\s*)?\\d{1,2})\\b(?!\\s*(?:(?:[+&/,]|and\\b)\\s*(?:(?:S|${sw})\\s*)?\\d|\\{))`, 'i')
  )
  if (andChain) {
    const nums = [+andChain[1], ...[...andChain[2].matchAll(/\d{1,2}/g)].map((m) => Number(m[0]))].filter((n) => n > 0)
    if (nums.length >= 2) {
      return { lo: Math.min(...nums), hi: Math.max(...nums) }
    }
  }
  // R416-2: Pure comma-separated ascending season list ("saison 1, 2, 3, 5", "Seasons 1, 2, 3").
  const commaChain = t.match(
    new RegExp(`\\b${sw}\\s*(\\d{1,2})((?:\\s*,\\s*\\d{1,2})+)\\b(?!\\s*(?:[+&/,]|and\\b|et\\b|\\{))`, 'i')
  )
  // R713-1: a zero-padded item after an unpadded season (`Season 1, 02`) is that season's episode, not a second season.
  const commaPaddedEpisode = commaChain && !/^0/.test(commaChain[1]) && /,\s*0\d/.test(commaChain[2])
  if (commaChain && !commaPaddedEpisode) {
    const nums = [+commaChain[1], ...[...commaChain[2].matchAll(/\d{1,2}/g)].map((m) => Number(m[0]))].filter((n) => n > 0)
    if (nums.length >= 2 && nums.every((n, i) => i === 0 || n > nums[i - 1])) {
      return { lo: nums[0], hi: nums[nums.length - 1] }
    }
  }
  const andRange = t.match(
    new RegExp(`\\b${sw}\\s*(\\d{1,2})\\s*(?:&|and|et|\\+|\\/)\\s*(?:${sw}\\s*)?(\\d{1,2})\\b`, 'i')
  )
  if (andRange) {
    return {
      lo: Math.min(+andRange[1], +andRange[2]),
      hi: Math.max(+andRange[1], +andRange[2])
    }
  }
  const seasons = [...t.matchAll(/\bS(?:eason)?\s*(\d{1,2})\b/gi)].map((m) => Number(m[1])).filter((n) => n > 0)
  const joined = /\bS(?:eason)?\s*\d{1,2}\s*[+&~]/i.test(t)
  if (joined && seasons.length >= 2) return { lo: Math.min(...seasons), hi: Math.max(...seasons) }
  // "S1 + 2" / "S1+2+3": trailing numbers bare (a slash joins nothing here: `S1/02 - Title.mkv` is a folder and its file).
  const sBare = t.match(/\bS\s*(\d{1,2})((?:\s*[+&]\s*S?\s*\d{1,2})+)\b/i)
  if (sBare) {
    const nums = [+sBare[1], ...[...sBare[2].matchAll(/\d{1,2}/g)].map((m) => Number(m[0]))].filter((n) => n > 0)
    const lo = Math.min(...nums)
    const hi = Math.max(...nums)
    if (nums.length >= 2 && hi > lo) return { lo, hi }
  }
  return null
}
/**
 * The season a release states *unambiguously* — "S02E04" or the word "Season 2".
 *
 * Separate from `releaseSeasonFromTitle`, which also guesses from bare digits and trailing
 * numerals. Callers that are about to waive the season check need to know the difference:
 * a guess is worth overriding, a declaration is not. Returns null for multi-season packs,
 * whose season is `releaseSeasonSpan`'s question.
 * @param {string} title
 * @returns {number | null}
 */
export function explicitSeasonFromTitle (title) {
  const raw = normalizeSeasonScript(title)
  const sxeRange = raw.match(/\bS(\d{1,2})E\d{1,4}\s*[-–~]\s*S(\d{1,2})E\d{1,4}\b/i)
  if (sxeRange && Number(sxeRange[1]) !== Number(sxeRange[2])) return null
  const sxe = raw.match(/(?:^|[^A-Za-z0-9])S(\d{1,2})E\d{1,3}(?![0-9])/i)
  if (sxe) {
    const n = Number(sxe[1])
    if (Number.isFinite(n) && n > 0) return n
  }
  if (/\bseasons?\s*\d{1,2}\s*[-–]\s*\d{1,2}/i.test(raw) || releaseSeasonSpan(raw)) return null
  const worded = [...new Set(
    [...raw.matchAll(/\b(?:seasons?|saison|stagione|temporada|staffel)\s*(\d{1,2})(?![.,]\d)\b/gi)]
      .map((m) => Number(m[1]))
      .filter((n) => n > 0)
  )]
  return worded.length === 1 ? worded[0] : null
}

/**
 * The season a release states as a *token* — `S02`, `Season 2`, `2nd Season`, `S02E04`.
 *
 * One step wider than `explicitSeasonFromTitle`, which reads only the word "Season" and the
 * `SxxEyy` form, and one step narrower than `releaseSeasonFromTitle`, which also guesses from
 * a bare trailing digit and from Roman numerals in the title. The middle rung is the one the
 * scene actually writes: `Kimetsu no Yaiba S02`, `Sailor Moon Crystal S03`, `Gundam IBO - 2nd
 * Season` all state a season as deliberately as the word does, and a caller deciding whether
 * a release *claims* a season has to count them.
 *
 * Bare digits and Roman numerals stay out on purpose. `Armitage III` and `Gundam 00` carry
 * their numbers in their names, and reading those as a claim is the guess this rung exists to
 * exclude.
 *
 * Null for multi-season packs — `S1 - S4 + OVAs`, `Seasons 1-3` — whose season is
 * `releaseSeasonSpan`'s question, and null when the title states two different ones.
 * @param {string} title
 * @returns {number | null}
 */
export function seasonTokenFromReleaseTitle (title) {
  const raw = normalizeSeasonScript(title)
  // Plural range: "Seasons 1-3" names a pack, and the singular reader below would take the 1.
  if (/\bseasons\s*\d{1,2}\s*[-–]\s*\d{1,2}/i.test(raw)) return null
  const found = new Set()
  // A decimal season (`Season 1,75`) states no integer one: an installment between two.
  for (const m of raw.matchAll(/\b(?:seasons?|saison|stagione|temporada|staffel)\s*(\d{1,2})(?![.,]\d)\b/gi)) {
    found.add(Number(m[1]))
  }
  for (const m of raw.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)\s+season\b/gi)) {
    found.add(Number(m[1]))
  }
  // `S02`, `S2`, `S02E04`. Anchored on a non-alphanumeric so codec and audio tails
  // (`DDP5.1`, `FLACx2`, `H.264`) cannot supply the digits, and refused a trailing letter
  // so `S1mple`-shaped nicknames stay names.
  for (const m of raw.matchAll(/(?:^|[^A-Za-z0-9])S(\d{1,2})(?:E\d{1,3}(?:v\d)?)?(?![0-9A-Za-z])/gi)) {
    found.add(Number(m[1]))
  }
  const stated = [...found].filter((n) => Number.isFinite(n) && n > 0)
  return stated.length === 1 ? stated[0] : null
}

/**
 * The release headline, with the season it states taken back out, is exactly this entry's
 * name — so the season was telling you where the entry sits, not which entry it is.
 *
 * `[Erai-raws] High Card 2nd Season - The Flowers Bloom` is the release of `HIGH CARD: THE
 * FLOWERS BLOOM`, an ONA that shipped alongside the second season and has no season of its
 * own. A caller about to read `2nd Season` as a contradiction has to see that the rest of
 * the line is this entry's name and nothing else, or it throws away the only rows the entry
 * has.
 *
 * Exact fold equality, and only over the headline — the text outside brackets and parens.
 * Containment would not do: `Digimon Digital Monsters 1999 S02` carries the movie entry's
 * own synonym `Digimon: Digital Monsters` inside it, and is still a season-2 TV pack rather
 * than the 1999 short. A line whose tags are unbracketed simply fails to fold-equal anything,
 * which is the safe way for this to be wrong.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function releaseHeadlineNamesTarget (releaseTitle, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return false
  const headline = String(releaseTitle)
    .replace(/\.(?:mkv|mp4|avi|m2ts)$/i, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .trim()
  if (!headline) return false
  const body = stripSeasonWords(headline).body || headline
  const folded = foldAlnum(body)
  if (folded.length < 8) return false
  for (const t of targetTitles) {
    // Only a *qualified* name counts — a head plus this entry's own subtitle. The bare head is
    // in the same list and is precisely the container case the caller's waiver exists for:
    // `Naruto Shippuuden Season 16` folds to the `NARUTO Shippuuden` variant of a Shippuuden
    // *special*, and nothing about that headline says the special is what shipped.
    if (!/(?::|\s[-–—]\s)/.test(String(t || ''))) continue
    if (foldAlnum(t) === folded) return true
  }
  return false
}

/**
 * The season a *media* title states in words — "SAC_2045 Season 2", "Dandadan 2nd Season".
 *
 * Deliberately narrower than `stripSeasonWords`, which also guesses from a bare `S2` token
 * and from a trailing digit; those are guesses and a guess must not outrank the mapping
 * data. A worded declaration is different in kind, and it is what the release scene names
 * its files after. AniList 117756 is titled "Koukaku Kidoutai: SAC_2045 Season 2" while
 * ani.zip counts it as season 4 (it numbers the intervening OVAs and films), so stems went
 * out as `S4` / `4th Season` / `IV` and `… SAC_2045 Season 2 S02 …` was rejected outright.
 *
 * @param {string} title
 * @returns {number | null}
 */
export function declaredSeasonFromMediaTitle (title) {
  const raw = normalizeSeasonScript(title)
  // A range names no single season — "Seasons 1-3" is a pack, not a declaration.
  if (/\bseasons?\s*\d{1,2}\s*[-–]\s*\d{1,2}/i.test(raw)) return null
  const found = [...new Set([
    ...[...raw.matchAll(/\b(?:seasons?|saison|stagione|temporada|staffel)\s*(\d{1,2})\b/gi)],
    ...[...raw.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)\s+season\b/gi)]
  ].map((m) => Number(m[1])).filter((n) => Number.isFinite(n) && n > 0))]
  return found.length === 1 ? found[0] : null
}

/**
 * Whether a line's season words all sit inside one of the target's own names it spells whole (`Monogatari Series Second
 * Season - 01`, TVDB's season 3): with those names masked (`maskLiteralTargetTitles`), it states no season, part or `SxxEyy`.
 * @param {string} line
 * @param {string} masked the line with the target's literal names masked
 */
export function seasonWordsOnlyInOwnName (line, masked) {
  return masked !== String(line || '').replace(/_/g, ' ') && seasonTokenFromReleaseTitle(masked) == null && releaseSeasonFromTitle(masked) == null &&
    !/(?:^|[^A-Za-z0-9])S\d{1,2}(?:E\d|\b)/i.test(masked) && !Number.isFinite(partSplitNumber(masked))
}

export function releaseSeasonFromTitle (title) {
  const raw = normalizeSeasonScript(title)
  const sxe = raw.match(/(?:^|[^A-Za-z0-9])S(\d{1,2})E\d{1,3}(?![0-9])/i)
  if (sxe) {
    const n = Number(sxe[1])
    if (Number.isFinite(n) && n > 0) return n
  }
  // The *word* "Season" followed by a number is unambiguous wherever it appears, brackets
  // included. It has to be read before the bracket strip below, which otherwise deletes
  // it: "[Season 1 Part 2 + Specials]" and "(Season 1)" both parsed as no season at all,
  // so a season 1 pack satisfied a season 2 target. Measured on Mushoku Tensei, where
  // "[neoHEVC] … [Season 1 Part 2 + Specials]" was accepted for the Season 2 Part 2 target.
  //
  // Only when exactly one season is named. Several means a multi-season pack, and deciding
  // those is `releaseSeasonSpan`'s job — picking one of them here would reject a release
  // that genuinely contains the wanted season.
  //
  // Plural "Seasons 1-3" is that pack form. Singular "Season 2 - 15" is season 2 with
  // episode 15 — do not treat the hyphen as a multi-season range here, or the worded
  // season is skipped and the episode digit is misread as season 15.
  const worded = [...new Set(
    [...raw.matchAll(/\b(?:seasons?|saison|stagione|temporada|staffel)\s*(\d{1,2})(?![.,]\d)\b/gi)]
      .map((m) => Number(m[1]))
      .filter((n) => n > 0)
  )]
  if (worded.length === 1 && !/\bseasons\s*\d{1,2}\s*[-–]\s*\d{1,2}/i.test(raw)) {
    return worded[0]
  }
  // Group tags are not title text, and leaving them in makes a one-letter title look
  // like a season suffix: "[Group] X - 01" parsed as season 10 (X is a Roman numeral),
  // so the show X never matched its own releases. Same trap for V, I, L, C, D, M —
  // "[C]" and "V" are real titles. A bare numeral with nothing before it is a name.
  const withoutTags = raw.replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ')
  // "Part N" is cour/arc subdivision (Science Future Part 3), not AL season —
  // strip before word-season parse so S4 targets still match Part-tagged Erai.
  // "Movie N" / "Film 1-6" is an installment index on a film series, not a season —
  // left in, "Towa No Quon Movie 3" read as season 3 and every film was rejected.
  // "Chapter N" is the same for Kara no Kyoukai / Garden of sinners chapter films.
  const withoutPart = withoutTags
    .replace(/\bpart\s*\d+\b/gi, ' ')
    // A disc *volume* is a slice of one season, never a different one. `Shokugeki no Souma
    // Vol. 2` and `Sankarea Vol. 2` are season-1 Blu-ray volumes, and reading them as season 2
    // put 653 of 11,524 recorded season flags on releases that are simply the wanted season on
    // disc two. Already half-handled by accident — `Vol.3` without a space returned null while
    // `Vol. 3` returned 3 — so this only makes the two spellings agree.
    .replace(/\bvol(?:ume)?\.?\s*\d{1,2}(?:\s*[-~–]\s*\d{1,2})?\b/gi, ' ')
    .replace(/\b(?:movies?|films?|gekijou(?:ban)?|chapter|chapitre|第)\s*\d{1,2}(?:\s*[-~–]\s*\d{1,2})?\b/gi, ' ')
    // A batch's own count (`Hunter x Hunter (2011) - Batch 6 - 126-148`) numbers the group's batches, not a season.
    .replace(/\bbatch\s*\d{1,2}\b/gi, ' ')
  const fromWords = stripSeasonWords(withoutPart).season
  if (Number.isFinite(fromWords) && fromWords > 0) return fromWords
  // A bare digit between the title and the episode is a season: scene groups write
  // "Kono Subarashii Sekai ni Shukufuku wo! 3 - 01" where AniList says Season 3. Roman
  // numerals were already read this way, so S3 rows silently satisfied an S1 target.
  // A word must precede it, so "86 - 01" and "Ranma 1/2 - 01" stay titles.
  const bare = withoutPart.match(/\S+\s+([2-9])\s*(?:$|[-–]\s*\d|\(\s*\d|~\s*\d|\s\d{1,3}\s*[-–~]\s*\d)/)
  if (bare) {
    // Tight ascending range after an installment/extra/file noun (`Magic File 2-6`, `OVA 2-10`, no whitespace
    // around `-`/`~`, non-zero-padded hi > lo, not inside a comma list) is an installment/episode span, not season `lo`.
    const tightSpan = /^(?:file|ova|oad|ona|special|sp|extra|bonus|stage|act|episode|ep|story|arc|tale|side|short)s?\s+([2-9])[-–~]([1-9]\d?)(?![\d,])/i.exec(withoutPart.slice(bare.index))
    if (!(tightSpan && Number(tightSpan[2]) > Number(tightSpan[1]))) return Number(bare[1])
  }
  // Same digit, but an extras marker sits where the episode number would be:
  // "KonoSuba 3 - OVA 01", "KonoSuba 3 Bonus Stage", "Show 2 - Special". Without this the
  // season reads as null and season 3's bonus episode satisfies a season 1 target — the
  // extras are exactly the releases most likely to carry a bare sequel digit, because
  // they are named after the season that shipped them.
  const bareExtra = withoutPart.match(
    /\S+\s+([2-9])\s*(?:[-–]\s*)?(?:OVAs?|OADs?|ONAs?|Specials?|SPs?|Bonus(?:\s*Stage)?|NC(?:ED|OP)|Picture\s*Drama)\b/i
  )
  if (bareExtra) return Number(bareExtra[1])
  return null
}

/** Words that appear in release names without identifying which entry it is. */
const TITLE_NOISE_TOKENS = new Set([
  'the', 'a', 'an', 'of', 'and', 'no', 'wa', 'ga', 'to', 'wo', 'ni', 'de', 'mo',
  'season', 'part', 'cour', 'movie', 'tv', 'ova', 'oad', 'ona', 'special', 'specials',
  'bd', 'web', 'dl', 'webrip', 'bluray', 'remux', 'dual', 'audio', 'multi',
  'subtitle', 'subs', 'eng', 'jpn', 'hevc', 'avc', 'av1', 'aac', 'flac', 'opus',
  'truehd', 'ddp', 'dts', 'x265', 'x264', 'h265', 'h264', '10bit', '8bit', 'hi10p',
  'repack', 'batch', 'uncensored', 'netflix', 'amzn', 'nf', 'crunchyroll'
])

/** Release-name noise that carries digits but never identifies an entry. */
const RELEASE_NUMBER_NOISE = [
  /\[[^\]]*\]/g,
  /\([^)]*\)/g,
  /\bS\d{1,2}(?:E\d{1,3})*\b/gi,
  /\bE\d{1,3}\b/gi,
  /\b(?:season|part|cour)\s*\d{1,2}\b/gi,
  // Extras index on the pack line ("OVA 2", "Special 1") — not Steins;Gate 0.
  /\b(?:OVAs?|OADs?|Specials?|SPs?)\s*\d{1,2}\b/gi,
  /\bP\d\b/gi,
  /\b\d{1,2}\s?-?\s?bits?\b/gi,
  /\b(?:aac|ac-?3|e-?ac-?3|dts(?:-hd)?|ddp?|truehd|opus|flac|mp3|pcm)\s*\d(?:\.\d)?\b/gi,
  /\b\d\.\d\b/g,
  /\bv\d\b/gi,
  /\bx?26[45]\b/gi,
  // Anthology inventory counts (`3 Short Films: …`) — not Steins;Gate 0.
  /\b\d{1,2}\s+(?:short\s+)?(?:films?|movies?|ovas?|specials?|episodes?|shorts?)\b/gi,
  // Batch coverage. Tilde is unambiguous; a dash needs both sides padded, or
  // "Steins;Gate 0 - 05" reads as a range and the sequel marker disappears.
  /\b\d{1,4}\s*[~–—]\s*\d{1,4}\b/g,
  // Tight dashes are ranges ("Movie 1-6", "001-250"). A *spaced* dash is the episode
  // separator, so it only counts as a range when both sides are padded — otherwise
  // "Steins;Gate 0 - 05" reads as a range and the sequel marker disappears.
  /\b\d{1,4}-\d{1,4}\b/g,
  /\b\d{2,4}\s+-\s+\d{2,4}\b/g,
  /\.(?:mkv|mp4|avi|m2ts|ts)$/i
]

/**
 * Word-shaped sequel markers are safe to judge without knowing the episode number.
 * Digit-shaped ones ("Steins;Gate 0") are not: with no episode to exclude, every
 * "- 05" reads as a sequel marker and the gate rejects the whole world.
 */
const SEQUEL_MARKER_WORD_RE = /^(?:ii|iii|iv|vi|zero|gaiden|gig|next|final|reverse|second|third)$/i
const SEQUEL_MARKER_ANY_RE = /^(?:[0-9]{1,2}|ii|iii|iv|vi|zero|gaiden|gig|next|final|reverse|second|third)$/i

/**
 * Vocabulary that names a fan re-dub rather than the show it re-dubs. Multi-word, so it is
 * matched against the line instead of the token list `releaseIdentityTokens` produces
 * (which would split "Gag Dub" apart).
 *
 * Scoped by what the stored probe corpora actually contain, not by what sounds derivative:
 *   - `dub` alone is out — every second BD pack says `Dual Audio` / `Eng Dub`. The dub words
 *     are recognised only behind `fan` / `gag`.
 *   - `redub` is out: official re-recordings are routinely labelled that way and are the
 *     real show.
 *   - `parody` is out. Its only appearance across the corpora is
 *     `Kimi ga Nozomu Eien / Rumbling Gundam Parody + Ayu Mayu Gekijou / Theater Specials
 *     (1080p BD)` — an *official* parody short listed inside a specials pack of the real
 *     show. A word that names a bonus episode as often as it names a fan work cannot veto.
 */
const DERIVATIVE_WORK_RE = /\babridged\b|\b(?:fan|gag)[\s._-]?dubs?\b/i

/**
 * Family of a matched derivative marker, so spelling and plurals do not decide whether a
 * target claims its own word: "Fan-Dub" ≡ "fandubs" ≡ "Gag Dub".
 * @param {string} marker
 */
function derivativeMarkerKey (marker) {
  return /dubs?$/i.test(String(marker || '').replace(/[^a-z]+/gi, '')) ? 'dub' : 'abridged'
}

/**
 * Significant tokens of a release name, with the numbers every release carries
 * (episode, season, part, bit depth, channel layout, revision, batch range) removed.
 * @param {string} s
 */
function releaseIdentityTokens (s) {
  let out = String(s || '')
  for (const rx of RELEASE_NUMBER_NOISE) out = out.replace(rx, ' ')
  return out
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((t) => t && !TITLE_NOISE_TOKENS.has(t) && !/^\d{3,4}p$/.test(t) && !/^\d{3,}$/.test(t))
}

/**
 * The sequel marker a release carries that none of the target titles explain —
 * the "0" of "Steins;Gate 0", the "GIG" of "S.A.C. 2nd GIG". Null when clean.
 *
 * Validated against the corpus: catches those two plus the SAC/2nd GIG file split,
 * and rejects none of the 126 `mustMatchRelease` fixtures.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @param {number[]} [wantedEpisodes]
 * @returns {string | null}
 */
export function unaccountedSequelMarker (releaseTitle, targetTitles, wantedEpisodes = []) {
  if (!releaseTitle || !targetTitles?.length) return null
  const eps = (wantedEpisodes || []).filter((n) => Number.isFinite(Number(n)))
  const spelled = Object.fromEntries(Object.entries(ORDINAL_WORDS).map(([w, n]) => [n, w]))
  const accounted = new Set(targetTitles.flatMap((t) => releaseIdentityTokens(t)).flatMap((t) => [t, spelled[t]]))
  const epStrs = new Set(
    eps.flatMap((n) => [String(Number(n)), String(Number(n)).padStart(2, '0')])
  )
  const extras = releaseIdentityTokens(releaseTitle)
    .filter((t) => !accounted.has(t) && !epStrs.has(t))
  // Identity tokenization correctly drops parentheticals before comparing ordinary title
  // words, but scene groups often put a sequel's proper name there: `Tegami Bachi
  // (REVERSE)`. `REVERSE` is the separately-filed second season, not packaging. Read this
  // one word back from that position; a target that actually owns the word keeps it through
  // `accounted`, and no other parenthetical metadata is widened into a sequel signal.
  if (!accounted.has('reverse') && /\(\s*reverse\s*\)/i.test(String(releaseTitle))) return 'reverse'
  // Only judge digits when the caller told us which episode to discount.
  const rx = eps.length ? SEQUEL_MARKER_ANY_RE : SEQUEL_MARKER_WORD_RE
  return extras.find((t) => rx.test(t)) || null
}

/** Japanese genitive/topic particles that bind a preceding noun to the word after them. */
const GENITIVE_PARTICLE_RE = /^(?:no|na|ga|wa|wo|ni|e)$/

/**
 * Release tokens with the grammar left in — `releaseIdentityTokens` drops the particles,
 * which is right for counting identity words and wrong for reading title structure.
 * @param {string} s
 */
function releaseTokensWithParticles (s) {
  let out = String(s || '')
  for (const rx of RELEASE_NUMBER_NOISE) out = out.replace(rx, ' ')
  return out
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
}

/**
 * A target title of the shape the one-word-brand branch in `titlesLooselyMatch` keys on:
 * a single latin token of 6–9 folded characters (`Berserk`, `Windaria`, `Pretear`).
 * @param {string} t
 */
function isOneWordBrandTitle (t) {
  const f = matchForms(t)
  if (!f.latin) return false
  if (String(f.latin).trim().split(/\s+/).filter(Boolean).length !== 1) return false
  const k = f.body || foldAlnum(f.latin)
  return k.length >= 6 && k.length <= 9
}

/**
 * `The Bathroom` / `THE FOOL !` collapse to one content word once articles are dropped.
 * Same collision class as a bare one-word brand once that word sits mid-line in an
 * unrelated episode title (`Hanako-kun of the Bathroom`, `… The Fool`).
 * @param {string} t
 */
function isArticleCollapsedOneWordBrand (t) {
  const collapsed = foldMatchFillers(String(t || ''))
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (collapsed.length !== 1) return false
  const k = foldAlnum(collapsed[0])
  return k.length >= 6 && k.length <= 9
}

/**
 * The word a release carries that no target title explains, when the *only* thing the
 * release matched on was a bare one-word brand title.
 *
 * The one-word-brand branch in `titlesLooselyMatch` accepts its brand as a whole token
 * anywhere in the longer side, which is right for the short ani-mappings alts it exists
 * for (`nanoha` inside `Mahou Shoujo Lyrical Nanoha`) and wrong when the brand is also an
 * ordinary word: AniList's English title for the 1997 `Berserk` is the bare word, so
 * `Boushoku no Berserk` (2023) matched it, and a release of the 2023 show naming neither a
 * year nor a season slipped both recency checks too.
 *
 * Narrowing the branch itself was measured at -1853 / +0 and rejected — pairwise, the two
 * strings genuinely do not separate. This reads the same situation with more information:
 * the *whole* target title set, the way `unaccountedSequelMarker` above already does. A
 * release that names the show under a longer title matches that longer title directly and
 * never reaches here.
 *
 * What counts as evidence is deliberately narrow. Taking *any* unaccounted word off the
 * line costs -1335 (measured): a release name is full of words no title explains — source
 * tags the noise list happens not to carry (`dvdrip`, `webdl`), uploader handles
 * (`AniPlague`, `SoftSub`), foreign-language leaders. So the word has to be bound to the
 * brand by title grammar rather than merely present: a genitive particle on the left
 * (`Boushoku no Berserk`, `Goumon Baito-kun no Nichijou`) or `of` on the right (`Berserk
 * of Gluttony`). That construction makes the brand the *head noun of a longer name*, which
 * is the whole shape of the collision; no release of the show itself pins a foreign content
 * word to its own title that way, which is why the format-tag noise stops counting.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {string | null}
 */
export function unaccountedBrandContext (releaseTitle, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return null
  const matching = targetTitles.filter((t) => titlesLooselyMatch(releaseTitle, t))
  // Nothing matched, or something richer than a bare brand did — not this branch's doing.
  if (
    !matching.length ||
    !matching.every((t) => isOneWordBrandTitle(t) || isArticleCollapsedOneWordBrand(t))
  ) {
    return null
  }

  const brands = new Set(
    matching.map((t) => {
      if (isOneWordBrandTitle(t)) return matchForms(t).body || foldAlnum(matchForms(t).latin)
      return foldAlnum(foldMatchFillers(t))
    })
  )
  const accounted = new Set(targetTitles.flatMap((t) => releaseIdentityTokens(t)))
  // Particles survive here (`releaseIdentityTokens` drops them) — they are the signal.
  const toks = releaseTokensWithParticles(releaseTitle)
  /** A word that could head a title, as opposed to a crumb or a stray digit run. */
  const content = (t) => !!t && /^[a-z]{5,}$/.test(t) && !TITLE_NOISE_TOKENS.has(t) && !accounted.has(t)

  // The third binding is punctuation, and it is gone by the time the tokens above exist: a
  // colon makes the brand the head of a longer name exactly as a particle does. `Bleach:
  // Thousand-Year Blood War` is its own AniList entry, and neither the sequel-marker
  // vocabulary nor a season reading can see that — the sequel writes `(Season 1)`, the 2004
  // series wants season 1, and the two agree. 366 episodes of the wrong show, on the largest
  // audience in the audited set.
  //
  // Only the word immediately left of the colon counts as the brand, so a colon anywhere
  // else on the row is not evidence, and the word right of it has to be title vocabulary —
  // packaging is what a group legitimately writes there (`Bleach: The Complete Series`).
  //
  // The segment also has to be *entirely* foreign to the target. A show whose own English
  // title carries a subtitle is written exactly like the collision — `Uzumaki: Spiral into
  // Horror` against the bare `Uzumaki` — and AniList often files that subtitle as a synonym
  // rather than as the title, so the release never matches the longer form and lands here.
  // One accounted word in the segment is enough to tell the two apart: `spiral` is the
  // target's own synonym `The Spiral`, whereas nothing in `Sennen Kessen Hen`, `The Missing
  // Pieces` or `Eureka Seven Hi-Evolution 2` is anything the target ever called itself.
  // Scanning for the first *unaccounted* word instead skips straight past the evidence and
  // reads `horror`, which is how the rule refused four good rows of the 2024 Uzumaki.
  const colonParts = String(releaseTitle).split(':')
  for (let i = 1; i < colonParts.length; i++) {
    const left = releaseTokensWithParticles(colonParts[i - 1])
    if (!left.length || !brands.has(left[left.length - 1])) continue
    const right = releaseTokensWithParticles(colonParts[i])
    if (right.some((t) => /^[a-z]{5,}$/.test(t) && accounted.has(t))) continue
    const head = right.find((t) => content(t) && !RELEASE_VOCAB_RE.test(t))
    if (head) return head
  }

  for (let i = 0; i < toks.length; i++) {
    if (!brands.has(toks[i])) continue
    // "<word> no <brand>" — the brand is the possessed noun of someone else's title.
    if (GENITIVE_PARTICLE_RE.test(toks[i - 1] || '') && content(toks[i - 2])) return toks[i - 2]
    // "<brand> of <word>" — the English rendering of the same construction.
    if (/^of$/.test(toks[i + 1] || '') && content(toks[i + 2])) return toks[i + 2]
    // "<word> of [the] <brand>" — episode titles that merely mention the brand
    // (`Hanako-kun of the Bathroom` against the short film `The Bathroom`).
    // Walk left past short honorific crumbs (`kun`/`san`/`chan`) to the content head.
    if (/^the$/.test(toks[i - 1] || '') && /^of$/.test(toks[i - 2] || '')) {
      for (let j = i - 3; j >= 0 && j >= i - 6; j--) {
        if (content(toks[j])) return toks[j]
      }
    }
    if (/^of$/.test(toks[i - 1] || '') && content(toks[i - 2])) return toks[i - 2]
  }
  return null
}

/**
 * A fan re-dub: a *different work* that borrows the show's whole name.
 *
 * `Hellsing Ultimate Abridged` is a fan-made comedy re-dub of `Hellsing Ultimate`, and no
 * gate downstream can tell them apart — it declares no season, its episode numbering is the
 * real show's, and containment matching cannot help because the re-dub's name is the show's
 * name plus one word. AutoGrab picked it for a Hellsing Ultimate target: ten episodes at
 * ~0.1 GB each win the small download-size bands outright, so the *worse* the file is, the
 * more likely it is to be chosen.
 *
 * A *leading* bracket is the release group, not a claim about the content, and it has to be
 * ignored: `Abridged Subs` is a real fansub group whose `[Abridged Subs] Mashiro-Iro
 * Symphony - 01` is an ordinary episode — and one the coverage audits count, since the group
 * appears in both `groups_app` and `groups_reference`. `[Abridged] Panty and Stocking with
 * Garterbelt - 01` is the same shape. Later brackets stay in scope, because that is where
 * the claim goes when the group is someone else: `[TaruCha Productions] Minami-Ke 01
 * [FANDUB]`.
 *
 * A marker that is one item of a bracketed list of the release's contents (`Complete ORIGINAL
 * and ULTIMATE (OVAs, The Dawn, Abridged)`) names one part of a pack, not the release: the
 * pack is left to its files, and the delivery plan never selects the re-dub's own files
 * (`pathIsDerivativeWork`). A release that is itself the re-dub (`(English Fandub)`,
 * `[Americanized Gag Dub]`, `(F8L Abridged Cut)`) states it alone and stays refused.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles the show's own names, so a word cannot veto itself
 * @returns {string | null} the marker the target does not claim, or null when clean
 */
export function unaccountedDerivativeMarker (releaseTitle, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return null
  const line = String(releaseTitle).replace(/^\s*[[(][^\])]*[\])]/, ' ')
  const m = [...line.matchAll(new RegExp(DERIVATIVE_WORK_RE.source, 'gi'))].find((match) => !listedContentItem(line, match))
  if (!m) return null
  // Same normalisation both sides, so a target spelled "Fandub" claims a release's
  // "Fan-Dub". A show whose own AniList title carries the word is never vetoed by it —
  // the precedent is `ownWords` in resolve.js's `looksLikeWholeSeriesRelease`.
  const key = derivativeMarkerKey(m[0])
  const claimed = targetTitles.some((t) => {
    const own = String(t || '').match(DERIVATIVE_WORK_RE)
    return !!own && derivativeMarkerKey(own[0]) === key
  })
  return claimed ? null : m[0]
}

/**
 * Whether the line names a fan re-dub OF THIS SHOW: one of the target's own titles followed at once by a re-dub marker the target's
 * names do not claim (`TFS Dragon Ball Z Abridged Collection` for Dragon Ball Z). The title test refuses such a line before the re-dub
 * check reads it (the re-dubber's words around the name are not the show's), so it was `no_match` and in no section of the list
 * (registry 8.65, owner R265: a fan re-dub is listed, never taken by itself). A marker after another work's name (`Naruto Abridged` for
 * Dragon Ball Z) names that work: still no match. A leading bracket is the group, as in `unaccountedDerivativeMarker`.
 * @param {string} line
 * @param {string[]} targetTitles
 * @returns {boolean}
 */
export function namesTargetDerivative (line, targetTitles) {
  if (!line || !targetTitles?.length || !unaccountedDerivativeMarker(line, targetTitles)) return false
  const fold = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const hay = ` ${fold(String(line).replace(/^\s*[[(][^\])]*[\])]/, ' '))} `
  return targetTitles.some((t) => {
    const own = fold(t)
    return own.length >= 4 && new RegExp(` ${own} (?:abridged|(?:fan|gag) ?dubs?) `).test(hay)
  })
}

/**
 * Whether a derivative marker stands alone as one item of a bracketed list of two or more (`(OVAs, The Dawn, Abridged)`,
 * `[TV + Movie + Abridged]`).
 * @param {string} line
 * @param {RegExpMatchArray} match
 */
function listedContentItem (line, match) {
  const at = /** @type {number} */ (match.index)
  for (const [open, close] of [['(', ')'], ['[', ']']]) {
    const start = line.lastIndexOf(open, at)
    const end = line.indexOf(close, at + match[0].length)
    if (start < 0 || end < 0 || line.slice(start + 1, at).includes(close)) continue
    const inner = line.slice(start + 1, end)
    const items = inner.split(/\s*(?:,|\+|&)\s*/).map((item) => item.trim()).filter(Boolean)
    if (items.length >= 2 && items.some((item) => item.toLowerCase() === match[0].toLowerCase())) return true
  }
  return false
}

/**
 * Title-identity numbers a string carries (`2199`, `0079`, `2202`).
 *
 * Deliberately does **not** run the full `RELEASE_NUMBER_NOISE` suite: the spaced
 * batch-range pattern `\d{2,4} - \d{2,4}` swallows `2199 - 01` (brand year + episode
 * separator) as if it were a pack range. Brackets, parens, and file extensions are
 * enough to keep CRC/resolution crumbs out.
 * @param {string} s
 */
function titleIdentityNumberTokens (s) {
  const toks = String(s || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\.(?:mkv|mp4|avi|m2ts|ts)$/i, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
  /** @type {string[]} */
  const out = []
  for (let i = 0; i < toks.length; i++) {
    if (!isTitleIdentityNumberToken(toks[i])) continue
    // Leading catalog indexes ("2093 Kurohime") are not brand years — a brand year sits
    // after some title text (Yamato 2199, Gundam 0079, U.C.0123).
    if (i === 0) continue
    out.push(toks[i])
  }
  return out
}

/**
 * A sci-fi brand year the release carries that no target title explains —
 * the `2199` of `Uchuu Senkan Yamato 2199` against the 1974 show.
 *
 * `titlesLooselyMatch` and `releaseIdentityTokens` both treat `/^\d{3,}$/` as noise, so
 * the remake line collapses to the parent name and the general year check cannot help:
 * `2199` is not a plausible premiere year for `releaseYearContradictsTarget`.
 * `unaccountedSequelMarker` only judges
 * 1–2 digit markers. This is that missing signal, for the 4-digit brand-year shape.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {string | null}
 */
export function unaccountedTitleIdentityNumber (releaseTitle, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return null
  const accounted = new Set(targetTitles.flatMap((t) => titleIdentityNumberTokens(t)))
  return titleIdentityNumberTokens(releaseTitle).find((t) => !accounted.has(t)) || null
}

/**
 * The remake's match bag is year-branded (`… Yamato 2199`) and the release names only
 * the parent. `titlesLooselyMatch` accepts the shorter line inside the longer title, so
 * a bare 1974 row would satisfy the 2199 entry without this check.
 *
 * Fires only when *every* loosely-matching target title carries an identity number —
 * if the entry also goes by a yearless synonym, that synonym is allowed to stand alone.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @returns {string | null}
 */
export function missingTitleIdentityNumber (releaseTitle, targetTitles) {
  if (!releaseTitle || !targetTitles?.length) return null
  const matching = targetTitles.filter((t) => titlesLooselyMatch(releaseTitle, t))
  if (!matching.length) return null
  const required = matching.map((t) => titleIdentityNumberTokens(t))
  if (!required.every((toks) => toks.length > 0)) return null
  const have = new Set(titleIdentityNumberTokens(releaseTitle))
  if (required.some((toks) => toks.some((t) => have.has(t)))) return null
  return required[0][0] || null
}

/**
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @param {{
 *   seasonHint?: number,
 *   partHint?: number,
 *   wantedEpisodes?: number[],
 *   seasonalEpisode?: number,
 *   ownTitles?: string[],
 *   relatedTitles?: string[],
 *   episodeSpan?: { lo: number, hi: number } | null
 * }} [opts]
 * @returns {boolean}
 */
/**
 * True when the release line carries the show's title in its original script.
 *
 * The title bag this module builds is latin by construction, and rightly so — Nyaa indexes
 * the latin line and a CJK query only spends budget. But the *rows* are another matter:
 * Chinese and Japanese groups routinely ship a line whose only name is the native one
 * (`[GM-Team][国漫][镇魂街 第2季 北落师门]`, `[Animax] みちるレスキュー! | Michiru Rescue!`),
 * and those rows arrive anyway — from the id-addressed hosts, or alongside a latin alias
 * that matched some other query. Dropping them audits the entry as having nothing while
 * its only release sits in the response.
 *
 * Recognition only; nothing here is ever used to build a query.
 *
 * Compared with separators removed, since the scripts do not space their words and groups
 * pad them arbitrarily. Short names are refused: two ideographs are a fragment, not an
 * identification, and would match half the index. The season gate downstream is what keeps
 * a season-1 native name from claiming its own sequel's rows.
 *
 * @param {string} releaseTitle
 * @param {string[] | undefined} nativeTitles
 * @returns {boolean}
 */
const NATIVE_STRIP_RE = /[\s　_.,~・★☆♪♡♥◆◇○●:：\-–—/|[\]()【】「」『』]/
const CJK_AFTER_TITLE_RE = /^(?:第[\d一二三四五六七八九十百千]|全\d|全[集話话期季部]|完[结結全]|合集|总集|總集|総集|番外|特[别別典]|动[画畫]|動[画畫]|[简簡繁中日双雙][体體繁文字语語]|内[封嵌]|內[封嵌]|外[挂掛]|无修|無修|前[篇編编]|后[篇編编]|後[篇編编]|剧[场場]|劇[场場]|映画|劇場)/

export function releaseCarriesNativeTitle (releaseTitle, nativeTitles) {
  if (!releaseTitle || !nativeTitles?.length) return false
  // Latin words inside a native title are matched in any case (`制服処女 THE ANIMATION` for `制服処女 the Animation`).
  // R457-1: Fold fullwidth `！`/`？` to ASCII `!`/`?` (1-to-1, preserving index alignment and bang-count
  // distinctions like `けいおん!` vs `けいおん!!`) so fullwidth Japanese archive titles match AniList's ASCII punctuation.
  const raw = String(releaseTitle || '').toLowerCase().replace(/！/g, '!').replace(/？/g, '?')
  let hay = ''
  const origIdx = []
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (NATIVE_STRIP_RE.test(ch)) continue
    hay += ch
    origIdx.push(i)
  }
  if (!hay) return false
  const strip = (s) => String(s || '').toLowerCase().replace(/！/g, '!').replace(/？/g, '?').replace(/[\s　_.,~・★☆♪♡♥◆◇○●:：\-–—/|[\]()【】「」『』]/g, '')
  return nativeTitles.some((t) => {
    const needle = strip(t)
    if (!needle || !CJK_RE.test(needle)) return false
    // Latin runs inside a native title ("Fate/stay night [Unlimited Blade Works]") make it
    // long without making it distinctive, so the length floor counts CJK characters only.
    const cjkChars = (needle.match(/[぀-ヿ㐀-鿿豈-﫿가-힯]/g) || []).length
    if (cjkChars < 3) return false
    const startsCjk = CJK_RE.test(needle[0])
    const endsCjk = CJK_RE.test(needle[needle.length - 1])
    let from = 0
    while (from <= hay.length - needle.length) {
      const idx = hay.indexOf(needle, from)
      if (idx < 0) break
      const start = origIdx[idx]
      const end = origIdx[idx + needle.length - 1]
      const prev = start > 0 ? raw[start - 1] : ''
      const next = end + 1 < raw.length ? raw[end + 1] : ''
      // Reject CJK compound substrings where a native title sits inside a different CJK word
      // (e.g. One Piece's `海賊王` inside Fena: Pirate Princess's `海賊王女`).
      const leftOk = !startsCjk || !prev || !CJK_RE.test(prev)
      const rightOk = !endsCjk || !next || !CJK_RE.test(next) || CJK_AFTER_TITLE_RE.test(raw.slice(end + 1)) ||
        (needle.endsWith('番外') && /^[篇編编](?:(?![぀-ヿ㐀-鿿豈-﫿가-힯])|(?=第[\d一二三四五六七八九十]|全\d))/.test(raw.slice(end + 1)))
      const bangOk = (!needle.endsWith('!') || next !== '!') && (!needle.endsWith('?') || next !== '?')
      if (leftOk && rightOk && bangOk) return true
      from = idx + 1
    }
    // R354-2: Chinese donghua native titles with inserted season tag (`[枪神记 第3季：血族秘史]` vs `枪神记 血族秘史篇`):
    // strip `第<N>季` from the release and allow optional trailing `篇`/`编`/`編` when >= 6 CJK chars remain.
    if (cjkChars >= 7 && /第[\d一二三四五六七八九十]+季/.test(raw)) {
      const rawNoSeason = raw.replace(/第[\d一二三四五六七八九十]+季/g, '')
      let hayNs = ''
      const origNs = []
      for (let i = 0; i < rawNoSeason.length; i++) {
        const ch = rawNoSeason[i]
        if (NATIVE_STRIP_RE.test(ch)) continue
        hayNs += ch
        origNs.push(i)
      }
      const candidates = [needle]
      if (/[篇编編]$/.test(needle) && cjkChars >= 7) candidates.push(needle.slice(0, -1))
      for (const nd of candidates) {
        let f2 = 0
        while (f2 <= hayNs.length - nd.length) {
          const i2 = hayNs.indexOf(nd, f2)
          if (i2 < 0) break
          const s2 = origNs[i2]
          const e2 = origNs[i2 + nd.length - 1]
          const p2 = s2 > 0 ? rawNoSeason[s2 - 1] : ''
          const n2 = e2 + 1 < rawNoSeason.length ? rawNoSeason[e2 + 1] : ''
          const lOk = !startsCjk || !p2 || !CJK_RE.test(p2)
          const rOk = !endsCjk || !n2 || !CJK_RE.test(n2) || CJK_AFTER_TITLE_RE.test(rawNoSeason.slice(e2 + 1))
          if (lOk && rOk) return true
          f2 = i2 + 1
        }
      }
    }
    return false
  })
}

/**
 * The installment markers a line or title states, normalized so a line and the entry's own titles compare: a sequel word
 * (`SEQUEL_MARKER_WORD_RE`: final, second, ii, ...; `kanketsu`), `Season N` for N > 1, the CJK final-arc words (完結編 / 完结篇 /
 * 最終章 / 最终季 → `final`), and 第N期 / 第N季 / 第N部 for N > 1 (digits or 一…十) → `season:N`. A roman-numeral sequel word (`II`,
 * `Ⅱ`, `IV`) is the installment number it spells → `number:N`, so it compares with an own title's closing number (`ownTitleNumber`).
 * @param {string} text
 * @returns {Set<string>}
 */
function installmentMarkers (text) {
  const s = String(text || '')
  const out = new Set()
  for (const w of s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)) {
    if (SEQUEL_MARKER_WORD_RE.test(w)) out.add(ROMAN_INSTALLMENT_VALUES[w] ? `number:${ROMAN_INSTALLMENT_VALUES[w]}` : w)
    if (w === 'kanketsu') out.add('final')
  }
  for (const m of s.matchAll(/\bseason\s*(\d{1,2})\b/gi)) if (Number(m[1]) > 1) out.add(`season:${Number(m[1])}`)
  if (/完[結结][編编篇]|最[終终][章季]/.test(s)) out.add('final')
  for (const m of s.matchAll(/第\s*(\d{1,2}|[一二三四五六七八九十])\s*[期季部]/g)) {
    const n = /\d/.test(m[1]) ? Number(m[1]) : CJK_NUMERALS.indexOf(m[1]) + 1
    if (n > 1) out.add(`season:${n}`)
  }
  return out
}

/**
 * The line states an installment (`The Final Season`, `完结篇`, `第2季`, `Season 3`) that none of the entry's own titles states.
 * Then a name the line carries in another script (`进击的巨人`, which the first season and every sequel share) proves only the franchise,
 * not this entry: resolve.js reads `releaseCarriesNativeTitle` as title proof only without such a marker (16498 /rank, 2026-11-05).
 * @param {string} releaseTitle
 * @param {string[]} ownTitles the entry's titles in every script
 * @returns {boolean}
 */
export function lineAddsInstallment (releaseTitle, ownTitles) {
  const own = new Set((ownTitles || []).flatMap((t) => [...installmentMarkers(t), ...ownTitleNumber(t)]))
  return [...installmentMarkers(releaseTitle)].some((m) => !own.has(m))
}

/** The roman-numeral words `SEQUEL_MARKER_WORD_RE` lists, by the installment number they spell. */
const ROMAN_INSTALLMENT_VALUES = { ii: 2, iii: 3, iv: 4, vi: 6 }

/**
 * An own title that closes on its installment number (`Xing You Ji: Fengbao Famila 2`, `星游记之风暴法米拉2`, digits or 一…十, N > 1) owns
 * that number in any spelling: the line's `Ⅱ` beside the native `星游记之风暴法米拉2` is the entry's own installment, not an added one
 * (116966; e681d77 had refused the film's only rip). A line marker reads a number only from a roman numeral, so a franchise-head
 * entry's titles (no closing number) still own none.
 * @param {string} title
 * @returns {string[]}
 */
function ownTitleNumber (title) {
  const tail = String(title || '').trim().match(/(?<!\d)(?:(\d{1,2})|([一二三四五六七八九十]))$/)
  if (!tail) return []
  const n = tail[1] != null ? Number(tail[1]) : CJK_NUMERALS.indexOf(tail[2]) + 1
  return n > 1 ? [`number:${n}`] : []
}

/**
 * True when the release carries the target's native title *and* that native title is
 * itself the installment label — `星游记之风暴法米拉2` for the second film.
 *
 * Chinese and Japanese release lines number a film series inside the name rather than
 * beside it, so there is no `Movie 2` token for `movieInstallmentFromRelease` to find and
 * no colon subtitle for `releaseNamesInstallmentFilm`: the whole of the evidence is the
 * digit on the end of the title. The installment gate refused the only rip of the film on
 * any index (`[GM-Team][国漫电影][星游记之风暴法米拉2][…][Movie]` for Xing You Ji: Fengbao
 * Famila 2), while correctly refusing the `…1` row sitting right beside it.
 *
 * Safe because the number must be part of the *matched* string: a franchise-head native
 * title carries no digit and so can never claim an installment, and the sibling film's
 * line does not contain this title. Arabic digits and CJK numerals both count, since
 * either spelling appears on these releases.
 *
 * @param {string} releaseTitle
 * @param {string[] | undefined} nativeTitles
 * @param {number} abs installment index (>1)
 * @returns {boolean}
 */
export function releaseCarriesNativeInstallmentTitle (releaseTitle, nativeTitles, abs) {
  const n = Number(abs)
  if (!(Number.isFinite(n) && n > 1) || !releaseTitle || !nativeTitles?.length) return false
  const numbered = nativeTitles.filter((t) => {
    const s = String(t || '').trim()
    if (!s) return false
    const tail = s.match(/(?:(\d{1,2})|([一二三四五六七八九十]))\s*$/)
    if (!tail) return false
    const value = tail[1] != null ? Number(tail[1]) : CJK_NUMERALS.indexOf(tail[2]) + 1
    return value === n
  })
  return numbered.length ? releaseCarriesNativeTitle(releaseTitle, numbered) : false
}

/** 一…十, indexed so position + 1 is the value. Beyond ten an installment index is not a thing. */
const CJK_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

/**
 * The two names describe the same work once season/part wording is set aside — as opposed
 * to merely sharing a franchise head, which `titlesLooselyMatch` also accepts.
 * @param {string} a
 * @param {string} b
 */
function bodiesMatchExactly (a, b) {
  const fa = foldAlnum(stripSeasonWords(a).body || a)
  const fb = foldAlnum(stripSeasonWords(b).body || b)
  return !!fa && !!fb && fa === fb
}

/**
 * The release names a cour-specific synonym of a Part 2+ entry, not the bare franchise
 * / shared-arc head that the prior cour also uses.
 *
 * English AniList titles are often `ORIENT Part 2` while Erai ships
 * `Orient - Awajishima Gekitou-hen - 01`. The Part gate must not refuse that line, but
 * must still refuse `Orient - 01` and `Dr. Stone - New World - 01` (Part 1 of a shared
 * arc). Expand's Part-stripped body (`dr stone new world`) is the shared-arc shape —
 * matching only that does not count.
 *
 * A line named, as written, by a related work's own title and by none of the entry's (`Sword Art Online - Alicization -
 * War of Underworld - 11` beside the entry's `... War of Underworld Part 2`) names that work, no cour of this one.
 *
 * @param {string} releaseTitle
 * @param {string[]} targetTitles
 * @param {number} [wantPart]
 * @param {string[] | null} [ownTitles]
 * @param {string[] | null} [relatedTitles] the related works' own titles
 * @returns {boolean}
 */
export function releaseNamesCourNativePart (releaseTitle, targetTitles, wantPart, ownTitles = null, relatedTitles = null) {
  if (!(Number(wantPart) > 1)) return false
  const cleaned = stripTrailingMatchNoise(stripReleaseNoise(releaseTitle))
  if (!cleaned) return false
  const releaseFold = foldAlnum(cleaned)
  const written = foldAlnum(stripReleaseNoise(releaseTitle))
  if ((relatedTitles || []).some((title) => foldAlnum(title) === written) && !(ownTitles || []).some((title) => foldAlnum(title) === written)) return false
  for (const t of targetTitles || []) {
    if (Number(partSplitNumber(t)) > 0) continue
    const tKey = foldAlnum(stripSeasonWords(t).body || t)
    if (!tKey || tKey.length < 10) continue
    // Exact body (Awajishima) or the release stacks the distinctive arc name next to a
    // franchise gloss — Tangmen's `[Chongfan Haotian][Soul Land]` cleans to both.
    const exact = bodiesMatchExactly(cleaned, t) || bodiesMatchExactly(stripReleaseNoise(releaseTitle), t)
    const stacked = !exact && releaseFold.includes(tKey)
    if (!exact && !stacked) continue
    let sharedBare = false
    // The entry's own names, not the `Part 4` variants generated from its part number.
    for (const u of ownTitles?.length ? ownTitles : targetTitles || []) {
      // A cour closes the name (`Dr. STONE NEW WORLD Part 2`); a part opening its own subtitle is a story part (`JoJo Part 4: Diamond is Unbreakable`).
      if (!(Number(partSplitNumber(u)) > 1) || !/\b(?:part|cour)\s*\d+\s*$/i.test(String(u).trim())) continue
      const bare = foldAlnum(stripSeasonWords(u).body || u)
      if (bare && bare === tKey) {
        sharedBare = true
        break
      }
    }
    if (!sharedBare) return true
  }
  return false
}

/**
 * AniList often titles short mini-ONA as `{head} Mini Anime` while fansubs insert the
 * full parent between the bookends: `2.43 • Seiin Koukou Danshi Volley-bu - Mini Anime`.
 * Contiguous fold equality cannot see that; requiring the head *and* a mini marker does.
 *
 * @param {string} releaseTitle
 * @param {string} targetTitle
 * @returns {boolean}
 */
function releaseNamesMiniAnimeBookends (releaseTitle, targetTitle) {
  const m = String(targetTitle || '')
    .trim()
    .match(/^(.*?)[\s:_-]+(?:Mini(?:\s+Anime)?|ミニアニメ)\s*$/iu)
  if (!m) return false
  const head = foldAlnum(m[1])
  if (head.length < 3) return false
  const line = String(releaseTitle || '')
  if (!/\bmini(?:\s*anime)?\b/i.test(line) && !/ミニ/.test(line)) return false
  return foldAlnum(line).includes(head)
}

/**
 * `Tokyo Ghoul:re 2` → `Tokyo Ghoul:re Season 2`, but only when the bare trailing digit is
 * the season `releaseSeasonFromTitle` already reads off that title, equals `season`, and the
 * title states no worded season of its own. The same 2–9 window that reader uses, so
 * `86`, `Ranma 1/2` and year-branded names never qualify.
 * @param {string} title
 * @param {number} season
 * @returns {string | null}
 */
function wordedBareTrailingSeason (title, season) {
  const m = /^(.*\S)\s+([2-9])$/.exec(String(title || '').trim())
  if (!m || Number(m[2]) !== season) return null
  if (stripSeasonWords(m[1]).season != null || partSplitNumber(m[1]) != null) return null
  if (releaseSeasonFromTitle(String(title).trim()) !== season) return null
  if (foldAlnum(m[1]).length < 4) return null
  return `${m[1]} Season ${season}`
}

/**
 * Part/Cour index in any form a release spells it: `Part 2`, `Part.2`, `Part-2`, `Part_2`,
 * `Part2`, `Part 02`, `Part.II`, `Cour.2`, `2nd Cour`, `2nd.Part`, `Second Half`,
 * `Part Two`, `第2クール`. Null when none is stated.
 *
 * Deliberately wider than `statedPartNumber`, which reads only the whitespace-separated
 * form: this one gates a rewrite that would otherwise hand the next cour's episode 1 to
 * the cour-1 entry, so a spelling it misses is a wrong episode, while a spelling it
 * over-reads only leaves a row where it was before the rewrite existed.
 * @param {string} title
 * @returns {number | null}
 */
export function releaseStatedPartAnyForm (title) {
  const s = String(title || '')
  /** @type {number[]} */
  const found = []
  // One separator at most — a space run, or a single `.`, `_` or `-` — so the episode
  // dash of `2nd Cour - 01` is never read as `Cour 01`.
  for (const m of s.matchAll(/(?:^|[^a-z])(?:part|cour)(?:\s+|[._-])?(\d{1,2}|x|ix|viii|vii|vi|v|iv|iii|ii|i)(?![a-z0-9])/gi)) {
    const v = String(m[1]).toLowerCase()
    found.push(/\d/.test(v) ? Number(v) : PART_ROMAN[v])
  }
  for (const m of s.matchAll(/(?:^|[^a-z0-9])(\d{1,2})(?:st|nd|rd|th)(?:\s+|[._-])?(?:part|cour|half)(?![a-z])/gi)) found.push(Number(m[1]))
  for (const m of s.matchAll(/(?:^|[^a-z])(first|second|third|fourth|fifth)(?:\s+|[._-])?(?:part|cour|half)(?![a-z])/gi)) found.push(PART_WORDS[m[1].toLowerCase()])
  for (const m of s.matchAll(/(?:^|[^a-z])(?:part|cour)(?:\s+|[._-])?(one|two|three|four|five)(?![a-z])/gi)) found.push(PART_WORDS[m[1].toLowerCase()])
  for (const m of s.matchAll(/第\s*(\d{1,2})\s*クール/g)) found.push(Number(m[1]))
  const valid = found.filter((n) => Number.isFinite(n) && n > 0)
  return valid.length ? Math.max(...valid) : null
}

const PART_WORDS = /** @type {Record<string, number>} */ ({ one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5 })

/** Whether a title states a season in season words, every one of them `season` (`Show Season 2`; not `Show 2nd Season 4`). */
function titleSeasonWordsAre (title, season) {
  const stated = [/\bseasons?\s*0*(\d{1,2})\b/gi, /\bS0*(\d{1,2})\b/gi, /\b(\d{1,2})(?:st|nd|rd|th)\s+seasons?\b/gi]
    .flatMap((re) => [...String(title || '').matchAll(re)].map((m) => Number(m[1])))
  return stated.length > 0 && stated.every((n) => n === season)
}

export function releaseMatchesTargetTitles (releaseTitle, targetTitles, opts = {}) {
  if (!releaseTitle || !targetTitles?.length) return false
  const wantSeason = Number(opts.seasonHint)
  const wantPart = Number(opts.partHint)
  const releaseSeason = releaseSeasonFromTitle(releaseTitle)
  const releasePart = statedPartNumber(releaseTitle)
  // A sequel contains its parent's every token, so containment alone cannot separate
  // "Steins;Gate" from "Steins;Gate 0", or S.A.C. from S.A.C. 2nd GIG. The season and
  // part gates below only catch sequels that carry an S{n}/Part tag; these don't.
  // A leftover sequel marker that no target title accounts for is the missing signal.
  const supersetMarker = unaccountedSequelMarker(releaseTitle, targetTitles, opts.wantedEpisodes)
  if (supersetMarker) return false
  // Fan re-dubs are the other half of this blind spot — sideways instead of forward, since
  // "Hellsing Ultimate Abridged" is the show's name plus a word. They are deliberately NOT
  // vetoed here: this function answers "does the release name this show", and the re-dub
  // does. Callers that need the stronger question ask `unaccountedDerivativeMarker`
  // separately, so a re-dub can be told apart from a title that simply did not match —
  // `resolve.js` gives it its own reason code, and the modal lists it on the strength of it.
  // A bare one-word brand is the whole of the match, and the release names something else
  // besides ("Boushoku no Berserk" against the 1997 "Berserk").
  if (unaccountedBrandContext(releaseTitle, targetTitles)) return false
  // A sci-fi brand year the parent title never carries ("Yamato 2199" against 1974 Yamato).
  if (unaccountedTitleIdentityNumber(releaseTitle, targetTitles)) return false
  // And the reverse: a year-branded remake must not accept a bare parent line.
  if (missingTitleIdentityNumber(releaseTitle, targetTitles)) return false
  // Two of the entry's own names concatenated (`Endsky` + `Tsui no Sora` for synonym
  // `End Sky` beside the romaji). foldAlnum already glues spaces, so spaced synonyms
  // match their compacted release form.
  if (releaseIsTitleConcatenation(releaseTitle, targetTitles)) return true
  // Compare against parsed anime title when possible — caller may pass full Nyaa line;
  // fold still works on full lines but prefer matching the anime stem portion.
  const seasonSpan = releaseSeasonSpan(releaseTitle)
  const seasonSpanCoversWant =
    !!seasonSpan &&
    Number.isFinite(wantSeason) &&
    wantSeason > 0 &&
    wantSeason >= seasonSpan.lo &&
    wantSeason <= seasonSpan.hi
  return targetTitles.some((t) => {
    let matched =
      titlesLooselyMatch(releaseTitle, t) || releaseNamesMiniAnimeBookends(releaseTitle, t)
    // R354-3: Exact English `<Name> the <Modifier...> <Noun>` <-> `<Modifier...> <Noun> <Name>` permutation
    // (e.g. `Nell the Wandering Girl` <-> `Wandering Girl Nell`, >= 14 folded alnum chars, zero extra words).
    if (!matched) {
      const mPerm = /^([A-Z][a-z]{2,})\s+the\s+([A-Za-z]+(?:\s+[A-Za-z]+)+)$/.exec(String(t || '').trim())
      if (mPerm) {
        const swappedFk = foldAlnum(`${mPerm[2]} ${mPerm[1]}`)
        if (swappedFk.length >= 14 && foldAlnum(stripReleaseNoise(releaseTitle)) === swappedFk) matched = true
      }
    }
    // R269-1 + R337-5a: Reversed/bare pack tail (`Cluster Edge series complete`, `Cluster Edge TV Series Complete`,
    // `Show Series Batch`, `Smile PreCure Full Series`): only strip when the plain match failed AND target title `t`
    // does not itself end in `Series`/`Collection` (preserving `Aoi Bungaku Series Complete`).
    if (!matched && !/\b(?:Series|Collection)\s*$/i.test(String(t || '').trim()) &&
        (/\b(?:(?:TV|Anime)\s+)?(?:Series|Collection)\s+(?:Completed?|Batch)\b/i.test(releaseTitle) ||
         /\b(?:Full|Complete|Whole|Entire)\s+(?:(?:TV|Anime)\s+)?(?:Series|Collection)\s*$/i.test(releaseTitle))) {
      const strippedPack = String(releaseTitle)
        .replace(/\b(?:(?:TV|Anime)\s+)?(?:Series|Collection)\s+(?:Completed?|Batch)\b/gi, ' ')
        .replace(/\b(?:Full|Complete|Whole|Entire)\s+(?:(?:TV|Anime)\s+)?(?:Series|Collection)\s*$/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (strippedPack && strippedPack !== releaseTitle) {
        matched = titlesLooselyMatch(strippedPack, t)
      }
    }
    // R413-1: Trailing disc-box edition suffix (`Dash! Kappei BD-BOX`, `<Show> DVD-BOX`, `<Show> Blu-ray BOX`,
    // `<Show> Box Set`) left on `animeTitle` by anitomy: strip only when plain match failed and `t` itself does not end in `Box`.
    if (!matched && !/\bbox(?:\s*set)?\s*$/i.test(String(t || '').trim()) &&
        /\s+(?:(?:BD|DVD|LD|Blu-?ray)[-\s]?BOX(?:ES)?|BOX[-\s]?SET)\s*$/i.test(releaseTitle)) {
      const strippedBox = String(releaseTitle)
        .replace(/\s+(?:(?:BD|DVD|LD|Blu-?ray)[-\s]?BOX(?:ES)?|BOX[-\s]?SET)\s*$/i, '')
        .replace(/\s+/g, ' ')
        .trim()
      if (strippedBox && strippedBox !== releaseTitle) {
        matched = titlesLooselyMatch(strippedBox, t)
      }
    }
    // R273-1: Mid-title `The Animation` before a colon subtitle (`Anejiru The Animation: Shirakawa Sanshimai ni Omakase`
    // vs `Anejiru: Shirakawa Sanshimai ni Omakase`, or `Nosewasure: Onna Kyoushi...` vs `Nosewasure The Animation: Onna Kyoushi...`):
    // strip `\bthe\s+animation\b` immediately before `:` when a descriptive subtitle (>=6 alnum chars) follows on both sides.
    if (!matched && (/\bthe\s+animation\s*[:：]\s*\S/i.test(String(releaseTitle || '')) || /\bthe\s+animation\s*[:：]\s*\S/i.test(String(t || '')))) {
      const stripMidAnim = (s) => String(s || '').replace(/\s+\bthe\s+animation\s*([:：]\s*)/gi, '$1').replace(/\s+/g, ' ').trim()
      const cleanRelSeg = (s) => stripMidAnim(s)
        .replace(/(?:[\s\u2764\uFE0F♥★☆•·]+(?:Full\s*HD|FHD|UHD|4K|1080p|720p|480p|Uncen(?:sored)?|Censored|Decensored))+\s*$/gi, '')
        .trim()
      const tNoAnim = stripMidAnim(t)
      const subAfter = (s) => { const idx = s.search(/[:：]/); return idx > 0 ? foldAlnum(s.slice(idx + 1)) : '' }
      if (subAfter(tNoAnim).length >= 6) {
        const relSegs = [String(releaseTitle || ''), ...String(releaseTitle || '').split(/\s*[|｜/／]\s*/)]
          .map(cleanRelSeg)
          .filter((seg) => subAfter(seg).length >= 6)
        matched = relSegs.some((seg) =>
          (seg !== String(releaseTitle || '').trim() || tNoAnim !== String(t || '').trim()) &&
          titlesLooselyMatch(seg, tNoAnim)
        )
      }
    }
    // R339-3: Colon-brand + parenthesized English short-title (`Re:Zero kara Hajimeru Kyuukei Jikan (Break Time) 3rd Season`
    // -> `Re:Zero Break Time 3rd Season`), excluding meta/format parens.
    if (!matched) {
      const bm = /^([A-Za-z0-9]{2,}:[A-Za-z0-9]{2,})\s+.+?\(([A-Za-z][A-Za-z0-9 '&-]{5,35})\)(.*)$/.exec(String(t || '').trim())
      if (bm && !/^(?:tv|ova|ona|movie|special|dub|sub|provisional|color\s+version|zoku-?hen|season|part|mini|anime)/i.test(bm[2].trim())) {
        const shortBrand = `${bm[1]} ${bm[2].trim()}${bm[3] || ''}`.replace(/\s+/g, ' ').trim()
        const shortHead = `${bm[1]} ${bm[2].trim()}`.replace(/\s+/g, ' ').trim()
        const shortSeas = stripSeasonWords(shortBrand).season
        matched = titlesLooselyMatch(releaseTitle, shortBrand) ||
          (shortSeas != null && releaseSeason === shortSeas && titlesLooselyMatch(stripSeasonWords(releaseTitle).body, shortHead))
      }
    }
    // R339-5: Long (`>= 4` words, `>= 20` alnum) English title equivalence ignoring articles (`a`/`an`/`the`) and
    // trailing plural `-s` on `>= 5`-char words (`Transformers Legend of Micron` <-> `Transformers: Legends of the Microns`).
    if (!matched) {
      const normPluralArt = (s) => String(s || '')
        .normalize('NFKC')
        .replace(/\b(?:a|an|the)\b/gi, ' ')
        .replace(/\b([A-Za-z]{4,}[^sS])s\b/g, '$1')
        .replace(/\s+/g, ' ')
        .trim()
      const tNorm = normPluralArt(t)
      if ((tNorm.match(/[A-Za-z0-9]+/g) || []).length >= 4 && foldAlnum(tNorm).length >= 20) {
        const relNorm = normPluralArt(releaseTitle)
        if (relNorm !== releaseTitle || tNorm !== t) {
          matched = titlesLooselyMatch(relNorm, tNorm)
        }
      }
    }
    // Multi-season pack naming the franchise head (`You Yao | Are you OK (S01-S02)` for
    // `You Yao 2`). The trailing digit / `2nd Season` on the target is season identity;
    // the pack declares coverage via the span instead. Without this the head never
    // loosely-matches and the only on-index rip of the season stays `no_match`.
    if (!matched && seasonSpanCoversWant) {
      const head = String(t || '')
        .replace(/\b(?:\d+(?:st|nd|rd|th)\s+seasons?|seasons?\s*\d{1,2}|S\d{1,2})\s*$/i, '')
        .replace(/\s+\d{1,2}\s*$/u, '')
        .replace(/\s+/g, ' ')
        .trim()
      if (head.length >= 6 && foldAlnum(head) !== foldAlnum(t)) {
        matched = titlesLooselyMatch(releaseTitle, head)
        // A CJK alias sitting beside the latin head (`有药 | You Yao | …`) poisons
        // matchForms; strip CJK runs and retry on the latin remainder.
        if (!matched) {
          // A CJK alias sitting beside the latin head (`有药 | You Yao | …`) poisons
          // matchForms; strip CJK runs and drop the orphan `|` left behind.
          const cleaned = String(releaseTitle)
            .replace(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]+/g, ' ')
            .replace(/^(\[[^\]]*\])\s*\|\s*/, '$1 ')
            .replace(/\s+/g, ' ')
            .trim()
          matched = titlesLooselyMatch(cleaned, head)
        }
      }
    }
    // The entry's own name states its season as a bare trailing digit (`Tokyo Ghoul:re 2`,
    // AniList's only title for that season) while the release spells the same season out
    // (`Tokyo Ghoul:re 2nd Season`, `… S2`). `stripSeasonWords` reads only the worded form,
    // so the two bodies differ by that digit and every release naming the season refused as
    // `no_match` — while a seasonless `Tokyo Ghoul Re (01-24)`, which the digit-bearing name
    // contains, still matched. Only the identical season counts: the digit is rewritten into
    // the worded form and the whole comparison, season conflict veto included, runs again.
    //
    // Only when the target itself declares that season (`seasonHint`): the caller derives it
    // from the same trailing digit for multi-episode non-film entries only
    // (`seasonHintFromTrailingDigit`), so a film's installment number — `Show 2` the movie —
    // never turns a TV season-2 episode into a match.
    //
    // Never for a release that states a Part/Cour past 1 the target does not declare. A
    // bare-digit name with no part (`Shingeki no Kyojin 3`, `Bungou Stray Dogs 2`) is
    // AniList's cour-1 entry whenever the season was split, and `S3 Part 2 - 01` is
    // episode 1 of the *next* entry, not this one's. The comparison below polices Part/Cour
    // tags only for cour-2+ targets, so this path refuses them itself, which leaves such
    // rows exactly where they were before the rewrite existed (`no_match`).
    // The caller's fuller line too: anitomy folds `Season 3 Part 2` into `S3`.
    // Both readings count, and any part past 1 the target does not declare refuses.
    const statedParts = [Number(opts.statedPart), releaseStatedPartAnyForm(releaseTitle)]
      .filter((n) => Number.isFinite(n) && n > 0)
    const partBeyondTarget = statedParts.some((n) => n > 1 && n !== wantPart)
    if (!matched && !partBeyondTarget && Number.isFinite(releaseSeason) && releaseSeason > 1 && releaseSeason === wantSeason) {
      const worded = wordedBareTrailingSeason(t, releaseSeason)
      if (worded) matched = titlesLooselyMatch(releaseTitle, worded)
    }
    if (!matched) return false
    const partAligned =
      Number.isFinite(wantPart) &&
      wantPart > 1 &&
      Number.isFinite(releasePart) &&
      releasePart === wantPart
    // When the caller declares a target season, reject other declared seasons
    // (S1 target must not accept "Dr. Stone S4"; S2 target must not accept S1).
    // Matching Part/Cour on cour-2+ is more specific than fansub S# drift.
    if (
      Number.isFinite(wantSeason) &&
      wantSeason > 0 &&
      Number.isFinite(releaseSeason) &&
      releaseSeason > 0 &&
      releaseSeason !== wantSeason &&
      !partAligned
    ) {
      // A multi-season pack ("S01-S04") states several seasons at once and holds the
      // wanted one inside; reading a single season off it discards a release that
      // genuinely contains the target. Same waiver `resolve` already applies downstream.
      // Both identity waivers, not just the Arabic one. `Combattler V` ends in a Roman
      // numeral that `releaseSeasonFromTitle` lifts as season 5, so an S1 target refused
      // every release of the only season that exists — the whole show, unreachable.
      // `resolve` already guards this at its own season gate, but the title gate runs
      // first and returns `no_match` long before that line is reached.
      // Nor where the title matched states that season itself in season words (`Komi Can't Communicate Season 2`, a name of the
      // entry TVDB numbers on in its season 1): the line's season is the name's. (A bare number is the name's own: `Show 2`.)
      if (
        !seasonSpanCoversWant &&
        !titleSeasonWordsAre(t, releaseSeason) &&
        !arabicSeasonIsTitleIdentity(releaseTitle, targetTitles, releaseSeason) &&
        !romanSeasonIsTitleIdentity(releaseTitle, targetTitles)
      ) {
        return false
      }
    }
    // Cour 2+ targets: reject other Part/Cour tags (Part 1 batch ≠ Part 2).
    if (
      Number.isFinite(wantPart) &&
      wantPart > 1 &&
      Number.isFinite(releasePart) &&
      releasePart > 0 &&
      releasePart !== wantPart
    ) {
      return false
    }
    // Bare arc without Part/Cour/S{n} is prior cour (Erai "New World - 01" ≠ Part 2).
    // Season-tagged continuous (S3 - 12) stays allowed; resolve filters restart eps.
    if (Number.isFinite(wantPart) && wantPart > 1 && !(Number.isFinite(releasePart) && releasePart > 0)) {
      const hasSeasonTag =
        (Number.isFinite(releaseSeason) && releaseSeason > 0) ||
        /\bS\d{1,2}\b/i.test(releaseTitle)
      // A complete-run batch is not a prior cour — it holds every part, including this
      // one. "The Beyond - 01 ~ 12" spans the whole series while naming no part, and
      // anitomy reads its range as the single episode 1, so the span has to be read off
      // the title. Only a range that actually reaches a wanted episode waives the gate.
      //
      // The caller may supply it: the range sits in the file name while the title match
      // succeeds on the parsed anime title, and that shorter string no longer carries it.
      const span = opts.episodeSpan !== undefined ? opts.episodeSpan : releaseEpisodeSpan(releaseTitle)
      // …and only for a release that names *this* work rather than something else under
      // the same franchise head. `titlesLooselyMatch` accepts a shared 20-character
      // prefix with different tails, so without this the waiver hands the part gate's
      // job away: "Soukyuu no Fafner Dead Aggressor - Exodus (01-26)" shares the whole
      // "Dead Aggressor" head with the THE BEYOND target and declares a range covering
      // every wanted episode, and Exodus is an entirely different series. Requiring the
      // season-stripped bodies to be equal keeps the waiver on genuine complete runs of
      // the target itself.
      const matchesThisWorkBody = (rawLine, targetTitle) => {
        if (bodiesMatchExactly(rawLine, targetTitle)) return true
        if (!/[|｜/／]/.test(String(rawLine || ''))) return false
        const segs = String(rawLine || '').split(/\s*[|｜/／]\s*/).map((s) => s.trim()).filter((s) => /[A-Za-z]/.test(s))
        if (segs.length < 2) return false
        return segs.some((seg) => bodiesMatchExactly(stripReleaseNoise(seg), targetTitle)) &&
          segs.every((seg) => targetTitles.some((u) => bodiesMatchExactly(stripReleaseNoise(seg), u)))
      }
      const namesThisWork = matchesThisWorkBody(releaseTitle, t)
      const spanCoversWanted =
        !!span &&
        namesThisWork &&
        (opts.wantedEpisodes || []).some((e) => Number.isFinite(e) && e >= span.lo && e <= span.hi)
      // Continuous absolute numbering for this cour (`Bing Zhu Qi Hun Part 2` → ep 13)
      // carries no Part tag, so a bare line can still be the wanted episode.
      //
      // The waiver has to name the *absolute* to be worth anything. `wantedEpisodes`
      // also carries the seasonal `nextEpisode`, and a prior cour numbers its own
      // episodes with exactly those numbers — matching on the list as a whole let
      // "The Beyond - 02" through for a Part 4 target and retired the gate from
      // episode 2 onward. Only a number the seasonal count cannot produce counts, so
      // the caller states the seasonal episode and it is excluded here. Without it
      // there is nothing to tell the two apart and the gate stands.
      //
      // The same franchise-head argument as `spanCoversWanted`: "Exodus - 12" shares
      // the whole "Dead Aggressor" head with a THE BEYOND target and carries a wanted
      // number, so the bodies have to match too. The episode has to come off the line
      // for that comparison — `bodiesMatchExactly` folds "- 12" into the body and
      // would never match — hence the noise strip.
      const seasonalEp = Number(opts.seasonalEpisode)
      const releaseEp = singleEpisodeTokenFromTitle(releaseTitle)
      const continuousHit =
        releaseEp != null &&
        releaseEp > 1 &&
        Number.isFinite(seasonalEp) &&
        releaseEp !== seasonalEp &&
        matchesThisWorkBody(stripReleaseNoise(releaseTitle), t) &&
        (opts.wantedEpisodes || []).some((e) => Number(e) === releaseEp)
      // Cour-native synonym — see `releaseNamesCourNativePart`.
      const courNative = releaseNamesCourNativePart(releaseTitle, targetTitles, wantPart, opts.ownTitles, opts.relatedTitles)
      if (!hasSeasonTag && !spanCoversWanted && !continuousHit && !courNative) return false
    }
    return true
  })
}

/**
 * Single episode token on a release line (`Show - 13`), or null for ranges / unnumbered.
 * Prefers the scene dash form so bracketed resolutions (`[1080p]`) are not read as eps.
 * @param {string} title
 * @returns {number | null}
 */
function singleEpisodeTokenFromTitle (title) {
  const t = String(title || '')
  if (releaseEpisodeSpan(t)) return null
  const dash = t.match(/\s[-–]\s*(\d{1,3})(?:v\d+)?\b/)
  if (dash) {
    const n = Number(dash[1])
    if (Number.isFinite(n) && n > 0) return n
  }
  const sxe = t.match(/(?:^|[^A-Za-z0-9])S\d{1,2}E(\d{1,3})\b/i)
  if (sxe) {
    const n = Number(sxe[1])
    if (Number.isFinite(n) && n > 0) return n
  }
  return null
}

/**
 * TV-slot episode declared in metadata titles (`Momentary Lily Episode 14` → 14).
 *
 * SPECIAL/OVA entries that aired inside a parent series are often synonym'd this way.
 * That number is a search/resolve episode hint — not a film installment index (see
 * `installmentNumberFromTitles`, which deliberately skips `Episode N`).
 *
 * @param {string[]} titles
 * @returns {number | null}
 */
export function tvSlotEpisodeFromTitles (titles) {
  for (const title of titles || []) {
    const m = String(title || '').match(/\b(?:episodes?|eps?)\s+(\d{1,3})\b/i)
    if (!m) continue
    const n = Number(m[1])
    if (Number.isFinite(n) && n >= 1 && n <= 999) return n
  }
  return null
}

/**
 * Cour/Part number declared anywhere in a title list, or null.
 * @param {string[]} titles
 * @returns {number | null}
 */
export function partSplitFromTitles (titles) {
  for (const title of titles || []) {
    const n = partSplitNumber(title)
    if (n != null && n > 1) return n
  }
  return null
}
