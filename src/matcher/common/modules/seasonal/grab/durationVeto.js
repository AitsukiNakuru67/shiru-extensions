import { isVideoFilePath } from '../../anime/videoFiles.js'
import { episodesFromFileName } from '../../anime/episodeFromName.js'
import { ANIMETOSHO_CATALOG_REFERENCE_VERSION, animetoshoCatalogReferenceUrl, fetchAnimetoshoRecord } from './catalogReference.js'
import { sameAnimetoshoFeedUrl } from './animetoshoHosts.js'
import { perFileFolderShape } from './benchmarkVerifier.js'

/**
 * A verified delivery whose one selected file runs for a length the target cannot have (`[ASW] Opus.COLORs - 01`, 24 minutes, for
 * the 4-minute music film COLORs; `[HorribleSubs] DD Hokuto no Ken - 01` of the 2013 series' 24-minute batch for the 2011 shorts):
 * the file is another work's, whatever its name proves. AnimeTosho's exact-hash record carries every file's MediaInfo, so the
 * length costs one GET and no download. A veto only: a length that fits proves nothing (sibling works share lengths), and no
 * record, no MediaInfo or no AniList length leaves the delivery as it was.
 */
export const DURATION_REFERENCE_VERSION = 'animetosho-hash-mediainfo-duration-v1'
// Pack records embed several KB of MediaInfo per file.
export const DURATION_REFERENCE_MAX_BYTES = 8 * 1024 * 1024
export const DURATION_CONFLICT = 'selected_file_duration_contradicts_target'

const hash = value => /^[a-f\d]{40}$/i.test(String(value || '')) ? String(value).toLowerCase() : null
const minutesOf = { h: 60, min: 1, mn: 1, s: 1 / 60, ms: 1 / 60000 }

/** MediaInfo's General `Duration` in minutes (`24 min 10 s`, `23mn 54s`, `1 h 30 min`, `00:23:54.000`), else null. */
export function mediainfoDurationMinutes (mediainfo) {
  const general = String(mediainfo || '').replace(/\r/g, '').split(/\n\s*\n/)[0]
  const line = general.match(/^Duration\s*:\s*(.+)$/m)?.[1]?.trim()
  if (!line) return null
  const parts = [...line.matchAll(/(\d+(?:\.\d+)?)\s*(h|min|mn|ms|s)\b/g)]
  if (parts.length) return parts.reduce((sum, [, value, unit]) => sum + Number(value) * minutesOf[unit], 0)
  const clock = line.match(/^(\d+):(\d\d):(\d\d)(?:\.\d+)?$/)
  return clock ? Number(clock[1]) * 60 + Number(clock[2]) + Number(clock[3]) / 60 : null
}

const pathOf = file => String(file?.path || file?.name || '').replace(/\\/g, '/')
const folderOf = path => path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : ''
// A name that states several episodes or joins two (`01-04`, `E01 + E02`, `01~10`): a compilation the length may fit.
const STATES_SEVERAL = /(?<![\dx])\d{1,4}\s*(?:-|~|to|&|\+)\s*\d{1,4}(?![\dp])|\+|\bE\d+\s*(?:-|\+)\s*E?\d+/i
// A part of one work split over several files (`Part 1`, `CD1`, `Vol. 2`): a short length is that part's.
const STATES_PART = /(?:^|[^a-z])(?:part|pt|cd|disc|disk|vol(?:ume)?)\.?\s*\d/i

// Below this a stated length is a broken header, not the file's: `[SparklingLemonade] Spider Riders - 01v2.avi` states 6,000 minutes
// for 337 MB (8 kb/s); the lowest real delivered file measured runs at 189 kb/s.
const MIN_KBPS = 64

/** A listed file's MediaInfo length in minutes, null when absent or when its size cannot hold that much video. */
function statedMinutes (file) {
  const minutes = mediainfoDurationMinutes(file?.info?.mediainfo)
  if (!(minutes > 0)) return null
  const bytes = Number(file?.size)
  return bytes > 0 && (bytes * 8) / (minutes * 60) / 1000 < MIN_KBPS ? null : minutes
}

/** The target's per-episode length in minutes (AniList's), else null. */
function targetLength (target) {
  const length = Number(target?.duration)
  return length > 0 ? length : null
}

/** Ask for the record only for a verified one-file delivery of a target with a length (production and the report's replay agree). */
export function needsDurationReference (candidate, target, manifest, verification, selectedFileIndexes) {
  return verification?.verdict === 'verified' && Array.isArray(selectedFileIndexes) && selectedFileIndexes.length === 1 &&
    targetLength(target) != null && hash(candidate?.infoHash) != null && hash(candidate.infoHash) === hash(manifest?.infoHash)
}

