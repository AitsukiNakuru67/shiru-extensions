import bencode from 'bencode'
import { arr2hex, text2arr } from 'uint8-util'
import parseTorrent from 'parse-torrent'
import { trackerHostLabel } from './privateAvailability.js'
import { TRACKER_OUTAGE_REASON, trackerMissed } from './trackerHealth.js'

export const SEEDER_SCRAPE_VERSION = 'seeder-scrape-v1'
export const SEEDER_SCRAPE_ENDPOINT = 'http://nyaa.tracker.wf:7777/scrape'
export const SUKEBEI_SEEDER_SCRAPE_ENDPOINT = 'http://sukebei.tracker.wf:8888/scrape'
export const OPENTRACKR_UDP_ENDPOINT = 'udp://tracker.opentrackr.org:1337/announce'
export const OPENTRACKR_SCRAPE_VERSION = 'seeder-scrape-v3'
export const OPENTRACKR_SCRAPE_BUDGET_MS = 6000
export const SEEDER_SCRAPE_BUDGET_MS = 8000
/** v4: the torrent's own announce list plus the client's trackers, limited to a public allowlist. */
export const ANNOUNCE_SCRAPE_VERSION = 'seeder-scrape-v4'
export const ANNOUNCE_SCRAPE_BUDGET_MS = 6000
/** A v4 zero is a dead swarm only when at least this many of the torrent's own trackers answered 0 and none more. */
export const ANNOUNCE_SCRAPE_MIN_ZERO_TRACKERS = 2
/**
 * Public trackers a v4 receipt may contact, in normalized form (see normalizeAnnounceUrl).
 * Every entry except the Sukebei tracker is in the desktop client's default tracker list
 * (common/modules/util.js `trackers`), which WebTorrent announces every torrent to, so a
 * count from any of them is a swarm the client can actually reach. The Sukebei tracker is
 * contacted only when the torrent itself announces it. Defunct defaults (coppersurfer.tk,
 * 9.rarbg.to) and WebSocket trackers are left out: they cannot answer a scrape. A private
 * tracker (a passkey URL, BakaBT's announce.php) is never on this list.
 */
export const PUBLIC_SCRAPE_TRACKERS = Object.freeze([
  'http://nyaa.tracker.wf:7777/announce',
  'http://sukebei.tracker.wf:8888/announce',
  'http://tracker.anirena.com:80/announce',
  'udp://open.demonii.com:1337/announce',
  'udp://open.stealth.si:80/announce',
  'udp://tracker.opentrackr.org:1337/announce',
  'udp://tracker.torrent.eu.org:451/announce'
])
/**
 * Trackers added to the allowlist after it was first set, oldest first. A receipt whose client trackers do not name one was taken before
 * it was added: it is read against the allowlist of its day (`allowlistOfReceipt`), so recorded receipts replay as they were.
 * - open.demonii.com (coordinator owner-proxy decision #11, 2026-11-07, on the owner's "we should also ask public ones incuding
 *   opentracker because the total avability chekc is importasnt for us"): the server's swarm already asks it (src/cloud/swarm.mjs).
 *   Public scrapes send at most PUBLIC_SCRAPE_MAX_HASHES (8) hashes a request, under the 37 it answers (measured 2026-11-05).
 */
const ADDED_SCRAPE_TRACKER_GENERATIONS = Object.freeze([
  Object.freeze(['udp://open.demonii.com:1337/announce'])
])
export const ADDED_SCRAPE_TRACKERS = Object.freeze(ADDED_SCRAPE_TRACKER_GENERATIONS.flat())
/** The allowlisted trackers the client announces every torrent to under default settings. */
// (An added tracker the client does not announce to is asked only where the torrent itself announces it, as the Sukebei tracker is: a
// count from a tracker the client never contacts is no swarm the client reaches. The server's swarm asks it for every release.)
export const DEFAULT_CLIENT_SCRAPE_TRACKERS = Object.freeze(PUBLIC_SCRAPE_TRACKERS.filter(url => url !== 'http://sukebei.tracker.wf:8888/announce' &&
  !ADDED_SCRAPE_TRACKERS.includes(url)))
/**
 * Trackers no longer asked, by the profile that retired them, oldest first. A receipt taken before may still name one: the
 * validators accept it there, so recorded receipts replay as they were, and a receipt taken since leaves it out.
 * - v74 (owner 2026-11-02: "tbh can you just drop the nekobt tracker that was so slow"): in the final live run its requests took
 *   up to 872 s of wall time, 183,042 s over 600 probes.
 * - v78 (owner 2026-11-02: "check if those trackets are providing anything of value if not drop them … and drop the 100% failure
 *   rate ones"): over the final live run's 8,387 hashes re-checked on the client trackers, anidex.moe answered 0 % and
 *   open.acgnxtracker.com 0 % (HTTP 404 on every scrape); exodus.desync.com answered 45 % in part A and 6.8 % in part B and was the
 *   only tracker counting a seeder for 3 hashes, none of them delivered.
 */
const RETIRED_SCRAPE_TRACKER_GENERATIONS = Object.freeze([
  Object.freeze(['https://tracker.nekobt.to:443/api/tracker/public/announce']),
  Object.freeze(['http://anidex.moe:6969/announce', 'http://open.acgnxtracker.com:80/announce', 'udp://exodus.desync.com:6969/announce'])
])
export const RETIRED_SCRAPE_TRACKERS = Object.freeze(RETIRED_SCRAPE_TRACKER_GENERATIONS.flat())
/** How many retirements there have been: a profile's `scrapeTrackerRetirements` names how many were in force when it ran. */
export const SCRAPE_TRACKER_RETIREMENTS = RETIRED_SCRAPE_TRACKER_GENERATIONS.length
/** The allowlist in force after the first `retirements` retirements (0: before v74, 1: v74 to v77, all of them: today). */
export const scrapeTrackerAllowlistAt = (/** @type {number} */ retirements) =>
  Object.freeze([...PUBLIC_SCRAPE_TRACKERS, ...RETIRED_SCRAPE_TRACKER_GENERATIONS.slice(retirements).flat()].sort())
