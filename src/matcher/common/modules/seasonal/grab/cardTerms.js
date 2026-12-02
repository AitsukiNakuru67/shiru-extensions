/**
 * The release card's terms (resolution, source, codec, audio, language, service chips) and its cleaned name, moved from the app's
 * TorrentCard.svelte module script (UI branch claude/ui-release-index-6e6d27 @ e0770bc4) so the API serves them (`POST /rank`, the
 * index's src/live/pipeline.mjs) and the app reads them from there (Phase 5b, owner 2026-11-03: "move the code remmove from one
 * placeto add to the other"). Unchanged except: no click listener (the card's), and the MyAnimeList dub list comes in as
 * `search.isDubMedia(media)` (the app's `malDubs.isDubMedia`; the API reads its own copy of the list) instead of an import that
 * starts a fetch and an hourly timer. Without it no series counts as English-dubbed.
 */
import { matchPhrase } from '@/modules/util.js'
import { stripLanguageCodeBrackets } from '@/modules/anime/releaseTitleClean.js'
import { detectStreamingService, stripStreamingServiceTokens } from './releaseQuality.js'

/**
 * The card's palette (owner 2026-11-01: "revise the entire color palette to be more coherent"). Colour carries meaning
 * only: good / recommended, caution, bad, SeaDex, fansub, and one hue per ladder section. Technical terms (source,
 * service, codec, audio, language) share one quiet tone; resolution is graded: 1080p and up good, 720p caution, below bad.
 */
export const CHIP_COLORS = Object.freeze({ good: '#4ade80', warn: '#fbbf24', bad: '#f87171', neutral: '#94a3b8' })
// The service last, in its own colour (owner 2026-11-02: "color the services ... put it ... at the end").
const TERM_ORDER = ['resolution', 'source', 'video', 'audio', 'language', 'service']
const SERVICE_COLORS = Object.freeze({
  Crunchyroll: '#f47521', // orange
  Netflix: '#e50914', // red
  Amazon: '#00a8e1', // Prime Video blue
  'Disney+': '#4f7cff', // Disney+ royal blue, lightened
  HIDIVE: '#00aeef', // cyan
  Hulu: '#1ce783', // green
  ABEMA: '#33c27a', // ABEMA green
  Bilibili: '#fb7299', // bilibili pink
  Bahamut: '#00b4d8', // Bahamut Anime Crazy cyan
  'U-NEXT': '#e0e0e0', // black-and-white brand: light grey
  ADN: '#1e90ff', // ADN blue
  Max: '#5b3dff', // Max indigo
  Funimation: '#a34ff2', // Funimation purple
  iQIYI: '#00cc36', // iQIYI green
  TVer: '#22b8e5', // TVer light blue
  WeTV: '#ff6a00', // WeTV orange
  Viki: '#2e9cff', // Viki blue
  Shahid: '#10c296', // Shahid teal
  'Apple TV+': '#d1d5db', // monochrome brand: silver
  VRV: '#ffd800', // VRV yellow
  MGTV: '#ff5f00', // Mango TV orange
  KKTV: '#e8e317', // KKTV yellow
  DMM: '#ff4d4d', // DMM red
  'Hami Video': '#00a5e3', // Hami blue
  Animax: '#e4007f', // Animax magenta
  'Ani-One': '#ff7a00', // Ani-One orange
  AnimeLab: '#ff3b30', // AnimeLab red
  Wakanim: '#e63946', // Wakanim red
  'LINE TV': '#06c755', // LINE green
  AnimeOnegai: '#ff4f8b' // AnimeOnegai pink
})
const SOURCE_TERMS = new Set(['Blu-ray', 'Raw', 'WEB-DL', 'WEBRip'])
const LANGUAGE_TERMS = new Set(['Multi Sub', 'Dual Audio', 'English Audio', 'Chinese Audio', 'Uncensored'])
/** @param {{ key?: string, term: { text: string, color?: string } }} t */
function termKind (t) {
  if (t.key === 'SERVICE') return 'service'
  if (t.term.color === 'var(--quaternary-color)') return 'resolution'
  if (SOURCE_TERMS.has(t.term.text)) return 'source'
  if (t.term.color === 'var(--tertiary-color)') return 'video'
  if (LANGUAGE_TERMS.has(t.term.text)) return 'language'
  return 'audio'
}
/** @param {string} text "1080p", "720", "1920x1080" */
export function resolutionChipColor (text) {
  const nums = String(text).match(/\d{3,4}/g) || []
  const lines = Number(/x/i.test(String(text)) ? nums[nums.length - 1] : nums[0])
  if (!Number.isFinite(lines)) return CHIP_COLORS.neutral
  return lines >= 1080 ? CHIP_COLORS.good : lines >= 720 ? CHIP_COLORS.warn : CHIP_COLORS.bad
}
/**
 * The technical terms in one fixed order (resolution, source, service, video, audio, language), each once, with its colour.
 * @param {Array<{ key?: string, term: { text: string, color?: string } }> | null | undefined} termObjects
 * @param {{ drop?: string }} [opts] a term another chip already says (the "Blu-ray" section drops the "Blu-ray" term)
 */
