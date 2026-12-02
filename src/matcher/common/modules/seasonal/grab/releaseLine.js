/**
 * The release line a show is taken in: its group, resolution and size band per episode.
 *
 * Owner, 2026-11-01: AutoGrab "should pick the release that will be best overall and also the most seemless and consistent (the
 * same sub group size preferences etc)". The group already leads (`lastPlayedGroup`, sortEngine.js); a group often carries more than
 * one encode of an episode (1080p and 720p, an HEVC mini and an AVC encode), and with no resolution chosen a season could still
 * switch between them episode to episode. So where a release is taken (AutoGrab's enqueue, the modal's play or queue) the line is
 * remembered with the group (`rememberGroup`), and the shared prelude ranks, inside that group, the row in the same resolution and
 * size band first. Both pickers order through it, so the modal's "Recently selected" row is the release AutoGrab's continuity
 * takes. It only orders: a row out of the line is never refused, and a row outside the last group is untouched by it.
 */
import { detectResolution } from './releaseQuality.js'
import { sizeBand, bytesPerEpisode } from './variety.js'

/**
 * @typedef {{ resolution?: string | null, bytesPerEpisode?: number | null }} ReleaseLine
 */

/**
 * The line facts of a row being taken, for `rememberGroup`. Empty facts are left out rather than stored blank.
 * @param {any} row a search row, a modal result or a rank candidate
 * @returns {ReleaseLine}
 */
export function releaseLineOf (row) {
  const resolution = detectResolution(String(row?.title || ''), row?.parseObject || row?.parsed || null) || null
  const bytes = bytesPerEpisode(row)
  return { ...(resolution ? { resolution } : {}), ...(bytes > 0 ? { bytesPerEpisode: Math.round(bytes) } : {}) }
}

/**
 * How far a row of the last-played group sits from the line it was taken in: 0 the same resolution and size band (or nothing
 * remembered to differ from), 1 the same resolution in another band, 2 another resolution. Per row, so the order it feeds stays
 * transitive. An unmeasured size or resolution is no difference.
 * @param {any} row
 * @param {ReleaseLine | null | undefined} line
 * @param {number | null | undefined} [episodeMinutes]
 * @returns {0 | 1 | 2}
 */
export function lineContinuityRank (row, line, episodeMinutes) {
  if (!line) return 0
  if (line.resolution) {
    const resolution = detectResolution(String(row?.title || ''), row?.parseObject || row?.parsed || null)
    if (resolution && resolution !== line.resolution) return 2
  }
  if (Number(line.bytesPerEpisode) > 0) {
    const band = sizeBand(bytesPerEpisode(row), episodeMinutes)
    if (band !== 'unknown' && band !== sizeBand(line.bytesPerEpisode, episodeMinutes)) return 1
  }
  return 0
}