/** What a recorded receipt may name: the allowlist and the retired trackers. */
const RECEIPT_SCRAPE_TRACKERS = Object.freeze([...PUBLIC_SCRAPE_TRACKERS, ...RETIRED_SCRAPE_TRACKERS].sort())
/**
 * The client tracker sets the strict harness asked before each retirement, newest first: a receipt taken before generation k
 * retired names every tracker retired at k or later (before v74 all of them; from v74 to v77 the v78 ones).
 */
export const LEGACY_DEFAULT_CLIENT_SCRAPE_TRACKER_SETS = Object.freeze(RETIRED_SCRAPE_TRACKER_GENERATIONS
  .map((_, k) => Object.freeze([...DEFAULT_CLIENT_SCRAPE_TRACKERS, ...RETIRED_SCRAPE_TRACKER_GENERATIONS.slice(k).flat()].sort())).reverse())
/**
 * The receipt allowlist of a receipt's day: an added tracker counts only where the receipt names it (its client trackers or the
 * trackers it asked). One taken before the addition never asked it, even of a torrent announcing it, and replays as it was.
 */
const allowlistOfReceipt = (/** @type {string[]} */ client, /** @type {Set<string>} */ named) =>
  RECEIPT_SCRAPE_TRACKERS.filter(url => !ADDED_SCRAPE_TRACKERS.includes(url) || client.includes(url) || named.has(url))
/** The client trackers a receipt taken before every retirement names. */
export const LEGACY_DEFAULT_CLIENT_SCRAPE_TRACKERS = LEGACY_DEFAULT_CLIENT_SCRAPE_TRACKER_SETS.at(-1)
/** A receipt's own tracker set without the retired trackers it does not name (one taken since they retired). */
const asRecorded = (/** @type {string[]} */ urls, /** @type {Set<string>} */ named) =>
  urls.filter(url => !RETIRED_SCRAPE_TRACKERS.includes(url) || named.has(url))
/**
 * v5: the picker's second look at listing zeros its own tracker could not revive, asked by info
 * hash alone (no torrent yet) on the client's trackers. Measured on the 547 no-seeders shows of
 * the certified run full-9a17c728 (`.local/seeder-liveness`): 135 of 2,758 torrents nyaa's tracker
 * called dead counted a seeder on opentrackr, stealth, torrent.eu.org or exodus.
 */
export const PUBLIC_SCRAPE_VERSION = 'seeder-scrape-v5'
export const PUBLIC_SCRAPE_BUDGET_MS = 8000
/** Hashes in one v5 receipt; the picker asks a larger pool in several. */
export const PUBLIC_SCRAPE_MAX_HASHES = 8
/** A v5 receipt proves a dead swarm (the benchmark's dead pool) only when at least this many trackers counted the hash, none above 0. */
export const PUBLIC_SCRAPE_MIN_ANSWERS = 2
const SOURCE_CONFIG = Object.freeze({
  nyaa: Object.freeze({ version: SEEDER_SCRAPE_VERSION, endpoint: SEEDER_SCRAPE_ENDPOINT }),
  sukebei: Object.freeze({ version: 'seeder-scrape-v2', endpoint: SUKEBEI_SEEDER_SCRAPE_ENDPOINT })
})
const MAX_BYTES = 1024 * 1024
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).sort().join() === [...keys].sort().join()
const hashesFor = values => [...new Set((Array.isArray(values) ? values : []).map(value => String(value).toLowerCase().trim())
  .filter(value => /^[a-f0-9]{40}$/.test(value)))].sort()
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const hex = bytes => [...bytes].map(value => value.toString(16).padStart(2, '0')).join('')
const digest = async bytes => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
const base64 = bytes => { let text = ''; for (const byte of bytes) text += String.fromCharCode(byte); return btoa(text) }
const unbase64 = value => Uint8Array.from(atob(value), letter => letter.charCodeAt(0))
const udpBytes = value => {
  if (typeof value !== 'string' || value.length > 256 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new Error('invalid_udp_bytes')
  const bytes = unbase64(value)
  if (base64(bytes) !== value) throw new Error('invalid_udp_base64')
  return bytes
}
const query = hash => 'info_hash=' + hash.match(/../g).map(byte => `%${byte.toUpperCase()}`).join('')
const urlFor = (hashes, endpoint = SEEDER_SCRAPE_ENDPOINT) => `${endpoint}?${hashes.map(query).join('&')}`

function batchesFor (hashes, endpoint = SEEDER_SCRAPE_ENDPOINT) {
  const batches = []
  let batch = []
  for (const hash of hashes) {
    if (batch.length && urlFor([...batch, hash], endpoint).length > 1300) { batches.push(batch); batch = [] }
    batch.push(hash)
  }
  if (batch.length) batches.push(batch)
  return batches
}

function decodedCounts (bytes, hashes) {
  const row = bencode.decode(bytes)
  if (bencode.decode.position !== bytes.length || !row || row['failure reason'] || !row.files ||
      typeof row.files !== 'object' || Array.isArray(row.files)) throw new Error('invalid_response')
  const counts = new Map()
  for (const [key, value] of Object.entries(row.files)) {
    const hash = /^[a-f\d]{40}$/i.test(key) ? key.toLowerCase() : arr2hex(text2arr(key))
    if (!hashes.includes(hash)) continue
    // A missing `complete` field is unknown, never a measured dead swarm.
    if (Number.isSafeInteger(value?.complete) && value.complete >= 0) counts.set(hash, value.complete)
  }
  return counts
}

/**
 * The scrape URLs `fetchSeederScrape` requests for these hashes, in order (one per batch). The
 * strict benchmark obtains each answer first so the receipt's own bounded window only replays it.
 * @param {string[]} values @param {{ source?: 'nyaa' | 'sukebei' }} [opts]
 */
export function seederScrapeRequestUrls (values, { source = 'nyaa' } = {}) {
  const config = SOURCE_CONFIG[source]
  if (!config) throw new Error('Invalid seeder scrape source')
  return batchesFor(hashesFor(values), config.endpoint).map(batch => urlFor(batch, config.endpoint))
}

/** Seeder counts in one raw HTTP scrape body for the given hashes; throws when the body is not a scrape reply. */
export const decodeScrapeCounts = (bytes, hashes) => decodedCounts(bytes, hashesFor(hashes))

/** Same HTTP scrape protocol as the worker, with one deadline across all batches.
 * The default keeps existing Nyaa receipts byte-for-byte compatible. Explicit
 * Sukebei receipts use a separately versioned, allowlisted tracker endpoint.
 * `pacing` (the strict report's offline re-execution only, scripts/strict-replay.mjs
 * `createReplayPacingClock`): the clock the gap between batches is kept on instead of the wall
 * clock. Every other caller waits the gap in real time, as before.
 * `health` (trackerHealth.js, the app's torrent worker): a tracker whose breaker is open is not asked; each batch reads
 * `tracker_outage` (unknown, never 0), and every answer or miss is noted.
 */
export async function fetchSeederScrape (values, { fetchImpl = globalThis.fetch, signal, source = 'nyaa', pacing, health = null } = {}) {
  const config = SOURCE_CONFIG[source]
  if (!config) throw new Error('Invalid seeder scrape source')
  const hashes = hashesFor(values)
  // The receipt's own timestamps never run backwards (a wall-clock step, e.g. a time sync, would
  // otherwise leave a receipt its own validator refuses: `scrape_request_timing_invalid`).
  let lastMs = -Infinity
  const stamp = () => { lastMs = Math.max(lastMs, Date.now()); return new Date(lastMs).toISOString() }
  const startedAt = stamp()
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  if (signal?.aborted) abort()
  const timer = setTimeout(abort, SEEDER_SCRAPE_BUDGET_MS)
  const requests = []
  try {
    for (const batch of batchesFor(hashes, config.endpoint)) {
      if (requests.length && !controller.signal.aborted && typeof pacing?.sleep === 'function') {
        await pacing.sleep(200)
      } else if (requests.length && !controller.signal.aborted) {
        await new Promise(resolve => {
          const done = () => { clearTimeout(wait); controller.signal.removeEventListener('abort', done); resolve() }
          const wait = setTimeout(done, 200)
          controller.signal.addEventListener('abort', done, { once: true })
        })
      }
      const request = { hashes: batch, url: urlFor(batch, config.endpoint), startedAt: stamp(), finishedAt: null,
        status: 'unavailable', httpStatus: null, bodyBase64: null, bodySha256: null, reason: null }
      if (health?.skip(request.url)) {
        request.reason = TRACKER_OUTAGE_REASON
        request.finishedAt = stamp()
        requests.push(request)
        continue
      }
      let reader
      try {
        controller.signal.throwIfAborted()
        const response = await fetchImpl(request.url, { method: 'GET', redirect: 'error', signal: controller.signal })
        controller.signal.throwIfAborted()
        request.httpStatus = response.status
        if (response.url !== request.url || response.status !== 200) throw new Error(`http_${response.status}`)
        if (!response.body?.getReader) throw new Error('body_unavailable')
        reader = response.body.getReader()
        const chunks = []; let length = 0
        while (true) {
          const { value, done } = await reader.read()
          controller.signal.throwIfAborted()
          if (done) break
          length += value.byteLength
          if (length > MAX_BYTES) throw new Error('too_large')
          chunks.push(value)
        }
        const bytes = new Uint8Array(length); let offset = 0
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
        request.bodyBase64 = base64(bytes)
        request.bodySha256 = await digest(bytes)
        controller.signal.throwIfAborted()
        try { decodedCounts(bytes, batch) } catch { throw new Error('invalid_response') }
        request.status = 'fetched'
      } catch (error) {
        request.reason = controller.signal.aborted ? 'deadline'
          : /^(?:http_\d{3}|body_unavailable|too_large|invalid_response)$/.test(error.message) ? error.message : 'fetch_failed'
      } finally { reader?.cancel().catch(() => {}) }
      request.finishedAt = stamp()
      requests.push(request)
    }
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); controller.abort() }
  // One check, one note: answered when any batch was answered; a miss when none was and one missed its deadline.
  const asked = requests.filter(request => request.reason !== TRACKER_OUTAGE_REASON)
  if (health && asked.length) health.note(config.endpoint, asked.some(request => !trackerMissed(request.reason)))
  return { version: config.version, hashes, endpoint: config.endpoint,
    budgetMs: SEEDER_SCRAPE_BUDGET_MS, startedAt, finishedAt: stamp(), requests }
}

