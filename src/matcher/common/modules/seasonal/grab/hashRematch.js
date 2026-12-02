/**
 * Dead-torrent rematch helpers (pure).
 *
 * Two halves. {@link collectDeadTorrentHashes} runs at *search* time and revives a
 * 0-seeder row through Newznab. {@link deadSwarmVerdict} runs at *download* time and
 * answers the question the seeder count cannot: this torrent was accepted, joined a
 * swarm, and still moved nothing — give up on it and let the next candidate through.
 *
 * The two are needed separately because indexer seeder counts are unreliable in both
 * directions. A live probe found a release advertising 19 seeders that transferred zero
 * bytes in four minutes, and another advertising 1 seeder that downloaded fine. Only
 * observed bytes settle it.
 */

/** Cap Newznab info_hash rematches per cascade phase. */
const MAX_HASH_REMATCH = 6

/**
 * How long a staged torrent may sit at zero bytes before it counts as dead.
 *
 * Deliberately generous. In the same probe, One Piece and Horimiya both produced
 * nothing at 75s and completed comfortably at 240s, so anything near that lower bound
 * would abandon swarms that are merely slow. The cost of waiting is a background
 * download starting late; the cost of being wrong is dropping a working release.
 */
export const DEAD_SWARM_MS = 300_000

/** Give up on an episode after this many dead picks rather than cycling forever. */
export const MAX_DEAD_RETRIES = 3

/**
 * Whether a staged grab should be abandoned for the next candidate.
 *
 * Requires all three of: no bytes at all, nobody in the swarm who *has* the data, and
 * enough elapsed time to rule out a slow start. Peers alone are not enough — the dead
 * releases in the probe all had 2–3 connected peers, none of them seeding.
 *
 * @param {{ progress?: number, numSeeders?: number } | null | undefined} torrent
 * @param {{ status?: string, updatedAt?: number, deadRetries?: number } | null | undefined} ev
 * @param {{ now?: number, deadAfterMs?: number, maxRetries?: number }} [opts]
 * @returns {{ dead: boolean, exhausted: boolean }}
 */
export function deadSwarmVerdict (torrent, ev, opts = {}) {
  const no = { dead: false, exhausted: false }
  if (!torrent || !ev) return no
  // Only an accepted-but-not-yet-moving grab can be dead. Anything already downloading
  // has proven the swarm, and anything not queued is not ours to abandon.
  if (ev.status !== 'queued') return no

  const progress = Number(torrent.progress) || 0
  if (progress > 0) return no
  if ((Number(torrent.numSeeders) || 0) > 0) return no

  const now = Number(opts.now) || Date.now()
  const since = Number(ev.updatedAt) || 0
  if (!since || now - since < (opts.deadAfterMs ?? DEAD_SWARM_MS)) return no

  const retries = Number(ev.deadRetries) || 0
  return { dead: true, exhausted: retries + 1 >= (opts.maxRetries ?? MAX_DEAD_RETRIES) }
}

/**
 * Whether this ledger row is an episode whose dead-swarm retries are used up.
 *
 * `deadSwarmVerdict` marks the last allowed dead pick `skipped`, but a sweep used to read
 * `skipped` as retriable like any other miss and search the episode again — and the next dead
 * pick reset nothing, so the cap was never a cap. A row this answers true for is held: no
 * unattended sweep searches it again, and it waits on the pending-decisions banner for the
 * user. An explicit retry dismisses the row, which clears the count.
 *
 * @param {{ status?: string, reason?: string, deadRetries?: number } | null | undefined} ev
 * @param {{ maxRetries?: number }} [opts]
 */
export function deadRetriesExhausted (ev, opts = {}) {
  if (ev?.status !== 'skipped' || ev?.reason !== 'dead_swarm') return false
  return (Number(ev.deadRetries) || 0) >= (opts.maxRetries ?? MAX_DEAD_RETRIES)
}

/**
 * Dead torrent infoHashes eligible for Newznab info_hash= revive.
 * Prefer SeaDex Best → SeaDex → other; skip hashes already covered by an NZB row.
 * @param {Array<{ kind?: string, infoHash?: string, seeders?: number, trusted?: boolean, seadex?: boolean, seadexBest?: boolean, host?: string }>} items
 * @param {{ max?: number }} [opts]
 * @returns {string[]}
 */
export function collectDeadTorrentHashes (items, opts = {}) {
  const max = opts.max ?? MAX_HASH_REMATCH
  const list = Array.isArray(items) ? items : []
  const covered = new Set(
    list
      .filter((i) => i?.kind === 'nzb' && i.infoHash)
      .map((i) => String(i.infoHash).toLowerCase())
  )

  /** @type {Array<{ hash: string, prio: number }>} */
  const scored = []
  const seen = new Set()
  for (const it of list) {
    if (it?.kind === 'nzb') continue
    const hash = String(it?.infoHash || '').toLowerCase().trim()
    if (!hash || hash.length < 32 || seen.has(hash) || covered.has(hash)) continue
    if ((Number(it.seeders) || 0) > 0) continue
    seen.add(hash)
    let prio = 0
    if (it.seadexBest) prio = 3
    else if (it.seadex || it.host === 'seadex') prio = 2
    else if (it.trusted) prio = 1
    scored.push({ hash, prio })
  }
  scored.sort((a, b) => b.prio - a.prio)
  return scored.slice(0, max).map((s) => s.hash)
}
