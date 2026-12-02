/**
 * Which files of a release belong to an episode beside its video: the app's rule for what a download takes with the wanted videos
 * (owner 2026-11-11: "by default you should only download the episode and thats it"), and so what the server counts as one episode's
 * download size (seasonal/grab/verifiedSelection.js `selectedFilesSizeVerdict`).
 *
 * Copied unchanged from the app's common/modules/torrentSelection.js (Shiru 5df6cc735; the rule is from 037ae4dd): `pathOf`,
 * `indexList`, the side-file kinds, `sideFileKind` and `episodeCompanions`. The rest of that module (what a torrent is wanted for,
 * the Downloads list, bringing files in) needs the app's torrentDelivery.js and is not on the server. When a re-sync brings
 * torrentSelection.js itself, this file becomes a re-export of it.
 */
import { isVideoFilePath } from './anime/videoFiles.js'
import { dangerousTorrentFileIndexes } from './torrentSafety.js'

/** @param {any} file */
const pathOf = (file) => String(file?.path || file?.name || '')

/** @param {unknown} values @returns {number[]} whole, non-negative indexes */
function indexList (values) {
  const list = values == null || typeof values[Symbol.iterator] !== 'function' ? [] : [...values]
  return [...new Set(list.map(Number).filter((index) => Number.isInteger(index) && index >= 0))]
}

/** The kinds of file that can belong to an episode beside its video. Everything else is 'other'. */
const SIDE_FILE_EXTENSIONS = {
  // `.sub` comes with its `.idx`; `.sup` is a Blu-ray picture subtitle track
  subtitle: ['ass', 'ssa', 'srt', 'vtt', 'sub', 'idx', 'sup'],
  font: ['ttf', 'ttc', 'otf', 'otc', 'woff', 'woff2'],
  audio: ['mka', 'flac', 'mp3', 'aac', 'ac3', 'eac3', 'dts', 'opus', 'ogg', 'wav']
}
const SIDE_KIND_BY_EXTENSION = new Map(Object.entries(SIDE_FILE_EXTENSIONS).flatMap(([kind, list]) => list.map((ext) => [ext, kind])))
/** A folder that holds a release's fonts. */
const FONT_FOLDER = /^(fonts?|attachments?)$/

/**
 * @param {string} path a file's path inside a release
 * @returns {'subtitle' | 'font' | 'audio' | null} null: a video, or a file that never comes by itself
 */
export function sideFileKind (path) {
  const match = /\.([^./\\]+)$/.exec(String(path || ''))
  return /** @type {any} */ (match ? SIDE_KIND_BY_EXTENSION.get(match[1].toLowerCase()) : null) || null
}

/** @param {string} path @returns {string[]} its folders and name, lower-cased */
const foldedParts = (path) => String(path || '').replace(/\\/g, '/').split('/').filter(Boolean).map((part) => part.toLocaleLowerCase())
/** @param {string[]} parts @param {string[]} start */
const startsWithParts = (parts, start) => start.length <= parts.length && start.every((part, at) => parts[at] === part)

/**
 * The files that belong to the wanted videos and come with them: by what a release looks like on disk, never by a file's claim.
 * - A subtitle or audio file named after the video ("Show - 01.mkv": "Show - 01.ass", "Show - 01.eng.srt", "Show - 01 [5.1].mka"),
 *   anywhere in the release, or lying in a folder named exactly like the video ("Subs/Show - 01/2_English.srt").
 * - A font beside the video or beside one of its subtitles, or in a Fonts / Font / Attachments folder right under such a folder
 *   ("ENG Subs/fonts/x.ttf" when "ENG Subs/Show - 01.eng.ass" is the episode's), or right under one of the folders above the video
 *   ("Pack/Fonts/x.ttf" for "Pack/Season 1/01.mkv"; not "Pack/Extras/Fonts/x.ttf").
 * - In a release with exactly one video: every subtitle, font and audio file.
 * Never: an archive, a disk image, a picture, a document, a text file, another video.
 * @param {any[]} files the torrent's files, in its own order @param {Iterable<number>} wanted the wanted videos
 * @returns {Set<number>}
 */
export function episodeCompanions (files, wanted) {
  const list = Array.isArray(files) ? files : []
  const refused = new Set(dangerousTorrentFileIndexes(list))
  const live = (index) => !!list[index] && !list[index]._destroyed && !refused.has(index)
  const videos = list.flatMap((file, index) => live(index) && isVideoFilePath(pathOf(file)) ? [index] : [])
  const kept = indexList(wanted).filter((index) => videos.includes(index)).map((index) => {
    const parts = foldedParts(pathOf(list[index]))
    return { dir: parts.slice(0, -1), stem: (parts.at(-1) || '').replace(/\.[^.]+$/, '') }
  })
  const companions = new Set()
  if (!kept.length) return companions
  const side = list.flatMap((file, index) => {
    const kind = live(index) ? sideFileKind(pathOf(file)) : null
    if (!kind) return []
    const parts = foldedParts(pathOf(file))
    return [{ index, kind, dir: parts.slice(0, -1), name: parts.at(-1) || '' }]
  })
  if (videos.length === 1) return new Set(side.map((file) => file.index))
  // Where an episode's fonts may lie: the video's folder, and the folder of each subtitle that belongs to it.
  const fontHomes = kept.map((video) => video.dir)
  for (const file of side) {
    if (file.kind === 'font') continue
    const belongs = kept.some((video) => {
      if (!video.stem) return false
      // "01.mkv" owns "01.ass" and "01.eng.ass", never "010.ass": what follows the video's name is not a letter or a digit.
      const named = file.name.startsWith(video.stem) && !/[\p{L}\p{N}]/u.test(file.name.charAt(video.stem.length))
      return named || file.dir.includes(video.stem)
    })
    if (!belongs) continue
    companions.add(file.index)
    if (file.kind === 'subtitle') fontHomes.push(file.dir)
  }
  const sameParts = (a, b) => a.length === b.length && startsWithParts(a, b)
  for (const file of side) {
    if (file.kind !== 'font') continue
    const belongs =
      // beside the video or one of its subtitles, or in a fonts folder right under that folder
      fontHomes.some((home) => sameParts(file.dir, home) || (file.dir.length > home.length && FONT_FOLDER.test(file.dir[home.length]) && startsWithParts(file.dir, home))) ||
      // or in a fonts folder right under one of the folders above the video (a pack's own Fonts folder)
      kept.some((video) => video.dir.some((_, depth) => file.dir.length > depth && FONT_FOLDER.test(file.dir[depth]) && startsWithParts(file.dir, video.dir.slice(0, depth))))
    if (belongs) companions.add(file.index)
  }
  return companions
}
