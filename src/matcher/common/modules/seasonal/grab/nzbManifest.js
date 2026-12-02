/**
 * An NZB is a manifest. It names every file of the post (in its subject) and every segment's byte count before a single article is
 * fetched, so a Usenet candidate is checked and selected by its files exactly as a torrent is: the walk's own inspection
 * (`manifestInspection`) reads the manifest built here, its file selection decides what downloads, and the selection's bytes are
 * what the size preference measures. Pure and network-free: AutoGrab, the Electron downloader and the strict benchmark share it.
 *
 * - A file's name comes from its subject (the quoted name, `fileNameFromSubject`); its length from the decoded byte count a
 *   Nyuu / Anime Tosho subject ends with (`yEnc (1/516) 369428089`), else the sum of its segments' article bytes (yEnc adds ~2%,
 *   so a post without the count reads slightly larger, never smaller).
 * - PAR2 volumes are repair data, not content: they are left out of the manifest and kept beside the files they repair
 *   (`nzbSelectedFiles`), as SABnzbd fetches them only to repair.
 * - A post whose content is only archive parts (`.rar`, `.r00`, `.7z`, `.001`, `.zip`) hides its file names inside the archive.
 *   Its manifest is the archive set (`archive`), and only the set's own name can name the target (`nzbArchiveProof`).
 */
import { isVideoFilePath } from '../../anime/videoFiles.js'

/**
 * @typedef {{ number: number, bytes: number, messageId: string }} NzbSegment
 * @typedef {{ subject: string, groups: string[], segments: NzbSegment[] }} NzbFile
 */

/**
 * Parse an NZB into its title and files. Hand-rolled rather than a DOM parser: it runs in the Electron main process too, which has
 * no DOM, and an NZB is a flat, predictable document.
 * @param {string} xml
 * @returns {NzbFile[]}
 */
export function parseNzb (xml) {
  /** @type {NzbFile[]} */
  const files = []
  const fileRe = /<file\b([^>]*)>([\s\S]*?)<\/file>/gi
  let m
  while ((m = fileRe.exec(String(xml || '')))) {
    const attrs = m[1]
    const inner = m[2]
    const subject = decodeEntities(/subject="([^"]*)"/i.exec(attrs)?.[1] || '')
    const groups = [...inner.matchAll(/<group>([^<]+)<\/group>/gi)].map((g) => g[1].trim())
    /** @type {NzbSegment[]} */
    const segments = []
    const segRe = /<segment\b([^>]*)>([^<]*)<\/segment>/gi
    let s
    while ((s = segRe.exec(inner))) {
      const number = Number(/number="(\d+)"/i.exec(s[1])?.[1] || 0)
      const bytes = Number(/bytes="(\d+)"/i.exec(s[1])?.[1] || 0)
      const messageId = decodeEntities(s[2].trim())
      if (messageId) segments.push({ number, bytes, messageId })
    }
    segments.sort((a, b) => a.number - b.number)
    if (segments.length) files.push({ subject, groups, segments })
  }
  return files
}

/** The post's own title (`<meta type="title">`), or ''. */
export function nzbTitle (xml) {
  return decodeEntities(/<meta\b[^>]*type="title"[^>]*>([^<]*)<\/meta>/i.exec(String(xml || ''))?.[1] || '').trim()
}

/** @param {string} s */
function decodeEntities (s) {
  return String(s)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
}

/**
 * Name of a posted file. The subject is a human sentence; the filename inside it is conventionally quoted.
 * @param {string} subject
 */