/** Re-derive all measurements from exact raw responses, not serialized count projections. */
export async function validateSeederScrapeReceipt (receipt, expectedHashes, { torrentPayload = null } = {}) {
  if (receipt?.version === OPENTRACKR_SCRAPE_VERSION) return validateOpentrackrScrapeReceipt(receipt, expectedHashes, torrentPayload)
  if (receipt?.version === ANNOUNCE_SCRAPE_VERSION) return validateAnnounceScrapeReceipt(receipt, expectedHashes, torrentPayload)
  if (receipt?.version === PUBLIC_SCRAPE_VERSION) return validatePublicScrapeReceipt(receipt, expectedHashes)
  const fail = reason => ({ ok: false, counts: new Map(), reason })
  const hashes = hashesFor(expectedHashes)
  const config = Object.values(SOURCE_CONFIG).find(source => source.version === receipt?.version)
  if (!exact(receipt, ['version', 'hashes', 'endpoint', 'budgetMs', 'startedAt', 'finishedAt', 'requests']) ||
      !config || receipt.endpoint !== config.endpoint ||
      receipt.budgetMs !== SEEDER_SCRAPE_BUDGET_MS || !same(receipt.hashes, hashes) || !Array.isArray(receipt.requests)) return fail('scrape_receipt_invalid')
  const started = Date.parse(receipt.startedAt); const finished = Date.parse(receipt.finishedAt)
  const batches = batchesFor(hashes, config.endpoint)
  if (!Number.isFinite(started) || !Number.isFinite(finished) || finished < started || receipt.requests.length !== batches.length) return fail('scrape_receipt_timing_invalid')
  const counts = new Map(); let previous = started
  for (let index = 0; index < batches.length; index++) {
    const r = receipt.requests[index]; const batch = batches[index]
    if (!exact(r, ['hashes', 'url', 'startedAt', 'finishedAt', 'status', 'httpStatus', 'bodyBase64', 'bodySha256', 'reason']) ||
        !same(r.hashes, batch) || r.url !== urlFor(batch, config.endpoint)) return fail('scrape_request_binding_invalid')
    const start = Date.parse(r.startedAt); const end = Date.parse(r.finishedAt)
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < previous || end < start || end > finished) return fail('scrape_request_timing_invalid')
    if (r.status === 'fetched' && start >= started + SEEDER_SCRAPE_BUDGET_MS) return fail('scrape_request_after_deadline')
    previous = end
    let bytes
    if (r.bodyBase64 !== null || r.bodySha256 !== null) {
      try {
        if (typeof r.bodyBase64 !== 'string' || r.bodyBase64.length > Math.ceil(MAX_BYTES / 3) * 4) return fail('scrape_body_invalid')
        bytes = unbase64(r.bodyBase64)
        if (bytes.length > MAX_BYTES || base64(bytes) !== r.bodyBase64 || await digest(bytes) !== r.bodySha256) return fail('scrape_body_digest_invalid')
      } catch { return fail('scrape_body_invalid') }
    }
    if (r.status === 'fetched') {
      if (r.reason !== null || r.httpStatus !== 200 || !bytes) return fail('scrape_response_invalid')
      try { for (const [hash, count] of decodedCounts(bytes, batch)) counts.set(hash, count) } catch { return fail('scrape_response_invalid') }
    } else {
      if (r.status !== 'unavailable' || !/^(?:deadline|fetch_failed|body_unavailable|too_large|invalid_response|http_\d{3}|tracker_outage)$/.test(r.reason)) return fail('scrape_failure_invalid')
      if (r.httpStatus !== null && (!Number.isSafeInteger(r.httpStatus) || r.httpStatus < 100 || r.httpStatus > 599)) return fail('scrape_failure_status_invalid')
      if (/^http_/.test(r.reason) && (r.reason !== `http_${r.httpStatus}` || bytes)) return fail('scrape_failure_status_invalid')
      if (['body_unavailable', 'too_large', 'invalid_response'].includes(r.reason) && r.httpStatus !== 200) return fail('scrape_failure_status_invalid')
      if (r.reason === 'invalid_response') {
        if (!bytes) return fail('scrape_failure_body_missing')
        let invalid = false
        try { decodedCounts(bytes, batch) } catch { invalid = true }
        if (!invalid) return fail('scrape_valid_response_hidden')
      } else if (r.reason !== 'deadline' && bytes) return fail('scrape_failure_body_unexpected')
    }
  }
  return { ok: true, counts, reason: null }
}

