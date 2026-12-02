/**
 * Fill missing sizes on curated (SeaDex) releases so AutoGrab's size-band preference
 * can actually see them.
 *
 * Cascade used to ship every SeaDex row with `size: ''`. The size gate then treated
 * that as "unmeasured = in-band", and a curated remux with no published size beat a
 * measured standard encode — the opposite of what `autoGrabSize: 'standard'` says.
 *
 * Prefer the file lengths SeaDex already publishes. Only when those are absent do we
 * fetch a `.torrent` and read its metadata — and only for curated rows, never for the
 * whole Nyaa pool.
 */
import parseTorrent from 'parse-torrent'
import { sizeToBytes } from './rankCandidates.js'
import { isHttpTorrentMetadataUrl } from './torrentId.js'
import Debug from 'debug'
import { scopedState } from '../../scopedState.js'

const debug = Debug('ui:seasonal:curatedSize')

/** Cap concurrent .torrent fetches during a single hydrate pass. */
const HYDRATE_CONCURRENCY = 3
/** Don't hang AutoGrab on a slow mirror. */
const HYDRATE_TIMEOUT_MS = 4000

/** JSON wire shape version for the offline picker replay cache. */
export const CURATED_SIZE_REPLAY_SNAPSHOT_VERSION = 2
/** A hydrate request is always a bounded metadata read, never a write. */
export const CURATED_SIZE_REPLAY_REQUEST_METHOD = 'GET'
/**
 * Exact outcomes retained in a strict replay receipt.  Zero is significant for every
 * non-`parsed` result: it means the production picker deliberately left the size unknown
 * after a bounded attempt, rather than silently treating the cache as empty.
 */
export const CURATED_SIZE_REPLAY_OUTCOMES = Object.freeze([
  'parsed',
  'parsed_zero',
  'http_error',
  'response_invalid',
  'body_read_error',
  'metadata_too_small',
  'parse_error',
  'fetch_error'
])
const MAX_REPLAY_SIZE_CACHE_ENTRIES = 100_000
const MAX_REPLAY_SIZE_CACHE_KEY_LENGTH = 8_192
const MAX_REPLAY_SIZE_BASENAME_LENGTH = 4_096
const CURATED_SIZE_REPLAY_OUTCOME_SET = new Set(CURATED_SIZE_REPLAY_OUTCOMES)

/**
 * Sizes already read out of a `.torrent`, keyed by the URL fetched.
 *
 * An AutoGrab poll re-runs the whole cascade, so without this the same handful of curated
 * rows cost a fresh download every few minutes for a number that cannot change — a torrent
 * is immutable under its infohash. Failures are cached as `0` on purpose: a mirror that
 * 404s or times out will do it again, and retrying on every poll is how a 4-second timeout
 * turns into a permanent tax on grabbing.
 *
 * @type {{ cache: Map<string, {
 *   cacheKey: string,
 *   metadataUrl: string,
 *   basename: string,
 *   requestMethod: 'GET',
 *   outcome: string,
 *   status: number | null,
 *   parsedBytes: number
 * }>, revision: number }}
 */
const processSizes = { cache: new Map(), revision: 0 }
// A timed-out/aborted hydrate can still settle after a benchmark has moved to its next
// independent row. Revision-guard every eventual write (`revision`) so a late zero failure
// cannot poison that later row's restored preflight state. The app keeps one cache per
// process; the strict benchmark keeps one per show (scopedState.js).
/** @returns {typeof processSizes} */
const sizeState = () => scopedState('curated_size', () => ({ cache: new Map(), revision: 0 }), processSizes)

/** Test seam — the cache is process-lifetime and would leak between cases otherwise. */
export function resetCuratedSizeCacheForTest () {
  const sizes = sizeState()
  sizes.revision++
  sizes.cache.clear()
}

/**
 * Canonical request URL retained in an offline receipt.  It intentionally uses the same
 * URL parser that fetch and the strict transport trace use, so a report can bind this
 * record to one allowed candidate URL without relying on cache-key string tricks.
 *
 * @param {unknown} value
 * @returns {string}
 */
function canonicalMetadataUrl (value) {
  const raw = String(value || '').trim()
  if (!raw || !isHttpTorrentMetadataUrl(raw)) return ''
  try { return new URL(raw).toString() } catch (_) { return '' }
}

