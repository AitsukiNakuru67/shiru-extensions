/**
 * The search modal's comparator: AutoGrab's prelude, then the group standing, then swarm
 * health, then the score.
 *
 * Out of `TorrentResults.svelte` so a selftest can hold the rules the owner set for it:
 * - a no-name release is never put first because it is smaller (2026-10-30): the standing
 *   (`knownGroup.js`) sits between the prelude and the score, so `sizeEfficiency` can reorder
 *   rows only *within* a standing, never across one;
 * - 1-3 seeder releases are deprioritised when stronger options exist (B5, `weakSwarmRank`);
 * - health beats size (A4): the modal's settings carry `healthOverSize`, so inside the score
 *   size points stay below one seed-health step (`sizePointsBelowHealth`).
 * The prelude is AutoGrab's own (`compareSortPrelude`: alive, season, resolution, last played,
 * SeaDex, pinned group), called rather than restated.
 */
import { compareSortPrelude } from './sortEngine.js'
import { compareReleaseCandidates } from './rankCandidates.js'
import { compareGroupStanding } from './knownGroup.js'

/** Seeder counts the owner calls weak: deprioritised when a stronger option exists (B5). */
export const WEAK_SWARM_MAX_SEEDERS = 3

/**
 * 1 for a torrent with a counted 1-3 seeders, else 0. Unmeasured (null) counts normally, as the
 * owner set for the modal (B5: "Null/unknown seeders count normally"); dead (0) is already last,
 * in the prelude; an NZB has no swarm. Per row, so the order stays transitive.
 * @param {any} r
 * @returns {0 | 1}
 */
export function weakSwarmRank (r) {
  if (r?.kind === 'nzb' || r?.seeders == null) return 0
  const n = Number(r.seeders)
  return Number.isFinite(n) && n >= 1 && n <= WEAK_SWARM_MAX_SEEDERS ? 1 : 0
}

/**
 * @param {any} a rank candidate
 * @param {any} b rank candidate
 * @param {{ trustedFirst?: boolean, sortEngine?: any, settings?: any, target?: any, lastPlayedGroup?: string, preferredGroup?: string }} [opts]
 * @returns {number}
 */
export function compareModalCandidates (a, b, opts = {}) {
  const prelude = compareSortPrelude(a, b, opts)
  if (prelude) return prelude
  const standing = compareGroupStanding(a, b)
  if (standing) return standing
  const weak = weakSwarmRank(a) - weakSwarmRank(b)
  if (weak) return weak
  return compareReleaseCandidates(a, b, opts)
}