/** Exact one-hash UDP receipt. Torrent binding is required, not inferred from a
 * positive tracker count or a tracker URL supplied by an untrusted torrent.
 */
export async function validateOpentrackrScrapeReceipt (receipt, expectedHashes, torrentPayload) {
  const fail = reason => ({ ok: false, counts: new Map(), reason })
  const hashes = hashesFor(expectedHashes)
  if (hashes.length !== 1 || !exact(receipt, ['version', 'hashes', 'endpoint', 'budgetMs', 'startedAt', 'finishedAt',
    'remoteAddress', 'remotePort', 'torrentSha256', 'packets']) ||
    receipt.version !== OPENTRACKR_SCRAPE_VERSION || receipt.endpoint !== OPENTRACKR_UDP_ENDPOINT ||
    receipt.budgetMs !== OPENTRACKR_SCRAPE_BUDGET_MS || !same(receipt.hashes, hashes) ||
    receipt.remotePort !== 1337 || !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(receipt.remoteAddress) ||
    !/^[a-f0-9]{64}$/.test(receipt.torrentSha256 || '') || !Array.isArray(receipt.packets) ||
    receipt.packets.length !== 2) return fail('udp_receipt_invalid')
  const start = Date.parse(receipt.startedAt); const end = Date.parse(receipt.finishedAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > OPENTRACKR_SCRAPE_BUDGET_MS + 1000) return fail('udp_timing_invalid')
  if (!(torrentPayload instanceof Uint8Array) || !torrentPayload.byteLength || torrentPayload.byteLength > 12 * 1024 * 1024 ||
    await digest(torrentPayload) !== receipt.torrentSha256) return fail('udp_torrent_invalid')
  let torrent
  try { torrent = await parseTorrent(torrentPayload) } catch { return fail('udp_torrent_invalid') }
  if (String(torrent.infoHash || '').toLowerCase() !== hashes[0]) return fail('udp_torrent_hash_mismatch')
  let announces
  try {
    const decoded = bencode.decode(torrentPayload)
    announces = [decoded.announce, ...(decoded['announce-list'] || []).flat()]
      .filter(Boolean).map(value => new TextDecoder().decode(value))
  } catch { return fail('udp_torrent_invalid') }
  if (!announces.includes(OPENTRACKR_UDP_ENDPOINT)) return fail('udp_tracker_not_announced')
  let seeders
  try {
    seeders = await udpScrapeSeeders(receipt.packets, hashes[0], receipt.remoteAddress, receipt.remotePort, start, end)
  } catch (error) { return fail(error.message) }
  return { ok: true, counts: new Map([[hashes[0], seeders]]), reason: null }
}

/** Canonical announce URL (lowercase scheme and host, explicit port), or null when it is not a plain http(s)/udp tracker. */
export function normalizeAnnounceUrl (value) {
  let url
  try { url = new URL(String(value || '').trim()) } catch { return null }
  const protocol = url.protocol.toLowerCase()
  if (!['http:', 'https:', 'udp:'].includes(protocol) || url.username || url.password || url.search || url.hash) return null
  const host = url.hostname.toLowerCase()
  const port = url.port || (protocol === 'https:' ? '443' : protocol === 'http:' ? '80' : '')
  if (!host || !/^\d+$/.test(port)) return null
  return `${protocol}//${host}:${port}${url.pathname || '/'}`
}

const decodeText = value => {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(value) } catch { return null }
}

/**
 * What the raw torrent says about where its swarm lives: the `private` flag, the normalized
 * announce URLs on the public allowlist, and the HOSTS (registrable domain only, see
 * privateAvailability.js) of every other tracker it announces. Null when the bytes are not a
 * torrent. A private torrent disables DHT and peer exchange, so one that announces no public
 * tracker can only be downloaded through its private tracker (BakaBT passkeys mirrored by Anime
 * Tosho): nobody outside that tracker can fetch it, and announcing someone else's passkey is
 * not ours to do.
 *
 * The raw announce URLs never leave this function: a private tracker's carries the uploader's
 * passkey in its path or query, so only allowlisted public URLs and bare hosts are returned.
 */
