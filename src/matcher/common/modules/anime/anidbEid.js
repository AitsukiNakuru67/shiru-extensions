/**
 * Best-effort AniDB episode id from ani.zip episode map (no AL airdate matching).
 * Its own module, clear of the renderer `aniIds.js` reaches, so the grab target builder (`grabTarget.js`) loads anywhere.
 * @param {any} mappings
 * @param {number} episode
 * @returns {number | null}
 */
export function anidbEidFromMappings (mappings, episode) {
  const ep = Number(episode)
  if (!Number.isFinite(ep) || !mappings?.episodes) return null
  const row = mappings.episodes[ep] || mappings.episodes[String(ep)]
  const eid = row?.anidbEid ?? row?.anidb_eid
  return eid != null ? Number(eid) : null
}
