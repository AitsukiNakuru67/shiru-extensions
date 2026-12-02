/**
 * Identity checks for direct torrent metadata before it is handed to WebTorrent.
 *
 * A torrent URL is only a location; an upstream redirect or swapped response can point at
 * any swarm.  AutoGrab already has the selected release's v1 info hash, so bytes from a
 * direct URL must be parsed and bound to that identity before staging.
 */
import parseTorrent from 'parse-torrent'
import { directTorrentMetadataUrls, isHttpTorrentMetadataUrl } from './torrentId.js'

const V1_INFO_HASH = /^[a-f0-9]{40}$/

/** A direct metadata mirror must not hold an AutoGrab worker forever. */
export const TORRENT_METADATA_TIMEOUT_MS = 8_000
/** Generous for a multi-file torrent's piece hashes, bounded against hostile responses. */
export const TORRENT_METADATA_MAX_BYTES = 12 * 1024 * 1024
/** Same bounded retry shape as the seasonal HTTP client: initial attempt plus two retries. */
export const TORRENT_METADATA_HTTP_RETRIES = 2
export const TORRENT_METADATA_RETRY_DELAY_MS = 400
/** The main-process exact-hash index lookup is optional, but may not hold enqueue forever. */
export const TORRENT_METADATA_INDEX_LOOKUP_TIMEOUT_MS = 8_000
const MAX_MAGNET_LENGTH = 16 * 1024

/**
 * Canonicalize only the v1 SHA-1 identity used by Shiru's selected torrent rows.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeTorrentInfoHash (value) {
  const hash = String(value || '').trim().toLowerCase()
  return V1_INFO_HASH.test(hash) ? hash : null
}

/** @param {unknown} value */
function asTorrentBytes (value) {
  if (value instanceof Uint8Array) return value
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  return null
}

/** @param {unknown} value */
function compactError (value) {
  return String(value?.message || value || 'torrent_parse_failed').replace(/\s+/g, ' ').slice(0, 180)
}

/** @param {unknown} value @param {number} fallback @param {number} maximum */
function boundedPositiveInt (value, fallback, maximum) {
  const number = Math.floor(Number(value))
  return Number.isFinite(number) && number > 0 ? Math.min(number, maximum) : fallback
}