export function fileNameFromSubject (subject) {
  const quoted = /"([^"]+)"/.exec(subject)?.[1]
  if (quoted) return quoted.trim()
  const bare = /\b([\w.\-+()[\]' ]+\.(?:mkv|mp4|avi|par2|rar|7z|zip))\b/i.exec(subject)?.[1]
  return bare ? bare.trim() : ''
}

/** True for a PAR2 index or recovery volume. */
export const isPar2Name = (/** @type {string} */ name) => /\.par2$/i.test(String(name || '').trim())

/** True for one part of an archive set: `.rar`, `.r00`, `.part01.rar`, `.7z`, `.7z.001`, `.zip`, `.z01`, a bare `.001`. */
export const isArchivePartName = (/** @type {string} */ name) => /\.(?:rar|r\d{2,3}|7z|zip|z\d{2}|\d{3})$/i.test(String(name || '').trim())

/**
 * The decoded size of one posted file: the byte count a Nyuu-style subject ends with (`yEnc (1/516) 369428089`), else its
 * segments' article bytes (which carry the yEnc overhead, so a little more than the file).
 * @param {NzbFile} file
 */
export function nzbFileBytes (file) {
  const stated = /\byEnc\s*\(\d+\/(\d+)\)\s+(\d+)\s*$/i.exec(String(file?.subject || ''))
  if (stated && Number(stated[1]) === file.segments.length) return Number(stated[2])
  return (file?.segments || []).reduce((n, s) => n + (Number(s.bytes) || 0), 0)
}

/**
 * The manifest of an NZB, in the shape the walk inspects (`{ name, files: [{ path, length }] }`), plus what it needs to download
 * a selection: each manifest file's index in the NZB (`nzbIndex`), the PAR2 files (`par2`, never in `files`) and, for a post
 * whose content is only archive parts, the archive set (`archive`: its name, the parts' NZB indexes and bytes).
 *
 * Paths sit under the post's title as a torrent's sit under its name (several files), or are the one file (a single file), the
 * shape Anime Tosho's file list of the torrent the post mirrors takes (candidateInspection.js). Returns null when nothing
 * but repair data is posted.
 *
 * @param {NzbFile[]} files `parseNzb`
 * @param {{ title?: string }} [opts] the post's title (`nzbTitle`), else the row's
 */
export function nzbManifest (files, { title = '' } = {}) {
  const named = (files || []).map((file, nzbIndex) => ({ nzbIndex, name: fileNameFromSubject(file.subject), length: nzbFileBytes(file) }))
  const par2 = named.filter((file) => isPar2Name(file.name))
  const content = named.filter((file) => !isPar2Name(file.name))
  if (!content.length) return null
  const root = String(title || '').replace(/[\\/]/g, '_').trim()
  const pathOf = (/** @type {string} */ name) => content.length === 1 || !root ? name : `${root}/${name}`
  const manifestFiles = content.map((file) => ({ path: pathOf(file.name || `file-${file.nzbIndex}`), length: file.length, nzbIndex: file.nzbIndex }))
  const archiveOnly = content.every((file) => isArchivePartName(file.name))
  return {
    name: content.length === 1 ? manifestFiles[0].path : (root || manifestFiles[0].path),
    files: manifestFiles,
    par2: par2.map((file) => ({ name: file.name, length: file.length, nzbIndex: file.nzbIndex })),
    archive: archiveOnly
      ? { name: archiveSetName(content.map((file) => file.name), root), nzbIndexes: content.map((file) => file.nzbIndex),
          bytes: content.reduce((n, file) => n + file.length, 0),
          complete: archiveSetComplete(content, (files || []).map((file) => file.subject)) }
      : null
  }
}

/**
 * What the NZB screen is handed for an NZB that arrived and holds nothing a downloader could use (`unusable`: why), in a manifest's
 * shape with no files: nothing but repair data ('repair_only': Anime Tosho's NZB 155585 of 2026-11-12, served cut off inside its one
 * video file, so the reader keeps its seven PAR2 files and no video), no file at all ('no_files'), or refused as not shaped like an
 * NZB by the door in front of the reader ('http_422'). Under `ledger.nzbUnusableRefused` such a post is not delivered on Anime
 * Tosho's file list of the torrent it mirrors (verifiedSelection.js `nzbDeliveryInspection`): that list proves the torrent's files,
 * and this post holds none of them. A fetch that failed (a timeout, a 404, a 5xx) is not this: its NZB never arrived.
 * @param {string} why
 */
export const unusableNzbManifest = (why) => ({ name: '', files: [], par2: [], archive: null, unusable: String(why || 'unusable') })

/** A failed NZB fetch's reasons that say the NZB arrived and is not usable (strict-usenet-fallback.mjs's receipt reasons). */
export const NZB_ARRIVED_UNUSABLE_REASONS = Object.freeze(['no_files', 'http_422'])

/**
 * Whether a post holds a whole archive set, so that its set name may prove it (`nzbDeliveryInspection`). An indexer that lists each
 * posted file as its own release (ameNZB, 2026-10-31/11-01: `[ILA]_Eat-Man_-_01.mkv.006` alone, `... - 01v2.part2.rar` alone, and
 * `[ILA]_Eat-Man_-_01.mkv.001` with the episode's PAR2 set but none of its other parts) answers part of a set, which no downloader can
 * extract: never a delivery. Complete means:
 *   - one set (every part shares one stem);
 *   - its volumes run from the first without a gap: `.part1.rar` .. `.partN.rar`; `.rar` then `.r00` .. `.rNN`; `.001` .. `.NNN`
 *     (also `.7z.001`, `.mkv.001`); `.z01` .. `.zNN` then `.zip`; or a lone `.rar` / `.7z` / `.zip` (one volume);
 *   - a multi-volume set ends on its last volume: at least two volumes, the last one smaller than the first (a splitter cuts
 *     fixed-size parts and only the last is short, so a set whose last part is full-size goes on past what the post holds);
 *   - every file the subjects count (`[i/N]`, PAR2 included) is in the NZB.
 * The size comparison needs the sizes: a set none of whose parts states one (never a parsed NZB, whose files always carry their
 * segments' bytes) is judged by its names alone.
 * @param {Array<{ name: string, length: number }>} parts the content files (no PAR2)
 * @param {string[]} subjects every posted file's subject
 */
export function archiveSetComplete (parts, subjects = []) {
  const files = (Array.isArray(parts) ? parts : []).map((file) => ({ name: String(file?.name || '').trim(), length: Number(file?.length) || 0 }))
  if (!files.length) return false
  const stems = new Set(files.map((file) => file.name.replace(/(?:\.part\d+)?\.(?:rar|r\d{2,3}|7z|zip|z\d{2})(?:\.\d{3})?$|\.\d{3}$/i, '').toLowerCase()))
  if (stems.size !== 1) return false
  const all = (/** @type {RegExp} */ re) => files.every((file) => re.test(file.name))
  const numberOf = (/** @type {RegExp} */ re, /** @type {any} */ file) => Number(re.exec(file.name)?.[1])
  /** The volumes in order, when they run from `first` without a gap; null otherwise. */
  const ordered = (/** @type {RegExp} */ re, /** @type {number} */ first, /** @type {any[]} */ list = files) => {
    const sorted = [...list].sort((a, b) => numberOf(re, a) - numberOf(re, b))
    return sorted.every((file, i) => numberOf(re, file) === first + i) ? sorted : null
  }
  /** @type {Array<{ name: string, length: number }> | null} */
  let volumes = null
  if (all(/\.part\d+\.rar$/i)) volumes = ordered(/\.part(\d+)\.rar$/i, 1)
  else if (all(/\.(?:rar|r\d{2,3})$/i)) {
    const heads = files.filter((file) => /\.rar$/i.test(file.name))
    const rest = ordered(/\.r(\d{2,3})$/i, 0, files.filter((file) => !/\.rar$/i.test(file.name)))
    volumes = heads.length === 1 && rest ? [heads[0], ...rest] : null
  } else if (all(/\.\d{3}$/i)) {
    const first = Math.min(...files.map((file) => numberOf(/\.(\d{3})$/i, file))) === 0 ? 0 : 1
    volumes = ordered(/\.(\d{3})$/i, first)
  } else if (all(/\.(?:zip|z\d{2})$/i)) {
    const heads = files.filter((file) => /\.zip$/i.test(file.name))
    const rest = ordered(/\.z(\d{2})$/i, 1, files.filter((file) => !/\.zip$/i.test(file.name)))
    volumes = heads.length === 1 && rest ? [...rest, heads[0]] : null
  } else if (files.length === 1 && /\.(?:7z|zip|rar)$/i.test(files[0].name)) volumes = files
  if (!volumes) return false
  const sized = volumes.every((file) => file.length > 0)
  if (!sized && volumes.some((file) => file.length > 0)) return false
  // One volume is whole only as a lone `.rar` / `.7z` / `.zip`; `.part1.rar` or `.001` alone opens a set it does not end.
  if (volumes.length === 1 ? !/\.(?:7z|zip|rar)$/i.test(volumes[0].name) || /\.part\d+\.rar$/i.test(volumes[0].name)
    : sized && !(volumes[volumes.length - 1].length < volumes[0].length)) return false
  const counted = Math.max(0, ...subjects.map((subject) => Number(/\[(\d+)\/(\d+)\]/.exec(String(subject || ''))?.[2] || 0)))
  return subjects.length >= counted
}

/**
 * The name an archive set states for itself: the parts' common stem (`[Group] Show - 01 [1080p].part01.rar` ->
 * `[Group] Show - 01 [1080p]`) when every part shares it, else the post's title. An obfuscated set (`a8f3c1e0.r00`) states
 * nothing of the work, and its proof fails on that name.
 * @param {string[]} names
 * @param {string} title
 */
function archiveSetName (names, title) {
  const stems = new Set(names.map((name) => String(name).replace(/(?:\.part\d+)?\.(?:rar|r\d{2,3}|7z|zip|z\d{2})(?:\.\d{3})?$|\.\d{3}$/i, '')))
  return stems.size === 1 ? [...stems][0] : title
}

/**
 * The NZB files a delivery of `selectedFileIndexes` (indexes into `manifest.files`) downloads, as NZB indexes: the selected
 * files, every other non-video file (subtitles, fonts, external audio: what the torrent client always fetches too), and the PAR2
 * set of each kept file (`name.par2`, `name.vol00+01.par2`, or the stem without its extension), or every PAR2 file when none is
 * named for a single kept file (one set for the whole post). An archive-only post downloads its whole set.
 *
 * @param {ReturnType<typeof nzbManifest>} manifest
 * @param {number[]} selectedFileIndexes
 * @returns {number[]} ascending NZB indexes
 */
export function nzbSelectedFiles (manifest, selectedFileIndexes) {
  if (!manifest) return []
  const keep = new Set()
  if (manifest.archive) {
    for (const index of manifest.archive.nzbIndexes) keep.add(index)
  } else {
    const selected = new Set(selectedFileIndexes || [])
    manifest.files.forEach((file, index) => {
      if (selected.has(index) || !isVideoFilePath(file.path)) keep.add(file.nzbIndex)
    })
  }
  const keptNames = manifest.files.filter((file) => keep.has(file.nzbIndex)).map((file) => leafName(file.path).toLowerCase())
  const stems = new Set(keptNames.flatMap((name) => [name, name.replace(/\.[^.]+$/, '')]))
  const par2Stem = (/** @type {string} */ name) => name.toLowerCase().replace(/(?:\.vol\d+[+-]\d+)?\.par2$/, '')
  const named = manifest.par2.filter((file) => stems.has(par2Stem(file.name)))
  const sets = new Set(manifest.par2.map((file) => par2Stem(file.name)))
  for (const file of named.length || sets.size !== 1 ? named : manifest.par2) keep.add(file.nzbIndex)
  return [...keep].sort((a, b) => a - b)
}

const leafName = (/** @type {string} */ path) => String(path || '').split('/').at(-1) || ''

/**
 * The NZB indexes a delivery downloads (`nzbSelectedFiles`) for a selection named by its files' leaf names (`item.nzbSelection`,
 * verifiedSelection.js): the screen selected from the NZB it read, or from Anime Tosho's file list of the torrent the post mirrors,
 * whose leaf names the post repeats. null when a name is not in this NZB, or names two of its files: the post is not the one proven,
 * and nothing is downloaded. An archive selection (`archive`) is the whole set, and needs an archive-only post.
 *
 * @param {ReturnType<typeof nzbManifest>} manifest
 * @param {{ files?: string[], archive?: boolean }} selection
 * @returns {number[] | null}
 */
export function nzbSelectionByNames (manifest, selection) {
  if (!manifest) return null
  if (selection?.archive === true) return manifest.archive ? nzbSelectedFiles(manifest, []) : null
  const names = (selection?.files || []).map((name) => String(name || '').toLowerCase())
  if (manifest.archive || !names.length) return null
  const indexes = []
  for (const name of names) {
    const found = manifest.files.flatMap((file, index) => leafName(file.path).toLowerCase() === name ? [index] : [])
    if (found.length !== 1) return null
    indexes.push(found[0])
  }
  return nzbSelectedFiles(manifest, indexes)
}

/**
 * The manifest the main process hands the renderer (`seasonal:nzbManifest`): `nzbManifest` of the fetched NZB, titled by the post
 * (`nzbTitle`), else by the row's title.
 * @param {string} xml
 * @param {string} [fallbackTitle]
 */
export function nzbManifestFromXml (xml, fallbackTitle = '') {
  return nzbManifest(parseNzb(xml), { title: nzbTitle(xml) || fallbackTitle })
}

/**
 * The NZB with only the files at `nzbIndexes` (`nzbSelectedFiles`), its head and every other byte left as posted: what SABnzbd /
 * NZBGet are handed so they fetch the selection, never the whole post. Throws when an index names no file.
 * @param {string} xml
 * @param {number[]} nzbIndexes
 */
export function trimNzb (xml, nzbIndexes) {
  const keep = new Set(nzbIndexes)
  let index = -1
  let kept = 0
  // Count only <file> blocks that parse into a file (parseNzb drops a block with no segment), so indexes agree with parseNzb's.
  const out = String(xml).replace(/<file\b[^>]*>[\s\S]*?<\/file>\s*/gi, (block) => {
    if (!/<segment\b[^>]*>[^<]*\S[^<]*<\/segment>/i.test(block)) return block
    index++
    if (keep.has(index)) { kept++; return block }
    return ''
  })
  if (kept !== keep.size) throw new Error('nzb_selection_unmatched')
  return out
}
