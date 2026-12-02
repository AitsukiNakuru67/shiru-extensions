/**
 * Episode titles from MyAnimeList's catalogue, for the server side of the release index (a Cloudflare Worker): the titles of a
 * work's episodes by its MAL id, which prove a file or line names the wanted episode where ani.zip carries no title for it.
 *
 * Sources, in order:
 * - a Jikan v4 schema API (`/anime/<id>/episodes`): Tenrai (`api.tenrai.org/v1`, its own pre-cache, 4/s and 120/min per IP) and
 *   Jikan (`api.jikan.moe/v4`, 3/s and 60/min); paced to one request per `gapMs`, `Retry-After` honoured;
 * - MyAnimeList's own episode list pages, only when the operator turns the scraper on (`env.MAL_EPISODE_SCRAPE === 'on'`) and
 *   its robots.txt allows the page for every agent.
 *
 * Pure ECMAScript with injected `fetch`: the same code runs in a Worker, in Node and in the selftest. It never throws to its
 * caller; a source that fails is noted and the next one is asked.
 */

export const JIKAN_SCHEMA_BASES = ['https://api.tenrai.org/v1', 'https://api.jikan.moe/v4']
export const MAL_ORIGIN = 'https://myanimelist.net'
const USER_AGENT = 'Shiru-episode-titles/1'
const MAX_PAGES = 20

/**
 * A Jikan v4 `/anime/<id>/episodes` page: each episode's English and romanized titles by its number.
 * @param {any} body
 * @returns {{ episodes: Record<string, string[]>, hasNext: boolean } | null}
 */
export function parseJikanEpisodes (body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.data)) return null
  /** @type {Record<string, string[]>} */
  const episodes = {}
  for (const row of body.data) {
    const number = Number(row?.mal_id)
    if (!Number.isInteger(number) || number < 1) continue
    const titles = [row?.title, row?.title_romanji].map((title) => typeof title === 'string' ? title.trim() : '').filter(Boolean)
    if (titles.length) episodes[number] = [...new Set(titles)]
  }
  return { episodes, hasNext: body?.pagination?.has_next_page === true }
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const entity = (text) => String(text).replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi, (m, dec, hex, name) => {
  if (dec) return String.fromCodePoint(Number(dec))
  if (hex) return String.fromCodePoint(parseInt(hex, 16))
  return NAMED[name.toLowerCase()]
})

/**
 * A MyAnimeList episode list page (`/anime/<id>/_/episode`): each row's English title and its romanized one (the native title
 * in brackets after it is dropped); a row may carry a badge (`Filler`, `Recap`) before its title link. The page lists 100 episodes;
 * another page follows when it links `episode?offset=<offset+100>`.
 * @param {string} html
 * @param {number} [offset]
 * @returns {{ episodes: Record<string, string[]>, hasNext: boolean }}
 */
export function parseMalEpisodeList (html, offset = 0) {
  /** @type {Record<string, string[]>} */
  const episodes = {}
  const row = /<td class="episode-number[^"]*" data-raw="(\d+)">[\s\S]*?<td class="episode-title[^"]*">(?:\s*<span [^>]*>[^<]*<\/span>)*\s*<a [^>]*>([\s\S]*?)<\/a>(?:\s*<br>\s*<span class="di-ib">([\s\S]*?)<\/span>)?/g
  for (const [, number, english, alternate] of String(html || '').matchAll(row)) {
    const romanized = entity(alternate || '').replace(/\s+/g, ' ').replace(/\s*\([^()]*\)\s*$/, '').trim()
    const titles = [entity(english).trim(), romanized].filter(Boolean)
    if (Number(number) > 0 && titles.length) episodes[Number(number)] = [...new Set(titles)]
  }
  return { episodes, hasNext: String(html || '').includes(`episode?offset=${offset + 100}"`) }
}

/**
 * Whether robots.txt lets every agent (`User-agent: *`) fetch `path`: the longest matching Allow/Disallow rule of that group
 * wins, `*` and `$` read as in Google's robots spec. No group for `*` allows everything.
 * @param {string} robotsTxt
 * @param {string} path
 */
export function robotsAllows (robotsTxt, path) {
  /** @type {{ allow: boolean, pattern: string }[]} */
  const rules = []
  let agents = []
  let inRules = false
  for (const raw of String(robotsTxt || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim()
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line)
    if (!m) continue
    const [key, value] = [m[1].toLowerCase(), m[2].trim()]
    if (key === 'user-agent') {
      if (inRules) { agents = []; inRules = false }
      agents.push(value.toLowerCase())
    } else if (key === 'allow' || key === 'disallow') {
      inRules = true
      if (agents.includes('*') && value) rules.push({ allow: key === 'allow', pattern: value })
    }
  }
  const matches = (pattern) => {
    const re = new RegExp('^' + pattern.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*').replace(/\\\$$/, '$'))
    return re.test(path)
  }
  const hit = rules.filter((rule) => matches(rule.pattern)).sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow))[0]
  return hit ? hit.allow : true
}

/** One request at a time, `gapMs` apart, per pacer. */
export function createPacer (gapMs) {
  let next = 0
  let chain = Promise.resolve()
  return (task) => {
    const run = chain.then(async () => {
      const wait = next - Date.now()
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
      next = Date.now() + gapMs
      return task()
    })
    chain = run.catch(() => {})
    return run
  }
}