/** @param {number} ms */
function sleep (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Race an optional IPC lookup against a local deadline without trusting it to cancel itself. */
async function withDeadline (operation, timeoutMs, code) {
  let timer
  try {
    return await Promise.race([
      Promise.resolve().then(operation),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(codedError(`${code}:${timeoutMs}ms`, code)), timeoutMs)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}

/** @param {string} message @param {string} code */
function codedError (message, code) {
  const error = new Error(message)
  error.code = code
  return error
}

/** @param {unknown} error */
function isTransientMetadataError (error) {
  const code = String(error?.code || '')
  if (code === 'torrent_metadata_timeout' || code === 'torrent_metadata_network') return true
  const message = [error?.message, error?.cause?.message, error?.code, error].filter(Boolean).map(String).join(' ')
  return /timeout|HTTP 408|HTTP 429|HTTP 5\d\d|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|socket|network|failed to fetch|fetch failed|connection/i.test(message)
}

/** @param {any} response @param {number} maxBytes @param {AbortController} controller */
async function readBoundedResponseBytes (response, maxBytes, controller) {
  const declared = Number(response?.headers?.get?.('content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) {
    try { await response?.body?.cancel?.() } catch (_) {}
    controller.abort(codedError(`torrent_metadata_too_large:${declared}>${maxBytes}`, 'torrent_metadata_too_large'))
    throw codedError(`torrent_metadata_too_large:${declared}>${maxBytes}`, 'torrent_metadata_too_large')
  }

  const reader = response?.body?.getReader?.()
  if (!reader) {
    // Calling arrayBuffer() here would allocate an unbounded response before we could
    // compare its size. Browsers/Electron Fetch always exposes a ReadableStream, so a
    // non-streaming response is safer to reject than to turn the cap into a best effort.
    throw codedError('torrent_metadata_stream_unavailable', 'torrent_metadata_stream_unavailable')
  }

  /** @type {Uint8Array[]} */
  const chunks = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value)
      total += chunk.byteLength
      if (total > maxBytes) {
        controller.abort(codedError(`torrent_metadata_too_large:${total}>${maxBytes}`, 'torrent_metadata_too_large'))
        throw codedError(`torrent_metadata_too_large:${total}>${maxBytes}`, 'torrent_metadata_too_large')
      }
      chunks.push(chunk)
    }
  } finally {
    try { reader.releaseLock?.() } catch (_) {}
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return bytes
}

/**
 * Fetch one direct metadata response under a local deadline and byte ceiling. The caller
 * decides whether the bytes prove the expected swarm, so a parse/hash mismatch is never
 * accidentally classified as a retryable network failure.
 *
 * @param {string} url
 * @param {{ fetchImpl: typeof fetch, timeoutMs: number, maxBytes: number }} opts
 */
async function fetchBoundedTorrentMetadata (url, opts) {
  const controller = new AbortController()
  let timedOut = false
  let status = null
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort(codedError(`torrent_metadata_timeout:${opts.timeoutMs}ms`, 'torrent_metadata_timeout'))
  }, opts.timeoutMs)
  try {
    const response = await opts.fetchImpl(url, { redirect: 'follow', signal: controller.signal })
    status = Number.isFinite(Number(response?.status)) ? Number(response.status) : 0
    if (!response?.ok) {
      try { await response?.body?.cancel?.() } catch (_) {}
      const error = codedError(`HTTP ${status}`, status === 408 || status === 429 || status >= 500 ? 'torrent_metadata_network' : 'torrent_metadata_http')
      return { ok: false, status, bytes: 0, error: compactError(error), retryable: isTransientMetadataError(error) }
    }
    const payload = await readBoundedResponseBytes(response, opts.maxBytes, controller)
    return { ok: true, status, payload, bytes: payload.byteLength, error: null, retryable: false }
  } catch (error) {
    const finalError = timedOut
      ? codedError(`torrent_metadata_timeout:${opts.timeoutMs}ms`, 'torrent_metadata_timeout')
      : error
    return {
      ok: false,
      status,
      bytes: 0,
      error: compactError(finalError),
      retryable: isTransientMetadataError(finalError)
    }
  } finally {
    clearTimeout(timer)
  }
}

/** @param {unknown} value */
function normalizedDirectMetadataUrls (value) {
  const urls = []
  const seen = new Set()
  for (const raw of Array.isArray(value) ? value : [value]) {
    const url = String(raw || '').trim()
    const key = url.toLowerCase()
    if (!url || seen.has(key) || !isHttpTorrentMetadataUrl(url)) continue
    seen.add(key)
    urls.push(url)
  }
  return urls
}

/**
 * Ask the main process for its exact-infohash AnimeTosho row, then retain URLs only from
 * rows which independently repeat the selected hash.  The index response is advisory: the
 * returned bytes still go through the same v1-hash validator as candidate-carried URLs.
 *
 * @param {string} expectedInfoHash
 * @param {{
 *   indexLookup?: (expectedInfoHash: string, opts: { timeoutMs: number }) => Promise<{ ok?: boolean, rows?: unknown[], reason?: unknown, error?: unknown }> | { ok?: boolean, rows?: unknown[], reason?: unknown, error?: unknown },
 *   indexLookupTimeoutMs?: number
 * }} deps
 */
