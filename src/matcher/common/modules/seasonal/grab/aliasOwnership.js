/**
 * Alias ownership: which works answer to the name a release uses.
 *
 * A literal title proves the target only when no other work that could hold the stated
 * episode answers to the same canonical name. "Canonical" reads a title the way release
 * names vary it: case, punctuation, a title year, format words (`The Animation`, `Movie`,
 * `Gekijouban`, `OVA`, `Specials`, `TV`), an `HD Remaster` tag, and the season / part
 * spellings (`S2`, `Season 2`, `2nd Season`, `Second Season`, a trailing `II` or `2`,
 * `Part 2`, `2nd Cour`) all fold into one key `base|season|part`.
 *
 * The owners of a key come from two places, and both are needed:
 * - the target's direct relations (`relatedTitles`), which carry each work's episode count
 *   and year, so an owner that cannot hold the stated episode is set aside;
 * - the list ledger (`aliasOwners`, built by `aliasOwnersFor` over `listAliasOwnershipIndex`),
 *   which also finds homonyms and works several relation hops away.
 *
 * One ledger definition serves every builder (the app's work queue, the benchmark probe, the
 * report's replay and the audit harness): the AniList titles and synonyms of every entry of the
 * list, plus those of every direct ANIME relation the list's entries carry. ani.zip titles are
 * not part of it: the app cannot fetch them for a whole list, and the report cannot replay
 * them from the frozen library. The ledger is only as complete as the list, so the verifier
 * never treats an empty owner set as proof on its own (see `unproven_unqualified_head`).
 */

import sharedNamesData from './sharedNames.json' with { type: 'json' }
import { chainReadsOtherKey, serialFormat, relatedOf, serialPrequel, titlesOf, serialSequel } from './episodeMapping.js'
import { inspectionEra } from './inspectionEra.js'

const ROMAN = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 }
const ORDINAL = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6 }
const DAY_MS = 86400000
const SEASON_SPAN = /\bseasons\b|\bseason\s*\d+\s*(?:[-~–&+]|and)\s*\d+/i
// A count closing a title (`2`, `III`) and a format word before it (`Specials 2`, `Gekijouban Show 2`).
// A zero-padded number (`OAD 01`) is a release's episode, not a count of works.
const CLOSING_COUNT = / ([1-9]\d?|ii|iii|iv|v|vi|vii|viii|ix|x) $/
const FORMAT_WORD = / (movie|gekijou?ban|ova|oad|oav|ona|specials?)(?= )/
const formatKind = (word) => /^(?:movie|gekijou?ban)$/.test(word) ? 'movie' : /^o(?:va|ad|av)$/.test(word) ? 'ova' : word.startsWith('special') ? 'special' : word

// A Greek letter in a Latin title is read by its name (`Saiki Kusuo no Ψ-nan` is `Psi-nan`, `Macross Δ` is `Macross Delta`): releases
// spell it so, and a work named with the letter must answer to the spelled name to compete for it.
const GREEK_NAMES = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma', ς: 'sigma', τ: 'tau', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega' }
const greekNames = (s) => !/[α-ω]/.test(s) ? s : s
  .replace(/(\p{Script=Latin}[^\p{L}]*)([α-ω])/gu, (m, before, letter) => `${before} ${GREEK_NAMES[letter] || letter} `)
  .replace(/([α-ω])(?=[^\p{L}]*\p{Script=Latin})/gu, (m, letter) => ` ${GREEK_NAMES[letter] || letter} `)