/** @param {string} metadataUrl @param {string} basename */
function curatedSizeCacheKey (metadataUrl, basename) {
  return `${metadataUrl} :: ${basename}`
}

/** @param {unknown} value */
function canonicalHttpStatus (value) {
  const status = Number(value)
  return Number.isSafeInteger(status) && status >= 100 && status <= 599 ? status : null
}

/** @param {number | null} status */
function successfulHttpStatus (status) {
  // A real Fetch Response always has an HTTP status. `null` remains representable so the
  // application keeps its historical behavior with a deliberately tiny test double; the
  // strict report separately requires a matching transport status before certification.
  return status === null || (status >= 200 && status < 300)
}

/**
 * @param {{
 *   metadataUrl: string,
 *   basename: string,
 *   outcome: string,
 *   status: number | null,
 *   parsedBytes: number
 * }} value
 */
function curatedSizeReplayEntry (value) {
  return {
    cacheKey: curatedSizeCacheKey(value.metadataUrl, value.basename),
    metadataUrl: value.metadataUrl,
    basename: value.basename,
    requestMethod: CURATED_SIZE_REPLAY_REQUEST_METHOD,
    outcome: value.outcome,
    status: value.status,
    parsedBytes: value.parsedBytes
  }
}

/** @param {any} entry */
function validCuratedSizeReplayOutcome (entry) {
  if (!CURATED_SIZE_REPLAY_OUTCOME_SET.has(entry.outcome)) return false
  if (!Number.isSafeInteger(entry.parsedBytes) || entry.parsedBytes < 0) return false
  if (!(entry.status === null || (Number.isSafeInteger(entry.status) && entry.status >= 100 && entry.status <= 599))) return false

  const successful = successfulHttpStatus(entry.status)
  if (entry.outcome === 'parsed') return successful && entry.parsedBytes > 0
  if (entry.outcome === 'parsed_zero' || entry.outcome === 'body_read_error' ||
    entry.outcome === 'metadata_too_small' || entry.outcome === 'parse_error') {
    return successful && entry.parsedBytes === 0
  }
  if (entry.outcome === 'http_error') return entry.status !== null && !successful && entry.parsedBytes === 0
  // A malformed response or rejected fetch has no trustworthy HTTP status to bind.
  return entry.status === null && entry.parsedBytes === 0
}

/** @param {unknown} value */
function canonicalCuratedSizeCacheSnapshot (value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    value.version !== CURATED_SIZE_REPLAY_SNAPSHOT_VERSION || !Array.isArray(value.entries) ||
    value.entries.length > MAX_REPLAY_SIZE_CACHE_ENTRIES) return null

  const seen = new Set()
  /** @type {ReturnType<typeof curatedSizeReplayEntry>[]} */
  const entries = []
  for (const rawEntry of value.entries) {
    if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) return null
    const cacheKey = rawEntry.cacheKey
    const metadataUrl = rawEntry.metadataUrl
    const basename = rawEntry.basename
    if (typeof cacheKey !== 'string' || !cacheKey || cacheKey.length > MAX_REPLAY_SIZE_CACHE_KEY_LENGTH ||
      cacheKey.includes('\u0000') || seen.has(cacheKey) || typeof metadataUrl !== 'string' ||
      metadataUrl.length > MAX_REPLAY_SIZE_CACHE_KEY_LENGTH || typeof basename !== 'string' ||
      basename.length > MAX_REPLAY_SIZE_BASENAME_LENGTH || basename.includes('\u0000') ||
      rawEntry.requestMethod !== CURATED_SIZE_REPLAY_REQUEST_METHOD ||
      canonicalMetadataUrl(metadataUrl) !== metadataUrl ||
      cacheKey !== curatedSizeCacheKey(metadataUrl, basename) ||
      !validCuratedSizeReplayOutcome(rawEntry)) return null
    seen.add(cacheKey)
    entries.push(curatedSizeReplayEntry(rawEntry))
  }
  // A Map's insertion order is an implementation detail of the live process. Sorting makes
  // a captured artifact byte-stable while preserving exactly the same key → size outcome.
  entries.sort((a, b) => a.cacheKey < b.cacheKey ? -1 : (a.cacheKey > b.cacheKey ? 1 : 0))
  return { version: CURATED_SIZE_REPLAY_SNAPSHOT_VERSION, entries }
}

/**
 * Take a JSON-safe deterministic copy of the in-process curated size cache. Zero-valued
 * entries are intentionally retained: they record a bounded metadata attempt that failed
 * and must suppress a retry during an offline replay just like a measured byte count does.
 */
