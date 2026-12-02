/**
 * Whether a release reaches the target only through a loose reading of its name: the name the row states is none of the
 * target's own names, word for word, but one of them inside a longer name (`Kekkon Yubiwa Monogatari` for a target whose
 * expanded titles hold the stem `Monogatari`, `Natsume Yuujinchou Shichi` for `Natsume Yuujinchou`, `JoJo no Kimyou na Bouken:
 * Steel Ball Run` for `JoJo no Kimyou na Bouken (2000)`, `Monster Musume no Iru Nichijou OVA` for `Nichijou OVA`).
 *
 * The title gate (`releaseMatchesTargetTitles`) admits such rows on purpose: a release often adds words to the name (a subtitle,
 * a translation, a kind word) and the file proof settles it. But a loose name is also how other works and other seasons get in,
 * and each one costs the delivery walk an inspection. So the walk reads it as a ranking signal only, never a refusal: once the
 * walk has proved that a loosely named row is not the target (its files contradicted it, or could not tell), every remaining
 * loosely named row is taken after the rows that name the target outright (verifiedSelection.js `walkLooseNamesLast`, pick.js
 * `looseNamesLast`). Rows of a different work's name (`Everyday HOST CLUB`) never pass the title gate at all and are not read here.
 *
 * Both sides are compared folded (`foldAlnum`), with season words, a stated year and the kind words a release adds to a work's
 * name (`OVA`, `Specials`, `Movie`, `Batch`, ...) taken off, so `Nichijou + OVA` names `Nichijou OVA` and `JoJo no Kimyou na
 * Bouken (2000)` is named by `JoJo no Kimyou na Bouken`; the count words around a kind word go with it (`All OVA's`, `+3 OVA`,
 * `OVA1`). The row's names are the parsed title and its alias segments (a `|` tail, a parenthetical: `releaseAliasSegments`); any one of them naming the target makes the row an own-named one. A row with a proof
 * outside its name (`rowProof`: the index's hash, SeaDex's listing for the id) or from SeaDex is never loose, nor is a row whose
 * name folds to nothing latin (a native-script name), nor anything for a target with no latin titles.
 */
import { foldAlnum, releaseAliasSegments, seasonWordsInDigits, stripSeasonWords } from './titleNormalize.js'

