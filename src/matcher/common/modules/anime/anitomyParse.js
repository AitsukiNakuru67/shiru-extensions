/**
 * Shared Anitomy parse + Shiru corrections (extracted for AutoGrab + torrent UI parity).
 * Prefer importing this instead of duplicating season/year fixes.
 */
import _anitomyscript from 'anitomyscript'
import { applyInferredReleaseGroup } from './anitomyGroup.js'
import { explicitEpisodeFromTitle } from './episodeFromName.js'

export {
  applyInferredReleaseGroup,
  inferUnbracketedReleaseGroup,
  isWeakReleaseGroup
} from './anitomyGroup.js'

function addAnimeType (obj, type) {
  if (!obj.anime_type) {
    obj.anime_type = type
  } else if (Array.isArray(obj.anime_type)) {
    if (!obj.anime_type.includes(type)) obj.anime_type.push(type)
  } else if (obj.anime_type !== type) {
    obj.anime_type = [obj.anime_type, type]
  }
}

/**
 * The one in-flight cold call that owns WASM initialisation.
 *
 * `anitomyscript` boots its Emscripten module lazily behind a bare `let anitomyModule`, with
 * no guard for a second caller arriving while the first is still awaiting `AnitomyNative()`.
 * Nothing in this app calls the parser one at a time — `cascadeSearch` fans out over host
 * rows, AutoGrab runs several targets at once — so on a cold start *every* concurrent caller
 * sees the module still unset and instantiates a WASM heap of its own. Measured here: 300
 * concurrent titles booted enough copies to trip Node's 10-listener warning, took 5,946ms
 * against 599ms sequential, and doubled RSS.
 *
 * The parse *results* were byte-identical either way (27,295 corpus titles, forward vs
 * reverse vs all-concurrent), so this is not a correctness fix — it is what makes the cost
 * of a parse independent of how many other parses happen to be in flight, which is the
 * property the `.local/scripts` benches need to be comparable run to run.
 *
 * Only the first call waits. Once the module is warm every caller goes straight through, so
 * this adds no serialisation to the steady state.
 *
 * @type {Promise<void> | null}
 */
let anitomyWarmup = null

/**
 * @param {any[]} args
 * @returns {Promise<any>}
 */
async function callAnitomy (args) {
  if (anitomyWarmup) {
    await anitomyWarmup
    return _anitomyscript(...args)
  }
  const pending = _anitomyscript(...args)
  // Keep the settle signal, never the settled value. The first caller through here is
  // whatever ran first, and callers pass arrays — the extensions handler hands over a whole
  // result page at once — so holding `pending` itself would pin that page's parse objects
  // for the life of the process. Both handlers return undefined, which also means awaiting
  // this can never reject and no caller needs to guard it.
  anitomyWarmup = pending.then(() => {}, () => {})
  try {
    return await pending
  } catch (e) {
    // Boot failed, so the module is still unset: release ownership so the next call retries.
    anitomyWarmup = null
    throw e
  }
}

/**
 * @param  {...any} args
 * @returns {Promise<import('anitomyscript').AnitomyResult[]>}
 */