export function snapshotCuratedSizeCacheForReplay () {
  return canonicalCuratedSizeCacheSnapshot({
    version: CURATED_SIZE_REPLAY_SNAPSHOT_VERSION,
    entries: [...sizeState().cache.values()]
  })
}

/**
 * Install a saved curated-size outcome without fetching any metadata. Validation is atomic:
 * an invalid artifact leaves the live cache untouched, while a valid install replaces every
 * entry so each independent replay row can begin from its own recorded preflight state.
 *
 * @param {unknown} snapshot
 * @returns {{ ok: true, snapshot: { version: number, entries: ReturnType<typeof curatedSizeReplayEntry>[] } } | { ok: false, reason: 'curated_size_snapshot_invalid' }}
 */
export function installCuratedSizeCacheSnapshotForReplay (snapshot) {
  const canonical = canonicalCuratedSizeCacheSnapshot(snapshot)
  if (!canonical) return { ok: false, reason: 'curated_size_snapshot_invalid' }
  const next = new Map(canonical.entries.map((entry) => [entry.cacheKey, entry]))
  const sizes = sizeState()
  sizes.revision++
  sizes.cache.clear()
  for (const [key, entry] of next) sizes.cache.set(key, entry)
  return { ok: true, snapshot: canonical }
}

/**
 * Total bytes across a SeaDex `files` list.
 * @param {{ length?: number }[] | null | undefined} files
 * @returns {number}
 */
export function torrentSizeFromSeadexFiles (files) {
  if (!Array.isArray(files) || !files.length) return 0
  let total = 0
  for (const f of files) {
    const n = Number(f?.length)
    if (Number.isFinite(n) && n > 0) total += n
  }
  return total
}

/** Filename without its directories, lower-cased, for comparing a row title to a file. */
function basenameKey (name) {
  return String(name || '').split(/[\\/]/).pop().trim().toLowerCase()
}

/**
 * Bytes the given title stands for inside a parsed torrent.
 *
 * A curated row is often named after *one* file in a season pack, and downstream that row
 * counts as a single episode. Handing it the pack total is the same mismatch
 * `seadexRowSize` exists to prevent, so match the title against the torrent's file list
 * first and only fall back to the total when the title names the torrent rather than a
 * file inside it.
 *
 * @param {Uint8Array | Buffer | ArrayBuffer} buf
 * @param {string} [title] the row's title, when it may name a single file
 * @returns {Promise<number>}
 */
export async function parseTorrentTotalLength (buf, title = '') {
  const parsed = await parseTorrent(buf)
  const files = Array.isArray(parsed?.files) ? parsed.files : []
  const wanted = basenameKey(title)
  if (wanted && files.length > 1) {
    const hit = files.find((f) => basenameKey(f?.name) === wanted || basenameKey(f?.path) === wanted)
    const bytes = Number(hit?.length)
    if (Number.isFinite(bytes) && bytes > 0) return bytes
    // Named a file we cannot find in the torrent — the total would describe something
    // else entirely, so stay unmeasured rather than report a number for the wrong thing.
    return 0
  }
  const direct = Number(parsed?.length)
  if (Number.isFinite(direct) && direct > 0) return direct
  return torrentSizeFromSeadexFiles(files)
}

/**
 * Whether this row is a curated SeaDex release with no usable size yet.
 * @param {import('./types.js').NyaaItem | null | undefined} item
 */
export function isCuratedUnknownSize (item) {
  if (!item) return false
  const curated = !!(item.seadex || item.seadexBest || item.host === 'seadex')
  if (!curated) return false
  return sizeToBytes(item.size) <= 0
}

/**
 * HTTP .torrent URL we can fetch for metadata — magnets need a swarm round-trip we
 * will not do at ranking time.
 * @param {import('./types.js').NyaaItem} item
 */
function httpTorrentUrl (item) {
  const candidates = [item?.link, item?.toshoUrl, item?.nyaaUrl]
  for (const raw of candidates) {
    const link = String(raw || '')
    if (!link) continue
    if (isHttpTorrentMetadataUrl(link)) return link
    // SeaDex often stores the Nyaa view page; the download endpoint is predictable.
    const view = link.match(/^https?:\/\/(?:www\.)?nyaa\.si\/view\/(\d+)/i)
    if (view) return `https://nyaa.si/download/${view[1]}.torrent`
  }
  return ''
}

