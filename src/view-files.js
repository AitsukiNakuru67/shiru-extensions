/**
 * On-demand Nyaa / Sukebei view-page file-list fetching & manifest verification for `shiru-extensions`.
 *
 * Ports `anime-release-index/src/live/view-files.mjs` into a pure Worker-safe module with:
 * - Polite concurrency cap (max 2 in flight, >= 600 ms between starts),
 * - LRU in-memory cache (256 entries, 30 min TTL),
 * - R63 deleted-release safety (HTTP 404 marks `deletedOnSite: true`),
 * - Decision #143 partial-list safety (a partial view-page list may prove a file, never contradict a copy).
 */
import { manifestInspection } from './matcher/common/modules/seasonal/grab/candidateInspection.js'
import { modalPackSpan } from './matcher/common/modules/seasonal/grab/modalView.js'
import { aliveRank } from './matcher/common/modules/seasonal/grab/rankCandidates.js'

const HEX40 = /^[0-9a-f]{40}$/i
const VIEW_URL_RX = /^(https?:\/\/[^/\s]+\/view\/(\d+))(?:[/?#].*)?$/i
const UNITS = { B: 1, Bytes: 1, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4 }
const CACHE_TTL_MS = 30 * 60_000
const CACHE_MAX = 256
const MAX_IN_FLIGHT = 2
const MIN_START_GAP_MS = 600

const viewCache = new Map()
let inFlight = 0
let lastStartAt = 0
const waitQueue = []

function sizeOf (text) {
  const m = /([\d.]+)\s*(Bytes|B|KiB|MiB|GiB|TiB)/.exec(String(text || ''))
  return m ? Math.round(Number(m[1]) * UNITS[m[2]]) : 0
}

function unescapeHtml (s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim()
}

/**
 * Parse a Nyaa / Sukebei `/view/<id>` HTML page into a structured file list.
 * Returns `{ state: 'list', root: null, files: [{ name, size }], partial }`, `{ state: 'none' }`, or `{ state: 'unknown' }`.
 */
export function parseViewFileList (html) {
  const s = String(html || '')
  if (/File list is not available for this torrent/i.test(s)) return { state: 'none' }
  const start = s.indexOf('torrent-file-list')
  if (start < 0) return { state: 'unknown' }
  const body = s.slice(start)
  const tokens = /<ul>|<\/ul>|<a[^>]*class="folder"[^>]*>(?:<i[^>]*><\/i>)?([^<]*)<\/a>|<li><i class="fa fa-file"><\/i>([^<]*)<span class="file-size">\(([^)]*)\)<\/span><\/li>/g
  const stack = []
  let pending = null
  let depth = 0
  const files = []
  let m
  while ((m = tokens.exec(body))) {
    if (m[0] === '<ul>') {
      depth++
      if (pending != null) { stack.push(pending); pending = null } else if (depth > 1) stack.push(null)
      continue
    }
    if (m[0] === '</ul>') {
      depth--
      if (depth <= 0) break
      stack.pop()
      continue
    }
    if (m[1] != null) { pending = unescapeHtml(m[1]); continue }
    files.push({ name: [...stack.filter((x) => x != null), unescapeHtml(m[2])].join('/'), size: sizeOf(m[3]) })
  }
  if (!files.length) return { state: 'unknown' }
  const total = sizeOf(/File size:<\/div>\s*<div[^>]*>([^<]*)</.exec(s)?.[1])
  const sum = files.reduce((n, f) => n + f.size, 0)
  const partial = total > 0 && sum < total * 0.9
  return { state: 'list', root: null, files, partial }
}

/** Extract a Nyaa/Sukebei `/view/<id>` URL from a candidate row, or null. */
export function extractNyaaViewUrl (row) {
  for (const raw of [row?.pageUrl, row?.guid, row?.nyaaUrl, row?.link]) {
    const s = String(raw || '').trim()
    if (!s || s.startsWith('magnet:')) continue
    const m = VIEW_URL_RX.exec(s)
    if (!m) continue
    const url = m[1]
    if (!/nyaa|sukebei/i.test(url)) continue
    return {
      url,
      id: Number(m[2]),
      host: /sukebei/i.test(url) ? 'sukebei' : 'nyaa'
    }
  }
  return null
}

function pumpQueue () {
  while (inFlight < MAX_IN_FLIGHT && waitQueue.length) {
    const now = Date.now()
    const wait = Math.max(0, lastStartAt + MIN_START_GAP_MS - now)
    const next = waitQueue.shift()
    inFlight++
    lastStartAt = now + wait
    const run = async () => {
      try {
        if (wait > 0) await new Promise((r) => setTimeout(r, wait))
        next.resolve(await next.fn())
      } catch (err) {
        next.reject(err)
      } finally {
        inFlight--
        pumpQueue()
      }
    }
    run()
  }
}

function enqueuePolite (fn, { skipPace = false } = {}) {
  if (skipPace) return fn()
  return new Promise((resolve, reject) => {
    waitQueue.push({ fn, resolve, reject })
    pumpQueue()
  })
}

export function clearViewFilesCache () {
  viewCache.clear()
}

/**
 * Politely fetch and parse a Nyaa/Sukebei view page's file list (with LRU caching & timeout).
 * Returns `{ state: 'list', files, partial, url }`, `{ state: 'deleted', status: 404, url }`,
 * `{ state: 'none', url }`, `{ state: 'unknown', url }`, or `{ state: 'error', url }`.
 */
export async function fetchViewFileList (row, {
  fetchImpl = globalThis.fetch,
  timeoutMs = 6000,
  fresh = false,
  skipPace = false
} = {}) {
  const ref = extractNyaaViewUrl(row)
  if (!ref || typeof fetchImpl !== 'function') return null
  const hash = String(row?.hash || row?.infoHash || '').toLowerCase()
  const key = HEX40.test(hash) ? hash : ref.url
  if (!fresh) {
    const hit = viewCache.get(key)
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value
  }

  const value = await enqueuePolite(async () => {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null
    const timer = ctrl && timeoutMs > 0 ? setTimeout(() => ctrl.abort(), timeoutMs) : null
    try {
      const res = await fetchImpl(ref.url, {
        signal: ctrl?.signal,
        headers: { accept: 'text/html,application/xhtml+xml' }
      })
      if (res.status === 404 || res.status === 410) {
        return { state: 'deleted', status: res.status, url: ref.url }
      }
      if (!res.ok) return { state: 'error', status: res.status, url: ref.url }
      const html = await res.text()
      return { ...parseViewFileList(html), url: ref.url }
    } catch {
      return { state: 'error', url: ref.url }
    } finally {
      if (timer) clearTimeout(timer)
    }
  }, { skipPace })

  if (value && value.state !== 'error') {
    viewCache.set(key, { at: Date.now(), value })
    if (viewCache.size > CACHE_MAX) viewCache.delete(viewCache.keys().next().value)
  }
  return value
}

function buildViewManifest (row, parsedList) {
  const hash = String(row?.hash || row?.infoHash || '').toLowerCase()
  const root = String(row?.rawTitle || row?.title || '').trim()
  const files = (parsedList?.files || []).map((f, index) => {
    const rel = String(f?.name || '').replace(/^\/+/, '')
    const path = root && rel && !rel.startsWith(`${root}/`) && parsedList.files.length > 1
      ? `${root}/${rel}`
      : rel
    return { index, path, length: Number(f?.size) || 0 }
  })
  return {
    infoHash: HEX40.test(hash) ? hash : '',
    name: root || null,
    files
  }
}

/**
 * Verify top alive unproven pack candidates in `sortedResults` using on-demand Nyaa/Sukebei view-page file lists
 * and Shiru's real `manifestInspection`.
 *
 * Mutates nothing in place: returns `{ results, demotedPossible, deletedHashes, checkedCount, verifiedCount }`.
 */
export async function verifyUnprovenPacksWithViewFiles (sortedResults, target, media, episode, {
  maxChecks = 4,
  fetchImpl = globalThis.fetch,
  timeoutMs = 6000,
  fresh = false,
  skipPace = false
} = {}) {
  const list = Array.isArray(sortedResults) ? sortedResults : []
  if (!list.length || !target || typeof fetchImpl !== 'function' || maxChecks <= 0) {
    return { results: list, demotedPossible: [], deletedHashes: [], checkedCount: 0, verifiedCount: 0 }
  }

  // Pick up to `maxChecks` top alive pack/batch rows lacking a verified file that have a Nyaa/Sukebei view URL.
  const toCheck = []
  for (let i = 0; i < list.length && toCheck.length < maxChecks; i++) {
    const r = list[i]
    if (!r || r.kind === 'nzb' || r.proof || r.file) continue
    if (aliveRank(r) <= 0) continue
    const hash = String(r.hash || r.infoHash || '').toLowerCase()
    if (!HEX40.test(hash)) continue
    const span = modalPackSpan(r, media)
    const isPack = Number(span) > 1 || r.batch === true || r.isBatch === true
    if (!isPack) continue
    if (!extractNyaaViewUrl(r)) continue
    toCheck.push({ idx: i, row: r, hash })
  }

  if (!toCheck.length) {
    return { results: list, demotedPossible: [], deletedHashes: [], checkedCount: 0, verifiedCount: 0 }
  }

  const outcomes = await Promise.all(toCheck.map(async ({ idx, row, hash }) => {
    const fetched = await fetchViewFileList(row, { fetchImpl, timeoutMs, fresh, skipPace })
    return { idx, row, hash, fetched }
  }))

  const byIdx = new Map()
  const demotedPossible = []
  const deletedHashes = []
  let verifiedCount = 0

  for (const { idx, row, hash, fetched } of outcomes) {
    if (!fetched) continue
    if (fetched.state === 'deleted') {
      deletedHashes.push(hash)
      byIdx.set(idx, { action: 'delete' })
      continue
    }
    if (fetched.state !== 'list' || !fetched.files?.length) continue

    try {
      const manifest = buildViewManifest(row, fetched)
      const candidate = {
        ...row,
        infoHash: hash,
        title: String(row.rawTitle || row.title || ''),
        isPack: true
      }
      const inspection = manifestInspection(candidate, target, manifest, { matchedEpisode: Number(episode) || 1 })
      const verdict = inspection?.verification?.verdict
      const selIdx = inspection?.delivery?.selectedFileIndexes || []
      if (verdict === 'verified' && selIdx.length) {
        const selectedFiles = selIdx
          .map((fi) => manifest.files[fi])
          .filter(Boolean)
          .map((f) => ({ index: f.index, path: f.path }))
        if (selectedFiles.length) {
          verifiedCount++
          byIdx.set(idx, {
            action: 'verify',
            row: {
              ...row,
              file: selectedFiles[0].path,
              selectedFiles,
              proof: 'view_files'
            }
          })
          continue
        }
      }
      // Decision #143: a partial view-page list may prove a file, never contradict/refuse a copy.
      if (verdict === 'contradicted' && !fetched.partial) {
        demotedPossible.push({
          ...row,
          possibleMatch: true,
          rejectReason: 'files_contradicted',
          uncertainties: inspection?.verification?.conflicts || []
        })
        byIdx.set(idx, { action: 'demote' })
      }
    } catch {
      // Never fail a ranking pass if manifest inspection throws on malformed titles.
    }
  }

  const results = []
  for (let i = 0; i < list.length; i++) {
    const act = byIdx.get(i)
    if (!act) { results.push(list[i]); continue }
    if (act.action === 'verify') results.push(act.row)
    // 'delete' and 'demote' omit from recommended results
  }

  return { results, demotedPossible, deletedHashes, checkedCount: toCheck.length, verifiedCount }
}
