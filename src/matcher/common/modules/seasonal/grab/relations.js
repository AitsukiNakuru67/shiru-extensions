/**
 * Lightweight anime-relations (erengy) helpers for episode remapping.
 * Ported ideas from MoeDownloader — not the full SQLite manager.
 */
import Debug from 'debug'
import { scopedState } from '../../scopedState.js'

const debug = Debug('ui:seasonal:relations')
const RELATIONS_URL = 'https://raw.githubusercontent.com/erengy/anime-relations/master/anime-relations.txt'
const CACHE_KEY = 'seasonalAnimeRelations'
const CACHE_TTL_MS = 12 * 60 * 60 * 1000

/** JSON wire shape version for an offline, deterministic relations replay. */
export const RELATIONS_REPLAY_SNAPSHOT_VERSION = 1
const MAX_REPLAY_RULE_SOURCES = 100_000
const MAX_REPLAY_RULES_PER_SOURCE = 4_096
const MAX_REPLAY_RULES = 250_000
const MAX_REPLAY_TITLES = 100_000
const MAX_REPLAY_TITLE_LENGTH = 2_048

/**
 * The module's relations state. The app keeps one per process; the strict benchmark keeps one
 * per show (scopedState.js), so concurrent shows never share a graph, an in-flight fetch or a
 * captured source body.
 * - `cache`: the parsed graph.
 * - `fetchPromise`: the in-flight load, shared by concurrent callers of the same state.
 * - `fetchedSourceText`: the raw body, retained only for the cache entry that was fetched by
 *   this state. A localStorage hit and an explicitly-installed replay snapshot deliberately
 *   have no raw provenance to export: treating either as freshly fetched evidence would make a
 *   strict replay look more independent than it is.
 * - `replayCacheInstalled`: a saved replay must remain self-contained even when its original
 *   fetchedAt is old. This is set only through the explicit installer below; ordinary
 *   production cache expiry keeps its existing twelve-hour refresh behavior.
 * - `cacheRevision`: guards late writes after a reset or an install.
 * @typedef {{ cache: { rules: Record<string, Array<{ source: any, destination: any }>>, titles: Record<string, string>, fetchedAt: number } | null,
 *   fetchPromise: Promise<any> | null, fetchedSourceText: string | null, replayCacheInstalled: boolean, cacheRevision: number }} RelationsState
 */
/** @returns {RelationsState} */
const freshRelationsState = () => ({ cache: null, fetchPromise: null, fetchedSourceText: null, replayCacheInstalled: false, cacheRevision: 0 })
const processRelations = freshRelationsState()
/** @returns {RelationsState} */
const relationsState = () => scopedState('relations', freshRelationsState, processRelations)

/**
 * Clear process-local anime-relations state for a deterministic audit/test invocation.
 *
 * Callers that need a truly cold lookup must also temporarily remove `CACHE_KEY` from
 * localStorage; that storage belongs to the caller and is intentionally not destroyed by
 * this small module seam.
 */
export function resetRelationsCacheForTest () {
  const r = relationsState()
  r.cacheRevision++
  r.cache = null
  r.fetchPromise = null
  r.fetchedSourceText = null
  r.replayCacheInstalled = false
}

const RELATION_ID_TOKEN = '(?:\\d+|[?~])'
const EPISODE_END_TOKEN = '(?:\\d+|[?~])'
const CURRENT_RULE_RE = new RegExp(
  `^-\\s*(${RELATION_ID_TOKEN})\\|(${RELATION_ID_TOKEN})\\|(${RELATION_ID_TOKEN}):(\\d+)(?:-(${EPISODE_END_TOKEN}))?\\s*->\\s*` +
  `(${RELATION_ID_TOKEN})\\|(${RELATION_ID_TOKEN})\\|(${RELATION_ID_TOKEN}):(\\d+)(?:-(${EPISODE_END_TOKEN}))?(!)?\\s*$`
)
// Shiru used this order before anime-relations 1.3: MAL:ANIList:Kitsu|episodes.
// Keep accepting it so an existing saved local relation cache does not silently lose its
// mappings when the parser upgrades.
const LEGACY_RULE_RE = new RegExp(
  `^(?:-\\s*)?(${RELATION_ID_TOKEN}):(${RELATION_ID_TOKEN}):(${RELATION_ID_TOKEN})\\|(\\d+)(?:-(${EPISODE_END_TOKEN}))?\\s*->\\s*` +
  `(${RELATION_ID_TOKEN}):(${RELATION_ID_TOKEN}):(${RELATION_ID_TOKEN})\\|(\\d+)(?:-(${EPISODE_END_TOKEN}))?(!)?\\s*$`
)

