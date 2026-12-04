/**
 * Perceived release quality scoring for torrent ranking.
 * Higher score = better. Used as a tiebreaker after fansub group / resolution preference.
 *
 * Ladders (best → worst within each axis):
 *   codec:   AV1 > HEVC/H.265/x265 > AVC/H.264/x264 > MPEG/XviD > unknown
 *            (efficiency order — AV1/HEVC typically yield much smaller files at the same quality)
 *   depth:   10-bit > 8-bit/unknown
 *   source:  BluRay/Remux > BDRip > WEB-DL > WEBRip > HDTV > DVD > unknown
 *   audio:   lossless > Opus > EAC3/DDP > AAC > AC3 > MP3 > unknown
 *   res:     exact preferred match > higher than preferred > 1080p sweet spot > lower
 *   seeds:   healthy peer counts boost; low/zero seeders are heavily penalized (see scoreSeedHealth)
 *
 * When video/audio tags are missing (common for SubsPlease), AVC/AAC are assumed
 * unless `assumeDefaults` is false (SeaDex filenames keep exact parsed tags only).
 */

/**
 * @param {string} [title]
 * @param {{ videoResolution?: string|number, raw?: { file_name?: string, video_term?: string|string[], audio_term?: string|string[], video_resolution?: string } } | null} [parsed]
 * @param {{ preferredResolution?: string, preferredCodecs?: string[], assumeDefaults?: boolean, remake?: boolean, trusted?: boolean }} [opts]
 * @returns {number}
 */
export function scoreReleaseQuality (title, parsed = null, opts = {}) {
  return buildQualityBreakdown(title, parsed, opts).total
}

/**
 * Seed health contribution. Large enough that a "Best" encode with 2 seeders
 * loses the top slot to a slightly worse encode with many seeders.
 * @param {number | null} [seeders]
 * @returns {number}
 */
export function scoreSeedHealth (seeders) {
  if (seeders == null || !Number.isFinite(Number(seeders))) return 0
  const n = Number(seeders)
  if (n <= 0) return -100
  if (n <= 2) return -55
  if (n <= 5) return -30
  if (n <= 9) return -15
  if (n <= 19) return -5
  if (n <= 49) return 0
  if (n <= 99) return 8
  return 15
}

/**
 * @param {string} [title]
 * @param {any} [parsed]
 * @param {{ preferredResolution?: string, preferredCodecs?: string[], assumeDefaults?: boolean }} [opts]
 */
export function buildQualityBreakdown (title, parsed = null, opts = {}) {
  const hay = buildHaystack(title, parsed)
  const assumeDefaults = opts.assumeDefaults !== false
  const codecInfo = scoreCodecDetailed(hay, opts.preferredCodecs, assumeDefaults)
  const audioInfo = scoreAudioDetailed(hay, assumeDefaults)
  const bitDepth = scoreBitDepth(hay)
  const disc = scoreDisc(hay)
  const web = scoreWeb(hay)
  const source = disc + web
  const resolution = scoreResolution(hay, parsed, opts.preferredResolution)
  const total = codecInfo.score + bitDepth + source + audioInfo.score + resolution
  return {
    codec: codecInfo.score,
    codecId: codecInfo.id,
    codecAssumed: codecInfo.assumed,
    bitDepth,
    disc,
    web,
    source,
    audio: audioInfo.score,
    audioId: audioInfo.id,
    audioAssumed: audioInfo.assumed,
    resolution,
    total
  }
}

/**
 * What a release is encoded as when it does not say.
 *
 * The scorer has always answered this — `assumeDefaults` above — and the answer is not a
 * guess so much as the format the untagged majority actually ships: an untagged 1080p anime
 * release is H.264 video in AAC audio, which is why a group bothers tagging AV1 or HEVC and
 * does not bother tagging AVC.
 *
 * Exported because the *detectors* used to disagree with the scorer. `detectCodec` returned
 * `''`, so anything reading a codec label straight from a title treated the most common shape
 * of release on Nyaa — `[Group] Show - 04 [1080p]` — as an unreadable row, while the score it
 * was ranked by had already called it AVC.
 */
