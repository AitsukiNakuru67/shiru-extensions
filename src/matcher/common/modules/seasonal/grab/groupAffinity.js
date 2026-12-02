/**
 * Which release group did the user last take for a given show?
 *
 * Sticking to one group across a season is the single most common thing a user wants and
 * the most tedious to do by hand: the list is ranked by quality and seeders, so the group
 * you took last week can sit anywhere in it, and matching it means reading release names
 * every episode.
 *
 * Recorded per AniList id rather than per episode — the point is exactly that it carries
 * across episodes. Stored in `localStorage` because it is a UI affordance, not a setting:
 * losing it degrades a highlight, it does not change what the search finds or grabs.
 */
import { writable } from 'simple-store-svelte'
import Debug from 'debug'
const debug = Debug('ui:seasonal:groupAffinity')

const KEY = 'shiru:lastGroupByMedia'
/** Bounded so a large library cannot grow this without limit; oldest entries drop first. */
const MAX_ENTRIES = 500

/**
 * Bumped on every write. Views read `localStorage` directly — which Svelte cannot see —
 * so without this a badge or tooltip would keep showing a preference the user has just
 * reset until something unrelated forced a re-render.
 */
export const groupAffinityVersion = writable(0)

/** @returns {Record<string, { group: string, at: number, episode?: number }>} */
function read () {
  try {
    const raw = globalThis.localStorage?.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch (e) {
    debug('read failed', e)
    return {}
  }
}

/** @param {Record<string, any>} map */
function write (map) {
  try {
    const entries = Object.entries(map)
    if (entries.length > MAX_ENTRIES) {
      entries.sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0))
      map = Object.fromEntries(entries.slice(0, MAX_ENTRIES))
    }
    globalThis.localStorage?.setItem(KEY, JSON.stringify(map))
    groupAffinityVersion.value = (groupAffinityVersion.value || 0) + 1
  } catch (e) {
    debug('write failed', e)
  }
}

// Re-export so existing `from './groupAffinity.js'` imports keep working. The fold helpers
// live in `groupFold.js` so ranking / variety stay free of this store.
export { foldGroup, foldGroupFamily, groupsMatch } from './groupFold.js'

/**
 * @param {number|string} mediaId
 * @returns {{ group: string, at: number, episode?: number, resolution?: string, bytesPerEpisode?: number } | null}
 */
export function lastGroupFor (mediaId) {
  if (mediaId == null) return null
  const hit = read()[String(mediaId)]
  return hit?.group ? hit : null
}

/**
 * The rest of the release line the show was last taken in (resolution and size per episode, `releaseLine.js`), or null when
 * nothing was recorded beside the group.
 * @param {number|string} mediaId
 * @returns {import('./releaseLine.js').ReleaseLine | null}
 */
export function lastLineFor (mediaId) {
  const hit = lastGroupFor(mediaId)
  if (!hit || (!hit.resolution && !(Number(hit.bytesPerEpisode) > 0))) return null
  return { resolution: hit.resolution || null, bytesPerEpisode: Number(hit.bytesPerEpisode) || null }
}

/**
 * Record the group the user just took. Called on play *and* queue: both are the user
 * choosing this release over the others in front of them, which is the signal we want.
 * A release with no parseable group is ignored rather than stored blank — that would
 * silently clear a perfectly good preference.
 *
 * `line` is the rest of the release line it was taken in (`releaseLineOf`, releaseLine.js: resolution and size per episode), so
 * the next episode can follow the same encode of that group, not only the group.
 * @param {number|string} mediaId
 * @param {string} group
 * @param {number} [episode]
 * @param {import('./releaseLine.js').ReleaseLine} [line]
 */
export function rememberGroup (mediaId, group, episode, line = {}) {
  const name = String(group || '').trim()
  if (mediaId == null || !name) return
  const map = read()
  map[String(mediaId)] = {
    group: name,
    at: Date.now(),
    episode: Number(episode) || undefined,
    ...(line?.resolution ? { resolution: String(line.resolution) } : {}),
    ...(Number(line?.bytesPerEpisode) > 0 ? { bytesPerEpisode: Number(line.bytesPerEpisode) } : {})
  }
  write(map)
  debug(`remembered ${name} for media ${mediaId}`)
}

/**
 * Forget the learned group for one show, so the next pick is decided on quality alone.
 *
 * Only touches what was *learned*. A group typed into Fix the search is a setting the
 * user wrote down on purpose, and silently dropping it here would make this button
 * destroy configuration rather than clear a guess.
 * @param {number|string} mediaId
 * @returns {boolean} whether anything was actually cleared
 */
export function clearGroup (mediaId) {
  if (mediaId == null) return false
  const map = read()
  const key = String(mediaId)
  if (!map[key]) return false
  delete map[key]
  write(map)
  debug(`cleared learned group for media ${mediaId}`)
  return true
}

/**
 * The group ranking should actually use, and where it came from.
 *
 * An explicit per-show group beats the learned one. Both feed the same top sort key, so
 * without this order a group the user typed into Fix the search would be outranked by
 * whatever they happened to click last — a setting losing to a guess.
 *
 * @param {number|string} mediaId
 * @param {string} [explicit] `perShow[id].preferredGroup`
 * @returns {{ group: string, source: 'override' | 'learned', at?: number, episode?: number } | null}
 */
export function effectivePreferredGroup (mediaId, explicit) {
  const pinned = String(explicit || '').trim()
  if (pinned) return { group: pinned, source: 'override' }
  const last = lastGroupFor(mediaId)
  if (!last) return null
  return { group: last.group, source: 'learned', at: last.at, episode: last.episode }
}