/**
 * Anime-relations uses `?` for a provider id it does not know. `~` is only meaningful on
 * a destination endpoint, where it repeats that endpoint's source provider id. Represent
 * either unknown form as null rather than 0: 0 would look like a real identity to callers.
 * @param {unknown} token
 * @returns {number | null}
 */
function parseRelationProviderId (token) {
  if (typeof token !== 'string' || !/^\d+$/.test(token)) return null
  const value = Number(token)
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}

/** @param {number | null} value */
function usableAniListId (value) {
  return Number.isSafeInteger(value) && value > 0
}

/**
 * The source file spells a single episode as `:13`, not as an open range. A `?` endpoint
 * is the upstream open/unknown range marker; legacy Shiru cache text also used `~` for it.
 * @param {string} startToken
 * @param {string | undefined} endToken
 */
function parseRelationEpisodeRange (startToken, endToken) {
  const start = Number(startToken)
  if (!Number.isSafeInteger(start) || start < 0) return null
  if (endToken == null) return { start, end: start, isOpenEnded: false }
  if (endToken === '?' || endToken === '~') {
    return { start, end: Number.POSITIVE_INFINITY, isOpenEnded: true }
  }
  const end = Number(endToken)
  if (!Number.isSafeInteger(end) || end < start) return null
  return { start, end, isOpenEnded: false }
}

/**
 * @param {{ mal: string, kitsu: string, anilist: string }} raw
 * @param {{ malId: number | null, kitsuId: number | null, anilistId: number | null } | null} source
 */
function parseRelationEndpoint (raw, source = null) {
  const resolve = (token, sourceValue) => token === '~' ? sourceValue : parseRelationProviderId(token)
  return {
    malId: resolve(raw.mal, source?.malId ?? null),
    kitsuId: resolve(raw.kitsu, source?.kitsuId ?? null),
    anilistId: resolve(raw.anilist, source?.anilistId ?? null)
  }
}

/**
 * Append one usable AniList mapping. Unknown AniList identities are intentionally skipped:
 * guessing that `?` means the same show could certify an unrelated season.
 * @param {Record<string, Array<{ source: any, destination: any }>>} rules
 * @param {Record<string, string>} titles
 * @param {string | null} currentTitle
 * @param {any} source
 * @param {any} destination
 */
function addRelationRule (rules, titles, currentTitle, source, destination) {
  if (!usableAniListId(source.anilistId) || !usableAniListId(destination.anilistId)) return
  const key = String(source.anilistId)
  if (!rules[key]) rules[key] = []
  rules[key].push({ source, destination })
  if (currentTitle) {
    titles[key] = currentTitle
    titles[String(destination.anilistId)] = titles[String(destination.anilistId)] || currentTitle
  }

  // In anime-relations, `!` additionally redirects the destination identity through the
  // same episode ranges. This matters for a release which labels an already-mapped sequel
  // with its former continuous episode number. Keep the clone keyed by its own source id so
  // the replay validator can still prove every map key matches the rule's source identity.
  if (destination.replace && destination.anilistId !== source.anilistId) {
    const replacementSource = {
      malId: destination.malId,
      kitsuId: destination.kitsuId,
      anilistId: destination.anilistId,
      episodes: { ...source.episodes }
    }
    const replacementDestination = {
      ...destination,
      episodes: { ...destination.episodes }
    }
    const replacementKey = String(destination.anilistId)
    if (!rules[replacementKey]) rules[replacementKey] = []
    rules[replacementKey].push({ source: replacementSource, destination: replacementDestination })
  }
}

