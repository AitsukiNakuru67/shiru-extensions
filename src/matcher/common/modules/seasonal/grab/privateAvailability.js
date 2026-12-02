/**
 * What AutoGrab keeps about a release it refuses as `private_tracker_only`: a private torrent
 * (BakaBT, mirrored by Anime Tosho) that announces no public tracker. It is never downloaded,
 * but the fact that the episode exists there is kept for later use.
 *
 * SECURITY: a private tracker's announce URL carries the uploader's personal passkey (in its
 * path or query). Nothing here stores, returns or prints an announce URL, its path or its
 * query: only the tracker's host, reduced to its registrable domain (`tracker.bakabt.me` →
 * `bakabt.me`, so a passkey in a subdomain is dropped too). Every record passes
 * `sanitizePrivatelyAvailable`, which keeps a fixed set of fields and re-validates each.
 *
 * Pure (no torrent decoding), so the Electron ledger can merge records with it.
 */

/**
 * @typedef {Object} PrivatelyAvailable
 * @property {string} version
 * @property {string | null} name release name as listed
 * @property {string} infoHash v1 info hash
 * @property {number | null} totalBytes the whole torrent's size
 * @property {number[]} episodes the episode(s) it covers
 * @property {'verified_files' | 'listing' | 'unknown'} episodeEvidence where `episodes` came from
 * @property {string[]} selectedFiles the verified selection's file paths (empty unless verified)
 * @property {string[]} trackerHosts private tracker host(s), registrable domain only (`bakabt.me`)
 * @property {string | null} source the listing's source (`animetosho`, `nyaa`, ...)
 * @property {string | null} listing the listing page (no query, never a magnet or a torrent download)
 * @property {string | null} seenAt ISO time the walk refused it
 */

export const PRIVATELY_AVAILABLE_VERSION = 'privately-available-v1'
/** Records kept per grab (newest first). */
export const MAX_PRIVATELY_AVAILABLE = 10

const HOSTNAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/
const IPV6 = /^[0-9a-f:]{2,39}$/
// Second-level labels under a two-letter country code that are not a registrant's own name.
const SHARED_SECOND_LEVEL = new Set(['ac', 'co', 'com', 'edu', 'gov', 'ltd', 'me', 'net', 'or', 'org', 'ne'])
const EPISODE_EVIDENCE = new Set(['verified_files', 'listing', 'unknown'])

/** True when `value` is a bare host label as this module emits it (no scheme, port, path or query). */
export function isTrackerHostLabel (value) {
  if (typeof value !== 'string' || !value) return false
  return HOSTNAME.test(value) || IPV4.test(value) || (value.includes(':') && IPV6.test(value))
}

/**
 * The registrable host of a tracker announce URL, or null when it has none. Only the host is
 * read; the path and query (where a passkey lives) are discarded.
 * @param {unknown} announce
 * @returns {string | null}
 */
export function trackerHostLabel (announce) {
  let host
  try { host = new URL(String(announce ?? '').trim()).hostname.toLowerCase() } catch { return null }
  host = host.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (IPV4.test(host)) return host
  if (host.includes(':')) return IPV6.test(host) ? host : null
  if (!HOSTNAME.test(host)) return null
  const labels = host.split('.')
  if (labels.length <= 2) return host
  const take = labels.at(-1).length === 2 && SHARED_SECOND_LEVEL.has(labels.at(-2)) ? 3 : 2
  return labels.slice(-take).join('.')
}

const boundedString = (value, max) => typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null

/** A listing page URL with no credentials, query or fragment; null for anything else (magnets, torrent downloads). */
function listingUrl (value, hosts) {
  let url
  try { url = new URL(String(value ?? '').trim()) } catch { return null }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
  if (/announce|scrape|passkey|\.torrent$|\/download\b/i.test(url.pathname)) return null
  const host = url.hostname.toLowerCase()
  if (hosts.some(tracker => host === tracker || host.endsWith(`.${tracker}`))) return null
  return `${url.protocol}//${url.host}${url.pathname}`
}

/**
 * The stored form of one record: a fixed set of fields, each re-validated. Null when the
 * record has no valid info hash (it could not be told apart from another).
 * @param {any} record
 */