export async function anitomyscript (...args) {
  // A bracket holding only an episode run with its kind word glued on, `[386-412TV]` (DBD-Raws' BD boxes), is read by Anitomy as the
  // show's name with no episode, so the box ranked as the whole series. Anitomy reads the same run with the word in its own bracket.
  // A season and part run together (`Record of Ragnarok S02P02`, `Last Hope S01P1`) is read as part of the show's name; spelled apart
  // (`S02 Part 2`) Anitomy reads the season.
  const unglue = (s) => typeof s === 'string' ? s.replace(/\[(\d{1,4}\s*[-~]\s*\d{1,4})TV((?:\s[^\]]*)?)\]/g, '[$1][TV$2]')
    .replace(/(^|[^A-Za-z0-9])S(\d{1,2})P(\d{1,2})(?![A-Za-z0-9])/g, (m, lead, season, part) => `${lead}S${season} Part ${Number(part)}`) : s
  const res = await callAnitomy(Array.isArray(args[0]) ? [args[0].map(unglue), ...args.slice(1)] : [unglue(args[0]), ...args.slice(1)])
  const parseObjs = Array.isArray(res) ? res : [res]
  const inputs = Array.isArray(args[0]) ? args[0] : [args[0]]

  for (let i = 0; i < parseObjs.length; i++) {
    const obj = parseObjs[i]
    obj.anime_title ??= ''
    batchDashRange(obj, inputs[i] || obj.file_name || '')
    preferClosingEpisodeMarker(obj, inputs[i] || obj.file_name || '')
    const seasonMatch = obj.anime_title.match(/S(\d{2})E(\d{2})|S(\d{2})|season-(\d+)/i)
    if (seasonMatch) {
      if (seasonMatch[1] && seasonMatch[2]) {
        obj.anime_season = seasonMatch[1]
        obj.episode_number = seasonMatch[2]
        // The marker closes the name: what follows it (`Blue.Box.S01E21.A.Chance.to.Blossom`) is the episode's title.
        const head = obj.anime_title.slice(0, seasonMatch.index).replace(/[\s._-]+$/, '')
        const tail = obj.anime_title.slice(seasonMatch.index + seasonMatch[0].length).replace(/^[\s._-]+|[\s._-]+$/g, '')
        if (/\p{L}/u.test(head) && tail) {
          obj.anime_title = head
          obj.episode_title ||= tail.replace(/\./g, ' ')
        } else obj.anime_title = obj.anime_title.replace(/S(\d{2})E(\d{2})/, '')
      } else if (seasonMatch[3]) {
        obj.anime_season = Number(seasonMatch[3])
        obj.anime_title = obj.anime_title.replace(/S\d{2}/, '')
      } else if (seasonMatch[4]) {
        obj.anime_season = seasonMatch[4]
        obj.anime_title = obj.anime_title.replace(/season-\d+/i, '')
      }
    } else if (Array.isArray(obj.anime_season)) {
      obj.anime_season = obj.anime_season[0]
    }
    const yearMatch = obj.anime_title.match(/ (19[5-9]\d|20\d{2})/)
    if (yearMatch && Number(yearMatch[1]) <= (new Date().getUTCFullYear() + 1)) {
      obj.anime_year = yearMatch[1]
      obj.anime_title = obj.anime_title.replace(/ (19[5-9]\d|20\d{2})/, '')
    }
    obj.anime_title = obj.anime_title.replace(/(?<=\s)-\s*|\s*-(?=\s)/g, '')
    if (Number(obj.anime_season) > 1) obj.anime_title += ' S' + Number(obj.anime_season)
    if ((!obj.anime_type || ((Array.isArray(obj.anime_type) ? obj.anime_type[0] : obj.anime_type).toUpperCase()).includes('OAV')) && obj.anime_title.match(/\s*\(?oav\)?\s*$/i)) {
      obj.anime_title = obj.anime_title.replace(/\s*\(?oav\)?\s*$/i, '')
      addAnimeType(obj, 'OAV')
    }
    if (obj.file_name?.match(/(^|[\s()[\]\-_])NCED($|[\s()[\]\-_])/i)) addAnimeType(obj, 'NCED')
    if (obj.file_name?.match(/(^|[\s()[\]\-_])NCOP($|[\s()[\]\-_])/i)) addAnimeType(obj, 'NCOP')
    if (obj.file_name && /(^|\s|[[(-_])trailer(?=$|\s|[\]))-_])/i.test(obj.file_name)) addAnimeType(obj, 'Trailer')

    // Unbracketed fansub groups (e.g. "… WEB-DL VARYG (Yani Neko)" / dotted equivalents).
    // Prefer the original search title — Anitomy file_name can strip/reorder tokens.
    const sourceTitle = inputs[i] || obj.file_name || ''
    applyInferredReleaseGroup(obj, sourceTitle)
    correctTitleNumberFalseEpisode(obj, sourceTitle)
    recoverBracketSoupTitle(obj, sourceTitle)
  }

  return parseObjs
}

export {
  explicitEpisodeFromTitle,
  isJunkExtraTitle,
  isContentExtraTitle,
  isReleaseExtraTitle,
  isDedicatedJunkExtraTitle,
  episodeFromFileName,
  wantedEpisodeFileIndexes
} from './episodeFromName.js'

/**
 * A batch named by its spaced range (`Show - 05 - 08 - Batch`, `Show - 142 & 143v2 - Batch`):
 * Anitomy keeps one end, or glues the first number into the name. The range is the episode.
 * @param {import('anitomyscript').AnitomyResult} obj
 * @param {string} sourceTitle
 */