async function exactInfoHashIndexMetadataUrls (expectedInfoHash, deps) {
  if (typeof deps.indexLookup !== 'function') {
    return { status: 'skipped', urls: [], error: 'index_lookup_unavailable' }
  }
  const timeoutMs = boundedPositiveInt(
    deps.indexLookupTimeoutMs,
    TORRENT_METADATA_INDEX_LOOKUP_TIMEOUT_MS,
    30_000
  )
  try {
    const result = await withDeadline(
      () => deps.indexLookup(expectedInfoHash, { timeoutMs }),
      timeoutMs,
      'torrent_metadata_index_timeout'
    )
    if (!result || result.ok === false) {
      return {
        status: 'unavailable',
        urls: [],
        error: compactError(result?.error || result?.reason || 'index_lookup_unavailable')
      }
    }
    const matchingRows = (Array.isArray(result.rows) ? result.rows : [])
      .filter((row) => normalizeTorrentInfoHash(row?.infoHash) === expectedInfoHash)
    const urls = normalizedDirectMetadataUrls(matchingRows.flatMap((row) => directTorrentMetadataUrls(row)))
    return {
      status: urls.length ? 'matched' : 'unavailable',
      urls,
      error: urls.length ? null : (matchingRows.length ? 'index_hash_row_no_direct_metadata_url' : 'index_infohash_not_found')
    }
  } catch (error) {
    return { status: 'unavailable', urls: [], error: compactError(error) }
  }
}

/**
 * Make a magnet whose only swarm identity is the selected v1 hash. This deliberately does
 * not reuse a tracker-provided magnet: a direct mirror failed, but its unrelated `xt` value
 * must never become a substitute for the candidate identity the picker selected.
 *
 * @param {unknown} expectedInfoHash
 * @param {{ title?: unknown, trackers?: unknown }} [opts]
 */
export function expectedInfoHashMagnet (expectedInfoHash, opts = {}) {
  const expected = normalizeTorrentInfoHash(expectedInfoHash)
  if (!expected) return ''
  let magnet = `magnet:?xt=urn:btih:${expected}`
  const title = String(opts?.title || '').trim().slice(0, 512)
  if (title) {
    const parameter = `&dn=${encodeURIComponent(title)}`
    if (magnet.length + parameter.length <= MAX_MAGNET_LENGTH) magnet += parameter
  }
  let trackerCount = 0
  for (const tracker of Array.isArray(opts?.trackers) ? opts.trackers : []) {
    if (trackerCount >= 24) break
    const value = String(tracker || '').trim()
    if (!value || value.length > 1024) continue
    const parameter = `&tr=${encodeURIComponent(value)}`
    if (magnet.length + parameter.length > MAX_MAGNET_LENGTH) continue
    magnet += parameter
    trackerCount++
  }
  return magnet
}

/**
 * Parse downloaded `.torrent` bytes and fail closed unless they match the selected v1
 * info hash.  This deliberately accepts bytes only, never a URL or magnet, so validation
 * cannot fetch or contact peers as a side effect.
 *
 * @param {unknown} payload
 * @param {unknown} expectedInfoHash
 * @param {{ parseTorrentImpl?: (bytes: Uint8Array) => Promise<{ infoHash?: unknown }> | { infoHash?: unknown } }} [deps]
 * @returns {Promise<{
 *   ok: boolean,
 *   reason?: string,
 *   expectedInfoHash: string | null,
 *   observedInfoHash: string | null,
 *   bytes: number,
 *   parseError?: string
 * }>}
 */