/**
 * @param {string} url
 * @param {string} title row title, so a pack yields the named file's length
 * @param {{ fetch?: typeof fetch, timeoutMs?: number, unbounded?: boolean }} [opts]  `unbounded: true` (the
 *   strict benchmark's answer-driven picker only) starts no timer: its transport times every attempt and
 *   retries it until served, so a slow answer is used instead of being cached as a zero.
 * @returns {Promise<number>}
 */
async function sizeFromTorrentUrl (url, title, opts = {}) {
  const doFetch = opts.fetch || globalThis.fetch
  const timeoutMs = opts.timeoutMs ?? HYDRATE_TIMEOUT_MS
  const fetchUrl = String(url || '')
  const metadataUrl = canonicalMetadataUrl(url)
  const basename = basenameKey(title)
  if (!doFetch || !metadataUrl) return 0
  const cacheKey = curatedSizeCacheKey(metadataUrl, basename)
  const sizes = sizeState()
  const cached = sizes.cache.get(cacheKey)
  if (cached) return cached.parsedBytes
  const startedAtRevision = sizes.revision
  const remember = (outcome, status, parsedBytes) => {
    const entry = curatedSizeReplayEntry({
      metadataUrl,
      basename,
      outcome,
      status,
      parsedBytes: Number.isFinite(parsedBytes) && parsedBytes > 0 ? parsedBytes : 0
    })
    if (startedAtRevision === sizes.revision) sizes.cache.set(cacheKey, entry)
    return entry.parsedBytes
  }
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = ctrl && opts.unbounded !== true ? setTimeout(() => ctrl.abort(), timeoutMs) : null
  let res
  try {
    // Keep the production request spelling untouched; only the cache receipt is canonical.
    // The strict transport applies the same URL canonicalisation to its trace before the
    // report binds the two pieces of evidence.
    res = await doFetch(fetchUrl, { redirect: 'follow', signal: ctrl?.signal })
  } catch (e) {
    debug('torrent size fetch failed', metadataUrl, e?.message || e)
    if (timer) clearTimeout(timer)
    return remember('fetch_error', null, 0)
  }

  const status = canonicalHttpStatus(res?.status)
  try {
    if (!res?.ok) {
      return remember(status === null ? 'response_invalid' : 'http_error', status, 0)
    }
    let buf
    try {
      buf = new Uint8Array(await res.arrayBuffer())
    } catch (e) {
      debug('torrent size body read failed', metadataUrl, e?.message || e)
      return remember('body_read_error', status, 0)
    }
    if (buf.byteLength < 16) {
      return remember('metadata_too_small', status, 0)
    }
    try {
      const bytes = await parseTorrentTotalLength(buf, title)
      return remember(bytes > 0 ? 'parsed' : 'parsed_zero', status, bytes)
    } catch (e) {
      debug('torrent size metadata parse failed', metadataUrl, e?.message || e)
      return remember('parse_error', status, 0)
    }
  } catch (e) {
    // This catches only unexpected response-object access failures. Network and body
    // failures are labelled separately above so a strict replay can account for exactly
    // which zero outcome its matching transport trace represents.
    debug('torrent size response handling failed', metadataUrl, e?.message || e)
    return remember('response_invalid', null, 0)
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * Fill `size` on curated rows that still lack one, by fetching their `.torrent`.
 * Mutates items in place; returns the same array.
 *
 * @param {import('./types.js').NyaaItem[]} items
 * @param {{ fetch?: typeof fetch, timeoutMs?: number, concurrency?: number, unbounded?: boolean }} [opts]
 * @returns {Promise<import('./types.js').NyaaItem[]>}
 */
export async function hydrateCuratedUnknownSizes (items, opts = {}) {
  const list = Array.isArray(items) ? items : []
  const pending = list.filter((it) => isCuratedUnknownSize(it) && httpTorrentUrl(it))
  if (!pending.length) return list

  const concurrency = Math.max(1, opts.concurrency ?? HYDRATE_CONCURRENCY)
  let i = 0
  async function worker () {
    while (i < pending.length) {
      const item = pending[i++]
      const url = httpTorrentUrl(item)
      const bytes = await sizeFromTorrentUrl(url, item?.title || '', opts)
      if (bytes > 0) item.size = bytes
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, () => worker()))
  return list
}