/** The catalog reference's AnimeTosho record stands for this one when it was fetched for the same hash; else one GET. */
export async function fetchDurationReference (candidate, catalogReference, options = {}) {
  const url = animetoshoCatalogReferenceUrl(candidate)
  if (!url) return null
  if (catalogReference?.version === ANIMETOSHO_CATALOG_REFERENCE_VERSION && catalogReference.status === 'fetched' &&
      typeof catalogReference.json === 'string' && sameAnimetoshoFeedUrl(catalogReference.url, url)) {
    return { version: DURATION_REFERENCE_VERSION, url, status: 'fetched', json: catalogReference.json, sha256: catalogReference.sha256 }
  }
  return fetchAnimetoshoRecord(candidate, DURATION_REFERENCE_VERSION, DURATION_REFERENCE_MAX_BYTES, options)
}

/**
 * Whether the selected file's MediaInfo length contradicts the target's (`{ status: 'contradicted', kind, minutes, length }`), with
 * every doubt reading `unavailable` (never a veto):
 * - short: the file runs under a third of an episode and its name numbers an episode, no part (a TV episode for a film);
 * - long: over three episodes' length and ten minutes more, where the file cannot be a compilation of the target's own episodes:
 *   its name states one episode, the target's count is known, and the file outruns 1.25 x the whole run, or its folder's videos
 *   outrun twice the whole run (a batch of 24-minute files for 3-minute shorts; a season of 24-minute compilations of 5-minute
 *   shorts runs within its 120 shorts).
 */
export function readDurationVeto (reference, candidate, target, manifest, selectedFileIndexes, options = {}) {
  const unavailable = { status: 'unavailable' }
  const length = targetLength(target)
  if (!reference || reference.version !== DURATION_REFERENCE_VERSION || reference.status !== 'fetched' || typeof reference.json !== 'string' ||
      length == null || !Array.isArray(selectedFileIndexes) || selectedFileIndexes.length !== 1 ||
      !sameAnimetoshoFeedUrl(reference.url, animetoshoCatalogReferenceUrl(candidate))) return unavailable
  let row
  try { row = JSON.parse(reference.json) } catch { return unavailable }
  if (!row || Array.isArray(row) || row.deleted === true || hash(row.info_hash) !== hash(manifest?.infoHash) || !Array.isArray(row.files)) return unavailable
  const selected = manifest?.files?.[selectedFileIndexes[0]]
  const path = pathOf(selected)
  if (!isVideoFilePath(path)) return unavailable
  const leaf = path.split('/').at(-1)
  // Anime Tosho's paths sit under the torrent's root or not; the file is the one of that name whose size agrees.
  const listed = row.files.filter(file => {
    const listedPath = String(file?.filename || '').replace(/\\/g, '/')
    return (listedPath === path || listedPath.split('/').at(-1) === leaf) && Number(file?.size) === Number(selected?.length)
  })
  if (listed.length !== 1) return unavailable
  const minutes = statedMinutes(listed[0])
  if (!(minutes > 0)) return unavailable
  const result = { minutes: Math.round(minutes * 10) / 10, length }
  // Short: an episode the name numbers, under a third of the target's (a TV episode for a film); a film's only surviving
  // fragment states no episode (`JoJo's Bizarre Adventure Phantom Blood (2007) (WEB-DL 240p)`, 16 of 120 minutes).
  if (minutes < length / 3) {
    const numbered = episodesFromFileName(leaf).length > 0 && !STATES_PART.test(leaf.replace(/_/g, ' '))
    return { status: numbered ? 'contradicted' : 'consistent', ...(numbered ? { kind: 'short' } : {}), ...result }
  }
  const episodes = Number(target?.episodes)
  if (!(minutes > 3 * length && minutes - length >= 10) || !(Number.isInteger(episodes) && episodes > 0) ||
      STATES_SEVERAL.test(leaf.replace(/\[[^\]]*\]|\([^)]*\)/g, ' '))) return { status: 'consistent', ...result }
  const run = episodes * length
  const folder = folderOf(String(listed[0].filename || '').replace(/\\/g, '/'))
  const folderMinutes = row.files.filter(file => {
    const listedPath = String(file?.filename || '').replace(/\\/g, '/')
    return isVideoFilePath(listedPath) && folderOf(listedPath) === folder
  }).reduce((sum, file) => sum + (statedMinutes(file) || 0), 0)
  const compiledInParentPack = options?.compiledInParentPack === true
  if (compiledInParentPack ? !(minutes > 1.25 * run) : !(minutes > 1.25 * run || folderMinutes > 2 * run)) return { status: 'consistent', ...result }
  return { status: 'contradicted', kind: 'long', ...result, folderMinutes: Math.round(folderMinutes) }
}

/**
 * Ask for the record, too, for a copy whose one folder of numbered videos could be the broadcast episodes of an entry of short keys,
 * several keys to a file (`perFileFolderShape`): its files' measured lengths say whether they are. Verified or not: read by its
 * number, file 3 of Momokuri's 13 (26 keys of 13 minutes) is served as key 3 and holds keys 5 and 6.
 */