export async function validateTorrentPayloadInfoHash (payload, expectedInfoHash, deps = {}) {
  const expected = normalizeTorrentInfoHash(expectedInfoHash)
  const suppliedExpected = String(expectedInfoHash || '').trim()
  if (!expected) {
    return {
      ok: false,
      reason: suppliedExpected ? 'expected_infohash_invalid' : 'expected_infohash_missing',
      expectedInfoHash: null,
      observedInfoHash: null,
      bytes: 0
    }
  }

  const bytes = asTorrentBytes(payload)
  if (!bytes) {
    return {
      ok: false,
      reason: 'torrent_payload_invalid',
      expectedInfoHash: expected,
      observedInfoHash: null,
      bytes: 0
    }
  }
  if (bytes.byteLength < 16) {
    return {
      ok: false,
      reason: 'torrent_too_small',
      expectedInfoHash: expected,
      observedInfoHash: null,
      bytes: bytes.byteLength
    }
  }

  try {
    const parseTorrentImpl = deps.parseTorrentImpl || parseTorrent
    const parsed = await parseTorrentImpl(bytes)
    const observed = normalizeTorrentInfoHash(parsed?.infoHash)
    if (!observed) {
      return {
        ok: false,
        reason: 'torrent_infohash_missing',
        expectedInfoHash: expected,
        observedInfoHash: null,
        bytes: bytes.byteLength
      }
    }
    if (observed !== expected) {
      return {
        ok: false,
        reason: 'torrent_infohash_mismatch',
        expectedInfoHash: expected,
        observedInfoHash: observed,
        bytes: bytes.byteLength
      }
    }
    return {
      ok: true,
      expectedInfoHash: expected,
      observedInfoHash: observed,
      bytes: bytes.byteLength
    }
  } catch (error) {
    return {
      ok: false,
      reason: 'torrent_parse_failed',
      expectedInfoHash: expected,
      observedInfoHash: null,
      bytes: bytes.byteLength,
      parseError: compactError(error)
    }
  }
}

/**
 * Parse a magnet locally and require that its btih agrees with the picked release. This never
 * contacts a tracker or peer; it closes the renderer→worker boundary where a string magnet
 * otherwise has no byte payload to hash before WebTorrent joins its swarm.
 *
 * @param {unknown} magnet
 * @param {unknown} expectedInfoHash
 * @param {{ parseTorrentImpl?: (magnet: string) => Promise<{ infoHash?: unknown }> | { infoHash?: unknown } }} [deps]
 * @returns {Promise<{
 *   ok: boolean,
 *   reason?: string,
 *   expectedInfoHash: string | null,
 *   observedInfoHash: string | null,
 *   parseError?: string
 * }>}
 */
export async function validateTorrentMagnetInfoHash (magnet, expectedInfoHash, deps = {}) {
  const expected = normalizeTorrentInfoHash(expectedInfoHash)
  const suppliedExpected = String(expectedInfoHash || '').trim()
  if (!expected) {
    return {
      ok: false,
      reason: suppliedExpected ? 'expected_infohash_invalid' : 'expected_infohash_missing',
      expectedInfoHash: null,
      observedInfoHash: null
    }
  }
  const value = String(magnet || '').trim()
  if (!/^magnet:\?/i.test(value) || value.length > MAX_MAGNET_LENGTH) {
    return {
      ok: false,
      reason: /^magnet:/i.test(value) ? 'magnet_payload_too_large' : 'magnet_payload_invalid',
      expectedInfoHash: expected,
      observedInfoHash: null
    }
  }
  try {
    const parseTorrentImpl = deps.parseTorrentImpl || parseTorrent
    const parsed = await parseTorrentImpl(value)
    const observed = normalizeTorrentInfoHash(parsed?.infoHash)
    if (!observed) {
      return {
        ok: false,
        reason: 'magnet_infohash_missing',
        expectedInfoHash: expected,
        observedInfoHash: null
      }
    }
    if (observed !== expected) {
      return {
        ok: false,
        reason: 'magnet_infohash_mismatch',
        expectedInfoHash: expected,
        observedInfoHash: observed
      }
    }
    return { ok: true, expectedInfoHash: expected, observedInfoHash: observed }
  } catch (error) {
    return {
      ok: false,
      reason: 'magnet_parse_failed',
      expectedInfoHash: expected,
      observedInfoHash: null,
      parseError: compactError(error)
    }
  }
}

