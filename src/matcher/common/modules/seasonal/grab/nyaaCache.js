/**
 * Nyaa search identity and URLs, shared by the Electron client, the strict benchmark transport
 * and the benchmark report, and the Anime Tosho host constants.
 *
 * nyaa.si (and sukebei.nyaa.si) alone answer a nyaa search. NyaaCacheV2 (Anime Tosho's nyaa.si
 * mirror, cache.animetosho.net) used to answer a failed one; neither the app (nyaaRetry.js: retry
 * with backoff, otherwise wait for the next poll) nor the strict benchmark (transport v11: retry
 * until served, otherwise defer the row) asks it any more. It was never a drop-in replacement:
 * measured 2026-10-10 over 753 real queries it only held torrents from 2017 on, its search
 * engine missed queries nyaa answered, and 40% of its cache-only rows were torrents nyaa deleted.
 *
 * What remains of it here reads RECORDED runs only: v9/v10 strict traces carry cache requests
 * (`classifyNyaaSearchUrl`, `nyaaSearchRecoveryLinked`, `nyaaSearchRecovered`) and their pools
 * carry cache rows (`NYAA_CACHE_PROVENANCE`, cache view URLs in `nyaaIdentity`).
 *
 * Pure: no Electron, no network.
 */
import { ANIMETOSHO_FEED } from './animetoshoHosts.js'

/** `discoveredVia` value on rows NyaaCacheV2 answered in recorded v9/v10 runs. */
export const NYAA_CACHE_PROVENANCE = 'nyaa_cache'
/**
 * Circuit breaker for feed.animetosho.net: after this many consecutive failures the host is
 * skipped for `openMs`.
 */
export const ANIMETOSHO_HOST_BREAKER = Object.freeze({ threshold: 3, openMs: 10 * 60 * 1000 })
export const ANIMETOSHO_FEED_BREAKER_KEY = 'animetosho_feed'
/**
 * Per-attempt timeout of a feed.animetosho.net JSON search (eid / aid / title). It must sit
 * well under the cascade's Anime Tosho host budget (15s): with the request timeout equal to
 * that budget, every stalled request lost to the caller's own deadline first, which the breaker
 * rightly ignores, so a host that accepts connections and never answers could never open it.
 * Recorded answers: p50 0.3s, p99 1.9s, max 3.0s (live-full-v3, 427 attempts).
 */
export const ANIMETOSHO_FEED_TIMEOUT_MS = 6000
/**
 * The Torznab route is one attempt with its own, tighter timeout: it runs alongside the eid
 * and aid routes as an extra route, so a stalled `/api` gives up long before the host budget
 * and leaves the JSON routes' answer standing (live: 0.3-0.5s).
 */
export const ANIMETOSHO_TORZNAB_TIMEOUT_MS = 5000
/** `skipped` reason of a recorded request the breaker refused; it counts as a failed source. */
export const HOST_BREAKER_SKIP_REASON = 'host_breaker_open'

/**
 * @param {unknown} domain
 * @returns {'nyaa' | 'sukebei'}
 */
export function nyaaSearchHost (domain) {
  return String(domain || '').includes('sukebei') ? 'sukebei' : 'nyaa'
}

/**
 * The RSS URL for one nyaa search on nyaa.si (or sukebei.nyaa.si).
 *
 * @param {{ domain?: string, category: string, filter: string, q: string }} opts
 */
export function nyaaRssUrl ({ domain = 'nyaa.si', category, filter, q }) {
  const params = `?page=rss&c=${encodeURIComponent(category)}&f=${filter}&q=${encodeURIComponent(q)}`
  return `https://${nyaaSearchHost(domain) === 'sukebei' ? 'sukebei.nyaa.si' : 'nyaa.si'}/${params}`
}