export function sanitizePrivatelyAvailable (record) {
  if (!record || typeof record !== 'object') return null
  const infoHash = String(record.infoHash ?? '').trim().toLowerCase()
  if (!/^[a-f0-9]{40}$/.test(infoHash)) return null
  const trackerHosts = [...new Set((Array.isArray(record.trackerHosts) ? record.trackerHosts : [])
    .map(host => String(host ?? '').trim().toLowerCase()).filter(isTrackerHostLabel))].sort().slice(0, 8)
  const totalBytes = Number(record.totalBytes)
  const episodes = [...new Set((Array.isArray(record.episodes) ? record.episodes : [])
    .map(Number).filter(episode => Number.isFinite(episode) && episode >= 0))].slice(0, 50)
  const seenAt = typeof record.seenAt === 'string' && Number.isFinite(Date.parse(record.seenAt)) ? record.seenAt : null
  const source = typeof record.source === 'string' && /^[a-z0-9._-]{1,40}$/i.test(record.source) ? record.source.toLowerCase() : null
  return {
    version: PRIVATELY_AVAILABLE_VERSION,
    name: boundedString(record.name, 500),
    infoHash,
    totalBytes: Number.isSafeInteger(totalBytes) && totalBytes >= 0 ? totalBytes : null,
    episodes,
    episodeEvidence: EPISODE_EVIDENCE.has(record.episodeEvidence) ? record.episodeEvidence : 'unknown',
    selectedFiles: (Array.isArray(record.selectedFiles) ? record.selectedFiles : [])
      .map(file => boundedString(file, 500)).filter(Boolean).slice(0, 20),
    trackerHosts,
    source,
    listing: listingUrl(record.listing, trackerHosts),
    seenAt
  }
}

/**
 * Previous records merged with new ones: one per info hash (the newer record wins), newest
 * first, at most MAX_PRIVATELY_AVAILABLE. Every record is sanitized on the way through.
 * @param {any} previous
 * @param {any} next
 */
export function mergePrivatelyAvailable (previous, next) {
  /** @type {Map<string, any>} */
  const byHash = new Map()
  for (const record of [...(Array.isArray(previous) ? previous : []), ...(Array.isArray(next) ? next : [])]) {
    const clean = sanitizePrivatelyAvailable(record)
    if (!clean) continue
    const prior = byHash.get(clean.infoHash)
    if (!prior || Date.parse(clean.seenAt || '') >= Date.parse(prior.seenAt || '') || !prior.seenAt) byHash.set(clean.infoHash, clean)
  }
  return [...byHash.values()]
    .sort((a, b) => (Date.parse(b.seenAt || '') || 0) - (Date.parse(a.seenAt || '') || 0))
    .slice(0, MAX_PRIVATELY_AVAILABLE)
}

/** The private tracker hosts a list names, sorted and unique. */
export function privatelyAvailableHosts (list) {
  return [...new Set((Array.isArray(list) ? list : []).flatMap(record => Array.isArray(record?.trackerHosts) ? record.trackerHosts : [])
    .filter(isTrackerHostLabel))].sort()
}

/**
 * One line for the UI, or '' when the list is empty: "Only available on a private tracker (bakabt.me)."
 * @param {any} list
 */
export function privatelyAvailableText (list) {
  if (!Array.isArray(list) || !list.length) return ''
  const hosts = privatelyAvailableHosts(list)
  return hosts.length ? `Only available on a private tracker (${hosts.join(', ')}).` : 'Only available on a private tracker.'
}

/**
 * The note shown whenever a grab carries private copies, whatever else happened to it (owner
 * F5: "keep information that they ARE in fact available"): "Also on bakabt.me (private)", or
 * '' for an empty list. `privatelyAvailableText` stays the wording for the one case where the
 * private copy is all there is.
 * @param {any} list
 */
export function privatelyAvailableNote (list) {
  if (!Array.isArray(list) || !list.length) return ''
  const hosts = privatelyAvailableHosts(list)
  return hosts.length ? `Also on ${hosts.join(', ')} (private)` : 'Also on a private tracker'
}

/**
 * The private copies AutoGrab recorded for one episode of one show, merged across that
 * episode's grab events, for the search modal's "also on <tracker> (private)" row. A record
 * whose `episodes` names other episodes only is left out; one with no episodes recorded counts.
 * @param {any[]} events grab events (`grabQueue`)
 * @param {number} mediaId
 * @param {number | null | undefined} episode
 * @returns {PrivatelyAvailable[]}
 */
export function privatelyAvailableFor (events, mediaId, episode) {
  const ep = episode == null ? null : Number(episode)
  const lists = (Array.isArray(events) ? events : [])
    .filter((ev) => ev && Number(ev.anilistId) === Number(mediaId) && Array.isArray(ev.privatelyAvailable) && ev.privatelyAvailable.length)
    .filter((ev) => ep == null || ev.episode == null || Number(ev.episode) === ep)
    .map((ev) => ev.privatelyAvailable)
  const merged = lists.reduce((acc, list) => mergePrivatelyAvailable(acc, list), [])
  return merged.filter((r) => ep == null || !r.episodes?.length || r.episodes.includes(ep))
}