/**
 * Validate the only payload shapes a seasonal AutoGrab stage may hand to the worker.
 *
 * Direct metadata is converted to bytes by `resolveVerifiedTorrentStagePayload`; a fallback
 * swarm is an expected-hash magnet. Keeping this pure guard beside both parsers lets the
 * worker re-check the renderer message rather than trusting its claimed `hash` field.
 * Manual `stage()` calls deliberately do not use this policy and remain backward compatible.
 *
 * @param {unknown} payload
 * @param {unknown} expectedInfoHash
 * @param {{ parseTorrentImpl?: (input: Uint8Array | string) => Promise<{ infoHash?: unknown }> | { infoHash?: unknown } }} [deps]
 * @returns {Promise<{
 *   ok: boolean,
 *   kind: 'torrent_bytes' | 'magnet' | 'unverified',
 *   reason?: string,
 *   expectedInfoHash: string | null,
 *   observedInfoHash: string | null,
 *   bytes?: number,
 *   parseError?: string
 * }>}
 */
export async function validateAutoGrabStagePayload (payload, expectedInfoHash, deps = {}) {
  const expected = normalizeTorrentInfoHash(expectedInfoHash)
  const suppliedExpected = String(expectedInfoHash || '').trim()
  if (!expected) {
    return {
      ok: false,
      kind: 'unverified',
      reason: suppliedExpected ? 'expected_infohash_invalid' : 'expected_infohash_missing',
      expectedInfoHash: null,
      observedInfoHash: null
    }
  }
  const bytes = asTorrentBytes(payload)
  if (bytes) {
    return {
      kind: 'torrent_bytes',
      ...(await validateTorrentPayloadInfoHash(bytes, expected, { parseTorrentImpl: deps.parseTorrentImpl }))
    }
  }
  const value = String(payload || '').trim()
  if (/^magnet:/i.test(value)) {
    return {
      kind: 'magnet',
      ...(await validateTorrentMagnetInfoHash(value, expected, { parseTorrentImpl: deps.parseTorrentImpl }))
    }
  }
  return {
    ok: false,
    kind: 'unverified',
    reason: 'stage_payload_unverified',
    expectedInfoHash: expected,
    observedInfoHash: null
  }
}

/**
 * Resolve one AutoGrab stage payload without allowing a direct HTTP URL to escape its
 * selected identity check. Every known direct metadata URL is tried under a bounded
 * timeout/byte/retry policy; only once each has failed does the resolver fall back to a
 * newly-built magnet carrying the selected hash. That fallback stays identity-bound at both
 * this boundary and the WebTorrent MessagePort boundary.
 *
 * @param {unknown} torrentID
 * @param {unknown} expectedInfoHash
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   validateImpl?: typeof validateTorrentPayloadInfoHash,
 *   parseTorrentImpl?: (input: Uint8Array | string) => Promise<{ infoHash?: unknown }> | { infoHash?: unknown },
 *   directUrls?: unknown[],
 *   trackers?: unknown[],
 *   title?: unknown,
 *   timeoutMs?: number,
 *   maxBytes?: number,
 *   retries?: number,
 *   retryDelayMs?: number,
 *   indexLookup?: (expectedInfoHash: string, opts: { timeoutMs: number }) => Promise<{ ok?: boolean, rows?: unknown[], reason?: unknown, error?: unknown }> | { ok?: boolean, rows?: unknown[], reason?: unknown, error?: unknown },
 *   indexLookupTimeoutMs?: number,
 *   sleepImpl?: (ms: number) => Promise<void> | void
 * }} [deps]
 * @returns {Promise<{
 *   payload: string | Uint8Array,
 *   kind: string,
 *   bytes?: number,
 *   error?: string,
 *   expectedInfoHash?: string | null,
 *   observedInfoHash?: string | null,
 *   parseError?: string,
 *   directAttempts?: Array<{ source: 'candidate_direct' | 'animetosho_exact_infohash', url: string, attempt: number, maxAttempts: number, status: number | null, bytes: number, error: string | null, retryDelayMs: number | null }>,
 *   indexLookup?: { status: string, urlCount: number, error: string | null }
 * }>}
 */