export const ASSUMED_CODEC = 'avc'
export const ASSUMED_AUDIO = 'aac'

/**
 * @param {string} [title]
 * @param {any} [parsed]
 * @param {{ assumeDefaults?: boolean }} [opts] `assumeDefaults` returns `ASSUMED_CODEC`
 *   instead of `''` for a release carrying no codec token, matching `scoreReleaseQuality`.
 * @returns {string} 'av1' | 'hevc' | 'avc' | 'mpeg' | ''
 */
export function detectCodec (title, parsed = null, opts = {}) {
  const hay = buildHaystack(title, parsed)
  if (/\bAV1\b/.test(hay)) return 'av1'
  if (/\b(?:HEVC|H\.?265|X265|H265)\b/.test(hay)) return 'hevc'
  if (/\b(?:AVC|H\.?264|X264|H264)\b/.test(hay)) return 'avc'
  if (/\b(?:MPEG-?2|XVID|DIVX)\b/.test(hay)) return 'mpeg'
  return opts.assumeDefaults ? ASSUMED_CODEC : ''
}

/**
 * Where the video came from, as a label rather than a score.
 *
 * `scoreDisc`/`scoreWeb` already answer this question numerically for ranking, but a number
 * cannot say *which* kind of source a release is, and the variety ordering needs to tell a
 * remux from a Blu-ray encode from a WEB rip in order to spread them. Deliberately built on
 * the same patterns as those two, so a release can never be scored as one thing and
 * displayed as another.
 *
 * Ordered strongest-source-first: `REMUX` is checked before the general Blu-ray pattern
 * because a remux title almost always says "BD" too, and WEB is only consulted when no disc
 * marker is present — the same precedence `scoreWeb` uses.
 *
 * @param {string} [title]
 * @param {any} [parsed]
 * @returns {'remux' | 'bd' | 'webdl' | 'webrip' | 'tv' | 'dvd' | 'unknown'}
 */
export function detectSourceClass (title, parsed = null) {
  const hay = buildHaystack(title, parsed)
  if (/\b(?:BDREMUX|REMUX)\b/.test(hay)) return 'remux'
  if (/\b(?:BLURAY|BLU-RAY|BD(?:RIP)?)\b/.test(hay)) return 'bd'
  if (/\bWEB-?DL\b/.test(hay)) return 'webdl'
  if (/\bWEBRIP\b/.test(hay)) return 'webrip'
  if (/\bHDTV\b/.test(hay)) return 'tv'
  if (/\b(?:DVDRIP|DVD)\b/.test(hay)) return 'dvd'
  return 'unknown'
}

/**
 * The streaming service a web release states it came from (`[CR WEB-DL]`, `.NF.WEB-DL.`,
 * `AMZN`, `HIDIVE`), or '' when it states none. Long service names count wherever they stand
 * as their own token; the two- and three-letter codes (CR, NF, ADN, ...) also spell ordinary
 * words, so they count only when the name also carries a WEB source tag.
 * @param {string} [title]
 * @returns {string} display name, e.g. 'Crunchyroll'
 */
export function detectStreamingService (title) {
  const hay = ` ${String(title || '').toUpperCase().replace(/[[\](){}._+-]/g, ' ').replace(/\s+/g, ' ')} `
  for (const [name, re] of STREAMING_SERVICE_NAMES) if (re.test(hay)) return name
  if (!/ WEB(?: ?DL| ?RIP)? /.test(hay)) return ''
  for (const [name, re] of STREAMING_SERVICE_CODES) if (re.test(hay)) return name
  return ''
}

/**
 * Every token `detectStreamingService` reads, removed from a display name once the service is shown as its own chip (owner
 * 2026-11-01: the name should not repeat what the labels say, e.g. "[CR]" beside a Crunchyroll chip).
 * @param {string} [text]
 */