export function torrentAnnounceFacts (payload, { allowlist = PUBLIC_SCRAPE_TRACKERS } = {}) {
  if (!(payload instanceof Uint8Array) || !payload.byteLength || payload.byteLength > 12 * 1024 * 1024) return null
  let decoded
  try { decoded = bencode.decode(payload) } catch { return null }
  if (!decoded || typeof decoded !== 'object' || !decoded.info || typeof decoded.info !== 'object') return null
  const raw = [decoded.announce, ...(Array.isArray(decoded['announce-list']) ? decoded['announce-list'].flat() : [])]
    .filter(value => value instanceof Uint8Array).map(decodeText).filter(Boolean)
  const announces = [...new Set(raw)]
  const publicOf = (/** @type {string} */ url) => {
    const normalized = normalizeAnnounceUrl(url)
    return normalized && allowlist.includes(normalized) ? normalized : null
  }
  const publicAnnounces = [...new Set(announces.map(publicOf).filter(Boolean))].sort()
  const otherTrackerHosts = [...new Set(announces.filter(url => !publicOf(url)).map(trackerHostLabel).filter(Boolean))].sort()
  const info = decoded.info
  const lengths = Array.isArray(info.files) ? info.files.map((/** @type {any} */ file) => file?.length) : [info.length]
  const totalBytes = lengths.length && lengths.every(length => Number.isSafeInteger(length) && length >= 0)
    ? lengths.reduce((sum, length) => sum + length, 0) : null
  return { private: info.private === 1, publicAnnounces, otherTrackerHosts, totalBytes }
}

/**
 * The hosts of the trackers a private-tracker-only torrent announces (registrable domain only,
 * never the announce URL: it carries the uploader's passkey). Empty for any other torrent.
 */
export function privateTrackerHosts (payload) {
  const facts = torrentAnnounceFacts(payload)
  return facts?.private && facts.publicAnnounces.length === 0 ? facts.otherTrackerHosts : []
}

/** True when the torrent is private and announces no public tracker: it cannot be downloaded here. */
export function privateTrackerOnly (payload, { allowlist = PUBLIC_SCRAPE_TRACKERS } = {}) {
  const facts = torrentAnnounceFacts(payload, { allowlist })
  return !!facts?.private && facts.publicAnnounces.length === 0
}

/** The exact tracker set a v4 receipt for this torrent must cover. */
export function announceScrapeTrackers (payload, clientTrackers = DEFAULT_CLIENT_SCRAPE_TRACKERS, { allowlist = PUBLIC_SCRAPE_TRACKERS } = {}) {
  const facts = torrentAnnounceFacts(payload, { allowlist })
  if (!facts) return []
  const client = (Array.isArray(clientTrackers) ? clientTrackers : []).map(normalizeAnnounceUrl)
    .filter(url => url && allowlist.includes(url))
  return [...new Set([...facts.publicAnnounces, ...client])].sort()
}

/** BEP 48: the scrape URL replaces the final `announce` path segment; null when the tracker has none. */
export function announceScrapeUrl (announce, hashes) {
  const normalized = normalizeAnnounceUrl(announce)
  if (!normalized || normalized.startsWith('udp:')) return null
  const url = new URL(normalized)
  if (!/\/announce$/.test(url.pathname)) return null
  url.pathname = url.pathname.replace(/\/announce$/, '/scrape')
  return `${url.href}?${hashesFor(hashes).map(query).join('&')}`
}

/** Seeders from one exact UDP connect + scrape exchange, re-derived from the raw packets; throws on any defect. */
async function udpScrapeSeeders (packetsIn, hash, remoteAddress, remotePort, windowStart, windowEnd) {
  if (!Array.isArray(packetsIn) || packetsIn.length !== 2) throw new Error('udp_packet_invalid')
  const packets = []
  let previous = windowStart
  for (const [index, row] of packetsIn.entries()) {
    if (!exact(row, ['action', 'transactionId', 'startedAt', 'finishedAt', 'requestBase64', 'requestSha256',
      'responseBase64', 'responseSha256', 'responseAddress', 'responsePort']) ||
      row.action !== (index === 0 ? 0 : 2) || !Number.isSafeInteger(row.transactionId) ||
      row.transactionId < 0 || row.transactionId > 0xffffffff ||
      row.responseAddress !== remoteAddress || row.responsePort !== remotePort) throw new Error('udp_packet_invalid')
    const packetStart = Date.parse(row.startedAt); const packetEnd = Date.parse(row.finishedAt)
    if (!Number.isFinite(packetStart) || !Number.isFinite(packetEnd) || packetStart < previous || packetEnd < packetStart || packetEnd > windowEnd) throw new Error('udp_packet_timing_invalid')
    previous = packetEnd
    let request; let response
    try { request = udpBytes(row.requestBase64); response = udpBytes(row.responseBase64) } catch { throw new Error('udp_packet_bytes_invalid') }
    if (await digest(request) !== row.requestSha256 || await digest(response) !== row.responseSha256 ||
      request.length < 16 || response.length < 8) throw new Error('udp_packet_digest_invalid')
    const viewRequest = new DataView(request.buffer, request.byteOffset, request.byteLength)
    const viewResponse = new DataView(response.buffer, response.byteOffset, response.byteLength)
    if (viewRequest.getUint32(8) !== row.action || viewRequest.getUint32(12) !== row.transactionId ||
      viewResponse.getUint32(0) !== row.action || viewResponse.getUint32(4) !== row.transactionId) throw new Error('udp_packet_transaction_invalid')
    packets.push({ request, response, viewRequest, viewResponse })
  }
  const [connect, scrape] = packets
  if (connect.request.length !== 16 || connect.response.length !== 16 ||
    connect.viewRequest.getBigUint64(0) !== 0x41727101980n ||
    scrape.request.length !== 36 || scrape.response.length !== 20 ||
    !same([...scrape.request.slice(0, 8)], [...connect.response.slice(8, 16)]) ||
    hex(scrape.request.slice(16, 36)) !== hash) throw new Error('udp_protocol_invalid')
  return scrape.viewResponse.getUint32(8)
}

