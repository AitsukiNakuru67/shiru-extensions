/**
 * The Newznab indexers AutoGrab can ask (ameNZB) and the user's own credentials, daily budget and download reports for each (pure).
 *
 * A key is a secret of one indexer: it is only ever sent to that indexer's own host. An NZB served anywhere else (Anime Tosho's)
 * is fetched without one. The keys live in the user's settings (`settings.seasonal.usenet`, one field per indexer), like the
 * download client's and the provider's credentials, and never in a row: the indexer writes the key into every link it answers, so
 * the parser strips it (`stripApiKey`) and the fetch adds it back for the indexer's own host only.
 *
 * Each indexer caps a day's use (ameNZB: 10,000 API requests and 100 NZB downloads, reset at 00:00 UTC). The app counts its own
 * use per UTC day (`createIndexerBudget`) and stops before the cap, keeping a margin for the user's own browsing.
 *
 * aniNZB (aninzb.moe) is retired: it no longer answers (owner, 2026-10-31). Its settings fields stay readable but nothing asks it.
 *
 * Shared by the renderer (which picks the key for a request) and the main process (which counts, and refuses to append a key to
 * any other host), so the two cannot disagree on what a key's host is.
 */

export const AMENZB_BASE = 'https://amenzb.moe'
/** Retired (no longer answers); kept so old settings and rows read, never asked. */
export const ANINZB_BASE = 'https://aninzb.moe'

/** @typedef {'amenzb'} UsenetIndexerId */
/** @typedef {'api' | 'nzb'} IndexerUseKind */

/**
 * Each indexer's API base, the settings field holding the user's key, its daily caps and where the app stops (`stop`, below the cap).
 * `statesInfoHash`: the indexer answers `info_hash=` with rows stating that torrent hash, so a dead torrent's post can be asked by its
 * hash. ameNZB does not (2026-10-31: `info_hash=` of file-proven dead releases answers nothing, and its rows carry no hash), so the
 * app never spends its budget asking.
 */
export const USENET_INDEXERS = Object.freeze({
  amenzb: Object.freeze({
    base: AMENZB_BASE,
    keyField: 'amenzbApiKey',
    statesInfoHash: false,
    limits: Object.freeze({ api: 10000, nzb: 100 }),
    stop: Object.freeze({ api: 9500, nzb: 90 })
  })
})

/** @type {readonly UsenetIndexerId[]} */
export const USENET_INDEXER_IDS = Object.freeze(/** @type {UsenetIndexerId[]} */ (Object.keys(USENET_INDEXERS)))

/** Indexers that no longer answer: never scheduled, never asked. */
export const RETIRED_INDEXERS = Object.freeze(['aninzb'])

/** Whether a row's host is one of the indexers: a preset (`amenzb`) or the user's own (`newznab`). @param {any} host */
export function isUsenetIndexer (host) {
  return Object.prototype.hasOwnProperty.call(USENET_INDEXERS, String(host || '')) || String(host || '') === 'newznab'
}

/**
 * The user's key for one indexer, trimmed; '' when none is set.
 * @param {any} usenet `settings.seasonal.usenet`
 * @param {string} indexer
 */
export function indexerApiKey (usenet, indexer) {
  const spec = isUsenetIndexer(indexer) ? USENET_INDEXERS[/** @type {UsenetIndexerId} */ (indexer)] : null
  return spec ? String(usenet?.[spec.keyField] || '').trim() : ''
}

/** @param {string} url */
function hostOf (url) {
  try {
    return new URL(String(url || '')).hostname.toLowerCase()
  } catch {
    return ''
  }
}

/**
 * The indexer serving a URL (its own host or a subdomain of it, over https), or null.
 * @param {any} url
 * @returns {UsenetIndexerId | null}
 */