export function orderedTerms (termObjects, opts = {}) {
  const seen = new Set()
  const out = []
  for (const t of termObjects || []) {
    const text = t?.term?.text
    if (!text || seen.has(text) || text === opts.drop) continue
    seen.add(text)
    out.push({ text, kind: termKind(t) })
  }
  out.sort((a, b) => TERM_ORDER.indexOf(a.kind) - TERM_ORDER.indexOf(b.kind))
  return out.map(({ text, kind }) => ({ text, kind, chip: kind === 'resolution' ? resolutionChipColor(text) : kind === 'service' ? (SERVICE_COLORS[text] || CHIP_COLORS.neutral) : CHIP_COLORS.neutral }))
}

/** @typedef {import('../../../../extensions').TorrentResult} Result */
/** @typedef {import('anitomyscript').AnitomyResult} AnitomyResult */

const termMapping = {}
termMapping['5.1'] = { text: '5.1', color: 'var(--octonary-color)' }
termMapping['5.1CH'] = termMapping[5.1]
termMapping.TRUEHD = { text: 'TrueHD', color: 'var(--octonary-color)' }
termMapping['TRUEHD5.1'] = { text: 'TrueHD 5.1', color: 'var(--octonary-color)' }
termMapping['TRUEHD7.1'] = { text: 'TrueHD 7.1', color: 'var(--octonary-color)' }
termMapping['TRUE-HD'] = termMapping.TRUEHD
termMapping.MLP = termMapping.TRUEHD
termMapping['MLP FBA'] = termMapping.TRUEHD
termMapping.DTS = { text: 'DTS', color: 'var(--octonary-color)' }
termMapping['DTS-HD'] = { text: 'DTS-HD', color: 'var(--octonary-color)' }
termMapping.DTSHD = termMapping['DTS-HD']
termMapping['DTS HD'] = termMapping['DTS-HD']
termMapping['DTS-HD MA'] = { text: 'DTS-HD MA', color: 'var(--octonary-color)' }
termMapping['DTSHDMA'] = termMapping['DTS-HD MA']
termMapping['DTS-MA'] = termMapping['DTS-HD MA']
termMapping.DTSMA = termMapping['DTS-HD MA']
termMapping['DTS HD MA'] = termMapping['DTS-HD MA']
termMapping['DTS-HD HRA'] = { text: 'DTS-HD HRA', color: 'var(--octonary-color)' }
termMapping['DTSHD HRA'] = termMapping['DTS-HD HRA']
termMapping['DTS HD HRA'] = termMapping['DTS-HD HRA']
termMapping['DTS-X'] = { text: 'DTS:X', color: 'var(--octonary-color)' }
termMapping.DTSX = termMapping['DTS-X']
termMapping['DTS X'] = termMapping['DTS-X']
termMapping['DTS5.1'] = { text: 'DTS 5.1', color: 'var(--octonary-color)' }
termMapping['DTS 5.1'] = termMapping['DTS5.1']
termMapping['DTS7.1'] = { text: 'DTS 7.1', color: 'var(--octonary-color)' }
termMapping['DTS 7.1'] = termMapping['DTS7.1']
termMapping['DTS-ES'] = { text: 'DTS-ES', color: 'var(--octonary-color)' }
termMapping.DTSES = termMapping['DTS-ES']
termMapping['AAC2.0'] = { text: 'AAC', color: 'var(--octonary-color)' }
termMapping['AAC 2.0'] = termMapping['AAC2.0']
termMapping.AAC = termMapping['AAC2.0']
termMapping.AACX2 = termMapping.AAC
termMapping.AACX3 = termMapping.AAC
termMapping.AACX4 = termMapping.AAC
termMapping['OPUS2.0'] = { text: 'Opus', color: 'var(--octonary-color)' }
termMapping['OPUS 2.0'] = termMapping['OPUS2.0']
termMapping.OPUS = termMapping['OPUS2.0']
termMapping.EAC3 = { text: 'EAC3', color: 'var(--octonary-color)' }
termMapping['E-AC-3'] = termMapping.EAC3
termMapping['E-AC3'] = termMapping.EAC3
termMapping.AC3 = { text: 'AC3', color: 'var(--octonary-color)' }
termMapping['AC-3'] = termMapping.AC3
termMapping['DDP2.0'] = { text: 'Dolby', color: 'var(--octonary-color)' }
termMapping['DDP 2.0'] = termMapping['DDP2.0']
termMapping.DDP = termMapping['DDP2.0']
termMapping.FLAC = { text: 'FLAC', color: 'var(--octonary-color)' }
termMapping.FLACX2 = termMapping.FLAC
termMapping.FLACX3 = termMapping.FLAC
termMapping.FLACX4 = termMapping.FLAC
termMapping.BLURAY = { text: 'Blu-ray', color: 'var(--octonary-color)' }
termMapping.VORBIS = { text: 'Vorbis', color: 'var(--octonary-color)' }
termMapping['BDRIP'] = termMapping.BLURAY
termMapping['BDREMUX'] = termMapping.BLURAY
termMapping.BD = termMapping.BLURAY
termMapping['10BIT'] = { text: '10 Bit', color: 'var(--tertiary-color)' }
termMapping['10BITS'] = termMapping['10BIT']
termMapping['10-BIT'] = termMapping['10BIT']
termMapping['10-BITS'] = termMapping['10BIT']
termMapping.HI10 = termMapping['10BIT']
termMapping.HI10P = termMapping['10BIT']
termMapping.HI444 = { text: 'HI444', color: 'var(--tertiary-color)' }
termMapping.HI444P = termMapping.HI444
termMapping.HI444PP = termMapping.HI444
termMapping.AVC = { text: 'AVC', color: 'var(--tertiary-color)' }
termMapping.H264 = termMapping.AVC
termMapping['H.264'] = termMapping.AVC
termMapping.X264 = termMapping.AVC
termMapping.HEVC = { text: 'HEVC', color: 'var(--tertiary-color)' }
termMapping.H265 = termMapping.HEVC
termMapping['H.265'] = termMapping.HEVC
termMapping.X265 = termMapping.HEVC
termMapping.AV1 = { text: 'AV1', color: 'var(--tertiary-color)' }
termMapping.MULTISUB = { text: 'Multi Sub', color: 'var(--octonary-color)' }
termMapping['MULTISUBS'] = termMapping.MULTISUB
termMapping['MULTI SUBS'] = termMapping.MULTISUB
termMapping['MULTI-SUBS'] = termMapping.MULTISUB
termMapping['MULTISUB'] = termMapping.MULTISUB
termMapping['MULTI SUB'] = termMapping.MULTISUB
termMapping['MULTI-SUB'] = termMapping.MULTISUB
termMapping['MULTIPLE SUBTITLES'] = termMapping.MULTISUB
termMapping['MULTIPLE SUBTITLE'] = termMapping.MULTISUB
termMapping['SUBTITLES'] = termMapping.MULTISUB
termMapping.DUALAUDIO = { text: 'Dual Audio', color: 'var(--octonary-color)' }
termMapping.CHINESEAUDIO = { text: 'Chinese Audio', color: 'var(--octonary-color)' }
termMapping.ENGLISHAUDIO = { text: 'English Audio', color: 'var(--octonary-color)' }
termMapping['DUAL AUDIO'] = termMapping.DUALAUDIO
termMapping['DUAL-AUDIO'] = termMapping.DUALAUDIO
termMapping['MULTI AUDIO'] = termMapping.DUALAUDIO
termMapping['MULTI-AUDIO'] = termMapping.DUALAUDIO
termMapping['MULTI DUB'] = termMapping.DUALAUDIO
termMapping['MULTI-DUB'] = termMapping.DUALAUDIO
termMapping['CN AUDIO'] = termMapping.CHINESEAUDIO
termMapping['CHINESE AUDIO'] = termMapping.CHINESEAUDIO
termMapping['CHINESE DUB'] = termMapping.CHINESEAUDIO
termMapping['CHI DUB'] = termMapping.CHINESEAUDIO
termMapping['CN DUB'] = termMapping.CHINESEAUDIO
termMapping['ENGLISH AUDIO'] = termMapping.ENGLISHAUDIO
termMapping['ENGLISH DUBBED'] = termMapping.ENGLISHAUDIO
termMapping['ENGLISH DUB'] = termMapping.ENGLISHAUDIO
termMapping['ENG DUBBED'] = termMapping.ENGLISHAUDIO
termMapping['ENG DUB'] = termMapping.ENGLISHAUDIO
termMapping['EN DUB'] = termMapping.ENGLISHAUDIO
termMapping['DUAL'] = termMapping.DUALAUDIO
termMapping['DUBBED'] = termMapping.ENGLISHAUDIO
termMapping['DUB'] = termMapping.ENGLISHAUDIO
termMapping[' RAW '] = { text: 'Raw', color: 'var(--octonary-color)' }
termMapping['RAW '] = termMapping[' RAW ']
termMapping[' RAW'] = termMapping[' RAW ']
termMapping['(RAW)'] = termMapping[' RAW ']
termMapping['[RAW]'] = termMapping[' RAW ']
termMapping.UNCENSORED = { text: 'Uncensored', color: 'var(--octonary-color)' }
termMapping.UNCENSOR = termMapping.UNCENSORED
// The web source a release states (owner C10: "colour-coded tags (HEVC, WEBRip...)"):
// WEB-DL is the service's own file, WEBRip a capture of its stream.
termMapping['WEB-DL'] = { text: 'WEB-DL', color: 'var(--septenary-color)' }
termMapping.WEBDL = termMapping['WEB-DL']
termMapping['WEB DL'] = termMapping['WEB-DL']
termMapping.WEBRIP = { text: 'WEBRip', color: 'var(--septenary-color)' }
termMapping['WEB-RIP'] = termMapping.WEBRIP
termMapping['WEB RIP'] = termMapping.WEBRIP

