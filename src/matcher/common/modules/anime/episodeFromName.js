/**
 * Episode detection from a release / file name — pure regex, no Anitomy, no WASM.
 *
 * Split out of `anitomyParse.js` so the torrent client can import it. That module
 * loads anitomyscript at the top level, which is far too much to pull into the
 * background window just to answer "which file in this batch is episode 3".
 */
import { isVideoFilePath } from './videoFiles.js'
import { maskLiteralTargetTitles } from './titleOwnedTokens.js'

const ASPECT_RATIO_TECH_RE = /\b(?:360|480|540|576|720|1080|2160)[pi]?\b|\b(?:4K|DVD(?:Rip)?|BD(?:Rip|Remux)?|Blu-?Ray|WEB(?:-?DL|-?Rip)?|HDTV|SD|HD|HEVC|AVC|x26[45]|H\.?26[45]|Hi10P?|10bit|8bit|FLAC|AAC|AC3|Remux|Dual[\s._-]*Audio|Eng(?:Sub|Dub)|Subbed|Dubbed|HIDIVE|CR|NF|AMZN|OAR|AR|Fullscreen|Widescreen|Ratio)\b/i

/**
 * Unpadded `4x3` or `16x9` inside technical brackets/parens (`(4x3 1080p HIDIVE ...)`, `[16x9]`)
 * or directly adjacent to video/source/resolution tags in the same segment is an aspect ratio,
 * never Season 4 Ep 3 / Season 16 Ep 9.
 */