async function getJson (fetchImpl, url, pace) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await pace(() => fetchImpl(url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } }))
    if (res.status === 429 && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(10, Number(res.headers?.get?.('Retry-After')) || 2) * 1000))
      continue
    }
    if (!res.ok) throw new Error(`http ${res.status}`)
    return res.json()
  }
  throw new Error('http 429')
}

/**
 * The episode titles of a MAL work: the first source that answers, else none, with what each source said.
 * @param {number} malId
 * @param {{ fetch: typeof fetch, bases?: string[], pace?: (task: () => Promise<any>) => Promise<any>, malScrape?: boolean }} opts
 * @returns {Promise<{ mal: number, source: string | null, episodes: Record<string, string[]>, notes: string[] }>}
 */
export async function fetchEpisodeTitles (malId, { fetch: fetchImpl, bases = JIKAN_SCHEMA_BASES, pace = createPacer(500), malScrape = false }) {
  const mal = Number(malId)
  /** @type {string[]} */
  const notes = []
  if (!Number.isInteger(mal) || mal < 1) return { mal, source: null, episodes: {}, notes: ['bad_mal_id'] }
  for (const base of bases) {
    try {
      /** @type {Record<string, string[]>} */
      const episodes = {}
      for (let page = 1; page <= MAX_PAGES; page++) {
        const parsed = parseJikanEpisodes(await getJson(fetchImpl, `${base}/anime/${mal}/episodes${page > 1 ? `?page=${page}` : ''}`, pace))
        if (!parsed) throw new Error('malformed')
        Object.assign(episodes, parsed.episodes)
        if (!parsed.hasNext) break
      }
      return { mal, source: base, episodes, notes }
    } catch (e) {
      notes.push(`${base}: ${String(/** @type {any} */ (e)?.message || e).slice(0, 80)}`)
    }
  }
  if (malScrape) {
    try {
      const robots = await pace(() => fetchImpl(`${MAL_ORIGIN}/robots.txt`, { headers: { 'User-Agent': USER_AGENT } })).then((res) => res.ok ? res.text() : '')
      const path = `/anime/${mal}/_/episode`
      if (!robotsAllows(robots, path)) {
        notes.push('mal: robots.txt disallows ' + path)
      } else {
        /** @type {Record<string, string[]>} */
        const episodes = {}
        for (let offset = 0; offset < MAX_PAGES * 100; offset += 100) {
          const res = await pace(() => fetchImpl(`${MAL_ORIGIN}${path}${offset ? `?offset=${offset}` : ''}`, { headers: { 'User-Agent': USER_AGENT } }))
          if (!res.ok) throw new Error(`http ${res.status}`)
          const parsed = parseMalEpisodeList(await res.text(), offset)
          Object.assign(episodes, parsed.episodes)
          if (!parsed.hasNext || !Object.keys(parsed.episodes).length) break
        }
        return { mal, source: MAL_ORIGIN, episodes, notes }
      }
    } catch (e) {
      notes.push(`mal: ${String(/** @type {any} */ (e)?.message || e).slice(0, 80)}`)
    }
  }
  return { mal, source: null, episodes: {}, notes }
}

const workerPace = createPacer(500)
const CACHE_TTL_S = 7 * 24 * 3600
const MISS_TTL_S = 3600

/**
 * The Worker route: `GET ?mal=<id>` answers `{ mal, source, fetchedAt, episodes, notes }`, cached (the Cache API, and the
 * `EPISODE_TITLES` KV namespace when bound) for a week, a miss for an hour.
 * @param {Request} request
 * @param {{ EPISODE_TITLES?: any, MAL_EPISODE_SCRAPE?: string, EPISODE_TITLE_BASES?: string }} env
 * @param {{ waitUntil?: (p: Promise<any>) => void }} [ctx]
 * @returns {Promise<Response>}
 */
export async function handleEpisodeTitlesRequest (request, env = {}, ctx = {}) {
  const url = new URL(request.url)
  const mal = Number(url.searchParams.get('mal'))
  const json = (body, status, ttl) => new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}`, 'Access-Control-Allow-Origin': '*' }
  })
  if (request.method !== 'GET' || !Number.isInteger(mal) || mal < 1) return json({ error: 'expected GET ?mal=<id>' }, 400, 60)
  const key = `episode-titles:${mal}`
  const cache = /** @type {any} */ (globalThis).caches?.default
  const cacheKey = new Request(`${url.origin}/__episode-titles/${mal}`)
  const hit = cache ? await cache.match(cacheKey) : null
  if (hit) return hit
  const stored = env.EPISODE_TITLES ? await env.EPISODE_TITLES.get(key, 'json').catch(() => null) : null
  const body = stored || {
    ...await fetchEpisodeTitles(mal, {
      fetch: (...args) => fetch(...args),
      bases: env.EPISODE_TITLE_BASES ? String(env.EPISODE_TITLE_BASES).split(',').map((base) => base.trim()).filter(Boolean) : JIKAN_SCHEMA_BASES,
      pace: workerPace,
      malScrape: env.MAL_EPISODE_SCRAPE === 'on'
    }),
    fetchedAt: new Date().toISOString()
  }
  const ttl = body.source ? CACHE_TTL_S : MISS_TTL_S
  const response = json(body, 200, ttl)
  const keep = []
  if (cache) keep.push(cache.put(cacheKey, response.clone()))
  if (env.EPISODE_TITLES && !stored && body.source) keep.push(env.EPISODE_TITLES.put(key, JSON.stringify(body), { expirationTtl: CACHE_TTL_S }))
  if (keep.length) ctx.waitUntil ? ctx.waitUntil(Promise.all(keep)) : await Promise.all(keep)
  return response
}