/**
 * @param {Object} search
 * @param {AnitomyResult} param0
 */
// Longest key first, so "DTS-HD MA" is found before "DTS" takes its first three letters (a "DTS" chip and "HD MA" left in the name).
let termKeys = null
const termKeysLongestFirst = () => (termKeys ??= Object.keys(termMapping).sort((a, b) => b.length - a.length))

export async function sanitiseTerms (search, { video_term: vid, audio_term: aud, video_resolution: resolution, file_name: _fileName, release_group: group }) {
  const isEnglishDubbed = await (search?.isDubMedia ? search.isDubMedia(search?.media) : false)
  const video = !Array.isArray(vid) ? [vid] : vid
  const audio = !Array.isArray(aud) ? [aud] : aud

  // Preprocess fileName: remove titles from search.media.titles if they exist to prevent incorrect termMappings e.g; Synduality Noir being detected as Dual Audio (SynDUALity).
  let fileName = _fileName
  if (fileName && search?.media?.title) {
    for (const title of Object.values(search.media.title)) {
      if (title) {
        const words = title.split(/\s+/).filter(Boolean)
        for (let n = 3; n >= 1; n--) {
          if (words.length >= n) {
            const piece = words.slice(0, n).join(' ')
            if (piece.length >= 4) fileName = fileName.replace(new RegExp(piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
          }
        }
      }
    }
  }

  // Remove release group from fileName
  if (group) fileName = fileName.replace(new RegExp(String(group).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
  // And the CRC32 checksum: the substring scan below read "[085BDB6D]" as BD and labelled a HIDIVE WEB-DL "Blu-ray".
  if (fileName) fileName = fileName.replace(/[[(][0-9a-f]{8}[\])]/gi, '')

  let terms = [...new Set([...video, ...audio].map(term => {
    const key = term?.toUpperCase()
    const mappedTerm = termMapping[key]
    if (mappedTerm && fileName) fileName = fileName.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
    return mappedTerm ? { key, term: mappedTerm } : null
  }).filter(t => t))]

  if (resolution) {
    for (const res of Array.isArray(resolution) ? [...new Set(resolution)].flatMap(r => String(r).split(/[\/,|]+/).map(s => s.trim()).filter(Boolean)) : String(resolution).split(/[\/,|]+/).map(s => s.trim()).filter(Boolean)) {
      terms.unshift({ key: res, term: { text: res, color: 'var(--quaternary-color)' } })
    }
  }

  for (const key of termKeysLongestFirst()) {
    if (!fileName?.trim().replace(/[[\](){}]/g, '').trim()) break
    if (fileName && (isEnglishDubbed || termMapping[key] !== termMapping.ENGLISHAUDIO) && !terms.some(existingTerm => existingTerm.key === key)) {
      if (!fileName.toLowerCase().includes(key.toLowerCase())) {
        if (matchPhrase(key.toLowerCase(), fileName, 1)) {
          terms.push({ key, term: termMapping[key] })
          fileName = fileName.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
        }
      } else {
        terms.push({ key, term: termMapping[key] })
        fileName = fileName.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
      }
    }
  }

  // If the series has an English Dub and Other audio is detected like Chinese, we can't rely on "DUB" term alone as it could be an ONA with a Japanese Dub or a Chinese Dub.
  for (const dubKey of [...(terms.some(t => t.term === termMapping.CHINESEAUDIO) ? ['DUB'] : []), ...(terms.some(t => t.term === termMapping.DUALAUDIO) && /dual\s*track/i.test(fileName) ? ['DUAL'] : [])]) { // Remove these keys
    if (terms.some(t => t.key === dubKey && t.term === termMapping[dubKey])) {
      terms = terms.filter(t => !(t.key === dubKey && t.term === termMapping[dubKey]))
    }
  }

  // Missing codec tags (common for SubsPlease): assume AVC + AAC to match ranking defaults.
  const videoCodecs = new Set([termMapping.AVC, termMapping.HEVC, termMapping.AV1])
  const audioCodecs = new Set([
    termMapping.AAC, termMapping.OPUS, termMapping.FLAC, termMapping.EAC3, termMapping.AC3,
    termMapping.DDP, termMapping.DTS, termMapping['DTS-HD'], termMapping['DTS-HD MA'],
    termMapping['DTS-X'], termMapping.TRUEHD, termMapping.VORBIS
  ])
  if (!terms.some(t => videoCodecs.has(t.term))) {
    terms.push({ key: 'AVC', term: termMapping.AVC })
  }
  if (!terms.some(t => audioCodecs.has(t.term))) {
    terms.push({ key: 'AAC', term: termMapping.AAC })
  }

  // The streaming service a web release states (CR, NF, AMZN, HIDIVE ...): read from the
  // untouched name, since the short codes are only a service beside a WEB tag.
  const service = detectStreamingService(_fileName)
  if (service) terms.push({ key: 'SERVICE', term: { text: service, color: 'var(--quaternary-color)' } })

  return [...terms]
}

/**
 * @param {Object} search
 * @param {AnitomyResult} result
 */
export async function simplifyFilename (search, result) {
  const { video_term: vid, audio_term: aud, video_resolution: resolution, file_name: name, release_group: group, file_checksum: checksum } = result
  const video = !Array.isArray(vid) ? [vid] : vid
  const audio = !Array.isArray(aud) ? [aud] : aud
  const resolutions = resolution ? (Array.isArray(resolution) ? resolution : [resolution]) : []
  const removeTerm = term => {
    if (term) simpleName = simpleName.replace(new RegExp(`(TITLE_PLACEHOLDER_\\d+)|${String(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'gi'), (match, placeholder) => placeholder ?? '')
  }

  // Preprocess simpleName: remove titles from search.media.titles if they exist to prevent incorrect termMappings e.g; Synduality Noir being detected as Dual Audio (SynDUALity).
  // Drop Erai-style [ENG][POR-BR][SPA-LA]… runs (Multi Sub badge still comes from sanitiseTerms on the raw parse).
  let simpleName = stripLanguageCodeBrackets(name)
  const titleHolders = []
  if (simpleName && search?.media?.title) {
    for (const title of Object.values(search.media.title)) {
      if (title) {
        const words = title.split(/\s+/).filter(Boolean)
        for (let n = 3; n >= 1; n--) {
          if (words.length >= n) {
            const piece = words.slice(0, n).join(' ')
            if (piece.length >= 4) {
              const placeholder = `TITLE_PLACEHOLDER_${titleHolders.length}`
              titleHolders.push({placeholder, original: piece})
              simpleName = simpleName.replace(new RegExp(piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), placeholder)
            }
          }
        }
      }
    }
  }

  [group, checksum, ...resolutions, ...video, ...audio].forEach(removeTerm)
  const sanitized = (await sanitiseTerms(search, result))
  // Longest first, so "DTS-HD MA" goes whole instead of leaving "HD MA" behind once "DTS" is cut.
  ;[...sanitized].sort((a, b) => String(b.key).length - String(a.key).length).forEach(term => removeTerm(term.key))
  // The streaming service has its own chip (sanitiseTerms), so its code leaves the name too: "[CR]" beside Crunchyroll.
  if (detectStreamingService(name)) simpleName = stripStreamingServiceTokens(simpleName)

  // Clean file name...
  simpleName = simpleName

    // No checksums, whether or not the parse named one (owner 2026-11-01): a CRC32 in brackets, e.g. [D0EE360D] or (D0EE360D).
    .replace(/[[(][0-9a-f]{8}[\])]/gi, '')

    // Nor what a label or icon already says: a WxH resolution (the resolution chip), "Batch" (the batch icon).
    .replace(/\b\d{3,4}\s*[x×]\s*\d{3,4}\b/gi, '')
    .replace(/[[(]\s*batch\s*[\])]/gi, '')

    // Nor the file extension: what the release is, is on its labels.
    .replace(/\.(?:mkv|mp4|avi|m4v|webm|nzb|torrent)\s*$/i, '')

    // Normalize apostrophes and single quotes to standard '
    // Covers: ` ' ' ‛ ′ ‵ ʻ ʼ ʽ
    .replace(/[`''‛′‵ʻʼʽ]/g, "'")

    // Normalize double quotes to standard "
    // Covers: " " „ ‟ ″ ‶ «»
    .replace(/[""„‟″‶«»]/g, '"')

    // Normalize dashes to standard hyphen -
    // Covers: – — ‒ ‐ ‑ ⁃
    .replace(/[–—‒‐‑⁃]/g, '-')

    // Normalize weird commas and full-width punctuation
    // Covers: ， 、﹐﹑
    .replace(/[，、﹐﹑]/g, ',')

    // Normalize exclamation marks to standard !
    // Covers: ！﹗
    .replace(/[！﹗]/g, '!')

    // Remove commas (and any trailing spaces/commas) before closing brackets
    // Handles cases like 'word, , )' or 'word,)' -> 'word)'
    .replace(/,[\s,]*(?=[\])])/g, '')

    // Remove commas (and surrounding spaces) immediately after an opening bracket
    // Handles cases like '(, word' or '[ , word' -> '(word' / '[word'
    .replace(/([\[(])\s*,\s*/g, '$1')

    // Ensure exactly one space after every comma, including 'word,word' -> 'word, word'
    .replace(/,(?!\s)/g, ', ')

    // Collapse runs of multiple commas into one, e.g. ',,' -> ','
    .replace(/,[\s,]*/g, ',')

    // Collapse repeated separators (dashes, underscores, dots) into a single space
    .replace(/[-_.]{2,}/g, ' ')

    // Dashes left with nothing between them once terms are cut: 'Episode 98 - - - ENG' -> 'Episode 98 - ENG'
    .replace(/(?:\s+-){2,}(?=\s|$)/g, ' -')
    .replace(/\s+-\s*$/, '')

    // Normalize ellipsis and multiple dots
    // Covers: … ‥
    .replace(/[…‥]/g, '...')

    // Remove any space(s) immediately after an opening bracket
    // e.g. '( word' -> '(word'
    .replace(/([\[(])\s+/g, '$1')

    // Remove any space(s) immediately before a closing bracket
    // e.g. 'word )' -> 'word)'
    .replace(/\s+([\])])/g, '$1')

    // Strip leading or trailing commas and whitespace from the whole string
    .replace(/^[,\s]+|[,\s]+$/g, '')

    // Remove leading dashes inside brackets e.g. '[-DL]' -> '[DL]'
    .replace(/([\[({])\s*-\s*/g, '$1')

    // Remove trailing dashes inside brackets e.g. '[DL-]' -> '[DL]'
    .replace(/\s*-\s*([\])}])/g, '$1')

    // Remove empty brackets or brackets containing only a dash, underscore, slash or comma
    // e.g. '[]', '()', '[-]', '( - )', '[_]', '[/]', '[\]', '[,]'
    .replace(/[\[{(]\s*[-_/\\,]?\s*[\]})]/g, '')

    // Remove unmatched closing brackets by counting openers before each closer
    // If there is no corresponding opener, the closing bracket is dropped
    .replace(/[\])}]/g, (match, offset, str) => {
      const open = match === ']' ? '[' : match === ')' ? '(' : '{'
      const before = str.slice(0, offset)
      return (before.match(new RegExp('\\' + open, 'g')) || []).length > (before.match(new RegExp('\\' + match, 'g')) || []).length ? match : ''
    })
    .trim()

  // Reintroduce placeholders e.g. series title.
  titleHolders.forEach(title => simpleName = simpleName.replace(new RegExp(title.placeholder, 'g'), title.original))

  // Clean name after restoring placeholders
  simpleName = simpleName

    // Fix titles with 'word,word' -> 'word, word'
    .replace(/,(\S)/g, ', $1')

    // Remove leading or trailing dashes
    .replace(/^[\s-]+|[\s-]+$/g, '')

    // Remove dashes preceded by a space e.g. 'WEB-DL -VARYG' -> 'WEB-DL VARYG'
    .replace(/ -(\S)/g, ' $1')

    // Collapse multiple spaces into one
    .replace(/  +/g, ' ')

    // Fix space-comma-space e.g. ' , ' -> ', '
    .replace(/ , /g, ', ')
    .trim()

  return simpleName
}