const HTTP_TRACKER_KEYS = ['announce', 'protocol', 'url', 'startedAt', 'finishedAt', 'status', 'reason', 'httpStatus', 'bodyBase64', 'bodySha256']
const UDP_TRACKER_KEYS = ['announce', 'protocol', 'startedAt', 'finishedAt', 'status', 'reason', 'remoteAddress', 'remotePort', 'packets']
const ANNOUNCE_RECEIPT_KEYS = ['version', 'hashes', 'budgetMs', 'startedAt', 'finishedAt', 'torrentSha256', 'clientTrackers', 'trackers']
/** A tracker row's failure reasons; `tracker_outage` (trackerHealth.js): its breaker was open and it was not asked. */
export const ANNOUNCE_SCRAPE_FAILURES = /^(?:deadline|fetch_failed|body_unavailable|too_large|invalid_response|http_\d{3}|dns_failed|udp_failed|tracker_outage)$/

/**
 * Each answering tracker's count for one hash, re-derived from the raw HTTP bodies and UDP packets
 * of v4/v5 tracker rows inside the receipt window [start, end]. `{ reason }` on any defect. A
 * tracker that answers without the hash has not counted it and is left out.
 * @returns {Promise<{ trackerCounts: Map<string, number>, reason: string | null }>}
 */
async function trackerRowCounts (rows, hash, start, end, budgetMs) {
  const fail = reason => ({ trackerCounts: new Map(), reason })
  const trackerCounts = new Map()
  for (const row of rows) {
    const udp = String(row?.announce || '').startsWith('udp:')
    if (!exact(row, udp ? UDP_TRACKER_KEYS : HTTP_TRACKER_KEYS) || row.protocol !== (udp ? 'udp' : 'http')) return fail('announce_tracker_invalid')
    const rowStart = Date.parse(row.startedAt); const rowEnd = Date.parse(row.finishedAt)
    if (!Number.isFinite(rowStart) || !Number.isFinite(rowEnd) || rowStart < start || rowEnd < rowStart || rowEnd > end) return fail('announce_tracker_timing_invalid')
    if (row.status === 'unavailable') {
      if (!ANNOUNCE_SCRAPE_FAILURES.test(String(row.reason))) return fail('announce_tracker_failure_invalid')
      continue
    }
    if (row.status !== 'fetched' || row.reason !== null || rowStart >= start + budgetMs) return fail('announce_tracker_status_invalid')
    if (udp) {
      const port = Number(new URL(row.announce).port)
      if (row.remotePort !== port || !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(row.remoteAddress || '')) return fail('announce_udp_remote_invalid')
      try {
        trackerCounts.set(row.announce, await udpScrapeSeeders(row.packets, hash, row.remoteAddress, row.remotePort, rowStart, rowEnd))
      } catch (error) { return fail(error.message) }
      continue
    }
    if (row.url !== announceScrapeUrl(row.announce, [hash]) || row.httpStatus !== 200 ||
      typeof row.bodyBase64 !== 'string' || row.bodyBase64.length > Math.ceil(MAX_BYTES / 3) * 4) return fail('announce_http_invalid')
    let bytes
    try { bytes = unbase64(row.bodyBase64) } catch { return fail('announce_http_body_invalid') }
    if (bytes.length > MAX_BYTES || base64(bytes) !== row.bodyBase64 || await digest(bytes) !== row.bodySha256) return fail('announce_http_body_invalid')
    let counts
    try { counts = decodedCounts(bytes, [hash]) } catch { return fail('announce_http_response_invalid') }
    if (counts.has(hash)) trackerCounts.set(row.announce, counts.get(hash))
  }
  return { trackerCounts, reason: null }
}

const PUBLIC_RECEIPT_KEYS = ['version', 'hashes', 'budgetMs', 'startedAt', 'finishedAt', 'clientTrackers', 'entries']

/** The client trackers a v5 receipt may name: allowlisted, normalized, sorted, once each. */
export function publicScrapeClientTrackers (clientTrackers = DEFAULT_CLIENT_SCRAPE_TRACKERS, { allowlist = PUBLIC_SCRAPE_TRACKERS } = {}) {
  return [...new Set((Array.isArray(clientTrackers) ? clientTrackers : []).map(normalizeAnnounceUrl)
    .filter(url => url && allowlist.includes(url)))].sort()
}

/**
 * seeder-scrape-v5: one entry per hash, each listing every client tracker in `clientTrackers`
 * (answered or not, so none can be dropped to shape the result), in the v4 row format. Bound to
 * the info hash alone: the client announces every torrent to these trackers, so a seeder any of
 * them counts is a swarm the client reaches.
 *
 *   any tracker counts a seeder -> live, the largest count
 *   otherwise                   -> no measurement (never a zero: a public tracker answers 0 for
 *                                  any hash it has never seen)
 *
 * `answered` is, per hash, how many trackers counted it at all; the benchmark's dead-pool proof
 * reads it (PUBLIC_SCRAPE_MIN_ANSWERS).
 */
export async function validatePublicScrapeReceipt (receipt, expectedHashes) {
  const fail = reason => ({ ok: false, counts: new Map(), trackerCounts: new Map(), answered: new Map(), reason })
  const hashes = hashesFor(expectedHashes)
  if (!exact(receipt, PUBLIC_RECEIPT_KEYS) || receipt.version !== PUBLIC_SCRAPE_VERSION || receipt.budgetMs !== PUBLIC_SCRAPE_BUDGET_MS ||
    !hashes.length || hashes.length > PUBLIC_SCRAPE_MAX_HASHES || !same(receipt.hashes, hashes) ||
    !Array.isArray(receipt.entries) || !Array.isArray(receipt.clientTrackers)) return fail('public_receipt_invalid')
  const client = receipt.clientTrackers
  if (!client.length || !same(client, publicScrapeClientTrackers(client, { allowlist: RECEIPT_SCRAPE_TRACKERS })) ||
    client.some(url => typeof url !== 'string')) return fail('public_client_trackers_invalid')
  const start = Date.parse(receipt.startedAt); const end = Date.parse(receipt.finishedAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > PUBLIC_SCRAPE_BUDGET_MS + 1000) return fail('public_timing_invalid')
  if (receipt.entries.length !== hashes.length) return fail('public_entries_invalid')
  const counts = new Map(); const trackerCounts = new Map(); const answered = new Map()
  for (const [index, entry] of receipt.entries.entries()) {
    if (!exact(entry, ['hash', 'trackers']) || entry.hash !== hashes[index] || !Array.isArray(entry.trackers) ||
      !same(entry.trackers.map(row => row?.announce), client)) return fail('public_entry_invalid')
    const rows = await trackerRowCounts(entry.trackers, entry.hash, start, end, PUBLIC_SCRAPE_BUDGET_MS)
    if (rows.reason) return fail(rows.reason)
    trackerCounts.set(entry.hash, rows.trackerCounts)
    answered.set(entry.hash, rows.trackerCounts.size)
    const live = Math.max(0, ...rows.trackerCounts.values())
    if (live > 0) counts.set(entry.hash, live)
  }
  return { ok: true, counts, trackerCounts, answered, reason: null }
}

