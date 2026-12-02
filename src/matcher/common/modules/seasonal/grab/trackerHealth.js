/**
 * A slow tracker never stalls a seeder check (owner 2026-11-01: "dont wait, dont wait on any source just note the outage and
 * return 0"). Every scrape already ends at its check's budget (seederScrape.js, client/lib/announceScrape.js); this module is
 * the breaker on top of it, and the one place its numbers live (the strict benchmark's transport reads them too,
 * scripts/strict-transport-v11.mjs).
 *
 * A tracker that missed its deadline in `TRACKER_OUTAGE_MISSES` checks in a row is skipped for `TRACKER_OUTAGE_COOLDOWN_MS`:
 * every check in that window records it as `tracker_outage` without asking, so its count is unknown (never 0), and the outage
 * is reported once through `onOutage` (the torrent worker shows it to the user and logs it). Any answer closes the breaker.
 * Trackers are keyed by host, never named.
 *
 * Measured on the final live run full-3828646d (last 600 probes): 3,768 network-answered tracker attempts, p50 76 ms, p90 329
 * ms, p99 3,006 ms, p99.9 8,648 ms; one host's requests took up to 872 s of wall time while the strict transport kept waiting.
 */
/** One attempt's cap: p99.9 of answered attempts (8.6 s) rounded down; p99 is 3.0 s. */
export const TRACKER_ATTEMPT_MS = 8_000
/** One check's wall-clock budget, waits included: two attempts and a back-off. */
export const TRACKER_CHECK_DEADLINE_MS = 20_000
export const TRACKER_OUTAGE_MISSES = 3
export const TRACKER_OUTAGE_COOLDOWN_MS = 10 * 60_000
export const TRACKER_OUTAGE_REASON = 'tracker_outage'

/** The breaker's key for a tracker URL (announce or scrape): its host and port. */
export function trackerKey (url) {
  try { return new URL(String(url)).host.toLowerCase() } catch { return String(url || '').toLowerCase() }
}

/**
 * Whether a tracker row's failure is a missed deadline or an unanswered request (rather than a definitive answer such as a
 * 404 or a malformed body): a deadline, no reply, no name, a throttle (429) or a server error.
 * @param {string | null | undefined} reason the row's failure reason
 */
export function trackerMissed (reason) {
  return /^(?:deadline|fetch_failed|udp_failed|dns_failed|http_429|http_5\d\d)$/.test(String(reason || ''))
}

/**
 * @param {{ now?: () => number, onOutage?: (host: string, until: number, misses: number) => void }} [opts]
 */
export function createTrackerHealth ({ now = Date.now, onOutage = null } = {}) {
  /** @type {Map<string, { misses: number, until: number }>} */
  const hosts = new Map()
  const health = {
    onOutage,
    /** True while the tracker's breaker is open: skip it, record `tracker_outage`. @param {string} url */
    skip (url) {
      return (hosts.get(trackerKey(url))?.until || 0) > now()
    },
    /** One check's outcome for a tracker. @param {string} url @param {boolean} answered */
    note (url, answered) {
      const key = trackerKey(url)
      if (answered) { hosts.delete(key); return }
      const entry = hosts.get(key) || { misses: 0, until: 0 }
      entry.misses++
      if (entry.misses >= TRACKER_OUTAGE_MISSES && entry.until <= now()) {
        entry.until = now() + TRACKER_OUTAGE_COOLDOWN_MS
        try { health.onOutage?.(key, entry.until, entry.misses) } catch {}
      }
      hosts.set(key, entry)
    },
    /** The trackers whose breaker is open now, with when it closes. */
    outages () {
      return [...hosts].filter(([, entry]) => entry.until > now()).map(([host, entry]) => ({ host, until: entry.until, misses: entry.misses }))
    }
  }
  return health
}

/** The process's breaker (the torrent worker's scrapes share it). */
export const trackerHealth = createTrackerHealth()