export function needsPerFileLengths (candidate, target, manifest) {
  return targetLength(target) != null && hash(candidate?.infoHash) != null &&
    hash(candidate.infoHash) === hash(manifest?.infoHash) && perFileFolderShape(target, listedPaths(manifest)) != null
}

// One list of paths per file list: the file check keeps its folder readings by that list.
const pathLists = new WeakMap()
function listedPaths (manifest) {
  const files = Array.isArray(manifest?.files) ? manifest.files : null
  if (!files) return []
  if (!pathLists.has(files)) pathLists.set(files, files.map(pathOf))
  return pathLists.get(files)
}

/**
 * What the copy's own measured lengths say of a folder shaped as broadcast episodes holding k keys each (`perFileFolderShape`):
 * `{ k, files, minutes }` where they agree, else null ("cannot tell": the copy is read as before). Onipan! (144676): 60 keys of 3
 * minutes on AniList, `Onipan! - 01..12` of 14.6 minutes each, five keys to a file; the version of 2026-11-12 read no such file once
 * its names state no TVDB slot (11 episodes with nothing). Agreement, all of it:
 * - at least half of the folder's files (two or more) carry a length in the copy's exact-hash record, each within 35% of their mean
 *   (even files: a batch of episodes beside one long special is not this);
 * - the mean is at least one and a half keys long, and the mean over k is the key's length within a quarter of it or one minute
 *   (AniList rounds to whole minutes; a joined file carries one opening and ending for its keys).
 * A file per key runs one key's length: its mean over k is at most half a key, never within that distance of the whole.
 */
export function measuredPerFile (reference, candidate, target, manifest) {
  const length = targetLength(target)
  if (!reference || reference.version !== DURATION_REFERENCE_VERSION || reference.status !== 'fetched' || typeof reference.json !== 'string' ||
      length == null || !sameAnimetoshoFeedUrl(reference.url, animetoshoCatalogReferenceUrl(candidate))) return null
  const listed = Array.isArray(manifest?.files) ? manifest.files : []
  const shape = perFileFolderShape(target, listedPaths(manifest))
  if (!shape) return null
  let row
  try { row = JSON.parse(reference.json) } catch { return null }
  if (!row || Array.isArray(row) || row.deleted === true || hash(row.info_hash) !== hash(manifest?.infoHash) || !Array.isArray(row.files)) return null
  const sizeOf = new Map(listed.map((file) => [pathOf(file), Number(file?.length)]))
  const minutes = shape.paths.map((path) => {
    const leaf = path.split('/').at(-1)
    const same = row.files.filter((file) => {
      const listedPath = String(file?.filename || '').replace(/\\/g, '/')
      return (listedPath === path || listedPath.split('/').at(-1) === leaf) && Number(file?.size) === sizeOf.get(path)
    })
    return same.length === 1 ? statedMinutes(same[0]) : null
  }).filter((value) => value > 0)
  if (minutes.length < Math.max(2, Math.ceil(shape.files / 2))) return null
  const mean = minutes.reduce((sum, value) => sum + value, 0) / minutes.length
  if (minutes.some((value) => Math.abs(value - mean) > 0.35 * mean)) return null
  if (!(mean >= 1.5 * length) || Math.abs(mean / shape.k - length) > Math.max(1, 0.25 * length)) return null
  return { k: shape.k, files: shape.files, minutes: Math.round(mean * 10) / 10 }
}

/** The target as this copy is read once its lengths say k keys to a file: the catalogue's fact, or one made of the measurement. */
export function perFileMeasuredTarget (target, measured) {
  if (!measured || !target || typeof target !== 'object') return target
  // One object per target and measurement: what the file check keeps per target (its folder readings) is kept for this reading too.
  let made = measuredTargets.get(target)
  if (!made) measuredTargets.set(target, (made = new Map()))
  const key = `${measured.k}|${measured.files}`
  if (!made.has(key)) {
    const season = Number(target.episodeTitles?.perFile?.season)
    made.set(key, { ...target, episodeTitles: { ...(target.episodeTitles || {}), perFile: { k: measured.k, files: measured.files, season: season > 0 ? season : null, measured: true } } })
  }
  return made.get(key)
}
const measuredTargets = new WeakMap()

/** The verification with the veto applied: a contradicted length turns a verified delivery into a contradicted one. */
export function applyDurationVeto (verification, reference, candidate, target, manifest, selectedFileIndexes) {
  if (verification?.verdict !== 'verified' || !reference) return verification
  const compiledInParentPack = verification?.selectedFiles?.length === 1 &&
    verification.selectedFiles[0]?.verification?.parentPackExactOwnTitleCompiledVideo === true
  const veto = readDurationVeto(reference, candidate, target, manifest, selectedFileIndexes, { compiledInParentPack })
  if (veto.status !== 'contradicted') return verification
  return { ...verification, verdict: 'contradicted', conflicts: [...(verification.conflicts || []), DURATION_CONFLICT], durationVeto: veto }
}