export async function resolveVerifiedTorrentStagePayload (torrentID, expectedInfoHash, deps = {}) {
  const id = String(torrentID || '')
  if (!id) return { payload: '', kind: 'empty', error: 'empty_id' }
  const expected = normalizeTorrentInfoHash(expectedInfoHash)
  if (!expected) {
    return {
      payload: '',
      kind: 'torrent_identity_rejected',
      error: String(expectedInfoHash || '').trim() ? 'expected_infohash_invalid' : 'expected_infohash_missing',
      expectedInfoHash: null,
      observedInfoHash: null
    }
  }

  // Production enqueue makes a direct URL the primary id whenever one exists. Keep this
  // generic resolver honest too: if a caller supplies both a magnet and direct mirrors,
  // exhaust the direct, byte-verifiable routes first and use a magnet only as last resort.
  const directUrls = normalizedDirectMetadataUrls([id, ...(Array.isArray(deps.directUrls) ? deps.directUrls : [])])
  const isMagnet = /^magnet:/i.test(id)
  if (isMagnet && !directUrls.length && typeof deps.indexLookup !== 'function') {
    const identity = await validateTorrentMagnetInfoHash(id, expected, { parseTorrentImpl: deps.parseTorrentImpl })
    if (identity.ok) {
      return {
        payload: id,
        kind: 'magnet',
        expectedInfoHash: identity.expectedInfoHash,
        observedInfoHash: identity.observedInfoHash
      }
    }
    return {
      payload: '',
      kind: 'magnet_rejected',
      error: identity.reason || 'magnet_identity_unverified',
      expectedInfoHash: identity.expectedInfoHash,
      observedInfoHash: identity.observedInfoHash,
      ...(identity.parseError ? { parseError: identity.parseError } : {})
    }
  }

  const fetchImpl = deps.fetchImpl || globalThis.fetch
  const timeoutMs = boundedPositiveInt(deps.timeoutMs, TORRENT_METADATA_TIMEOUT_MS, 60_000)
  const maxBytes = boundedPositiveInt(deps.maxBytes, TORRENT_METADATA_MAX_BYTES, 64 * 1024 * 1024)
  const retries = Math.min(TORRENT_METADATA_HTTP_RETRIES, Math.max(0, Math.floor(Number(deps.retries ?? TORRENT_METADATA_HTTP_RETRIES) || 0)))
  const retryDelayMs = boundedPositiveInt(deps.retryDelayMs, TORRENT_METADATA_RETRY_DELAY_MS, 10_000)
  const sleepImpl = typeof deps.sleepImpl === 'function' ? deps.sleepImpl : sleep
  const validateImpl = deps.validateImpl || validateTorrentPayloadInfoHash
  /** @type {Array<{ source: 'candidate_direct' | 'animetosho_exact_infohash', url: string, attempt: number, maxAttempts: number, status: number | null, bytes: number, error: string | null, retryDelayMs: number | null }>} */
  const directAttempts = []
  let lastFailure = null

  /**
   * @param {string[]} urls
   * @param {'candidate_direct' | 'animetosho_exact_infohash'} source
   */
  const tryDirectMetadataUrls = async (urls, source) => {
    if (urls.length && typeof fetchImpl !== 'function') {
      lastFailure = {
        error: 'torrent_metadata_fetch_unavailable',
        bytes: 0,
        expectedInfoHash: expected,
        observedInfoHash: null
      }
      return null
    }
    for (const url of urls) {
      const maxAttempts = retries + 1
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const fetched = await fetchBoundedTorrentMetadata(url, { fetchImpl, timeoutMs, maxBytes })
        let identity = null
        let error = fetched.error
        let retryable = fetched.retryable
        if (fetched.ok) {
          try {
            identity = await validateImpl(fetched.payload, expected, { parseTorrentImpl: deps.parseTorrentImpl })
          } catch (validationError) {
            // The production validator catches parse errors itself. Treat an unexpected
            // validator failure the same way: this direct mirror did not prove identity, so
            // keep trying safe alternatives and ultimately use only the selected-hash magnet.
            identity = {
              ok: false,
              reason: 'torrent_validation_failed',
              expectedInfoHash: expected,
              observedInfoHash: null,
              bytes: fetched.bytes,
              parseError: compactError(validationError)
            }
          }
          if (identity.ok) {
            directAttempts.push({
              source,
              url,
              attempt,
              maxAttempts,
              status: fetched.status,
              bytes: fetched.bytes,
              error: null,
              retryDelayMs: null
            })
            return {
              payload: fetched.payload,
              kind: 'torrent_bytes',
              bytes: identity.bytes,
              expectedInfoHash: identity.expectedInfoHash,
              observedInfoHash: identity.observedInfoHash
            }
          }
          error = identity.reason || 'torrent_identity_unverified'
          retryable = false
        }
        const retryDelay = retryable && attempt < maxAttempts ? retryDelayMs * attempt : null
        directAttempts.push({
          source,
          url,
          attempt,
          maxAttempts,
          status: fetched.status,
          bytes: identity?.bytes ?? fetched.bytes,
          error: error || 'torrent_metadata_unavailable',
          retryDelayMs: retryDelay
        })
        lastFailure = {
          error: error || 'torrent_metadata_unavailable',
          bytes: identity?.bytes ?? fetched.bytes,
          expectedInfoHash: identity?.expectedInfoHash || expected,
          observedInfoHash: identity?.observedInfoHash || null,
          ...(identity?.parseError ? { parseError: identity.parseError } : {})
        }
        if (retryDelay == null) break
        await sleepImpl(retryDelay)
      }
    }
    return null
  }

  const direct = await tryDirectMetadataUrls(directUrls, 'candidate_direct')
  if (direct) {
    return { ...direct, ...(directAttempts.length ? { directAttempts } : {}) }
  }

  const index = await exactInfoHashIndexMetadataUrls(expected, deps)
  const attemptedCandidateUrls = new Set(directUrls.map((url) => url.toLowerCase()))
  const indexUrls = index.urls.filter((url) => !attemptedCandidateUrls.has(url.toLowerCase()))
  const indexLookup = {
    status: index.status,
    urlCount: indexUrls.length,
    error: index.error || null
  }
  const indexDirect = await tryDirectMetadataUrls(indexUrls, 'animetosho_exact_infohash')
  if (indexDirect) {
    return {
      ...indexDirect,
      ...(directAttempts.length ? { directAttempts } : {}),
      indexLookup
    }
  }

  // A direct URL is merely one mirror of a selected info hash. Once every safe direct
  // validator has failed, use a freshly derived btih rather than passing the stale URL or an
  // indexer's unrelated magnet through to the worker.
  const fallbackMagnet = expectedInfoHashMagnet(expected, {
    title: deps.title,
    trackers: deps.trackers
  })
  const fallbackIdentity = await validateTorrentMagnetInfoHash(fallbackMagnet, expected, {
    parseTorrentImpl: deps.parseTorrentImpl
  })
  if (fallbackIdentity.ok) {
    return {
      payload: fallbackMagnet,
      kind: directUrls.length || index.status !== 'skipped' ? 'magnet_fallback' : 'magnet_expected_hash',
      expectedInfoHash: fallbackIdentity.expectedInfoHash,
      observedInfoHash: fallbackIdentity.observedInfoHash,
      ...(directAttempts.length ? { directAttempts } : {}),
      ...(index.status !== 'skipped' ? { indexLookup } : {})
    }
  }
  return {
    payload: '',
    kind: 'torrent_identity_rejected',
    error: fallbackIdentity.reason || lastFailure?.error || 'torrent_identity_unverified',
    bytes: lastFailure?.bytes,
    expectedInfoHash: fallbackIdentity.expectedInfoHash || lastFailure?.expectedInfoHash || expected,
    observedInfoHash: fallbackIdentity.observedInfoHash || lastFailure?.observedInfoHash || null,
    ...(fallbackIdentity.parseError || lastFailure?.parseError ? { parseError: fallbackIdentity.parseError || lastFailure.parseError } : {}),
    ...(directAttempts.length ? { directAttempts } : {}),
    ...(index.status !== 'skipped' ? { indexLookup } : {})
  }
}