/**
 * Multi-tracker receipt for one torrent, bound to its raw bytes. Every allowlisted tracker the
 * torrent or the client announces to is listed, answered or not, so none can be dropped to
 * shape the result. Counts are re-derived from the raw HTTP bodies and UDP packets:
 *
 *   any tracker counts a seeder                        -> live, the largest count
 *   >= 2 of the torrent's OWN trackers answer 0, none more -> measured zero (a dead swarm)
 *   otherwise (one zero, client-only zeros, no answers) -> no measurement
 *
 * A client tracker is a swarm the client reaches, so its seeder makes the torrent live; its
 * zero proves nothing, because a public tracker answers 0 for any hash it has never seen
 * (opentrackr, stealth and anirena all do for a random hash). A dead swarm must rest on the
 * trackers the torrent itself announces. A tracker that answers without the hash (nyaa's
 * tracker for a torrent it never saw) has not counted it. `trackerCounts` reports each
 * answering tracker's figure for diagnostics. `torrentTrackers` (the torrent's own allowlisted
 * announces, written since the own-tracker quorum) must equal what the raw torrent says; the
 * benchmark verdict reads it to tell own answers from client ones without the torrent bytes.
 */
export async function validateAnnounceScrapeReceipt (receipt, expectedHashes, torrentPayload) {
  const fail = reason => ({ ok: false, counts: new Map(), trackerCounts: new Map(), reason })
  const hashes = hashesFor(expectedHashes)
  if (hashes.length !== 1 || !(exact(receipt, ANNOUNCE_RECEIPT_KEYS) || exact(receipt, [...ANNOUNCE_RECEIPT_KEYS, 'torrentTrackers'])) ||
    receipt.version !== ANNOUNCE_SCRAPE_VERSION || receipt.budgetMs !== ANNOUNCE_SCRAPE_BUDGET_MS || !same(receipt.hashes, hashes) ||
    !/^[a-f0-9]{64}$/.test(receipt.torrentSha256 || '') || !Array.isArray(receipt.trackers) || !Array.isArray(receipt.clientTrackers)) return fail('announce_receipt_invalid')
  const start = Date.parse(receipt.startedAt); const end = Date.parse(receipt.finishedAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > ANNOUNCE_SCRAPE_BUDGET_MS + 1000) return fail('announce_timing_invalid')
  if (!(torrentPayload instanceof Uint8Array) || !torrentPayload.byteLength || torrentPayload.byteLength > 12 * 1024 * 1024 ||
    await digest(torrentPayload) !== receipt.torrentSha256) return fail('announce_torrent_invalid')
  let torrent
  try { torrent = await parseTorrent(torrentPayload) } catch { return fail('announce_torrent_invalid') }
  if (String(torrent.infoHash || '').toLowerCase() !== hashes[0]) return fail('announce_torrent_hash_mismatch')
  const client = receipt.clientTrackers
  if (!client.every(url => typeof url === 'string' && RECEIPT_SCRAPE_TRACKERS.includes(url)) || !same(client, [...new Set(client)].sort())) return fail('announce_client_trackers_invalid')
  // A receipt from before a tracker retired names it; one taken since does not (RETIRED_SCRAPE_TRACKERS).
  const named = new Set(receipt.trackers.map(row => row?.announce))
  const allow = allowlistOfReceipt(client, named)
  const expected = asRecorded(announceScrapeTrackers(torrentPayload, client, { allowlist: allow }), named)
  if (!same(receipt.trackers.map(row => row?.announce), expected)) return fail('announce_tracker_set_invalid')
  const own = new Set(asRecorded(torrentAnnounceFacts(torrentPayload, { allowlist: allow })?.publicAnnounces || [], named))
  if (Object.hasOwn(receipt, 'torrentTrackers') && !same(receipt.torrentTrackers, [...own].sort())) return fail('announce_torrent_trackers_invalid')
  const rows = await trackerRowCounts(receipt.trackers, hashes[0], start, end, ANNOUNCE_SCRAPE_BUDGET_MS)
  if (rows.reason) return fail(rows.reason)
  const trackerCounts = rows.trackerCounts
  const live = Math.max(0, ...trackerCounts.values())
  const counts = new Map()
  if (live > 0) counts.set(hashes[0], live)
  // Zeros count toward the quorum only from the torrent's own trackers (see above).
  else if ([...trackerCounts].filter(([url, value]) => value === 0 && own.has(url)).length >= ANNOUNCE_SCRAPE_MIN_ZERO_TRACKERS) counts.set(hashes[0], 0)
  return { ok: true, counts, trackerCounts, reason: null }
}

/**
 * Whether a tracker of the torrent's OWN announce list measured it at zero seeders: a listing count of 0 (nyaa's or sukebei's
 * own tracker), a v1/v2 scrape count of 0, a v3 opentrackr zero (v3 requires the torrent to announce opentrackr), or a 0 from an
 * own tracker in a v4 or v5 receipt (own = the raw torrent's allowlisted announces). A client-default tracker's zero is not
 * counted: it answers 0 for any hash it has never seen (validateAnnounceScrapeReceipt). A receipt that cannot be read, or a
 * torrent-bound one without its torrent, counts as a zero (fail closed). The walk reads it before letting a verified release
 * whose swarm nobody counted stand against weaker ones (verified-selection-v18).
 * @param {any} item @param {any[]} receipts @param {Uint8Array | null} [torrentPayload]
 */