/**
 * Parse erengy anime-relations.txt into rule map keyed by source AniList id.
 * @param {string} text
 */
export function parseRelationsText (text) {
  /** @type {Record<string, Array<{ source: any, destination: any }>>} */
  const rules = {}
  /** @type {Record<string, string>} */
  const titles = {}
  let currentTitle = null

  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('#')) {
      // # Title | ~synonym
      const body = line.replace(/^#\s*/, '')
      const title = body.split('|')[0]?.trim()
      if (title && !title.startsWith('~')) currentTitle = title
      continue
    }
    // anime-relations 1.3's order is MAL|Kitsu|AniList:episodes. Shiru's historical
    // persisted text used MAL:ANIList:Kitsu|episodes, so recognize both unambiguously.
    const current = line.match(CURRENT_RULE_RE)
    const legacy = current ? null : line.match(LEGACY_RULE_RE)
    const m = current || legacy
    if (!m) continue

    const source = current
      ? parseRelationEndpoint({ mal: m[1], kitsu: m[2], anilist: m[3] })
      : parseRelationEndpoint({ mal: m[1], kitsu: m[3], anilist: m[2] })
    const sourceEpisodes = parseRelationEpisodeRange(m[4], m[5])
    const destination = current
      ? parseRelationEndpoint({ mal: m[6], kitsu: m[7], anilist: m[8] }, source)
      : parseRelationEndpoint({ mal: m[6], kitsu: m[8], anilist: m[7] }, source)
    const destinationEpisodes = parseRelationEpisodeRange(m[9], m[10])
    if (!sourceEpisodes || !destinationEpisodes) continue

    source.episodes = sourceEpisodes
    destination.episodes = destinationEpisodes
    destination.replace = !!m[11]
    addRelationRule(rules, titles, currentTitle, source, destination)
  }

  return { rules, titles }
}

