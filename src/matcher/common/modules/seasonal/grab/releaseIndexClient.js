/**
 * The hosted release index's client (owner 2026-11-01, "yeah we would like to build that"): the index's answer for a target's
 * (AniList id, episode) asked first, the moment a search starts, and handed to the search hooks (`releaseIndexSearch.js` rows and
 * status, `releaseIndexProof.js` proofs) from memory. Nothing ever waits on it: a search reads what has arrived, and an answer that
 * has not arrived counts as none (`pending`); a failed or slow index is an outage and counts as 0 rows (`outage`). The app's own
 * search still runs as the ground truth and fills the gaps, in the same pool, judged by the same identity rules.
 *
 * Also: the index's instant events (`releaseIndexEvents.js`), and the shared seeder counts: a count the app measured (the modal's
 * Check seeders) is posted to the index, and an answer lists the latest count anyone posted (`seedersShared`).
 *
 * The base URL comes from the seasonal settings (`releaseIndex.url`); empty: nothing is connected.
 */
import { setReleaseIndexCandidateSource, setReleaseIndexPrefetch, setReleaseIndexStatus } from './releaseIndexSearch.js'
import { setReleaseIndexProofSource } from './releaseIndexProof.js'
import { connectReleaseIndexEvents } from './releaseIndexEvents.js'

// The hosted index's base URL once it is deployed (the owner's go); empty: nothing connects unless `releaseIndexUrl` is set.
export const RELEASE_INDEX_DEFAULT_URL = ''
export const RELEASE_INDEX_TIMEOUT_MS = 1500
// An answer is reused this long (a new episode's answers arrive as events in between).
export const RELEASE_INDEX_TTL_MS = 10 * 60 * 1000
// After an outage the index is not asked again for this long (a down index costs nothing per search).
export const RELEASE_INDEX_OUTAGE_MS = 60 * 1000

/** The base URL of a setting, or '' (only http(s), no trailing slash). */
export function releaseIndexBase (url) {
  const s = String(url || '').trim().replace(/\/+$/, '')
  return /^https?:\/\/[^\s/]+/i.test(s) ? s : ''
}

const keyOf = (target) => {
  const id = Number(target?.anilistId)
  const ep = Number(target?.nextEpisode)
  return Number.isSafeInteger(id) && id > 0 && Number.isSafeInteger(ep) && ep > 0 ? `${id}:${ep}` : null
}

/**
 * @param {{ base: string, fetch?: typeof fetch, timeoutMs?: number, ttlMs?: number, outageMs?: number, now?: () => number }} o
 */