export function nzbIndexerOf (url) {
  if (!/^https:\/\//i.test(String(url || ''))) return null
  const host = hostOf(url)
  if (!host) return null
  for (const id of USENET_INDEXER_IDS) {
    const own = hostOf(USENET_INDEXERS[id].base)
    if (host === own || host.endsWith(`.${own}`)) return id
  }
  return null
}

/**
 * The key to fetch one NZB URL with: that URL's own indexer's key, '' for any other host.
 * @param {any} url
 * @param {any} usenet `settings.seasonal.usenet`
 */
export function nzbApiKeyFor (url, usenet) {
  const indexer = nzbIndexerOf(url)
  return indexer ? indexerApiKey(usenet, indexer) : ''
}

/**
 * A URL without its `apikey` parameter. An indexer writes the caller's key into every link it answers (guid, link, enclosure); a row
 * keeps the link without it, so no ledger, log or page ever holds the key.
 * @param {any} url
 */
export function stripApiKey (url) {
  const text = String(url || '')
  if (!/[?&]apikey=/i.test(text)) return text
  return text.replace(/([?&])apikey=[^&#]*(&?)/gi, (_, lead, tail) => (tail ? lead : '')).replace(/[?&]$/, '')
}

/**
 * The indexers the user set up: Usenet on and the indexer's key set (ameNZB needs one). Retired indexers are never listed.
 * @param {any} usenet
 * @returns {UsenetIndexerId[]}
 */
export function configuredIndexers (usenet) {
  if (!usenet?.enabled) return []
  return USENET_INDEXER_IDS.filter((id) => !!indexerApiKey(usenet, id))
}

/**
 * The configured indexers a dead torrent's post may be asked of by its hash (`statesInfoHash`).
 * @param {any} usenet
 * @returns {UsenetIndexerId[]}
 */
export function hashIndexers (usenet) {
  return configuredIndexers(usenet).filter((id) => USENET_INDEXERS[id].statesInfoHash === true)
}

/**
 * An indexer's rows for one torrent hash (`info_hash=`), as NZB rows of that torrent. Only a row the indexer itself states that
 * hash for is kept (an indexer that ignores the parameter answers other posts instead). Trust is the torrent's own, never granted by
 * the indexer: a post of an untrusted listing is as untrusted as the listing.
 * @param {any[]} rows the indexer's mapped rows
 * @param {string} hash
 * @param {UsenetIndexerId} indexer
 * @param {any[]} [pool] the rows the torrent itself came in
 */
export function indexerHashRows (rows, hash, indexer, pool = []) {
  const want = String(hash || '').toLowerCase()
  const torrent = (Array.isArray(pool) ? pool : [])
    .find((row) => row?.kind !== 'nzb' && String(row?.infoHash || '').toLowerCase() === want)
  return (Array.isArray(rows) ? rows : [])
    .filter((row) => (row?.nzbUrl || row?.link) && String(row.infoHash || '').toLowerCase() === want)
    .map((row) => ({ ...row, kind: 'nzb', host: indexer, infoHash: want, nzbUrl: row.nzbUrl || row.link, trusted: !!torrent?.trusted }))
}

/** The UTC day a use is counted on (the indexers reset at 00:00 UTC). @param {number} now */
export function indexerUseDay (now) {
  return new Date(Number(now) || 0).toISOString().slice(0, 10)
}

/**
 * A daily budget of indexer use, counted per UTC day and kept in a store the caller owns (`load()` / `save(state)`; the main process
 * keeps it in the app's data folder). `take(indexer, kind, limits?)` counts one use and returns true, or returns false once the day's
 * use has reached the indexer's stop: nothing is counted then and the caller must not make the request. The stop is the preset's
 * (`USENET_INDEXERS[i].stop`) or, for the user's own indexer, `indexerStop(limits)` of the caps they set. An id with neither is not
 * counted. What the indexer itself last stated (`observe(indexer, parseApiLimits(xml))`, its own count of the key's use, which may
 * include use outside the app) stops it too, at the same share of its stated maximum.
 * @param {{ load?: () => any, save?: (state: any) => void, now?: () => number }} [store]
 */
export function createIndexerBudget ({ load = () => null, save = () => {}, now = () => Date.now() } = {}) {
  /** @returns {{ day: string, used: Record<string, { api: number, nzb: number }>, server?: Record<string, any> }} */
  const today = () => {
    const day = indexerUseDay(now())
    let state = null
    try { state = load() } catch { state = null }
    return state && state.day === day && state.used && typeof state.used === 'object' ? state : { day, used: {} }
  }
  /** @param {string} indexer @param {{ api?: number, nzb?: number } | null | undefined} limits */
  const stopOf = (indexer, limits) => limits && typeof limits === 'object' ? indexerStop(limits)
    : Object.prototype.hasOwnProperty.call(USENET_INDEXERS, indexer) ? USENET_INDEXERS[/** @type {UsenetIndexerId} */ (indexer)].stop : null
  /** Whether the indexer's own last statement says the day is spent. */
  const serverSpent = (/** @type {any} */ state, /** @type {string} */ indexer, /** @type {IndexerUseKind} */ kind) => {
    const told = state.server?.[indexer]
    const [current, max] = kind === 'api' ? [told?.apiCurrent, told?.apiMax] : [told?.grabCurrent, told?.grabMax]
    return Number.isFinite(current) && Number.isFinite(max) && current >= Math.floor(max * (kind === 'api' ? 0.95 : 0.9))
  }
  return {
    /** @param {string} indexer @param {IndexerUseKind} kind */
    used (indexer, kind) {
      return Number(today().used[indexer]?.[kind]) || 0
    },
    /** @param {string} indexer @param {IndexerUseKind} kind @param {{ api?: number, nzb?: number }} [limits] */
    allows (indexer, kind, limits) {
      const stop = stopOf(indexer, limits)
      const state = today()
      return !stop || ((Number(state.used[indexer]?.[kind]) || 0) < stop[kind] && !serverSpent(state, indexer, kind))
    },
    /** @param {string} indexer @param {IndexerUseKind} kind @param {{ api?: number, nzb?: number }} [limits] */
    take (indexer, kind, limits) {
      const stop = stopOf(indexer, limits)
      if (!stop) return true
      const state = today()
      const counts = { api: 0, nzb: 0, ...(state.used[indexer] || {}) }
      if (counts[kind] >= stop[kind] || serverSpent(state, indexer, kind)) return false
      counts[kind]++
      const next = { ...state, used: { ...state.used, [indexer]: counts } }
      try { save(next) } catch {}
      return true
    },
    /** The indexer's own count of today's use (`parseApiLimits`), kept for the day. @param {string} indexer @param {any} told */
    observe (indexer, told) {
      if (!told) return
      const state = today()
      try { save({ ...state, server: { ...(state.server || {}), [indexer]: told } }) } catch {}
    }
  }
}

/** An indexer refused for the day: its daily stop is reached (`createIndexerBudget`). */
export const INDEXER_DAILY_LIMIT = 'indexer_daily_limit'

/**
 * The indexer's id of an NZB: the head's `<meta type="x-nzb-id">` (ameNZB writes it; the same id as the search row's guid), else the
 * `id` parameter of its `t=get` link. '' when neither says.
 * @param {any} xml
 * @param {any} [url]
 */
export function nzbIdOf (xml, url = '') {
  const meta = /<meta\s+type=["']x-nzb-id["']\s*>\s*([^<\s]+)\s*<\/meta>/i.exec(String(xml || ''))
  if (meta) return meta[1]
  const fromUrl = /[?&]id=([^&#]+)/.exec(String(url || ''))
  return fromUrl ? decodeURIComponent(fromUrl[1]) : ''
}

/**
 * What a finished Usenet download tells the indexer (its download-client report, which feeds the post's Health): `success` for a
 * download that completed, `repair` for one that completed after repair, `failure` for one the provider could not serve (missing or
 * corrupt articles). Anything else (no provider, cancelled, refused before download, network trouble) says nothing about the post:
 * null, not reported.
 * @param {any} result the downloader's result (`{ ok, reason, repaired? }`)
 * @returns {'success' | 'repair' | 'failure' | null}
 */
export function indexerReportStatus (result) {
  if (result?.ok === true) return result.repaired ? 'repair' : 'success'
  return ['incomplete', 'corrupt', 'missing_articles'].includes(String(result?.reason)) ? 'failure' : null
}

/**
 * The indexer's download-client report URL (`t=report`), without the key (the caller adds it for the indexer's own host only).
 * @param {string} indexer
 * @param {string} id
 * @param {'success' | 'repair' | 'failure'} status
 * @param {string} [base] the indexer's API base (tests point it at a fake server)
 */
export function indexerReportUrl (indexer, id, status, base = '') {
  const root = String(base || (isUsenetIndexer(indexer) ? USENET_INDEXERS[/** @type {UsenetIndexerId} */ (indexer)].base : '')).replace(/\/$/, '')
  if (!root || !id || !['success', 'repair', 'failure'].includes(status)) return ''
  return `${root}/api?${new URLSearchParams({ t: 'report', id: String(id), status })}`
}

/**
 * Report one finished download to the indexer that served its NZB (`indexerReportStatus`, `indexerReportUrl`). Counted as one API
 * request of the day's budget; nothing is sent for a URL of any other host, a result that says nothing about the post, an NZB with no
 * id, or a day whose budget is spent. Never throws.
 * @param {{ nzbUrl: string, nzb?: string, result: any, apikey?: string, budget?: ReturnType<typeof createIndexerBudget> | null,
 *   fetchText: (url: string) => Promise<string>, base?: string }} opts
 * @returns {Promise<{ reported: boolean, status?: string | null, id?: string, reason?: string, error?: string }>}
 */
export async function reportIndexerDownload ({ nzbUrl, nzb = '', result, apikey = '', budget = null, fetchText, base = '' }) {
  const indexer = base ? USENET_INDEXER_IDS[0] : nzbIndexerOf(nzbUrl)
  if (!indexer) return { reported: false, reason: 'not_an_indexer' }
  const status = indexerReportStatus(result)
  if (!status) return { reported: false, status: null, reason: 'nothing_to_report' }
  const id = nzbIdOf(nzb, nzbUrl)
  if (!id) return { reported: false, status, reason: 'no_nzb_id' }
  if (!apikey) return { reported: false, status, id, reason: 'no_api_key' }
  if (budget && !budget.take(indexer, 'api')) return { reported: false, status, id, reason: INDEXER_DAILY_LIMIT }
  const url = `${indexerReportUrl(indexer, id, status, base)}&apikey=${encodeURIComponent(apikey)}`
  try {
    await fetchText(url)
    return { reported: true, status, id }
  } catch (error) {
    return { reported: false, status, id, error: String(/** @type {any} */ (error)?.message || error).replace(/apikey=[^&\s]+/gi, 'apikey=***') }
  }
}

// —— Any Newznab indexer, from a base URL and the user's key ——
//
// Owner 2026-11-01: the user adds indexers themself (name, base URL, key) in `settings.seasonal.usenet.indexers`; ameNZB stays a
// preset with its own fields. Every such indexer is one host for the cascade (`NEWZNAB_HOST`), searched by title (no hash, no AniDB
// id: general indexers state neither), each with its own daily budget, its own key sent only to its own host, and its posts proven
// by their own NZB's files exactly as ameNZB's.

/** The cascade host of the user's own indexers (one host; each row says which indexer answered it in `indexer`). */
export const NEWZNAB_HOST = 'newznab'

/**
 * Indexers the user may pick from (base URLs as Prowlarr's Newznab presets list them, 2026-11-01; nzb.su from its own API host).
 * `limits` are the free tier's published daily caps (datahoarder.io roundup, 2026-10-31): the user raises them for a paid tier. An
 * API cap of 0 means the free tier has no API at all, so nothing is asked until the user sets their own.
 */
export const INDEXER_PRESETS = Object.freeze({
  nzbfinder: Object.freeze({ name: 'NZBFinder', base: 'https://nzbfinder.ws', limits: Object.freeze({ api: 25, nzb: 5 }) }),
  nzbplanet: Object.freeze({ name: 'NZBPlanet', base: 'https://api.nzbplanet.net', limits: Object.freeze({ api: 0, nzb: 10 }) }),
  nzbsu: Object.freeze({ name: 'nzb.su', base: 'https://api.nzb.su', limits: Object.freeze({ api: 0, nzb: 5 }) }),
  ninjacentral: Object.freeze({ name: 'NinjaCentral', base: 'https://ninjacentral.co.za', limits: Object.freeze({ api: 20, nzb: 5 }) })
})

/** Where the app stops for a day's caps: 95% of the API requests, 90% of the downloads, rounded down. */
export function indexerStop (/** @type {{ api?: number, nzb?: number }} */ limits) {
  const api = Math.max(0, Math.floor(Number(limits?.api) || 0))
  const nzb = Math.max(0, Math.floor(Number(limits?.nzb) || 0))
  return { api: Math.floor(api * 0.95), nzb: Math.floor(nzb * 0.9) }
}

/**
 * An indexer's API base: an https URL's origin and path, without a trailing `/` or `/api`; '' for anything else (http, a bad URL,
 * credentials in the URL). Only https: the key travels in the query string.
 * @param {any} url
 */
export function normalizeIndexerBase (url) {
  try {
    const u = new URL(String(url || '').trim())
    if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.')) return ''
    const path = u.pathname.replace(/\/+$/, '').replace(/\/api$/i, '')
    return `${u.origin}${path}`
  } catch {
    return ''
  }
}

/**
 * The user's own indexers, resolved: `usenet.indexers` entries that are enabled, carry a key and an https base. Each is
 * `{ id, name, base, host, key, limits, stop }`; `id` is the preset's (`nzbfinder`) or `custom:<host>`. Duplicates of a host keep the
 * first. ameNZB is not listed here: it keeps its own preset fields and host (`amenzb`).
 * @param {any} usenet `settings.seasonal.usenet`
 */
export function userIndexers (usenet) {
  const out = []
  const seen = new Set([hostOf(AMENZB_BASE)])
  for (const entry of Array.isArray(usenet?.indexers) ? usenet.indexers : []) {
    if (!entry || entry.enabled === false) continue
    const preset = Object.prototype.hasOwnProperty.call(INDEXER_PRESETS, String(entry.preset || '')) ? INDEXER_PRESETS[entry.preset] : null
    const base = normalizeIndexerBase(entry.baseUrl || preset?.base)
    const key = String(entry.apiKey || '').trim()
    const host = hostOf(base)
    if (!base || !key || seen.has(host)) continue
    seen.add(host)
    const limits = {
      api: Number.isFinite(Number(entry.apiPerDay)) && entry.apiPerDay !== '' && entry.apiPerDay != null ? Number(entry.apiPerDay) : preset?.limits.api ?? 100,
      nzb: Number.isFinite(Number(entry.nzbPerDay)) && entry.nzbPerDay !== '' && entry.nzbPerDay != null ? Number(entry.nzbPerDay) : preset?.limits.nzb ?? 5
    }
    out.push({ id: preset ? String(entry.preset) : `custom:${host}`, name: String(entry.name || preset?.name || host), base, host, key, limits,
      stop: indexerStop(limits) })
  }
  return out
}

/**
 * The user's indexer serving a URL (its own host or a subdomain, https), or null.
 * @param {any} url
 * @param {any} usenet
 */
export function userIndexerOf (url, usenet) {
  if (!/^https:\/\//i.test(String(url || ''))) return null
  const host = hostOf(url)
  return userIndexers(usenet).find((spec) => host === spec.host || host.endsWith(`.${spec.host}`)) || null
}

/**
 * What the main process needs to fetch one NZB URL: the key of the URL's own indexer and that indexer's spec (`{ id, baseUrl,
 * limits }`, for its daily budget and the host check), or an empty object for any other host (Anime Tosho's: no key at all).
 * @param {any} url
 * @param {any} usenet
 * @returns {{ apikey?: string, indexer?: { id: string, baseUrl: string, limits: { api: number, nzb: number } } }}
 */
export function nzbFetchAuth (url, usenet) {
  const preset = nzbIndexerOf(url)
  if (preset) {
    const key = indexerApiKey(usenet, preset)
    return key ? { apikey: key, indexer: { id: preset, baseUrl: USENET_INDEXERS[preset].base, limits: { ...USENET_INDEXERS[preset].limits } } } : {}
  }
  const spec = userIndexerOf(url, usenet)
  return spec ? { apikey: spec.key, indexer: { id: spec.id, baseUrl: spec.base, limits: { ...spec.limits } } } : {}
}

/**
 * The daily caps an indexer's own answer states (NNTmux / nZEDb: `<newznab:apilimits apiCurrent=".." apiMax=".." grabCurrent=".."
 * grabMax=".."/>`, also in `t=caps`), or null. The server's own count beats the app's: the user may use the same key elsewhere.
 * @param {any} xml
 */
export function parseApiLimits (xml) {
  const tag = /<(?:newznab:)?apilimits\b([^>]*)\/?>/i.exec(String(xml || ''))
  if (!tag) return null
  const num = (/** @type {string} */ name) => {
    const m = new RegExp(`\\b${name}="(\\d+)"`, 'i').exec(tag[1])
    return m ? Number(m[1]) : null
  }
  const out = { apiCurrent: num('apiCurrent'), apiMax: num('apiMax'), grabCurrent: num('grabCurrent'), grabMax: num('grabMax') }
  return Object.values(out).some((v) => v != null) ? out : null
}

/**
 * The indexer a request to `url` is counted for, and whose key it may carry: the caller's spec (`{ id, baseUrl, limits }`, the
 * user's own indexer) when `url` is on that spec's https host, else the preset whose host it is on (ameNZB), else null (no indexer: not
 * counted, never keyed). A spec naming another host than the URL's is no indexer of it.
 * @param {any} url
 * @param {any} [spec]
 * @returns {{ id: string, base: string, limits: any } | null}
 */
export function indexerForUrl (url, spec) {
  const text = String(url || '')
  if (spec?.id && spec?.baseUrl) {
    const base = normalizeIndexerBase(spec.baseUrl)
    const own = hostOf(base)
    const host = /^https:\/\//i.test(text) ? hostOf(text) : ''
    return base && host && (host === own || host.endsWith(`.${own}`)) ? { id: String(spec.id), base, limits: spec.limits || null } : null
  }
  const preset = nzbIndexerOf(text)
  return preset ? { id: preset, base: USENET_INDEXERS[preset].base, limits: null } : null
}

/**
 * An NZB link with the key added, for its own indexer's host only (`indexerForUrl`); any other link as it came.
 * @param {any} url
 * @param {string} [apikey]
 * @param {any} [spec]
 */
export function keyedNzbUrl (url, apikey, spec) {
  const text = String(url || '')
  if (!apikey || !indexerForUrl(text, spec) || /[?&]apikey=/.test(text)) return text
  return text + (text.includes('?') ? '&' : '?') + `apikey=${encodeURIComponent(apikey)}`
}