export function stripStreamingServiceTokens (text) {
  return String(text || '').replace(/(^|[\s[\](){}._+-])(?:CRUNCHYROLL|NETFLIX|AMZN|DSNP|HIDIVE|HULU|ABEMA|B-?GLOBAL|BILIBILI(?:[\s._-]+INTERNATIONAL)?|BSTATION|BAHA|U-?NEXT|FUNIMATION|IQIYI|TVER|WETV|TENCENT|VIKI|SHAHID|ATVP|VRV|MGTV|KKTV|ANIMAX|ANI-?ONE|ANIMELAB|WAKANIM|LINETV|ANIMEONEGAI|CR|NF|AMZ|DSNY|ADN|HMAX|FUNI|IQ|DMM|HAMI|WAKA|BILI)(?=$|[\s[\](){}._+-])/gi, '$1')
}

/**
 * Service names unambiguous on their own (the haystack is upper-case, separators as spaces). Every service the benchmark
 * corpora name beside a WEB tag (34,081 such release names, 2026-11-02), so each gets its own chip and colour.
 */
const STREAMING_SERVICE_NAMES = Object.freeze([
  ['Crunchyroll', / CRUNCHYROLL /],
  ['Netflix', / NETFLIX /],
  ['Amazon', / AMZN /],
  ['Disney+', / DSNP /],
  ['HIDIVE', / HIDIVE /],
  ['Hulu', / HULU /],
  ['ABEMA', / ABEMA /],
  ['Bilibili', / (?:B GLOBAL|BILIBILI|BSTATION) /],
  ['Bahamut', / BAHA /],
  ['U-NEXT', / U NEXT /],
  ['Funimation', / FUNIMATION /],
  ['iQIYI', / IQIYI /],
  ['TVer', / TVER /],
  ['WeTV', / (?:WETV|TENCENT) /],
  ['Viki', / VIKI /],
  ['Shahid', / SHAHID /],
  ['Apple TV+', / ATVP /],
  ['VRV', / VRV /],
  ['MGTV', / MGTV /],
  ['KKTV', / KKTV /],
  ['Animax', / ANIMAX /],
  ['Ani-One', / ANI ONE /],
  ['AnimeLab', / ANIMELAB /],
  ['Wakanim', / WAKANIM /],
  ['LINE TV', / LINETV /],
  ['AnimeOnegai', / ANIMEONEGAI /]
])
/** Short codes that are a service only beside a WEB tag. */
const STREAMING_SERVICE_CODES = Object.freeze([
  ['Crunchyroll', / CR /],
  ['Netflix', / NF /],
  ['Amazon', / AMZ /],
  ['Disney+', / DSNY /],
  ['ADN', / ADN /],
  ['Max', / HMAX /],
  ['Funimation', / FUNI /],
  ['iQIYI', / IQ /],
  ['DMM', / DMM /],
  ['Hami Video', / HAMI /],
  ['Wakanim', / WAKA /],
  ['Bilibili', / BILI /]
])

/**
 * @param {string} [title]
 * @param {any} [parsed]
 * @param {{ assumeDefaults?: boolean }} [opts] see `detectCodec`
 * @returns {string} 'flac' | 'opus' | 'eac3' | 'aac' | 'ac3' | 'mp3' | ''
 */
export function detectAudio (title, parsed = null, opts = {}) {
  const hay = buildHaystack(title, parsed)
  if (/\b(?:FLAC|TRUEHD|TRUE-HD|DTS-?HD(?:\s*MA)?|DTSMA|MLP)\b/.test(hay)) return 'flac'
  if (/\bOPUS\b/.test(hay)) return 'opus'
  // EAC3 / DDP before AAC and before plain AC3
  if (/\b(?:E-?AC-?3|EAC3|DDP(?:\d(?:\.\d)?)?)\b/.test(hay)) return 'eac3'
  if (/\bAAC\b/.test(hay)) return 'aac'
  if (/\b(?:AC-?3|DD(?:\d(?:\.\d)?)?)\b/.test(hay)) return 'ac3'
  if (/\bMP3\b/.test(hay)) return 'mp3'
  return opts.assumeDefaults ? ASSUMED_AUDIO : ''
}