export function createReleaseIndexClient ({ base, fetch: fetchImpl = globalThis.fetch, timeoutMs = RELEASE_INDEX_TIMEOUT_MS, ttlMs = RELEASE_INDEX_TTL_MS, outageMs = RELEASE_INDEX_OUTAGE_MS, now = Date.now }) {
  /** @type {Map<string, { at: number, releases: any[] }>} */
  const answers = new Map()
  /** @type {Map<string, Promise<void>>} */
  const inFlight = new Map()
  let outageUntil = 0
  const outages = { count: 0, lastError: /** @type {string | null} */ (null), lastAt: /** @type {number | null} */ (null) }

  const fresh = (key) => { const a = answers.get(key); return a && now() - a.at < ttlMs ? a : null }

  /** Ask the index for the target's episode, unless a fresh answer is in hand; never rejects. */
  function prefetch (target) {
    const key = keyOf(target)
    if (!key || fresh(key) || now() < outageUntil) return Promise.resolve()
    if (inFlight.has(key)) return /** @type {Promise<void>} */ (inFlight.get(key))
    const [id, ep] = key.split(':')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    const job = (async () => {
      try {
        const res = await fetchImpl(`${base}/anime/anilist/${id}/episodes/${ep}`, { signal: controller.signal, headers: { accept: 'application/json' } })
        // 404: the index has no such work or episode, an answer of no rows (not an outage).
        if (res.status === 404) { answers.set(key, { at: now(), releases: [] }); return }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const body = await res.json()
        answers.set(key, { at: now(), releases: Array.isArray(body?.releases) ? body.releases : [] })
      } catch (e) {
        outages.count++
        outages.lastError = controller.signal.aborted ? `timeout ${timeoutMs}ms` : String(/** @type {any} */ (e)?.message || e)
        outages.lastAt = now()
        outageUntil = now() + outageMs
      } finally {
        clearTimeout(timer)
        inFlight.delete(key)
      }
    })()
    inFlight.set(key, job)
    return job
  }

  /** The releases of the target's episode in hand now (none while pending or after an outage). */
  const releases = (target) => { const key = keyOf(target); return (key && fresh(key)?.releases) || [] }

  return {
    prefetch,
    releases,
    /** `releaseIndexSearch.js` rows: what the search's name stage and the walk read, plus the index's checks of the release. */
    rows: (target) => releases(target).map((r) => ({
      btih: r.btih,
      name: r.name,
      size: r.size ?? null,
      nyaa: r.nyaa ?? null,
      uploaded: r.uploaded ?? null,
      existence: r.existence ?? null,
      seedersShared: r.seedersShared ?? null
    })),
    /** `releaseIndexProof.js` rows: the index's tier 1-2 answers (a file AniDB identified by its hash), by file name only. */
    proofs: (target) => releases(target).filter((r) => (r.tier === 1 || r.tier === 2) && typeof r.file === 'string' && r.file)
      .map((r) => ({ btih: r.btih, file: r.file, size: null })),
    /** 'ok' (answered), 'pending' (asked, not answered yet), 'outage', or 'idle' (not asked). */
    status (target) {
      const key = keyOf(target)
      if (key && fresh(key)) return 'ok'
      if (key && inFlight.has(key)) return 'pending'
      return outages.lastAt != null && now() < outageUntil ? 'outage' : 'idle'
    },
    outages: () => ({ ...outages }),
    /** The shared seeder counts of every answer in hand, as the modal's hand checks: `{ hash: { seeders, at } }`. */
    sharedSeederChecks () {
      /** @type {Record<string, { seeders: number, at: number }>} */
      const out = {}
      for (const a of answers.values()) {
        for (const r of a.releases) {
          const s = r?.seedersShared
          const at = Date.parse(s?.checkedAt || '')
          if (!s || !Number.isSafeInteger(s.seeders) || !Number.isFinite(at) || !/^[a-f0-9]{40}$/.test(String(r.btih))) continue
          if (!out[r.btih] || out[r.btih].at < at) out[r.btih] = { seeders: s.seeders, at }
        }
      }
      return out
    },
    /**
     * Post a measured seeder count (only for a release the index listed: the index refuses others). Fire and forget; never rejects.
     * @param {string} btih @param {{ seeders: number, leechers?: number | null, checkedAt?: string }} count
     */
    async postSeeders (btih, { seeders, leechers = null, checkedAt = new Date(now()).toISOString() }) {
      const hash = String(btih || '').toLowerCase()
      if (!/^[a-f0-9]{40}$/.test(hash) || !Number.isSafeInteger(seeders) || seeders < 0) return false
      const listed = [...answers.values()].some((a) => a.releases.some((r) => r.btih === hash))
      if (!listed) return false
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const res = await fetchImpl(`${base}/releases/${hash}/seeders`, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ seeders, leechers: Number.isSafeInteger(leechers) ? leechers : null, checkedAt })
        })
        return res.ok
      } catch {
        return false
      } finally {
        clearTimeout(timer)
      }
    }
  }
}

/** @type {ReturnType<typeof createReleaseIndexClient> | null} */
let connected = null
/** @type {{ close: () => void } | null} */
let events = null

/** The connected client, or null. */
export const releaseIndexClient = () => connected

/**
 * Connect the index at `url` to the search hooks and its events to AutoGrab (`wake`); an empty url disconnects. Returns the client.
 * @param {{ url?: string | null, fetch?: typeof fetch, wake?: (t: { anilistId: number, episode: number }) => any }} o
 */
export function connectReleaseIndex ({ url, fetch: fetchImpl, wake } = {}) {
  events?.close()
  events = null
  connected = null
  const base = releaseIndexBase(url)
  if (!base) {
    setReleaseIndexCandidateSource(null)
    setReleaseIndexProofSource(null)
    setReleaseIndexPrefetch(null)
    setReleaseIndexStatus(null)
    return null
  }
  const client = createReleaseIndexClient({ base, fetch: fetchImpl })
  setReleaseIndexCandidateSource(client.rows)
  setReleaseIndexProofSource(client.proofs)
  setReleaseIndexPrefetch(client.prefetch)
  setReleaseIndexStatus(client.status)
  events = connectReleaseIndexEvents({ url: `${base}/events`, fetch: fetchImpl, wake })
  connected = client
  return client
}