export function isAspectRatioXNotation (text, startIndex, fullLength, rawA, rawB) {
  if (!((rawA === '4' && rawB === '3') || (rawA === '16' && rawB === '9'))) return false
  const before = String(text || '').slice(0, startIndex)
  const after = String(text || '').slice(startIndex + fullLength)
  let paren = 0
  let bracket = 0
  for (let i = 0; i < before.length; i++) {
    const ch = before[i]
    if (ch === '(') paren++
    else if (ch === ')' && paren > 0) paren--
    else if (ch === '[') bracket++
    else if (ch === ']' && bracket > 0) bracket--
  }
  if (paren > 0 || bracket > 0) return true
  const segBefore = before.replace(/^.*(?:[([/\\]|\s[-–—]\s)/, '')
  const segAfter = after.replace(/(?:[([/\\]|\s[-–—]\s).*$/, '')
  return ASPECT_RATIO_TECH_RE.test(`${segBefore} ${segAfter}`)
}

/**
 * Explicit episode marker only — `S01E02`, `01x12`, or ` - 02 `. Deliberately strict: it is
 * better to return null than to read a resolution or a year as an episode.
 * @param {string} sourceTitle
 * @returns {{ season?: number, episode: number } | null}
 */
export function explicitEpisodeFromTitle (sourceTitle) {
  // A leading hexadecimal group tag is not season zero, episode 539.
  const file = String(sourceTitle || '').replace(/(^|[\\/])\s*\[0x[0-9a-f]+\]/gi, '$1 ')
  // Some long-running shows pad episode numbers to four digits. Only an
  // explicit episode anchor admits the extra digit; a bare year or resolution
  // must never become an episode number.
  const paddedSxe = file.match(/(?:^|[^A-Za-z0-9])S(\d{1,2})EP?0(\d{3})(?!\d)/i)
  if (paddedSxe && Number(paddedSxe[2]) > 0) return { season: Number(paddedSxe[1]), episode: Number(paddedSxe[2]) }
  // (Never a decimal's tail: `AC3x3 2.0x4` counts four stereo tracks.)
  const paddedNxn = file.match(/(?:^|[^A-Za-z0-9])(?<!\d[.,])(\d{1,2})x0(\d{3})(?![0-9a-z])/i)
  if (paddedNxn && Number(paddedNxn[2]) > 0) return { season: Number(paddedNxn[1]), episode: Number(paddedNxn[2]) }
  const paddedE = file.match(/(?:^|[\s._-])E(?:P(?:isode)?|pis[oó]dio)?[\s._-]*0(\d{3})(?:v\d+)?(?!\.\d)(?=$|[\s[()._-])/i)
  if (paddedE && Number(paddedE[1]) > 0) return { episode: Number(paddedE[1]) }
  const paddedDashed = file.match(/\s[-–]\s+0(\d{3})(?:v\d+)?(?!\.\d)(?:\s*[([.]|\s*$)/)
  if (paddedDashed && Number(paddedDashed[1]) > 0) return { episode: Number(paddedDashed[1]) }
  const sxe = file.match(/(?:^|[^A-Za-z0-9])S(\d{1,2})EP?(\d{1,3})(?![0-9])/i)
  if (sxe) return { season: Number(sxe[1]), episode: Number(sxe[2]) }
  // Extra-kind season/episode stamp (`Golden Kamuy - ONA1E01.mkv`, `Show - OVA1E02.mkv`).
  const kxe = file.match(/(?:^|[^A-Za-z0-9])(?:ONA|OVA|OAD)(\d{1,2})E(\d{1,3})(?![0-9])/i)
  if (kxe && Number(kxe[2]) > 0) return { episode: Number(kxe[2]) }
  // Death Note-style `01x12` / `1x05` (not codecs like `H.264` / `x264`, nor aspect ratios like `(4x3 1080p)`).
  for (const nxn of file.matchAll(/(?:^|[^A-Za-z0-9])(?<!\d[.,])(\d{1,2})x(\d{1,3})(?![0-9a-z])/gi)) {
    if (isAspectRatioXNotation(file, nxn.index, nxn[0].length, nxn[1], nxn[2])) continue
    return { season: Number(nxn[1]), episode: Number(nxn[2]) }
  }
  const eLong = file.match(/(?:^|[\s._-])E(?:P(?:isode)?|pis[oó]dio)\.?[\s._-]*(?:#\s*)?(\d{1,4})(?!\.\d)(?=$|[\s[()._-])/i)
  if (eLong && Number(eLong[1]) > 0) return { episode: Number(eLong[1]) }
  const eOnly = file.match(/(?:^|[\s._-])E[\s._-]*(\d{1,3})(?!\.\d)(?=$|[\s[()._-])/i)
  if (eOnly) return { episode: Number(eOnly[1]) }
  const dashed = file.match(/\s[-–]\s+(\d{1,3})(?!\.\d)(?:\s*[([.]|\s*$)/)
  if (dashed) return { episode: Number(dashed[1]) }
  return null
}

/**
 * A `SxxExx` anchor plus any episodes chained onto it: `S01E02E03`, `S01E02-E03`,
 * `S01E02-03`. Webrips of two-part shows ship one file per pair, so reading only the
 * first number makes the second episode of every pair invisible — and an unfindable
 * episode is what makes the caller fall back to downloading the entire season.
 */
const SXE_RUN_RE = /(?:^|[^A-Za-z0-9])S(\d{1,2})EP?(\d{1,3})((?:[-._\s+&]*(?:S\d{1,2})?EP?\d{1,3}|[-+&]\d{1,3})*)(?![0-9])/i

/** `01x12` / `01x12-13` style (same season×episode family as Death Note rips). */
const NXN_RUN_RE = /(?:^|[^A-Za-z0-9])(?<!\d[.,])(\d{1,2})x(\d{1,3})((?:[-._\s]*\d{1,3})*)(?![0-9a-z])/i

/** Dashed range with no season marker: `Show - 02-03 [1080p]`. */
const DASHED_RUN_RE = /\s[-–]\s+(\d{1,3})\s*[-–]\s*(\d{1,3})(?!\.\d)(?:\s*[([.]|\s*$)/

/** Dashed equal-width consecutive comma/plus/amp pair: `Show - 01, 02 (1080p)` / `Show - 17+18 [720p]`. */
const DASHED_COMMA_PAIR_RE = /\s[-–]\s+(\d{1,3})(?:,\s*|\s*[+&]\s*)(\d{1,3})(?!\.\d)(?:\s+(?:END|FIN))?(?:\s*[([.]|\s*$)/i

/** Furthest a single file's episode run is believed to reach. */
const MAX_RUN_GAP = 12

/**
 * Every episode a single file covers, ascending.
 *
 * Same rules as {@link explicitEpisodeFromTitle}, but multi-episode files expand to
 * the whole run rather than just the opener. Returns `[]` when nothing parses.
 *
 * @param {string} sourceTitle
 * @returns {number[]}
 */
export function explicitEpisodesFromTitle (sourceTitle) {
  // A leading hexadecimal group tag is not season zero, episode 539.
  const file = String(sourceTitle || '').replace(/(^|[\\/])\s*\[0x[0-9a-f]+\]/gi, '$1 ')
  const run = file.match(SXE_RUN_RE)
  if (run) {
    const baseSeason = Number(run[1])
    const eps = [Number(run[2])]
    for (const m of String(run[3] || '').matchAll(/([-._\s+&]*)(?:S(\d{1,2}))?(?:EP?)?(\d{1,3})/gi)) {
      if (m[2] != null && Number(m[2]) !== baseSeason) break
      const n = Number(m[3])
      // A continuation has to read as the next episode. Without this, `S01E02-720p`
      // hands back episode 720 — the resolution, wearing the range's clothes.
      if (!Number.isFinite(n) || n <= eps[eps.length - 1] || n - eps[eps.length - 1] > MAX_RUN_GAP) break
      if (m[1].includes('-')) {
        for (let episode = eps.at(-1) + 1; episode < n; episode++) eps.push(episode)
      }
      eps.push(n)
    }
    return dedupeEpisodes(eps)
  }
  for (const nxn of file.matchAll(new RegExp(NXN_RUN_RE.source, 'gi'))) {
    if (isAspectRatioXNotation(file, nxn.index, nxn[0].length, nxn[1], nxn[2])) continue
    const eps = [Number(nxn[2])]
    for (const m of String(nxn[3] || '').matchAll(/([-._\s]*)(\d{1,3})/g)) {
      const n = Number(m[2])
      if (!Number.isFinite(n) || n <= eps[eps.length - 1] || n - eps[eps.length - 1] > MAX_RUN_GAP) break
      if (m[1].includes('-')) {
        for (let episode = eps.at(-1) + 1; episode < n; episode++) eps.push(episode)
      }
      eps.push(n)
    }
    return dedupeEpisodes(eps)
  }
  const dashedRun = file.match(DASHED_RUN_RE)
  if (dashedRun) {
    const from = Number(dashedRun[1])
    const to = Number(dashedRun[2])
    // Only a forward, plausible run — `- 01-1080` style noise must not expand.
    if (to > from && to - from <= MAX_RUN_GAP) {
      const eps = []
      for (let n = from; n <= to; n++) eps.push(n)
      return eps
    }
    return [from]
  }
  const commaPair = file.match(DASHED_COMMA_PAIR_RE)
  if (commaPair && commaPair[1].length === commaPair[2].length) {
    const from = Number(commaPair[1])
    const to = Number(commaPair[2])
    if (from >= 1 && to === from + 1) return [from, to]
  }
  const epJoined = file.match(/(?:^|[\s._-])(?:eps?|episodes?)\.?[\s._-]*(\d{1,4})(?:v\d{1,2})?\s*[&+]\s*(?:(?:eps?|e)\.?[\s._-]*)?(\d{1,4})(?:v\d{1,2})?(?=$|[\s[()._-])/i)
  if (epJoined) {
    const from = Number(epJoined[1])
    const to = Number(epJoined[2])
    if (from >= 1 && to > from && to - from <= MAX_RUN_GAP) {
      const eps = []
      for (let n = from; n <= to; n++) eps.push(n)
      return eps
    }
  }
  // R311-5: English `Ep. 2 to 6` / `Ep._17_to_21` joined-episode range.
  const epToRange = file.match(/(?:^|[\s._-])(?:eps?|episodes?)\.?[\s._-]*0*(\d{1,4})[\s._-]+to[\s._-]+0*(\d{1,4})(?=$|[\s[()._-])/i)
  if (epToRange) {
    const from = Number(epToRange[1])
    const to = Number(epToRange[2])
    if (from >= 1 && to > from && to - from <= MAX_RUN_GAP) {
      const eps = []
      for (let n = from; n <= to; n++) eps.push(n)
      return eps
    }
  }
  // R294-2: Japanese paired-episode counter (`第1話・第2話`, `第03話&第04話`, common on U-NEXT/AT-X TV_SHORT rips).
  const jpJoined = file.match(/第\s*0*(\d{1,4})\s*[話话集回]\s*[・･&＆+＋~〜～\-–—]\s*第?\s*0*(\d{1,4})\s*[話话集回]/u)
  if (jpJoined) {
    const from = Number(jpJoined[1])
    const to = Number(jpJoined[2])
    if (from >= 1 && to > from && to - from <= MAX_RUN_GAP) {
      const eps = []
      for (let n = from; n <= to; n++) eps.push(n)
      return eps
    }
  }
  const single = explicitEpisodeFromTitle(file)
  return single ? [single.episode] : []
}

/**
 * @param {number[]} eps
 * @returns {number[]}
 */
function dedupeEpisodes (eps) {
  const out = []
  for (const n of eps) {
    if (!Number.isFinite(n) || n <= 0 || out.includes(n)) continue
    out.push(n)
  }
  return out.sort((a, b) => a - b)
}

/** Disc junk that can look numbered but is never the show. */
const JUNK_EXTRA_RE =
  /(?:^|[\s[(_.-])(?:NCOP|NCED|CM|(?<!AMZN[\s_.-])PV|trailer|preview|menu|creditless|(?<=[-–—]\s)(?:OP|ED)\s+(?:OVA|OAD|Special|SP))(?:\s*[-#]?\s*\d+)?(?:$|[\s\])_.-])/i

/**
 * Content extras (OVA / ONA / Special / season-zero). Skipped when picking ordinary TV
 * episodes; kept — and preferred — when the AniList target is itself an extra.
 */
const CONTENT_EXTRA_TOKEN_RE =
  /(?:^|[\s[(_.-])(?:OVAs?|OADs?|ONAs?|Specials?|Especial(?:es)?|Especiais|SPs?)(?:\s*[-#]?\s*\d+)?(?:$|[\s\])_.-]|(?<=\d)[[(])/i

const JUNK_SAMPLE_RE = /(?:^|[\\/])(?:[^\\/]*\s)?samples?(?:[\\/]|\s*[-_.]\s*\d)/i
const junkExtraCache = new Map()
const contentExtraCache = new Map()
const fileSeasonsCache = new Map()
const episodesCoreCache = new Map()
const FILE_CACHE_MAX = 20000

/**
 * @param {string} sourceTitle
 */
export function isJunkExtraTitle (sourceTitle) {
  const title = String(sourceTitle || '')
  const hit = junkExtraCache.get(title)
  if (hit !== undefined) return hit
  const value = JUNK_EXTRA_RE.test(title) || JUNK_SAMPLE_RE.test(title)
  if (junkExtraCache.size >= FILE_CACHE_MAX) junkExtraCache.clear()
  junkExtraCache.set(title, value)
  return value
}

/**
 * True when the path/name is an OVA, ONA, Special, or TVDB season-zero episode.
 * @param {string} sourceTitle
 */
export function isContentExtraTitle (sourceTitle) {
  const raw = String(sourceTitle || '')
  const hit = contentExtraCache.get(raw)
  if (hit !== undefined) return hit
  let s = raw
  const pathParts = s.split(/[\\/]/)
  if (pathParts.length > 1) {
    // DVD/BD packaging edition labels (`Special Edition`, `Special Collector's Edition`) in the torrent root folder
    // describe the physical release edition, never a content-extra folder or episode.
    pathParts[0] = pathParts[0].replace(/\bspecial(?:\s+collector'?s?)?\s+edition\b/gi, ' ')
    // A root contents list describes a mixed package, not each file's identity.
    // Only a complete season-plus-extras grammar is neutral; unknown qualifiers,
    // nested OVA directories and the basename retain their ordinary extra checks.
    pathParts[0] = pathParts[0].replace(/\(([^()]*)\)|\[([^\[\]]*)\]/g, (match, round, square) => {
      const terms = String(round || square).split('+').map(term => term.trim())
      const season = /^(?:S|Season\s*)0*[1-9]\d?$/i
      const extra = /^(?:OVAs?|OADs?|Specials?|Extras?)$/i
      return terms.length > 1 && terms.some(term => season.test(term)) &&
        terms.every(term => season.test(term) || extra.test(term)) ? ' ' : match
    })
    // Unbracketed lists use the same package convention (`S1 + S2 + OVA +
    // Movie`, `Title (2008) + OVA`, `S1 + S2 + Special EP`). Require a positive
    // season on the actual file, or a folder between the root and the file that
    // is that one season (`Show Season 1/Show - 01.mp4`), before discounting the
    // root's suffix; dedicated extras below it stay explicit, and unknown suffix
    // words do not fit this complete grammar.
    const seasonFolder = pathParts.slice(1, -1).some((segment) => /(?:^|[\s._-])(?:Season[\s._-]*|S)0*[1-9]\d?$/i.test(segment.trim()))
    if (Number(explicitEpisodeFromTitle(pathParts.at(-1))?.season) > 0 || seasonFolder) {
      pathParts[0] = pathParts[0]
        .replace(
          /(?:\s*\+\s*(?:S(?:eason\s*)?0*[1-9]\d?|S00E\d{1,3}(?:\s*[-~]\s*E?\d{1,3})?|OVAs?|OADs?|Specials?(?:\s+EPs?)?|Extras?|Movies?))+(?=\s*(?:\[[^\]]*\]\s*)*$)/i,
          ' '
        )
        .replace(
          /\(\s*\+\s*(?:S00E\d{1,3}(?:\s*[-~]\s*E?\d{1,3})?|OVAs?|OADs?|Specials?(?:\s+EPs?)?|Extras?|Movies?)(?:\s*[,+&]\s*(?:S00E\d{1,3}(?:\s*[-~]\s*E?\d{1,3})?|OVAs?|OADs?|Specials?(?:\s+EPs?)?|Extras?|Movies?))*\s*\)/gi,
          ' '
        )
    }
    s = pathParts.join('/')
  }
  const value = !(!s || isJunkExtraTitle(s)) && (
    CONTENT_EXTRA_TOKEN_RE.test(s) ||
    /\bS00EP?\d{1,3}\b/i.test(s) ||
    /(?:^|[\\/])(?:OVA|OAD|ONAs?|Specials?|Extras?)(?:$|[\\/\s])/i.test(s)
  )
  if (contentExtraCache.size >= FILE_CACHE_MAX) contentExtraCache.clear()
  contentExtraCache.set(raw, value)
  return value
}

/**
 * Common disc extras that can look like numbered episodes.
 * Includes both junk (NCOP/PV) and content extras (OVA/Special), so ordinary TV
 * episode selection continues to ignore them.
 * @param {string} sourceTitle
 */
export function isReleaseExtraTitle (sourceTitle) {
  const s = String(sourceTitle || '')
  return isJunkExtraTitle(s) || isContentExtraTitle(s)
}

/**
 * Season / batch packs often list NCED/NCOP among bonus tracks. Those still hold
 * the show; only a release whose *identity* is the junk extra should be refused.
 * @param {string} sourceTitle
 */
function looksLikeSeriesOrBatchPack (sourceTitle) {
  const s = String(sourceTitle || '')
  if (/\b(?:season|batch|complete|int[eé]grale)\b/i.test(s)) return true
  // S01 / Season 01 — not season-zero specials numbering.
  if (/\bS(?!00)\d{1,2}\b/i.test(s)) return true
  if (/\b\d{1,3}\s*[-~–]\s*\d{1,3}\b/.test(s)) return true
  // "Show + NCED" / "S1 + OVA + NCOP" still implies the series contents.
  if (EXTRAS_LISTED_RE.test(s)) return true
  return false
}

/** "Show 01-12 + NCED + NCOP" — the pack advertises its bonus tracks, it is not one. */
const EXTRAS_LISTED_RE = /\+\s*(?:NC(?:ED|OP)|OVA|ONA|Specials?|Movies?|SPs?)\b/i

/**
 * The junk extra *is* the release: the line ends on it, optionally numbered
 * (`… - NCED 01v2`, `… NCOP 1-3`, `… - Menu`).
 */
const JUNK_EXTRA_TAIL_RE =
  /(?:^|[\s([_.-])(?:NCOP|NCED|CM|PV|trailer|preview|menu|creditless)\s*(\d{1,3}(?:v\d+)?(?:\s*[-~–]\s*\d{1,3})?)?\s*$/i

/**
 * The part of a release line that says what the release *is*, for the dedicated-extra
 * test below.
 *
 * `menu`, `preview` and `trailer` are ordinary English words, so a fansub episode title
 * carries them all the time ("Show - 12 - The Menu of Truth" is episode 12, not a disc
 * menu). Drop that tail the way `stripReleaseNoise` does before asking the question.
 * The leading group tag goes too — `[CM]` names a group. A release that puts the extra
 * in that same slot (`[NCED] Show 01`) loses the veto, which is the safer way to be
 * wrong: it is one ambiguous line against every episode title in the feed.
 *
 * @param {string} sourceTitle
 */
function junkExtraIdentityLine (sourceTitle) {
  return String(sourceTitle || '')
    .replace(/^\s*\[[^\]]*\]/, ' ')
    // "Bakugan Battle Brawlers 03 SUB - Just Do What You Want"
    .replace(/\b\d{1,3}(?:v\d+)?\s+(?:SUB|DUB|RAW)\s*[-–—]\s+.+$/i, ' ')
    // "Show - 03 - Episode Title Here"
    .replace(/\s[-–]\s*\d{1,3}(?:v\d+)?\s*[-–—]\s+.+$/i, ' ')
}

/**
 * Dedicated creditless OP/ED / PV / menu / CM release — not a season pack that
 * merely ships those as extras. `NCED 01` parses as episode 1 and must not
 * satisfy a normal TV target; file selection already refuses the same shapes
 * inside multi-file packs.
 * @param {string} sourceTitle
 */
export function isDedicatedJunkExtraTitle (sourceTitle) {
  const line = junkExtraIdentityLine(sourceTitle)
  if (!isJunkExtraTitle(line)) return false
  if (EXTRAS_LISTED_RE.test(line)) return false
  if (/\b(?:season|batch|complete|int[eé]grale)\b/i.test(line)) return false
  // Ending on the extra beats every other signal: "Show S01 - NCED 01" is a creditless
  // ED, not a season pack, and the season tag says which season it belongs to. Only a
  // *numbered* extra overrides, so "Show 01-12 NCED" — a pack whose last word happens to
  // be the bonus track — still reads as the pack it is.
  const tail = line.replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ').trim()
  const owned = tail.match(JUNK_EXTRA_TAIL_RE)
  if (owned && (owned[1] || !looksLikeSeriesOrBatchPack(line))) return true
  if (looksLikeSeriesOrBatchPack(line)) return false
  return true
}

/**
 * A codec's number read as a free number: `H.264` / `x 265` give the scan below `264` after a delimiter. Only 264/265 right after an
 * H or x are codecs; a plain `One Piece 264.mkv` is episode 264 (the old token list skipped every 264 and 265, and its other
 * entries could never match a 1-3 digit token). @param {string} before the name up to the delimiter @param {string} token
 */
const isCodecNumber = (before, token) => /^26[45]$/.test(token) && /[hx]$/i.test(before)

/**
 * Episode number for one file inside a release, by name.
 *
 * Tries the strict markers first, then a padded trailing number — batch files are
 * routinely `Show_07.mkv` or `Show 07 (BD).mkv`, which carry no dash and no SxxExx.
 * Anything that parses as a resolution, codec or year is refused, and extras
 * (NCOP/PV/menu) never count. Content extras (OVA/Special) are skipped unless
 * `opts.allowContentExtras` is set — used when the AniList target is itself an OVA.
 *
 * @param {string} name file name, with or without path
 * @param {{ allowContentExtras?: boolean }} [opts]
 * @returns {number | null}
 */
export function episodeFromFileName (name, opts = {}) {
  const eps = episodesFromFileName(name, opts)
  return eps.length ? eps[0] : null
}

/**
 * A raw named by its broadcast date and its broadcast count (`[Pandoratv-raws] Doraemon (2005) 2005.04.22 - (2) (EX-CS1 1280x720).mp4`),
 * read through ani.zip (owner's answer of 21 Nov 19:42: "Map it by the proposed rule anyway, for future uploads"; weekend item
 * p5-5-12-doraemon): the bracketed number is the absolute count, and the key is ani.zip's episode of that absolute count aired within
 * three days of the stated date (`target.airDateCounts`). Both must agree. Returns that key; 0 when the name has this shape but no episode
 * of the target matches both (another broadcast: a special, a year-end show), so neither the date's day nor the count is read as an
 * episode; null when the name has no such shape or the target carries no such count.
 * @param {string} name file name, with or without path
 * @param {any} target
 * @returns {number | null}
 */
export function airDateCountEpisode (name, target) {
  const table = target?.airDateCounts
  if (!table) return null
  const base = String(name || '').split(/[\\/]/).pop().replace(/_/g, ' ')
  const m = /(?<!\d)((?:19|20)\d{2})[.\-/](\d{2})[.\-/](\d{2})\s*-\s*\(\s*0*(\d{1,4})\s*\)/.exec(base)
  if (!m) return null
  const stated = Date.parse(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`)
  const entry = table[Number(m[4])]
  if (!entry || !Number.isFinite(stated)) return 0
  const aired = Date.parse(`${entry[1]}T00:00:00Z`)
  return Math.abs(aired - stated) <= 3 * 86400000 ? Number(entry[0]) : 0
}

/**
 * The count a file name marks as its broadcast order (`- 03 (TV 07)`, `Chronological Ep03 Broadcast Ep07`,
 * `Story 03 - Aired 07`), else null. A file numbered in two orders (a DVD or chronological one beside the
 * broadcast) is the broadcast order's episode: catalogs number episodes as they aired. The mark follows a count of
 * the file's own (a bracketed `TV` count) or opens a part of the name (the word, after a dash, bracket or count), and
 * its number is a count: not a resolution (`[On Air 720p]`, `[TV 480]`), an ordinal (`Broadcast 30th`) or a date
 * (`(Aired 01.05.12)`, `[aired 03-05]`); a name's own word is no mark (`Kotobuki Broadcast 1`, `The Day It Aired 2`).
 *
 * @param {string} name file name, with or without path
 * @returns {number | null}
 */
const BROADCAST_COUNT = String.raw`0*(\d{1,3})(?!\d|[.\-/]\d|[pi]\b|(?:st|nd|rd|th)\b)`
// A bracketed `TV` count is one written as an episode number (`(TV 07)`, `(TV Ep7)`), not a label (`(TV 2)`).
const BROADCAST_TV_RE = new RegExp(String.raw`[([]\s*TV\s*(?:(?:ep(?:isode)?\.?|#)\s*${BROADCAST_COUNT}|(?!0*(?:240|360|480|540|576|720)\b)(?=\d{2})${BROADCAST_COUNT})\s*[)\]]`, 'i')
const BROADCAST_WORD_RE = new RegExp(String.raw`(?<=(?:^|[([\-–—]|\d)\s*)(?:broadcast(?:\s+order)?|aired|on\s?air)\s*(?:ep(?:isode)?\.?\s*|#)?${BROADCAST_COUNT}`, 'i')
const BROADCAST_QUICK_RE = /(?:tv|broadcast|air)/i

export function broadcastOrderEpisode (name) {
  const base = String(name || '').split(/[\\/]/).pop().replace(/_/g, ' ')
  if (!BROADCAST_QUICK_RE.test(base)) return null
  const tv = BROADCAST_TV_RE.exec(base)
  const word = BROADCAST_WORD_RE.exec(base)
  const m = tv && /\d/.test(base.slice(0, tv.index).replace(/^(?:\s*\[[^\]]*\])+/, '')) ? tv : word
  const n = m ? Number(m[1] || m[2]) : 0
  return n > 0 ? n : null
}

/**
 * A name stating a long single entry's key by its TVDB slot (`target.tvdbSlot`, grabTarget.js: Inuyasha's key 41 is `S02E14`), with that
 * slot written as the key in the season the target is asked under (`Inuyasha.S01E41.1080p...`), so every reading of the name reads the key.
 * Only the slot's own season and episode, once, not as one end of a run (`S02E14-E15`, `S02E14-15`); any other name unchanged.
 * @param {string} name
 * @param {any} target
 * @returns {string}
 */
export function tvdbSlotRenamed (name, target) {
  const text = String(name ?? '')
  const slot = target?.tvdbSlot
  const key = Number(target?.nextEpisode)
  if (!slot || !(Number(slot.season) >= 2) || !(Number(slot.episode) >= 1) || !Number.isInteger(key) || key < 1) return text
  const cut = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\')) + 1
  const dir = text.slice(0, cut), base = text.slice(cut)
  const slotAt = new RegExp(String.raw`(^|[^A-Za-z0-9])S0*${Number(slot.season)}([ ._-]?)E0*${Number(slot.episode)}(?![0-9]|[ ._]*[-~&+][ ._]*E?\d)`, 'gi')
  if ([...base.matchAll(slotAt)].length !== 1 || /(?:^|[^A-Za-z0-9])S\d{1,2}[ ._-]?E\d/i.test(dir)) return text
  const season = Number(target?.seasonHint) >= 1 ? Number(target.seasonHint) : 1
  // The folders it sits in, where they state the slot's season (`Season 2/`, `[Judas] SKET Dance - S2/`), are read in that season too.
  return tvdbSeasonRenamed(dir, target) + base.replace(slotAt, (_, lead, sep) => `${lead}S${String(season).padStart(2, '0')}${sep}E${String(key).padStart(2, '0')}`)
}

/**
 * A pack name or folder stating only the TVDB season of a long single entry's key (`target.tvdbSlot`: `Inuyasha.S02.1080p.NF.WEB-DL...`
 * for key 41, TVDB's `S02E14`), with that season written as the one the target is asked under, so the name is read as holding the key;
 * its files still prove it one by one (`tvdbSlotRenamed`). A name stating an episode, or another season, unchanged.
 * @param {string} name
 * @param {any} target
 * @returns {string}
 */
export function tvdbSeasonRenamed (name, target) {
  const text = String(name ?? '')
  const slot = target?.tvdbSlot
  if (!slot || !(Number(slot.season) >= 2) || /(?:^|[^A-Za-z0-9])S\d{1,2}[ ._-]?E\d/i.test(text)) return text
  const season = Number(target?.seasonHint) >= 1 ? Number(target.seasonHint) : 1
  const label = new RegExp(String.raw`(^|[^A-Za-z0-9])(S|Season[ ._]?)0*${Number(slot.season)}(?![0-9]|[ ._]*[-~&+,][ ._]*(?:S|Season)?[ ._]?\d)`, 'gi')
  return text.replace(label, (_, lead, word) => `${lead}${word}${/^s$/i.test(word) ? String(season).padStart(2, '0') : season}`)
}

function episodesCoreFromFileName (base, full, allowContentExtras) {
  const key = allowContentExtras ? `1\u0000${full}` : `0\u0000${base}`
  const hit = episodesCoreCache.get(key)
  if (hit !== undefined) return hit.slice()
  const result = computeEpisodesCore(base, full, allowContentExtras)
  if (episodesCoreCache.size >= FILE_CACHE_MAX) episodesCoreCache.clear()
  episodesCoreCache.set(key, result)
  return result.slice()
}

function computeEpisodesCore (base, full, allowContentExtras) {
  const aired = broadcastOrderEpisode(base)
  if (aired) return [aired]

  // Directory episode ranges describe a batch. Only the basename can say which
  // episode these bytes contain; a root's E01 must not override a file's E07.
  const explicit = explicitEpisodesFromTitle(base)
  if (explicit.length) return explicit

  // A numbered subtitle begins with its episode. Numbers inside the subtitle
  // ("167 - 100 Against 1") must not replace that lead during the loose scan.
  const subtitleBase = base.replace(/^\s*\[[^\]]+\]\s*/, '')
  const episodeSubtitle = subtitleBase.match(
    /\s[-–—]\s(\d{1,3})(?:v\d+)?\s+[-–—]\s+.+\.(?:mkv|mp4|m4v|avi|mov|webm|m2ts|mts|ts|wmv|ogv)$/i
  ) || subtitleBase.match(
    /^(\d{1,3})(?:v\d+)?\s+[-–—]\s+.+\.(?:mkv|mp4|m4v|avi|mov|webm|m2ts|mts|ts|wmv|ogv)$/i
  )
  if (episodeSubtitle && Number(episodeSubtitle[1]) > 0) return [Number(episodeSubtitle[1])]

  // Scene OVA naming: `Wolfs.Rain.Ova. E29.Multi.mkv` — the number sits after the
  // OVA token with no SxxExx / dashed form.
  if (allowContentExtras) {
    // The count may also be glued to its kind word (`- OVA1`, `- SP01`, `_-_Special1[CRC]`, `S01OVA02-Title`); `SP` is
    // the specials' short form. A resolution right after the word (`OVA 720p`) is no count: the number must end there.
    const afterOva = base.match(/(?:^|[^A-Za-z0-9]|S\d{1,2})(?:OVAs?|OADs?|Specials?|Especial(?:es)?|Especiais|SPs?)(?:[.\s_-]*E?|(?=\d))(\d{1,3})(?:v\d+)?(?![0-9A-Za-z])/i)
    if (afterOva) {
      const n = Number(afterOva[1])
      if (Number.isFinite(n) && n > 0) return [n]
    }
    // Season-tagged single OVA: `Mob Psycho 100 S2 OVA.mkv`. Without this, the bare
    // scan latches onto the franchise number (100) and cannot tell S2 OVA from S00E01
    // when both sit in the same parent pack.
    const seasonOva = base.match(/\bS(\d{1,2})\s*OVAs?\b/i) || full.match(/\bS(\d{1,2})\s*OVAs?\b/i)
    if (seasonOva) {
      const n = Number(seasonOva[1])
      if (Number.isFinite(n) && n > 0) return [n]
    }
  }

  // Drop the extension and every bracketed tag before looking for a bare number, so
  // `[1080p]` / `(BD 10bit)` cannot supply one.
  //
  // A trailing `.EP3` / `.EP03` is shaped exactly like an extension, so a torrent named
  // `Show.Name.EP3` — no container suffix, nothing after the episode — had its episode
  // eaten here and reached the `EP` pass below as a bare `Show.Name`. Anything followed by
  // a real extension (`Show.Name.EP3.mkv`) was never affected, which is what made this look
  // like a delimiter problem rather than an over-eager strip.
  const stem = base
    .replace(/\.(?!EP\d{1,3}$)[a-z0-9]{2,4}$/i, '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    // A frame rate (`143.8561fps`) counts no episode.
    .replace(/\b\d{2,3}(?:\.\d+)?fps\b/gi, ' ')
    // Nor does a bit depth outside brackets (`ODDTAXI - 01 v2 [720p] 10-bit`): the scan below takes the last free number.
    .replace(/(?:^|(?<=[\s._-]))(?:8|10|12)[\s._-]?bits?(?![0-9A-Za-z])/gi, ' ')
    // Nor does an audio track's channel layout (`x265.Opus5.1`, `FLAC2.0`, `DDP 5.1`): its tail would read as episode 1 in every file.
    .replace(/(?:aac|flac|opus|e?-?ac-?3|ddp?|dd\+|dts(?:-?hd)?(?:[\s._-]?ma)?|truehd|l?pcm)[\s._-]?[1-9][.,][01](?![0-9])/gi, ' ')

  // `EP03` / `Ep3` glued to the number: the bare scan below needs a delimiter on both
  // sides, so `FLCL.EP3(...)` and `Brotherhood - Ep01 [...]` parse as nothing at all.
  // Only the `EP` spelling is safe to accept unspaced — a bare `E` would swallow the
  // `E` in codec tags (`E-AC-3`), and `S01E03` is already handled by the explicit pass.
  const epPrefix = stem.match(/(?:^|[\s._-])EP\s*(\d{1,3})(?=$|[\s._-]|[a-z])/i)
  if (epPrefix) {
    const n = Number(epPrefix[1])
    if (Number.isFinite(n) && n > 0) return [n]
  }
  // A scene file's `E01` between dots (`Show.E01.1080p.BluRay`), two or three digits standing alone, and the Japanese
  // episode counter (`第01話`, `第3回`) state the episode as plainly; so do the Chinese ones (`唯我独神第01话`, `山河社稷图 第2话`,
  // `第18集`; round 24: dmhy/Mikan files). A season counter (`第2季`, `第二季`) is no episode.
  const labelled = stem.match(/(?:^|[\s._-])E(\d{2,3})(?=$|[\s._-])/i) ||
    base.normalize('NFKC').match(/第\s*(\d{1,3})\s*[話话回集]/) ||
    (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(base) ? base.normalize('NFKC').match(/(?:^|[\s\u3000._\-】」』》])0*(\d{1,3})\s*[話话](?=$|[\s\u3000._\-「『([（【])/u) : null) ||
    stem.match(/(?:^|[\s\u3000._\-】」』》])(?:#|＃)\s*0*(\d{1,3})(?:v\d+)?\s*$/)
  if (labelled) {
    const n = Number(labelled[1])
    if (Number.isFinite(n) && n > 0) return [n]
  }

  // A `v2` / `v3` revision suffix binds straight onto the episode number (`- 001v2 [BD]`),
  // and the delimiter the scan wants is on the far side of it. Whole BD packs are released
  // that way — every early file in the `[sam] Hunter x Hunter (2011)` season pack is
  // `NNNv2` — and each one parsed as no episode at all, so the pack matched the show,
  // selected nothing, and fell back to downloading all 28 files to watch one.
  // Only `v` + digit is allowed through; `1080p` and `x264` must stay unparsed.
  let found = null
  for (const m of stem.matchAll(/(?:^|[\s._-])(\d{1,3})(?=v\d|$|[\s._-])/g)) {
    const token = m[1]
    if (isCodecNumber(stem.slice(0, m.index), token)) continue
    const n = Number(token)
    if (!Number.isFinite(n) || n <= 0) continue
    // Later wins: `Show 2 - 07` is season 2 episode 7, and the episode is the tail.
    found = n
  }
  if (found != null) return [found]
  // R219-1: Dashed episode number with a physical source tag glued onto it (`_-_01DVD[Group][CRC].avi`).
  const dashedSource = stem.match(/[\s._][-–—][\s._]+0*(\d{1,3})(?:DVD|BD)(?=$|[\s._-])/)
  if (dashedSource && Number(dashedSource[1]) > 0) return [Number(dashedSource[1])]
  // A count after a number sign (`Puchimas! #01 - The Small Characters`, `Mahoyome #1`, `とらいあんぐるハート ＃1`), where nothing else states one: an episode
  // title's `#1` after a plain number (`Show - 05 - We're #1`) never gets here.
  const numbered = stem.match(/(?:^|[\s\u3000._\-】」』》])(?:#|＃)\s*0*(\d{1,3})(?:v\d+)?(?=$|[\s\u3000._\-([（【])/)
  if (numbered && Number(numbered[1]) > 0) return [Number(numbered[1])]
  const bracketed = bracketedEpisode(base)
  return bracketed == null ? [] : [bracketed]
}

/**
 * Every episode one file covers, ascending — `[]` when the name yields nothing.
 *
 * The multi-episode counterpart of {@link episodeFromFileName}, which stays
 * single-valued for callers that only need "where does this file start".
 *
 * @param {string} name file name, with or without path
 * @param {{ allowContentExtras?: boolean }} [opts]
 * @returns {number[]}
 */
export function episodesFromFileName (name, opts = {}) {
  const full = tvdbSlotRenamed(String(name || ''), opts.target)
  const base = full.split(/[\\/]/).pop() || ''
  if (!base) return []
  const maskedBase = opts.target ? maskLiteralTargetTitles(base, opts.target) : base
  const maskedFull = opts.target ? full.split(/[\\/]/).map(segment => maskLiteralTargetTitles(segment, opts.target)).join('/') : full
  if (isJunkExtraTitle(maskedBase) || isJunkExtraTitle(maskedFull)) return []
  if (!opts.allowContentExtras) {
    let contentIdentity = String(opts.target?.format || '').toUpperCase() === 'TV' ? maskedFull : full
    if (String(opts.target?.format || '').toUpperCase() === 'TV' && isContentExtraTitle(contentIdentity)) {
      const colonHeads = [opts.target?.title, opts.target?.english]
        .filter((t) => typeof t === 'string' && /[:：]/.test(t))
        .map((t) => t.split(/\s*[:：]\s*/)[0].trim())
        .filter((h) => h.length >= 8 && isContentExtraTitle(h))
      if (colonHeads.length) {
        contentIdentity = contentIdentity.split(/[\\/]/).map((segment) => {
          let masked = segment
          for (const head of colonHeads) {
            const words = head.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            if (words.length >= 2) masked = masked.replace(new RegExp(`(?<![A-Za-z0-9])${words.join('[\\s._-]+')}(?![A-Za-z0-9])`, 'gi'), ' ')
          }
          return masked
        }).join('/')
      }
    }
    if (isContentExtraTitle(contentIdentity)) return []
  }
  const counted = airDateCountEpisode(base, opts.target)
  if (counted != null) return counted ? [counted] : []
  const core = episodesCoreFromFileName(base, full, !!opts.allowContentExtras)
  if (opts.target && core.length === 1) {
    const br = bracketedEpisode(base)
    if (br != null && br !== core[0]) {
      const maskedCore = episodesCoreFromFileName(maskedBase, maskedFull, !!opts.allowContentExtras)
      if (maskedCore.length === 1 && maskedCore[0] === br) return [br]
    }
  }
  return core
}

/** Bare bracketed numbers that are resolutions written without their `p` (`[720]`), never episodes. */
const BRACKET_RESOLUTION = /^(?:240|360|480|540|576|720)$/

/**
 * The episode a file states only inside a bracket, once every unbracketed reading came up empty:
 * `[Group]_Show_[01].avi`, `[SoftSubs][EP01][314.38 MB][CRC].mp4`, or the in-season count paired
 * with the series count (`[S2][01_14]`: season two's first, the series' fourteenth). Exactly one
 * bracket may say it; two (`[01][02]`) say nothing. Sizes, CRCs, years, versions, bit depths and
 * resolutions never match: the bracket holds the count alone (or its label), 1-3 digits wide.
 *
 * @param {string} base file name without directories
 * @returns {number | null}
 */
function bracketedEpisode (base) {
  const stem = String(base || '').replace(/\.[a-z0-9]{2,4}$/i, '')
  const found = []
  for (const m of stem.matchAll(/\[([^\]]*)\]/g)) {
    const inner = m[1].trim()
    const labelled = /^(?:EP?|Episode)[\s._-]*0*(\d{1,3})(?:v\d+)?$/i.exec(inner)
    const bare = /^0*(\d{1,3})(?:v\d+)?$/.exec(inner)
    const paired = /^0*(\d{1,3})_0*(\d{1,3})$/.exec(inner)
    if (labelled) found.push(Number(labelled[1]))
    else if (bare && !BRACKET_RESOLUTION.test(bare[1])) found.push(Number(bare[1]))
    else if (paired && Number(paired[2]) > Number(paired[1])) found.push(Number(paired[1]))
  }
  return found.length === 1 && found[0] > 0 ? found[0] : null
}

/**
 * Prefer main-series files over season-zero / OVA siblings when both match the
 * same episode number (S00E01 and S01E01 both parse as 1).
 * @param {string[]} list
 * @param {number[]} hits
 */
function preferMainOverExtras (list, hits) {
  if (hits.length < 2) return hits
  const main = hits.filter((i) => !isContentExtraTitle(list[i]))
  return main.length ? main : hits
}

/**
 * File indexes for an OVA / Special AniList target inside a parent-series pack.
 *
 * Restricts the search to content-extra files so S01E01 is never taken for an OVA
 * ep1. When extras are numbered but none match the wanted list (absolute OVA
 * numbering with no ani.zip map), every content-extra file is selected — short
 * OVA runs are a few hundred MB, and downloading the whole season pack instead is
 * far worse.
 *
 * `extrasKind: 'mini'` further prefers mini / S00 / Specials files and drops
 * franchise OVA featurettes (REIGEN, S2 OVA) that share the same parent pack.
 *
 * @param {string[]} list
 * @param {Set<number>} wanted
 * @param {{ extrasKind?: string | null }} [opts]
 * @returns {number[]}
 */
function wantedExtrasFileIndexes (list, wanted, opts = {}) {
  /** @type {{ i: number, ep: number | null }[]} */
  const extras = []
  for (let i = 0; i < list.length; i++) {
    const name = list[i]
    if (!isVideoFilePath(name)) continue
    const maskedName = opts.target ? String(name).split(/[\\/]/).map(segment => maskLiteralTargetTitles(segment, opts.target)).join('/') : name
    if (isJunkExtraTitle(maskedName)) continue
    if (!isContentExtraTitle(name)) continue
    extras.push({ i, ep: episodeFromFileName(name, { allowContentExtras: true, target: opts.target }) })
  }
  if (!extras.length) {
    // Pack claims "+ OVA" but files are untagged — fall back to ordinary matching
    // with content extras allowed so a lone `Show OVA.mkv` still resolves.
    return matchWantedEpisodes(list, wanted, { allowContentExtras: true, target: opts.target, seasonHint: opts.seasonHint })
  }

  let pool = extras
  if (opts.extrasKind === 'mini') {
    const miniLike = (n) => /\bminis?\b/i.test(n) || /ミニ/.test(n)
    const specialsLike = (n) =>
      /\bS00E\d{1,3}\b/i.test(n) ||
      /[\\/]Specials?(?:[\\/]|$)/i.test(n) ||
      /\bSpecials?\b/i.test(n)
    const ovaFeaturette = (n) =>
      /\bREIGEN\b/i.test(n) ||
      /\bS2\s*OVA\b/i.test(n) ||
      /[\\/]OVA(?:[\\/]|$)/i.test(n)
    const named = extras.filter((e) => miniLike(list[e.i]))
    const specials = extras.filter((e) => specialsLike(list[e.i]) && !ovaFeaturette(list[e.i]))
    if (named.length) pool = named
    else if (specials.length) pool = specials
    else pool = extras.filter((e) => !ovaFeaturette(list[e.i]))
    if (!pool.length) return []
  }

  const hits = pool.filter((e) => e.ep != null && wanted.has(e.ep)).map((e) => e.i)
  if (hits.length) return hits

  // No episode overlap (Wolf's Rain OVA E27–E30 vs wanted [1]): take the extras.
  return pool.map((e) => e.i)
}

const matchIndexCache = new WeakMap()

function sameStringArray (a, b) {
  if (a === b) return true
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

function sameTargetForMatch (kept, target) {
  if (kept === null) return !target
  if (!target || kept.format !== target.format || kept.mappedSeason !== target.mappedSeason ||
    kept.mappedEpisode !== target.mappedEpisode || kept.nextEpisode !== target.nextEpisode ||
    kept.seasonHint !== target.seasonHint ||
    kept.tvdbSlotSeason !== (target.tvdbSlot?.season ?? null) ||
    kept.tvdbSlotEpisode !== (target.tvdbSlot?.episode ?? null) ||
    kept.airDateCounts !== target.airDateCounts || kept.displayTitle !== target.displayTitle ||
    kept.title !== target.title || kept.english !== target.english) return false
  return sameStringArray(kept.rawSearchTitles, Array.isArray(target.rawSearchTitles) ? target.rawSearchTitles : null) &&
    sameStringArray(kept.nativeTitles, Array.isArray(target.nativeTitles) ? target.nativeTitles : null)
}

function snapshotTargetForMatch (target) {
  if (!target || typeof target !== 'object') return null
  return {
    format: target.format,
    mappedSeason: target.mappedSeason,
    mappedEpisode: target.mappedEpisode,
    nextEpisode: target.nextEpisode,
    seasonHint: target.seasonHint,
    tvdbSlotSeason: target.tvdbSlot?.season ?? null,
    tvdbSlotEpisode: target.tvdbSlot?.episode ?? null,
    airDateCounts: target.airDateCounts,
    displayTitle: target.displayTitle,
    title: target.title,
    english: target.english,
    rawSearchTitles: Array.isArray(target.rawSearchTitles) ? target.rawSearchTitles.slice() : null,
    nativeTitles: Array.isArray(target.nativeTitles) ? target.nativeTitles.slice() : null
  }
}

/**
 * @param {string[]} list
 * @param {Set<number>} wanted
 * @param {{ allowContentExtras?: boolean }} [opts]
 */
function matchWantedEpisodes (list, wanted, opts = {}) {
  const wantedSeason = Number(opts?.seasonHint)
  const hasWantedSeason = Number.isFinite(wantedSeason) && wantedSeason > 0
  // `Show S01E13` for a later season's key TVDB numbers S01E13 (season 1 numbered on), or a streamer's season 1 of a run TVDB
  // files on in a later season (`BLEACH Thousand-Year Blood War S01E37`, TVDB S17E37): that key, when no file states the
  // wanted season. The verifier still proves the file.
  const absolute = Number(opts?.target?.mappedSeason) >= 1 ? Number(opts?.target?.mappedEpisode) : NaN
  const continuous = hasWantedSeason && wantedSeason > 1 && absolute > 1 && absolute !== Number(opts?.target?.nextEpisode)

  // Huge packs (hundreds/thousands of files) are queried repeatedly for each alternative episode number against the
  // same path list and target (deliveryPlan.js). Build an episode->indexes map once per validated (list, season, target).
  if (list.length >= 32) {
    let listEntry = matchIndexCache.get(list)
    if (!listEntry || !sameStringArray(listEntry.snap, list)) {
      listEntry = { snap: list.slice(), byKey: new Map() }
      matchIndexCache.set(list, listEntry)
    }
    const cacheKey = `${hasWantedSeason ? wantedSeason : 0}|${opts.allowContentExtras ? 1 : 0}|${continuous ? absolute : 0}`
    let built = listEntry.byKey.get(cacheKey)
    if (!built || !sameTargetForMatch(built.targetSnap, opts.target)) {
      const byEpisode = new Map()
      const seasonOneHits = []
      let anyParsed = false
      for (let i = 0; i < list.length; i++) {
        if (!isVideoFilePath(list[i])) continue
        // A file stating the key's TVDB slot (`tvdbSlotRenamed`) is read in the season the target is asked under.
        const seasonPath = tvdbSlotRenamed(list[i], opts?.target)
        const seasonOne = continuous && !fileCanBelongToSeason(seasonPath, wantedSeason) && fileCanBelongToSeason(seasonPath, 1)
        if (hasWantedSeason && !seasonOne && !fileCanBelongToSeason(seasonPath, wantedSeason)) continue
        const eps = episodesFromFileName(list[i], opts)
        if (!eps.length) continue
        anyParsed = true
        if (seasonOne) {
          if (eps.length === 1 && eps[0] === absolute) seasonOneHits.push(i)
        } else {
          for (const ep of eps) {
            let bucket = byEpisode.get(ep)
            if (!bucket) { bucket = []; byEpisode.set(ep, bucket) }
            bucket.push(i)
          }
        }
      }
      built = { targetSnap: snapshotTargetForMatch(opts.target), byEpisode, seasonOneHits, anyParsed }
      if (listEntry.byKey.size >= 16) listEntry.byKey.clear()
      listEntry.byKey.set(cacheKey, built)
    }
    if (!built.anyParsed) return []
    /** @type {number[]} */
    let hits = []
    if (wanted.size === 1) {
      const [ep] = wanted
      const bucket = built.byEpisode.get(ep)
      if (bucket) hits = bucket.slice()
    } else {
      const seen = new Set()
      for (const ep of wanted) {
        const bucket = built.byEpisode.get(ep)
        if (bucket) for (const idx of bucket) seen.add(idx)
      }
      if (seen.size) hits = [...seen].sort((a, b) => a - b)
    }
    if (!hits.length) hits.push(...built.seasonOneHits)
    if (!hits.length) return []
    return preferMainOverExtras(list, hits)
  }

  /** @type {number[]} */
  const hits = []
  let anyParsed = false
  /** @type {number[]} */
  const seasonOneHits = []
  for (let i = 0; i < list.length; i++) {
    if (!isVideoFilePath(list[i])) continue
    // A file stating the key's TVDB slot (`tvdbSlotRenamed`) is read in the season the target is asked under.
    const seasonPath = tvdbSlotRenamed(list[i], opts?.target)
    const seasonOne = continuous && !fileCanBelongToSeason(seasonPath, wantedSeason) && fileCanBelongToSeason(seasonPath, 1)
    if (hasWantedSeason && !seasonOne && !fileCanBelongToSeason(seasonPath, wantedSeason)) continue
    // Multi-episode files (`S01E02E03`) must match on any episode they carry, not just
    // the one they open with, or the second of every pair looks absent and the caller
    // falls back to taking the entire pack.
    const eps = episodesFromFileName(list[i], opts)
    if (!eps.length) continue
    anyParsed = true
    if (seasonOne) { if (eps.length === 1 && eps[0] === absolute) seasonOneHits.push(i) } else if (eps.some((ep) => wanted.has(ep))) hits.push(i)
  }
  if (!hits.length) hits.push(...seasonOneHits)
  if (!anyParsed || !hits.length) return []
  return preferMainOverExtras(list, hits)
}

/** Normalize complete ordinal-season labels only; bare ordinal title words stay literal. */
export function normalizeOrdinalSeasonLabels (source) {
  const ordinals = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']
  // Consume the complete label before reading an episode delimiter: in
  // `Second Season_-_01`, the 01 belongs to the episode, not to "Season".
  // An ordinal by itself (e.g. "Second Wind") remains part of the title.
  return String(source || '').replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d{1,2}(?:st|nd|rd|th))[\s._-]+season(?=$|[^A-Za-z0-9])/gi,
    (_label, ordinal) => ` S${/^\d/.test(ordinal) ? parseInt(ordinal, 10) : ordinals.indexOf(ordinal.toLowerCase()) + 1} `)
}

function fileSeasonsOf (source) {
  const key = String(source || '')
  const hit = fileSeasonsCache.get(key)
  if (hit !== undefined) return hit
  const seasons = new Set()
  const text = normalizeOrdinalSeasonLabels(key)
  for (const match of text.matchAll(/(?:^|[^A-Za-z0-9])S0*([1-9]\d?)(?:EP?\d{1,3}|\b)/gi)) {
    const season = Number(match[1])
    if (Number.isFinite(season) && season > 0) seasons.add(season)
  }
  for (const match of text.matchAll(/(?:^|[^A-Za-z0-9])(?:season|s)[\s._-]*0*([1-9]\d?)(?!\d)/gi)) {
    const season = Number(match[1])
    if (Number.isFinite(season) && season > 0) seasons.add(season)
  }
  // `02x01` is less common but just as explicit as `S02E01`.
  for (const match of text.matchAll(/(?:^|[^A-Za-z0-9])(?<!\d[.,])0*([1-9]\d?)x0*\d{1,3}(?!\d)/gi)) {
    const season = Number(match[1])
    if (Number.isFinite(season) && season > 0) seasons.add(season)
  }
  const value = seasons.size ? seasons : null
  if (fileSeasonsCache.size >= FILE_CACHE_MAX) fileSeasonsCache.clear()
  fileSeasonsCache.set(key, value)
  return value
}

/**
 * Positive season labels in a file path are a veto, not an inference.  A plain `- 01.mkv`
 * may be the requested season when the torrent contains only that season, but an explicit
 * `S03E01` must not be selected for a Season 2 target merely because both files say episode
 * one.  Keep every label in a compound root (`S01 + S02/Season 02/01.mkv`) so a later,
 * path-specific season can still admit the file; an ambiguous compound path is left for the
 * stricter manifest verifier rather than silently assigned here.
 *
 * @param {string} source
 * @param {number} wantedSeason
 */
function fileCanBelongToSeason (source, wantedSeason) {
  const seasons = fileSeasonsOf(source)
  return seasons == null || seasons.has(wantedSeason)
}

/**
 * Which files in a release cover the wanted episodes.
 *
 * Returns indexes into `names`. Empty means "no opinion" — callers must treat that as
 * take-everything rather than take-nothing, because a pack whose names we cannot read
 * is still a legitimate download.
 *
 * @param {string[]} names
 * @param {Array<number | string>} episodes wanted episode numbers
 * @param {{ extrasTarget?: boolean, extrasKind?: string | null, seasonHint?: number | null }} [opts]
 *   `seasonHint` rejects explicitly-labelled other-season files for ordinary TV targets;
 *   it is deliberately ignored for OVA/Special parent-pack lookup because `S00E01` is an
 *   extra numbering namespace, not the parent's Season 0.
 * @returns {number[]}
 */
export function wantedEpisodeFileIndexes (names, episodes, opts = {}) {
  const list = Array.isArray(names) ? names : []
  const wanted = new Set(
    // Episode 0 is an episode (a prologue, a `- 00`); a missing one is not, so null and ''
    // are dropped before `Number` can turn them into 0.
    (episodes || []).filter((e) => e != null && e !== '').map((e) => Number(e)).filter((n) => Number.isFinite(n) && n >= 0)
  )
  if (!wanted.size || !list.length) return []

  if (opts.extrasTarget) {
    return wantedExtrasFileIndexes(list, wanted, { extrasKind: opts.extrasKind || null })
  }
  return matchWantedEpisodes(list, wanted, { seasonHint: opts.seasonHint, target: opts.target })
}