const VIDEO_FILE_NAME = /\.(?:mkv|mp4|m4v|avi|mov|webm|wmv|ogm|ogv|rmvb|flv|m2ts|mts|ts)$/i

/**
 * A disc dumped whole, rather than a release of episodes.
 *
 * `[BDMV] Death Note`, `Steins;Gate 2xBD50 2xBD25`, a `.iso` of a Blu-ray: these carry no
 * playable episode file at all — the viewer gets a directory tree with an `.m2ts` stream per
 * title and no idea which is which. They are legitimate to *offer*, and they rank on their
 * own merits; what they must not do is claim one of the slots the head reserves for showing
 * a viewer a different **kind** of release, because "a raw disc" is not a kind anyone is
 * choosing between when they pick an encode.
 *
 * This used to be caught by accident: a disc dump names no codec and its `BDMV` / `BD50`
 * tokens are not the `BD` the source detector looks for, so it fell out of a predicate that
 * was really asking "did we read anything at all?". Naming it directly is what lets that
 * predicate stop rejecting ordinary untagged releases along with it.
 *
 * @param {string} [title]
 * @param {any} [parsed]
 * @returns {boolean}
 */
export function isRawDiscImage (title, parsed = null) {
  // A name ending in a video file's extension is that one video file, whatever its source tags say
  // (`The Disappearance of Haruhi Suzumiya[1080p,BDMV,5.1_flac].mkv`, a remux of the disc): a disc
  // dump is a directory tree or an image, never a single `.mkv`.
  if (VIDEO_FILE_NAME.test(String(title || '').trim())) return false
  const hay = buildHaystack(title, parsed)
  // Disc-capacity notation is routinely written `2xBD50`, so a leading word boundary would
  // miss the multi-disc case that names it most explicitly. A CRC32 tag that ends in one
  // (`[15BDBD66]`, `[E8BFBD25]`) is a checksum, not a disc: a bracket and four hex digits
  // right before it make it the tail of a bracketed eight-digit checksum (`BD50BD25` stays a disc).
  if (/(?<![[(][0-9A-F]{4})BD(?:25|50|66|100)\b/.test(hay)) return true
  return /\b(?:BDMV|BD[_-]?ISO|DVD[_-]?ISO|ISO|VIDEO_TS|AVCHD)\b/.test(hay) || /\.ISO\b/.test(hay)
}

/** Minimum aggregate archive payload size (15 MiB) to distinguish real video archives from subtitle/script/OST zips. */
export const EXTERNAL_ARCHIVE_MIN_BYTES = 15 * 1024 * 1024

const RAW_DISC_FILE_PATH = /(?:^|\/)(?:bdmv|video_ts|certificate)\/|\.(?:iso|img|mdf|nrg|bdmv|mpls|clpi|ifo|bup)$/i
const LEGACY_EXTERNAL_VIDEO_PATH = /\.(?:rmvb|rm|m2v|divx|dat|f4v|tp|trp|mts|nsv|vcd|svcd|bik|ivf)$/i
const ARCHIVE_FILE_PATH = /\.(?:rar|7z|zip|tar|tgz|r\d{2})$|\.tar\.(?:gz|bz2|xz|zst)$/i
const NON_VIDEO_ARCHIVE_SUFFIX = /\b(?:subs?|subtitles?|scripts?|fonts?|chapters?|ost|soundtrack|music|cd\s*\d*|scans?|booklet|artbook|manga|novel|drama\s*cd|vost)\b[^/]*\.(?:rar|7z|zip|tar|tgz|r\d{2})$/i
const NON_VIDEO_ARCHIVE_TITLE = /\b(?:subs?\s*(?:only|pack|v\d+)?|subtitles?\s*(?:only|pack)?|scripts?|fonts?|chapters?|ost|original\s+soundtrack|soundtrack|character\s+song|drama\s*cd|scans?|booklet|artbook|manga|light\s*novel)\b/i
const EXPLICIT_VIDEO_ARCHIVE_HINT = /\b(?:rmvb|rm|mkv|mp4|avi|ogm|flv|wmv|divx|xvid|dvdrip|bdrip|webrip|hdtv|tvrip|raws?|480p|576p|720p|1080p|x26[45]|h\.?26[45]|hevc|avc)\b/i

/** Whether a manifest path belongs to a raw Blu-ray / DVD disc tree or disc image. */
export function isRawDiscFilePath (path) {
  return RAW_DISC_FILE_PATH.test(String(path || '').replace(/\\/g, '/'))
}

/** Whether a manifest path is a legacy / non-browser video container playable in external players (MPV/VLC). */
export function isLegacyExternalVideoPath (path) {
  return LEGACY_EXTERNAL_VIDEO_PATH.test(String(path || '').trim())
}

/** Whether a manifest path is an archive container (`.rar`, `.7z`, `.zip`, `.tar`, split `.r00`). */
export function isArchiveFilePath (path) {
  return ARCHIVE_FILE_PATH.test(String(path || '').trim())
}

/**
 * Guard against subtitle-only / OST / scan / booklet archives (`[Moozzi2] ... Subs v2.zip`):
 * an archive whose title or filename names non-video material (without an explicit video-source
 * release framing) must never be delivered as an episode archive.
 */
export function isNonVideoArchiveTitle (text) {
  const s = String(text || '').trim()
  if (!s) return false
  if (NON_VIDEO_ARCHIVE_SUFFIX.test(s)) return true
  return NON_VIDEO_ARCHIVE_TITLE.test(s) && !EXPLICIT_VIDEO_ARCHIVE_HINT.test(s)
}

/**
 * Classify a release that cannot play in Shiru's built-in player but CAN be downloaded and opened in
 * an external player (MPV/VLC/MPC-HC) or extracted:
 *   - `'raw_disc'`: BDMV / VIDEO_TS / ISO / BD25 / BD50 / DVD_ISO disc dumps
 *   - `'legacy_container'`: `.rmvb`, `.rm`, `.divx`, `.m2v`, `.dat`, `.f4v`, etc.
 *   - `'archive'`: `.rar` / `.7z` / `.zip` video archives (never subtitle/OST/scan packs)
 * Returns `null` if the release does not match any external-player fallback category.
 *
 * @param {{ title?: string, parsed?: any, files?: Array<{ path?: string, name?: string, length?: number, size?: number }> }} input
 * @returns {'raw_disc' | 'legacy_container' | 'archive' | null}
 */
export function classifyExternalPlayerRelease ({ title = '', parsed = null, files = [] } = {}) {
  const list = Array.isArray(files) ? files : []
  const paths = list.map((f) => String(f?.path || f?.name || '').replace(/\\/g, '/')).filter(Boolean)
  if (isRawDiscImage(title, parsed) || paths.some(isRawDiscFilePath)) return 'raw_disc'
  if (paths.some(isLegacyExternalVideoPath)) return 'legacy_container'
  const archiveFiles = list.filter((f) => {
    const p = String(f?.path || f?.name || '').replace(/\\/g, '/')
    return isArchiveFilePath(p) && !isNonVideoArchiveTitle(p)
  })
  if (archiveFiles.length && !isNonVideoArchiveTitle(title)) {
    const sized = archiveFiles.map((f) => Number(f?.length ?? f?.size)).filter((n) => Number.isFinite(n) && n > 0)
    const totalBytes = sized.reduce((sum, n) => sum + n, 0)
    if (!sized.length || totalBytes >= EXTERNAL_ARCHIVE_MIN_BYTES) return 'archive'
  }
  return null
}

/**
 * @param {string} [title]
 * @param {any} [parsed]
 */
function buildHaystack (title, parsed) {
  const parts = [
    title,
    parsed?.raw?.file_name,
    parsed?.videoResolution,
    flatTerm(parsed?.raw?.video_term),
    flatTerm(parsed?.raw?.audio_term),
    parsed?.raw?.video_resolution
  ]
  return parts.filter(Boolean).join(' ').toUpperCase()
}

/** @param {string|string[]|undefined} term */
function flatTerm (term) {
  if (!term) return ''
  return Array.isArray(term) ? term.join(' ') : String(term)
}

/**
 * @param {string} hay
 * @param {string[]} [preferredCodecs]
 * @param {boolean} assumeDefaults
 */
function scoreCodecDetailed (hay, preferredCodecs, assumeDefaults) {
  let id = ''
  if (/\bAV1\b/.test(hay)) id = 'av1'
  else if (/\b(?:HEVC|H\.?265|X265|H265)\b/.test(hay)) id = 'hevc'
  else if (/\b(?:AVC|H\.?264|X264|H264)\b/.test(hay)) id = 'avc'
  else if (/\b(?:MPEG-?2|XVID|DIVX)\b/.test(hay)) id = 'mpeg'

  let assumed = false
  if (!id && assumeDefaults) {
    id = 'avc'
    assumed = true
  }

  const base = { av1: 40, hevc: 30, avc: 12, mpeg: 0 }[id] ?? (assumed ? 12 : 8)

  // Boost / demote relative to user preferred codec order
  const order = Array.isArray(preferredCodecs) && preferredCodecs.length
    ? preferredCodecs.map((c) => String(c).toLowerCase())
    : null
  if (order && id) {
    const idx = order.indexOf(id)
    if (idx >= 0) {
      const boost = Math.max(0, (order.length - idx) * 6)
      return { id, score: base + boost - 6, assumed }
    }
  }
  return { id, score: base, assumed }
}

/** @param {string} hay */
function scoreBitDepth (hay) {
  if (/\b(?:10[\s-]?BIT|HI10P?|10BITS)\b/.test(hay)) return 12
  // AV1 anime encodes are 10-bit essentially without exception, and groups rarely bother
  // tagging it because it is the format's default. Scoring only the explicit tag handed
  // HEVC a free +12 it did not earn: on Spy x Family an HEVC 10-bit encode beat an AV1 one
  // by exactly 2 points, purely because the AV1 release did not spell out a property it
  // certainly had.
  if (/\bAV1\b/.test(hay)) return 12
  return 0
}

/** Blu-ray / Remux / BD — often large quality & size swings vs WEB. */
function scoreDisc (hay) {
  if (/\b(?:BDREMUX|REMUX)\b/.test(hay)) return 20
  if (/\b(?:BLURAY|BLU-RAY|BD(?:RIP)?)\b/.test(hay)) return 16
  return 0
}

/**
 * WEB family: WEB-DL (untouched) > WEBRip (re-encode) > HDTV / DVD / unknown.
 * Skipped when a disc source is present so Blu-ray isn't double-counted.
 */
function scoreWeb (hay) {
  if (scoreDisc(hay)) return 0
  if (/\bWEB-?DL\b/.test(hay)) return 12
  if (/\bWEBRIP\b/.test(hay)) return 6
  if (/\bHDTV\b/.test(hay)) return 4
  if (/\b(?:DVDRIP|DVD)\b/.test(hay)) return 2
  return 3
}


/**
 * @param {string} hay
 * @param {boolean} assumeDefaults
 */
function scoreAudioDetailed (hay, assumeDefaults) {
  let id = ''
  let score = 4
  if (/\b(?:FLAC|TRUEHD|TRUE-HD|DTS-?HD(?:\s*MA)?|DTSMA|MLP)\b/.test(hay)) {
    id = 'flac'
    score = 10
  } else if (/\bOPUS\b/.test(hay)) {
    id = 'opus'
    score = 7
  } else if (/\b(?:E-?AC-?3|EAC3|DDP(?:\d(?:\.\d)?)?)\b/.test(hay)) {
    // Dolby Digital Plus — typically better than AAC stereo fansub tracks
    id = 'eac3'
    score = 6
  } else if (/\bAAC\b/.test(hay)) {
    id = 'aac'
    score = 5
  } else if (/\b(?:AC-?3|DD(?:\d(?:\.\d)?)?)\b/.test(hay)) {
    id = 'ac3'
    score = 3
  } else if (/\bMP3\b/.test(hay)) {
    id = 'mp3'
    score = 1
  } else if (assumeDefaults) {
    id = 'aac'
    score = 5
    return { id, score, assumed: true }
  }
  return { id, score, assumed: false }
}

/**
 * @param {string} hay
 * @param {any} parsed
 * @param {string} [preferred]
 */
function scoreResolution (hay, parsed, preferred) {
  const got = detectResolution(hay, parsed)
  const want = String(preferred || '').replace(/p$/i, '')
  if (want && got) {
    if (got === want) return 15
    if (Number(got) > Number(want)) return 8
    return 0
  }
  if (!got) return 4
  if (got === '2160') return 10
  if (got === '1080') return 15
  if (got === '720') return 8
  if (got === '576' || got === '540' || got === '480') return 3
  return 4
}

/**
 * @param {string} hay
 * @param {any} parsed
 * @returns {string}
 */
export function detectResolution (hay, parsed) {
  const fromParsed = String(
    parsed?.videoResolution ||
    parsed?.video_resolution ||
    parsed?.raw?.video_resolution ||
    ''
  ).replace(/p$/i, '')
  if (/^(2160|1080|720|576|540|480)$/.test(fromParsed)) return fromParsed
  const m = String(hay || '').match(/\b(2160|1080|720|576|540|480)P?\b/i)
  if (m) return m[1]
  // A tier glued to its source word (`[Cleo] Ghost Hunt [Dual Audio 10bit DVD576p]`, `BD1080p`): read once 576 joined the ladder, such a
  // copy fell behind a `1024x576` one of the same tier (round 21 replay r576arm-138b015, 5 Ghost Hunt answers).
  const glued = String(hay || '').match(/(?:dvd|bd|bdrip|web|webrip|hdtv)(2160|1080|720|576|540|480)p\b/i)
  if (glued) return glued[1]
  // A frame size states the tier by its height (`[BDRip 1920x1080 HEVC]`, `1440x1080`, `(1280x720 x264)`): read by nothing above, such a
  // copy fell to the resolution ladder's unlabelled last rung (coordinator #171 trace: SeaDex's [Metal] Kuma Miko `BD 1920x1080`, 22
  // seeders, never ranked behind HorribleSubs' 1080p). A PAL DVD's 576 lines are a tier of their own, between 720 and 540 (round 21:
  // build 275bddf2 delivered a 480p-or-lower copy beside a seeded 576 one in 1,353 answers, e.g. Eiken's SeaDex-best `[L33T] DVD 576p`).
  return frameSizeTier(fromParsed) || frameSizeTier(hay)
}

/** The tier a `WIDTHxHEIGHT` frame size states, or '' (heights between the tiers state none). @param {string} text */
function frameSizeTier (text) {
  const f = /(?:^|[^\d])\d{3,4}\s*[x×]\s*(\d{3,4})(?!\d)/i.exec(String(text || ''))
  const h = f ? Number(f[1]) : 0
  return h >= 2000 ? '2160' : h >= 1000 ? '1080' : h >= 700 ? '720' : h === 576 ? '576' : h === 540 ? '540' : h === 480 ? '480' : ''
}

/**
 * The release carries a second audio track (Japanese plus a dub): "Dual Audio", "Multi
 * Audio", "Multi-Dub", "Dual" standing alone in a bracket. A small bonus in the score (owner
 * C8: "a bonus, not heavily wanted"), never a gate.
 *
 * Read off the title and the parse's audio terms. The bare word "Dual" counts only as a
 * whole bracketed element, so a title word like "Synduality" or "Dual Masters" never does.
 *
 * @param {string} [title]
 * @param {any} [parsed]
 * @returns {boolean}
 */
export function isDualAudioRelease (title, parsed = null) {
  const terms = [parsed?.audio_term, parsed?.audioTerm].flat().filter(Boolean).map(String)
  const hay = [String(title || ''), ...terms].join(' ')
  if (/(?:^|[\s[(_.+,-])(?:Dual|Multi)[\s_.-]?(?:Audio|Dub)(?:$|[\s\])_.+,-])/i.test(hay)) return true
  return /[[(]\s*Dual\s*[\])]/i.test(hay) || terms.some((t) => /^dual$/i.test(t.trim()))
}

/**
 * A 5.1 or 7.1 audio track, as the name states it: a channel layout next to an audio codec
 * (`DDP5.1`, `AAC 5.1`, `FLAC 7.1`) or spelled out (`5.1ch`, `6ch`). A bare `5.1` is not
 * enough, since a title can carry it as a season or a volume.
 * @param {string} [title]
 * @param {any} [parsed]
 */
export function isSurroundAudioRelease (title, parsed = null) {
  const terms = [parsed?.audio_term, parsed?.audioTerm].flat().filter(Boolean).map(String)
  const hay = [String(title || ''), ...terms].join(' ')
  if (/(?:^|[\s[(_.+,-])(?:DDP?\+?|DD|E-?AC-?3|AC-?3|AAC(?:-?LC)?|DTS(?:-?HD(?:[\s.-]?MA)?|-?X)?|TrueHD|Atmos|FLAC|Opus|L?PCM)[\s_.-]?[57]\.1(?![\d.])/i.test(hay)) return true
  return /(?:^|[\s[(_.+,-])(?:[57]\.1[\s_.-]?(?:ch|channels?|surround)|[68]ch)(?:$|[\s\])_.+,-])/i.test(hay)
}

/**
 * Exact resolution gate for modal display / AutoGrab hard filter.
 * Empty wantRes ("Any") matches everything. Unknown resolution does not match a specific tier.
 * @param {string} [title]
 * @param {any} [parsed]
 * @param {string} [wantRes] e.g. '1080' or '1080p'
 * @returns {boolean}
 */
export function matchesPreferredResolution (title, parsed, wantRes) {
  const want = String(wantRes || '').replace(/p$/i, '').trim()
  if (!want) return true
  return detectResolution(title, parsed) === want
}

/**
 * Preferred resolution first, then lower tiers, then higher — so AutoGrab can fall back
 * when nothing exists at the chosen res without immediately taking a 2160p remux for a
 * 1080p preference (or the reverse). Empty preference → no steps (caller keeps the pool).
 * @param {string} [preferred] e.g. '1080' or '1080p'
 * @returns {string[]}
 */
export function resolutionLadder (preferred) {
  const want = String(preferred || '').replace(/p$/i, '').trim()
  if (!want) return []
  const order = ['2160', '1080', '720', '576', '540', '480']
  const idx = order.indexOf(want)
  if (idx < 0) return [want]
  return [...order.slice(idx), ...order.slice(0, idx).reverse()]
}

/**
 * Fansub revision (v2 / v3 / 01v2). Defaults to 1 when absent.
 * @param {string} [title]
 * @param {any} [parsed]
 * @returns {number}
 */
export function detectReleaseVersion (title, parsed = null) {
  const fromParsed = parsed?.release_version ?? parsed?.releaseVersion ?? parsed?.raw?.release_version
  if (fromParsed != null && String(fromParsed).trim() !== '') {
    const n = parseInt(String(fromParsed).replace(/^v/i, ''), 10)
    if (Number.isFinite(n) && n >= 1 && n <= 99) return n
  }
  const hay = [
    title,
    parsed?.file_name,
    parsed?.raw?.file_name,
    parsed?.episode_number,
    parsed?.episodeNumber
  ].filter(Boolean).join(' ')
  // "01v2", "13v3" (common Erai / SubsPlease)
  const glued = hay.match(/\b\d{1,4}v(\d{1,2})\b/i)
  if (glued) {
    const n = parseInt(glued[1], 10)
    if (Number.isFinite(n) && n >= 1 && n <= 99) return n
  }
  // Standalone "v2" / "[v3]" — not AV1 / HEVC
  const stand = hay.match(/(?:^|[\s\[(_./-])v(\d{1,2})(?=[\s\])_./-]|$)/i)
  if (stand) {
    const n = parseInt(stand[1], 10)
    if (Number.isFinite(n) && n >= 1 && n <= 99) return n
  }
  return 1
}
