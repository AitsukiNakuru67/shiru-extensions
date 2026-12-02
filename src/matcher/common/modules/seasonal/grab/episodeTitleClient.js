/**
 * The app's side of the episode-title service (`episodeTitleSources.js`, served with the release index): MyAnimeList's titles of
 * the episode a target wants, added to its own episode titles (`episodeTitles.own`, folded as ani.zip's are), which prove a file
 * or line names that episode. They never reach a search.
 *
 * Fail-open: no service configured, a timeout, an error or a malformed answer adds no titles and is noted on the target
 * (`episodeTitleSourceNote`); nothing waits past `timeoutMs`, and no title is ever guessed.
 */
import { foldAlnum } from './titleNormalize.js'

const PLACEHOLDER = /^(?:episode|ep|special|sp|ova|oad|ona|part|chapter|volume|vol|story|act|stage|round|file|mission|lesson|phase|level|track|day|night|recap|preview|prologue|epilogue)\d*$/
const DEFAULT_TIMEOUT_MS = 1500
/** @type {Map<string, Promise<Record<string, string[]> | null>>} */
const answers = new Map()

/**
 * The episode titles the service holds for a MAL id, or null (and why) on any failure.
 * @param {number | string | null | undefined} malId
 * @param {{ baseUrl?: string, fetch?: typeof fetch, timeoutMs?: number }} [opts]
 * @returns {Promise<{ episodes: Record<string, string[]> | null, note: string | null }>}
 */
export async function sourceEpisodeTitles (malId, { baseUrl = '', fetch: fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const mal = Number(malId)
  if (!baseUrl) return { episodes: null, note: 'off' }
  if (!Number.isInteger(mal) || mal < 1) return { episodes: null, note: 'no_mal_id' }
  const key = `${baseUrl}|${mal}`
  if (!answers.has(key)) {
    answers.set(key, (async () => {
      const controller = typeof AbortController === 'function' ? new AbortController() : null
      let timer
      try {
        const res = await Promise.race([
          fetchImpl(`${String(baseUrl).replace(/\/+$/, '')}?mal=${mal}`, controller ? { signal: controller.signal } : {}),
          new Promise((resolve, reject) => { timer = setTimeout(() => { controller?.abort(); reject(new Error('timeout')) }, timeoutMs) })
        ])
        if (!res?.ok) throw new Error(`http ${res?.status}`)
        const body = await res.json()
        const episodes = body?.episodes
        if (!episodes || typeof episodes !== 'object' || Array.isArray(episodes)) throw new Error('malformed')
        /** @type {Record<string, string[]>} */
        const clean = {}
        for (const [number, titles] of Object.entries(episodes)) {
          if (!/^\d+$/.test(number) || !Array.isArray(titles)) continue
          const strings = titles.filter((title) => typeof title === 'string' && title.trim()).map((title) => title.trim()).slice(0, 8)
          if (strings.length) clean[number] = strings
        }
        return clean
      } finally {
        clearTimeout(timer)
      }
    })())
  }
  try {
    return { episodes: await answers.get(key), note: null }
  } catch (e) {
    // A failure is not kept: the next target asks again.
    answers.delete(key)
    return { episodes: null, note: String(/** @type {any} */ (e)?.message || e).slice(0, 60) }
  }
}

/** Forget every kept answer (tests). */
export function resetEpisodeTitleAnswers () {
  answers.clear()
}

/**
 * Adds other catalogs' titles of the target's episode to its own episode titles (`episodeTitles.own`), each folded, and only one
 * that can prove nothing else: eight letters or more in two or more words and no placeholder (`Episode 1`, `Special`); none of
 * ani.zip's titles of another episode of the work (`episodeTitles.other`) nor one overlapping such a title; none of the work's
 * own titles or a related work's, nor one holding or held by such a title (`Princess Resurrection` as episode 1's title of
 * `Princess Resurrection`). Returns the keys added.
 * @param {Record<string, any>} target
 * @param {string[]} titles
 * @returns {string[]}
 */
export function mergeEpisodeTitles (target, titles) {
  if (!target || !Array.isArray(titles) || !titles.length) return []
  const current = target.episodeTitles && typeof target.episodeTitles === 'object' ? target.episodeTitles : null
  const own = Array.isArray(current?.own) ? current.own : []
  const other = Array.isArray(current?.other) ? current.other : []
  const workKeys = [
    ...(Array.isArray(target.titles) ? target.titles : []),
    ...(Array.isArray(target.rawSearchTitles) ? target.rawSearchTitles : []),
    target.title, target.english, target.displayTitle,
    ...(Array.isArray(target.relatedTitles) ? target.relatedTitles.flatMap((relation) => relation?.titles || []) : [])
  ].map(foldAlnum).filter((key) => key.length >= 4)
  const added = []
  for (const title of titles) {
    const key = foldAlnum(title)
    const words = String(title).match(/\p{L}{2,}/gu) || []
    if (key.length < 8 || words.length < 2 || PLACEHOLDER.test(key)) continue
    if (own.includes(key) || added.includes(key)) continue
    if (other.some((title) => title === key || (title.length >= 8 && (title.includes(key) || key.includes(title))))) continue
    if (workKeys.some((work) => work.includes(key) || key.includes(work))) continue
    added.push(key)
  }
  if (added.length) target.episodeTitles = { ...(current || { other: [], parts: [] }), own: [...own, ...added] }
  return added
}

/**
 * Asks the service for the target's work and adds its episode's titles (`mergeEpisodeTitles`); fail-open, never throws.
 * @param {Record<string, any>} target
 * @param {{ baseUrl?: string, fetch?: typeof fetch, timeoutMs?: number }} [opts]
 */
export async function addSourceEpisodeTitles (target, opts = {}) {
  try {
    const { episodes, note } = await sourceEpisodeTitles(target?.idMal, opts)
    if (note && note !== 'off') target.episodeTitleSourceNote = note
    const titles = episodes?.[String(target?.nextEpisode)]
    return titles ? mergeEpisodeTitles(target, titles) : []
  } catch (e) {
    target.episodeTitleSourceNote = String(/** @type {any} */ (e)?.message || e).slice(0, 60)
    return []
  }
}