const KIND_WORDS = /\b(?:ova|ovas|oad|oads|ona|onas|specials?|sp|extras?|bonus|movies?|films?|gekijou?ban|batch|complete|collection|tv|series)(?:['’`]s)?\b/gi
const YEAR = /\b(?:19|20)\d{2}\b/g
// The words a release puts around a kind word to say how many of them it holds, folded off with it (2026-11-06, parity27 row 18713
// Haiyore! Nyaruko-san OVA: `S1 + S2 + All OVA's` and `(S1+S2+3 OVA)` read loose and its own packs went last):
//   `All` / `All the` before a kind word (`All OVA's`, `all Specials`);
//   a count before a plural kind word (`3 OVAs`, `2 Specials`), or before any kind word after a list sign (`+3 OVA`, `& 2 OVA`, `(2 OVA`);
//   an OVA's or special's own number or range after its kind word (`OVA1`, `OVA 2`, `SP3`, `Specials 1-3`). Never after `Movie` /
//   `Film`: `Movie 2` is a work of its own.
// A lone count before a singular kind word (`Show 2 OVA`) stays: it may be a season's name.
const ALL_KIND = /\ball\s+(?:the\s+)?(?=(?:ovas?|oads?|onas?|specials?|sps?|extras?|bonus|movies?|films?)\b)/gi
const COUNT_PLURAL_KIND = /\b\d{1,2}\s*(?=(?:ovas|oads|onas|specials|sps|extras|movies|films|ova['’`]s|oad['’`]s)\b)/gi
const COUNT_LISTED_KIND = /([+&,(])\s*\d{1,2}\s*(?=(?:ovas?|oads?|onas?|specials?|sps?|extras?|movies?|films?)\b)/gi
// A number joined to the word after it is that word's (`OVA - 4-nin to Idol`, `Special 2-gatsu`): it stays (parity27 row 10805: the
// [o7] OVA release named by its own subtitle read loose and the walk spent its 15 inspections on show-wide packs).
const KIND_NUMBER = /\b(ovas?|oads?|onas?|specials?|sp|extras?)\s*\d{1,2}(?:\s*[-~]\s*\d{1,2})?\b(?![-–—~]\p{L})/giu

/**
 * A name as both sides are compared: season words, a year and kind words off, folded. A season spelled in words goes to digits
 * first (`seasonWordsInDigits`), as the parser does on the release side: `[OZR] Owarimonogatari Second Season` parses to
 * `Owarimonogatari S2` and folds to `owarimonogatari`, so the target's `Owarimonogatari Second Season` has to fold the same way
 * (trustall A/B row 21745, where the own release read loose and a `Monogatari` pack went first).
 */
export function looseNameKey (name) {
  const spelled = seasonWordsInDigits(String(name || ''))
    .replace(ALL_KIND, ' ').replace(COUNT_LISTED_KIND, '$1 ').replace(COUNT_PLURAL_KIND, ' ').replace(KIND_NUMBER, '$1')
  const body = stripSeasonWords(spelled).body || spelled
  return foldAlnum(body.replace(YEAR, ' ').replace(KIND_WORDS, ' '))
}

/** @type {WeakMap<object, Set<string>>} */
const OWN_KEYS = new WeakMap()

/** @type {WeakMap<object, Set<string>>} */
const OWN_ONLY_KEYS = new WeakMap()

/**
 * The target's own names, folded: its titles, the catalog's literal titles, ani.zip's, and (unless `withParent` is false) an extra's
 * parent's.
 * @param {any} target @param {{ withParent?: boolean }} [opts]
 */
export function ownNameKeys (target, { withParent = true } = {}) {
  if (!target || typeof target !== 'object') return new Set()
  const cache = withParent ? OWN_KEYS : OWN_ONLY_KEYS
  const known = cache.get(target)
  if (known) return known
  const names = [target.title, target.english, target.displayTitle, ...(target.titles || []), ...(target.rawSearchTitles || []),
    ...(target.mappingTitles || []), ...(target.searchPriority || []),
    ...(withParent ? (target.relatedTitles || []).filter((relation) => relation?.relationType === 'PARENT').flatMap((relation) => relation?.titles || []) : [])]
  const keys = new Set(names.filter((name) => typeof name === 'string').map(looseNameKey).filter((key) => key.length >= 3))
  cache.set(target, keys)
  return keys
}

/**
 * True when the row names the target only loosely (see above).
 * @param {any} item the search row (`title`, `seadex`, `host`)
 * @param {any} parsed its parsed title (`animeTitle`)
 * @param {any} target
 * @param {{ proof?: string | null, parentLoose?: boolean, joinedOwn?: boolean }} [opts] `proof`: the row's proof outside its name, when
 *   the caller has read it; `parentLoose`: an extra's parent's names are no names of its own here (read by `namesTargetByParentOnly`);
 *   `joinedOwn` (ledger `walkParentNamesLoose`): a name joining two of the target's own titles is its own (rebuild-1108d 126661/1: the
 *   special's own `[PlusUltraSubs] My Hero Academia Heroes Rising Epilogue Plus Picture Drama` read loose and went last).
 */
export function namesTargetLoosely (item, parsed, target, opts = {}) {
  if (!item || opts.proof || item.seadex || item.seadexBest || item.host === 'seadex') return false
  const own = ownNameKeys(target, { withParent: !opts.parentLoose })
  if (!own.size) return false
  const main = looseNameKey(parsed?.animeTitle || '')
  if (main.length < 4) return false
  if (own.has(main)) return false
  // Bilingual alias pair joined by fullwidth tilde (`Attack on Titan～Shingeki no Kyojin Series S1-S4`):
  // when every tilde-separated half folds to a known name in `own`, the row names the work directly rather than loosely.
  const rawMain = String(parsed?.animeTitle || '')
  if (rawMain.includes('～')) {
    const halves = rawMain.split('～').map((s) => looseNameKey(s)).filter((k) => k.length >= 4)
    if (halves.length === 2 && halves.every((k) => own.has(k))) return false
  }
  if (releaseAliasSegments(String(item.title || '')).some((segment) => own.has(looseNameKey(segment)))) return false
  // When Anitomy splits a work title at a bare mid-title number (`Digimon Adventure 02 - Digimon Hurricane Touchdown!! ...`
  // -> animeTitle `Digimon Adventure`, episodeNumber `02`, raw.episode_title `Digimon Hurricane Touchdown!! ...`),
  // checking only `animeTitle` misclassifies the target's own full-title release as loose. Never waive explicit
  // `SxxExx` / `Ep N` tags (`[smol] Monogatari - S07E01 - Owarimonogatari`), and require `<animeTitle> <episodeNumber>`
  // itself to be a known work key in `own`.
  const epTitle = String(parsed?.raw?.episode_title || '').trim()
  if (epTitle && !parsed?.animeSeason && !parsed?.raw?.episode_prefix && typeof parsed?.episodeNumber === 'string' && /^\d{1,2}$/.test(parsed.episodeNumber)) {
    const rejoinedHead = looseNameKey(`${parsed?.animeTitle || ''} ${parsed.episodeNumber}`)
    if (rejoinedHead.length >= 4 && own.has(rejoinedHead)) {
      const ownOnly = ownNameKeys(target, { withParent: false })
      const epKey = looseNameKey(epTitle)
      const fullKey = looseNameKey(`${parsed?.animeTitle || ''} ${parsed.episodeNumber} ${epTitle}`)
      if ((epKey.length >= 14 && (ownOnly.has(epKey) || [...ownOnly].some((k) => k.length >= 14 && epKey.startsWith(k)))) ||
          (fullKey.length >= 14 && ownOnly.has(fullKey))) {
        return false
      }
    }
  }
  // Under `joinedOwn` or `parentLoose`, a name joining two of the target's own titles is its own (`My Hero Academia Heroes Rising Epilogue Plus Picture
  // Drama`: `My Hero Academia: Heroes Rising Picture Drama` with `Epilogue Plus` of `... Heroes Rising - Epilogue Plus`), as the
  // verifier reads it (benchmarkVerifier.js `titleEvidence` joined own titles): one own title's words in order, the words added all of
  // another own title sharing two or more of them, none a number or a single letter.
  if (!(opts.parentLoose || opts.joinedOwn)) return true
  return !(joinsOwnTitles(parsed?.animeTitle || '', target) || swapsOwnHalves(main, target))
}

/** @type {WeakMap<object, { heads: Set<string>, subs: Set<string> }>} */
const OWN_HALVES = new WeakMap()

/**
 * True when a folded name is one own title's head joined to another own title's subtitle (the parts either side of `:` or ` - `):
 * `Pocket Monsters - The Distant Blue Sky` for `Pocket Monsters: Haruka Naru Aoi Sora` / `Pokémon: The Distant Blue Sky` (rebuild-1108d
 * 158869/1: the special's own `[Some-Stuffs]` copy, which the verifier proves by its subtitle, read loose and went after 15 of the TV
 * series' `Pocket Monsters (2023)` episodes). The subtitle needs two words or more (`Movie 2`'s lone number never counts).
 * @param {string} main the row's name, folded (`looseNameKey`) @param {any} target
 */
function swapsOwnHalves (main, target) {
  let halves = OWN_HALVES.get(target)
  if (!halves) {
    halves = { heads: new Set(), subs: new Set() }
    const titles = [target?.title, target?.english, target?.displayTitle, ...(target?.titles || []), ...(target?.rawSearchTitles || []),
      ...(target?.mappingTitles || [])].filter((title) => typeof title === 'string')
    for (const title of titles) {
      const cut = /\s*[:：]\s*|\s+[-–—]\s+/.exec(title)
      if (!cut || !cut.index) continue
      const head = looseNameKey(title.slice(0, cut.index))
      const sub = title.slice(cut.index + cut[0].length)
      if (head.length < 3 || looseNameWords(sub).length < 2) continue
      halves.heads.add(head)
      halves.subs.add(looseNameKey(sub))
    }
    OWN_HALVES.set(target, halves)
  }
  for (const head of halves.heads) {
    if (main.length > head.length && main.startsWith(head) && halves.subs.has(main.slice(head.length))) return true
  }
  return false
}

/**
 * True when the row names an extra only through its parent's names (`My Hero Academia: Heroes Rising (2019)` for the film's special):
 * outright-named with the parent's names counted, loose without them. Under `walkParentNamesLoose` they are a middle tier: once one proved
 * not to be the extra, they go after the extra's own rows and before the loose ones (verifiedSelection.js, pick.js `parentNamesLast`).
 * @param {any} item @param {any} parsed @param {any} target @param {{ proof?: string | null }} [opts]
 */
export function namesTargetByParentOnly (item, parsed, target, opts = {}) {
  return !namesTargetLoosely(item, parsed, target, { ...opts, joinedOwn: true }) &&
    namesTargetLoosely(item, parsed, target, { ...opts, joinedOwn: true, parentLoose: true })
}

const nameWords = (name) => looseNameWords(name)
/** The words of a name as `looseNameKey` reads it (kind words, a year and season words off), lower case. */
function looseNameWords (name) {
  const spelled = seasonWordsInDigits(String(name || ''))
    .replace(ALL_KIND, ' ').replace(COUNT_LISTED_KIND, '$1 ').replace(COUNT_PLURAL_KIND, ' ').replace(KIND_NUMBER, '$1')
  const body = stripSeasonWords(spelled).body || spelled
  return body.replace(YEAR, ' ').replace(KIND_WORDS, ' ').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

/** True when `name` joins two of the target's own titles (the parent's left out), see `namesTargetLoosely`. */
function joinsOwnTitles (name, target) {
  const line = nameWords(name)
  if (line.length < 4) return false
  const plain = (word) => word.length > 1 && !/^\d+$/.test(word) && !/^[ivx]+$/.test(word)
  const titles = [target?.title, target?.english, target?.displayTitle, ...(target?.titles || []), ...(target?.rawSearchTitles || []),
    ...(target?.mappingTitles || [])].filter((title) => typeof title === 'string').map(nameWords).filter((words) => words.length >= 2)
  const inOrder = (words) => { let at = 0; for (const word of words) { at = line.indexOf(word, at); if (at < 0) return false; at++ } return true }
  return titles.some((a) => a.length >= 3 && a.length < line.length && a.every(plain) && inOrder(a) && (() => {
    const extra = line.filter((word) => !a.includes(word))
    return extra.length > 0 && extra.every(plain) &&
      titles.some((b) => b !== a && b.filter((word) => a.includes(word)).length >= 2 && extra.every((word) => b.includes(word)))
  })())
}