export async function ownTrackerMeasuredZero (item, receipts, torrentPayload = null) {
  const hash = String(item?.infoHash || '').trim().toLowerCase()
  if (!/^[a-f0-9]{40}$/.test(hash) || item?.seeders === 0) return true
  const payload = torrentPayload instanceof Uint8Array && torrentPayload.byteLength ? torrentPayload : null
  // The torrent's own trackers as the receipt recorded them: a retired one counts where the receipt names it (asRecorded).
  const ownAnnounces = payload ? torrentAnnounceFacts(payload, { allowlist: RECEIPT_SCRAPE_TRACKERS })?.publicAnnounces || [] : []
  const ownIn = (/** @type {any[]} */ rows) => new Set(asRecorded(ownAnnounces, new Set(rows.map(row => row?.announce))))
  for (const receipt of new Set((Array.isArray(receipts) ? receipts : []).filter(Boolean))) {
    if (!Array.isArray(receipt.hashes) || !receipt.hashes.includes(hash)) continue
    if (receipt.version === ANNOUNCE_SCRAPE_VERSION || receipt.version === OPENTRACKR_SCRAPE_VERSION) {
      if (!payload) return true
      const result = receipt.version === ANNOUNCE_SCRAPE_VERSION
        ? await validateAnnounceScrapeReceipt(receipt, [hash], payload)
        : await validateOpentrackrScrapeReceipt(receipt, [hash], payload)
      if (!result.ok) return true
      const zero = receipt.version === OPENTRACKR_SCRAPE_VERSION
        ? result.counts.get(hash) === 0
        : [...result.trackerCounts].some(([url, value]) => value === 0 && ownIn(receipt.trackers).has(url))
      if (zero) return true
    } else if (receipt.version === PUBLIC_SCRAPE_VERSION) {
      const result = await validatePublicScrapeReceipt(receipt, receipt.hashes)
      if (!result.ok) return true
      const own = ownIn(receipt.entries.find(entry => entry.hash === hash)?.trackers || [])
      if ([...(result.trackerCounts.get(hash) || new Map())].some(([url, value]) => value === 0 && own.has(url))) return true
    } else {
      const result = await validateSeederScrapeReceipt(receipt, receipt.hashes)
      if (!result.ok || result.counts.get(hash) === 0) return true
    }
  }
  return false
}

export async function replaySeederScrapeReceipt (receipt, hashes) {
  const result = await validateSeederScrapeReceipt(receipt, hashes)
  if (!result.ok) throw new Error(result.reason)
  result.counts.receipt = receipt
  return result.counts
}

/** State of the saved observation, not a claim that the swarm is live now.
 * A successful scrape with no `complete` field differs from failed transport;
 * neither becomes zero. Counts are always re-derived from raw response bytes.
 */
export async function seederAvailability (item, receipt = item?.seederScrape, torrentPayload = null, { asOfMs = Date.now() } = {}) {
  if (item?.kind === 'nzb') return { status: 'not_applicable', seeders: null, source: null, observedAt: null }
  const hash = String(item?.infoHash || '').trim().toLowerCase()
  if (receipt?.version === PUBLIC_SCRAPE_VERSION) {
    // v5 (the picker's look at a listing zero on the client's trackers) only ever revives: a
    // seeder there is live, anything else is no measurement, never a dead swarm.
    const result = await validatePublicScrapeReceipt(receipt, receipt.hashes)
    if (!result.ok || !receipt.hashes.includes(hash)) return { status: 'invalid_evidence', seeders: null, source: 'tracker', observedAt: null }
    if (result.counts.has(hash)) return { status: 'measured_live', seeders: result.counts.get(hash), source: 'tracker', observedAt: receipt.finishedAt }
    return { status: 'measurement_missing', seeders: null, source: 'tracker', observedAt: receipt.finishedAt, reason: 'public_trackers_inconclusive' }
  }
  if (receipt) {
    // v3 (one opentrackr UDP exchange) and v4 (every allowlisted tracker the torrent or the
    // client announces to) are bound to the raw torrent and taken after its files verified.
    const announce = receipt.version === ANNOUNCE_SCRAPE_VERSION
    const alternate = receipt.version === OPENTRACKR_SCRAPE_VERSION || announce
    if (alternate && !(torrentPayload instanceof Uint8Array)) {
      return { status: 'measurement_missing', seeders: null, source: 'tracker', observedAt: null, reason: 'udp_torrent_payload_missing' }
    }
    const result = announce
      ? await validateAnnounceScrapeReceipt(receipt, [hash], torrentPayload)
      : alternate
        ? await validateOpentrackrScrapeReceipt(receipt, [hash], torrentPayload)
        : await validateSeederScrapeReceipt(receipt, receipt.hashes)
    if (!result.ok || !receipt.hashes.includes(hash)) return { status: 'invalid_evidence', seeders: null, source: 'tracker', observedAt: null }
    if (alternate && (asOfMs - Date.parse(receipt.finishedAt) > 10 * 60_000 || Date.parse(receipt.finishedAt) > asOfMs + 30_000)) {
      return { status: 'measurement_missing', seeders: null, source: 'tracker', observedAt: receipt.finishedAt, reason: 'stale_udp_measurement' }
    }
    const request = alternate ? null : receipt.requests.find(row => row.hashes.includes(hash))
    if (result.counts.has(hash)) {
      const seeders = result.counts.get(hash)
      // One alternate tracker's zero is not a dead swarm. A v4 zero is: the validator only
      // reports one when at least two of the torrent's own trackers answered 0 and no
      // tracker counted a seeder.
      if (alternate && !announce && seeders === 0) return { status: 'measurement_missing', seeders: null,
        source: 'tracker', observedAt: receipt.finishedAt, reason: 'alternate_tracker_zero' }
      return { status: seeders > 0 ? 'measured_live' : 'measured_zero', seeders,
        source: 'tracker', observedAt: (alternate ? receipt.finishedAt : request?.finishedAt) || receipt.finishedAt }
    }
    if (announce) return { status: 'measurement_missing', seeders: null, source: 'tracker', observedAt: receipt.finishedAt, reason: 'announce_trackers_inconclusive' }
    return { status: request?.status === 'unavailable' ? 'scrape_failed' : 'measurement_missing',
      seeders: null, source: 'tracker', observedAt: request?.finishedAt || receipt.finishedAt,
      ...(request?.reason ? { reason: request.reason } : {}) }
  }
  const seeders = item?.seeders
  if (typeof seeders === 'number' && Number.isSafeInteger(seeders) && seeders >= 0) {
    return { status: seeders > 0 ? 'measured_live' : 'measured_zero', seeders, source: 'listing', observedAt: null }
  }
  return { status: 'unmeasured', seeders: null, source: null, observedAt: null }
}