const fold = (s) => greekNames(String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[×✕]/g, 'x').replace(/&/g, ' and ').replace(/['’`]/g, ''))
// Letters of every script: a Cyrillic or Greek title is a name, not the digits left over when
// its letters are dropped (`Name 2` in Cyrillic must not read as the bare key `2`).
const words = (s) => fold(s).replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()
// One romanized name is spelled with and without its long vowels and with either spelling of the object particle: `Mouretsu` /
// `Moretsu`, `Hakuouki` / `Hakuoki`, `Koi wo Suru` / `Koi o Suru`. A word reads as its short spelling, so every spelling of a name
// answers to one key (on the 12k-work library this joins only works that already share a name, such as `Saiyuuki` and `Gensou Maden
// Saiyuki`).
const romajiSpelling = (word) => {
  if (word === 'wo') return 'o'
  let out = word
  for (let prev = ''; prev !== out;) { prev = out; out = out.replace(/o[ou]/g, 'o').replace(/uu/g, 'u') }
  return out
}
// Trailing qualifiers a title or a release headline may carry after its punctuation run: `Show!! (TV)`, `Show!! (2021)`, `Show!! [BD]`.
const TRAILING_QUALIFIERS = /(?:\s*(?:\([^()]*\)|\[[^\]]*\]|（[^（）]*）))+\s*$/

/**
 * @param {string} title
 * @returns {{ base: string, season: number | null, part: number | null, year: number | null, marks: number, run: number, formatted: boolean, numeral: string | null, symbol: string | null }}
 *   `run` is the closing punctuation run as spelled (0 when the title carries none); `marks`
 *   is that run when it numbers an installment (two or more), else 0. `numeral` is the bare
 *   trailing number or Roman numeral read as the season (`Show 2`, `Show II`), null when the
 *   season came from an explicit spelling or there is none: that numeral may be the name's own
 *   (`Ranma 1/2`, `Samurai X`), so `ownershipReadings` reads such a title both ways.
 */
export function canonicalTitle (title) {
  // A pure function of the string, read for every title of every relation on every line: cached
  // (the caller gets its own copy, so a cached reading cannot be changed under another).
  const text = String(title || '')
  const cached = CANONICAL_CACHE.get(text)
  if (cached) return { ...cached }
  const reading = canonicalReading(text)
  if (CANONICAL_CACHE.size >= CANONICAL_CACHE_LIMIT) CANONICAL_CACHE.clear()
  CANONICAL_CACHE.set(text, reading)
  return { ...reading }
}

const CANONICAL_CACHE = new Map()
const CANONICAL_CACHE_LIMIT = 50000

/** @param {string} title */
function canonicalReading (title) {
  // `Show!!` is the second season of `Show!` in franchises that number with punctuation; a single closing mark is just part of the
  // name. The run is read before any trailing qualifier: `Show!! (TV)` and `Show!! (2021)` end their name in `!!` too.
  const run = /([!?♪]+)\s*$/.exec(String(title || '').trim().replace(TRAILING_QUALIFIERS, ''))?.[1].length || 0
  const marks = run >= 2 ? run : 0
  // `Maji LOVE 2000%` is a name's count, not a year.
  let w = ` ${words(String(title || '').replace(/(\d)\s*%/g, '$1percent'))} `
  let season = null
  let part = null
  let year = null
  const take = (re, f) => { const m = re.exec(w); if (m) { f(m); w = w.replace(m[0], ' ') } }
  take(/ (19[5-9]\d|20[0-3]\d) /, (m) => { year = Number(m[1]) })
  // `Show Specials 2`, `Show OVA 3`, `Gekijouban Show 2`: a number closing a title named with a format word counts that kind of work of
  // the name (the second set of specials, the second film), not a season of the series (`Show 2`, `Show S2`). It stays part of the
  // name, spelled with its kind, so it answers neither to the series' season nor to the first extra of the name. (`Show 2 OVA`, the
  // count before the word, is the OVA of the second season.)
  let index = ''
  const count = CLOSING_COUNT.exec(w)
  const kind = count && FORMAT_WORD.exec(w.slice(0, count.index + 1))
  if (kind) {
    index = `${formatKind(kind[1])}${Number(count[1]) || ROMAN[count[1]]}`
    w = `${w.slice(0, count.index)} `
  }
  // Format words say how a work was released, not which work it is: `Show Specials`, `Gekijouban Show` and `Show (TV)` all answer to
  // `Show`. A title that answers only through an extra's or a film's word is `formatted`; the `(TV)` / `The Animation` qualifiers are
  // not, because a series' releases drop them.
  const unformat = (text) => text.replace(/ (?:the )?movie(?= )/g, '').replace(/ (?:gekijou?ban|soushuu?hen|(?:ova|oad|oav|ona|special)s?)(?= )/g, '')
  const unformatted = unformat(w)
  const formatted = unformatted !== w || !!index
  // A format word only in a trailing qualifier (`Black★Rock Shooter (OVA)`) is the catalog's note telling same-named works apart:
  // releases of the work drop it, as they drop `(TV)`, so a line naming no number names it as much as its namesakes (`qualified`).
  const bare = ` ${words(String(title || '').replace(TRAILING_QUALIFIERS, '').replace(/(\d)\s*%/g, '$1percent'))} `
  const qualified = formatted && !index && TRAILING_QUALIFIERS.test(String(title || '')) && unformat(bare) === bare
  w = unformatted.replace(/ (?:the )?animation(?= )| tv(?= )| (?:hd )?(?:remaster(?:ed)?|restored)(?= )/g, '')
  // `4th Season 2-nensei-hen`: the ordinal names the season, the number after it does not.
  take(/ (\d{1,2})(?:st|nd|rd|th) season /, (m) => { season = Number(m[1]) })
  if (season == null) take(/ (?:season|saison|series) (\d{1,2}) /, (m) => { season = Number(m[1]) })
  take(/ (first|second|third|fourth|fifth|sixth) season /, (m) => { season = ORDINAL[m[1]] })
  take(/ s(\d{1,2}) /, (m) => { season = Number(m[1]) })
  take(/ (?:part|cour) (\d{1,2}|ii|iii|iv|v|vi) /, (m) => { part = Number(m[1]) || ROMAN[m[1]] })
  take(/ (\d)(?:st|nd|rd|th) (?:part|cour) /, (m) => { part = Number(m[1]) })
  const tokens = w.trim().split(' ').filter(Boolean).map(romajiSpelling)
  let numeral = null
  if (season == null && tokens.length > 1) {
    const last = tokens.at(-1)
    // A closing `x` is the name's letter, never a tenth season (round 26, coordinator #410: `Sonic X`, `Gundam X`, `BEYBLADE X`; titleNormalize
    // ROMAN_SEASON_RE); an extra's `OVA X` stays an installment index (above).
    const extrasWord = /^(?:ova|oad|oav|vol|volume|specials?|sp)$/.test(String(tokens.at(-2) || ''))
    if (ROMAN[last] && (last !== 'x' || extrasWord)) { season = ROMAN[last]; numeral = tokens.pop() } else if (/^[2-9]$/.test(last)) { season = Number(last); numeral = tokens.pop() }
  }
  return { base: tokens.join('') + index, season, part, year, marks, run, formatted, qualified, numeral, symbol: closingSymbol(title) }
}


/** @param {ReturnType<typeof canonicalTitle>} c */
const numeralReadings = (c) => c.numeral && c.base ? [c, { ...c, base: c.base + c.numeral, season: null, numeral: null }] : [c]

/**
 * Every reading a title answers to. A trailing numeral read as the season (`Show 2`) may as
 * well be part of the name (`Ranma 1/2`, `Samurai X`): every title of such a work carries it,
 * and a line stating `S01` of that name claims the name with its numeral, not the first season
 * of the bare head. Such a title answers both ways, as `show|2|1` and as `show2|1|1`; any other
 * title answers to its one reading.
 *
 * @param {string} title
 * @returns {Array<ReturnType<typeof canonicalTitle>>}
 */
export function ownershipReadings (title) {
  return numeralReadings(canonicalTitle(title))
}

/**
 * A title's main name: the words before its subtitle colon (`Cross Ange: Tenshi to Ryuu no Rondo`
 * is `Cross Ange`), spelled with the season and part the whole title states (`Show: Long Subtitle
 * II` is `Show Season 2`). Releases name a long title so. Null when the title has no subtitle or
 * its head is no name of its own (`Re:Zero`, a bare format word), and when the part is the subtitle's, the head stating no season
 * (`Show: The Final Season Part 2`, `Show: Arc Part 2`: a part of the installment the subtitle names, no part of `Show`; `Show II:
 * Subtitle Part 2` is `Show II Part 2`).
 *
 * @param {string} title
 * @returns {string | null}
 */
export function mainTitle (title) {
  const text = String(title || '').trim()
  const m = /^(.*?\p{L}.*?)\s*[:：]\s+(?=\S)/u.exec(text)
  // A title spanning seasons (`Show: Seasons 1-2`) names a package of them, not one installment's main name.
  if (!m || SEASON_SPAN.test(text)) return null
  const head = m[1].trim()
  const whole = canonicalTitle(text)
  const own = canonicalTitle(head)
  if (own.base.length < 4 || own.base === whole.base || (own.part == null && own.season == null && whole.part > 1)) return null
  const season = own.season ?? whole.season
  const part = own.part ?? whole.part
  return `${head}${own.season == null && season > 1 ? ` Season ${season}` : ''}${own.part == null && part > 1 ? ` Part ${part}` : ''}`
}

/**
 * A claim's keys: each reading of the claimed name (see `ownershipReadings`) with the season
 * and part the line states; a closing numeral read as a season the line states otherwise is the name's.
 *
 * @param {ReturnType<typeof canonicalTitle>} claim
 * @param {{ season?: number | null, part?: number | null }} [stated]
 * @returns {string[]}
 */
export function claimKeys (claim, { season = null, part = null } = {}) {
  // A line stating another season than a closing numeral would (`White Album 2 - S01E12`) reads the numeral as the name's.
  const readings = numeralReadings(claim).filter((c, index, all) => !(all.length > 1 && c.numeral && Number(season) > 0 && c.season !== Number(season)))
  return [...new Set(readings.map((c) => ownershipKey({
    ...c,
    ...(Number(season) > 0 ? { season: Number(season) } : {}),
    ...(Number(part) > 0 ? { part: Number(part) } : {})
  })))]
}

/**
 * The keys one work answers to across all of its spellings, each with the spellings that reach
 * it. Ownership is the work's, not one spelling's: a sequel spelled `Show 2` that also carries a
 * bare synonym (`Show`, or a romanization of the head none of its numbered titles uses: `Hozuki`
 * beside `Hoozuki ... 2`) answers to `Show S2` through that bare spelling too. So every bare
 * spelling (no season, part or numeral of its own) also answers at each installment the work's
 * other spellings state.
 *
 * @param {string[]} titles the work's titles, its primary title (AniList romaji) first
 * @returns {Map<string, string[]>} key -> spellings
 */
export function workOwnershipKeys (titles) {
  const keys = new Map()
  const add = (key, c) => {
    const list = keys.get(key) || []
    if (!list.includes(spelling(c))) list.push(spelling(c))
    keys.set(key, list)
  }
  const installments = new Set()
  const bare = []
  for (const [index, title] of (titles || []).filter((value) => String(value || '').trim()).entries()) {
    const readings = ownershipReadings(title)
    for (const c of readings) if (c.base) add(ownershipKey(c), c)
    const c = readings[0]
    if (!c.base) continue
    // The work's installment: what its primary (first) title states, however spelled, and what
    // any title spells explicitly (`2nd Season`, `Part 2`). A closing numeral on a secondary
    // title (`Seasons 1 & 2`, a translation's `2기 파트 2`) is no installment of the work.
    if (c.season != null || c.part != null) {
      if (index === 0 || !c.numeral) installments.add(`${c.season ?? 1}|${c.part ?? 1}`)
    } else bare.push(c)
  }
  for (const c of bare) {
    for (const installment of installments) add(`${c.base}|${installment}`, c)
  }
  return keys
}

/**
 * The title as the Latin-only identity fold reads it, or null when it has no letter of
 * another script. Release lines are matched by `foldAlnum`, which drops every non-Latin
 * letter: `Macross Δ` matches a line as `Macross`, and `<kanji> KINGDOM` as `Kingdom`. A
 * target whose title mixes scripts answers to that projection too, so the ledger rows of
 * the projected name are its competitors as well (`aliasOwnersFor`).
 *
 * @param {string} title
 * @returns {string | null}
 */
export function latinProjection (title) {
  const text = String(title || '')
  if (!/[^\p{Script=Latin}\P{L}]/u.test(text)) return null
  return text.normalize('NFKD').replace(/[\p{L}\p{M}]/gu, (ch) => /\p{Script=Latin}|[̀-ͯ]/u.test(ch) ? ch : ' ')
    .replace(/\s+/g, ' ').trim()
}

/**
 * The openings of a series' own Latin titles: their first words, cut before at least one more, that a weekly group files a
 * long title under (`Gorilla no Kami` of `Gorilla no Kami kara Kago sareta Reijou wa …`, `Shinmai Ossan Boukensha` of
 * `Shinmai Ossan Bouken-sha, Saikyou Party ni …`; `titleOpeningCuts`). None a related work's title (or a segment of it) or
 * another owner's name in the ledger opens with (`Sisters of Wellber` of the sequel's `Sisters of Wellber Dai ni Maku` beside
 * the prequel's `Wellber no Monogatari: Sisters of Wellber`): those words name the franchise; nor one any other catalog work's
 * title or segment opens with or is (`sharedOpening`: `My Love Story` of `My Love Story with Yamada-kun at Lv999` beside `My
 * Love Story!!`, `Ghost in the Shell`).
 * @param {any} target `format`, `episodes`, `rawSearchTitles`, `titles`, `relatedTitles`, `aliasOwners`, `anilistId`
 * @returns {string[]}
 */
export function titleOpenings (target) {
  // Only for a first installment with its relation graph known: a later season's opening is its franchise's name, and
  // without the graph no franchise head can be told apart.
  if (!target || typeof target !== 'object' || !serialFormat(target) ||
      !(Number(target.episodes) > 1 || target.episodes == null) || !Array.isArray(target.relatedTitles) ||
      Number(target.seasonHint) > 1 || target.relatedTitles.some((relation) => relation?.relationType === 'PREQUEL')) return []
  const cached = OPENINGS.get(target)
  if (cached) return cached
  // A related title is read from each of its segments (`Wellber no Monogatari: Sisters of Wellber` from `Sisters of Wellber` too).
  const taken = [...relatedOf(target).flatMap((relation) => relation?.titles || [])
    .flatMap((title) => [title, ...String(title).split(TITLE_SEGMENT).slice(1)]).map(openingFold),
    ...(target.aliasOwners || []).filter((owner) => Number(owner?.id) !== Number(target.anilistId)).map((owner) => openingFold(String(owner?.key || '').split('|')[0]))]
  const openings = new Map()
  for (const title of [...(target.rawSearchTitles || []), ...titlesOf(target)]) {
    for (const opening of titleOpeningCuts(title)) {
      const key = openingFold(opening)
      if (!openings.has(key) && !taken.some((name) => name.startsWith(key)) && !sharedOpening(opening)) openings.set(key, opening)
    }
  }
  const out = [...openings.values()]
  OPENINGS.set(target, out)
  return out
}
const OPENINGS = new WeakMap()
const TITLE_SEGMENT = /\s*(?:[:：|/~]|\s[-–—]\s)\s*/
const openingFold = (text) => String(text || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
// Words a title's opening never ends on: what follows them belongs to them (`Priestesses of` of `Priestesses of the Sun`).
const OPENING_TAIL = /^(?:of|the|a|an|to|and|in|on|at|by|for|with|from|no|wo|wa|ga|ni|de|e|mo|na|la|le|les|des|du|el|los|der|die|das|kara)$/i

/**
 * The openings one Latin title of a series offers (`titleOpenings`): its first words, at least two and ten letters, cut
 * before at least two more; where the title is cut by its own comma, colon, dash or closing quote (`Shinmai Ossan Bouken-sha,
 * Saikyou Party ni …`, `Moto Eiyuu wa, Jikka kara …`), only there; a title of plain words (no bracket, season or part) before one more
 * too (`Around 40 Otoko no Isekai Tsuuhan` of `… Tsuuhan Seikatsu`) unless that word is a number or a work kind's (`… OVA`); else never after a
 * function word (`OPENING_TAIL`: `Priestesses of`).
 * None of a title in another script or stating a later season or part.
 * @param {string} title
 * @returns {string[]}
 */
export function titleOpeningCuts (title) {
  const c = canonicalTitle(title)
  if (latinProjection(title) != null || c.season > 1 || c.part > 1) return []
  const all = String(title).match(/[\p{L}\p{N}]+/gu) || []
  const ok = (end, rest = 2) => end >= 2 && end <= all.length - rest && openingFold(all.slice(0, end).join(' ')).length >= 10
  const cuts = [...String(title).matchAll(/[,:："”」』]|\s[-–—~]\s/g)].map((m) => (String(title).slice(0, m.index).match(/[\p{L}\p{N}]+/gu) || []).length)
  const marked = cuts.filter((end) => ok(end))
  // Before its last word only for a title of plain words stating no season or part, whose last word is no number and names no kind
  // of work (`Show OVA`, `Show Movie`).
  const plain = !cuts.length && c.season == null && c.part == null && !/[[(（]/.test(title) &&
    !/^(?:\d+|ova|oad|ona|sp|specials?|movie|film|tv|episodes?|extras?)$/i.test(all.at(-1))
  const ends = marked.length ? [...new Set(marked)] : all.map((_, i) => i + 1).filter((end) => ok(end, plain ? 1 : 2) && !OPENING_TAIL.test(all[end - 1]))
  return ends.map((end) => all.slice(0, end).join(' '))
}

/**
 * Whether an opening is one another catalog work's title or segment opens with too, as two works' titles do (the shipped
 * index's `openings`, by `nativeKey`-style hash of the folded opening): it names no one work.
 * @param {string} opening
 */
export function sharedOpening (opening) {
  return sharedOpenings().has(openingKey(opening))
}
/**
 * Whether two or more catalog works whose titles open with `opening` premiered in `year` (the shipped `openings` years): a line
 * stating the year beside the opening names none of them (`Meitantei Conan (2022)`, `Cardfight!! Vanguard (2019)`).
 * @param {string} opening
 * @param {number} year
 */
export function sameYearOpening (opening, year) {
  return !!sharedOpenings().get(openingKey(opening))?.includes(Number(year))
}
function sharedOpenings () {
  if (!SHARED_OPENINGS) {
    SHARED_OPENINGS = new Map(String(sharedNamesData?.openings || '').split(' ').filter(Boolean)
      .map((cell) => { const [hash, years = ''] = cell.split('/'); return [hash, years.split('.').filter(Boolean).map(Number)] }))
  }
  return SHARED_OPENINGS
}
let SHARED_OPENINGS = null

/** The shipped index's key of an opening (`sharedOpening`): a short hash of its fold. */
export function openingKey (opening) {
  return foldHash(openingFold(opening))
}
/** A short FNV-1a hash of a folded name, the shipped index's key form. */
function foldHash (text) {
  let h = 0x811c9dc5
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0
  return (h >>> 8).toString(36)
}

/**
 * Whether a line stating season 1 (`To Be Hero X S01E01`, AniList's third season) names it of one of the target's own titles that
 * states no season and that no related work or other owner in the ledger answers to: a streamer numbering that title's
 * seasons on its own. The headline is read canonically (case, punctuation, a year, season words).
 * @param {any} target
 * @param {string} headline
 */
export function ownTitleSeasonOne (target, headline) {
  // A numeral closing the name that reads as the target's season hint is the season (`Example Hero X` with hint 10), unless TVDB files
  // the target under another season (`mappedSeason`): then the hint was read from the title itself and the numeral is the name's
  // (`The Prince Of Tennis II OVA vs Genius 10 S01` of the OVA series `... vs Genius 10`, hint 10, TVDB season 2).
  const { read, name, line, base } = seasonOneLine(target, headline, true)
  if (!(Number(target?.seasonHint) > 1) || !base || base.length < 4) return false
  // A title of its own set apart from the franchise's name only by a year (`Spy x Family (2023)`) is that name, unless the
  // line states the year.
  const years = explicitTitleYears(line)
  const own = (title) => { const c = read(title); return c.base === base && c.season == null && c.part == null && explicitTitleYears(title).every((year) => years.includes(year)) }
  // Another installment of the name stating its own later season or part (`… Part 2`) leaves season 1 to this one; not an
  // installment the target numbers on from (a direct prequel, or an owner whose sequel chain runs into the target): there
  // the name is the franchise's, its season 1 that installment's.
  const shared = (title) => { const c = read(title); return c.base === base && !(c.season > 1) && !(c.part > 1) }
  const self = Number(target.anilistId)
  return (target.rawSearchTitles || []).some(own) &&
    !relatedOf(target).some((relation) => titlesOf(relation).some((title) => relation?.relationType === 'PREQUEL' ? name(title) === base : shared(title))) &&
    !(target.aliasOwners || []).some((owner) => Number(owner?.id) !== self && (String(owner?.key || '') === `${base}|1|1` ||
      (String(owner?.key || '').split('|')[0] === base && (owner?.chain || []).map(Number).includes(self))))
}

/** The name a line states season 1 of (`[Grp] Witchy.Precure!!.MIRAI.DAYS.S01E01.A.Miraculous…`), read canonically. */
function seasonOneLine (target, headline, mappedNumeral = false) {
  // `&` read as `and`. A closing numeral that is not the target's season is the name's (`To Be Hero X`, AniList's third season); with
  // `mappedNumeral`, so is one TVDB's season of the target (`mappedSeason`, when known) is not.
  const mapped = Number(target?.mappedSeason)
  // For a target that is itself a tenth season, a closing `X` of the name is that season's numeral (`Example Hero X` with hint 10): round
  // 26 reads a closing X as the name's letter everywhere else, where no target says otherwise (coordinator ruling 2026-11-11: the reading
  // is the target's own name's; the guard `X is the season there` stays as written).
  const tenth = Number(target?.seasonHint) === 10
  const read = (title) => {
    const text = String(title || '').replace(/&/g, ' and ')
    let c = canonicalTitle(text)
    if (tenth && c.season == null && c.part == null && /(?:^|[\s._])x[\s!?.]*$/i.test(text) && String(c.base || '').endsWith('x') && c.base.length > 4) {
      c = { ...c, base: c.base.slice(0, -1), season: 10, numeral: 'x' }
    }
    return c.numeral && (c.season !== Number(target?.seasonHint) || (mappedNumeral && mapped > 0 && c.season !== mapped))
      ? { ...c, base: c.base + c.numeral, season: null, numeral: null } : c
  }
  const name = (title) => read(title).base
  const line = String(headline || '').split('/').pop().replace(/^\s*(?:\[[^\]]*\]\s*)+/, '').replace(/[._]/g, ' ')
  const own = read(line.split(/\s(?:S\d{1,2}(?:E\d|)|Season\s*\d)/i)[0])
  return { read, name, line, base: own.base, season: own.season ?? 1, run: own.run }
}

/**
 * Whether a line stating season 1 of a name numbers on through that name's installments to the target's key (`BLEACH
 * Thousand-Year Blood War S01E37` for the third part's key 11, after two parts of 13): a streamer filing the parts as one
 * series. The name is a direct serial prequel's, as a later part of it (`BLEACH: Thousand Year Blood War Part 2`) or of the
 * season the name itself states, and the
 * number is TVDB's own for the key in the season TVDB files that run under (S17E37).
 * @param {any} target
 * @param {string} headline
 * @param {number | null} episode
 */
export function nameSeasonOneCountsOn (target, headline, episode) {
  const { read, base, season, run } = seasonOneLine(target, headline)
  if (!base || base.length < 4 || !(Number(target?.mappedSeason) > 1) || !(Number(episode) > Number(target?.nextEpisode)) ||
      Number(episode) !== Number(target?.mappedEpisode)) return false
  // The line names that prequel itself: a later part or season of the season its name states, or one of the prequel's own
  // titles as spelled (`Hataraku Maou-sama!!`, not the first season's `Hataraku Maou-sama!`). A prequel titled only as a later
  // season of a name the line states no season of (`Mushoku Tensei` beside `Mushoku Tensei 2nd Season`) leaves the line's season
  // 1 the name's first, its own episode there.
  return relatedOf(target).some((relation) => serialPrequel(relation) &&
    titlesOf(relation).some((title) => { const c = read(title); return c.base === base && (c.part > 1 || c.season > 1) }) &&
    titlesOf(relation).some((title) => { const c = read(title); return c.base === base && (c.season ?? 1) === season && (c.part > 1 || c.season > 1 || c.run === run) }))
}

/**
 * Whether a stated number past a direct serial PREQUEL's own count may still be that
 * prequel's numbering carried on into the target: `Show - 15` after a 13-episode first
 * season is the sequel's episode 2 to a group numbering continuously, and its episode 15 to
 * one numbering locally. Only a number past the target's own count settles it (no local
 * reading is left); a target of unknown length leaves it open. So does a stated season the
 * prequel is not (`Show S02E21` after a first season numbers within season 2); a stated
 * season the prequel is too (`Show S3 - 17` after `Show Season 3`'s first part) does not.
 *
 * @param {any} target `episodes`
 * @param {{ relationType?: string, format?: string | null, episodes?: number | null, titles?: string[] }} relation
 * @param {number | null | undefined} episode
 * @param {number | null} [statedSeason] the season the line states, if any
 */
export function prequelNumberingContinues (target, relation, episode, statedSeason = null) {
  if (relation?.relationType !== 'PREQUEL' || !serialFormat(relation)) return false
  const n = Number(relation.episodes)
  const stated = Number(episode)
  if (!(n > 0) || episode == null || !Number.isFinite(stated) || stated <= n) return false
  if (Number(statedSeason) > 0 && !titlesOf(relation).some((title) => (canonicalTitle(title).season ?? 1) === Number(statedSeason))) return false
  const count = Number(target?.episodes)
  return !(count > 0 && stated > count)
}

/**
 * The earlier part's episode count a later part of one season numbers on from, within that season (`Record.of.Ragnarok.S02E11`
 * for `Shuumatsu no Valkyrie II Part 2`'s key 1 after the ten-episode `Shuumatsu no Valkyrie II`; `Beastars Final Season - 13 ~ 24`
 * for `BEASTARS FINAL SEASON Part 2` after Part 1's twelve): the target is part P (its part hint, else its title's, English
 * title's or first search title's part), its one serial prequel of known length is the same season of the same name with no part or part P-1 (an own name
 * and a prequel name share base and season), it is no extra, and ani.zip maps the key to no number of its own. Null otherwise,
 * and null in a replay of a row recorded before v83 (`inspectionEra().identityFixes`).
 * @param {any} target
 * @returns {number | null}
 */
export function seasonPartPriorEpisodes (target) {
  if (!inspectionEra().identityFixes) return null
  const part = Number(target?.partHint) > 0 ? Number(target.partHint)
    : [target?.title, target?.english, target?.rawSearchTitles?.[0]].map((title) => canonicalTitle(title || '').part).find((n) => n > 0) ?? null
  const prequels = (target?.relatedTitles || []).filter((relation) => relation?.relationType === 'PREQUEL' && serialFormat(relation))
  const count = Number(prequels[0]?.episodes)
  if (!(part > 1) || prequels.length !== 1 || !(count > 0) || !serialFormat(target) || Number(target?.mappedEpisode) > 0) return null
  const own = [target?.title, target?.english, ...ownTitleList(target)].filter(Boolean).map(canonicalTitle).filter((c) => c.base && c.part === part)
  const earlier = titlesOf(prequels[0]).map(canonicalTitle).filter((c) => c.base && (c.part == null || c.part === part - 1))
  return own.some((o) => earlier.some((e) => e.base === o.base && e.season === o.season)) ? count : null
}

/**
 * A line naming the target by one own title and, after ` - `, by the closing words of another own title (`One Piece Movie 04 - Dead
 * End Adventure` for `One Piece Movie 04` beside `One Piece The Movie: The Dead End Adventure`): the second half is the target's own
 * subtitle, no other work. The tail holds two words at least and eight letters, a leading article aside, and closes no related work's
 * title. Returns the head as written, else null (and null in a replay of a row recorded before v83).
 * @param {string} line the line before its episode and tags (`releaseTitlePrefix`)
 * @param {any} target
 * @returns {string | null}
 */
export function ownTitleWithOwnSubtitle (line, target) {
  if (!inspectionEra().identityFixes) return null
  const names = String(line || '').replace(/_/g, ' ').split(/\s+[-–—]\s+/)
  if (names.length !== 2) return null
  // Numbers compare unpadded (`Movie 4` and `Movie 04` name one film).
  const words = (text) => String(text || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    .map((word) => word.replace(/^0+(?=\d)/, ''))
  const key = (text) => words(text).join('')
  const own = [...new Set([target?.title, target?.english, ...ownTitleList(target)].filter(Boolean).map(String))]
  const head = key(names[0])
  if (!head || !own.some((title) => key(title) === head)) return null
  const tail = words(names[1])
  if (['the', 'a', 'an'].includes(tail[0])) tail.shift()
  if (tail.length < 2 || tail.join('').length < 8) return null
  const closes = (title) => { const w = words(title); return w.length > tail.length && tail.every((word, i) => w[w.length - tail.length + i] === word) }
  if ((target?.relatedTitles || []).some((relation) => titlesOf(relation).some(closes))) return null
  return own.some((title) => key(title) !== head && closes(title)) ? names[0] : null
}

/** @param {{ base: string, season?: number | null, part?: number | null }} c */
/** The target's own titles: its search titles, then its catalog titles. */
export const ownTitleList = (target) => [...(target?.rawSearchTitles || []), ...titlesOf(target)]
export const ownershipKey = (c) => `${c.base}|${c.season ?? 1}|${c.part ?? 1}`

/**
 * How a title spells its key: its closing punctuation run as spelled (`0` when it carries
 * none), and an `f` when it carried a format word (a `q` when only in a trailing qualifier: `Show (OVA)`).
 */
const spelling = (c) => `${c.run}${c.symbol ? `~${c.symbol}` : ''}${c.formatted ? (c.qualified ? 'q' : 'f') : ''}`

/**
 * The symbol closing a title's name (`Gintama°`, `Yuru Camp△`, `Show *`), NFKC-folded; null for a letter,
 * a digit, a punctuation run (`!!`, read as `run`), a quote or prime, or ordinary punctuation. Spellings carry it (`0~°`), so a
 * line stating the target's own closing symbol (`competingOwners`' `symbol`) names only works spelled with it.
 * @param {string} title
 * @returns {string | null}
 */
export function closingSymbol (title) {
  return CLOSING_SYMBOL.exec(String(title || '').normalize('NFKC').trim().replace(TRAILING_QUALIFIERS, ''))?.[1] || null
}
// Not a quote or prime (`Show'`, `Show’`: spelled every which way, or dropped) nor a count's `%`.
const CLOSING_SYMBOL = /([^\p{L}\p{N}\p{M}\s!?♪.,:;'"‘’′´`%()[\]\-–—~&+/]+)\s*$/u

/** A path's last segment, either separator read. */
export function leafName (path) {
  const s = String(path || '')
  const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'))
  return i < 0 ? s : s.slice(i + 1)
}
/** `leafName`, underscores read as spaces. */
export const spacedLeaf = (path) => leafName(path).replace(/_/g, ' ')
const VIDEO_EXTENSION = /\.(?:mkv|mp4|m4v|avi|mov|webm|m2ts|mts|ts|wmv|ogv|ogm)$/i
// Where a release line's work name ends: an episode or season marker, a bracket, or a resolution / source tag. A bare number does not
// end it (`Mobile Suit Gundam 0083`). A dashed number the name's own words run on from to a later dashed number is the name's (`Fairy
// Tail - 100 Years Quest - 01`), and so is a four-digit one right before it (`Meiji Gekken - 1874 - 01`). The word TV closing the name
// before a run of episodes ends it as `TV - 16` does (`Kobo-chan TV 1-63`, `Tokyo Pig TV 01-61`). A bare number with the episode's
// title quoted right after it ends it too (`Detective Conan 481 'Yamamba no hamono (zempen)'`).
const TITLE_END = /\s[-–—~]\s*\d(?!\d*\s+[A-Za-z][^[(]*?\s[-–—~]\s*\d)(?!\d{3}\s+[-–—~]\s*\d)|(?<=\S\s+TV)\s+\d{1,4}\s*[-–—~]\s*\d{1,4}(?![\d.])|\s(?=\d{1,4}\s+['‘"“][^'’"”]{2,}['’"”])|\bS\d{1,2}(?:E\d{1,4}(?:v\d)?)?\b|\b(?:(?:EP|Episode|Epis[oó]dio)\.?\s*#?|E)\s*\d|\s#\d|\s[[(（【]|(?<=\w)\[|\b\d{3,4}p\b|\b(?:BD|BDRip|Blu-?ray|WEB(?:-?DL|-?Rip)?|DVD(?:Rip)?|HDTV)\b/i

/**
 * The work name a release line leads with, the way a release parser reads it: leading group
 * brackets dropped, `_` and scene dots read as spaces, cut at the first episode, season,
 * bracket or source tag. `[Group] Show - 05 (BD 1080p)` and `Show.S01E05.Title.1080p` both
 * read `Show`.
 * - A bracket in another script the name resumes after (`Show (<kanji>) - Subtitle (<kanji>) -
 *   10`) glosses the words before it; it does not end the name, so the subtitle stays part of it.
 * - `episode`: the number the line states as its episode. A bare number does not end a name
 *   (`Mobile Suit Gundam 0083`), but the stated episode closing it does (`Show 01 [720p]`).
 *
 * @param {string} line
 * @param {{ episode?: number | null }} [opts]
 */
export function releaseTitlePrefix (line, { episode = null } = {}) {
  let s = leafName(line).replace(VIDEO_EXTENSION, '').replace(/_/g, ' ')
  if (!/\s/.test(s.replace(/^(?:\[[^\]]*\]\s*)+/, '').trim())) s = s.replace(/\.(?!\d(?:\b|ch))/g, ' ')
  s = s.replace(/^(?:\s*(?:\[[^\]]*\]|【[^】]*】|\([^)]*\)))+/, '').trim()
  let end = TITLE_END.exec(s)
  for (let guard = 0; end && guard < 4; guard++) {
    // Only a gloss in another script (`(<kanji>)`): a Latin or numeric bracket is a tag
    // (`[1080p,BluRay] - GROUP`), and what follows it is no part of the name.
    const gloss = /^\s*(?:\([^()A-Za-z0-9]*\)|（[^（）A-Za-z0-9]*）|\[[^\]A-Za-z0-9]*\]|【[^】A-Za-z0-9]*】)(?=\s*[-–—~:]\s*\p{L})/u.exec(s.slice(end.index))
    if (!gloss) break
    s = s.slice(0, end.index) + s.slice(end.index + gloss[0].length)
    end = TITLE_END.exec(s)
  }
  let name = (end ? s.slice(0, end.index) : s).replace(/[\s\-–—~:.]+$/, '').trim()
  // Only a name the cut left running into its number: when an episode marker made the cut
  // (`White Album 2 - 02`), the number closing the name is the name's own.
  const markerCut = end && /^(?:\s[-–—~]\s*\d|S\d|(?:(?:EP|Episode|Epis[oó]dio)\.?\s*#?|E)\s*\d|\s#\d)/i.test(s.slice(end.index))
  if (!markerCut && episode != null && Number.isInteger(Number(episode)) && Number(episode) >= 0) {
    name = name.replace(new RegExp(`\\s+0*${Number(episode)}(?:v\\d)?$`), '').trim()
  }
  return name
}

const MAX_SEQUEL_CHAIN = 12

/**
 * How far each serial work's own numbering can run: its serial SEQUEL chain as far as the
 * media given show it. A series numbered on into its own sequel (`Show - 26` after a 25-episode
 * remake is that remake's second season) can hold a number past its own count, so its count
 * alone never sets it aside. The chain is read from a loaded entry's SEQUEL edges and from
 * every loaded entry's PREQUEL edge pointing back at a work (a relation node carries no edges
 * of its own, but its sequel on the list names it as a prequel).
 * - `chain`: the sequel ids in order, as far as known;
 * - `reach`: its own count plus the chain's, or null when the chain's end is unknown (a work
 *   seen only as a relation node, or a sequel of unknown length). A loaded entry with no serial
 *   sequel reaches its own count.
 *
 * @param {any[]} mediaList
 * @returns {Map<number, { reach: number | null, chain: number[] }>}
 */
function serialNumberingReach (mediaList) {
  const facts = new Map()
  const loaded = new Set()
  const sequels = new Map()
  const addSequel = (from, to) => {
    if (from === to) return
    const set = sequels.get(from) || new Set()
    set.add(to)
    sequels.set(from, set)
  }
  for (const media of mediaList) {
    const id = Number(media?.id)
    if (!Number.isSafeInteger(id) || id <= 0) continue
    if (!facts.has(id)) facts.set(id, { episodes: Number(media?.episodes) || null, format: media?.format || null })
    if (!Array.isArray(media?.relations?.edges)) continue
    loaded.add(id)
    for (const edge of media.relations.edges) {
      const node = edge?.node
      const nodeId = Number(node?.id)
      if (!node || String(node.type || '') !== 'ANIME' || !Number.isSafeInteger(nodeId) || nodeId <= 0) continue
      if (!facts.has(nodeId)) facts.set(nodeId, { episodes: Number(node.episodes) || null, format: node.format || null })
      if (edge.relationType === 'SEQUEL' && serialFormat(node)) addSequel(id, nodeId)
      if (edge.relationType === 'PREQUEL' && serialFormat(media)) addSequel(nodeId, id)
    }
  }
  const out = new Map()
  for (const [id, fact] of facts) {
    if (!serialFormat(fact)) continue
    let reach = fact.episodes
    const chain = []
    const seen = new Set([id])
    let current = id
    for (;;) {
      const next = [...(sequels.get(current) || [])].find((candidate) => !seen.has(candidate))
      if (next == null) {
        if (!loaded.has(current)) reach = null
        break
      }
      if (chain.length >= MAX_SEQUEL_CHAIN) { reach = null; break }
      chain.push(next)
      seen.add(next)
      const n = Number(facts.get(next)?.episodes)
      reach = reach != null && n > 0 ? reach + n : null
      current = next
    }
    out.set(id, { reach, chain })
  }
  return out
}

/**
 * Ledger over exactly the media given: canonical key -> every entry answering to it, from each
 * entry's AniList titles and synonyms. Builders call `listAliasOwnershipIndex`, which also
 * adds the list's relation nodes; this lower-level form is for fixtures. A serial owner also
 * carries how far its numbering can run (`reach`, `chain`: see `serialNumberingReach`).
 *
 * @param {any[]} mediaList
 * @returns {Map<string, Array<{ id: number, episodes: number | null, year: number | null, premiered?: number, format: string | null, native: string | null, spellings: string[], reach?: number | null, chain?: number[] }>>}
 */
export function aliasOwnershipIndex (mediaList) {
  const index = new Map()
  const list = Array.isArray(mediaList) ? mediaList : []
  const reachById = serialNumberingReach(list)
  for (const media of list) {
    const id = Number(media?.id)
    if (!Number.isSafeInteger(id) || id <= 0) continue
    const titles = [media?.title?.romaji, media?.title?.english, media?.title?.userPreferred,
      ...(media?.synonyms || [])]
    for (const [key, spellings] of workOwnershipKeys(titles)) {
      const owners = index.get(key) || []
      let owner = owners.find((o) => o.id === id)
      if (!owner) {
        owner = { id, episodes: Number(media?.episodes) || null, year: Number(media?.startDate?.year) || Number(media?.seasonYear) || null,
          ...(premiereStamp(media?.startDate) ? { premiered: premiereStamp(media?.startDate) } : {}), ...runEnd(media), format: media?.format || null, native: nativeKey(media?.title?.native), spellings: [] }
        const numbering = reachById.get(id)
        if (numbering && serialFormat(owner)) Object.assign(owner, { reach: numbering.reach, chain: numbering.chain.slice() })
        owners.push(owner)
        index.set(key, owners)
      }
      for (const s of spellings) if (!owner.spellings.includes(s)) owner.spellings.push(s)
    }
  }
  return index
}

/**
 * The one ledger definition every builder uses (the app's work queue over the user's whole
 * list, the benchmark probe and the report replay over the frozen library, the audit harness):
 * every list entry, then every direct ANIME relation node those entries carry (AniList titles
 * and synonyms, episode count, format, year). A relation node reaches works the list does not
 * hold: the completed first season, the original of a remake, a sequel two hops away through
 * an OVA. A list entry's own facts win over a relation node's copy of the same work.
 *
 * @param {any[]} mediaList
 */
export function listAliasOwnershipIndex (mediaList, { catalog = true } = {}) {
  const list = (Array.isArray(mediaList) ? mediaList : []).filter(Boolean)
  const media = [...list]
  for (const entry of list) {
    for (const edge of entry?.relations?.edges || []) {
      const node = edge?.node
      // Manga and novels share the anime's name; only anime can be what a release holds.
      if (node && String(node.type || '') === 'ANIME') media.push(node)
    }
  }
  const index = aliasOwnershipIndex(media)
  if (!catalog) return index
  // The shipped shared-name index (`sharedNameIndex`): a name unrelated works share stays shared
  // whatever the list holds. A list entry's own facts and spellings win over the shipped copy; how the
  // catalog places the work under the name (`main`, `later`) is kept.
  const out = new Map(sharedNameIndex())
  for (const [key, owners] of index) {
    const shipped = out.get(key)
    if (!shipped) { out.set(key, owners); continue }
    for (const owner of owners) {
      const row = shipped.find((value) => value.id === owner.id)
      if (row?.main) owner.main = true
      if (row?.later) owner.later = true
    }
    out.set(key, [...owners, ...shipped.filter((row) => !owners.some((owner) => owner.id === row.id))])
  }
  return out
}

let SHARED_NAMES = null
/**
 * The catalog-wide shared-name index shipped with the app (`sharedNames.json`, generated by
 * `scripts/build-shared-names.mjs` from an AniList catalog): every name two or more works answer
 * to, and every name one work answers to while another work's title names it as its main name
 * (`X` of `X: Subtitle`, which the verifier reads as a name of that work). A list ledger holds only
 * the user's entries and their direct relations; a homonym or a sibling several hops away answers
 * to the same name all the same. Rows are shared and frozen. `main`: the work answers to the key
 * only through a title that is its own main name (a franchise name kept as a synonym). `later`: the
 * work follows another owner of the key (a later installment named by its franchise's name).
 *
 * @returns {Map<string, ReadonlyArray<Readonly<{ id: number, episodes: number | null, year: number | null, premiered?: number, format: string | null, native: string | null, spellings: readonly string[], reach?: number | null, chain?: readonly number[], main?: true, later?: true }>>>}
 */
export function sharedNameIndex () {
  if (SHARED_NAMES) return SHARED_NAMES
  SHARED_NAMES = new Map()
  const works = new Map()
  const work = (id) => {
    if (!works.has(id)) {
      const [format, year, episodes, reach, chain, native, premiered] = sharedNamesData?.works?.[id] || []
      works.set(id, { id, episodes: episodes || null, year: year || null, ...(premiered ? { premiered } : {}), format: format || null, native: native || null,
        ...(reach !== -1 && reach !== undefined ? { reach: reach || null, chain: Object.freeze(Array.isArray(chain) ? chain : []) } : {}) })
    }
    return works.get(id)
  }
  for (const [key, cells] of Object.entries(sharedNamesData?.keys || {})) {
    SHARED_NAMES.set(key, Object.freeze(String(cells).split(' ').map((cell) => {
      const [id, spellings = '0', flags = ''] = cell.split('/')
      return Object.freeze({ ...work(Number(id)), spellings: Object.freeze(spellings.split(',')),
        ...(flags.includes('m') ? { main: true } : {}), ...(flags.includes('l') ? { later: true } : {}) })
    })))
  }
  return SHARED_NAMES
}

/**
 * The key a native title is compared by (`competingOwners`' `native`): a short hash of its canonical
 * base, so `Show (2019)` and `Show` share it and the shipped index stays small. Two names sharing a
 * key only keep an owner in competition.
 * @param {string | null | undefined} title
 */
/** A catalog work's native-title key as the shipped index records it (`nativeKey`), or null. */
export const workNativeKey = (id) => sharedNamesData?.works?.[Number(id)]?.[5] || null
/** A catalog extra work's episode count as the shipped index records it (matching extra format and optional year), or null. */
export const workExtraEpisodes = (id, year = null) => {
  const row = sharedNamesData?.works?.[Number(id)]
  if (!row || !['SPECIAL', 'OVA', 'ONA', 'MOVIE'].includes(row[0])) return null
  if (year != null && Number(row[1]) > 0 && Number(row[1]) !== Number(year)) return null
  const n = Number(row[2])
  return n > 0 ? n : null
}

export function nativeKey (title) {
  const base = canonicalTitle(title).base
  return base ? foldHash(base) : null
}

const keysByBaseCache = new WeakMap()
/**
 * An index's keys grouped by base, each with its position in the index: `aliasOwnersFor` runs once per target, and a
 * catalog-wide index has tens of thousands of keys. Rebuilt when the index's size changes.
 * @returns {Map<string, Array<[number, string]>>}
 */
function keysByBase (index) {
  const cached = keysByBaseCache.get(index)
  if (cached?.size === index.size) return cached.byBase
  const byBase = new Map()
  let position = 0
  for (const key of index.keys()) {
    const base = key.slice(0, key.indexOf('|'))
    if (!byBase.has(base)) byBase.set(base, [])
    byBase.get(base).push([position++, key])
  }
  keysByBaseCache.set(index, { size: index.size, byBase })
  return byBase
}

/**
 * The ledger rows a target carries: every other entry answering to a key whose base is one
 * of the target's own canonical bases (any season or part of it), the Latin projection of a
 * mixed-script title included.
 *
 * @param {number} selfId
 * @param {string[]} titles the target's own titles
 * @param {ReturnType<typeof aliasOwnershipIndex> | null | undefined} index
 * @returns {Array<{ key: string, id: number, episodes: number | null, year: number | null, format: string | null, spellings: string[] }>}
 */
export function aliasOwnersFor (selfId, titles, index) {
  if (!index?.size) return []
  // A mixed-script title answers to its Latin projection too: the identity fold matches a line by it, so the works owning that
  // projected name compete for the line as well. So does its main name (`mainTitle`), which the verifier reads as a name of the target.
  const bases = new Set((titles || []).flatMap((title) => [title, latinProjection(title), mainTitle(title)])
    .filter(Boolean).flatMap((title) => ownershipReadings(title).map((c) => c.base)).filter(Boolean))
  const out = []
  // The index's keys of those bases, in the index's own order (as a scan of every key reads them).
  const byBase = keysByBase(index)
  const keys = [...bases].flatMap((base) => byBase.get(base) || []).sort((a, b) => a[0] - b[0])
  for (const [, key] of keys) {
    const owners = index.get(key)
    for (const owner of owners) {
      if (owner.id !== Number(selfId)) out.push({ key, ...owner, spellings: owner.spellings.slice(), ...(owner.chain ? { chain: owner.chain.slice() } : {}) })
    }
  }
  return out
}

/**
 * Whether a work answering to the line's name may hold a number past its own count because
 * its numbering runs on into its own serial sequel: a remake's or homonym's continuous
 * number (`Show - 26` after a 25-episode remake) is its second season's episode, not the
 * target's. Only a serial work numbers on. The target's own franchise is read elsewhere: a
 * direct PREQUEL by `prequelNumberingContinues`, a direct SEQUEL by the target's own episode
 * mapping, and a work whose known chain runs through the target numbers into the target
 * itself. A work whose chain the ledger does not show (a relation node, or an older snapshot
 * row without the fact) may run on; a known chain bounds the number it can reach.
 *
 * @param {any} target `anilistId` and `aliasOwners`
 * @param {{ id?: number | string, format?: string | null, relationType?: string | null, reach?: number | null, chain?: number[] }} owner
 * @param {number | null | undefined} number the stated number past the owner's own count
 */
export function ownerNumberingRunsOn (target, owner, number) {
  if (!serialFormat(owner) || ['PREQUEL', 'SEQUEL'].includes(String(owner?.relationType || ''))) return false
  const selfId = Number(target?.anilistId)
  const facts = owner.reach !== undefined || owner.chain
    ? owner
    : (target?.aliasOwners || []).find((row) => Number(row?.id) === Number(owner.id) && (row.reach !== undefined || row.chain))
  if ((facts?.chain || []).map(Number).includes(selfId)) return false
  const reach = Number(facts?.reach)
  return !(facts?.reach != null && Number.isFinite(reach)) || Number(number) <= reach
}

/**
 * The production years a line states (`Show (2014)`, `Show [2014]`, `Show 2014 S02E03`), in
 * order; pixel dimensions (`1920x2010`) are not years.
 * @param {string} releaseTitle
 * @returns {number[]}
 */
export function explicitTitleYears (releaseTitle) {
  const title = String(releaseTitle || '')
  const years = []
  const seen = new Set()
  // A year stands apart from letters and digits: `[1966CC3D]` and `[D72B2090]` are checksums.
  for (const match of title.matchAll(/(?:^|[^\dA-Za-z])((?:19|20)\d{2})(?![\dA-Za-z])/g)) {
    const year = Number(match[1])
    const yearStart = Number(match.index) + match[0].lastIndexOf(match[1])
    const before = title.slice(Math.max(0, yearStart - 12), yearStart)
    const after = title.slice(yearStart + match[1].length, yearStart + match[1].length + 12)
    // Pixel dimensions are technical metadata, not production years. Cover both
    // `1920x1080` and portrait/reversed `1080x1920`, including spaced/multiplication forms.
    if (/^\s*[x×]\s*\d{3,4}(?!\d)/i.test(after) || /\d{3,4}\s*[x×]\s*$/i.test(before)) continue
    // A bracketed batch compilation year (`[Ultimate Batch 2018]`, `[Batch 2020]`) dates when the pack was assembled, not when the work premiered.
    if (/\[[^\]]*\bbatch[\s._-]+$/i.test(title.slice(Math.max(0, yearStart - 40), yearStart))) continue
    if (!seen.has(year)) {
      seen.add(year)
      years.push(year)
    }
  }
  return years
}

/**
 * Whether a year the line states names the target's own franchise line: the premiere year of its first installment
 * of the name, at or up to two years before a direct serial prequel's (`Fruits Basket (2019) S3` for the 2021 final season,
 * `Rurouni Kenshin (2023) - 28` for the 2024 cour), on a line that places the target by its own later season or by
 * its continuous number past the prequel's count. Not a year an alternative or unrelated work of the franchise
 * premiered in (a remake's).
 * @param {any} target `year`, `seasonHint`, `absoluteEpisode`, `mappedEpisode`, `relatedTitles`
 * @param {number} year
 * @param {{ season?: number | null, episode?: number | null }} line
 */
export function yearNamesOwnLine (target, year, { season = null, episode = null } = {}) {
  const y = Number(year)
  const related = target?.relatedTitles || []
  const prequels = related.filter((relation) => serialPrequel(relation) && Number(relation.year) > 0)
  // At most two seasons back from the latest prequel: a remake of the name is a generation away (`Fruits Basket (2001)`).
  const latest = Math.max(...prequels.map((relation) => Number(relation.year)))
  if (!(y > 1900) || !prequels.length || !(y < Number(target?.year)) || y > latest || y < latest - 2) return false
  if (related.some((relation) => !['PREQUEL', 'SEQUEL', 'PARENT', 'SIDE_STORY', 'SUMMARY'].includes(String(relation?.relationType)) &&
    Number(relation.year) === y)) return false
  const own = Number(target?.seasonHint)
  const count = Math.max(...prequels.map((relation) => Number(relation.episodes) || 0))
  return (Number(season) >= 2 && Number(season) === own) ||
    (Number(episode) > count && count > 0 && Number(episode) !== Number(target?.nextEpisode) &&
      [target?.absoluteEpisode, target?.mappedEpisode].map(Number).includes(Number(episode)))
}

/**
 * Whether a torrent went out while the target's episode was on the air: from a week before its
 * broadcast (a stream's lead) to a month after it (a fansub's lag). A same-name work then off the air
 * (`ownerOffAirAt`) is not what such a release holds: `[HorribleSubs] Hunter X Hunter - 01`
 * published the week the 2011 series premiered is not the 1999 series' episode 1. A disc rip
 * (`[BD]`, `DVDRip`, `Remux`) was not made from the broadcast: its date says nothing of which work aired then.
 * @param {any} target `episodeAirDate`
 * @param {number | null | undefined} publishedAt epoch ms
 * @param {string} [line] the release's name
 */
export function publishedWhileAiring (target, publishedAt, line = '') {
  const published = Number(publishedAt)
  const aired = Date.parse(String(target?.episodeAirDate || ''))
  if (!discSourced(line) && published > 0 && Number.isFinite(aired)) {
    return published >= aired - 7 * DAY_MS && published <= aired + 30 * DAY_MS
  }
  // R341-5 + R344-4: Weekly TV/TV_SHORT series without a live `episodeAirDate` (finished or ongoing with
  // `episodes == null`): estimate episode `k`'s broadcast window from `startAirDate + (k - 1) * 7d` so weekly
  // simulcasts are not blocked by off-air spin-offs or older remakes.
  const start = Date.parse(String(target?.startAirDate || ''))
  const ep = Number(target?.nextEpisode)
  const count = Number(target?.episodes)
  if (!discSourced(line) && published > 0 && Number.isFinite(start) &&
      ['TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) &&
      ((count >= 2 && ep >= 1 && ep <= count) || (target?.episodes == null && ep >= 1 && ep <= 26))) {
    const estAir = start + (ep - 1) * 7 * DAY_MS
    return published >= estAir - 7 * DAY_MS && published <= estAir + 30 * DAY_MS
  }
  return false
}

/**
 * Whether a season a line states is the target's own: one its own titles state (`Show 4th Season`, `Show S4`), else its season
 * hint; or TVDB's season (`mappedSeason`) with TVDB's number for the key.
 * @param {any} target
 * @param {number} season
 * @param {number} episode
 */
export function statesOwnSeason (target, season, episode) {
  const titled = [...new Set(ownTitleList(target).map((title) => canonicalTitle(title).season).filter((n) => n > 0))]
  return (titled.length ? titled : [Number(target?.seasonHint) || 1]).includes(season) ||
    (season === Number(target?.mappedSeason) && episode === Number(target?.mappedEpisode ?? target?.nextEpisode))
}

/**
 * Why a release of the target's episode is not proven by its airing (the airing fingerprint), or null when it is: a weekly
 * release (no disc, batch or complete pack) of a series, stating the key or its number counted on from the serial prequels
 * (ani.zip's absolute, at least their count), a number no other key of the entry carries by any count (`weeklyRelease`),
 * published from a day before the key aired until a week after and before the next key aired. Unless another work
 * related to the target or answering to its names may have aired an episode of that number in the month before (dated
 * by its premiere (`premiereWindow`), a week or a month per episode; a series of the name, while on the air, for a number counted on; a
 * work with no start year has not premiered): not its own serial prequels or the chain it runs on from (over before it
 * began), nor its serial sequels (not begun before its next key). A season the line states (`season`)
 * is the target's own or TVDB's, `SxxEyy` stating the key itself; a year, the target's, a serial prequel's or its line's
 * first (`yearNamesOwnLine`). `stating`: the lines stating the number (all of them unless told), whose syntax says which count it is.
 *
 * With `late`, a release out any time once the key aired (a disc rip too) is placed by its number counted on alone (never the
 * key's own number): no work related to the target or answering to its names holds that number, its own count (known)
 * stopping short of it, and one off the target's chain numbering on no further (`ownerNumberingRunsOn`).
 *
 * `run`: the numbers the line's own group states under its name (`groupRunNumbers`); one past the target's own count and within a
 * serial prequel's beside the key's own number (`WIND BREAKER - 13` beside `- 03`: twelve keys in the second season, thirteen in
 * the first) runs the prequel's count, a re-run of it, whatever week it went out.
 * @param {any} target
 * @param {{ lines: string[], episode: number, season: number | null, stating?: string[], run?: number[] }} line
 * @param {number | null} published epoch ms
 * @param {{ late?: boolean }} [opts]
 * @returns {string | null}
 */
export function weeklyAiringDoubt (target, { lines, episode, season, stating = lines, run = [] }, published, { late = false } = {}) {
  const weekly = target?.weeklyRelease
  const aired = Date.parse(String(target?.episodeAirDate || ''))
  const key = Number(target?.nextEpisode)
  if (!weekly || !Number.isFinite(aired) || !(published > 0) || !serialFormat(target)) return 'unplaced'
  if (published < aired - DAY_MS || (!late && !(published <= Date.parse(weekly.until)))) return 'window'
  if (late && episode === key) return 'key'
  const related = target?.relatedTitles || []
  const prequels = related.filter(serialPrequel)
  const prior = prequels.length ? prequels.reduce((sum, relation) => sum + (Number(relation.episodes) || 0), 0) : ownFirstSeasonCount(target)
  // A count only later keys carry too (`weekly.later`), or the key's own number only keys aired a month before count to
  // (`weekly.earlier`), is the key's within its week, never once late.
  // AniList's chain count of the key out while nearer it than a key so numbered (`countedKeyNumber`) is the key's within its week too.
  // R219-2: Also admit a cross-format serial sequel (`ONA` after `TV_SHORT`) whose `prior + key` is already confirmed in
  // `weekly.numbers` and `weekly.counted` (`countedKeyNumber`), even when `chainEpisodes` / `absoluteEpisode` is null.
  const laterShared = !late && ([...(weekly.later || []), ...(weekly.earlier || [])].includes(episode) ||
    ((episode === Number(target?.chainEpisodes) + key || (prior > 0 && episode === prior + key && (weekly.numbers || []).includes(episode))) &&
      countedKeyNumber(target, episode, published, run)))
  if (target?.sceneNumbering?.sameNumberKey != null || (!(weekly.numbers || []).includes(episode) && !laterShared)) return 'number_shared'
  if (season != null && !statesOwnSeason(target, season, episode)) return 'season'
  const sxe = stating.some((line) => /(?:^|[^a-z0-9])S\d{1,2}[ ._-]?E\d/i.test(String(line).replace(/_/g, ' ')))
  // A number counted on: ani.zip's absolute, or TVDB's number for the key in its own season (`Moriarty - 15` for Part 2's
  // key 4, S01E15; `Show S02E15` for the second cour's key 2), `SxxEyy` stating only that season.
  const tvdb = episode === Number(target?.mappedEpisode) && Number(target?.mappedSeason) >= 1 && (!sxe || season === Number(target.mappedSeason))
  if (episode !== key && (!((!sxe && (episode === Number(target?.absoluteEpisode) || laterShared)) || tvdb) || !(prior > 0 && episode - key >= prior))) return 'count'
  // Late, no airing week stands behind the number: one AniList's chain count reads as another key (`chainReadsOtherKey`:
  // `[PM] AG - 283`, key 4's absolute and key 7 after AniList's 276) names neither.
  if (late && chainReadsOtherKey(target, episode)) return 'count'
  if (episode === key && run.some((number) => number > Number(target?.episodes) && prequels.some((relation) => number <= Number(relation.episodes)))) return 'run'
  if (lines.some((line) => (!late && discSourced(line)) || /(?:^|[^a-z])(?:batch|complete)(?![a-z])/i.test(line))) return 'not_weekly'
  const years = [target?.year, ...prequels.map((relation) => relation.year)].map(Number)
  if (lines.some((line) => explicitTitleYears(line).some((year) => !years.includes(year) && !yearNamesOwnLine(target, year, { season, episode })))) return 'year'
  const owners = new Map()
  for (const owner of related) owners.set(Number(owner?.id), owner)
  for (const owner of target?.aliasOwners || []) owners.set(Number(owner?.id), { ...owner, ...owners.get(Number(owner?.id)), named: true, keys: [...(owners.get(Number(owner?.id))?.keys || []), owner.key] })
  owners.delete(Number(target?.anilistId))
  // An owner's episode of the number aired within its start year moved on by a week (a series) or a month per episode before
  // it; a series of the name counting on as the target does, at any time it was on the air.
  const chained = (owner) => (owner.chain || []).map(Number).includes(Number(target?.anilistId)) || (['PREQUEL', 'SEQUEL'].includes(owner.relationType) && serialFormat(owner))
  const mayAir = (owner) => {
    const window = premiereWindow(owner)
    const count = Number(owner.episodes)
    if (!window || chained(owner)) return false
    if (episode !== key && owner.named && serialFormat(owner)) {
      return window[0] <= published + DAY_MS && !(count > 0 && published > window[1] + (count * 7 + 30) * DAY_MS)
    }
    if (count > 0 && episode > count) return false
    const lag = (episode - 1) * (serialFormat(owner) ? 7 : 31) * DAY_MS
    return window[0] + lag <= published + DAY_MS && window[1] + lag >= published - 30 * DAY_MS
  }
  // Late, of the works answering to the name the number is stated with (its head: one of the target's own names or a work's
  // it is related to or shares a name with, a name running on from it too: `Show (Web)` of `Show`), one whose own count reaches
  // the number, or whose numbering runs on to it off the target's chain. Not a work with no start year (not premiered), nor
  // one of another year than the line states (`Show (2022) - 26`).
  const heads = [...new Set(stating.map((line) => canonicalTitle(releaseTitlePrefix(line)).base).filter(Boolean))]
  const named = (base) => heads.some((head) => String(base || '').startsWith(head))
  const answers = (owner) => named(String(owner?.key || '').split('|')[0]) || titlesOf(owner).some((title) => named(canonicalTitle(title).base))
  const statedYears = lines.flatMap((line) => explicitTitleYears(line))
  if (late && !ownTitleList(target).some((title) => heads.includes(canonicalTitle(title).base)) &&
    ![...owners.values()].some(answers)) return 'name'
  const mayNumber = (owner) => {
    if (!answers(owner) || !premiereWindow(owner) || premieredAfter(owner, published) || (statedYears.length && !statedYears.includes(Number(owner.year)))) return false
    const count = Number(owner.episodes)
    return !(count > 0 && count < episode) || (!chained(owner) && serialFormat(owner) && ownerNumberingRunsOn(target, owner, episode))
  }
  if (late) return [...owners.values()].some(mayNumber) ? 'reach' : null
  // A series off the target's chain whose own name the line's is, word for word, out by then and holding the number (`[CR] Sailor
  // Moon - 006`, the 1992 series' line, posted in `Sailor Moon Crystal` key 6's week): its line, whatever week it went out; unless
  // the target answers to that name too, or the line states a year not the work's.
  // The name is all the line states before ` - N` (`Gintama - 3-nen Z-gumi Ginpachi-sensei - 03` names no `Gintama`), its season
  // and part too (`Prince of Tennis II` is not `The Prince of Tennis`).
  const whole = [...new Set(stating.map((line) => new RegExp(String.raw`^(.+)\s[-–—~]\s*0*${episode}(?:v\d+)?(?=\s|[[(.]|$)`)
    .exec(spacedLeaf(line).replace(/^(?:\s*\[[^\]]*\])+/, '').trim())?.[1]).filter(Boolean).map((name) => canonicalTitle(name))
    .filter((c) => c.base).map(ownershipKey))]
  // The target's own names, not a head before a subtitle no catalog title of its own is (`Dragon Ball Z Kai` of `… Kai: The Final Chapters`).
  const keyOf = (title) => ownershipKey(canonicalTitle(title))
  const subtitled = new Set((target?.rawSearchTitles || []).map(mainTitle).filter(Boolean).map(keyOf))
  const ownName = ownTitleList(target).some((title) => whole.includes(keyOf(title)) && !(subtitled.has(keyOf(title)) && !(target?.rawSearchTitles || []).some((raw) => keyOf(raw) === keyOf(title))))
  const homonym = (owner) => !ownName && serialFormat(owner) && !!premiereWindow(owner) && !premieredAfter(owner, published) && ((owner.keys || []).some((key) => whole.includes(key)) || titlesOf(owner).some((title) => whole.includes(ownershipKey(canonicalTitle(title))))) &&
    !(owner.chain || []).map(Number).includes(Number(target?.anilistId)) && !(['PREQUEL', 'SEQUEL'].includes(owner.relationType) && serialFormat(owner)) &&
    !(Number(owner.episodes) > 0 && Number(owner.episodes) < episode) && !(statedYears.length && !statedYears.includes(Number(owner.year)))
  if ([...owners.values()].some(homonym)) return 'homonym'
  return [...owners.values()].some(mayAir) ? 'on_air' : null
}

/**
 * The count of a target's own name's first season where AniList relates the target to no serial prequel (`Tensei Shitara Slime
 * Datta Ken 2nd Season`, related to an OVA only): the one serial work, out before the target, answering to the name its own
 * season title states (`Show 2nd Season`: `Show`); else 0.
 * @param {any} target
 */
function ownFirstSeasonCount (target) {
  const own = Number(target?.seasonHint)
  const bases = new Set((target?.rawSearchTitles || []).map((title) => canonicalTitle(title)).filter((c) => own > 1 && c.season === own && c.base).map((c) => c.base))
  const firsts = new Map((target?.aliasOwners || []).filter((owner) => bases.has(String(owner?.key || '').split('|')[0]) && String(owner.key).endsWith('|1|1') &&
    serialFormat(owner) && Number(owner.id) !== Number(target?.anilistId) && Number(owner.year) < Number(target?.year))
    .map((owner) => [Number(owner.id), Number(owner.episodes) || 0]))
  return firsts.size === 1 ? [...firsts.values()][0] : 0
}

/** A disc rip (`[BD]`, `DVDRip`, `BD Remux`): not made from a broadcast, so its date places no airing. */
export const discSourced = (line) => DISC_SOURCE.test(String(line || '').replace(/_/g, ' '))
const DISC_SOURCE = /(?:^|[^a-z0-9])(?:BD|BDs|Blu-?ray|BD-?Rip|BRRip|BDMV|BD-?Remux|Remux|DVD|DVD-?Rip|DVD[59]|LaserDisc|VHS)(?=$|[^a-z0-9])/i

/**
 * Whether a release's number is another count of the key (`weeklyRelease.counted`: ani.zip's absolute counting the specials,
 * AniList's chain count), out from the key's air date while nearer it than a key numbered so (the last key's open count: until a
 * serial sequel premiered): no other key is meant. A chain count an earlier key holds by ani.zip's absolute (`overAbsolute`) only
 * where the line's group runs its numbers to the chain's last count and no further (`run`: `Show - 25` closing a 13-key second
 * season after 12; a run to 26 counts by the absolute).
 * @param {any} target
 * @param {number} number
 * @param {number | null} published
 * @param {number[]} [run] the numbers the line's group states under the line's name
 */
export function countedKeyNumber (target, number, published, run = []) {
  const aired = Date.parse(String(target?.episodeAirDate || ''))
  const last = Number(target?.chainEpisodes) + Number(target?.episodes)
  const chainRun = last > 0 && run.includes(last) && !run.some((n) => n > last)
  return published != null && Number.isFinite(aired) && published >= aired - DAY_MS &&
    (target?.weeklyRelease?.counted || []).some((count) => Number(count.number) === Number(number) && (!count.overAbsolute || chainRun) && (count.until == null
      ? !relatedOf(target).some((relation) => serialSequel(relation) && !premieredAfter(relation, published))
      : published < Date.parse(count.until)))
}

/**
 * Whether a work premiered after a torrent was published (a month's grace for an advance
 * screening of a January premiere): it is not what the torrent holds.
 * @param {{ year?: number | null }} owner
 * @param {number | null | undefined} published epoch ms
 */
export function premieredAfter (owner, published) {
  const window = premiereWindow(owner)
  return Number(published) > 0 && window != null && Number(published) < window[0] - 30 * DAY_MS
}

/**
 * A work's AniList start date as `YYYYMMDD` (`00` for an unknown day), or null when its month is
 * unknown: the year alone is the work's `year`.
 * @param {{ year?: number | null, month?: number | null, day?: number | null } | null | undefined} startDate
 * @returns {number | null}
 */
/**
 * How far a work's run is known to reach (`runEndedBefore`): `unended` while AniList has it releasing or on hiatus, else the
 * day a finished run ended (`ended`, a `premiereStamp`); nothing when unknown. A record that carries them already keeps them.
 * @param {any} media AniList media (`status` or the library's `mediaStatus`, `endDate`), or a relation or ledger record
 * @returns {{ unended?: true, ended?: number }}
 */
export function runEnd (media) {
  if (media?.unended) return { unended: true }
  if (Number(media?.ended) > 0) return { ended: Number(media.ended) }
  const status = String(media?.mediaStatus || media?.status || '').toUpperCase()
  const ended = status === 'FINISHED' ? premiereStamp(media?.endDate) : null
  return ['RELEASING', 'HIATUS'].includes(status) ? { unended: true } : ended ? { ended } : {}
}

export function premiereStamp (startDate) {
  const year = Number(startDate?.year)
  const month = Number(startDate?.month)
  const day = Number(startDate?.day)
  return year > 1900 && month >= 1 && month <= 12 ? year * 10000 + month * 100 + (day >= 1 && day <= 31 ? day : 0) : null
}

/**
 * The earliest and the latest instant a work may have premiered (epoch ms): its start day, its start month, else its
 * start year (`premiereStamp` beside `year`). Null when even the year is unknown.
 * @param {{ year?: number | null, premiered?: number | null }} owner
 * @returns {[number, number] | null}
 */
export function premiereWindow (owner) {
  const stamp = Number(owner?.premiered)
  if (stamp > 19000100) {
    const year = Math.floor(stamp / 10000)
    const month = Math.floor(stamp / 100) % 100
    const day = stamp % 100
    return day ? [Date.UTC(year, month - 1, day), Date.UTC(year, month - 1, day + 1)] : [Date.UTC(year, month - 1, 1), Date.UTC(year, month, 1)]
  }
  const year = Number(owner?.year)
  return year > 1900 ? [Date.UTC(year, 0, 1), Date.UTC(year + 1, 0, 1)] : null
}

/**
 * Whether a work dated by its premiere and episode count had ended its run a season before `published`: premiering by
 * the end of its known premiere window and running weekly (a series) or monthly (a film, OVA or special). A work of
 * unknown count or premiere may still be running. AniList's own end (`runEnd`) dates the run instead when known: a work
 * releasing or on hiatus has not ended, and a finished one ended on its end day (a sequel back from a break airs on).
 * @param {{ year?: number | null, premiered?: number | null, episodes?: number | null, format?: string | null }} owner
 * @param {number} published epoch ms
 */
function runEndedBefore (owner, published) {
  if (owner?.unended) return false
  if (Number(owner?.ended) > 19000100) return published > premiereWindow({ premiered: owner.ended })[1] + 90 * DAY_MS
  const window = premiereWindow(owner)
  const count = Number(owner?.episodes)
  if (!window || !(count > 0)) return false
  const cadence = serialFormat(owner) ? 7 : 31
  return published > window[1] + (count * cadence + 90) * DAY_MS
}

/**
 * Whether a work known by its premiere and episode count was off the air at `published`: it
 * premiered later, or its run ended a season before (`runEndedBefore`). A work of unknown
 * count may still be running. The target's own franchise chain (a prequel, sequel or parent)
 * is never set aside by date: a late release of an earlier season is common while the next airs.
 * @param {{ year?: number | null, episodes?: number | null, format?: string | null, relationType?: string | null }} owner
 * @param {number} published epoch ms
 */
export function ownerOffAirAt (owner, published) {
  if (['PREQUEL', 'SEQUEL', 'PARENT'].includes(String(owner?.relationType || '')) || !premiereWindow(owner)) return false
  return premieredAfter(owner, published) || runEndedBefore(owner, published)
}

/**
 * Other works that answer to `key` and could hold what the line states.
 * - An owner with fewer episodes than the stated number cannot hold it, unless its numbering
 *   runs on into its own serial sequel (`ownerNumberingRunsOn`); nor can it hold a range
 *   ending past its count (`lastEpisode`). An installment index
 *   (a film's `24`) is not an episode count, though: a series answering to the name may
 *   number continuously past its own count, so it stays an owner. So does a direct serial
 *   prequel whose numbering may carry on into the target (`prequelNumberingContinues`):
 *   `Show - 15` after its 13 episodes may be the target's episode 2.
 * - A line stating no episode number at all names a one-episode work; a multi-episode owner
 *   cannot be it.
 * - A line stating the target's own year leaves out owners that started in another year.
 * - A line ending in a punctuation run (`Show!!`) leaves out an owner whose own spellings carry
 *   only other runs (`Show!`). An owner never spelled with closing punctuation still competes:
 *   its run is unknown, not different.
 * - An owner answering only through a format word (`Show Specials`) is not named by a line
 *   without one; a line carrying the target's own format marker (`Show OVA`) leaves out
 *   owners of another format.
 * - `headPresumed` (a sequel or an extra target): its prequel or parent series, when that
 *   series' name begins with the claimed name, owns it too. `Show - 05` names the first
 *   season, not the sequel that also answers to `Show`, and not the OVA named `Show` beside
 *   its parent series `Show Days`.
 *
 * @param {any} target `relatedTitles` and `aliasOwners`
 * @param {string} key
 * - A line carrying `(TV)` names a series: a film, OVA or ONA of the name is not it; one naming a film (`movieMarked`) names no work of another format.
 * - `literal` (the target's own title spells the name): a ledger owner answering to it only as the main
 *   name of its own subtitled title (`main`) is not named by it.
 * - `native` (the `nativeKey` of the target's own native title, which the line spells whole beside the
 *   name): a ledger owner of another native title is not named by it.
 * - `symbol` (the target's own closing symbol, which the line states: `Gintama° - 15`): an owner never
 *   spelled with it (`Gintama`) is not named by it.
 * - `firstStated` (the line states season 1: `Show S1`, `Show (Season 1)`): a ledger owner following another
 *   owner of the name (`later`), or a direct serial sequel of a series no earlier work of the name precedes on a line
 *   spelling a title of the target's own as written (`ownSpelled`), is not named by it.
 * - `headNamed` (the line states an episode, and no season, part, year, format word or other native title) under a title
 *   of the target's own as written (`ownSpelled`): when the target is a series and the first work of the name, a later serial
 *   installment of it (`later`, or a direct sequel) whose run was over when the line was published is not named by it.
 * - `run` (the numbers the line's own group states under the name): an owner shorter than one of them is not named by it.
 *
 * @param {{ episode?: number | null, lastEpisode?: number | null, numberless?: boolean, years?: number[], marks?: number, formatted?: boolean, formatMarked?: boolean, tvMarked?: boolean, movieMarked?: boolean, installmentIndex?: boolean, headPresumed?: boolean, publishedAt?: number | null, weekly?: string | null, literal?: boolean, native?: string | null, symbol?: string | null, firstStated?: boolean, headNamed?: boolean, ownSpelled?: boolean, unmarked?: boolean, primary?: boolean, run?: number[] }} line
 * @returns {number[]} owner ids
 */
export function competingOwners (target, key, { episode = null, lastEpisode = null, numberless = false, years = [], marks = 0, formatted = false, formatMarked = false, tvMarked = false, movieMarked = false, installmentIndex = false, headPresumed = false, publishedAt = null, weekly = null, literal = false, native = null, symbol = null, firstStated = false, headNamed = false, ownSpelled = false, unmarked = false, primary = false, run = [] } = {}) {
  const [base, ...installment] = key.split('|')
  const owners = new Map()
  const selfId = Number(target?.anilistId)
  const add = (id, facts, spellings, continues = false, main = false, later = false) => {
    if (!id || id === selfId) return
    const owner = owners.get(id) || { ...facts, spellings: [], main: true, later: true }
    owner.main = owner.main && main
    owner.later = owner.later && later
    owner.spellings.push(...spellings)
    owner.continues = owner.continues || continues
    if (facts.relationType && !owner.relationType) owner.relationType = facts.relationType
    if (facts.reach !== undefined && owner.reach === undefined) owner.reach = facts.reach
    if (facts.chain && !owner.chain) owner.chain = facts.chain
    owners.set(id, owner)
  }
  for (const [index, relation] of relatedOf(target).entries()) {
    const id = Number(relation.id) || `related:${index}`
    const facts = { id: Number(relation.id) || null, episodes: Number(relation.episodes) || null, year: Number(relation.year) || null,
      ...(Number(relation.premiered) > 0 ? { premiered: Number(relation.premiered) } : {}), ...runEnd(relation), format: relation.format || null, relationType: relation.relationType || null }
    const continues = prequelNumberingContinues(target, relation, episode, Number(installment[0]))
    // The relation answers to the key through any of its spellings (`workOwnershipKeys`).
    const spellings = workOwnershipKeys(relation.titles || []).get(key)
    if (spellings) add(id, facts, spellings, continues)
    if (!headPresumed) continue
    for (const title of relation.titles || []) {
      const c = canonicalTitle(title)
      // A parent series owns every season the line states of its name: an extra filed under it is not named by `Show S2 - 02`. A name
      // spanning several seasons (`Show Seasons 1 & 2`) is a package's, no installment.
      const head = ['PREQUEL', 'PARENT'].includes(relation.relationType) && !SEASON_SPAN.test(title) &&
        serialFormat(relation) && c.base.startsWith(base) &&
        (relation.relationType === 'PARENT' || `${c.season ?? 1}|${c.part ?? 1}` === installment.join('|'))
      const headName = mainTitle(title)
      const hc = headName ? canonicalTitle(headName) : null
      if (c.base && head) add(id, facts, [spelling(hc && hc.base === base && hc.run > 0 ? hc : c)], continues)
    }
  }
  for (const row of target?.aliasOwners || []) {
    if (row?.key === key) {
      add(Number(row.id), { id: Number(row.id), episodes: row.episodes ?? null, year: row.year ?? null, ...(Number(row.premiered) > 0 ? { premiered: Number(row.premiered) } : {}), ...runEnd(row), format: row.format ?? null, native: row.native || null,
        ...(row.reach !== undefined ? { reach: row.reach } : {}), ...(Array.isArray(row.chain) ? { chain: row.chain } : {}) }, row.spellings || ['0'], false, row.main === true, row.later === true)
    }
  }
  const ownYear = Number(target?.year)
  const statesOwnYear = ownYear > 0 && years.includes(ownYear)
  const published = Number(publishedAt)
  const dated = Number.isFinite(published) && published > 0
  // The target's own later installments (its sequels and the parts past them, `sequelChain`) premiere after it ends: a torrent
  // published in the target episode's broadcast week (before the next episode aired, or a week on) holds none of them.
  const following = Date.parse(String(target?.followingAirDate || ''))
  const weekEnd = Number.isFinite(following) ? following : Date.parse(String(target?.episodeAirDate || '')) + 7 * DAY_MS
  const later = new Set(!(dated && published < weekEnd + DAY_MS) ? [] : [...relatedOf(target), ...(target?.sequelChain || [])]
    .filter((relation) => relation?.relationType === 'SEQUEL').map((relation) => Number(relation.id)))
  const onAir = weekly != null && publishedWhileAiring(target, published, weekly)
  // A series no earlier work of the name precedes (no prequel, parent or older owner answers to it) is the first work
  // of the name: its direct sequels answering to the name are later installments of it. An extra or a film first of its
  // name is not (nor a one-episode ONA): the series that follows it is the name's main work.
  const first = serialFormat(target) && Number(target?.episodes) !== 1 && ![...owners.values()].some((owner) =>
    ['PREQUEL', 'PARENT'].includes(String(owner.relationType || '')) || (Number(owner.year) > 0 && ownYear > 0 && Number(owner.year) < ownYear))
  const out = []
  for (const [id, owner] of owners) {
    // A work that premiered after the torrent was published is not what it holds; nor,
    // published while the target's episode aired, a same-name work then long off the air.
    if (premieredAfter(owner, published)) continue
    if (onAir && !(owner.chain || []).map(Number).includes(selfId) && ownerOffAirAt(owner, published)) continue
    if (later.has(Number(id))) continue
    // A work answering to the name only as the main name of its own subtitled title (`X` kept as a synonym of
    // `X: Subtitle`) does not take the name from a target whose own title it is.
    if (literal && owner.main) continue
    // A line stating the first season (`Show S1`) names the first installment of the name, not a later one; so does a
    // line naming none (`headNamed`) published once a later serial installment's run was over: a sequel series is named
    // bare only while it airs (an extra or a film of the name keeps its claim). A sequel target is held to the same
    // reading (`headPresumed`), so the two never share the line.
    const sequel = first && ownSpelled && serialSequel(owner)
    if (firstStated && (owner.later || sequel)) continue
    if (headNamed && ownSpelled && first && !formatted && dated && (sequel || (owner.later && serialFormat(owner))) && runEndedBefore(owner, published)) continue
    // A line spelling the target's own native title names a work of that native name only.
    if (native && owner.native && owner.native !== native) continue
    const n = Number(owner.episodes) || null
    // The line's own group numbering its run under the name past the owner's count (a re-run or a dump of the target's:
    // `Re Zero kara Hajimeru Isekai Seikatsu - 12` beside `- 25`) runs another count than the owner's.
    if (n && !owner.continues && run.some((number) => number > n)) continue
    const seriesIndex = installmentIndex && serialFormat(owner)
    // A prequel's numbering carried on reads the number as an earlier key of the target, long aired by the week
    // the target's own episode of that number went out: a release published then is that episode.
    if (n && Number.isFinite(episode) && episode > n && owner.continues && onAir) continue
    if (n && Number.isFinite(episode) && episode > n && !owner.continues && !seriesIndex &&
        !ownerNumberingRunsOn(target, owner, episode)) continue
    // A range ending past the owner's count is no range of its: a one-episode OVA holds no `1-12` pack. The target's own franchise (a
    // direct prequel or sequel, or a work whose chain runs through the target) may be packed with it, so it stays.
    if (n && Number.isFinite(lastEpisode) && lastEpisode > n && !owner.continues && !seriesIndex &&
        !['PREQUEL', 'SEQUEL'].includes(String(owner.relationType || '')) &&
        !(owner.chain || []).map(Number).includes(selfId) && !ownerNumberingRunsOn(target, owner, lastEpisode)) continue
    // A line stating no number names no multi-episode owner, unless the target is shorter and the line is the bare shared name, no
    // format word and not the target's own primary name (`Cardcaptor Sakura (BD)` for the film is the 70-episode series' pack).
    if (n && n > 1 && episode == null && numberless && (primary || !(n > Number(target?.episodes)))) continue
    // (A catalog work of the ledger with no year at all, never released, holds none either: `Versailles no Bara (2025)` beside the cancelled 2007 film.)
    if (statesOwnYear && (owner.year ? owner.year !== ownYear : Number(owner.id) > 0 && !relatedOf(target).some((relation) => Number(relation.id) === Number(owner.id)) && !owner.relationType)) continue
    const named = owner.spellings.filter((s) => formatted || !(s.endsWith('f') || (s.endsWith('q') && !numberless)))
    // The line's installment marks (`marks`, 0 for none) are a run the owner is spelled with. One never spelled with marks still
    // competes for a marked line (its run is unknown, not different); a line spelling the target's own primary title as written,
    // closing in no marks (`unmarked`: `Blue Reflection Ray - 13`), names no related side work whose every spelling closes in marks
    // (`Blue Reflection Ray!`, spin-off shorts), while a prequel, sequel or parent keeps its claim (a group drops an installment's marks).
    const runs = named.map((s) => parseInt(s, 10) || 0)
    if (!named.length || (!runs.includes(marks) && (marks > 0 ? runs.some((run) => run > 0)
      : unmarked && ownSpelled && owner.relationType && !['PREQUEL', 'SEQUEL', 'PARENT'].includes(owner.relationType)))) continue
    if (symbol && !named.some((s) => s.includes(`~${symbol}`))) continue
    if (formatMarked && owner.format && owner.format !== target?.format) continue
    if (tvMarked && owner.format && !['TV', 'TV_SHORT'].includes(String(owner.format).toUpperCase())) continue
    if (movieMarked && owner.format && String(owner.format).toUpperCase() !== 'MOVIE') continue
    out.push(id)
  }
  return out
}