/** @param {unknown} value */
function isRecord (value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

/** @param {unknown} value */
function nonNegativeSafeInteger (value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null
}

/**
 * Relation map keys are canonical decimal AniList ids. Restricting these to numeric own keys
 * also keeps a saved JSON object from smuggling prototype-shaped property names into cache.
 * @param {unknown} value
 */
function canonicalRelationKey (value) {
  if (typeof value !== 'string' || !/^(?:0|[1-9]\d*)$/.test(value)) return null
  const id = nonNegativeSafeInteger(Number(value))
  return id != null && String(id) === value ? value : null
}

/**
 * JSON has no representation for `Infinity`, which the parsed runtime cache uses for open
 * ranges. Snapshots spell that losslessly as `{ end: null, isOpenEnded: true }`.
 * @param {unknown} value
 */
function canonicalReplayEpisodes (value) {
  if (!isRecord(value)) return null
  const start = nonNegativeSafeInteger(value.start)
  if (start == null || typeof value.isOpenEnded !== 'boolean') return null
  if (value.isOpenEnded) {
    if (value.end !== null && value.end !== Infinity) return null
    return { start, end: null, isOpenEnded: true }
  }
  const end = nonNegativeSafeInteger(value.end)
  if (end == null || end < start) return null
  return { start, end, isOpenEnded: false }
}

/** @param {unknown} value */
function nullableNonNegativeSafeInteger (value) {
  return value === null || nonNegativeSafeInteger(value)
}

/** @param {unknown} value @param {boolean} destination */
function canonicalReplayEndpoint (value, destination) {
  if (!isRecord(value)) return null
  const malId = value.malId
  const kitsuId = value.kitsuId
  const anilistId = nonNegativeSafeInteger(value.anilistId)
  const episodes = canonicalReplayEpisodes(value.episodes)
  if (!nullableNonNegativeSafeInteger(malId) || anilistId == null ||
    !nullableNonNegativeSafeInteger(kitsuId) || !episodes) return null
  if (destination && typeof value.replace !== 'boolean') return null
  return {
    malId,
    anilistId,
    kitsuId,
    episodes,
    ...(destination ? { replace: value.replace } : {})
  }
}

/**
 * Validate and copy a replay snapshot into a deterministic JSON-only shape. The first
 * applicable relation wins at runtime, so rule-array order is intentionally preserved.
 * @param {unknown} value
 */
function canonicalRelationsReplaySnapshot (value) {
  if (!isRecord(value) || value.version !== RELATIONS_REPLAY_SNAPSHOT_VERSION ||
    !isRecord(value.rules) || !isRecord(value.titles)) return null

  const ruleKeys = Object.keys(value.rules)
  if (ruleKeys.length > MAX_REPLAY_RULE_SOURCES) return null
  const rules = {}
  let ruleCount = 0
  for (const rawKey of ruleKeys.sort((a, b) => Number(a) - Number(b))) {
    const key = canonicalRelationKey(rawKey)
    const list = value.rules[rawKey]
    if (!key || !Array.isArray(list) || list.length > MAX_REPLAY_RULES_PER_SOURCE) return null
    const copied = []
    for (const rawRule of list) {
      if (!isRecord(rawRule)) return null
      const source = canonicalReplayEndpoint(rawRule.source, false)
      const destination = canonicalReplayEndpoint(rawRule.destination, true)
      // A map key that does not repeat the source identity could replay a relationship on a
      // different show. Treat the whole snapshot as corrupt rather than quietly re-keying it.
      if (!source || !destination || String(source.anilistId) !== key) return null
      ruleCount++
      if (ruleCount > MAX_REPLAY_RULES) return null
      copied.push({ source, destination })
    }
    rules[key] = copied
  }

  const titleKeys = Object.keys(value.titles)
  if (titleKeys.length > MAX_REPLAY_TITLES) return null
  const titles = {}
  for (const rawKey of titleKeys.sort((a, b) => Number(a) - Number(b))) {
    const key = canonicalRelationKey(rawKey)
    const rawTitle = value.titles[rawKey]
    if (!key || typeof rawTitle !== 'string') return null
    const title = rawTitle.trim()
    if (!title || title.length > MAX_REPLAY_TITLE_LENGTH) return null
    titles[key] = title
  }
  return { version: RELATIONS_REPLAY_SNAPSHOT_VERSION, rules, titles }
}

/**
 * Convert the JSON-safe open-range encoding back to the parsed cache's runtime form.
 * @param {{ version: number, rules: Record<string, Array<{ source: any, destination: any }>>, titles: Record<string, string> }} snapshot
 */
function relationsCacheFromReplaySnapshot (snapshot) {
  const rules = {}
  for (const [key, list] of Object.entries(snapshot.rules)) {
    rules[key] = list.map((rule) => ({
      source: {
        ...rule.source,
        episodes: {
          ...rule.source.episodes,
          end: rule.source.episodes.isOpenEnded ? Number.POSITIVE_INFINITY : rule.source.episodes.end
        }
      },
      destination: {
        ...rule.destination,
        episodes: {
          ...rule.destination.episodes,
          end: rule.destination.episodes.isOpenEnded ? Number.POSITIVE_INFINITY : rule.destination.episodes.end
        }
      }
    }))
  }
  return { rules, titles: { ...snapshot.titles }, fetchedAt: Date.now() }
}

/**
 * Take a JSON-safe, deterministic copy of the currently active parsed relations cache.
 *
 * This deliberately does not call `ensureRelations()`: replay capture is explicit about
 * whether production data was loaded, and snapshotting itself must not fetch or touch
 * localStorage. `null` means there is no active parsed dataset to save yet.
 */
export function snapshotRelationsForReplay () {
  const r = relationsState()
  if (!r.cache) return null
  return canonicalRelationsReplaySnapshot({
    version: RELATIONS_REPLAY_SNAPSHOT_VERSION,
    rules: r.cache.rules,
    titles: r.cache.titles
  })
}

/**
 * Parse raw anime-relations text into the same canonical, JSON-safe graph used by a replay
 * artifact. This is intentionally pure: it does not consult the active cache, localStorage,
 * or the network.
 *
 * @param {unknown} text
 * @returns {{ version: number, rules: Record<string, Array<{ source: any, destination: any }>>, titles: Record<string, string> } | null}
 */
export function relationsReplaySnapshotFromText (text) {
  if (typeof text !== 'string') return null
  const parsed = parseRelationsText(text)
  return canonicalRelationsReplaySnapshot({
    version: RELATIONS_REPLAY_SNAPSHOT_VERSION,
    rules: parsed.rules,
    titles: parsed.titles
  })
}

/**
 * Return the exact successful network body that populated this process's active relation
 * cache. A localStorage hit or an installed replay snapshot returns null by design: neither
 * is proof of a fresh, traced source request.
 */
export function snapshotRelationsSourceTextForReplay () {
  const r = relationsState()
  return r.cache && typeof r.fetchedSourceText === 'string' ? r.fetchedSourceText : null
}

/**
 * Install a previously captured relations snapshot without reading localStorage or the
 * network. The installed data is pinned for this process until reset, so an old saved
 * snapshot cannot expire midway through an offline replay and silently refresh from today.
 *
 * @param {unknown} snapshot
 * @returns {{ ok: true, snapshot: { version: number, rules: Record<string, Array<{ source: any, destination: any }>>, titles: Record<string, string> } } | { ok: false, reason: 'relations_snapshot_invalid' }}
 */
export function installRelationsSnapshotForReplay (snapshot) {
  const canonical = canonicalRelationsReplaySnapshot(snapshot)
  if (!canonical) return { ok: false, reason: 'relations_snapshot_invalid' }
  const r = relationsState()
  r.cacheRevision++
  r.cache = relationsCacheFromReplaySnapshot(canonical)
  r.fetchPromise = null
  r.fetchedSourceText = null
  r.replayCacheInstalled = true
  // `canonical` and the cache have no shared nested objects, so a caller cannot mutate a
  // live replay after installation through the object it passed in or receives back.
  return { ok: true, snapshot: canonical }
}

function loadLocalCache () {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    // JSON turns a runtime Infinity endpoint into null. Rebuild through the same strict
    // replay codec so an old browser cache keeps its open ranges and malformed cached rules
    // cannot enter the matcher unchecked.
    const snapshot = canonicalRelationsReplaySnapshot({
      version: RELATIONS_REPLAY_SNAPSHOT_VERSION,
      rules: parsed?.rules,
      titles: parsed?.titles
    })
    if (!snapshot) return null
    const restored = relationsCacheFromReplaySnapshot(snapshot)
    restored.fetchedAt = Number.isFinite(parsed?.fetchedAt) ? parsed.fetchedAt : 0
    return restored
  } catch {
    return null
  }
}