const NYAA_ID_RE = /^https?:\/\/(?:www\.)?(sukebei\.)?nyaa\.si\/(?:view|download)\/(\d+)(?:\.torrent)?\/?(?:[?#].*)?$/i
const CACHE_VIEW_RE = /^https:\/\/cache\.animetosho\.net\/(nyaasi|nyaasi-sukebei)\/view\/(\d+)\/?(?:[?#].*)?$/i

/**
 * The nyaa torrent a row *is*, when it is one: from a canonical (or cache) view URL in
 * `nyaaUrl`/`guid`, or a nyaa download link. Anime Tosho rows name it through `nyaaUrl`.
 *
 * @param {any} item
 * @returns {{ domain: 'nyaa.si' | 'sukebei.nyaa.si', id: number, viewUrl: string } | null}
 */
export function nyaaIdentity (item) {
  if (!item || item.kind === 'nzb') return null
  for (const value of [item.nyaaUrl, item.guid, item.link]) {
    const text = String(value || '').trim()
    let match = NYAA_ID_RE.exec(text)
    let sukebei = !!match?.[1]
    if (!match) {
      match = CACHE_VIEW_RE.exec(text)
      sukebei = match?.[1]?.toLowerCase() === 'nyaasi-sukebei'
    }
    if (!match) continue
    const id = Number(match[2])
    if (!Number.isSafeInteger(id) || id <= 0) continue
    const domain = sukebei ? 'sukebei.nyaa.si' : 'nyaa.si'
    return { domain, id, viewUrl: `https://${domain}/view/${id}` }
  }
  // The HTML listing names a row by its bare view id.
  const host = String(item.host || '').toLowerCase()
  if ((host === 'nyaa' || host === 'sukebei') && /^\d+$/.test(String(item.guid || '').trim())) {
    const id = Number(item.guid)
    const domain = host === 'sukebei' ? 'sukebei.nyaa.si' : 'nyaa.si'
    if (Number.isSafeInteger(id) && id > 0) return { domain, id, viewUrl: `https://${domain}/view/${id}` }
  }
  return null
}

/**
 * Which search URL shapes a recorded transport request may carry (a v9/v10 trace may name the
 * cache). Used by the strict transport's selftests and by the report, so a trace naming any
 * other host fails closed.
 *
 * @param {unknown} rawUrl
 * @returns {{ via: 'origin' | 'cache', host: 'nyaa' | 'sukebei', kind: 'rss' | 'html' } | null}
 */
export function classifyNyaaSearchUrl (rawUrl) {
  let url
  try { url = new URL(String(rawUrl)) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
  const host = url.hostname.toLowerCase()
  const kind = url.searchParams.get('page') === 'rss' ? 'rss' : 'html'
  if ((host === 'nyaa.si' || host === 'sukebei.nyaa.si') && url.pathname === '/') {
    return { via: 'origin', host: host === 'nyaa.si' ? 'nyaa' : 'sukebei', kind }
  }
  if (host === 'cache.animetosho.net' && kind === 'rss') {
    if (url.pathname === '/nyaasi/') return { via: 'cache', host: 'nyaa', kind }
    if (url.pathname === '/nyaasi-sukebei/') return { via: 'cache', host: 'sukebei', kind }
  }
  return null
}

/**
 * Whether a recorded `searchAnimetosho` URL is one of Anime Tosho NEW's search routes.
 * @param {unknown} rawUrl
 */
export function isAnimetoshoSearchUrl (rawUrl) {
  let url
  try { url = new URL(String(rawUrl)) } catch { return false }
  if (`${url.protocol}//${url.host}` !== ANIMETOSHO_FEED || url.username || url.password) return false
  return url.pathname === '/json' || url.pathname === '/api' ||
    /^\/json\/v1\/(?:episodes|anime)\/\d+$/.test(url.pathname)
}

/**
 * True when a failed nyaa.si `searchNyaa` record names (`recoveredBy`) a later, successful
 * `searchNyaa` request to NyaaCacheV2 for the same tracker, category, filter and query, made
 * under the same recorded host deadline (or the same absence of one). This is the structural
 * link the transport records whenever the cache answered; whether that answer counted is
 * `nyaaSearchRecovered`. Only that direction exists — the cache is never primary — so a failed
 * cache request or a fallback to anything else links nothing.
 *
 * @param {any} request
 * @param {any[]} requests
 */
export function nyaaSearchRecoveryLinked (request, requests) {
  const id = request?.recoveredBy
  if (request?.transportMethod !== 'searchNyaa' || request?.skipped || !Number.isSafeInteger(id) || id <= Number(request?.id)) return false
  if (request.ok === true && request.timeout !== true && !String(request.error || '')) return false
  const fallback = (Array.isArray(requests) ? requests : []).find((entry) => Number(entry?.id) === id)
  if (!fallback || fallback.transportMethod !== 'searchNyaa' || fallback.ok !== true || fallback.skipped ||
      fallback.timeout === true || String(fallback.error || '') || fallback.host !== request.host ||
      fallback.recoveredBy != null) return false
  if ((request.request?.options?.deadlineAt ?? null) !== (fallback.request?.options?.deadlineAt ?? null)) return false
  const from = classifyNyaaSearchUrl(request.url)
  const to = classifyNyaaSearchUrl(fallback.url)
  if (!from || !to || from.kind !== 'rss' || to.kind !== 'rss' || from.via !== 'origin' || to.via !== 'cache' ||
      from.host !== to.host || from.host !== request.host) return false
  const query = (url) => {
    const params = new URL(url).searchParams
    return [params.get('c'), params.get('f'), params.get('q')].join('\u0000')
  }
  return query(request.url) === query(fallback.url)
}

/**
 * True when a failed nyaa.si `searchNyaa` record was answered by its cache fallback in time
 * for the cascade to use it. Such a failure is a routing event, not a missing source.
 *
 * Beyond the structural link (`nyaaSearchRecoveryLinked`), both records must carry the
 * cascade's nyaa host deadline (`request.options.deadlineAt`) and the cache answer must have
 * finished before it. An unbounded search (no recorded deadline) or an answer that landed
 * after the cascade gave up on the host stays a source failure: fail closed.
 *
 * @param {any} request
 * @param {any[]} requests
 */
export function nyaaSearchRecovered (request, requests) {
  if (!nyaaSearchRecoveryLinked(request, requests)) return false
  const deadlineAt = request.request?.options?.deadlineAt
  if (typeof deadlineAt !== 'number' || !Number.isFinite(deadlineAt) || deadlineAt <= 0) return false
  const fallback = requests.find((entry) => Number(entry?.id) === request.recoveredBy)
  const finishedAt = Date.parse(String(fallback?.finishedAt || ''))
  return Number.isFinite(finishedAt) && finishedAt < deadlineAt
}

/**
 * The Torznab request Anime Tosho NEW is asked first, or null when the target has no MAL id.
 * A film (`format: MOVIE`) is searched with `t=movie`; every other format by episode
 * (`t=tvsearch&ep=`). The IPC payload is the same for the Electron client and the strict
 * benchmark transport, which build the URL with `animetoshoTorznabUrl`.
 *
 * @param {{ idMal?: unknown, format?: unknown }} target
 * @param {number | undefined} ep
 * @returns {{ torznab: true, malId: number, episode?: number, movie: boolean } | null}
 */
export function animetoshoTorznabRequest (target, ep) {
  const malId = Number(target?.idMal)
  if (!Number.isSafeInteger(malId) || malId <= 0) return null
  const movie = String(target?.format || '').toUpperCase() === 'MOVIE'
  const episode = Number(ep)
  return {
    torznab: true,
    malId,
    ...(!movie && Number.isSafeInteger(episode) && episode > 0 ? { episode } : {}),
    movie
  }
}