function batchDashRange (obj, sourceTitle) {
  const file = String(sourceTitle || '').replace(/\\/g, '/').split('/').at(-1)
  const m = /^(.*?\S)\s[-–—]\s+(\d{1,4})(?:v\d+)?\s*[-–—~&]\s*(\d{1,4})(?:v\d+)?\s+[-–—]\s+Batch\b/i.exec(file)
  const name = m?.[1].replace(/^(?:\s*\[[^\]]*\])+/, '').trim()
  if (!m || Number(m[3]) <= Number(m[2]) || !/\p{L}/u.test(name)) return
  obj.episode_number = [m[2], m[3]]
  obj.anime_title = name
  delete obj.episode_title
}

/**
 * Anitomy can take a number inside the name for the episode when an explicit episode marker
 * closes the name after it: `Fairy Tail - 100 Years Quest - 01` (100), `Meiji Gekken - 1874 - 01`
 * (1874), `2-5 Jigen no Ririsa - 01` (2-5), `Ranma 1-2 2024 S01E06` (1-2). The closing marker (a
 * spaced dash and number before the tags, or `SxxEyy`) is the episode, and the name runs up to it.
 * @param {import('anitomyscript').AnitomyResult} obj
 * @param {string} sourceTitle
 */
function preferClosingEpisodeMarker (obj, sourceTitle) {
  const raw = obj.episode_number
  if (raw == null || raw === '') return
  const tokens = (Array.isArray(raw) ? raw : [raw]).map((token) => String(token).trim()).filter(Boolean)
  const file = String(sourceTitle || '').replace(/\\/g, '/').split('/').at(-1)
  let marker = null
  for (const m of file.matchAll(/\s[-–—]\s*0*(\d{1,4})(?:\s?v\d+)?(?=\s*(?:[[(]|$|\.[A-Za-z0-9]{2,4}$))/g)) marker = { index: m.index, episode: Number(m[1]) }
  const sxe = /(?:^|[^A-Za-z0-9])S(\d{1,2})E(\d{1,4})(?![0-9])/i.exec(file)
  if (!marker && sxe) marker = { index: sxe.index, episode: Number(sxe[2]), season: Number(sxe[1]) }
  if (!marker || !tokens.length || (tokens.length === 1 && Number(tokens[0]) === marker.episode)) return
  const head = file.slice(0, marker.index)
  const name = head.replace(/^(?:\s*\[[^\]]*\])+/, '').trim()
  // A season span in the name (`Seasons 1-2`, `S1-S2`) is a package's: its numbers are the span's, not the name's.
  if (/\bseasons?\s*\d+\s*(?:[-~&+]|to|and)\s*\d+|\bS\d{1,2}\s*[-~&+]\s*S?\d{1,2}\b/i.test(name)) return
  // Every number Anitomy read sits inside the name, before the marker, and the name is more than that number.
  // A dashed episode before an episode title (`Show - 05 - Title - 2`) is the episode, not the name's.
  const esc = (token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // A number closing the name below the marker's opens a range to it (`01v2 - 02`).
  const opensRange = tokens.length === 1 && Number(tokens[0]) < marker.episode && new RegExp(`(?:^|\\D)0*${esc(tokens[0])}(?:v\\d+)?$`).test(name)
  if (opensRange || !tokens.every((token) => new RegExp(`(?:^|[^\\dA-Za-z])0*${esc(token.replace(/^0+(?=\d)/, ''))}(?!\\d)`).test(name)) ||
      tokens.some((token) => new RegExp(`\\s[-–—]\\s*${esc(token)}(?:v\\d+)?\\s+[-–—]\\s+\\p{L}`, 'u').test(head) && /^\d{1,3}$/.test(token)) ||
      !/\p{L}/u.test(name)) return
  obj.episode_number = String(marker.episode)
  if (marker.season && !obj.anime_season) obj.anime_season = String(marker.season)
  obj.anime_title = name.replace(/_/g, ' ').replace(/[\s\-–—~:.]+$/, '').trim()
  delete obj.episode_title
}

/**
 * Anitomy can treat a title number as the episode:
 * - "2.5 Dimensional Seduction" → 2.5
 * - "NieR:Automata Ver1.1a" → 1a
 * Prefer an explicit SxxExx / " - NN" marker, otherwise clear the false episode.
 * @param {import('anitomyscript').AnitomyResult} obj
 * @param {string} sourceTitle
 */
function correctTitleNumberFalseEpisode (obj, sourceTitle) {
  const epRaw = Array.isArray(obj.episode_number) ? null : String(obj.episode_number ?? '').trim()
  if (!epRaw) return

  const title = String(obj.anime_title || '').trim()
  const file = String(sourceTitle || obj.file_name || '')
  const escaped = epRaw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // A Cour/Part/Season ordinal is a span, not an episode. "…Season 2 Cour 2 (WEB…)"
  // parses as episode 2, so a whole-cour box set resolves as episode 2 of the season
  // and is rejected as the wrong episode. Only fires when that number appears nowhere
  // else — "Part 2 - 05" keeps its 05, and "S2 - 02" keeps its dashed 02.
  const spanSource = `\\b(?:cour|part|season)\\s*${escaped}\\b`
  const numberElsewhere = new RegExp(
    `(?:^|[\\s\\-_[(])${escaped}(?:v\\d)?(?:$|[\\s\\-_.\\])])`,
    'i'
  )
  // Strip every span marker, not just the first — "Season 2 Cour 2" carries the ordinal
  // twice, and leaving the second one makes it look like a loose episode number.
  const spanOwnsNumber =
    /^\d{1,2}$/.test(epRaw) &&
    new RegExp(spanSource, 'i').test(file) &&
    !numberElsewhere.test(file.replace(new RegExp(spanSource, 'gi'), ' '))

  // An abbreviation the title ends on swallows the number that follows it: Anitomy splits
  // "No. 6" into title "No." + episode 6, so every pack of a show whose name ends in a
  // number reads as that episode and is rejected as the wrong one. Measured on NO.6, where
  // the full "TV + Extras" BD remux and seven sibling batches were all refused this way.
  //
  // Requires the abbreviation to be where the title *ends* and the number to sit directly
  // after it in the source. "Kaiju No. 8 - 01" keeps both its title and its dashed 01,
  // because there the title ends on the 8, not on "No."; and a dash between the two ("-"
  // in "Bakuman. - 05") stops `\s*` from matching, which is what keeps a real episode safe.
  //
  // The period has to survive into the parsed title, which is why "Ao Haru Ride PAGE.13"
  // is left alone — Anitomy hands back "Ao Haru Ride PAGE" with no dot, and the only rule
  // that would catch it ("<token>.<number>") is scene dotted naming, where the number after
  // the dot genuinely is the episode ("Show.Name.01.1080p"). Clearing those would cost far
  // more than the one padded title it would win.
  // Only when the number is *missing* from the parsed title — that is the damage this repairs.
  // A bilingual line states it once per language ("Kimi to Boku. 2 | You and Me. 2" parses to
  // title "Kimi to Boku. 2 | You and Me."), so the digit was never lost; there it is a season
  // ordinal the resolver's own title-number waiver already handles, and clearing the episode
  // here instead cost a BD pack that had been resolving.
  const numberAlreadyInTitle = new RegExp(`(?:^|[^\\dA-Za-z])0*${escaped}(?![\\dA-Za-z])`).test(title)
  const abbrevTail = title.match(/(?:^|[\s\-_[(])([A-Za-z]{1,7})\.$/)
  const abbrevOwnsNumber =
    !!abbrevTail &&
    !numberAlreadyInTitle &&
    /^\d{1,4}$/.test(epRaw) &&
    new RegExp(`\\b${abbrevTail[1]}\\.\\s*${escaped}(?!\\d)`, 'i').test(file)

  const leadGroupMatch = /^\s*\[(\d{1,4})\]\s+(.+)$/.exec(file)
  const leadGroupOwnsNumber =
    !!leadGroupMatch &&
    leadGroupMatch[1] === epRaw &&
    /\b(?:S\d{1,2}\s*[-~&+]\s*S?\d{1,2}|seasons?\s*\d+\s*(?:[-~&+]|to|and)\s*\d+|complete|batch)\b/i.test(leadGroupMatch[2]) &&
    !numberElsewhere.test(leadGroupMatch[2])

  // R708-1: Unambiguous rip/source word followed by a bare vertical resolution without `p`
  // (`... web 720`, `... bd 1080`, `... dvd 480`) when no resolution was parsed and no episode
  // marker precedes the number: the trailing number is the vertical resolution, not an episode.
  const sourceResMatch =
    !obj.video_resolution &&
    /^(?:480|540|576|720|1080|2160)$/.test(epRaw) &&
    !new RegExp(`(?:\\b(?:ep(?:isode)?|e)\\.?\\s*|[#＃-]\\s*)0*${escaped}(?!\\d)`, 'i').test(file)
      ? new RegExp(`(?:^|[\\s\\])_.-])(web(?:-?dl|rip)?|bd(?:rip)?|blu-?ray|dvd(?:rip)?|tvrip|hdtv|hdrip|ldrip|vhsrip)\\s+${escaped}(?=$|[\\s\\])_.-])`, 'i').exec(file)
      : null
  const sourceResOwnsNumber = !!sourceResMatch

  const titleOwnsNumber =
    spanOwnsNumber ||
    abbrevOwnsNumber ||
    leadGroupOwnsNumber ||
    sourceResOwnsNumber ||
    (/^\d+\.\d+$/.test(epRaw) && (
      new RegExp(`^${escaped}(?:\\s|$)`, 'i').test(title) ||
      new RegExp(`(?:^|[\\]\\s/(])${escaped}\\s+[A-Za-z]`, 'i').test(file)
    )) ||
    (/^\d+[a-z]$/i.test(epRaw) &&
      new RegExp(`\\b(?:ver(?:sion)?\\s*)?\\d+\\.${escaped}\\b`, 'i').test(file))
  if (!titleOwnsNumber) return

  const explicit = explicitEpisodeFromTitle(file)
  if (explicit) {
    if (!obj.anime_season && explicit.season) obj.anime_season = String(explicit.season)
    obj.episode_number = String(explicit.episode)
    return
  }

  // Season pack / no real episode token — drop the title-number false positive.
  obj.episode_number = ''
  if (sourceResOwnsNumber) {
    obj.video_resolution = `${epRaw}p`
    const srcWord = sourceResMatch[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    obj.anime_title = title.replace(new RegExp(`\\s+${srcWord}$`, 'i'), '').trim()
  }
  if (leadGroupOwnsNumber && (!obj.release_group || /[: ,]/.test(String(obj.release_group)))) {
    obj.release_group = leadGroupMatch[1]
  }

  // Give the number back to the title it was taken from. Clearing the episode alone leaves
  // "No." as the whole title, which matches nothing — the row stops being refused as the
  // wrong episode only to be refused as the wrong show. Restoring it makes "No." + "6" the
  // "No.6" the entry is actually called. Only the abbreviation case earns this: a Cour or
  // Season ordinal is a span the title genuinely does not contain.
  //
  // `abbrevOwnsNumber` already required the number to be absent from the title, so reaching
  // here means there is a gap to fill.
  if (abbrevOwnsNumber) {
    obj.anime_title = title + epRaw
  }
}

/**
 * @param {string} title
 * @returns {Promise<import('../seasonal/grab/types.js').ParsedRelease>}
 */
/**
 * Nyaa RSS entity-encodes apostrophes ("W&#39;z").
 * @param {string} s
 */
/**
 * Bracket-soup raws: recover the title Anitomy could not pick out.
 *
 * Disc rips are often written as nothing but brackets —
 * `[Thanks88@U2][BDMV][CYBORG009 CALL OF JUSTICE][Vol.1]`. Anitomy has no unbracketed run to
 * call the title, so it takes a bracket at random and returns `BDMV`: a container format, not
 * a name. Every downstream gate then matches against that and the row is refused as a
 * different show. Measured on the mal-top corpus this is the whole reason the three
 * `CYBORG009 CALL OF JUSTICE` entries are misses (#8296, #9327, #9470) while their only rips
 * sit in the index.
 *
 * Fires only when the parsed title *is* one of those container words, which is a state that
 * carries no information to lose. The replacement is the remaining bracket segments in source
 * order, minus the release group and anything that is purely a tag — so the volume segment
 * stays attached (`CYBORG009 CALL OF JUSTICE Vol.1`), which is what makes the installment
 * distinguishable from its siblings rather than all three collapsing onto one franchise name.
 *
 * @param {any} obj
 * @param {string} sourceTitle
 */
function recoverBracketSoupTitle (obj, sourceTitle) {
  const CONTAINER = /^(?:BDMV|BDISO|DVDISO|ISO|BD|DVD|BDRip|DVDRip|Remux|VCD|LD)$/i
  const title = String(obj.anime_title || '').trim()
  if (!title || !CONTAINER.test(title)) return
  const src = String(sourceTitle || '')
  const segments = [...src.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim()).filter(Boolean)
  if (segments.length < 3) return
  const group = String(obj.release_group || '').trim().toLowerCase()
  // Pure metadata: resolution, CRC, codec/source/audio/language tags, and the container word
  // itself. Anything left is either the name or part of it.
  const TAG = /^(?:\d{3,4}p|[0-9A-F]{8}|x?26[45]|H\.?26[45]|HEVC(?:[-\s]?10bit)?|AVC|AV1|FLAC|AAC|Opus|DTS(?:-HD)?|TrueHD|AC3|EAC3|10bit|8bit|Hi10P?|Dual[-\s]?Audio|Multi[-\s]?(?:Subs?|Audio)|Sub(?:bed|s)?|Raw|JPN|ENG|CHS|CHT|JP|EN|WEB(?:-?DL|Rip)?|TV|Complete|Batch|v\d)$/i
  const kept = segments.filter((seg) => {
    if (CONTAINER.test(seg)) return false
    if (group && seg.toLowerCase() === group) return false
    if (TAG.test(seg)) return false
    return /[A-Za-z\u3040-\u30ff\u4e00-\u9fff]/.test(seg)
  })
  if (!kept.length) return
  const rebuilt = kept.join(' ').replace(/\s+/g, ' ').trim()
  // A rebuilt title has to be more than the container word was — a couple of letters from a
  // stray tag is not a recovery, it is a different wrong answer.
  if (rebuilt.replace(/[^A-Za-z0-9]/g, '').length < 8) return
  obj.anime_title = rebuilt
}

function decodeHtmlEntities (s) {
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

export async function parseReleaseTitle (title) {
  const [parsed] = await anitomyscript(decodeHtmlEntities(title))
  return {
    animeTitle: parsed?.anime_title || '',
    episodeNumber: parsed?.episode_number || '',
    releaseGroup: parsed?.release_group || '',
    videoResolution: parsed?.video_resolution || '',
    releaseVersion: parsed?.release_version || '',
    animeSeason: parsed?.anime_season || '',
    animeYear: parsed?.anime_year || '',
    raw: parsed
  }
}

/**
 * Let an indexer's own metadata win over what was read out of the file name.
 *
 * AnimeTosho's `/json/v1/*` endpoints state `release_group` and `resolution` as fields
 * rather than leaving them to be recovered from the title, and a stated value beats a
 * parsed one: the parser has to guess which bracket is the group, and loses on titles that
 * put the group last, translate it, or wrap it in unusual punctuation.
 *
 * It only ever *fills*, never clears. Plenty of real rows carry no group at all — a
 * "Fansub Collection [Various Groups]" release has none to state — and overwriting a
 * parsed group with an empty one would strip the release of the identity that group
 * affinity and the last-used-group gate both key on.
 *
 * `raw` is patched alongside, because the torrent modal reads `parseObject.release_group`
 * directly; leaving it stale would show one group on the card and rank by another.
 *
 * @template {{ releaseGroup?: string, videoResolution?: string, raw?: any }} T
 * @param {T} parsed
 * @param {{ releaseGroup?: string, videoResolution?: string } | null | undefined} item
 * @returns {T}
 */
export function applyIndexerMetadata (parsed, item) {
  if (!parsed || !item) return parsed
  const group = String(item.releaseGroup || '').trim()
  const resolution = String(item.videoResolution || '').trim()
  if (!group && !resolution) return parsed
  const out = { ...parsed }
  if (group) out.releaseGroup = group
  if (resolution) out.videoResolution = resolution
  out.raw = {
    ...(parsed.raw || {}),
    ...(group ? { release_group: group } : {}),
    ...(resolution ? { video_resolution: resolution } : {})
  }
  return out
}
