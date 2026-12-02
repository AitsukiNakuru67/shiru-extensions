/**
 * Release-index proof (the index's tier 1 and 2: a file AniDB identified by its hash, or the same bytes in another torrent): the
 * releases the index proves for a target's (AniList id, episode), as `{ btih, file, size }`. The app connects the hosted index API
 * here once it exists (until then nothing is connected and no row carries this proof); the benchmark connects a local snapshot of the
 * same answers (`.local/scripts/library-search-audit.mjs`, SHIRU_RELEASE_INDEX_SNAPSHOT).
 */

/**
 * Whether the app connects a release index at start (the hosted API, through `setReleaseIndexProofSource` and releaseIndexSearch.js
 * `setReleaseIndexCandidateSource`). True since releaseIndexClient.js (client.js `connectReleaseIndexEventStream`, at the
 * `releaseIndexUrl` setting): the strict report connects its snapshot for certified numbers (scripts/benchmark-release-index.mjs).
 */
export const RELEASE_INDEX_APP_CONNECTED = true

/** @type {((target: any) => Array<{ btih: string, file: string, size: number | null }>) | null} */
let source = null

/** Connect (or, with null, disconnect) the proof source: `(target) => [{ btih, file, size }]`. */
export function setReleaseIndexProofSource (fn) {
  source = typeof fn === 'function' ? fn : null
}

/** The releases the index proves for the target's episode; none when no source is connected. */
export function releaseIndexProofs (target) {
  if (!source || !target) return []
  try {
    const rows = source(target)
    return Array.isArray(rows) ? rows.filter((row) => /^[a-f0-9]{40}$/.test(String(row?.btih || ''))) : []
  } catch {
    return []
  }
}

const hashOf = (value) => String(value || '').trim().toLowerCase()
const leafOf = (path) => String(path || '').replace(/\\/g, '/').split('/').pop().toLowerCase()

/** Whether the index proves a file of the torrent `infoHash` (a search row, before anything about it is fetched). */
export function hashProvenRow (target, infoHash) {
  const hash = hashOf(infoHash)
  return !!hash && releaseIndexProofs(target).some((row) => row.btih === hash)
}

/**
 * The index of the torrent's file the index proves, or -1: the proof's file name (its leaf) and, when the proof states one, its byte
 * length. A torrent the index proves without naming a file (one video) is its one video.
 * @param {any} target
 * @param {string} infoHash
 * @param {Array<{ path?: string, name?: string, length?: number }>} files
 * @param {(path: string) => boolean} isVideo
 */
export function hashProvenFileIndex (target, infoHash, files, isVideo) {
  const hash = hashOf(infoHash)
  const proofs = hash ? releaseIndexProofs(target).filter((row) => row.btih === hash) : []
  if (!proofs.length || !Array.isArray(files)) return -1
  const videos = files.flatMap((file, index) => isVideo(String(file?.path || file?.name || '')) ? [index] : [])
  for (const proof of proofs) {
    const leaf = leafOf(proof.file)
    const hit = videos.find((index) => (!leaf || leafOf(files[index]?.path || files[index]?.name) === leaf) &&
      (!(Number(proof.size) > 0) || Number(files[index]?.length) === Number(proof.size)))
    if (hit != null && (leaf || videos.length === 1)) return hit
  }
  return -1
}