function saveLocalCache (data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch (_) {}
}

/**
 * Ensure relations data is loaded (cached 12h).
 */
export async function ensureRelations () {
  const r = relationsState()
  if (r.cache && (r.replayCacheInstalled || Date.now() - r.cache.fetchedAt < CACHE_TTL_MS)) return r.cache
  const local = loadLocalCache()
  if (local && Date.now() - (local.fetchedAt || 0) < CACHE_TTL_MS) {
    r.cache = local
    r.fetchedSourceText = null
    r.replayCacheInstalled = false
    return r.cache
  }
  if (r.fetchPromise) return r.fetchPromise

  const startedAtRevision = r.cacheRevision
  // The old body belongs to the now-expired cache. Do not let a caller capture it while a
  // replacement request is in flight, then mistakenly bind the new graph to stale bytes.
  r.fetchedSourceText = null
  r.fetchPromise = (async () => {
    try {
      const res = await fetch(RELATIONS_URL, { cache: 'no-cache' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const text = await res.text()
      const parsed = parseRelationsText(text)
      const loaded = { ...parsed, fetchedAt: Date.now() }
      // An offline replay may be installed while this request is still in flight. Its saved
      // relation graph is the authority for that run; a late production response must never
      // overwrite it and make two adjacent replay rows see different rules.
      if (startedAtRevision !== r.cacheRevision) return r.cache || loaded
      r.cache = loaded
      r.fetchedSourceText = text
      r.replayCacheInstalled = false
      saveLocalCache(r.cache)
      debug(`relations loaded (${Object.keys(parsed.rules).length} sources)`)
      return r.cache
    } catch (e) {
      debug('fetch failed', e)
      if (startedAtRevision !== r.cacheRevision) {
        return r.cache || { rules: {}, titles: {}, fetchedAt: Date.now() }
      }
      if (local) {
        r.cache = local
        r.fetchedSourceText = null
        r.replayCacheInstalled = false
        return r.cache
      }
      r.cache = { rules: {}, titles: {}, fetchedAt: Date.now() }
      r.fetchedSourceText = null
      r.replayCacheInstalled = false
      return r.cache
    } finally {
      // Do not clear a newer request/installed replay's slot from this stale completion.
      if (startedAtRevision === r.cacheRevision) r.fetchPromise = null
    }
  })()

  return r.fetchPromise
}

/**
 * Map an episode through anime-relations if a rule applies.
 * @param {number} anilistId
 * @param {number} episodeNumber
 * @returns {Promise<null | { anilistId: number, episode: number, originalAnilistId: number, originalEpisode: number }>}
 */
export async function mapEpisode (anilistId, episodeNumber) {
  const data = await ensureRelations()
  const rules = data?.rules?.[String(anilistId)]
  if (!rules?.length) return null
  const ep = Number(episodeNumber)
  if (!Number.isFinite(ep)) return null

  for (const rule of rules) {
    const { source, destination } = rule
    if (ep < source.episodes.start || ep > source.episodes.end) continue
    const offset = ep - source.episodes.start
    // A destination written as `:1` is a single target episode, not an omitted/open range.
    // In that form anime-relations deliberately folds every covered source episode onto 1.
    // For a real range, preserve the offset but never spill beyond a finite destination.
    const destinationIsSingle = !destination.episodes.isOpenEnded &&
      destination.episodes.start === destination.episodes.end
    const mappedEpisode = destinationIsSingle
      ? destination.episodes.start
      : destination.episodes.start + offset
    if (mappedEpisode > destination.episodes.end) continue
    return {
      anilistId: destination.anilistId,
      episode: mappedEpisode,
      originalAnilistId: anilistId,
      originalEpisode: ep
    }
  }
  return null
}

/**
 * Find a source rule that maps onto (destAnilistId, destEpisode).
 * Used when Nyaa uses continuous / absolute episode numbers.
 * @param {number} destAnilistId
 * @param {number} destEpisode
 */
export async function findSourceMappingTo (destAnilistId, destEpisode) {
  const data = await ensureRelations()
  const destEp = Number(destEpisode)
  if (!Number.isFinite(destEp)) return null

  for (const [srcId, rules] of Object.entries(data?.rules || {})) {
    for (const rule of rules) {
      const { source, destination } = rule
      if (destination.anilistId !== destAnilistId) continue
      if (destEp < destination.episodes.start || destEp > destination.episodes.end) continue
      const destinationIsSingle = !destination.episodes.isOpenEnded &&
        destination.episodes.start === destination.episodes.end
      // A collapsed destination has multiple possible source episodes. Returning the first
      // one would falsely bless a release with a different episode number, so only reverse
      // a singleton source range where the inverse is unambiguous.
      if (destinationIsSingle && source.episodes.start !== source.episodes.end) continue
      const offset = destEp - destination.episodes.start
      const sourceEpisode = source.episodes.start + offset
      if (sourceEpisode > source.episodes.end) continue
      return {
        sourceAnilistId: Number(srcId),
        sourceEpisode,
        destAnilistId,
        destEpisode: destEp
      }
    }
  }
  return null
}
