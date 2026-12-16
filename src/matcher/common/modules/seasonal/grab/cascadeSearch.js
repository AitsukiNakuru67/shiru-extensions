/**
 * Multi-host cascade: Wave A (ID-addressed) and C (trackers) together → rank once.
 * The modal fans every host out in parallel; AutoGrab paces them and ranks what came back.
 * The extended sources (Tokyo Toshokan, TsukiHime, Torrentio) are no longer asked.
 */
import { SEASONAL } from '@/modules/bridge.js'
import { settings as appSettings } from '@/modules/settings.js'
import { fetchSeadexTorrents } from '@/modules/anime/seadex.js'
import { explicitEpisodeFromTitle, isReleaseExtraTitle } from '@/modules/anime/anitomyParse.js'
import { releaseLanguageLabel, detectReleaseLanguage, sourceBucketLanguageLabel, statedReleaseLanguage } from '@/modules/anime/releaseLanguage.js'
import { classifyNsfwMode, hostsFor, hostsInWave } from './nsfwHosts.js'
import { dmhyAvailable, fetchDmhy, mikanAvailable, fetchMikan, chineseWork, hasCjkNativeTitle } from './dmhyHost.js'
import { buildSearchQueries } from './searchQueries.js'
import { pickAcceptableRelease, hasAcceptableRelease } from './pick.js'
import { searchTargetOf } from './catalogAliases.js'
import { groupLadder } from './filters.js'
import { allowedSearchEpisodes, preferredSearchEpisode, relatedOf, serialFormat, serialPrequel } from './episodeMapping.js'
import { canonicalTitle } from './aliasOwnership.js'
import { collectDeadTorrentHashes } from './hashRematch.js'
import { fansubGroupsForShow, isFansubGroup } from './fansubTier.js'
import { buildLanguageFallbackQueries, buildSequelRunFallbackQueries } from './baselineOrSearch.js'
import { parentSearchStems } from './titleNormalize.js'
import { torrentSizeFromSeadexFiles } from './curatedSize.js'
import { usenetDownloadReady } from './usenetReady.js'
import { hashIndexers, indexerApiKey, indexerHashRows, INDEXER_DAILY_LIMIT, userIndexers, NEWZNAB_HOST } from './usenetIndexers.js'
import { mergeByHash, mergeSeeders } from './mergeByHash.js'
import { animetoshoTorznabRequest } from './nyaaCache.js'
import { releaseIndexSearch, prefetchReleaseIndex } from './releaseIndexSearch.js'
import Debug from 'debug'

export { mergeByHash, mergeSeeders }

const debug = Debug('ui:seasonal:cascade')

/** Unpaced interactive search cap; background AutoGrab uses two paced workers. */
const NYAA_BREADTH_CONCURRENCY = 8

/**
 * Don't start a seeder-sorted escalation with less than this left on the host clock.
 * Measured, the HTML listing takes 4.6–7.2s where the same query over RSS takes under a
 * second — it is a rendered page, not a feed.
 */
const NYAA_TOP_MIN_BUDGET_MS = 5000

/**
 * How long phase 1 may wait for the fast hosts before reporting what it has.
 *
 * They normally answer in 50–450ms, so this never fires on a healthy search. It exists
 * for the case where one of them hangs: KINO had SeaDex at 16ms and AnimeTosho at 302ms
 * while Torrentio ran to its full 5s budget, and phase 1 reported at 5094ms — five
 * seconds of empty screen with 75 usable rows already in memory. A straggler is not
 * dropped; it keeps running and its rows land with phase 2.
 */
const PHASE_ONE_MAX_MS = 1200

/**
 * Run `fn` over `list` with at most `limit` in flight. Order of completion does not
 * matter here — every result is merged into the same pool.
 * @template T
 * @param {T[]} list
 * @param {number} limit
 * @param {(item: T) => Promise<any>} fn
 * @param {number} [gapMs] Minimum interval between request starts across the pool.
 * @param {PacingClock} [pacing] The clock the gap is kept on (the wall clock unless a strict
 *   benchmark cascade was handed another, `cascadeSearch` `opts.pacing`).
 */
export async function runPooled (list, limit, fn, gapMs = 0, pacing = WALL_PACING) {
  let cursor = 0
  let lastStart = 0
  let startQueue = Promise.resolve()
  const paceStart = () => {
    const slot = startQueue.then(async () => {
      // Pace request starts, not response completions. Two slow responses may
      // overlap without turning the configured gap into a burst of requests.
      while (pacing.now() < lastStart + gapMs) await pacing.sleep(lastStart + gapMs - pacing.now())
      lastStart = pacing.now()
    })
    startQueue = slot
    return slot
  }
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (cursor < list.length) {
      const item = list[cursor++]
      if (gapMs > 0) await paceStart()
      await fn(item)
    }
  })
  await Promise.all(workers)
}

/**
 * Base budget for hosts that issue a *single* request.
 *
 * Deliberately short, and not a latency target: SeaDex and Torrentio normally answer fast,
 * so five seconds bounds a dead host. AnimeTosho has a separate 15-second floor below: its
 * public feed can take longer under load even though it is one logical host operation.
 */
export const DEFAULT_HOST_TIMEOUT_MS = 5000

/** AnimeTosho's public feed gets the same bounded headroom as the Nyaa ladder. */
export const ANIMETOSHO_HOST_TIMEOUT_MS = 15000

/**
 * Budget for hosts that run a query *ladder* rather than a single request.
 *
 * The two shapes are not comparable and one number cannot serve both. SeaDex, AnimeTosho
 * and Torrentio each answer in 50–450ms, so 5s is already ten times more than they need —
 * for them the timeout only exists to bound a hang, and raising it would just make a dead
 * host hang longer. Nyaa issues 4–8 requests per search, and measured across 12 shows
 * (twice) the whole ladder runs 2.5–4s for two thirds of them and 6–10s for the rest,
 * driven by how many title phrases the OR query carries.
 *
 * At 5s that meant the hardest shows — the ones with the most spellings to try, which is
 * to say the ones that need the search most — were cut off mid-ladder every time. This
 * covers the measured p90 with headroom. It is not a licence to be slow: the median
 * search still finishes in well under half of it, and anything that does overrun now
 * keeps its partial rows instead of returning empty.
 *
 * Raised to 15s once the saturation escalation landed: a query that hits the 75-row cap
 * is re-read over the HTML listing, which is 5–10× slower than the feed, so a show with
 * two saturated specs needs ~7s of escalation on top of a ~2.5s ladder. At 10s those
 * searches were cutting the escalation off exactly when it had the most to add.
 */
export const LADDER_HOST_TIMEOUT_MS = 15000

/** Hosts whose "one fetch" is really a serial ladder of queries. */
const LADDER_HOSTS = new Set(['nyaa', 'sukebei'])

/**
 * Per-host circuit breaker.
 *
 * A host that is down still costs its full budget on every search, and because the modal
 * waits for all of them that cost is the floor for the whole search. Measured across 11
 * shows while Torrentio was degraded: the Nyaa ladder finished in 1.5–3.5s and every
 * single search still took ~5050ms, because Torrentio sat on its 5s budget every time.
 *
 * So after a few consecutive timeouts a host is skipped rather than waited on, and
 * re-tested once the cooldown lapses. Skipping is reported in `debug.hostsSkipped` so the
 * UI can say the source was left out rather than silently returning less.
 */
const HOST_BREAKER = new Map()
const HOST_BREAKER_THRESHOLD = 3
const HOST_BREAKER_COOLDOWN_MS = 3 * 60 * 1000

/** @param {string} host */
function hostIsTripped (host) {
  const s = HOST_BREAKER.get(host)
  if (!s || s.failures < HOST_BREAKER_THRESHOLD) return false
  if (Date.now() - s.trippedAt >= HOST_BREAKER_COOLDOWN_MS) {
    // Cooldown lapsed — let one search through to find out if it recovered.
    s.failures = 0
    return false
  }
  return true
}

/** @param {string} host @param {boolean} timedOut */
function noteHostResult (host, timedOut) {
  const s = HOST_BREAKER.get(host) || { failures: 0, trippedAt: 0 }
  if (!timedOut) {
    if (s.failures) debug(`${host} responded again — breaker reset`)
    s.failures = 0
  } else {
    s.failures++
    if (s.failures === HOST_BREAKER_THRESHOLD) {
      s.trippedAt = Date.now()
      console.warn(`[cascade] ${host} timed out ${s.failures}× — skipping it for ${HOST_BREAKER_COOLDOWN_MS / 60000}min`)
    }
  }
  HOST_BREAKER.set(host, s)
}

/** Test seam — a breaker that survives between tests makes them order-dependent. */
export function resetHostBreakers () { HOST_BREAKER.clear() }

/** Test seam: is this host currently being skipped? */
export function hostIsTrippedForTest (host) { return hostIsTripped(host) }

/**
 * @param {import('./nsfwHosts.js').HostId | string} host
 * @param {number} baseTimeoutMs
 */
function hostBudget (host, baseTimeoutMs) {
  const hostId = String(host)
  if (hostId === 'animetosho') return Math.max(baseTimeoutMs, ANIMETOSHO_HOST_TIMEOUT_MS)
  if (!LADDER_HOSTS.has(hostId)) return baseTimeoutMs
  // Never shrink an explicitly raised budget (the retry path passes a longer one).
  return Math.max(baseTimeoutMs, LADDER_HOST_TIMEOUT_MS)
}
/** Test seam: expose the effective per-host budget without waiting for a real timeout. */
export function hostBudgetForTest (host, baseTimeoutMs) { return hostBudget(host, baseTimeoutMs) }
/** Selftest seam: one host's fetch exactly as a cascade wave runs it (route order, fallbacks). */
export function fetchHostForTest (host, target, ctx = {}) { return fetchHost(host, target, ctx) }
export function nyaaHealthForTest () { return createNyaaHealth() }
export function settleNyaaSearchesForTest (health, maxMs) { return settleNyaaSearches(health, maxMs) }
/** Longer wait when the user retries after timeouts. */
export const LONG_HOST_TIMEOUT_MS = 15000
/** Gap between serial API calls during automatic AutoGrab polls (ms). */
export const SERIAL_REQUEST_GAP_MS = 600

export { collectDeadTorrentHashes } from './hashRematch.js'

function sleep (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * The clock request pacing (the serial start gaps below) waits on.
 * @typedef {{ now: () => number, sleep: (ms: number) => Promise<void> }} PacingClock
 */

/** The wall clock: what the app, and every live benchmark probe, paces on. */
const WALL_PACING = Object.freeze({ now: () => Date.now(), sleep })

/**
 * A strict benchmark cascade's own pacing clock (`cascadeSearch` `opts.pacing`, answer-driven
 * only). The strict report's offline re-execution hands it a virtual one
 * (scripts/strict-replay.mjs `createReplayPacingClock`): every answer comes from the row's
 * recording, so a start gap there only costs wall time. The requests still start in the same
 * order, at the same paced points; only the waiting between them is gone.
 * @param {any} value
 * @returns {value is PacingClock}
 */
function isPacingClock (value) {
  return !!value && typeof value.now === 'function' && typeof value.sleep === 'function'
}

/** The pacing clock of a host context: its cascade's own one, else the wall clock. @param {any} ctx @returns {PacingClock} */
function pacingOf (ctx) {
  return isPacingClock(ctx?.pacing) ? ctx.pacing : WALL_PACING
}

/**
 * @param {Promise<T>} promise
 * @param {number} ms
 * @param {string} host
 * @returns {Promise<T>}
 * @template T
 */
function withHostTimeout (promise, ms, host) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`${host} timed out after ${ms}ms`)
      err.code = 'HOST_TIMEOUT'
      err.host = host
      err.timeoutMs = ms
      reject(err)
    }, ms)
    timer.unref?.()
    promise.then(
      (v) => { clearTimeout(timer); resolve(v) },
      (e) => { clearTimeout(timer); reject(e) }
    )
  })
}

/**
 * @param {import('./nsfwHosts.js').HostId | string} host
 * @param {(partial: import('./types.js').NyaaItem[], deadlineAt: number) => Promise<import('./types.js').NyaaItem[]>} fn
 * @param {number} baseTimeoutMs
 */
export async function timedFetchHost (host, fn, baseTimeoutMs, { answerDriven = false } = {}) {
  if (answerDriven) return answerDrivenFetchHost(host, fn)
  const timeoutMs = hostBudget(host, baseTimeoutMs)
  const started = Date.now()
  // Hosts that run a query *ladder* (Nyaa) have usable rows in hand long before the
  // ladder finishes. Throwing those away on timeout is a pure loss — the requests were
  // already paid for, and the alternative is showing the user nothing from that host.
  // The sink lets a slow host keep whatever it had when the clock ran out.
  /** @type {import('./types.js').NyaaItem[]} */
  const partial = []
  // Handed to the fetcher so an optional, expensive sub-request can check whether it has
  // time to finish rather than starting and being abandoned mid-flight.
  const deadlineAt = started + timeoutMs
  try {
    const items = await withHostTimeout(fn(partial, deadlineAt), timeoutMs, host)
    const ms = Date.now() - started
    noteHostResult(host, false)
    console.log(`[cascade] ${host} ${ms}ms → ${items.length} item${items.length === 1 ? '' : 's'}`)
    return { host, ok: true, timedOut: false, count: items.length, items, ms }
  } catch (e) {
    const ms = Date.now() - started
    const timedOut = e?.code === 'HOST_TIMEOUT' || e?.code === 'HOST_DEADLINE_ABORTED'
    noteHostResult(host, timedOut)
    const salvaged = timedOut ? partial.slice() : []
    console.warn(
      `[cascade] ${host} ${timedOut ? 'TIMEOUT' : 'failed'} after ${ms}ms` +
      `${salvaged.length ? ` — kept ${salvaged.length} partial item(s)` : ''}`,
      e?.message || e
    )
    debug(`${host} failed`, e)
    return {
      host,
      ok: salvaged.length > 0,
      timedOut,
      count: salvaged.length,
      items: salvaged,
      error: e?.message || String(e),
      ms
    }
  }
}

/**
 * `timedFetchHost` for an answer-driven cascade (`cascadeSearch(..., { answerDriven: true })`,
 * the strict benchmark only). No host budget, no `withHostTimeout`, no deadline handed to the
 * fetcher, no partial salvage and no breaker bookkeeping: the host's ladder runs to completion
 * as its answers dictate, and its transport owns every timeout (retrying until served). The
 * result has the shape `timedFetchHost` returns, so the waves record it unchanged.
 *
 * @param {import('./nsfwHosts.js').HostId | string} host
 * @param {(partial: import('./types.js').NyaaItem[], deadlineAt: number | undefined) => Promise<import('./types.js').NyaaItem[]>} fn
 */
async function answerDrivenFetchHost (host, fn) {
  const started = Date.now()
  try {
    const items = await fn(undefined, undefined)
    const ms = Date.now() - started
    console.log(`[cascade] ${host} ${ms}ms → ${items.length} item${items.length === 1 ? '' : 's'} (answer-driven)`)
    return { host, ok: true, timedOut: false, count: items.length, items, ms }
  } catch (e) {
    const ms = Date.now() - started
    console.warn(`[cascade] ${host} failed after ${ms}ms (answer-driven)`, e?.message || e)
    debug(`${host} failed`, e)
    return { host, ok: false, timedOut: false, count: 0, items: [], error: e?.message || String(e), ms }
  }
}

/**
 * Failed nyaa searches of one cascade.
 *
 * nyaa.si alone answers a nyaa search (there is no mirror fallback), and the Electron client
 * already retried a failing one with backoff before it reports `{ ok: false }`. A search that
 * still failed leaves the pool without rows nyaa would have returned. No source outage holds the
 * pick back (owner, 2026-11-01: "dont wait on any source just note the outage and return 0"): the
 * failed search counts as no rows, its ladder asks nyaa nothing more, the cascade picks from what
 * the other hosts answered, and the failures ride on the result (`nyaaFailures`, `sourceOutages`)
 * for the modal's notice and AutoGrab's log. A nyaa torrent is still taken only once nyaa confirms
 * it exists (nyaaExistence.js), which fails closed.
 *
 * Not failures, as before: a search the ladder never sent because its host deadline had passed,
 * one whose only failed attempt was cut short by that deadline (both `host_deadline_aborted`,
 * nyaaRetry.js), and an answer that arrived after the deadline. That is the ladder's own budget
 * running out (its later queries go unasked the same way), not nyaa failing.
 *
 * `pending` holds the searches still open. A ladder host can time out with one in flight; the
 * cascade waits for those to settle (`settleNyaaSearches`) before it decides, so a search
 * that fails just after its host's budget still counts.
 *
 * @returns {{ failures: Array<{ host: string, role: string, q?: string, error: string }>, pending: Set<Promise<void>> }}
 */
function createNyaaHealth () {
  return { failures: [], pending: new Set() }
}

/** Longest wait for open nyaa searches once their host's budget is spent (each is bounded by its own timeout). */
const NYAA_SETTLE_MAX_MS = 20_000

/**
 * @param {any} ctx
 * @param {{ host: string, role: string, q?: string, error: string }} failure
 */
function noteNyaaFailure (ctx, failure) {
  if (Array.isArray(ctx?.nyaaHealth?.failures)) ctx.nyaaHealth.failures.push(failure)
}

/**
 * Wait for the cascade's open nyaa searches. One still open after `maxMs` never answered
 * and counts as failed.
 * @param {ReturnType<typeof createNyaaHealth>} health
 * @param {number} [maxMs]
 */
async function settleNyaaSearches (health, maxMs = NYAA_SETTLE_MAX_MS) {
  if (!health?.pending?.size) return
  const open = [...health.pending]
  let timer
  const settled = await Promise.race([
    Promise.allSettled(open).then(() => true),
    new Promise((resolve) => { timer = setTimeout(() => resolve(false), maxMs) })
  ])
  clearTimeout(timer)
  if (!settled) {
    for (const p of open) {
      if (health.pending.has(p)) health.failures.push({ host: 'nyaa', role: 'unsettled', error: `no answer within ${maxMs}ms of the host deadline` })
    }
  }
}

/**
 * Whether a nyaa search of this cascade has failed after its retries: no ladder sends another.
 * @param {any} ctx
 */
function nyaaFailed (ctx) {
  return Number(ctx?.nyaaHealth?.failures?.length) > 0
}

/**
 * One nyaa search through the IPC surface, recorded in the cascade's nyaa health.
 *
 * @param {any} ctx cascade host context (`nyaaHealth` optional)
 * @param {'searchNyaa' | 'searchNyaaTop'} method
 * @param {string} q
 * @param {any} opts
 * @param {string} role
 * @param {() => boolean} deadlineExpired
 * @returns {Promise<import('./types.js').NyaaItem[] | null>} rows, or null when the search failed
 *   (after the client's retries), was not sent, or answered after the deadline
 */
async function askNyaa (ctx, method, q, opts, role, deadlineExpired) {
  const health = ctx?.nyaaHealth
  const host = String(opts?.domain || '').includes('sukebei') ? 'sukebei' : 'nyaa'
  /** @type {any} */
  let answer
  const work = (async () => {
    try {
      answer = await SEASONAL[method](q, opts)
    } catch (e) {
      answer = { ok: false, error: e?.message || String(e) }
    }
    if (!Array.isArray(answer) && answer?.ok === false) {
      const error = String(answer.error || `${method} failed`)
      debug(`${method} failed`, role, error)
      // The ladder's own budget, not nyaa: sent past the host deadline, or only ever cut short
      // by it (nyaaRetry.js), or aborted when the whole cascade's budget ended (the strict
      // benchmark transport's `cascade_deadline_aborted`).
      if (!/^(?:host|cascade)_deadline_aborted\b/.test(error)) noteNyaaFailure(ctx, { host, role, q, error })
    }
  })()
  health?.pending?.add(work)
  try {
    await work
  } finally {
    health?.pending?.delete(work)
  }
  if (!Array.isArray(answer) && answer?.ok === false) return null
  if (deadlineExpired()) return null
  return Array.isArray(answer) ? answer : (answer?.items || [])
}

/**
 * Tag every non-English row so the UI can fold it into its own labelled section.
 *
 * Primary Nyaa search stays English (`1_2`). Non-English / RAW arrives via (1) Nyaa
 * `1_0` language fallback and (2) ID-addressed hosts, which return whatever exists,
 * including Italian or Polish. Those rows must never be mistaken for English.
 *
 * @param {import('./types.js').NyaaItem[]} list
 * @param {{ target?: any }} [opts] the cascade's target; a SeaDex row is read by `seadexNativeTitleOnly` only for a show not airing
 */
export function tagForeignReleases (list, { target } = {}) {
  // An airing show keeps the order it had (coordinator 2026-11-10: "Airing shows must not move"): the SeaDex reading below is for shows
  // that are not airing.
  const seadexEnglish = target?.airing !== true
  return (list || []).map((it) => {
    if (seadexEnglish && seadexNativeTitleOnly(it)) {
      if (!it.fallbackLanguage) return it
      const { fallbackLanguage, languageLabel, ...english } = it
      return english
    }
    if (it.fallbackLanguage) return it
    // null means English or untagged; a RAW is not English either, so it is tagged too.
    const lang = detectReleaseLanguage(it.title)
    if (!lang) return it
    return { ...it, fallbackLanguage: true, languageLabel: releaseLanguageLabel(it.title) }
  })
}

/** Han, kana and Hangul runs: a title's script, as `withoutNativeScript` removes it. */
const NATIVE_SCRIPT_RX = /[぀-ヿ㐀-䶿一-鿿豈-﫿ｦ-ﾟ가-힯]+/g
/** Chinese subtitle words in Han (releaseLanguage.js `CJK_SUB_TOKEN_RX`'s Han forms): a subtitle claim, not a title. */
const CHINESE_SUB_WORD_RX = /简体|繁体|简繁|繁簡|简中|繁中|中文|字幕/

/**
 * Whether a SeaDex-listed row reads as foreign only for the show's native title in its name. English remuxes SeaDex lists often
 * carry the Japanese title beside the English one (`[Kawatare] Takopi's Original Sin (2025) - S01 (BD 1080p HEVC x265
 * FLAC 2.0) | Takopii no Genzai | タコピーの原罪`): that script names the show, it says nothing of the subtitles (owner C4: fold only on
 * evidence of no English subtitles). Build 275bddf2: Takopi's SeaDex-best Kawatare pack, Yuki Yuna's PMR Season 2 and Reborn's Mehul
 * remux were tagged Japanese and never reached the English pass (coordinator 2026-11-10 item 3, "Last used > Curated Best > Best").
 * A stated language still folds the row: a Nyaa category other than English, or a language the title names once the script is gone.
 * A merge's `languageStated` is not read: with no category it rests on the same title, kana included (`statedReleaseLanguage`).
 * @param {any} it
 */
export function seadexNativeTitleOnly (it) {
  if (!(it?.seadex === true || it?.seadexBest === true || it?.host === 'seadex')) return false
  const category = String(it.category || '')
  if (category && category !== '1_2') return false
  const title = String(it.title || '')
  // Chinese subtitle words are written in the script itself (`简繁内封`): those are a claim, read before the script goes.
  if (CHINESE_SUB_WORD_RX.test(title)) return false
  // The script stands only in the ` | `-separated alternate titles after a Latin main name, the way English remux groups list a show's
  // names (`… (BD Remux 1080p) | Lupin the Third | ルパン三世`). SeaDex states nothing of subtitles, and lists raw encodes too, named with the
  // script up front or beside ` / ` (replay of 901eaf73: `[Raws-Maji] Clannad Movie / 劇場版 クラナド`, `[Kuraze] 紅狼 / Hon Ran (Crimson Wolf)`,
  // `Shinkon Gattai Godannar!! - 神魂合体ゴーダンナー!!`): those stay folded.
  const parts = title.split(/\s+\|\s+/)
  const script = new RegExp(NATIVE_SCRIPT_RX.source)
  if (parts.length < 2 || script.test(parts[0])) return false
  const latin = title.replace(NATIVE_SCRIPT_RX, ' ')
  if (latin === title) return false
  return !detectReleaseLanguage(latin) && !statedReleaseLanguage(latin, { category })
}

/**
 * Tag rows that arrived through a non-English *source bucket* — Nyaa's all-anime `1_0`
 * fallback — where the bucket alone used to decide.
 *
 * The bucket is a search scope, not a property of the release: the `1_0` fallback returns
 * English-translated rows the `1_2` ladder missed, and those must compete as English rather
 * than lose to an unseeded raw (Comic Party Revolution, Bakuten Shoot Beyblade 2002). Each
 * row is judged on Nyaa's own category where the feed states it (`1_2` English, anything else
 * not), and only without one on explicit in-title English evidence or a known English fansub
 * group (see `sourceBucketLanguageLabel`). A title naming another language stays foreign —
 * in `1_2` only when it names nothing English beside it (English in a sub list, a multi-sub
 * pack), the reading the `1_2` ladder's own rows get.
 *
 * A tag that rests on the row's own classification — a known Nyaa category other than `1_2`
 * or a language named in the title — also carries
 * `languageStated`, so `mergeByHash` can tell it from the bare bucket guess (unknown category,
 * no evidence either way) and never let a duplicate's English marker overturn it.
 *
 * @param {import('./types.js').NyaaItem[]} list
 */
export function tagSourceBucket (list) {
  return (list || []).map((it) => {
    if (it.fallbackLanguage) return it
    const category = String(/** @type {any} */ (it).category || '')
    const label = sourceBucketLanguageLabel(it.title, {
      category,
      isEnglishGroup: isFansubGroup
    })
    if (!label) return it
    const stated = (!!category && category !== '1_2') || !!statedReleaseLanguage(it.title, { category })
    return { ...it, fallbackLanguage: true, languageLabel: label, ...(stated ? { languageStated: true } : {}) }
  })
}

/**
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} seasonalSettings
 */
function mediaStub (target) {
  return {
    id: target.anilistId,
    isAdult: !!target.mediaIsAdult,
    genres: target.mediaGenres || []
  }
}

/**
 * nyaa's fresh window (owner rule F1): an episode aired within it is fresh, anything older takes Anime Tosho NEW (and SeaDex) as
 * its primary source. Since 2026-11-01 no failed source holds a pick back in either case; the trace still dates the episode
 * (`debug.pastNyaaFreshWindow`).
 */
export const NYAA_FRESH_WINDOW_MS = 48 * 60 * 60 * 1000

/** @param {unknown} value an epoch (ms or s) or a date string */
function instantMs (value) {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? (value < 1e11 ? value * 1000 : value) : null
  const ms = Date.parse(String(value))
  return Number.isFinite(ms) ? ms : null
}

/**
 * Whether the target episode is past nyaa's fresh window (`NYAA_FRESH_WINDOW_MS`): it aired (AniList's
 * broadcast instant, else ani.zip's air date) at least that long ago, or nothing dates it and the show is
 * known not to be airing. An undated episode of an airing (or just finished) show, or of a target that does
 * not say, stays fresh: nyaa keeps its veto.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {number} [now]
 */
export function pastNyaaFreshWindow (target, now = Date.now()) {
  const aired = instantMs(target?.airedAt) ?? instantMs(target?.episodeAirDate)
  if (aired != null) return now - aired >= NYAA_FRESH_WINDOW_MS
  return target?.airing === false
}

/**
 * The extended wave's record in the cascade trace. No extended source is asked any more; the
 * strict benchmark report still requires the field, so it states that the wave did not apply.
 */
const NO_EXTENDED_WAVE = Object.freeze({ policy: 'english_primary_final_picker_v1', applicable: false,
  primaryEnglishCount: null, pickable: null, reason: 'no_extended_hosts', candidate: null })

/**
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} seasonalSettings
 * @param {{
 *   ledger?: { isSeenHash?: Function, isClaimed?: Function },
 *   debug?: boolean,
 *   modal?: boolean,
 *   hostTimeoutMs?: number,
 *   extendedOnly?: boolean,
 *   retryHosts?: string[],
 *   serial?: boolean,
 *   requestGapMs?: number,
 *   answerDriven?: boolean,
 *   pacing?: PacingClock,
 *   now?: number
 * }} [opts]  `modal: true` fetches hosts in parallel.
 *   `answerDriven: true` (strict benchmark only; ignored by the modal) makes the AutoGrab
 *   pool a function of the hosts' answers alone: no host budget, deadline or partial salvage
 *   decides which requests are sent or which answers are used, no NyaaCacheV2 fallback is
 *   asked, no breaker state is kept, and a paced breadth pass merges in query order rather
 *   than completion order. Its transport is expected to retry every request until served.
 *   `pacing` (answer-driven only, ignored otherwise): the clock the serial start gaps are kept
 *   on instead of the wall clock. The gaps themselves (and so concurrency) are unchanged.
 *   `extendedOnly` (modal only) = top-up pass: only the hosts `retryHosts` names (the ones
 *   that timed out first time round), with the caller's longer budget.
 *   `serial: true` (automatic polls) preserves per-host query pacing while overlapping
 *   at most two independent hosts in each wave.
 *   `now` (tests): the clock nyaa's fresh window is read against (`pastNyaaFreshWindow`).
 */
export async function cascadeSearch (target, seasonalSettings, opts = {}) {
  // The searches, and the ladder's stop, never read a catalog alias: the target without them (`searchTargetOf`).
  target = searchTargetOf(target)
  // The release index is asked first and never waited on: its answer joins the pool if it arrives in time (releaseIndexClient.js).
  if (!opts.extendedOnly) prefetchReleaseIndex(target)
  const globalSettings = appSettings.value || {}
  const usenet = seasonalSettings.usenet || globalSettings.usenet || {}
  const preferDelivery = usenet.preferDelivery || 'auto'
  const modal = !!opts.modal
  // One pool for both pickers (owner, 2026-10-31): Newznab is asked whenever Usenet is enabled. The modal lists what it
  // returns in its own section; AutoGrab's picker passes over an NZB no download client can take (`usenetDownloadReady`,
  // pick.js). Default `enabled: false` keeps them out for everyone who never opted in.
  const usenetOn = !!usenet.enabled
  const extendedOnly = !!opts.extendedOnly
  const answerDriven = !modal && opts.answerDriven === true
  // Only answer-driven runs pass a fourth argument; every other call is exactly as before.
  const hostTiming = answerDriven ? [{ answerDriven: true }] : []
  // Only an answer-driven run may pace on its own clock; every other run paces on the wall clock.
  const pacing = answerDriven && isPacingClock(opts.pacing) ? opts.pacing : null
  // Automatic polls retain paced queries and bounded host concurrency.
  const serial = !modal && !!opts.serial
  const requestGapMs = serial
    ? Math.max(0, Number(opts.requestGapMs) || SERIAL_REQUEST_GAP_MS)
    : 0
  const hostTimeoutMs = Math.max(
    1000,
    Number(opts.hostTimeoutMs) || Number(seasonalSettings.hostTimeoutMs) || DEFAULT_HOST_TIMEOUT_MS
  )

  const nsfwMode = classifyNsfwMode(mediaStub(target), { adult: globalSettings.adult || 'none' })
  if (nsfwMode == null) {
    return {
      ok: false,
      reason: /** @type {const} */ ('adult_blocked'),
      items: [],
      debug: {
        nsfwMode: null,
        hostsScheduled: [],
        hostsSkipped: [{ host: 'all', reason: 'adult_blocked' }],
        waves: [],
        timedOutHosts: [],
        timings: [],
        hostTimeoutMs
      }
    }
  }

  const { hosts, skipped } = hostsFor({
    nsfwMode,
    anilistId: target.anilistId,
    anidbAid: target.anidbAid,
    anidbEid: target.anidbEid,
    usenetOn,
    amenzbKey: usenet.amenzbApiKey || '',
    aninzbOn: usenet.aninzb !== false,
    newznabIndexers: userIndexers(usenet).length,
    // Chinese-language works only (dmhyHost.js chineseWork, decision #380).
    dmhyOn: dmhyAvailable() && chineseWork(target),
    mikanOn: mikanAvailable() && chineseWork(target)
  })

  /** @type {import('./types.js').NyaaItem[]} */
  let items = []
  /** @type {any[]} */
  const waves = []
  /** @type {{ host: string, ms: number, ok: boolean, timedOut?: boolean, count: number }[]} */
  const timings = []
  /** @type {string[]} */
  const timedOutHosts = []
  const ladder = groupLadder(target, seasonalSettings)
  const ep = preferredSearchEpisode(target) || target.nextEpisode
  /** @type {Array<{ q: string, role: string, count: number }>} */
  const queryHitLog = []
  const nyaaHealth = createNyaaHealth()
  // An answer-driven run waits for its open nyaa searches without a clock of its own: whether
  // one counts as failed depends on its answer, never on when it came (R3).
  const settleNyaa = () => answerDriven
    ? Promise.allSettled([...nyaaHealth.pending]).then(() => {})
    : settleNyaaSearches(nyaaHealth)
  const hostCtx = {
    // The modal's list asks the franchise-pack query too (baselineOrSearch.js `or_pack_franchise`); AutoGrab never does.
    modal,
    nsfwMode,
    usenet,
    ep,
    seasonalSettings,
    hostTimeoutMs,
    // Merge every OR query before ranking; expand to fallback queries only on a miss.
    mergeAllQueries: true,
    // Both pickers request the second ordering for saturated query results: one pool, two rankers.
    listAll: true,
    // Failed nyaa searches (`createNyaaHealth`): AutoGrab picks nothing while one stands, and
    // no mirror answers one (neither the app nor the strict benchmark asks NyaaCacheV2). In an
    // answer-driven run a failed search is one its transport could not get served; the row is
    // deferred, never decided.
    nyaaHealth,
    ...(answerDriven ? { answerDriven: true } : {}),
    // AutoGrab wants the best release, not the first acceptable one — so its ladder runs
    // to completion as well, and only the ranking decides.
    pickBest: !modal,
    queryHitLog,
    serial,
    requestGapMs,
    ...(pacing ? { pacing } : {}),
    // Answer-driven: the picker's curated-size reads start no timer of their own (curatedSize.js).
    ledger: answerDriven ? { ...(opts.ledger || {}), answerDriven: true } : (opts.ledger || {})
  }

  const recordWave = (wave, v) => {
    timings.push({
      host: v.host,
      ms: v.ms ?? 0,
      ok: !!v.ok,
      timedOut: !!v.timedOut,
      count: v.count || 0
    })
    if (v.timedOut) timedOutHosts.push(v.host)
    waves.push({
      wave,
      host: v.host,
      ok: v.ok,
      timedOut: !!v.timedOut,
      count: v.count,
      error: v.error,
      ms: v.ms
    })
    items = mergeByHash(
      items,
      (v.items || []).map((it) => (it.host ? it : { ...it, host: v.host }))
    )
  }
  // The sources that did not answer this search (an error or a timeout with nothing kept; nyaa's failed searches): each counts as
  // no rows and none holds the pick back (owner, 2026-11-01). The outage is noted where the user sees it: the modal's notice, the
  // grab event (`sourceOutages`) and AutoGrab's log.
  const sourceOutages = () => {
    /** @type {Map<string, { host: string, error: string, timedOut: boolean }>} */
    const byHost = new Map()
    for (const w of waves) {
      if (w.ok || !w.host || byHost.has(w.host)) continue
      byHost.set(w.host, { host: w.host, error: String(w.error || (w.timedOut ? 'timed out' : 'failed')).slice(0, 200), timedOut: !!w.timedOut })
    }
    if (nyaaHealth.failures.length && !byHost.has('nyaa')) {
      byHost.set('nyaa', { host: 'nyaa', error: String(nyaaHealth.failures[0].error || 'failed').slice(0, 200), timedOut: false })
    }
    return [...byHost.values()]
  }

  // Modal UI: hit every host in parallel.
  // Usenet indexers are in `hosts` only when the user configured them, and the modal has
  // its own section for what they return, so they fan out here like any other host. They
  // used to be excluded, which left that section fed only by the NZB variants that ride
  // along on AnimeTosho rows — never by ameNZB or aninzb themselves.
  if (modal) {
    // Extended search is a *top-up*, not a redo. The first search already exhausted the
    // hosts and the whole Nyaa ladder; asking them again costs seconds and returns the same
    // rows, because nothing about the index changed in the ten seconds since. What is worth
    // asking again is the hosts that timed out, which answered nothing and might now. The
    // caller keeps its existing results and merges these in.
    const retryHosts = new Set((opts.retryHosts || []).filter(Boolean))
    const modalHosts = (extendedOnly
      ? hosts.filter((h) => retryHosts.has(h))
      // A host the breaker has tripped is skipped rather than waited on — otherwise a
      // dead source sets the floor for every search. An explicit extended search still
      // asks it, since that is the user deliberately choosing to wait.
      : hosts.filter((h) => !hostIsTripped(h)))
    for (const h of hosts) {
      if (!extendedOnly && hostIsTripped(h)) skipped.push({ host: h, reason: 'not_responding' })
    }
    const waveLabel = extendedOnly ? 'extended top-up' : 'modal'
    console.log(`[cascade] ${waveLabel} search timeout=${hostTimeoutMs}ms hosts=${modalHosts.join(',') || '(none)'}`)

    // Two phases, because the hosts are two different animals. SeaDex and AnimeTosho
    // each answer in 50–450ms; the Nyaa ladder measured 2.5–10s. Waiting on the
    // slow one before showing anything means every search feels like its worst host, even
    // though most of the good rows were ready almost immediately.
    //
    // `onPhase` is optional — without it this collapses back to a single await and behaves
    // exactly as before, so AutoGrab and the audit harness are unaffected.
    const onPhase = typeof opts.onPhase === 'function' ? opts.onPhase : null
    const fastHosts = modalHosts.filter((h) => !LADDER_HOSTS.has(h))
    const slowHosts = modalHosts.filter((h) => LADDER_HOSTS.has(h))

    const launch = (host) => timedFetchHost(
      host,
      (partial, deadlineAt) => fetchHost(host, target, { ...hostCtx, partial, deadlineAt }),
      hostTimeoutMs
    )
    // Each host records itself the moment it lands, rather than the whole batch being
    // recorded together at the end. That is what lets phase 1 report partial results:
    // `items` fills incrementally instead of all at once.
    const settleOne = (host) => (v) => {
      recordWave(extendedOnly ? 'top-up' : 'modal', v && v.host ? v : { host, ok: false, timedOut: false, count: 0, items: [], error: String(v), ms: 0 })
    }
    const launchAndRecord = (host) => launch(host).then(settleOne(host), settleOne(host))

    // Both phases start together — phase 2 is not *delayed*, it is only reported later.
    const slowJobs = slowHosts.map(launchAndRecord)
    const fastJobs = fastHosts.map(launchAndRecord)
    const fastSettled = Promise.all(fastJobs)

    // Phase 1 must not wait for the slowest *fast* host. Measured on KINO: SeaDex
    // answered in 16ms and AnimeTosho in 302ms, but a third host hung to its full 5s budget
    // and phase 1 reported at 5094ms — five seconds of spinner with 75 rows already in
    // hand. Report whatever has landed by the cap; a straggler is not lost, it keeps
    // running and its rows arrive with phase 2.
    if (onPhase && slowJobs.length) {
      let capped = false
      await Promise.race([
        fastSettled,
        new Promise((r) => { const t = setTimeout(() => { capped = true; r(undefined) }, PHASE_ONE_MAX_MS); t.unref?.() })
      ])
      const landed = tagForeignReleases(items, { target })
      items = landed
      if (capped) console.log(`[cascade] phase 1 capped at ${PHASE_ONE_MAX_MS}ms — reporting ${items.length} row(s) so far`)
      // The index's answer, if it is in hand, is shown with phase 1 (the pool itself takes it once every host has answered).
      const shown = extendedOnly ? items : withReleaseIndexRows(items, target, [])
      try {
        await onPhase({
          phase: 1,
          of: 2,
          done: false,
          hosts: fastHosts,
          pending: slowHosts,
          items: shown.slice()
        })
      } catch (e) { debug('onPhase(1) threw', e) }
    }
    await fastSettled
    await Promise.all(slowJobs)
    if (!extendedOnly && items.length === 0) {
      const fb = await runCjkTailFallback(items, target, { ...hostCtx, nsfwMode }, queryHitLog, waves)
      if (fb.added > 0) items = fb.items
    }
    items = tagForeignReleases(items, { target })

    /**
     * Wave F on the modal path too — this is the path that most needs it.
     *
     * The reserved fansub slot lives in `diversifyTop`, which arranges the *displayed* head,
     * so a tier the modal never filled is a slot the user never sees used. Running the
     * follow-up only on the AutoGrab path left the display exactly as it was.
     *
     * In the modal: costs nothing when every known group's release of the episode is already in
     * the pool, otherwise one query per missing group, capped (`fansubGroupsToQuery`). AutoGrab
     * asks once, only when no fansub row came back (`fetchFansubFollowUp`).
     */
    if (hosts.includes('nyaa')) {
      const beforeF = items.length
      const fansub = await fetchFansubFollowUp(items, target, { ...hostCtx })
      if (fansub.timedOut && !timedOutHosts.includes('nyaa')) timedOutHosts.push('nyaa')
      if (fansub.specs.length) {
        if (fansub.items.length) items = tagForeignReleases(mergeByHash(items, fansub.items), { target })
        waves.push({
          wave: 'F',
          host: 'nyaa',
          ok: !fansub.timedOut || fansub.items.length > 0,
          timedOut: !!fansub.timedOut,
          ms: fansub.ms,
          count: fansub.items.length,
          added: items.length - beforeF,
          queries: fansub.specs.map((s) => s.q),
          groups: fansub.specs.flatMap((s) => s.groups)
        })
        for (const spec of fansub.specs) {
          queryHitLog.push({ q: spec.q, role: 'fansub-followup', count: fansub.items.length })
        }
      } else if (fansub.skipped) {
        waves.push({ wave: 'F', host: 'nyaa', ok: true, count: 0, skipped: fansub.skipped })
      }
    }
    // The rest of AutoGrab's discovery, so both pickers rank one pool: Newznab copies of dead torrents, and the release
    // index's answers for the episode.
    if (!extendedOnly) {
      items = tagForeignReleases(await rematchDeadHashes(items, hosts, usenet, waves, 'modal', { pacing: pacingOf(hostCtx) }), { target })
      items = withReleaseIndexRows(items, target, waves)
    }

    /**
     * The modal does not use a pick, so one is not computed.
     *
     * This used to run `pickAcceptableRelease` over every candidate — parse, resolve, accept
     * and a full ranking pass — and then throw the answer away: `torrentSearch.js` reads only
     * `items` and `debug`. The modal builds its own rows through `judgeModalResults`, which
     * applies the same comparator with the modal's own policy.
     *
     * The shape is kept so the return contract does not fork between the two branches.
     */
    const pick = { ok: false, item: null, event: null, skips: [], reason: 'modal_no_pick' }
    // Listed, never picked. A failed source is a notice (`sourceOutages`), never a hold: a thorough AutoGrab picks from the rows
    // that came back.
    await settleNyaaSearches(nyaaHealth)
    const outages = sourceOutages()

    if (timedOutHosts.length) {
      console.warn(`[cascade] timed out: ${timedOutHosts.map((h) => `${h}@${hostBudget(h, hostTimeoutMs)}ms`).join(', ')}`)
    }

    return {
      ...pick,
      items,
      ...(nyaaHealth.failures.length ? { nyaaFailures: nyaaHealth.failures.slice() } : {}),
      ...(outages.length ? { sourceOutages: outages } : {}),
      debug: {
        nsfwMode,
        hostsScheduled: modalHosts,
        hostsSkipped: skipped,
        waves,
        timings,
        timedOutHosts: [...new Set(timedOutHosts)],
        hostTimeoutMs,
        itemCount: items.length,
        ladder,
        preferDelivery,
        pickKind: pick.ok ? (pick.kind || pick.pick?.winner?.kind || 'torrent') : null,
        modal: true,
        extendedOnly,
        queryHits: queryHitLog.slice(),
        missingAnidbEid: !target.anidbEid && !!target.anilistId,
        ...(nyaaHealth.failures.length ? { nyaaFailures: nyaaHealth.failures.slice() } : {}),
        ...(outages.length ? { sourceOutages: outages } : {})
      }
    }
  }

  // —— Primary hosts: ID-addressed (SeaDex / AnimeTosho / Usenet) and trackers ——
  // AutoGrab used to gate the trackers behind Wave A finding something acceptable,
  // which meant Nyaa was never asked whenever SeaDex had any match. That made the
  // result depend on which source answered first rather than which had the best
  // release, so both run together and one ranking pass decides.
  const primary = [...hostsInWave(hosts, 'A'), ...hostsInWave(hosts, 'C')]
  if (serial) {
    const results = new Map()
    const runHost = async host => {
      results.set(host, await timedFetchHost(
        host,
        (partial, deadlineAt) => fetchHost(host, target, { ...hostCtx, mergeAllQueries: true, partial, deadlineAt }),
        hostTimeoutMs,
        ...hostTiming
      ))
    }
    // Newznab may use the AniDB identity discovered by AnimeTosho's title route.
    // Finish that dependency first; independent providers retain their own pacing.
    if (!target.anidbAid && primary.includes('animetosho') &&
        primary.some(host => host === 'amenzb' || host === 'aninzb')) {
      await runHost('animetosho')
    }
    await runPooled(primary.filter(host => !results.has(host)), 2, runHost)
    // Completion order cannot change duplicate resolution or the final picker input.
    for (const host of primary) {
      recordWave(hostsInWave(hosts, 'C').includes(host) ? 'C' : 'A', results.get(host))
    }
  } else {
    const jobs = primary.map((host) =>
      timedFetchHost(
        host,
        (partial, deadlineAt) => fetchHost(host, target, { ...hostCtx, mergeAllQueries: true, partial, deadlineAt }),
        hostTimeoutMs,
        ...hostTiming
      )
    )
    const results = await Promise.allSettled(jobs)
    for (const [index, r] of results.entries()) {
      const v = r.status === 'fulfilled'
        ? r.value
        : { host: primary[index] || '?', ok: false, count: 0, items: [], error: String(r.reason), ms: 0 }
      recordWave(hostsInWave(hosts, 'C').includes(v.host) ? 'C' : 'A', v)
    }
  }
  // A failed nyaa search counts as no rows: the pick goes ahead on what the other hosts answered (owner, 2026-11-01), no later
  // nyaa wave asks it again, and whatever is delivered still passes nyaa's deletion check (nyaaExistence.js), which fails closed.
  await settleNyaa()

  const ledgerOpts = {
    ...opts.ledger,
    preferDelivery,
    ...(answerDriven ? { answerDriven: true } : {})
  }

  // Revive dead torrents via Newznab info_hash= (same release as NZB). One pass now
  // covers both host families, since they no longer run in separate waves.
  items = await rematchDeadHashes(items, hosts, usenet, waves, 'A', { serial, requestGapMs, pacing: pacingOf(hostCtx) })
  items = tagForeignReleases(items, { target })

  // —— Wave F (fansub top-up) — modal: per missing group; AutoGrab: once, when no fansub came back; never on a nyaa that
  // already failed ——
  if (hosts.includes('nyaa') && !nyaaHealth.failures.length) {
    const before = items.length
    const fansub = await fetchFansubFollowUp(items, target, { ...hostCtx })
    if (fansub.timedOut && !timedOutHosts.includes('nyaa')) timedOutHosts.push('nyaa')
    if (fansub.specs.length) {
      if (fansub.items.length) items = mergeByHash(items, fansub.items)
      waves.push({
        wave: 'F',
        host: 'nyaa',
        ok: !fansub.timedOut || fansub.items.length > 0,
        timedOut: !!fansub.timedOut,
        ms: fansub.ms,
        count: fansub.items.length,
        added: items.length - before,
        queries: fansub.specs.map((s) => s.q),
        groups: fansub.specs.flatMap((s) => s.groups)
      })
      for (const spec of fansub.specs) {
        queryHitLog.push({ q: spec.q, role: 'fansub-followup', count: fansub.items.length })
      }
    } else if (fansub.skipped) {
      waves.push({ wave: 'F', host: 'nyaa', ok: true, count: 0, skipped: fansub.skipped })
    }
  }
  await settleNyaa()

  items = withReleaseIndexRows(items, target, waves)

  // Single final rank/pick after all scheduled waves (+ rematch). Prefer English;
  // when that pool is empty, pickAcceptableRelease may approve RAW / any language
  // from the 1_0 fallback rows still sitting in `items`.
  items = tagForeignReleases(items, { target })
  let pick = await pickAcceptableRelease(items, target, seasonalSettings, ledgerOpts)
  if (!pick.ok) {
    const fb = await runCjkTailFallback(items, target, { ...hostCtx, nsfwMode }, queryHitLog, waves)
    if (fb.added > 0) {
      items = tagForeignReleases(fb.items, { target })
      pick = await pickAcceptableRelease(items, target, seasonalSettings, ledgerOpts)
    }
  }

  if (timedOutHosts.length) {
    console.warn(`[cascade] timed out: ${timedOutHosts.map((h) => `${h}@${hostBudget(h, hostTimeoutMs)}ms`).join(', ')}`)
  }

  const missingAnidbEid = !target.anidbEid && !!target.anilistId
  const outages = sourceOutages()
  if (outages.length) console.warn(`[cascade] sources down this search, counted as no rows: ${outages.map((o) => `${o.host} (${o.error})`).join(', ')}`)
  const idPrimarySkipped = skipped.filter((s) =>
    (s.host === 'animetosho' && s.reason === 'missing_eid') ||
    (s.host === 'seadex' && s.reason === 'missing_alid')
  )

  return {
    ...pick,
    items,
    ...(nyaaHealth.failures.length ? { nyaaFailures: nyaaHealth.failures.slice() } : {}),
    ...(outages.length ? { sourceOutages: outages } : {}),
    debug: {
      nsfwMode,
      hostsScheduled: hosts,
      hostsSkipped: skipped,
      waves,
      timings,
      timedOutHosts: [...new Set(timedOutHosts)],
      hostTimeoutMs,
      itemCount: items.length,
      ladder,
      preferDelivery,
      pickKind: pick.ok ? (pick.kind || pick.pick?.winner?.kind || 'torrent') : null,
      queryHits: queryHitLog.slice(),
      missingAnidbEid,
      idPrimarySkipped,
      waveEGate: NO_EXTENDED_WAVE,
      pastNyaaFreshWindow: pastNyaaFreshWindow(target, typeof opts.now === 'number' ? opts.now : Date.now()),
      ...(nyaaHealth.failures.length ? { nyaaFailures: nyaaHealth.failures.slice() } : {}),
      ...(outages.length ? { sourceOutages: outages } : {}),
      serial,
      ...(answerDriven ? { answerDriven: true } : {})
    }
  }
}

/**
 * One indexer's NZBs of one torrent (`info_hash=`), with the user's key for that indexer only (usenetIndexers.js). Only rows the
 * indexer states that hash for are kept, and each carries the torrent's own trust (`indexerHashRows`). Never throws.
 * @param {string} hash
 * @param {'amenzb'|'aninzb'} indexer
 * @param {any} usenet `settings.seasonal.usenet`
 * @param {any[]} [pool] the rows the torrent came in
 * @returns {Promise<{ ok: boolean, rows: any[], error?: string }>}
 */
export async function searchIndexerHash (hash, indexer, usenet, pool = []) {
  try {
    const res = await SEASONAL.searchNewznab({ indexer, apikey: indexerApiKey(usenet, indexer) || undefined, infoHash: hash })
    if (res?.code === 100) return { ok: false, rows: [], error: res.error || 'error 100' }
    if (res && res.ok === false) return { ok: false, rows: [], error: res.error || 'newznab failed' }
    return { ok: true, rows: indexerHashRows(res?.items || [], hash, indexer, pool) }
  } catch (e) {
    return { ok: false, rows: [], error: e?.message || String(e) }
  }
}

/**
 * The release index's answers for this episode, asked by id (`releaseIndexSearch.js`; nothing until the API is connected), once
 * every wave has answered: only torrents no host returned, so a host's copy keeps its own row (link, existence route) untouched,
 * each a lead AutoGrab's picker takes from only once the listed rows give nothing (`idLead`). The name stage and the walk's file
 * proof decide them; the modal judges them as any row.
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {any[]} waves
 */
function withReleaseIndexRows (items, target, waves) {
  const listed = new Set(items.map((row) => String(row.infoHash || '').toLowerCase()).filter(Boolean))
  const answer = releaseIndexSearch(target)
  // A failed, down or not-yet-answered index is an outage the result notes (`sourceOutages`), its rows none; nothing waits on it.
  if (answer.error) waves.push({ wave: 'I', host: 'releaseindex', ok: false, count: 0, error: answer.error })
  const indexRows = answer.rows.filter((row) => !listed.has(row.infoHash))
  if (!indexRows.length) return items
  waves.push({ wave: 'I', host: 'releaseindex', ok: true, count: indexRows.length, added: indexRows.length })
  return [...items, ...indexRows]
}

/**
 * Query Newznab with info_hash= for dead torrent hashes not yet covered by an NZB candidate.
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./nsfwHosts.js').HostId[]} hosts
 * @param {any} usenet
 * @param {any[]} waves
 * @param {string} phase
 * @param {{ serial?: boolean, requestGapMs?: number, pacing?: PacingClock }} [opts]
 */
async function rematchDeadHashes (items, hosts, usenet, waves, phase, opts = {}) {
  // Only an indexer that states torrent hashes is asked by one (`statesInfoHash`; ameNZB does not): every other request would
  // spend the day's budget for nothing.
  const indexers = hashIndexers(usenet).filter((indexer) => hosts.includes(indexer))
  if (!indexers.length) return items

  const hashes = collectDeadTorrentHashes(items)
  if (!hashes.length) {
    waves.push({ wave: 'rematch', phase, host: 'newznab', ok: true, count: 0, skipped: 'no_dead_hashes' })
    return items
  }

  /** @type {import('./types.js').NyaaItem[]} */
  let merged = items
  let total = 0
  const serial = !!opts.serial
  const requestGapMs = Math.max(0, Number(opts.requestGapMs) || 0)

  /** @param {string} hash @param {'amenzb'|'aninzb'} indexer */
  async function lookupOne (hash, indexer) {
    const v = await searchIndexerHash(hash, indexer, usenet, items)
    return { indexer, hash, ok: v.ok, count: v.rows.length, items: v.rows, ...(v.error ? { error: v.error } : {}) }
  }

  if (serial) {
    let first = true
    for (const hash of hashes) {
      for (const indexer of indexers) {
        if (!first && requestGapMs) await pacingOf(opts).sleep(requestGapMs)
        first = false
        const v = await lookupOne(hash, indexer)
        total += v.count || 0
        merged = mergeByHash(merged, v.items || [])
      }
    }
  } else {
    const jobs = hashes.flatMap((hash) =>
      indexers.map((indexer) => lookupOne(hash, indexer))
    )
    const results = await Promise.allSettled(jobs)
    for (const r of results) {
      const v = r.status === 'fulfilled'
        ? r.value
        : { indexer: '?', hash: '?', ok: false, count: 0, items: [], error: String(r.reason) }
      total += v.count || 0
      merged = mergeByHash(merged, v.items || [])
    }
  }

  waves.push({
    wave: 'rematch',
    phase,
    host: indexers.join('|'),
    ok: true,
    count: total,
    hashes: hashes.length
  })
  debug(`info_hash rematch phase=${phase} hashes=${hashes.length} nzb=${total}`)
  return merged
}

/**
 * Flag the series-wide rows that the index itself pinned to the wanted episode.
 *
 * A `?aid=` response covers every episode, so its rows get no episode tolerance by
 * default. Some of them, though, carry the AniDB episode id or AniDB's own absolute
 * episode number — evidence from the index, not from the file name — and those deserve the
 * same treatment as a row fetched through `?eid=`.
 *
 * This doubles as the cheap half of eid recovery: when ani.zip has no episode id for the
 * target, matching on `anidbEpisodeNumber` still identifies the right rows, and it costs
 * nothing because the response is already in hand. Batches are never marked — they report
 * a null episode number precisely because they span several.
 *
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {number} [episode]
 */
export function markEpisodeAddressed (items, target, episode) {
  const wantEid = Number(target?.anidbEid) || null
  const wantEp = Number(episode)
  if (!wantEid && !Number.isFinite(wantEp)) return items
  return items.map((it) => {
    const sameEid = wantEid && Number(it.anidbEid) === wantEid
    // Absolute AniDB numbering. Only trusted when no eid is available to say it better,
    // since a series that renumbers across seasons would make this the weaker signal.
    const sameEp = !wantEid && Number.isFinite(wantEp) && Number(it.anidbEpisodeNumber) === wantEp
    return sameEid || sameEp ? { ...it, episodeAddressed: true } : it
  })
}

// The Torznab request (MAL id route) is pure and shared with the benchmark report, which ties
// every recorded Torznab request to the target it was made for.
export { animetoshoTorznabRequest }

/**
 * Whether AnimeTosho's title vote for a series installment can land on an earlier one: the searched title's name, its season and
 * part words aside, is a direct serial prequel's (`Shuumatsu no Valkyrie II Part 2` after `Shuumatsu no Valkyrie II`). The search
 * matches that name in the earlier works' rows too, and the majority filing it reads off them is the first season's aid (15932 for
 * Valkyrie), not this part's: learning it would refuse this part's own releases as another work's. The rows stay leads.
 * @param {import('./types.js').GrabTarget} target
 * @param {string} title
 */
export function titleVoteReachesPrequel (target, title) {
  const base = canonicalTitle(title).base
  return !!base && serialFormat(target) &&
    relatedOf(target).some((relation) => serialPrequel(relation) && (relation.titles || []).some((name) => canonicalTitle(name).base === base))
}

/**
 * AnimeTosho's title route, asked once both id routes came back empty.
 *
 * The first request names the episode, the way it always has. When that finds nothing, one
 * more asks for the title alone. A finished show's releases are mostly batches that carry no
 * episode number, and AnimeTosho sometimes files them under a related entry's AniDB id —
 * the Comic Party Revolution TV batches sit under the 2003 OVA's aid 1225, not the TV
 * series' 3068 — so neither our own id nor `title 01` reaches them, while the bare title
 * does, and resolves through that other id's listing. Those rows are leads like any other
 * title-search row: nothing marks them episode-addressed, and the usual identity checks
 * decide them.
 *
 * Only the episode-qualified answer may teach the target an AniDB id. A series-wide title
 * search is exactly where a related entry's id wins the vote, and writing that into the
 * target would send every id-addressed host after the wrong work. So is a later installment's
 * search by a name its prequel shares (`titleVoteReachesPrequel`), episode or not.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {number | undefined} ep
 * @param {{ deadlineAt?: number, onResponse?: (response: any) => any }} [opts]
 * @returns {Promise<import('./types.js').NyaaItem[]>}
 */
export async function fetchAnimetoshoTitleRoute (target, ep, opts = {}) {
  const deadlineExpired = () => Number.isFinite(opts.deadlineAt) && Date.now() >= opts.deadlineAt
  const settle = opts.onResponse || ((response) => response)
  const title = titleQueries(target)[0]
  if (!title) return []
  const byTitle = await SEASONAL.searchAnimetosho({ title, episode: ep, deadlineAt: opts.deadlineAt }).then(settle)
  // The title search reads the AniDB anime id off its own results and answers through
  // the id path. Recording it means the hosts that were skipped for want of an aid can
  // use it, rather than each rediscovering the mapping ani.zip did not have. It stays marked as learned: it is AnimeTosho's
  // own filing of rows bearing the target's title, which for an extra may be its parent's work (`readCatalogReference`).
  if (byTitle?.anidbAid && !target.anidbAid && !titleVoteReachesPrequel(target, title)) {
    target.anidbAid = byTitle.anidbAid
    target.anidbAidLearned = true
  }
  if (byTitle?.items?.length) return byTitle.items
  if (ep == null || deadlineExpired()) return []
  const seriesWide = await SEASONAL.searchAnimetosho({ title, deadlineAt: opts.deadlineAt }).then(settle)
  if (deadlineExpired()) return []
  return seriesWide?.items || []
}

/**
 * @param {import('./nsfwHosts.js').HostId} host
 * @param {import('./types.js').GrabTarget} target
 * @param {any} ctx
 */
async function fetchHost (host, target, ctx) {
  const deadlineExpired = () => Number.isFinite(ctx.deadlineAt) && Date.now() >= ctx.deadlineAt
  switch (host) {
    case 'seadex':
      return fetchSeadexAsItems(target)
    case 'animetosho': {
      const ep = ctx.ep || target.nextEpisode
      const completed = {}
      const routeFailure = error => {
        if (error?.code === 'HOST_DEADLINE_ABORTED') throw error
        return null
      }
      /**
       * Every row the finished routes have produced, in the order they merge: Torznab first,
       * then eid, then aid, so `mergeByHash` lets the JSON API's richer copy of a shared
       * release (mirrors and their trust level, group, resolution, batch flag) win while
       * keeping the higher trust of the two.
       */
      const routeRows = () => mergeByHash(mergeByHash(
        mergeByHash(completed.torznab?.items || [], completed.eid?.items || []),
        markEpisodeAddressed(completed.aid?.items || [], target, ep)
      ), parentRows())
      // Keep each finished route while its peers are still in flight. The aid route
      // can answer in 100ms while eid exhausts the host budget; those rows remain
      // useful to production, with the host still explicitly marked timed out.
      const keepPartial = route => response => {
        if (response?.ok === false && response.error === 'host_deadline_aborted') {
          const error = new Error('host_deadline_aborted')
          error.code = 'HOST_DEADLINE_ABORTED'
          throw error
        }
        completed[route] = response
        if (Array.isArray(ctx.partial) && !deadlineExpired()) {
          const rows = route === 'title'
            ? mergeByHash(mergeByHash(completed.torznab?.items || [], completed.title?.items || []), parentRows())
            : routeRows()
          ctx.partial.splice(0, ctx.partial.length, ...rows)
        }
        return response
      }
      /**
       * Anime Tosho NEW's Torznab API, addressed by MyAnimeList id, is asked first: every
       * library entry and AniList media carries a MAL id, so it reaches a show's releases even
       * where ani.zip has no AniDB mapping. It is an EXTRA route, never a replacement: an
       * episode-scoped `t=tvsearch&malid=&ep=` answer carries no season batches (those live on
       * the aid route) and none of the JSON API's mirror/trust evidence, so the AniDB routes
       * below always run too and everything merges by hash. Its rows are candidates like any
       * index row (AT's AniDB tagging is imperfect), so nothing marks them episode-addressed.
       *
       * It is sent together with eid and aid, never ahead of them: awaited on its own, a
       * stalled `/api` spent the whole host budget and the id routes were never asked. "First"
       * is merge precedence only (`routeRows` merges Torznab, then eid, then aid), and the
       * Torznab request is one attempt with its own short timeout, so a stalled endpoint costs
       * at most that and the JSON routes' rows still come back.
       */
      const torznab = animetoshoTorznabRequest(target, ep)
      /**
       * An extra AniDB keeps as its parent's S-episode has no id of its own, so its releases (and the parent's packs that hold it)
       * sit under the parent's id: `C³ Special` <- `C3 - Cube x Cursed x Curious (BD)`, `Kobayashi-san Chi no ○○ Dragon` <-
       * `[RH] Kobayashi-san Chi no OO Dragon`, neither reachable by the extra's MAL id or title. Those rows are the parent's
       * series, so nothing marks them episode-addressed: the name stage refuses the parent's own episodes and the walk's file
       * proof decides a pack, as for any row. They merge last, and they never stand in for the title route (asked only when the
       * extra's own id routes are empty, which they always are here).
       */
      const parentAid = !target.anidbAid && Number(target.extrasParentAnidbAid) > 0 ? Number(target.extrasParentAnidbAid) : null
      /** The parent route's rows, each a lead the picker takes after every row the target's own routes and hosts return (`idLead`). */
      const parentRows = () => (completed.parent?.items || []).map((row) => ({ ...row, idLead: true }))
      /**
       * The episode and series endpoints return disjoint sets, so both are asked every
       * time rather than one falling back to the other.
       *
       * `?eid=` lists releases tied to a single episode and never batches; `?aid=` is
       * where the batches live. Treating aid as a fallback for an empty eid would still be
       * wrong for a currently-airing show, where the eid is well populated but the season
       * Blu-ray batch — often the best release available — only exists on the aid side.
       */
      await Promise.all([
        torznab
          ? SEASONAL.searchAnimetosho({ ...torznab, deadlineAt: ctx.deadlineAt }).then(keepPartial('torznab')).catch(routeFailure)
          : null,
        target.anidbEid
          ? SEASONAL.searchAnimetosho({ eid: target.anidbEid, deadlineAt: ctx.deadlineAt }).then(keepPartial('eid')).catch(routeFailure)
          : null,
        target.anidbAid
          ? SEASONAL.searchAnimetosho({ aid: target.anidbAid, limit: 100, deadlineAt: ctx.deadlineAt }).then(keepPartial('aid')).catch(routeFailure)
          : null,
        parentAid
          ? SEASONAL.searchAnimetosho({ aid: parentAid, limit: 100, deadlineAt: ctx.deadlineAt }).then(keepPartial('parent')).catch(routeFailure)
          : null
      ])
      const torznabItems = completed.torznab?.items || []
      if ((completed.eid?.items?.length || 0) + (completed.aid?.items?.length || 0)) return routeRows()
      if (deadlineExpired()) return []

      // Only when both id routes came back empty is there anything left for a title search
      // to add. Reached when the show has no AniDB mapping at all, or when AnimeTosho filed
      // its releases under a different anime id than ours. Torznab rows (episode-scoped, no
      // batches) do not stand in for it: the title route is also what teaches the target its
      // AniDB id and reaches the series-wide shelf.
      const titled = await fetchAnimetoshoTitleRoute(target, ep, {
        deadlineAt: ctx.deadlineAt,
        onResponse: keepPartial('title')
      })
      if (deadlineExpired()) return []
      return mergeByHash(mergeByHash(torznabItems, titled), parentRows())
    }
    case 'nyaa':
      // 1_2 = English-translated anime first. Raw / non-English rows are fetched later
      // via `buildLanguageFallbackQueries` + category `1_0` when English finds nothing
      // acceptable — including them in the primary feed only burns the 75-row cap.
      return fetchTracker(target, ctx, { domain: 'nyaa.si', category: '1_2' })
    case 'sukebei':
      return fetchTracker(target, ctx, { domain: 'sukebei.nyaa.si', category: '1_1' })
    case 'dmhy':
      return fetchDmhy(target, ctx)
    case 'mikan':
      return fetchMikan(target, ctx)
    case 'amenzb':
    case 'aninzb':
      return fetchNewznab(host, target, ctx)
    case NEWZNAB_HOST:
      return fetchUserIndexers(target, ctx)
    default:
      return []
  }
}

/**
 * SeaDex's torrents for the target's id as search rows. A failed lookup throws (`reportFailure`), so the wave records SeaDex
 * `ok: false` with its error instead of an answer of nothing (owner spec E3); the pick still goes ahead on the other hosts (only a
 * failed nyaa search holds it back).
 */
async function fetchSeadexAsItems (target) {
  return seadexItemsFromTorrents(await fetchSeadexTorrents(Number(target.anilistId), { reportFailure: true }), target)
}

/**
 * SeaDex's torrents (`fetchSeadexTorrents`) as search rows for the target.
 *
 * A SeaDex listing is trusted (owner 2026-11-06: "SeaDex is trusted (also make that clear in the trust settings)"): trusted is
 * Nyaa's flag on the uploader, a SeaDex listing, or a group the user trusts by name, one level (owner R32, 2026-11-03: "only one
 * level and one setting"). So a SeaDex row is `trusted: true`, and `mergeByHash` (which ORs trust) carries it to nyaa's copy of
 * the same hash. It is identity evidence as well (`seadex`, `seadexBest`, `sourceAnilistId`, `sourceFiles`). Trust never skips a
 * safety check (test/seadex-trusted.test.mjs).
 * @param {any[] | null | undefined} torrents
 * @param {any} target
 */
export function seadexItemsFromTorrents (torrents, target) {
  const episodes = allowedSearchEpisodes(target)
  return (torrents || []).map((t) => {
    const picked = pickSeadexFile(t.files, episodes)
    const title = picked?.name || `${t.releaseGroup || 'SeaDex'} ${t.infoHash}`
    // A download of several files none of which states the asked episode is named after its first file only as a stand-in
    // (`titleStandIn`): the same torrent listed by a site under its own name keeps that name in the merge (mergeByHash.js), so the
    // pack is judged as a pack, file by file, and not as the one episode its first file names (open work 3.1).
    const titleStandIn = !!picked?.standIn
    // Sized to match that title, never to the whole torrent behind it.
    const sizeBytes = seadexRowSize(t.files, picked)
    return {
      title,
      link: t.url || (t.infoHash ? `magnet:?xt=urn:btih:${t.infoHash}` : ''),
      guid: t.infoHash || t.url,
      pubDate: t.created || '',
      // Curated index only — no swarm stats. Null (not 0) so aliveRank /
      // hydrate treat SeaDex-only rows as unmeasured until Nyaa merges or scrape.
      seeders: null,
      // A SeaDex listing is trusted (owner 2026-11-06: "SeaDex is trusted"); safety checks still run.
      trusted: true,
      remake: false,
      infoHash: String(t.infoHash || '').toLowerCase(),
      size: sizeBytes > 0 ? sizeBytes : '',
      kind: 'torrent',
      host: 'seadex',
      seadex: true,
      seadexBest: !!t.isBest,
      // What SeaDex says of the show's HD copies (seadex.js `seadexHdSource`: 'upscale' | 'real' | null), the same on every row of the show.
      ...(t.hdSource ? { hdSource: t.hdSource } : {}),
      // SeaDex is queried by AniList identity rather than by title. Keep that exact
      // request identity on every resulting row so an independent benchmark can verify
      // that a curated candidate came from the target-specific lookup it claims.
      sourceAnilistId: Number(t.sourceAnilistId),
      // Every torrent SeaDex lists under that id, by its video files (`seadexKeyFiles` reads which file is the key from it).
      ...(t.listing?.length ? { sourceFiles: t.listing } : {}),
      releaseGroup: t.releaseGroup || '',
      ...(titleStandIn ? { titleStandIn: true } : {})
    }
  })
}

/**
 * Prefer a file whose name contains the target episode; else first file / batch name.
 *
 * Returns the file rather than its name because the caller needs both halves together —
 * a row titled after one file of a season pack must be sized as that file, not as the
 * pack. See `seadexRowSize`.
 *
 * @param {{ name: string, length: number }[]} files
 * @param {number[]} episodes
 * @returns {{ name: string, length: number } | null}
 */
function pickSeadexFile (files, episodes) {
  const list = Array.isArray(files) ? files : []
  if (!list.length) return null
  const allowed = new Set((episodes || []).map(Number).filter(Number.isFinite))
  const hit = list.find((file) => {
    if (isReleaseExtraTitle(file?.name)) return false
    const explicit = explicitEpisodeFromTitle(file?.name)
    return explicit && allowed.has(explicit.episode)
  })
  if (hit?.name) return hit
  // A download whose files are numbered twice, the season's own number first and the work's running number in brackets after it
  // (`[A&C] One Piece S13E15 (0436) (WEB HEVC 1080p) ...`, SeaDex's ONE PIECE packs): the bracketed number is the one the key is asked
  // by. Without this the row was named after the pack's FIRST file (`S10E01 (0337)`) and refused as another episode for every key but
  // that one (1,233 ONE PIECE episodes in the replays of 2026-11-13). Exactly one file may state it; a year in brackets is no number.
  const bracketed = list.filter((file) => file?.name && !isReleaseExtraTitle(file.name) &&
    [...String(file.name).matchAll(/\((\d{2,4})\)/g)].some((m) => allowed.has(Number(m[1])) && !(Number(m[1]) >= 1900 && Number(m[1]) <= 2099 && m[1].length === 4 && m[1][0] !== '0')))
  if (bracketed.length === 1) return bracketed[0]
  if (!list[0]?.name) return null
  // No file states the asked episode: the first file stands in for the download's name; marked so when it holds more than one file.
  const named = list.filter((file) => file?.name && !isReleaseExtraTitle(file.name))
  return named.length > 1 ? { ...list[0], standIn: true } : list[0]
}

/**
 * Bytes the row's *title* stands for.
 *
 * SeaDex publishes per-file lengths for the whole torrent, and `pickSeadexFile` names the
 * row after one file inside it. Summing every file then contradicted that title: the row
 * parses as a single episode (`episodesCovered: 1`), so the size gate divided a whole
 * season's bytes by one and banded a 1.4 GB WEB episode as an 86 GiB remux — measured on
 * `[LostYears] Frieren - S01E04`, `[sam] Hunter x Hunter - NCED 01v2` (68 GiB for an ED)
 * and six more rows in the same probe. Every one of them was then demoted for a size it
 * did not have.
 *
 * Per-episode bytes is the metric the whole pipeline uses, so the picked file's own length
 * is the honest figure. Sum only when the title covers the torrent — one file, or none
 * picked at all. A named file with no published length is left unknown rather than
 * guessed; `curatedSize.js` can still read it out of the `.torrent`.
 *
 * @param {{ name: string, length: number }[]} files
 * @param {{ name: string, length: number } | null} picked
 * @returns {number}
 */
export function seadexRowSize (files, picked) {
  const list = Array.isArray(files) ? files : []
  if (list.length > 1 && picked) {
    const bytes = Number(picked.length)
    return Number.isFinite(bytes) && bytes > 0 ? bytes : 0
  }
  return torrentSizeFromSeadexFiles(list)
}

/** How many spellings a Newznab miss is worth. Escalation only — 1 request when the
 * first answer is usable, which is the normal case. */
const MAX_NEWZNAB_TITLES = 3

/**
 * Distinct title spellings, best first.
 * @param {import('./types.js').GrabTarget} target
 * @returns {string[]}
 */
export function titleQueries (target) {
  const seen = new Set()
  /** @type {string[]} */
  const out = []
  for (const raw of [
    target.title,
    target.english,
    target.displayTitle,
    ...(target.rawSearchTitles || []),
    ...(target.searchQueries || []),
    ...(target.titles || []),
    target.displayTitle
  ]) {
    const t = String(raw || '').trim()
    if (!t) continue
    const key = t.toLowerCase().replace(/[^a-z0-9]+/g, '')
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(t)
    if (out.length >= MAX_NEWZNAB_TITLES) break
  }
  return out
}

/**
 * Alternatives allowed in one alternation. The archive's busiest show has ten groups and
 * only two shows exceed eight, so this loses nothing while still bounding a query that
 * competes against nyaa's 75-row cap.
 */
const MAX_FOLLOWUP_GROUPS = 10

/** Extra single-group phrase queries per show, for names an alternation cannot carry. */
const MAX_PHRASE_QUERIES = 8

/**
 * Formats worth re-asking the adult tracker about when every SFW host came back empty.
 * Adult work that AniList failed to flag is almost entirely short-form: a TV series is
 * seen by enough people that the flag gets fixed, a one-off OVA is not.
 */
const SUKEBEI_ESCALATION_FORMATS = new Set(['OVA', 'ONA', 'SPECIAL', 'MOVIE'])
/** The escalation is a long shot; it may not cost more than the search it follows. */
const SUKEBEI_ESCALATION_MAX_QUERIES = 2
/** Same reasoning for the parent-stem retry — two questions, then give up. */
const MAX_PARENT_STEM_QUERIES = 2

/**
 * A group name that can go into a nyaa alternation unquoted.
 *
 * Internal hyphens are fine — a hyphen with no spaces around it sits inside the token — so
 * `Kaleido-subs` and `Tortoise-Commie` survive, and prefix matching makes `Vodes` reach
 * `Vodes-Raws` for free.
 *
 * Anything else must not go in. Measured against live nyaa, `(Commie|Steins;Sub)` does not
 * return zero rows as one might hope; it *poisons* the query, returning 75 unrelated rows
 * (Trix, Judas, ATS) that would then be ranked as if they were results for this show. A
 * silent 0 is recoverable, 75 wrong rows are not.
 */
const followUpGroupSafe = (name) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(String(name || ''))

/**
 * Is this name worth its own request?
 *
 * A one-word phrase degrades into a prefix search on nyaa, so a two-character scrape
 * artefact like `:v` would match on its initial letters and return noise. Three alphanumeric
 * characters is the floor where the phrase identifies something.
 */
const worthPhraseQuery = (name) => (String(name || '').match(/[a-z0-9]/gi) || []).length >= 3

/**
 * Queries that reach the groups which subbed this show.
 *
 * Two shapes, because one cannot carry every name. Safe names ride a single alternation.
 * Names an alternation would corrupt get their own AND'd phrase pair — verified live,
 * `"Steins;Gate" "Steins;Sub"` returns 75 rows *all* from Steins;Sub, so the group is fully
 * recoverable and simply costs one extra request.
 *
 * This matters more than the count suggests: 81 of 794 archived groups cannot be quoted
 * unquoted, they touch 136 shows, and on 71 of those shows *every* group is such a name.
 * Dropping them outright would have meant no follow-up at all for those 71.
 *
 * @param {string} title
 * @param {string[]} groups
 * @returns {Array<{ q: string, groups: string[] }>}
 */
export function fansubFollowUpQueries (title, groups) {
  const phrase = (s) => String(s).replace(/["()|]/g, ' ').replace(/\s+/g, ' ').trim()
  const safeTitle = phrase(title)
  if (!safeTitle) return []
  const safe = groups.filter(followUpGroupSafe).slice(0, MAX_FOLLOWUP_GROUPS)
  const unquotable = groups.filter((g) => !followUpGroupSafe(g) && worthPhraseQuery(g))

  /** @type {Array<{ q: string, groups: string[] }>} */
  const specs = []
  // A quoted phrase alone returns nothing on nyaa; the trailing group is what makes it run.
  if (safe.length) specs.push({ q: `("${safeTitle}") (${safe.join('|')})`, groups: safe })
  for (const g of unquotable.slice(0, MAX_PHRASE_QUERIES)) {
    const safeGroup = phrase(g)
    if (safeGroup) specs.push({ q: `"${safeTitle}" "${safeGroup}"`, groups: [g] })
  }
  return specs
}

/**
 * Release group of a row, without waiting on anitomy.
 *
 * Wave F runs before the ranking pass, so rows are still raw host results and carry no
 * `parseObject` — reading only the parsed fields returned `''` for every row, which made the
 * "is the tier already filled?" test always say no and fired a redundant follow-up on every
 * single search. The leading bracket is the convention fansub releases actually follow, and
 * fansub releases are the only thing this needs to recognise.
 */
const releaseGroupOf = (item) => {
  const parsed = item?.parseObject?.release_group ?? item?.parsed?.releaseGroup ?? item?.releaseGroup
  if (parsed) return String(parsed)
  return String(item?.title || '').match(/^\s*[[(]\s*([^\])]+?)\s*[\])]/)?.[1] || ''
}

/**
 * Most groups one search asks for by name. Each costs one nyaa request; the archive's
 * busiest show lists ten groups, and the first ones in the list are the ones kept.
 */
export const MAX_FANSUB_FOLLOWUP_GROUPS = 6

const foldGroupKey = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * A batch range: `[01-12]`, `- 01~24`, `(001-100)`, `01 to 12`. An unspaced hyphen only —
 * a spaced one is the episode separator (`Steins;Gate 0 - 04` is episode 4, not 0 to 4).
 */
const EPISODE_RANGE_RE = /(?:^|[\s[(_])(\d{1,4})(?:v\d+)?(?:-|\s*~\s*|\s+to\s+)(\d{1,4})(?:v\d+)?(?=$|[\s\])_.[(])/gi

/**
 * Does this row carry one of the wanted episodes?
 *
 * Read from the raw title, as `releaseGroupOf` is: Wave F runs before anitomy. A stated
 * single episode covers only itself; a stated range covers what it spans; a row that states
 * no episode at all (a batch, a movie) is taken to cover it — it is that group's release of
 * the show, and asking again would return the same row.
 *
 * @param {string} title
 * @param {number[]} wanted
 */
function rowCoversEpisode (title, wanted) {
  if (!wanted.length) return true
  const text = String(title || '')
  const explicit = explicitEpisodeFromTitle(text)
  if (explicit) return wanted.includes(explicit.episode)
  let sawRange = false
  for (const m of text.matchAll(EPISODE_RANGE_RE)) {
    const lo = Number(m[1])
    const hi = Number(m[2])
    // Years (`2010-2015`) are not episode ranges.
    if (!(hi > lo) || lo >= 1900 || hi - lo > 2000) continue
    sawRange = true
    if (wanted.some((ep) => ep >= lo && ep <= hi)) return true
  }
  return !sawRange
}

/**
 * Which known groups the targeted follow-up asks for.
 *
 * Owner rule (C2): fire the targeted follow-up for each known group whose episode is
 * missing. So: every group fansubdb lists for this show (`fansubGroupsForShow`, in its
 * order), minus each group whose release of a wanted episode is already among the results,
 * minus names no nyaa query can carry, deduped by folded name, capped at `cap`.
 *
 * A group that is in the pool only with *other* episodes is still asked for — the episode is
 * what is missing, not the group.
 *
 * @param {Array<string | null | undefined>} titles
 * @param {Array<{ title?: string }>} items
 * @param {number | number[] | null | undefined} episodes
 * @param {{ cap?: number }} [opts]
 * @returns {string[]}
 */
export function fansubGroupsToQuery (titles, items, episodes, opts = {}) {
  const cap = Math.max(0, Number(opts.cap ?? MAX_FANSUB_FOLLOWUP_GROUPS) || 0)
  const wanted = (Array.isArray(episodes) ? episodes : [episodes])
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
  /** Folded names of groups whose wanted episode is already in the pool. */
  const present = new Set()
  for (const it of items || []) {
    const key = foldGroupKey(releaseGroupOf(it))
    if (key && !present.has(key) && rowCoversEpisode(it?.title, wanted)) present.add(key)
  }
  /** @type {string[]} */
  const out = []
  const seen = new Set()
  for (const g of fansubGroupsForShow(titles)) {
    if (out.length >= cap) break
    const key = foldGroupKey(g)
    if (!key || seen.has(key)) continue
    seen.add(key)
    if (present.has(key)) continue
    if (!followUpGroupSafe(g) && !worthPhraseQuery(g)) continue
    out.push(g)
  }
  return out
}

/**
 * Wave F — ask nyaa directly for the groups that fansubbed this show.
 *
 * The reserved head slot can only promote a fansub release that some earlier wave happened
 * to return. Title queries are ordered newest-first against a 75-row cap, so on a show with
 * many re-encodes the fansub rows are exactly the ones pushed out — the tier then sits empty
 * not because no fansub exists but because nobody asked for it by name.
 *
 * Owner rule C2: one targeted query per known group whose release of the requested episode is not
 * already among the results (`fansubGroupsToQuery`), bounded by `MAX_FANSUB_FOLLOWUP_GROUPS`, in
 * fansubdb's order. A person choosing between fansubs should see every group that subbed the
 * episode. Both pickers ask it: one pool, every discovery method of both, two rankers (owner,
 * 2026-10-31). AutoGrab used to ask once, one combined query and only with no fansub row at all;
 * the per-group form measured 537 of 9,262 replayed shows asking nyaa something new (bacc5a12).
 *
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {any} ctx
 * @returns {Promise<{ items: import('./types.js').NyaaItem[], specs: Array<{ q: string, groups: string[] }>, skipped?: string }>}
 */
export async function fetchFansubFollowUp (items, target, ctx) {
  const titles = [target.displayTitle, ...(target.titles || [])]
  const known = fansubGroupsForShow(titles)
  if (!known.length) return { items: [], specs: [], skipped: 'no_known_groups' }

  const allowed = allowedSearchEpisodes(target)
  const episodes = allowed.length ? allowed : [Number(target.nextEpisode)]
  const missing = fansubGroupsToQuery(titles, items, episodes)
  if (!missing.length) return { items: [], specs: [], skipped: 'tier_filled' }

  const title = titleQueries(target)[0]
  if (!title) return { items: [], specs: [], skipped: 'no_title' }

  // One query per group, so each gets nyaa's whole 75-row page to itself.
  const specs = missing.flatMap((g) => fansubFollowUpQueries(title, [g]))
  if (!specs.length) return { items: [], specs: [], skipped: 'no_usable_query' }

  const gap = Math.max(0, Number(ctx?.requestGapMs) || 0)
  const started = Date.now()
  if (ctx?.answerDriven === true) {
    // Answer-driven (strict benchmark): every spec is asked and every answer used, in order.
    // No deadline rides on the requests and none cuts the loop. A search its transport could
    // not get served lands in the cascade's `nyaaHealth` and ends the follow-up, as in the app.
    /** @type {import('./types.js').NyaaItem[]} */
    let answered = []
    for (const [i, spec] of specs.entries()) {
      if (i > 0 && gap) await pacingOf(ctx).sleep(gap)
      if (nyaaFailed(ctx)) break
      const hit = await askNyaa(ctx, 'searchNyaa', spec.q, { domain: 'nyaa.si', category: '1_2' }, 'fansub-followup', () => false)
      if (hit == null) {
        debug('fansub follow-up failed', spec.groups)
        continue
      }
      console.log(`[cascade] fansub follow-up groups=${spec.groups.join(',')} → ${hit.length}`)
      if (hit.length) answered = mergeByHash(answered, hit)
    }
    return { items: answered.slice(), specs, timedOut: false, ms: Date.now() - started }
  }
  const deadlineAt = ctx?.deadlineAt ?? started + hostBudget('nyaa',
    Number(ctx?.hostTimeoutMs) || Number(ctx?.seasonalSettings?.hostTimeoutMs) || DEFAULT_HOST_TIMEOUT_MS)
  const deadlineExpired = () => Date.now() >= deadlineAt
  /** @type {import('./types.js').NyaaItem[]} */
  let found = []
  const runQueries = async () => {
    for (const [i, spec] of specs.entries()) {
      if (i > 0 && gap) await pacingOf(ctx).sleep(gap)
      // A failed nyaa search ends the follow-up: the show is deferred anyway.
      if (deadlineExpired() || nyaaFailed(ctx)) break
      // The deadline bounds the client's retries (nyaaRetry.js); a failure lands in the
      // cascade's `nyaaHealth`, and one still open at the deadline is settled there.
      const hit = await askNyaa(ctx, 'searchNyaa', spec.q, { domain: 'nyaa.si', category: '1_2', deadlineAt },
        'fansub-followup', deadlineExpired)
      if (hit == null) {
        debug('fansub follow-up failed', spec.groups)
        continue
      }
      console.log(`[cascade] fansub follow-up groups=${spec.groups.join(',')} → ${hit.length}`)
      if (hit.length) found = mergeByHash(found, hit)
    }
  }
  let timedOut = false
  try {
    await withHostTimeout(runQueries(), Math.max(1, deadlineAt - started), 'nyaa')
    timedOut = deadlineExpired()
  } catch (e) {
    if (e?.code !== 'HOST_TIMEOUT') throw e
    timedOut = true
  }
  return { items: found.slice(), specs, timedOut, ms: Date.now() - started }
}

/** Rows one ameNZB `anime_id` request asks for: its default page is 50, and a long show's first episode can sit past it. */
export const AMENZB_ID_ROWS = 100

/**
 * ameNZB's requests for one target, in order: the show by its AniDB id, then each title spelling alone (`titleQueries`).
 * ameNZB ignores `q` beside `anime_id` (measured 2026-11-02: five shows, identical totals with and without the title), so
 * repeating the id with another spelling asks the same thing again; a post its uploader never filed under the id is found
 * only by a title search without one.
 * @param {import('./types.js').GrabTarget} target
 * @returns {Array<{ animeId?: number, q?: string, limit?: number }>}
 */
export function amenzbQueries (target) {
  const aid = Number(target?.anidbAid) || 0
  return [...(aid > 0 ? [{ animeId: aid, limit: AMENZB_ID_ROWS }] : []), ...titleQueries(target).map((q) => ({ q }))]
}

/**
 * Newznab (ameNZB) with a title escalation: its own id first, then each spelling alone (`amenzbQueries`), the next only on
 * an empty answer.
 *
 * @param {'amenzb' | 'aninzb'} indexer
 * @param {import('./types.js').GrabTarget} target
 * @param {any} ctx
 */
export async function fetchNewznab (indexer, target, ctx) {
  // ameNZB Hentai cat is for genre-Hentai only — adult TV on Nyaa must not be forced here.
  const cat = ctx.nsfwMode === 'hentai' ? 'Hentai' : undefined
  // Each indexer gets its own key only.
  const apikey = indexerApiKey(ctx.usenet, indexer) || undefined
  const queries = amenzbQueries(target)
  const gap = Math.max(0, Number(ctx.requestGapMs) || 0)

  for (let i = 0; i < queries.length; i++) {
    if (i > 0 && gap) await pacingOf(ctx).sleep(gap)
    if (Number.isFinite(ctx.deadlineAt) && Date.now() >= ctx.deadlineAt) break
    const res = await SEASONAL.searchNewznab({ indexer, apikey, ...queries[i], cat })
    if (res?.code === 100 || /error 100|IP not pinned/i.test(res?.error || '')) {
      const err = new Error(res.error || 'ameNZB API key invalid or IP not pinned')
      err.code = 100
      throw err
    }
    // The day's budget for this indexer is spent (usenetIndexers.js): a failed host for this search, asked again after 00:00 UTC.
    if (res?.code === INDEXER_DAILY_LIMIT) throw Object.assign(new Error(res.error || INDEXER_DAILY_LIMIT), { code: INDEXER_DAILY_LIMIT })
    const items = res?.items || []
    if (items.length) return items
  }
  return []
}

/**
 * The user's own Newznab indexers (usenetIndexers.js `userIndexers`), one host for the cascade (`NEWZNAB_HOST`). Each is asked one
 * after another, by title only: a general indexer states neither torrent hashes nor AniDB ids. Its caps (`t=caps`, read once a day
 * in the main process) say whether it serves `t=search` and which category is anime; the search stays in that category when there
 * is one. A title escalation as `fetchNewznab`'s: the next spelling only on an empty answer. Each request is counted against that
 * indexer's own daily budget in the main process; an indexer whose day is spent is skipped, the others still answer. Every row names
 * its indexer (`indexer`), so its NZB is fetched with that indexer's key only, and the NZB screen proves it by its own files.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {any} ctx
 */
export async function fetchUserIndexers (target, ctx) {
  const queries = titleQueries(target)
  const gap = Math.max(0, Number(ctx.requestGapMs) || 0)
  /** @type {import('./types.js').NyaaItem[]} */
  let rows = []
  /** @type {any[]} */
  const errors = []
  let asked = 0
  const specs = userIndexers(ctx.usenet)
  for (const spec of specs) {
    const indexer = { id: spec.id, baseUrl: spec.base, limits: spec.limits }
    const pause = async () => { if (asked++ && gap) await pacingOf(ctx).sleep(gap) }
    if (Number.isFinite(ctx.deadlineAt) && Date.now() >= ctx.deadlineAt) break
    await pause()
    const capsRes = await SEASONAL.newznabCaps({ indexer, apikey: spec.key }).catch((e) => ({ ok: false, error: String(e?.message || e) }))
    if (capsRes?.code === INDEXER_DAILY_LIMIT) { errors.push(capsRes); continue }
    const caps = capsRes?.caps || null
    if (caps && caps.searching?.search && caps.searching.search.available === false) continue
    const cat = caps?.animeCategory || undefined
    for (let i = 0; i < Math.max(1, Math.min(queries.length, MAX_NEWZNAB_TITLES)); i++) {
      if (Number.isFinite(ctx.deadlineAt) && Date.now() >= ctx.deadlineAt) break
      if (i > 0) await pause()
      const res = await SEASONAL.searchNewznab({ indexer, apikey: spec.key, q: queries[i] || '', cat, t: 'search' })
      if (res?.ok === false) { errors.push(res); break }
      const items = (res?.items || []).map((row) => ({ ...row, kind: 'nzb', host: NEWZNAB_HOST, indexer: spec.id }))
      if (items.length) { rows = mergeByHash(rows, items); break }
    }
  }
  // Every indexer failed (spent for the day, bad key, down): a failed host, not an empty answer.
  if (!rows.length && specs.length && errors.length >= specs.length) {
    const first = errors[0]
    throw Object.assign(new Error(first?.error || 'newznab failed'), { code: first?.code })
  }
  return rows
}

/** Nyaa's `Anime - Raw` category. */
export const RAW_CATEGORY = '1_4'

/**
 * What is asked in the Raw category once the ladder found nothing acceptable (`fetchTracker`), three texts at most: the numbered one
 * (the plain heads' where the ladder has it, `or_episode_head`: a raw is named by the show's plain name, `Doraemon (2005) - 126`; else
 * `or_episode`), the pack text (`or_pack`), and the parent name alone (`parentSearchStems`: a special whose pack is named by its
 * series). A text is asked once; a target with none of them asks nothing.
 * @param {any} target @param {Array<{ q?: string, role?: string }>} specs the ladder's own texts
 * @returns {Array<{ q: string, role: string }>}
 */
export function rawCategoryQueries (target, specs) {
  const out = []
  const push = (q, role) => { const text = String(q || '').trim(); if (text && !out.some((x) => x.q === text)) out.push({ q: text, role }) }
  const numbered = (specs || []).find((spec) => spec?.role === 'or_episode_head') || (specs || []).find((spec) => spec?.role === 'or_episode')
  push(numbered?.q, `raw_${numbered?.role}`)
  // The pack text also matches a raw batch named by the show and its years (`Crayon Shin-chan 1992-2023 Douga TV Asahi`, Nyaa 1754556:
  // no pack word, its name's year span opening on the show's own first year): that year joins the pack words (p0-75row-raw-year-span;
  // on this PC's store copy the batch stands #2 of 50 Raw rows so, and was not among them before).
  const pack = (specs || []).find((spec) => spec?.role === 'or_pack')?.q
  const year = Number(target?.year)
  push(pack && year >= 1950 && year <= 2100 ? String(pack).replace(/\((batch\|complete\|BD\|DVD)\)\s*$/, `($1|${year})`) : pack, 'raw_or_pack')
  const rawStem = parentSearchStems(target?.titles || [])[0]
  // R189-2a: When a crossover extra has >=2 own titles split on `×` (`Kanojo, Okarishimasu × Temple ...`
  // and `Rent-a-Girlfriend × TenPuru ...`), combine the cross-language pair (`"Kanojo Okarishimasu" "TenPuru"`)
  // on the last-resort raw query so mixed-language raw releases surface ahead of the single-language `×` stem.
  let pushedCross = false
  if (['OVA', 'SPECIAL', 'ONA'].includes(String(target?.format || '').toUpperCase())) {
    const rawList = Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : (target?.titles || [])
    const fk = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
    const pairs = []
    for (const t of rawList) {
      const m = /^(.+?)\s*[×x]\s*(.+)$/i.exec(String(t || '').trim())
      if (!m) continue
      const left = m[1].replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim()
      const right = m[2].replace(/\s+(?:collab(?:oration)?|mini\s*anime|mini|anime|specials?|shorts?|ovas?|onas?)\b.*$/i, '').replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim()
      if (left && right && !/[^\u0000-\u024F\u2018\u2019]/.test(left) && !/[^\u0000-\u024F\u2018\u2019]/.test(right) &&
          fk(left).length >= 5 && fk(right).length >= 5) {
        pairs.push({ left, right, lk: fk(left), rk: fk(right) })
      }
    }
    if (pairs.length >= 2) {
      const first = pairs[0]
      const otherRight = pairs.find((p) => p.rk !== first.rk)
      if (otherRight) {
        push(`"${first.left.replace(/"/g, '')}" "${otherRight.right.replace(/"/g, '')}"`, 'raw_parent_stem')
        pushedCross = true
      }
    }
  }
  if (!pushedCross && rawStem) {
    // R182-2: For a 1-ep SPECIAL prologue whose pre-colon stem ends with an episode-0 marker (`#00.`, `Episode 0`),
    // strip the trailing episode-0 marker when the resulting base matches a SEQUEL serial's title so raw packs
    // (`0-8 + EX`) surface on the last-resort raw fallback.
    let stem = String(rawStem)
    if (String(target?.format || '').toUpperCase() === 'SPECIAL' && Number(target?.episodes) === 1 &&
        /\s+(?:#|episode|ep\.?)\s*0+\.?\s*$/i.test(stem)) {
      const stripped = stem.replace(/\s+(?:#|episode|ep\.?)\s*0+\.?\s*$/i, '').trim()
      const fk = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      const sfk = fk(stripped)
      if (sfk.length >= 10 && (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).some((r) =>
        r?.relationType === 'SEQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()) &&
        (r?.titles || []).some((rt) => fk(rt) === sfk))) {
        stem = stripped
      }
    }
    // R195-2a: Main-line colon-subtitled feature MOVIE (`episodes === 1`, `duration >= 75`) whose sole PARENT is a
    // long-running TV series (`episodes == null || episodes >= 100`): bare `"<Franchise>"` in Raw (`1_4`) is drowned
    // by 75 recent weekly TV raw uploads, so ask `"<Franchise>" Movies` so annual movie anthologies surface.
    let movieAnthologyRaw = null
    if (String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        Number(target?.duration) >= 75 && Number(target?.year) >= 1970) {
      const longTvParents = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
        .filter((r) => r?.relationType === 'PARENT' && String(r?.format || '').toUpperCase() === 'TV' &&
          (r?.episodes == null || Number(r.episodes) >= 100))
      const ownTitle = String(target?.title || target?.displayTitle || '').trim()
      const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(ownTitle)
      if (longTvParents.length === 1 && cm) {
        const fran = cm[1].trim()
        const fk = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
        if (fk(fran).length >= 6 && (longTvParents[0].titles || []).some((pt) => fk(pt).startsWith(fk(fran)))) {
          movieAnthologyRaw = `"${fran.replace(/"/g, '')}" Movies`
        }
      }
    }
    // R473-2: Multi-ep `Mini Anime` derivative (`TV_SHORT`/`ONA`/`SPECIAL`/`OVA`) whose `parentSearchStems` carries a
    // second distinct `>=10`-alnum Latin stem (`Yandere Dark Elf` beside `Chotto dake ...`): OR both stems in the
    // single `raw_parent_stem` query so English-titled raw Mini Anime packs surface without extra HTTP requests.
    let miniAnimeRawOr = null
    if (!movieAnthologyRaw && ['TV_SHORT', 'ONA', 'SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 4 &&
        (target?.titles || []).some((t) => /\bmini\s*anime\b/i.test(String(t || '')))) {
      const fk = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      const stems = parentSearchStems(target?.titles || [])
      const stemFk = fk(stem)
      const altStem = stems.slice(1).find((s) => {
        const sf = fk(s)
        return sf.length >= 10 && sf !== stemFk && !/[^\u0000-\u024F\u2018\u2019]/.test(String(s || ''))
      })
      if (altStem) miniAnimeRawOr = `"${stem.replace(/"/g, '')}"|"${String(altStem).replace(/"/g, '')}"`
    }
    // R541-3: 1-ep MOVIE with a direct TV/TV_SHORT PARENT series (`Doraemon`, `Crayon Shin-chan`, `Detective Conan`):
    // keep the bare `raw_parent_stem` query (for un-marked franchise packs like `Sore Ike! Anpanman`) AND add a
    // movie-pack-anchored raw query so `1_4` also surfaces numbered multi-movie boxes (`Doraemon Movie 01-25`)
    // even when >75 weekly TV raws crowd out the bare stem.
    let parentMovieRaw = null
    if (!movieAnthologyRaw && !miniAnimeRawOr && String(target?.format || '').toUpperCase() === 'MOVIE' &&
        Number(target?.episodes) === 1 &&
        (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).some((r) =>
          r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))) {
      parentMovieRaw = `("${stem.replace(/"/g, '')}") (Movie|Movies|劇場版|映画)`
    }
    push(movieAnthologyRaw || miniAnimeRawOr || `"${stem.replace(/"/g, '')}"`, 'raw_parent_stem')
    if (parentMovieRaw) push(parentMovieRaw, 'raw_parent_movie_pack')
  } else if (!pushedCross && ['OVA', 'SPECIAL', 'ONA'].includes(String(target?.format || '').toUpperCase())) {
    // R184-2: When an extra has no colon-split stem of its own (`Little Busters! Sekai no Saitou wa Ore ga Mamoru!`),
    // fall back on the last-resort raw query to its sole serial PARENT's Latin title so raw series integration packs surface.
    const soleParents = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
      .filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))
    if (soleParents.length === 1) {
      const pStem = (soleParents[0].titles || [])
        .map((t) => String(t || '').trim())
        .find((t) => t.length >= 6 && !/[^\u0000-\u024F\u2018\u2019]/.test(t))
      if (pStem) push(`"${pStem.replace(/"/g, '')}"`, 'raw_parent_stem')
    }
  }
  // R544-2: Long-running TV/TV_SHORT (`>=200` eps) searching `ep >= 100` on last-resort raw fallback:
  // add an additive collection-pack query (`("Doraemon") (Collection|Collections|Memories|Complete|Batch)`)
  // so curated anthology boxes (`[NanakoRaws] Doraemon 30 Memories Collections`) surface even when >75 weekly raws crowd out the bare stem.
  if (['TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) &&
      Number(target?.episodes) >= 200 && Number(target?.nextEpisode) >= 100) {
    const rawHeads = [...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : []), ...(Array.isArray(target?.titles) ? target.titles : [])]
      .map((t) => String(t || '').replace(/\(\s*(?:19|20)\d{2}\s*\)/g, '').trim())
      .filter((t) => t.length >= 6 && t.length <= 40 && !/[^\u0000-\u024F\u2018\u2019]/.test(t))
    if (rawHeads.length) {
      const bareStem = rawHeads.sort((a, b) => a.length - b.length)[0]
      push(`("${bareStem.replace(/"/g, '')}") (Collection|Collections|Memories|Complete|Batch)`, 'raw_long_series_collection')
    }
  }
  return out.slice(0, out.some((x) => x.role === 'raw_parent_movie_pack' || x.role === 'raw_long_series_collection') ? 4 : 3)
}

/**
 * Nyaa/Sukebei: baseline-style title OR (1–2 HTTP), then filter with anitomy.
 * Dashed-ep OR first; bare titles if nothing acceptable; absolute dashed when mapped.
 * @param {import('./types.js').GrabTarget} target
 * @param {any} ctx
 * @param {{ domain: string, category: string }} trackerOpts
 * @returns {Promise<import('./types.js').NyaaItem[]>}
 */
async function fetchTracker (target, ctx, trackerOpts) {
  const querySettings = ctx.seasonalSettings || {}
  const specs = buildSearchQueries(target, querySettings, { wave: 'or', modal: !!ctx.modal })
  const mergeAll = ctx.mergeAllQueries !== false
  const gap = Math.max(0, Number(ctx.requestGapMs) || 0)
  const deadlineExpired = () => Number.isFinite(ctx.deadlineAt) && Date.now() >= ctx.deadlineAt
  /**
   * The host deadline rides on every search: it bounds the client's retries with backoff
   * (nyaaRetry.js `nyaaSearchWithRetry`), so a failing nyaa.si gives up in time for this ladder
   * to report it. A search that still fails is recorded (`askNyaa`), never read as "no rows".
   */
  const rssOpts = {
    ...trackerOpts,
    ...(Number.isFinite(ctx.deadlineAt) ? { deadlineAt: ctx.deadlineAt } : {})
  }
  /** @param {'searchNyaa' | 'searchNyaaTop'} method @param {string} q @param {any} opts @param {string} role */
  const ask = (method, q, opts, role) => askNyaa(ctx, method, q, opts, role, deadlineExpired)
  /**
   * Every ladder stops once any nyaa search has failed after its retries. AutoGrab defers the
   * show to the next poll anyway (`createNyaaHealth`), and the modal lists what it has: further
   * queries would each retry a nyaa that is already failing (the Electron host gate also fails
   * them at once for a while, nyaaRetry.js `createNyaaHostGate`).
   */
  const halted = () => deadlineExpired() || nyaaFailed(ctx)

  /** @type {Array<{ q: string, role: string, count: number }>} */
  const queryHits = []
  /** @type {import('./types.js').NyaaItem[]} */
  let merged = []

  /**
   * Mirror everything merged so far into the caller's sink. This host runs a serial
   * ladder that can outlive its timeout, and without this the rows already fetched are
   * discarded — the requests are paid for either way, so dropping them buys nothing.
   */
  const publishPartial = () => {
    if (!Array.isArray(ctx.partial)) return
    ctx.partial.length = 0
    ctx.partial.push(...merged)
  }

  /**
   * A response of exactly this many rows is nyaa telling us it truncated: the feed cap
   * is applied after ordering, so the rows beyond it are unreachable over RSS at any
   * query length. It is the only truncation signal the endpoint gives.
   */
  const NYAA_FEED_CAP = 75
  /** The last listing page `deepenSaturated` reads (20 pages: the newest 1,500 rows of a question). */
  const NYAA_DEEP_PAGES = 20

  /** Specs that came back truncated, drained as their own pooled pass. */
  /** @type {Array<{ q: string, role: string }>} */
  const saturatedSpecs = []

  /**
   * Re-run a saturated query seeder-sorted over the HTML listing. RSS is newest-first
   * and ignores `s=`, so on a saturated query the two orderings expose disjoint slices
   * of the same result set — the merge is a strict superset of either. Only saturated
   * queries are worth the second request; anything shorter already returned everything.
   * @param {{ q: string, role: string }} spec
   */
  const escalateSaturated = async (spec) => {
    if (halted()) return 0
    if (typeof SEASONAL.searchNyaaTop !== 'function') return 0
    try {
      const hit = await ask('searchNyaaTop', spec.q, rssOpts, `top_${spec.role}`)
      if (!hit?.length) return 0
      const before = merged.length
      merged = mergeByHash(merged, hit)
      const added = merged.length - before
      console.log(`[cascade] nyaa top-seeded role=${spec.role} → ${hit.length} rows, +${added} new`)
      return added
    } catch (e) {
      debug('searchNyaaTop failed', spec.role, e)
      return 0
    }
  }

  /**
   * Read a saturated query past its 75 newest rows: the listing's next pages, newest first,
   * until a page comes back short (the end of the answer) or NYAA_DEEP_PAGES. Only in the
   * answer-driven cascade, whose Nyaa is the server's own store (no site is asked); the app
   * never sets it. A copy older than the newest 75 under a matching question was cut before
   * (open-work 8.29: 62 stale rows, 28 of them an episode's only download). A page that fails
   * or is not served ends the deepening; it is not a Nyaa outage.
   * @param {{ q: string, role: string }} spec
   */
  const deepenSaturated = async (spec) => {
    if (ctx.answerDriven !== true || typeof SEASONAL.searchNyaaTop !== 'function') return 0
    let added = 0
    let pages = 0
    for (let page = 2; page <= NYAA_DEEP_PAGES; page++) {
      if (halted()) break
      /** @type {any} */
      let answer
      try {
        answer = await SEASONAL.searchNyaaTop(spec.q, { ...rssOpts, newest: true, page })
      } catch (e) {
        debug('nyaa deep page failed', spec.role, page, e)
        break
      }
      if (!Array.isArray(answer) && answer?.ok === false) break
      const hit = Array.isArray(answer) ? answer : (answer?.items || [])
      if (!hit.length) break
      pages++
      const before = merged.length
      const seen = new Set(merged.map((it) => `${it.kind || 'torrent'}:${it.infoHash || it.guid || it.link || it.title}`))
      const fresh = hit
        .filter((it) => !seen.has(`${it.kind || 'torrent'}:${it.infoHash || it.guid || it.link || it.title}`))
        .map((it) => ({ ...it, deepPage: true }))
      if (fresh.length) merged = mergeByHash(merged, fresh)
      added += merged.length - before
      if (hit.length < NYAA_FEED_CAP) break
    }
    if (pages) console.log(`[cascade] nyaa deep role=${spec.role} → ${pages} more page(s), +${added} new`)
    return added
  }
  /** Clear `deepPage` when a later page-1 fallback query also returns a row that `deepenSaturated` added earlier. */
  const promotePageOne = (rows) => {
    if (!rows?.length || !merged.some((it) => it?.deepPage === true)) return
    const keys = new Set(rows.map((it) => it.infoHash || it.guid || it.title))
    merged = merged.map((it) => {
      if (it?.deepPage !== true || !keys.has(it.infoHash || it.guid || it.title)) return it
      const { deepPage, ...rest } = it
      return rest
    })
  }
  /** Questions already read past their 75 (by query text). */
  const deepened = new Set()
  /**
   * Deepen every saturated question answered since `queryHits[from]`, in query order (answer-driven only), and only while
   * nothing in the pool is acceptable: reading every full question on (40 pages each) multiplied the work of the server's
   * 9,291-row comparison past its deadline (0 of 48 shards in 90 minutes, 21 Nov). The copies 8.29 is about are the ones an
   * episode has nothing else for (28 an only download); a pool that already holds an acceptable release is not read on.
   * @param {number} from
   */
  const deepenNewHits = async (from) => {
    if (ctx.answerDriven !== true) return
    for (const h of queryHits.slice(from)) {
      if (h.count < NYAA_FEED_CAP || deepened.has(h.q)) continue
      if (halted() || await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)) break
      deepened.add(h.q)
      await deepenSaturated(h)
    }
    publishPartial()
  }

  /**
   * @param {{ q: string, role: string, wave?: string }} spec
   */
  const runOne = async (spec) => {
    if (halted()) return 0
    try {
      const hit = await ask('searchNyaa', spec.q, rssOpts, spec.role)
      if (deadlineExpired()) return 0
      const count = hit?.length || 0
      if (count) {
        const preview = spec.q.length > 80 ? `${spec.q.slice(0, 80)}…` : spec.q
        console.log(`[cascade] nyaa hit q="${preview}" role=${spec.role} → ${count}`)
      } else {
        debug(`nyaa miss role=${spec.role}`)
      }
      queryHits.push({ q: spec.q, role: spec.role, count })
      if (hit?.length) merged = mergeByHash(merged, hit)
      // Breadth mode pays for the second ordering on every truncated query — the user
      // is reading a list and every extra group is a real choice. AutoGrab holds off
      // until the pool is genuinely unusable, so the common case stays one request.
      //
      // Queued, not awaited: escalating inline makes a saturated spec cost its worker two
      // serial round-trips, so one slow spec stalls a quarter of the pool. Collected here
      // and drained as its own pooled pass, the escalations overlap each other instead.
      if (count >= NYAA_FEED_CAP && ctx.listAll) saturatedSpecs.push(spec)
      publishPartial()
      return count
    } catch (e) {
      debug('searchNyaa failed', spec.role, e)
      queryHits.push({ q: spec.q, role: spec.role, count: 0 })
      return 0
    }
  }

  /**
   * `runOne`'s bookkeeping for an answer already in hand (answer-driven breadth only), with
   * no deadline check: the answer was asked for, so it is used. A search its transport could
   * not get served is recorded in the cascade's `nyaaHealth` (in query order), as `askNyaa`
   * records it.
   * @param {{ q: string, role: string }} spec
   * @param {{ r?: any, e?: any } | undefined} answer
   */
  const settleAnswer = (spec, answer) => {
    const r = answer?.r
    if (!answer || Object.hasOwn(answer, 'e') || (!Array.isArray(r) && r?.ok === false)) {
      const error = String(answer?.e?.message || answer?.e || r?.error || 'searchNyaa failed')
      debug('searchNyaa failed', spec.role, error)
      if (!/^(?:host|cascade)_deadline_aborted\b/.test(error)) {
        noteNyaaFailure(ctx, { host: String(rssOpts.domain || '').includes('sukebei') ? 'sukebei' : 'nyaa', role: spec.role, q: spec.q, error })
      }
      queryHits.push({ q: spec.q, role: spec.role, count: 0 })
      return 0
    }
    const hit = Array.isArray(r) ? r : (r?.items || null)
    const count = hit?.length || 0
    if (count) {
      const preview = spec.q.length > 80 ? `${spec.q.slice(0, 80)}…` : spec.q
      console.log(`[cascade] nyaa hit q="${preview}" role=${spec.role} → ${count}`)
    } else {
      debug(`nyaa miss role=${spec.role}`)
    }
    queryHits.push({ q: spec.q, role: spec.role, count })
    if (hit?.length) merged = mergeByHash(merged, hit)
    if (count >= NYAA_FEED_CAP && ctx.listAll) saturatedSpecs.push(spec)
    publishPartial()
    return count
  }

  if (!specs.length) {
    // R672-3: Standalone 1-ep >=6-digit numeric MOVIE (`663114`, #13971) produces no standard OR query specs;
    // still probe independent animation anthologies when answerDriven + mergeAll before returning empty.
    if (ctx.answerDriven === true && mergeAll && !halted() &&
        String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
        Number(target?.year) >= 1976 && Number(target?.year) <= 2020 &&
        !(target?.relatedTitles || []).some((r) => ['PARENT', 'PREQUEL', 'SEQUEL', 'ALTERNATIVE'].includes(String(r?.relationType || '').toUpperCase())) &&
        [...(target?.titles || []), ...(target?.rawSearchTitles || [])].some((t) => /^\d{6,}$/.test(String(t || '').trim()))) {
      try {
        const anthQ = '("Animation indépendante"|"Independent Animation"|"Art Animation"|"Animactions")'
        const rows = await ask('searchNyaa', anthQ, rssOpts, 'or_parent_franchise_pack')
        if (rows?.length) {
          console.log(`[cascade] nyaa animation-anthology-box ${anthQ.slice(0, 44)} → ${rows.length} row(s)`)
          queryHits.push({ q: anthQ, role: 'or_parent_franchise_pack', count: rows.length })
          merged = mergeByHash(merged, rows.map((it) => ({ ...it, idLead: true, parentNameLead: true, blindAnthologyLead: true })))
        }
      } catch (e) {
        debug('animation-anthology-box numeric fallback failed', e)
      }
    }
    if (ctx.queryHitLog && Array.isArray(ctx.queryHitLog)) ctx.queryHitLog.push(...queryHits)
    return merged
  }

  if (!mergeAll) {
    for (let i = 0; i < specs.length; i++) {
      if (i > 0 && gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      await runOne(specs[i])
      if (merged.length) {
        if (ctx.queryHitLog && Array.isArray(ctx.queryHitLog)) ctx.queryHitLog.push(...queryHits)
        return merged
      }
    }
    if (ctx.queryHitLog && Array.isArray(ctx.queryHitLog)) ctx.queryHitLog.push(...queryHits)
    return merged
  }

  const ledgerOpts = { ...(ctx.ledger || {}) }
  // Not the `rankingSettings` relaxation — this one only waives trust, and only to answer
  // "is there anything here at all?" when deciding whether to escalate the ladder. Named
  // apart from `acceptSettings` because "soft settings" already meant two different things
  // in this pipeline and a reader had no way to tell which one this was.
  const ladderProbeSettings = {
    ...(ctx.seasonalSettings || {}),
    allowUntrustedDownloads: true
  }
  // `stopOnDeliverable` (pick.js `hasAcceptableRelease`): the ladder stops only on a release the user's own settings accept.
  if (ledgerOpts.stopOnDeliverable === true) ledgerOpts.userSettings = ctx.seasonalSettings || {}

  // Episode, title-only pack, and alternate-head queries contribute different releases.
  // Complete the OR set for AutoGrab as well: the first response is not necessarily the
  // best pick. The shared host deadline bounds the whole search, including fallbacks.
  const listAll = !!ctx.listAll || !!ctx.pickBest
  // Stop the ladder on an actual episode, not on anything that merely satisfies the
  // target. A batch does satisfy it — packs are eligible everywhere now — but stopping
  // there strands the later specs, and those are exactly the ones that reach a single:
  // `or_episode_head` carries the unmarked sequel spelling scene groups actually use
  // ("Psycho-Pass 2 - 01"), which `or_episode` drops in favour of "2nd Season"/"S2".
  const stillSearching = { requireSingle: true }
  debug('nyaa OR wave', specs.map((s) => s.role))
  let acceptable = false

  if (listAll && specs.length > 1) {
    // AutoGrab needs all query shapes to rank the pool. Preserve its pacing while
    // overlapping at most two requests; adding a gap AFTER every response routinely
    // exhausted the 15-second host budget on healthy 2–4 second RSS requests.
    const concurrency = gap ? 2 : NYAA_BREADTH_CONCURRENCY
    console.log(`[cascade] nyaa OR breadth ×${specs.length}, concurrency=${concurrency}, start-gap=${gap}ms → ${specs.map((s) => s.role).join(',')}`)
    if (ctx.answerDriven === true) {
      // Answer-driven: the same paced requests, merged in query order rather than completion
      // order, so two runs over the same answers build the same pool even when the two
      // in-flight requests finish the other way round.
      /** @type {Array<{ r?: any, e?: any }>} */
      const answers = new Array(specs.length)
      await runPooled(specs.map((_, index) => index), concurrency, async (index) => {
        try {
          answers[index] = { r: await SEASONAL.searchNyaa(specs[index].q, rssOpts) }
        } catch (e) {
          answers[index] = { e }
        }
      }, gap, pacingOf(ctx))
      for (const [index, spec] of specs.entries()) settleAnswer(spec, answers[index])
    } else {
      await runPooled(specs, concurrency, runOne, gap, pacingOf(ctx))
    }
    if (saturatedSpecs.length) {
      // The HTML listing is 5–10× slower than RSS — measured 4.6s and 7.2s against
      // 124–633ms for the same queries over the feed. Nyaa renders a full page where the
      // feed is a compact XML blob. That makes escalation worth starting only when there
      // is time to finish it: firing a 7s request into 1s of remaining budget spends the
      // request, blows the host deadline, and returns nothing the merge can use.
      const left = typeof ctx.deadlineAt === 'number' ? ctx.deadlineAt - Date.now() : Infinity
      if (left < NYAA_TOP_MIN_BUDGET_MS) {
        console.log(`[cascade] nyaa top-seeded pass skipped — ${Math.max(0, left)}ms left, needs ~${NYAA_TOP_MIN_BUDGET_MS}ms`)
      } else {
        console.log(`[cascade] nyaa top-seeded pass ×${saturatedSpecs.length} → ${saturatedSpecs.map((s) => s.role).join(',')}`)
        await runPooled(saturatedSpecs.splice(0), concurrency, async (spec) => {
          if (typeof ctx.deadlineAt === 'number' && Date.now() > ctx.deadlineAt) return
          await escalateSaturated(spec)
          publishPartial()
        }, gap, pacingOf(ctx))
      }
    }
  } else {
    await runOne(specs[0])
    acceptable = !listAll &&
      await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts, stillSearching)

    for (let i = 1; i < specs.length && !acceptable; i++) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      console.log(`[cascade] nyaa OR ${listAll ? 'breadth' : 'escalate'} → ${specs[i].role}`)
      await runOne(specs[i])
      acceptable = !listAll &&
        await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts, stillSearching)
    }
  }

  // Answer-driven: the OR wave's saturated questions are read past their 75 newest first.
  await deepenNewHits(0)

  // Hybrid miss-fallback: 2–3 serial cheap stems when OR found nothing acceptable.
  // Breadth mode still only pays for these on a genuine miss. The hybrid gate is the
  // plain question — a pack in hand is enough to skip a second family of queries.
  if (halted()) return merged
  acceptable = await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)

  // Before spending a new family of queries, drain the ones we already know were
  // truncated. A saturated query that produced nothing acceptable is the strongest
  // evidence we have that the match is real but sat below the cap — re-reading it
  // seeder-first is cheaper than the hybrid stems and hits a different failure mode.
  if (!acceptable && !ctx.listAll) {
    for (const hitLog of queryHits.filter((h) => h.count >= NYAA_FEED_CAP)) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      await escalateSaturated(hitLog)
      publishPartial()
      acceptable = await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)
      if (acceptable) break
    }
  }

  if (!acceptable && !halted()) {
    const hybrid = buildSearchQueries(target, querySettings, { wave: 'hybrid' })
      .filter((s) => s?.q && !specs.some((o) => o.q === s.q))
    if (hybrid.length) {
      console.log(`[cascade] nyaa hybrid fallback → ${hybrid.map((s) => s.role).join(',')}`)
      for (const spec of hybrid) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        const from = queryHits.length
        await runOne({ q: spec.q, role: `hybrid_${spec.role}`, wave: 'hybrid' })
        await deepenNewHits(from)
        acceptable = await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)
        if (acceptable) break
      }
    }
  }


  // Absolute last resort: retry against the all-anime category when English-translated
  // found nothing. Query ladder is shared with the audit harness
  // (`buildLanguageFallbackQueries`) so coverage numbers match what AutoGrab can grab.
  if (!acceptable && trackerOpts.category === '1_2') {
    for (const { q, role } of buildLanguageFallbackQueries(target, specs)) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q, { ...rssOpts, category: '1_0' }, role)
        promotePageOne(rows)
        const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
        const fresh = tagSourceBucket(
          (rows || []).filter((it) => !seen.has(it.infoHash || it.guid || it.title))
        )
        if (fresh.length) {
          const foreignCount = fresh.filter((it) => it.fallbackLanguage).length
          console.log(
            `[cascade] nyaa language fallback → ${foreignCount} non-English row(s)` +
            (fresh.length > foreignCount ? `, ${fresh.length - foreignCount} English` : '')
          )
          queryHits.push({ q, role, count: fresh.length })
          merged = mergeByHash(merged, fresh)
          publishPartial()
          break
        }
      } catch (e) {
        debug('language fallback failed', e)
      }
    }
  }

  // Parent-stem last resort. Only on a *completely* empty result — not merely "nothing
  // acceptable" — because a reduced stem is a lead rather than a hit: `Douluo Dalu` finds
  // the main series, which may or may not hold the special the target wants. When rows did
  // come back, dragging the franchise in on top of them buys noise. When none did, the
  // AniList title is simply longer than anything the scene ever typed, and this is the
  // only question left to ask.
  // On the server (answer-driven: its Nyaa is its own store) the stem is also asked when rows came back but none is acceptable
  // (open-work 8.30, owner R356: a download named by its parent alone, `[Commie] Tiger & Bunny (1-25 Complete) + Pilot` for the
  // pilot, `Lupin III Master File` for an Ikka special, `Phi Brain: Kami no Puzzle S1 + S2 + S3` for the third season, was asked by
  // no question once a few unrelated rows filled the pool). The walk judges what it brings, file by file, as every candidate.
  if (merged.length === 0 || (ctx.answerDriven === true && !halted() &&
      !(await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)))) {
    const stems = parentSearchStems(target.titles || []).slice(0, MAX_PARENT_STEM_QUERIES)
    for (const stem of stems) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        // Unparenthesised phrase, the `or_bare` shape. The parentheses are not optional
        // styling: nyaa returns zero rows for a parenthesised group of phrases with
        // nothing AND'd after it, so `("stem")` would silently find nothing.
        const q = `"${stem.replace(/"/g, '')}"`
        let rows = await ask('searchNyaa', q, rssOpts, 'or_parent_stem')
        let usedQ = q
        // R277-2: When a quoted multi-word parent stem returns 0 rows, try its underscore-joined form
        // (`"Hakushaku_to_Yousei"` for `[KRT]_Hakushaku_to_Yousei_TV_[01-12_of_12+SP1-6]`, #7083).
        if (!rows?.length && /\s/.test(stem) && !halted()) {
          if (gap) await pacingOf(ctx).sleep(gap)
          usedQ = `"${stem.replace(/"/g, '').replace(/\s+/g, '_')}"`
          rows = await ask('searchNyaa', usedQ, rssOpts, 'or_parent_stem')
        }
        if (!rows?.length) continue
        console.log(`[cascade] nyaa parent-stem "${stem}" → ${rows.length} row(s)`)
        queryHits.push({ q: usedQ, role: 'or_parent_stem', count: rows.length })
        // Asked of a pool that already had rows (the server's case above), a row only the parent name found is an id lead
        // (`idLead`): the picker takes from it only once the rows the show's own questions found give nothing (pick.js), and a
        // row a host lists under the same hash replaces it (mergeByHash). Taken first, those franchise rows used up the walk's
        // attempts before the copy it had delivered (comparison f9db967c against 605bb502, 21 Nov: One Piece Episode of Chopper
        // Plus, HELLSING OVA, High School DxD, Aa! Megami-sama! Sorezore no Tsubasa, the TIGER & BUNNY pilot).
        // `parentNameLead`: never promoted by its trusted flag (pick.js `trustedLeadsListed`), unlike the release index's id leads.
        merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
        if (ctx.answerDriven !== true || (await hasAcceptableRelease(rows, target, ladderProbeSettings, ledgerOpts))) break
      } catch (e) {
        debug('parent-stem fallback failed', stem, e)
      }
    }
    // R690-3: For a feature-length (`>= 60m`) 1-ep OVA/SPECIAL with zero acceptable releases after English parent-stem,
    // ask the first parent stem once in all-anime (`1_0`) so non-English feature-length movie rips (`[tribute]`) surface.
    if (ctx.answerDriven === true && !halted() && trackerOpts.category === '1_2' && stems.length &&
        ['OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) === 1 && Number(target?.duration) >= 60 &&
        !(await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts))) {
      try {
        const stem = stems[0]
        const q = `"${stem.replace(/"/g, '')}"`
        const rows = await ask('searchNyaa', q, { ...rssOpts, category: '1_0' }, 'or_parent_stem_all')
        if (rows?.length) {
          console.log(`[cascade] nyaa parent-stem-all "${stem}" → ${rows.length} row(s)`)
          queryHits.push({ q, role: 'or_parent_stem_all', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
        }
      } catch (e) {
        debug('parent-stem-all fallback failed', e)
      }
    }
    // R152-1 / R153-1: For an OVA/ONA/SPECIAL still without any seeded acceptable release, also ask its PARENT
    // (or sole OTHER/SEQUEL MOVIE) series' English/Romaji franchise base stem (e.g. `Kuroko's Basketball`,
    // `Amagami SS`, `Pocket Monsters`) with pack/extras words so franchise-wide complete packs holding the
    // extra's dedicated subfolder surface as parent-name leads.
    const seededMerged = merged.filter((it) => Number(it?.seeders) > 0)
    const fmtUpper = String(target?.format || '').toUpperCase()
    const allRelsForPack = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
    const isChainedMovie = fmtUpper === 'MOVIE' && Number(target?.episodes) === 1 &&
      allRelsForPack.some((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === 'MOVIE')
    // R541-3: 1-ep MOVIE with a direct TV/TV_SHORT PARENT series (e.g. Doraemon, Crayon Shin-chan, Detective Conan)
    // whose theatrical releases are archived inside numbered multi-movie franchise packs (`<Parent> Movie 01-25`).
    const isParentSerialMovie = fmtUpper === 'MOVIE' && Number(target?.episodes) === 1 &&
      allRelsForPack.some((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
    if (ctx.answerDriven === true && !halted() &&
        (['SPECIAL', 'OVA', 'ONA'].includes(fmtUpper) || isChainedMovie || isParentSerialMovie) &&
        !(await hasAcceptableRelease(seededMerged, target, ladderProbeSettings, ledgerOpts))) {
      const fkOf = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      const asciiOf = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      const askedStems = new Set(stems.map(fkOf).filter(Boolean))
      const askedRawStems = new Set(stems.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean))
      const allRels = allRelsForPack
      const rawTargetTitles = Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : (target?.titles || [])
      const isParentOnaExtra = fmtUpper === 'ONA' && Number(target?.episodes) >= 2 &&
        rawTargetTitles.some((t) => /\b(?:extras?|specials?|fanwai|omake|ova)\b/i.test(String(t || ''))) &&
        allRels.some((r) => r?.relationType === 'PARENT' && String(r?.format || '').toUpperCase() === 'ONA' && Number(r?.episodes) >= 6)
      const directParents = allRels.filter((r) => r?.relationType === 'PARENT' &&
        (['TV', 'TV_SHORT', 'MOVIE', 'OVA'].includes(String(r?.format || '').toUpperCase()) ||
          (isParentOnaExtra && String(r?.format || '').toUpperCase() === 'ONA' && Number(r?.episodes) >= 6)))
      const isDeclaredDecimalSpecial = fmtUpper === 'SPECIAL' && Number(target?.episodes) === 1 &&
        rawTargetTitles.some((t) => /\b(?:episode|ep\.?)\s*0*\d{1,2}\.[1-9]\b/i.test(String(t || '')))
      const isAltOvaPilotSpecial = fmtUpper === 'SPECIAL' && Number(target?.episodes) === 1 &&
        rawTargetTitles.some((t) => /\bpilot(?:\s+film)?\s*$/i.test(String(t || '').trim()))
      const isChainedOneEpOva = fmtUpper === 'OVA' && Number(target?.episodes) === 1 &&
        !directParents.length &&
        allRels.some((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === 'OVA' && Number(r?.episodes) === 1)
      const isPlusOnePrequelOva = fmtUpper === 'OVA' && Number(target?.episodes) === 1 &&
        allRels.length === 1 && allRels[0]?.relationType === 'PREQUEL' && String(allRels[0]?.format || '').toUpperCase() === 'OVA' &&
        rawTargetTitles.some((t) => /\bplus\s+0*1\s*$/i.test(String(t || '')))
      const isSolePrequelOvaSpecial = fmtUpper === 'SPECIAL' && Number(target?.episodes) === 1 &&
        allRels.length === 1 && allRels[0]?.relationType === 'PREQUEL' && String(allRels[0]?.format || '').toUpperCase() === 'OVA' &&
        Number(allRels[0]?.episodes) >= 2
      const isSequelMultiEpOna = fmtUpper === 'ONA' && Number(target?.episodes) >= 2 &&
        allRels.some((r) => r?.relationType === 'PREQUEL' && ['ONA', 'TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
      const relParents = isChainedMovie
        ? allRels.filter((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === 'MOVIE')
        : (directParents.length ? directParents : allRels.filter((r) =>
          (['OTHER', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === 'MOVIE') ||
          (r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase())) ||
          ((isPlusOnePrequelOva || isSolePrequelOvaSpecial) && r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === 'OVA') ||
          (isDeclaredDecimalSpecial && r?.relationType === 'ALTERNATIVE' && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase())) ||
          (isAltOvaPilotSpecial && r?.relationType === 'ALTERNATIVE' && ['OVA', 'MOVIE'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) === 1) ||
          (r?.relationType === 'SEQUEL' && fmtUpper === 'SPECIAL' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))))
      const hasSequelTvParent = !isChainedMovie && !directParents.length && relParents.some((r) => r?.relationType === 'SEQUEL' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
      // R656-1: Extend sole-prequel TV pack query to 1-ep `SPECIAL` & `TV_SHORT` prequels (`POPEE the Performer Countdown Special` -> `Popee the Performer DVDRIP`).
      const isSolePrequelTvOva = ['OVA', 'SPECIAL'].includes(fmtUpper) && Number(target?.episodes) === 1 &&
        allRels.length === 1 && allRels[0]?.relationType === 'PREQUEL' &&
        ['TV', 'TV_SHORT'].includes(String(allRels[0]?.format || '').toUpperCase()) &&
        Number(allRels[0]?.episodes) >= 6
      const targetHasCodedEx = (Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : target?.titles || []).some((t) => /\bEX\s*0*\d{1,2}\b/i.test(String(t || '')))
      const isFeatureSpecial = fmtUpper === 'SPECIAL' && Number(target?.episodes) === 1 && Number(target?.duration) >= 60
      const isMultiEpOmakeSpecial = fmtUpper === 'SPECIAL' && Number(target?.episodes) >= 2 &&
        directParents.length === 1 && ['TV', 'TV_SHORT', 'OVA'].includes(String(directParents[0]?.format || '').toUpperCase()) &&
        rawTargetTitles.some((t) => /\bomake\b/i.test(String(t || ''))) &&
        !allRels.some((r) => r !== directParents[0] && String(r?.format || '').toUpperCase() === 'SPECIAL')
      const ownLeadWords = new Set((Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : target?.titles || [])
        .map((t) => asciiOf(t).trim().split(/\s+/)[0] || '').map(fkOf).filter((w) => w.length >= 7))
      const franchiseStems = []
      const seenFran = new Set()
      const seenFranRaw = new Set()
      const addFranStem = (rawStem, allowSingle = false, preserveVulgarFraction = false, minFk = 6) => {
        const clean = (preserveVulgarFraction ? String(rawStem || '') : asciiOf(rawStem))
          .replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
        const fk = fkOf(clean)
        const rawKey = clean.toLowerCase()
        if (!clean || fk.length < minFk || seenFranRaw.has(rawKey)) return
        if (preserveVulgarFraction ? askedRawStems.has(rawKey) : ((!isParentSerialMovie && askedStems.has(fk)) || seenFran.has(fk))) return
        if (!allowSingle && clean.split(/\s+/).length < 2 && fk.length < 10 && !ownLeadWords.has(fk)) return
        seenFran.add(fk)
        seenFranRaw.add(rawKey)
        franchiseStems.push(clean)
      }
      if (isChainedOneEpOva) {
        const ovaPeers = allRels.filter((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === 'OVA' && Number(r?.episodes) === 1)
        for (const t of rawTargetTitles) {
          const colonHead = /^([^:：]+)\s*[:：]\s+.+$/.exec(String(t || '').trim())?.[1]?.trim()
          const hk = fkOf(colonHead)
          if (colonHead && hk.length >= 6 && ovaPeers.every((r) => (r?.titles || []).some((rt) => fkOf(rt).startsWith(hk)))) {
            addFranStem(colonHead, true, false, 6)
          }
        }
      }
      if (isChainedMovie) {
        for (const t of rawTargetTitles) {
          const s = String(t || '').trim()
          const colonHead = /^([^:：]+)[:：]\s+.+$/.exec(s)?.[1]?.trim()
          if (colonHead && fkOf(colonHead).length >= 4 &&
              relParents.some((r) => (r?.titles || []).some((rt) => fkOf(String(rt || '').split(/[:：]/)[0]) === fkOf(colonHead)))) {
            addFranStem(colonHead, true, false, 4)
          }
          const numBase = /^(.+?)\s+[1-9]\s*$/.exec(s)?.[1]?.trim()
          if (numBase && fkOf(numBase).length >= 10) {
            const spacedNum = numBase.replace(/\b([A-Za-z]{4,})(0\d{2,})\b/g, '$1 $2')
            if (spacedNum !== numBase) addFranStem(spacedNum, false)
            addFranStem(numBase, false)
          }
        }
      }
      for (const rel of isChainedMovie ? [] : relParents) {
        for (const raw of rel?.titles || []) {
          const s = String(raw || '').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019☆★♪♫♥♡∽]/.test(s)) continue
          // R156-2: When a SPECIAL has a SEQUEL TV series whose title carries punctuation (`ef: a tale of melodies.`),
          // also ask a punctuation-free full stem (`ef a tale of melodies`) and its subtitle stem (`a tale of melodies`)
          // so multi-season packs whose listing uses `-` or omits trailing periods surface and replace SeaDex stand-ins.
          if (hasSequelTvParent) {
            const punctFree = asciiOf(s).replace(/[:：~～]+/g, ' ').replace(/\.+\s*$/, '').replace(/\s+/g, ' ').trim()
            if (punctFree && fkOf(punctFree).length >= 10) {
              const pfk = fkOf(punctFree)
              if (!seenFran.has(pfk)) { seenFran.add(pfk); franchiseStems.push(punctFree) }
            }
            const afterColon = /^[^:：~～]{1,6}\s*[:：~～]\s*(.+)$/.exec(s)?.[1]?.replace(/\.+\s*$/, '').trim()
            if (afterColon && fkOf(afterColon).length >= 10) addFranStem(afterColon, false)
          }
          // R196-3a: For a multi-ep `Omake` SPECIAL with a sole colon-subtitled PARENT (`Nadia: The Secret of Blue Water`),
          // preserve the full parent title alongside the stripped head so standalone `Omakes 1-N` packs surface.
          if (isMultiEpOmakeSpecial && /^[^:：]+\s*[:：]\s+.+$/.test(s)) {
            addFranStem(s, false)
          }
          const base = s
            .replace(/\s*[:：]\s+.+$/, '')
            .replace(/\s*\((?:19|20)\d{2}\)\s*$/, '')
            .replace(/\s+(?:\d+(?:st|nd|rd|th)\s+season|season\s+\d+|dai\s+(?:ni|san|yon)\s+ki|\+\s*plus|\d{1,2})\s*$/i, '')
            .trim()
          addFranStem(base, isParentSerialMovie)
          // R175-2: Preserve distinct Unicode vulgar fraction parent stems (`Ranma ½` vs `Ranma 1/2`), which Nyaa indexes separately.
          if (/[½¼¾]/.test(base)) addFranStem(base, false, true)
          if (/\b1\/2\b/.test(base)) addFranStem(base.replace(/\b1\/2\b/g, '½'), false, true)
          // R179-2: When a `新`-native (`Shin <Romaji>`) parent's English title uses `<Base> II`, fansubs commonly
          // translate `新` literally as `New <Base>` (`The New Prince of Tennis Specials` for `Shin Tennis no Ouji-sama OVA`).
          if ((target?.nativeTitles || []).some((n) => /^新/.test(String(n || '').trim())) &&
              (rel?.titles || []).some((rt) => /^shin\s+/i.test(String(rt || '').trim()))) {
            const iiM = /^(?:the\s+)?(.+?)\s+II\s*$/i.exec(s)
            if (iiM && !/\bnew\b/i.test(iiM[1]) && fkOf(iiM[1]).length >= 6) {
              addFranStem(`New ${iiM[1].trim()}`, false)
            }
          }
          if (isFeatureSpecial && /\b3rd\b/i.test(base)) addFranStem(base.replace(/\b3rd\b/i, 'Third'), false)
          // R261-1: Feature-length SPECIAL whose parent uses a trailing Roman ordinal (`Lupin III`) may be packed under its
          // spelled-out English ordinal (`Lupin the Third - 22 Movie Pack`).
          if (isFeatureSpecial && /\bIII\s*$/i.test(base)) addFranStem(base.replace(/\bIII\s*$/i, 'the Third'), false)
          const beforeMovie = base.replace(/\s+(?:the\s+)?movie\b.*$/i, '').trim()
          if (beforeMovie && beforeMovie !== base) addFranStem(beforeMovie, true)
          const words = asciiOf(base).split(/\s+/).filter(Boolean)
          if (words.length >= 3) {
            const twoWord = `${words[0]} ${words[1]}`
            if (fkOf(twoWord).length >= 10) addFranStem(twoWord, false)
          }
        }
      }
      // R262-1: Short multi-ep ONA/OVA/SPECIAL (`duration <= 5`) with a sole TV/TV_SHORT PARENT is often compiled as a
      // single BD extra track inside the parent TV's compact `(BD, 720p)` pack, so include `BD` in `packClause`.
      const isShortParentTvExtra = ['ONA', 'OVA', 'SPECIAL'].includes(fmtUpper) && Number(target?.episodes) >= 2 &&
        Number(target?.duration) > 0 && Number(target?.duration) <= 5 &&
        directParents.length === 1 && ['TV', 'TV_SHORT'].includes(String(directParents[0]?.format || '').toUpperCase())
      const packClause = (isChainedMovie || isParentSerialMovie) ? '(Movies|Movie|Trilogy|Complete|Collection|Batch)'
        : isDeclaredDecimalSpecial ? '(BD|BDRip|S1|S01|Season|Extras|Specials|OVA|OVAs|Complete|Collection|Batch)'
          : (targetHasCodedEx || isSolePrequelTvOva) ? '(DVD|DVDRip|BD|BDRip|Extras|Specials|OVA|OVAs|Complete|Collection|Batch)'
            : (hasSequelTvParent || isSequelMultiEpOna || isParentOnaExtra || isShortParentTvExtra) ? '(BD|Season|S01|Extras|Specials|OVA|OVAs|Complete|Collection|Batch)'
              : isMultiEpOmakeSpecial ? '(Omake|Omakes|Extras|Specials|OVA|OVAs|Complete|Collection|Batch)'
                : isFeatureSpecial ? '(Movie|Movies|Extras|Specials|OVA|OVAs|Complete|Collection|Batch)'
                  : '(Extras|Specials|OVA|OVAs|Complete|Collection|Batch)'
      for (const stem of franchiseStems.slice(0, 4)) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const q = `("${stem.replace(/"/g, '')}") ${packClause}`
          let rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
          if (!rows?.length && isSolePrequelTvOva && rssOpts?.category === '1_2' && !halted()) {
            if (gap) await pacingOf(ctx).sleep(gap)
            rows = await ask('searchNyaa', q, { ...rssOpts, category: '1_0' }, 'or_parent_franchise_pack')
          }
          if (!rows?.length) continue
          console.log(`[cascade] nyaa parent-franchise-pack "${stem}" → ${rows.length} row(s)`)
          queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
          if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
        } catch (e) {
          debug('parent-franchise-pack fallback failed', stem, e)
        }
      }
      // R257-1a: When a multi-ep SPECIAL has a sole direct numbered-season TV/TV_SHORT PARENT (`<Base> 2..9`) whose
      // bare `or_parent_stem` query hit the 75-row recency cap and still yielded no seeded acceptable release, query
      // the unstripped numbered parent stem with disc-pack words (`BD|BDRip|Blu-ray|BluRay|DVD|DVDRip`) so older
      // BD/DVD season packs holding that season's bundled specials/OVAs surface as parent-name leads.
      if (!halted() && fmtUpper === 'SPECIAL' && Number(target?.episodes) >= 2 &&
          directParents.length === 1 && ['TV', 'TV_SHORT'].includes(String(directParents[0]?.format || '').toUpperCase()) &&
          Number(directParents[0]?.episodes) >= 6 &&
          queryHits.some((h) => h.role === 'or_parent_stem' && h.count >= 75) &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const numberedParentStems = []
        const seenNumParent = new Set()
        for (const raw of directParents[0]?.titles || []) {
          const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
          const nm = /^(.+?)\s+([2-9])\s*$/.exec(clean)
          if (!nm || /[^\u0000-\u024F]/.test(clean) || fkOf(nm[1]).length < 6) continue
          const fk = fkOf(clean)
          if (seenNumParent.has(fk)) continue
          seenNumParent.add(fk)
          numberedParentStems.push(clean)
        }
        for (const stem of numberedParentStems.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `("${stem.replace(/"/g, '')}") (BD|BDRip|Blu-ray|BluRay|DVD|DVDRip)`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa numbered-parent-disc-pack "${stem}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('numbered-parent-disc-pack fallback failed', stem, e)
          }
        }
        // R283-1a: Multi-season BD archives often use shorthand season labels (`<Base> (S01-S03)`, `<Base> S3`)
        // instead of spelled-out `"<Base> Season 3"`, so when the spelled-out disc-pack queries still find no seeded
        // acceptable release, ask the matching `("<Base>") (S0N|SN) (BD|BDRip|...)` query for numbered-season parents.
        if (!halted() && !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
          const shortSeasonQueries = []
          const seenShortSeason = new Set()
          for (const raw of directParents[0]?.titles || []) {
            const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
            const sm = /^(.+?)\s+(?:season\s+([2-9])|([2-9])(?:nd|rd|th)\s+season)\s*$/i.exec(clean)
            if (!sm || /[^\u0000-\u024F]/.test(clean)) continue
            const base = sm[1].trim()
            const n = sm[2] || sm[3]
            if (fkOf(base).length < 6) continue
            const sk = `${fkOf(base)}|${n}`
            if (seenShortSeason.has(sk)) continue
            seenShortSeason.add(sk)
            shortSeasonQueries.push({ base, n })
          }
          for (const { base, n } of shortSeasonQueries.slice(0, 2)) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (halted()) break
            try {
              const sPad = String(n).padStart(2, '0')
              const q = `("${base.replace(/"/g, '')}") (S${sPad}|S${n}) (BD|BDRip|Blu-ray|BluRay|DVD|DVDRip)`
              const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
              if (!rows?.length) continue
              console.log(`[cascade] nyaa numbered-parent-short-disc-pack "${base}" S${sPad} → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
              merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => /\bS0*1\s*[-~&+]\s*S?0*[2-9]\b/i.test(String(it?.title || '')) ? it : { ...it, idLead: true, parentNameLead: true }) : rows)
              if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
            } catch (e) {
              debug('numbered-parent-short-disc-pack fallback failed', base, n, e)
            }
          }
        }
      }
      // R258-1b: For a 1-ep OVA/SPECIAL with a direct PARENT serial (>= 6 eps) holding a sole same-year extra partner,
      // when still without any seeded acceptable release, query `<ParentHead> <OwnDistinctiveWord> (OVA|OVAs|...)` so
      // paired same-year bundles where the target is listed second (`Negima Haru and Natsu OVAS`) surface despite the
      // intervening partner word breaking contiguous quoted phrases (`"Negima Natsu"`).
      if (!halted() && ['OVA', 'SPECIAL'].includes(fmtUpper) && Number(target?.episodes) === 1 && Number(target?.year) > 0 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const targetId = Number(target?.anilistId)
        const targetYear = Number(target.year)
        const pairParents = directParents.filter((r) => ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6 &&
          (r.extras || []).filter((ex) => Number(ex?.id) !== targetId && Number(ex?.year) === targetYear && Number(ex?.premiered) >= 19000101).length === 1)
        const PAIR_Q_STOP = new Set(['the', 'and', 'ova', 'ovas', 'oad', 'oads', 'oav', 'oavs', 'special', 'specials', 'extra', 'extras', 'part', 'parts', 'vol', 'volume', 'episode', 'episodes', 'movie', 'movies', 'film', 'films', 'complete', 'batch', 'anime'])
        const pairQueries = []
        const seenPairQ = new Set()
        for (const par of pairParents) {
          const parTitles = par.titles || []
          const parWordSet = new Set(parTitles.flatMap((t) => (asciiOf(t).toLowerCase().match(/[a-z]{3,}/g) || [])))
          const headTokens = [...new Set(parTitles.map((t) => asciiOf(t).replace(/[!?☆★♪♫♥♡∽:：]+/g, ' ').trim().split(/\s+/)[0] || '').filter((w) => /^[A-Za-z]{5,}$/.test(w)))]
          const ownWords = [...new Set(rawTargetTitles.flatMap((t) => (asciiOf(t).match(/[A-Za-z]{4,}/g) || [])).filter((w) => {
            const lw = w.toLowerCase()
            return !parWordSet.has(lw) && !PAIR_Q_STOP.has(lw)
          }))]
          for (const head of headTokens.slice(0, 1)) {
            for (const ow of ownWords.slice(0, 2)) {
              const key = `${head.toLowerCase()}|${ow.toLowerCase()}`
              if (seenPairQ.has(key)) continue
              seenPairQ.add(key)
              pairQueries.push(`"${head}" "${ow}" (OVA|OVAs|OAD|OADs|Special|Specials)`)
            }
          }
        }
        for (const q of pairQueries.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa paired-ova-pack ${q} → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('paired-ova-pack fallback failed', q, e)
          }
        }
      }
      // R188-1a: For a continuous-numbered multi-ep ONA sequel (`>= 10` eps) with a multi-ep ONA PREQUEL (`>= 10` eps)
      // and SEQUEL ONA still without any seeded acceptable release, ask the top-seeded (`sort: 'seeders'`) prequel-stem
      // query so long-span continuous franchise archives (`Soul Land (Douluo Dalu) | 001-264`, pushed off recency page 1
      // by newer weekly uploads and lacking `Batch`/`Complete`) surface as parent-name leads.
      if (!halted() && isSequelMultiEpOna && Number(target?.episodes) >= 10 &&
          relParents.some((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === 'ONA' && Number(r?.episodes) >= 10) &&
          allRels.some((r) => r?.relationType === 'SEQUEL' && String(r?.format || '').toUpperCase() === 'ONA') &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const preqSeededStems = []
        const seenPreqSeeded = new Set()
        for (const rel of relParents) {
          if (rel?.relationType !== 'PREQUEL' || String(rel?.format || '').toUpperCase() !== 'ONA') continue
          for (const raw of rel?.titles || []) {
            const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s*[:：]\s+.+$/, '').replace(/\s+/g, ' ').trim()
            const fk = fkOf(clean)
            if (!clean || /[^\u0000-\u024F]/.test(clean) || fk.length < 6 || seenPreqSeeded.has(fk)) continue
            if (clean.split(/\s+/).length < 2 && fk.length < 10) continue
            seenPreqSeeded.add(fk)
            preqSeededStems.push(clean)
          }
        }
        for (const stem of preqSeededStems.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${stem.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, { ...rssOpts, sort: 'seeders' }, 'or_parent_stem_pack')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa parent-stem-seeded "${stem}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_stem_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('parent-stem-seeded fallback failed', stem, e)
          }
        }
      }
      // R185-2a: When a SPECIAL/OVA has a sole multi-ep TV/TV_SHORT/OVA PARENT with a 2-word title (`AIKa ZERO`)
      // whose quoted phrase misses factored franchise anthologies (`Agent AIKa [Complete + Special] ... Trial / Zero / R-16`),
      // ask one unquoted bag-of-words Complete/Collection/Batch query so the anthology surfaces as a parent-name lead.
      if (!halted() && ['SPECIAL', 'OVA'].includes(fmtUpper) && directParents.length === 1 &&
          Number(directParents[0]?.episodes) >= 2 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const seenUnquoted = new Set()
        for (const raw of directParents[0]?.titles || []) {
          const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
          if (!clean || /[^\u0000-\u024F]/.test(clean)) continue
          const words = clean.split(/\s+/).filter(Boolean)
          if (words.length !== 2 || fkOf(words[0]).length < 4 || fkOf(words[1]).length < 4) continue
          const uk = `${fkOf(words[0])} ${fkOf(words[1])}`
          if (seenUnquoted.has(uk)) continue
          seenUnquoted.add(uk)
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const isSoleSameYearParentOad = fmtUpper === 'OVA' && Number(target?.episodes) === 1 &&
              rawTargetTitles.some((t) => /\b(?:oad|ova)\b/i.test(String(t || ''))) &&
              ['TV', 'TV_SHORT'].includes(String(directParents[0]?.format || '').toUpperCase()) &&
              Number(directParents[0]?.episodes) >= 6 &&
              !(Number(directParents[0]?.year) >= 1970 && Number(target?.year) >= 1970 && Number(directParents[0].year) !== Number(target.year)) &&
              !allRels.some((r) => r !== directParents[0] && ['OVA', 'SPECIAL', 'ONA'].includes(String(r?.format || '').toUpperCase())) &&
              !(Array.isArray(directParents[0]?.extras) && directParents[0].extras.some((ex) => Number(ex?.id) !== Number(target?.anilistId)))
            const unqClause = isSoleSameYearParentOad ? '(BD|DVD|Complete|Collection|Batch)' : '(Complete|Collection|Batch)'
            const q = `${words[0].replace(/"/g, '')} ${words[1].replace(/"/g, '')} ${unqClause}`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa parent-franchise-pack unquoted "${clean}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('parent-franchise-pack unquoted fallback failed', clean, e)
          }
          break
        }
      }
      // R654-2: When an OVA/SPECIAL/ONA with a trailing `Mk`/`Mark` installment suffix (`Mobile Suit SD Gundam Mk. IV`)
      // still has no seeded acceptable release, query its bare Mk-stripped raw franchise stems so multi-installment
      // franchise collections (`MOBILE SUIT SD GUNDAM (1988-2010)`) surface even when synonym stems used the 2-query cap.
      if (!halted() && ['OVA', 'SPECIAL', 'ONA'].includes(fmtUpper) &&
          rawTargetTitles.some((t) => /\s+M(?:k\.?|ark)\s*[-–—.\s]?(?:[IVX]{1,4}|\d{1,2})\s*$/i.test(String(t || '').trim())) &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const seenMk = new Set(askedStems)
        for (const raw of rawTargetTitles) {
          const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
          const mkM = /^(.+?)\s+M(?:k\.?|ark)\s*[-–—.\s]?(?:[IVX]{1,4}|\d{1,2})\s*$/i.exec(clean)
          if (!mkM) continue
          const base = mkM[1].replace(/"/g, '').trim()
          const bk = fkOf(base)
          if (bk.length < 8 || seenMk.has(bk)) continue
          seenMk.add(bk)
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${base}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_stem')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa mk-franchise-stem "${base}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_stem', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('mk-franchise-stem fallback failed', base, e)
          }
        }
      }
      // R641-2: When a 1-ep OVA has a sole multi-ep OVA PARENT whose title splits on `!` / `:` (`Mahou Sensei Negima! Mou Hitotsu no Sekai`)
      // and no seeded acceptable release was found, query `"<Head>" "<Sub>" OVA` so packs inserting `OVA-N` between head and subtitle surface.
      if (!halted() && fmtUpper === 'OVA' && Number(target?.episodes) === 1 && directParents.length === 1 &&
          String(directParents[0]?.format || '').toUpperCase() === 'OVA' && Number(directParents[0]?.episodes) >= 2 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        for (const raw of directParents[0]?.titles || []) {
          const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
          const sm = /^(.+?)[!?:：]\s*(.+)$/.exec(clean)
          if (!sm) continue
          const head = sm[1].replace(/"/g, '').trim()
          const sub = sm[2].replace(/"/g, '').trim()
          if (fkOf(head).length < 8 || fkOf(sub).length < 8) continue
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${head}" "${sub}" OVA`
            const rows = await ask('searchNyaa', q, { ...rssOpts, category: rssOpts?.category === '1_1' ? '1_1' : '1_0' }, 'or_parent_franchise_pack')
            if (rows?.length) {
              console.log(`[cascade] nyaa parent-ova-split "${head}" "${sub}" → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
              merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
              break
            }
          } catch (e) {
            debug('parent-ova-split fallback failed', clean, e)
          }
          break
        }
      }
      // R648-2: 1-ep SPECIAL/MOVIE/OVA with a possessive creator title (`<Creator>'s <ShortTitle>`, e.g. `Osamu Tezuka's Self-Portrait`)
      // when still without any seeded acceptable release: query `"<Creator>"` across all anime categories so creator anthology packs
      // (`Osamu Tezuka Experimental Films BDRip (..., Selfportrait, ...)`) surface for exact manifest proof.
      if (!halted() && ['SPECIAL', 'MOVIE', 'OVA'].includes(fmtUpper) && Number(target?.episodes) === 1 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        for (const raw of [target?.title, target?.english, ...(target?.titles || []), ...(target?.rawSearchTitles || [])].filter(Boolean)) {
          const pm = /^([A-Za-z][A-Za-z.\- ]+?)'s\s+(.+)$/.exec(String(raw || '').normalize('NFKC').trim())
          if (!pm) continue
          const creator = pm[1].replace(/"/g, '').trim()
          const words = creator.split(/\s+/).filter((w) => /[A-Za-z]{2,}/.test(w))
          if (words.length < 2 || fkOf(creator).length < 8) continue
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${creator}" (Films|Works|Shorts|Anthology|Collection)`
            const rows = await ask('searchNyaa', q, { ...rssOpts, category: rssOpts?.category === '1_1' ? '1_1' : '1_0' }, 'or_parent_franchise_pack')
            if (rows?.length) {
              console.log(`[cascade] nyaa creator-possessive-anthology "${creator}" → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
              merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
              break
            }
          } catch (e) {
            debug('creator-possessive-anthology fallback failed', creator, e)
          }
          break
        }
      }
      // R650-3: 1-ep MOVIE in a PREQUEL/SEQUEL MOVIE chain whose titles share a `>=6`-char proper-noun/hyphenated token
      // (`Tora-chan` across `Suteneko Tora-chan`, `Tora-chan to Hanayome`, `Tora-chan no Kankan Mushi`): when still without
      // a seeded acceptable release, query `"<sharedToken>"` once so numbered trilogy packs (`Tora-chan 1-3 (1947-1950)`) surface.
      if (!halted() && fmtUpper === 'MOVIE' && Number(target?.episodes) === 1 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const chainMovies = allRels.filter((r) => ['PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()) && String(r?.format || '').toUpperCase() === 'MOVIE')
        if (chainMovies.length) {
          const tokRe = /[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*/g
          const ownToks = [...new Set([target?.title, target?.english, ...(target?.titles || [])].filter(Boolean).flatMap((t) => String(t).normalize('NFKC').match(tokRe) || []))]
            .filter((w) => fkOf(w).length >= 6 && !/^(?:gekijouban|movie|special|series|anime|story|legend|adventures|monogatari|densetsu)$/i.test(w))
          const sharedTok = ownToks.find((w) => {
            const wf = fkOf(w)
            return chainMovies.some((r) => (r?.titles || []).some((rt) => (String(rt).normalize('NFKC').match(tokRe) || []).some((rw) => fkOf(rw) === wf)))
          })
          if (sharedTok) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (!halted()) {
              try {
                const q = `"${sharedTok.replace(/"/g, '')}"`
                const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
                if (rows?.length) {
                  console.log(`[cascade] nyaa movie-chain-shared-head "${sharedTok}" → ${rows.length} row(s)`)
                  queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
                  merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
                }
              } catch (e) {
                debug('movie-chain-shared-head fallback failed', sharedTok, e)
              }
            }
          }
        }
      }
      // R284-1a: 1-ep SPECIAL crossover whose ONLY relations are CHARACTER serials (>= 2, e.g. Rumic World 50th
      // Anniversary Weekly Shonen Sunday 2008) is often bundled on one featured franchise's OVA/Special BD pack
      // spanning the target year (`Urusei Yatsura OVAs 01-12 (1985-2008)`). When still without any seeded acceptable
      // release, ask one year-anchored OVA/Special pack query per CHARACTER serial as an idLead/parentNameLead.
      if (!halted() && fmtUpper === 'SPECIAL' && Number(target?.episodes) === 1 && Number(target?.year) >= 1970 &&
          allRels.length >= 2 && allRels.every((r) => r?.relationType === 'CHARACTER') &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const tYear = Number(target.year)
        const charStems = []
        const seenChar = new Set()
        for (const r of allRels) {
          if (!['TV', 'TV_SHORT', 'OVA'].includes(String(r?.format || '').toUpperCase())) continue
          for (const raw of r?.titles || []) {
            const clean = asciiOf(raw).replace(/[☆★♪♫♥♡∽]/g, ' ').replace(/\s+/g, ' ').trim()
            const fk = fkOf(clean)
            if (!clean || /[^\u0000-\u024F]/.test(clean) || fk.length < 8 || seenChar.has(fk)) continue
            seenChar.add(fk)
            charStems.push(clean)
            break
          }
        }
        for (const stem of charStems.slice(0, 3)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `("${stem.replace(/"/g, '')}") (OVA|OVAs|Special|Specials) ${tYear}`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa character-crossover-pack "${stem}" ${tYear} → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('character-crossover-pack fallback failed', stem, e)
          }
        }
      }
    }
    // R159-2a / R667-3: For a long-running TV sequel (`absoluteEpisode >= 100`, `mappedSeason || seasonHint >= 2`) still without any
    // seeded acceptable release, also ask the top-seeded franchise complete/batch pack for its parent stems (plus shared
    // multi-word franchise head between target and prequel when `>= 10` chars, e.g. `Pocket Monsters`) so high-seeder
    // multi-season archives (pushed off date-sorted page 1 by newer weekly uploads) surface.
    if (ctx.answerDriven === true && !halted() && String(target?.format || '').toUpperCase() === 'TV' &&
        Number(target?.absoluteEpisode) >= 100 && Number(target?.mappedSeason || target?.seasonHint) >= 2 &&
        !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
      const packStems667 = [...stems.slice(0, 2)]
      const ownWords667 = String(target?.title || '').normalize('NFKC').replace(/[:!?☆♪★()\[\]'"~–—]+/g, ' ').trim().split(/\s+/).filter(Boolean)
      if (ownWords667.length >= 3) {
        const twoWordHead = ownWords667.slice(0, 2).join(' ')
        const headLow = twoWordHead.toLowerCase()
        if (twoWordHead.length >= 10 && !packStems667.some((s) => s.toLowerCase() === headLow) &&
            (target?.relatedTitles || []).some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' &&
              (r?.titles || []).some((pt) => String(pt || '').normalize('NFKC').toLowerCase().startsWith(headLow + ' ')))) {
          packStems667.push(twoWordHead)
        }
      }
      for (const stem of packStems667) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const q = `("${stem.replace(/"/g, '')}") (Batch|Complete|Ultimate)`
          const rows = await ask('searchNyaa', q, { ...rssOpts, sort: 'seeders' }, 'or_parent_stem_pack')
          if (!rows?.length) continue
          console.log(`[cascade] nyaa parent-stem-pack "${stem}" → ${rows.length} row(s)`)
          queryHits.push({ q, role: 'or_parent_stem_pack', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
          if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
        } catch (e) {
          debug('parent-stem-pack fallback failed', stem, e)
        }
      }
    }
    // R651-2/3: Pre-1975 classic Japanese animation short films (`Nihon Art Animation Eiga Senshuu`,
    // `Japanese Anime Classic Collection`) and standalone 1995-2020 independent animation films
    // (`L'Animation indépendante japonaise`): when still without a seeded acceptable release, query the matching
    // anthology box sets once so exact-own-title file proof can pick the film cleanly.
    if (ctx.answerDriven === true && !halted() &&
        ['MOVIE', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
        !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
      const fmt651 = String(target?.format || '').toUpperCase()
      const ty651 = Number(target?.year)
      const rels651 = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
      const noCoreRel651 = !rels651.some((r) => ['PARENT', 'PREQUEL', 'SEQUEL', 'ALTERNATIVE'].includes(String(r?.relationType || '').toUpperCase()))
      const noParentPreqSeq664 = !rels651.some((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()))
      const preqSeq665 = rels651.filter((r) => ['PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()))
      const altRels665 = rels651.filter((r) => String(r?.relationType || '').toUpperCase() === 'ALTERNATIVE')
      const onlyOneEpMovieChain665 = fmt651 === 'MOVIE' && preqSeq665.length > 0 && altRels665.length === 0 &&
        !rels651.some((r) => String(r?.relationType || '').toUpperCase() === 'PARENT') &&
        preqSeq665.every((r) => String(r?.format || '').toUpperCase() === 'MOVIE' && Number(r?.episodes) === 1)
      const colorRe665 = /\(\s*(?:colou?r\s*(?:version|ban|ver\.?)|カラー版)\s*\)\s*$/i
      const colorPairAlt665 = fmt651 === 'MOVIE' && noParentPreqSeq664 && altRels665.length === 1 &&
        String(altRels665[0]?.format || '').toUpperCase() === 'MOVIE' && Number(altRels665[0]?.episodes) === 1 && (
          (target?.titles || []).some((t) => colorRe665.test(String(t || ''))) !==
          (altRels665[0]?.titles || []).some((t) => colorRe665.test(String(t || '')))
        )
      const hasPossessiveAuthor664 = noParentPreqSeq664 && (target?.titles || []).some((t) => /[A-Za-z]{4,}\s+[A-Za-z]{4,}'s\s+/i.test(String(t || '')))
      const disjointMovieAlt666 = fmt651 === 'MOVIE' && noParentPreqSeq664 && altRels665.length > 0 &&
        altRels665.every((r) => String(r?.format || '').toUpperCase() === 'MOVIE' && Number(r?.episodes) === 1) &&
        (target?.titles || []).some((t) => String(t || '').replace(/[^a-z0-9]/gi, '').length >= 16) && (() => {
          const altToks = new Set(altRels665.flatMap((r) => r?.titles || []).flatMap((t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4)))
          const ownToks = new Set((target?.titles || []).flatMap((t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4)))
          return ![...ownToks].some((w) => altToks.has(w))
        })()
      const distantNonMovieAlt667 = fmt651 === 'MOVIE' && noParentPreqSeq664 && altRels665.length > 0 &&
        ty651 >= 1917 && ty651 <= 1970 &&
        altRels665.every((r) => String(r?.format || '').toUpperCase() !== 'MOVIE' && Number(r?.year) >= ty651 + 25) &&
        (target?.titles || []).some((t) => String(t || '').replace(/[^a-z0-9]/gi, '').length >= 9)
      const anthQueries651 = []
      if ((fmt651 === 'MOVIE' || (fmt651 === 'SPECIAL' && noCoreRel651)) && ty651 >= 1917 && ty651 <= 1975) anthQueries651.push('("Art Animation"|"Eiga Senshuu"|"Anime Classic Collection"|"Roots of Japanese Anime")')
      if (fmt651 === 'MOVIE' && ty651 >= 1976 && ty651 <= 2020 && noCoreRel651) anthQueries651.push('("Animation indépendante"|"Independent Animation"|"Art Animation"|"Animactions")')
      if (noCoreRel651 || hasPossessiveAuthor664 || onlyOneEpMovieChain665 || colorPairAlt665 || disjointMovieAlt666 || distantNonMovieAlt667) anthQueries651.push('("Sakuhinshuu"|"Sakuhin Shuu"|"作品集"|"フィルムズ"|"A Portrait of"|"Dark Side Animation"|"Kokou no Tensai")')
      for (const anthQ of anthQueries651) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const rows = await ask('searchNyaa', anthQ, rssOpts, 'or_parent_franchise_pack')
          if (rows?.length) {
            console.log(`[cascade] nyaa animation-anthology-box ${anthQ.slice(0, 44)} → ${rows.length} row(s)`)
            queryHits.push({ q: anthQ, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, rows.map((it) => ({ ...it, idLead: true, parentNameLead: true, blindAnthologyLead: true })))
          }
        } catch (e) {
          debug('animation-anthology-box fallback failed', anthQ, e)
        }
      }
    }
    // R669-2: Standalone multi-ep `TV_SHORT`/`OVA`/`SPECIAL` (`2..12` eps, zero core relations) carrying ordered own
    // episode synonyms: query auteur `Sakuhinshuu` anthologies when still without a seeded acceptable release (`Karo to Piyobpt`, #7445).
    if (ctx.answerDriven === true && !halted() &&
        ['TV_SHORT', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) >= 2 && Number(target?.episodes) <= 12 &&
        !(target?.relatedTitles || []).some((r) => ['PARENT', 'PREQUEL', 'SEQUEL', 'ALTERNATIVE'].includes(String(r?.relationType || '').toUpperCase())) &&
        (target?.rawSearchTitles || []).length > Number(target?.episodes) &&
        !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (!halted()) {
        try {
          const q = '("Sakuhinshuu"|"Sakuhin Shuu"|"作品集")'
          const rows = await ask('searchNyaa', q, rssOpts, 'or_parent_franchise_pack')
          if (rows?.length) {
            console.log(`[cascade] nyaa sakuhinshuu-ep-synonyms → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, rows.map((it) => ({ ...it, idLead: true, parentNameLead: true, blindAnthologyLead: true })))
          }
        } catch (e) {
          debug('sakuhinshuu-ep-synonyms fallback failed', e)
        }
      }
    }
    // R669-3: Standalone 1-ep `OVA`/`SPECIAL` (`>=18`-alnum unique own title, zero anime relations) linking a `PARENT`
    // source `MANGA`/`NOVEL`: query parent source BD-BOX/Complete packs when still without a seeded acceptable release (`PuriGorota`, #5656).
    if (ctx.answerDriven === true && !halted() &&
        ['OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
        Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
        !(target?.relatedTitles || []).length && (target?.parentSourceTitles || []).length > 0 &&
        (target?.rawSearchTitles || target?.titles || []).some((t) => String(t || '').replace(/[^a-z0-9]/gi, '').length >= 18) &&
        !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
      for (const pst of (target.parentSourceTitles || []).slice(0, 2)) {
        const cleanPst = String(pst || '').replace(/"/g, '').trim()
        if (cleanPst.length < 6) continue
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const q = `("${cleanPst}") (BD-BOX|Complete|OVA|Specials)`
          const rows = await ask('searchNyaa', q, { ...rssOpts, sort: 'seeders' }, 'or_parent_franchise_pack')
          if (rows?.length) {
            console.log(`[cascade] nyaa parent-source-bdbox "${cleanPst}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_parent_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          }
          if (!halted()) {
            const rawRows = await ask('searchNyaa', q, { ...rssOpts, category: RAW_CATEGORY, sort: 'seeders' }, 'raw_parent_stem')
            if (rawRows?.length) {
              console.log(`[cascade] nyaa raw parent-source-bdbox "${cleanPst}" → ${rawRows.length} row(s)`)
              queryHits.push({ q, role: 'raw_parent_stem', count: rawRows.length })
              merged = mergeByHash(merged, merged.length > 0 ? rawRows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rawRows)
              if (await hasAcceptableRelease(rawRows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
            }
          }
        } catch (e) {
          debug('parent-source-bdbox fallback failed', cleanPst, e)
        }
      }
    }
    // R678-2: Space-split closed-compound word join fallback (`Yuuwaku COUNT DOWN` -> `"Yuuwaku Countdown"`):
    // catalog titles often split English compounds with a space while torrent listings spell the closed compound;
    // ask up to 2 joined-compound queries when no seeded row in `merged` carries the joined compound yet.
    if (ctx.answerDriven === true && !halted()) {
      const compoundRe = /\b(count)\s+(down)\b|\b(night)\s+(mare)\b|\b(over)\s+(flow)\b|\b(time)\s+(out)\b|\b(break)\s+(down)\b|\b(show)\s+(down)\b|\b(stand)\s+(by)\b|\b(black)\s+(out)\b|\b(lock)\s+(down)\b|\b(play)\s+(back)\b|\b(cross)\s+(over)\b|\b(side)\s+(story)\b|\b(high)\s+(school)\b|\b(girl)\s+(friend)\b|\b(boy)\s+(friend)\b|\b(star)\s+(light)\b|\b(moon)\s+(light)\b|\b(fire)\s+(works)\b|\b(day)\s+(dream)\b|\b(power)\s+(up)\b|\b(kick)\s+(off)\b|\b(under)\s+(ground)\b|\b(back)\s+(ground)\b|\b(sound)\s+(track)\b|\b(work)\s+(out)\b|\b(after)\s+(school)\b|\b(master)\s+(piece)\b/gi
      const rawList678 = Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : (target?.titles || [])
      const compQueries = []
      const seenComp = new Set()
      for (const t of rawList678) {
        const cleaned = String(t || '').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
        if (!cleaned || /[^\u0000-\u024F\u2018\u2019]/.test(cleaned)) continue
        let joinedWord = ''
        const joined = cleaned.replace(compoundRe, (...args) => {
          const pairs = args.slice(1, -2).filter(Boolean)
          joinedWord = (pairs[0] + pairs[1]).toLowerCase()
          return pairs[0] + pairs[1].toLowerCase()
        })
        if (!joinedWord || joined === cleaned) continue
        const key = joined.toLowerCase()
        if (seenComp.has(key)) continue
        const alreadyHasSeeded = merged.some((it) => Number(it?.seeders) > 0 && String(it?.title || '').toLowerCase().includes(joinedWord))
        if (alreadyHasSeeded) continue
        seenComp.add(key)
        compQueries.push(joined)
      }
      for (const cq of compQueries.slice(0, 2)) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const q = `"${cq.replace(/"/g, '')}"`
          const rows = await ask('searchNyaa', q, rssOpts, 'or_compound_join')
          if (!rows?.length) continue
          console.log(`[cascade] nyaa compound-join "${cq}" → ${rows.length} row(s)`)
          queryHits.push({ q, role: 'or_compound_join', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
        } catch (e) {
          debug('compound-join fallback failed', cq, e)
        }
      }
    }
    // R163-1: When no seeded acceptable release has been found yet, ask up to 2 Hepburn long-vowel-collapsed
    // (`ou -> o`, `uu -> u`) title / distinctive post-colon subtitle variants so releases that drop Japanese
    // macrons (`Tendo-ke no Oyobidenai Yatsura` for `Tendou-ke no Oyobidenai Yatsura!`) surface for verification.
    if (ctx.answerDriven === true && !halted() &&
        !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
      const fkOf = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      const rawList = Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : (target?.titles || [])
      const macQueries = []
      const seenMac = new Set()
      const addMac = (s) => {
        const cleaned = String(s || '').replace(/\//g, ' ').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
        if (!cleaned || /[^\u0000-\u024F\u2018\u2019]/.test(cleaned)) return
        const collapsed = cleaned.replace(/ou/gi, 'o').replace(/uu/gi, 'u')
        if (collapsed === cleaned) return
        const fk = fkOf(collapsed)
        if (fk.length < 12 || seenMac.has(fk)) return
        seenMac.add(fk)
        macQueries.push(collapsed)
      }
      for (const t of rawList) {
        const sub = /^[^:：]+[:：]\s*(.+)$/.exec(String(t || '').trim())?.[1]
        if (sub) addMac(sub)
        addMac(t)
      }
      for (const mq of macQueries.slice(0, 2)) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const q = `"${mq.replace(/"/g, '')}"`
          const rows = await ask('searchNyaa', q, rssOpts, 'or_macron_variant')
          if (!rows?.length) continue
          console.log(`[cascade] nyaa macron-variant "${mq}" → ${rows.length} row(s)`)
          queryHits.push({ q, role: 'or_macron_variant', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
          if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
        } catch (e) {
          debug('macron-variant fallback failed', mq, e)
        }
      }
      // R181-1: Real Nyaa indexes `Word:` as its own token, so `"Bleach: Jump Festa 2008"` and `"Bleach - Jump Festa 2008"`
      // both miss a release titled `Bleach Jump Festa 2008`. Ask up to 2 colon-to-space Latin title variants only when
      // earlier queries returned zero seeded acceptable releases.
      if (!(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const colonQueries = []
        const seenColon = new Set()
        for (const t of rawList) {
          const s = String(t || '').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || !/(?<=[A-Za-z0-9])\s*:\s+(?=[A-Za-z0-9])/.test(s)) continue
          const spaced = s.replace(/(?<=[A-Za-z0-9])\s*:\s+(?=[A-Za-z0-9])/g, ' ').replace(/\s+/g, ' ').trim()
          const fk = fkOf(spaced)
          if (fk.length < 10 || seenColon.has(fk)) continue
          seenColon.add(fk)
          colonQueries.push(spaced)
        }
        // Prefer shorter distinctive titles first (`Bleach Jump Festa 2008` before long subtitles).
        colonQueries.sort((a, b) => a.length - b.length)
        for (const cq of colonQueries.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${cq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_colon_space')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa colon-space "${cq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_colon_space', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('colon-space fallback failed', cq, e)
          }
        }
      }
      // R225-3: CamelCase-spaced title fallback (`Precure All Stars GoGo Dream Live!` -> `Precure All Stars Go Go Dream Live!`):
      // Nyaa indexes `GoGo` and `Go Go` as distinct tokens; ask up to 2 camelCase-split variants only when earlier queries
      // returned zero seeded acceptable releases.
      if (!halted() && !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const camelQueries = []
        const seenCamel = new Set()
        for (const t of rawList) {
          const s = String(t || '').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || !/[a-z][A-Z]/.test(s)) continue
          const split = s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim()
          const fk = fkOf(split)
          if (fk.length < 10 || seenCamel.has(fk) || split.toLowerCase() === s.toLowerCase()) continue
          seenCamel.add(fk)
          camelQueries.push(split)
        }
        for (const cq of camelQueries.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${cq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_camelcase_split')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa camelcase-split "${cq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_camelcase_split', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('camelcase-split fallback failed', cq, e)
          }
        }
      }
      // R264-1: Hyphen-joined compound title fallback (`DAYS: Touin Gakuen-sen!` -> `Touin Gakuensen` /
      // `DAYS: Touin Gakuensen`): Nyaa indexes `Gakuen-sen` and `Gakuensen` as distinct tokens; ask up to 2
      // hyphen-joined Latin variants only when earlier queries returned zero seeded acceptable releases.
      if (!halted() && !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const hyphenQueries = []
        const seenHyphen = new Set()
        const addHyphen = (s) => {
          const cleaned = String(s || '').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
          if (!cleaned || /[^\u0000-\u024F\u2018\u2019]/.test(cleaned) || !/[A-Za-z]{2,}-[a-z]{2,}/.test(cleaned)) return
          const joined = cleaned.replace(/([A-Za-z]{2,})-([a-z]{2,})/g, '$1$2')
          if (joined === cleaned) return
          const fk = fkOf(joined)
          if (fk.length < 10 || seenHyphen.has(fk)) return
          seenHyphen.add(fk)
          hyphenQueries.push(joined)
        }
        for (const t of rawList) {
          const sub = /^[^:：]+[:：]\s*(.+)$/.exec(String(t || '').trim())?.[1]
          if (sub) addHyphen(sub)
          addHyphen(t)
        }
        for (const hq of hyphenQueries.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${hq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_hyphen_join')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa hyphen-join "${hq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_hyphen_join', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('hyphen-join fallback failed', hq, e)
          }
        }
      }
      // R265-1: Milestone anniversary expansion fallback (`Digimon Adventure: 20th Memorial Story` ->
      // `"Digimon Adventure 20th Anniversary"`): catalog titles abbreviate decade milestones as `10th`/`20th`/`30th`
      // while fansubbers write `20th Anniversary`; ask up to 2 expanded queries when no seeded row in `merged`
      // carries that milestone ordinal yet (prevents bare parent-series batches from masking the anniversary entry).
      if (!halted()) {
        const annivQueries = []
        const seenAnniv = new Set()
        for (const t of rawList) {
          const cleaned = String(t || '').replace(/[:：]+/g, ' ').replace(/\s+/g, ' ').trim()
          if (!cleaned || /[^\u0000-\u024F\u2018\u2019]/.test(cleaned)) continue
          const am = /^(.+?)\s+((?:10|15|20|25|30|35|40|45|50)th)\b(?!\s*anniversary\b)/i.exec(cleaned)
          if (!am) continue
          const head = am[1].trim()
          if (fkOf(head).length < 6) continue
          const ord = am[2]
          const ordRe = new RegExp(`\\b${ord}\\b`, 'i')
          if (merged.some((it) => Number(it?.seeders) > 0 && ordRe.test(String(it?.title || '')))) continue
          const expanded = `${head} ${ord} Anniversary`
          const fk = fkOf(expanded)
          if (seenAnniv.has(fk)) continue
          seenAnniv.add(fk)
          annivQueries.push(expanded)
        }
        for (const aq of annivQueries.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${aq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_anniversary_expand')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa anniversary-expand "${aq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_anniversary_expand', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('anniversary-expand fallback failed', aq, e)
          }
        }
      }
      // R229-2: Exact-spacing colon-head fallback (`Yarichin Kateikyoushi Netori Houkoku: Dosukebe Kyonyuu Oyakodon` ->
      // `"Yarichin Kateikyoushi Netori Houkoku"`): when a colon-headed title's pre-colon head (`>= 2` words, `>= 10` alnum)
      // has a distinct whitespace tokenization from every phrase already queried (e.g. `Kateikyoushi` vs `katei kyoushi`
      // collapsed by `foldAlnum`), ask up to 2 exact-spacing heads on the routed tracker when still without a seeded match.
      if (!halted() && !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const askedExact = new Set(
          queryHits.flatMap((h) => [...String(h?.q || '').matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/\s+/g, ' ').trim().toLowerCase()))
        )
        const exactHeads = []
        const seenExact = new Set()
        for (const t of rawList) {
          const s = String(t || '').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
          const cm = /^([^:：]+?)\s*[:：]\s+.+$/.exec(s)
          if (!cm) continue
          const head = cm[1].replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
          const low = head.toLowerCase()
          if (head.split(/\s+/).length < 2 || fkOf(head).length < 10 || askedExact.has(low) || seenExact.has(low)) continue
          seenExact.add(low)
          exactHeads.push(head)
        }
        for (const eh of exactHeads.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${eh.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_colon_head_exact')
            if (!rows?.length) continue
            console.log(`[cascade] tracker exact-colon-head "${eh}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_colon_head_exact', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('exact-colon-head fallback failed', eh, e)
          }
        }
      }
      // R229-1a: Standalone 1-ep short/commercial OVA/ONA/SPECIAL (`episodes === 1`, zero anime relations) with a long
      // (`>= 6`-word) Romaji `<Subject> no <Rest>` title whose earlier queries returned zero rows at all (`merged.length === 0`):
      // ask `"<Subject>"` (2–3 Latin words, `>= 8` alnum, e.g. `Madobe Nanami`) so reordered single-video releases surface.
      if (!halted() && merged.length === 0 && ['OVA', 'ONA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
          Number(target?.episodes) === 1 && !relatedOf(target).length) {
        const subjQs = []
        const seenSubj = new Set()
        for (const t of rawList) {
          const s = String(t || '').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || s.split(/\s+/).length < 6) continue
          const m = /^([A-Za-z][A-Za-z0-9'-]+(?:\s+[A-Za-z][A-Za-z0-9'-]+){1,2})\s+no\s+.+$/i.exec(s)
          if (!m) continue
          const subj = m[1].trim()
          const sk = fkOf(subj)
          if (sk.length < 8 || seenSubj.has(sk)) continue
          seenSubj.add(sk)
          subjQs.push(subj)
        }
        for (const sq of subjQs.slice(0, 1)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${sq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_standalone_subject')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa standalone-subject "${sq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_standalone_subject', count: rows.length })
            merged = mergeByHash(merged, rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('standalone-subject fallback failed', sq, e)
          }
        }
      }
      // R235-1a: Relation-anchored Romaji prefix drop (`Kidou Keisatsu Patlabor EZY File 1` -> `Patlabor EZY File 1`):
      // when earlier queries returned zero rows (`merged.length === 0`) and an own >=4-word Latin title has 1–2 leading
      // qualifier words before a >=6-letter word that opens a related work's title (`Patlabor 2`), ask the stripped
      // >=3-word >=12-alnum suffix (`"Patlabor EZY File 1"`) provided no related title shares that suffix.
      if (!halted() && merged.length === 0 && relatedOf(target).length > 0) {
        const relAll = relatedOf(target).flatMap((r) => r?.titles || []).filter(Boolean)
        const relFirstWords = new Set(relAll.map((rt) => (String(rt).trim().toLowerCase().match(/^[a-z]{6,}\b/) || [])[0]).filter(Boolean))
        const relFolds = relAll.map(fkOf).filter(Boolean)
        const dropQs = []
        const seenDrop = new Set()
        if (relFirstWords.size) {
          for (const t of rawList) {
            const s = String(t || '').replace(/\s+/g, ' ').trim()
            if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
            const words = s.split(/\s+/)
            if (words.length < 4) continue
            for (const k of [1, 2]) {
              if (words.length - k < 3) continue
              const anchor = words[k].toLowerCase().replace(/[^a-z]/g, '')
              if (anchor.length < 6 || !relFirstWords.has(anchor)) continue
              const suffix = words.slice(k).join(' ')
              const sfk = fkOf(suffix)
              if (sfk.length < 12 || seenDrop.has(sfk)) continue
              if (relFolds.some((rf) => rf === sfk || rf.includes(sfk))) continue
              seenDrop.add(sfk)
              dropQs.push(suffix)
            }
          }
        }
        for (const dq of dropQs.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${dq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_rel_prefix_drop')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa rel-prefix-drop "${dq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_rel_prefix_drop', count: rows.length })
            merged = mergeByHash(merged, rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('rel-prefix-drop fallback failed', dq, e)
          }
        }
      }
      // R226-1: Chinese/donghua Pinyin syllable-split Nyaa fallback (`Xue Ying Lingzhu` → `Xue Ying Ling Zhu`):
      // AniList frequently joins 2-syllable Pinyin words (`Lingzhu`, `Xueying`) while fansubbers space every
      // syllable. When earlier English queries yield zero seeded acceptable releases, try the spaced Pinyin title
      // (and if page 1 saturates with later seasons, one season-qualified follow-up).
      if (!halted() && chineseWork(target) &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const pinyinRe = /^([bcdfghjklmnpqrstwxyz]?h?(?:iang|iong|uang|ang|eng|ing|ong|iao|ian|uan|uai|ai|ao|ei|ia|ie|in|iu|ou|ua|ue|ui|un|uo|an|en|a|e|i|o|u))((?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])(?:iang|iong|uang|ang|eng|ing|ong|iao|ian|uan|uai|ai|ao|ei|ia|ie|in|iu|ou|ua|ue|ui|un|uo|an|en|a|e|i|o|u))$/i
        const splitPinyinWord = (w) => {
          if (w.length < 5) return w
          const m = pinyinRe.exec(w)
          return m ? `${m[1]} ${m[2]}` : w
        }
        const pyQueries = []
        const seenPy = new Set()
        for (const t of rawList) {
          const s = String(t || '').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
          const words = s.split(/\s+/)
          if (words.length < 2 || words.length > 6) continue
          const split = words.map(splitPinyinWord).join(' ').replace(/\s+/g, ' ').trim()
          const fk = fkOf(split)
          if (fk.length < 10 || split.toLowerCase() === s.toLowerCase() || seenPy.has(split.toLowerCase())) continue
          seenPy.add(split.toLowerCase())
          pyQueries.push(split)
        }
        const sHintPy = Number(target?.seasonHint)
        const pySeasonClause = sHintPy >= 2
          ? `("Season ${sHintPy}"|"S${String(sHintPy).padStart(2, '0')}"|"S${sHintPy}")`
          : (relatedOf(target).some((r) => r?.relationType === 'SEQUEL') ? '("Season 1"|"S01")' : '')
        for (const pq of pyQueries.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${pq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_pinyin_split')
            if (rows?.length) {
              console.log(`[cascade] nyaa pinyin-split "${pq}" → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_pinyin_split', count: rows.length })
              merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
              if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
              if (rows.length >= 50 && pySeasonClause && !halted()) {
                if (gap) await pacingOf(ctx).sleep(gap)
                if (!halted()) {
                  const sq = `${q} ${pySeasonClause}`
                  const sRows = await ask('searchNyaa', sq, rssOpts, 'or_pinyin_split_season')
                  if (sRows?.length) {
                    console.log(`[cascade] nyaa pinyin-split season "${pq}" → ${sRows.length} row(s)`)
                    queryHits.push({ q: sq, role: 'or_pinyin_split_season', count: sRows.length })
                    merged = mergeByHash(merged, merged.length > 0 ? sRows.map((it) => ({ ...it, idLead: true })) : sRows)
                    if (await hasAcceptableRelease(sRows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
                  }
                }
              }
            }
          } catch (e) {
            debug('pinyin-split fallback failed', pq, e)
          }
        }
      }
      // R197-1: Chained single-entry MOVIE (`<Franchise>: <Subtitle>`) where releases insert `Movie <N> -` between
      // the franchise head and subtitle (`Crayon Shin-chan Movie 16 - Fierceness That Invites Storm!`), breaking
      // quoted full-title queries: ask `("<Head>") "<SubtitleClause>"` when still without a seeded acceptable release.
      if (!halted() && String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
          (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).some((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && String(r?.format || '').toUpperCase() === 'MOVIE') &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const subPairs = []
        const seenSubPair = new Set()
        for (const t of rawList) {
          const s = String(t || '').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
          const cm = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(s)
          if (!cm) continue
          const head = cm[1].replace(/\s+/g, ' ').trim()
          const clause = cm[2].split(/[!?：:]/)[0].replace(/\s+/g, ' ').trim()
          const alphaWords = clause.toLowerCase().match(/[a-z]{3,}/g) || []
          if (fkOf(head).length < 6 || alphaWords.length < 3 || fkOf(clause).length < 18) continue
          const key = `${fkOf(head)}|${fkOf(clause)}`
          if (seenSubPair.has(key)) continue
          seenSubPair.add(key)
          subPairs.push([head, clause])
        }
        for (const [head, clause] of subPairs.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `("${head.replace(/"/g, '')}") "${clause.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_colon_space')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa movie-head-subtitle "${head}" "${clause}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_colon_space', count: rows.length })
            merged = mergeByHash(merged, rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('movie-head-subtitle fallback failed', head, clause, e)
          }
        }
      }
      // R199-1: Single-entry MOVIE with a PARENT TV/TV_SHORT (`Metal Fight Beyblade VS Taiyou: Shakunetsu no
      // Shinryakusha Sol Blaze`) where fansubs shorten the franchise head and keep the distinctive trailing 2-word
      // subtitle proper noun (`[ARR] Beyblade Movie 2 - Sol Blaze, The Scorching Hot Invader!`), leaving the
      // AnimeTosho-listed release without Nyaa's live seeder count: ask `<FranchiseWord> "<Tail2Words>"` on Nyaa.
      if (!halted() && String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0 && it?.host !== 'animetosho'), target, ladderProbeSettings, ledgerOpts))) {
        const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
        const parTvs = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
        if (parTvs.length >= 1) {
          const genericStop = /^(?:the|and|for|with|from|movie|film|part|ova|oad|ona|special|edition|version|final|chapter|story|series|season|anime|world|super|ultra|great|metal|fight|battle|gekijouban|shin|dai|new)$/i
          const parWords = new Set()
          for (const p of parTvs) {
            for (const pt of (p?.titles || [])) {
              for (const w of String(pt || '').match(/[A-Za-z]{5,}/g) || []) {
                if (!genericStop.test(w)) parWords.add(w.toLowerCase())
              }
            }
          }
          const relFolds = rels.flatMap((r) => (r?.titles || []).map(fkOf)).filter((f) => f.length >= 6)
          const tailPairs = []
          const seenTp = new Set()
          for (const t of rawList) {
            const s = String(t || '').trim()
            if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
            const cm = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(s)
            if (!cm) continue
            const headWords = (cm[1].match(/[A-Za-z]{5,}/g) || []).filter((w) => parWords.has(w.toLowerCase()))
            if (!headWords.length) continue
            headWords.sort((a, b) => b.length - a.length)
            const fw = headWords[0]
            const subClean = cm[2].replace(/[!?.,;:()\[\]"'~]+/g, ' ').replace(/\s+/g, ' ').trim()
            const subWords = subClean.split(' ').filter(Boolean)
            if (subWords.length < 3) continue
            const tailWords = subWords.slice(-2)
            if (!tailWords.every((w) => /^[A-Za-z]{3,}$/.test(w) && !genericStop.test(w))) continue
            if (!tailWords.some((w) => w.length >= 5)) continue
            const tail2 = tailWords.join(' ')
            const tk = fkOf(tail2)
            if (tk.length < 8 || relFolds.some((rf) => rf.includes(tk))) continue
            const key = `${fw.toLowerCase()}|${tk}`
            if (seenTp.has(key)) continue
            seenTp.add(key)
            tailPairs.push([fw, tail2])
          }
          for (const [fw, tail2] of tailPairs.slice(0, 2)) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (halted()) break
            try {
              const q = `${fw} "${tail2.replace(/"/g, '')}"`
              const rows = await ask('searchNyaa', q, rssOpts, 'or_colon_space')
              if (!rows?.length) continue
              console.log(`[cascade] nyaa movie-franchise-tail "${fw}" "${tail2}" → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_colon_space', count: rows.length })
              merged = mergeByHash(merged, rows)
              if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
            } catch (e) {
              debug('movie-franchise-tail fallback failed', fw, tail2, e)
            }
          }
        }
      }
      // R197-2a / R274-1: 1-ep SPECIAL/OVA with a sole PARENT/SEQUEL/PREQUEL serial (TV/TV_SHORT/ONA) whose own
      // title/synonym has a distinctive >=3-word >=18-char post-colon subtitle (`Rozen Maiden: S1 Detective Kunkun - Duell Walzer`,
      // `Obey Me! Anime Special: Devildom Family Trip!`) omitted or reworded before the colon by standalone releases
      // (`[Ushi]Detective_Kunkun_-_Duell_Walzer_OVA.mkv`, `Obey Me! Special - Devildom Family Trip! [YouTube]`):
      // ask `"<Subtitle>"` when still without a seeded acceptable release.
      if (!halted() && ['SPECIAL', 'OVA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const tvPars = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => ['PARENT', 'SEQUEL', 'PREQUEL'].includes(r?.relationType) && ['TV', 'TV_SHORT', 'ONA'].includes(String(r?.format || '').toUpperCase()))
        if (tvPars.length === 1) {
          const parFolds = (tvPars[0]?.titles || []).map(fkOf).filter((f) => f.length >= 6)
          const subQs = []
          const seenSq = new Set()
          for (const t of rawList) {
            const s = String(t || '').trim()
            if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
            const cm = /^([^:：]+?)\s*[:：]\s*(?:S0*\d+\s+)?(.+)$/i.exec(s)
            if (!cm) continue
            const headStripped = cm[1].replace(/\s+(?:anime\s+special|special\s+anime|specials?|ovas?|oads?|onas?)\s*$/i, '').trim()
            if (!parFolds.includes(fkOf(cm[1])) && !parFolds.includes(fkOf(headStripped))) continue
            const sub = cm[2].replace(/[-–—_]+/g, ' ').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
            const ws = sub.toLowerCase().match(/[a-z]{4,}/g) || []
            const fk = fkOf(sub)
            if (ws.length < 3 || fk.length < 18 || seenSq.has(fk)) continue
            seenSq.add(fk)
            subQs.push(sub)
          }
          for (const sq of subQs.slice(0, 2)) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (halted()) break
            try {
              const q = `"${sq.replace(/"/g, '')}"`
              const rows = await ask('searchNyaa', q, rssOpts, 'or_colon_space')
              if (!rows?.length) continue
              console.log(`[cascade] nyaa extra-distinct-subtitle "${sq}" → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_colon_space', count: rows.length })
              merged = mergeByHash(merged, rows)
              if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
            } catch (e) {
              debug('extra-distinct-subtitle fallback failed', sq, e)
            }
          }
        }
      }
      // R279-3: ONA/OVA/SPECIAL whose post-colon subtitle pairs two names with `x`/`×` (`Risa x Miya Theater`, #99361)
      // when still without a seeded acceptable release: query the hyphenated pair subtitle (`"Risa-Miya Theater"`).
      if (!halted() && ['ONA', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const pairQs = []
        const seenPq = new Set()
        for (const t of rawList) {
          const s = String(t || '').trim()
          if (!s || /[^\u0000-\u024F\u00D7\u2018\u2019]/.test(s)) continue
          const cm = /^[^:：]+[:：]\s*(.+)$/.exec(s)
          if (!cm || !/\b[a-z]{3,}\s*[x×]\s*[a-z]{3,}\b/i.test(cm[1])) continue
          const hyph = cm[1].replace(/\b([a-z]{3,})\s*[x×]\s*([a-z]{3,})\b/gi, '$1-$2').replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
          const ws = hyph.match(/[a-z]{3,}/gi) || []
          const fk = fkOf(hyph)
          if (ws.length < 3 || fk.length < 12 || seenPq.has(fk)) continue
          seenPq.add(fk)
          pairQs.push(hyph)
        }
        for (const pq of pairQs.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${pq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_colon_space')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa paired-subtitle "${pq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_colon_space', count: rows.length })
            merged = mergeByHash(merged, rows)
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('paired-subtitle fallback failed', pq, e)
          }
        }
      }
    }
    publishPartial()
  }

  // R186-1a: When a work has a Romaji `<Head> no <Sub>` title (`Finder no Hyouteki`, `Head >= 5` alpha chars)
  // whose `<Head>` also appears as a whole word in another distinct own title (`Target in the Finder` / `Finder no Sekiyoku`),
  // and earlier queries yielded no non-raw-disc seeded acceptable release, ask `"<Head>" <Year>` so series-named
  // packs (`[izu & AryaMehr] You're My Love Prize (2012) [DVD] | Finder Series`) surface.
  if (ctx.answerDriven === true && !halted() && Number(target?.year) >= 1970 &&
      !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0 && !/\b(?:dvdiso|bdiso|bdmv|dvd.?iso|bd.?iso)\b/i.test(String(it?.title || ''))), target, ladderProbeSettings, ledgerOpts))) {
    const rawList = [...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : []), ...(Array.isArray(target?.titles) ? target.titles : [])]
    const normTitles = [...new Set(rawList.map((s) => String(s || '').trim()).filter(Boolean))]
    const triedHeads = new Set()
    for (const rt of normTitles) {
      const m = /^([A-Za-z][A-Za-z0-9'-]{4,})\s+no\s+([A-Za-z][A-Za-z0-9'-]{3,})\b/i.exec(rt)
      if (!m) continue
      const head = m[1]
      const hk = head.toLowerCase()
      if (triedHeads.has(hk)) continue
      triedHeads.add(hk)
      const headRe = new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      const rtLow = rt.toLowerCase()
      const corroborated = normTitles.some((other) => other.toLowerCase() !== rtLow &&
        !other.toLowerCase().startsWith(rtLow) && !rtLow.startsWith(other.toLowerCase()) && headRe.test(other))
      if (!corroborated) continue
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const q = `"${head}" ${Number(target.year)}`
        const rows = await ask('searchNyaa', q, rssOpts, 'or_year')
        if (!rows?.length) continue
        console.log(`[cascade] nyaa shared-no-head "${head}" ${Number(target.year)} → ${rows.length} row(s)`)
        queryHits.push({ q, role: 'or_year', count: rows.length })
        merged = mergeByHash(merged, rows)
        publishPartial()
        if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0 && !/\b(?:dvdiso|bdiso|bdmv|dvd.?iso|bd.?iso)\b/i.test(String(it?.title || ''))), target, ladderProbeSettings, ledgerOpts)) break
      } catch (e) {
        debug('shared-no-head fallback failed', head, e)
      }
      break
    }
  }

  // Finished sequel numbered under its first season's plain name (open-work 5.6: Sonic X Season 2 `[HGS-Renc] Sonic X [BD480i][AV1]`,
  // Kiratto Pri-chan 2 & 3 `[Ohys-Raws] Kiratto Pri-chan`). Asked only once every sequel query, hybrid stem, language fallback and
  // parent stem returned nothing acceptable, so entries with their own releases pay zero requests and never shift to franchise packs.
  const seqRunPool = ctx.answerDriven === true ? merged.filter((it) => Number(it?.seeders) > 0) : merged
  if (!halted() && !(await hasAcceptableRelease(seqRunPool, target, ladderProbeSettings, ledgerOpts))) {
    const runSpecs = buildSequelRunFallbackQueries(target, specs)
    for (const { q, role } of runSpecs) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q, rssOpts, role)
        if (rows?.length) {
          console.log(`[cascade] nyaa sequel-run ${role} → ${rows.length} row(s)`)
          queryHits.push({ q, role, count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
          if (rows.length >= NYAA_FEED_CAP && !halted()) {
            const left = typeof ctx.deadlineAt === 'number' ? ctx.deadlineAt - Date.now() : Infinity
            if (left >= NYAA_TOP_MIN_BUDGET_MS) {
              await escalateSaturated({ q, role })
              publishPartial()
              if (await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts)) {
                acceptable = true
                break
              }
            }
          }
        }
      } catch (e) {
        debug('sequel-run fallback failed', role, e)
      }
    }
    // R154-1b: For a sequel TV/TV_SHORT with no seeded acceptable release whose own title strictly extends a
    // PREQUEL TV title (e.g. `Beet the Vandel Buster Excellion` after `Beet the Vandel Buster`), ask the prequel's
    // exact Latin title as a parent-name lead so combined multi-season packs surface.
    if (ctx.answerDriven === true && !halted() && ['TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) &&
        !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
      const fkOf = (x) => String(x || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      const ownKeys = (Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : target?.titles || []).map(fkOf).filter(Boolean)
      const preStems = []
      const seenPre = new Set()
      for (const r of (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])) {
        if (r?.relationType !== 'PREQUEL' || !['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase())) continue
        for (const pt of r?.titles || []) {
          const s = String(pt || '').trim()
          const pk = fkOf(s)
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || pk.length < 10 || seenPre.has(pk)) continue
          if (!ownKeys.some((ok) => ok.startsWith(pk) && ok.length > pk.length + 3)) continue
          seenPre.add(pk)
          preStems.push(s)
        }
      }
      for (const stem of preStems.slice(0, 2)) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const q = `"${stem.replace(/"/g, '')}"`
          const rows = await ask('searchNyaa', q, rssOpts, 'or_prequel_pack_bare')
          if (!rows?.length) continue
          console.log(`[cascade] nyaa prequel-pack "${stem}" → ${rows.length} row(s)`)
          queryHits.push({ q, role: 'or_prequel_pack_bare', count: rows.length })
          merged = mergeByHash(merged, rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })))
          publishPartial()
          if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
        } catch (e) {
          debug('prequel-pack fallback failed', stem, e)
        }
      }
      // R198-1: Sequel TV/TV_SHORT whose own title ends with `+` (`Hypnosis Mic -Division Rap Battle- Rhyme Anima+`)
      // where fansubs spell out `Plus` (`... Rhyme Anima Plus - 01 ~ 13`) and the synonym was truncated out of OR breadth:
      // ask `"<TitleWithPlus>"` as a direct own-title Nyaa search when still without a seeded acceptable release.
      if (!halted() && !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const rawPlusList = [...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : []), ...(Array.isArray(target?.titles) ? target.titles : [])]
        const plusQs = []
        const seenPlus = new Set()
        for (const t of rawPlusList) {
          const s = String(t || '').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || !/\+$/.test(s)) continue
          const expanded = s.replace(/\s*\+$/, ' Plus').replace(/\s+/g, ' ').trim()
          const pk = fkOf(expanded)
          if (pk.length < 12 || seenPlus.has(pk)) continue
          seenPlus.add(pk)
          plusQs.push(expanded)
        }
        for (const pq of plusQs.slice(0, 2)) {
          if (gap) await pacingOf(ctx).sleep(gap)
          if (halted()) break
          try {
            const q = `"${pq.replace(/"/g, '')}"`
            const rows = await ask('searchNyaa', q, rssOpts, 'or_prequel_pack_bare')
            if (!rows?.length) continue
            console.log(`[cascade] nyaa plus-word-sequel "${pq}" → ${rows.length} row(s)`)
            queryHits.push({ q, role: 'or_prequel_pack_bare', count: rows.length })
            merged = mergeByHash(merged, rows)
            publishPartial()
            if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
          } catch (e) {
            debug('plus-word-sequel fallback failed', pq, e)
          }
        }
      }
      // R198-2a: Sequel TV/TV_SHORT ending in `2` (`The File of Young Kindaichi Returns 2`) whose sole PREQUEL TV
      // carries the same base title without `2` (`The File of Young Kindaichi Returns`) while complete multi-season
      // packs insert a qualifier word (`The Case File of Young Kindaichi Returns`): ask the distinctive trailing
      // 3-word stem (`"Young Kindaichi Returns" (Complete|Batch|BD)`) when still without a seeded acceptable release.
      if (!halted() && !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const preqTvs = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
          .filter((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
        if (preqTvs.length === 1) {
          const rawOwn2 = [...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : []), ...(Array.isArray(target?.titles) ? target.titles : [])]
          const tailQs = []
          const seenTail = new Set()
          for (const t of rawOwn2) {
            const s = String(t || '').trim()
            if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
            const m2 = /^(.+?)\s+2\s*$/.exec(s)
            if (!m2) continue
            const base = m2[1].trim()
            const words = base.split(/\s+/).filter(Boolean)
            if (words.length < 4) continue
            const tail = words.slice(-3).join(' ')
            const tk = fkOf(tail)
            if (tk.length < 14 || seenTail.has(tk)) continue
            if (!(preqTvs[0]?.titles || []).some((pt) => fkOf(pt).endsWith(tk))) continue
            seenTail.add(tk)
            tailQs.push(tail)
          }
          for (const tq of tailQs.slice(0, 2)) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (halted()) break
            try {
              const q = `("${tq.replace(/"/g, '')}") (Complete|Batch|BD|Season)`
              const rows = await ask('searchNyaa', q, rssOpts, 'or_prequel_pack_bare')
              if (!rows?.length) continue
              console.log(`[cascade] nyaa prequel-tail-pack "${tq}" → ${rows.length} row(s)`)
              queryHits.push({ q, role: 'or_prequel_pack_bare', count: rows.length })
              merged = mergeByHash(merged, rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })))
              publishPartial()
              if (await hasAcceptableRelease(rows.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
            } catch (e) {
              debug('prequel-tail-pack fallback failed', tq, e)
            }
          }
        }
      }
      // R250-1: Finished `新`-native (`Shin <Romaji>`) / English `[The ]<Base> II` sequel TV (`seasonHint === 2`,
      // `episodes >= 6`, e.g. `Shin Tennis no Ouji-sama` / `The Prince of Tennis II`) whose AniList `PREQUEL` is not
      // the S1 TV so `sequel-run` emitted no base head: ask `"<Base>"` (with saturated escalation) so bare franchise
      // packs (`[a-o_SHS_RyZen_Saizen_HS]_Prince_of_Tennis`) holding a dedicated `[The ]New <Base> (01-<count>)` run surface.
      if (!halted() && target?.airing === false && String(target?.format || '').toUpperCase() === 'TV' &&
          Number(target?.episodes) >= 6 && Number(target?.seasonHint) === 2 &&
          (target?.nativeTitles || []).some((n) => /^新/.test(String(n || '').trim())) &&
          !(await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts))) {
        const ownTitles = [...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : []), ...(Array.isArray(target?.titles) ? target.titles : [])]
        if (ownTitles.some((t) => /^shin\s+/i.test(String(t || '').trim()))) {
          const shinBases = []
          const seenShinBase = new Set()
          for (const t of ownTitles) {
            const s = String(t || '').trim()
            if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
            const bm = /^(?:the\s+)?(.+?)\s+II\s*$/i.exec(s)
            if (!bm || /\bnew\b/i.test(bm[1])) continue
            const base = bm[1].trim()
            const bk = fkOf(base)
            if (bk.length < 10 || base.split(/\s+/).length < 2 || seenShinBase.has(bk)) continue
            seenShinBase.add(bk)
            shinBases.push(base)
          }
          for (const base of shinBases.slice(0, 1)) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (halted()) break
            try {
              const q = `"${base.replace(/"/g, '')}"`
              const rows = await ask('searchNyaa', q, rssOpts, 'or_sequel_run_bare')
              if (rows?.length) {
                console.log(`[cascade] nyaa shin-franchise-pack "${base}" → ${rows.length} row(s)`)
                queryHits.push({ q, role: 'or_sequel_run_bare', count: rows.length })
                merged = mergeByHash(merged, rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })))
                publishPartial()
                if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) break
                if (rows.length >= NYAA_FEED_CAP && !halted()) {
                  const left = typeof ctx.deadlineAt === 'number' ? ctx.deadlineAt - Date.now() : Infinity
                  if (left >= NYAA_TOP_MIN_BUDGET_MS) {
                    await escalateSaturated({ q, role: 'or_sequel_run_bare' })
                    publishPartial()
                  }
                }
              }
            } catch (e) {
              debug('shin-franchise-pack fallback failed', base, e)
            }
          }
        }
      }
    }
    if (!acceptable && !halted() && trackerOpts.category === '1_2') {
      const bareRun = runSpecs.find((s) => s.role === 'or_sequel_run_bare')
      if (bareRun) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (!halted()) {
          try {
            const rows = await ask('searchNyaa', bareRun.q, { ...rssOpts, category: '1_0' }, 'or_sequel_run_bare_all')
            const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
            const fresh = tagSourceBucket((rows || []).filter((it) => !seen.has(it.infoHash || it.guid || it.title)))
            if (fresh.length) {
              console.log(`[cascade] nyaa sequel-run all-anime → ${fresh.length} row(s)`)
              queryHits.push({ q: bareRun.q, role: 'or_sequel_run_bare_all', count: fresh.length })
              merged = mergeByHash(merged, merged.length > 0 ? fresh.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : fresh)
              publishPartial()
            }
          } catch (e) {
            debug('sequel-run all-anime fallback failed', e)
          }
        }
      }
    }
    // R655-1: For a sequel (`seasonHint >= 2`) still without an acceptable release, `or_episode` drops unmarked heads
    // while `or_episode_head` only asks `S01E##`. Ask the unmarked heads once with the target's `S0<N>E<ep>` token
    // so `<UnmarkedHead> (Year) - S02E01` releases surface (`Mini Link Click (2026) - S02E01`, #210932).
    const sh655 = Number(target?.seasonHint) || 0
    const ep655 = Number(target?.nextEpisode) || 0
    if (!acceptable && !halted() && sh655 >= 2 && sh655 <= 20 && ep655 >= 1) {
      const headSpec655 = queryHits.find((s) => s?.role === 'or_episode_head')
      const headGroupM655 = headSpec655?.q ? /^(\([^)]+\))\s+\(/.exec(headSpec655.q) : null
      if (headGroupM655) {
        const sPad = String(sh655).padStart(2, '0')
        const ePad = String(ep655).padStart(2, '0')
        const q655 = `${headGroupM655[1]} (S${sPad}E${ePad}|S${sh655}E${ePad})`
        if (gap) await pacingOf(ctx).sleep(gap)
        if (!halted()) {
          try {
            const rows = await ask('searchNyaa', q655, rssOpts, 'or_episode_head_sxe')
            if (rows?.length) {
              console.log(`[cascade] nyaa sequel-head-sxe S${sPad}E${ePad} → ${rows.length} row(s)`)
              queryHits.push({ q: q655, role: 'or_episode_head_sxe', count: rows.length })
              merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
              publishPartial()
            }
          } catch (e) {
            debug('sequel-head-sxe fallback failed', q655, e)
          }
        }
      }
    }
  }
  // R657-1: Edition-suffixed English/Latin titles (`A Record Of Mortal's Journey To Immortality Remastered Edition`)
  // fail exact-phrase quoted Nyaa queries whenever an English article (`a`/`an`/`the`) is inserted/omitted or trailing
  // `Edition`/`Version` is dropped. When still `!acceptable`, run an unquoted content-word AND-query (zero-drop).
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si') {
    const editionRe657 = /\b(?:remastered|remaster|remake|director'?s\s+cut|extended|special|renewed|re-?edit)\b/i
    const stop657 = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'onto', 'that', 'this', 'edition', 'version'])
    const edQueries657 = []
    const seenEd657 = new Set()
    for (const rawT of [...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
      const s = String(rawT || '').normalize('NFKC').trim()
      if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || !editionRe657.test(s)) continue
      const toks = s.replace(/['’]s\b/gi, '').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/)
        .filter((w) => w.length >= 3 && !stop657.has(w.toLowerCase()))
      if (toks.length < 4 || !toks.some((w) => editionRe657.test(w))) continue
      const q = toks.slice(0, 7).join(' ')
      const key = q.toLowerCase()
      if (seenEd657.has(key)) continue
      seenEd657.add(key)
      edQueries657.push(q)
      if (edQueries657.length >= 2) break
    }
    for (const q657a of edQueries657) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q657a, rssOpts, 'or_edition_content_words')
        if (rows?.length) {
          console.log(`[cascade] nyaa edition-content-words "${q657a}" → ${rows.length} row(s)`)
          queryHits.push({ q: q657a, role: 'or_edition_content_words', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('edition-content-words fallback failed', q657a, e)
      }
    }
  }
  // R657-2: Japanese `no Daibouken` titles released without the `Dai-` prefix (`Kero Kero Keroppi no Bouken - Pink no Kinoko`).
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' && Number(target?.episodes) === 1) {
    const daiQueries657 = []
    const seenDai657 = new Set()
    for (const rawT of [...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
      const s = String(rawT || '').normalize('NFKC').trim()
      if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
      const m = /^(.{4,}?\bno\s+)dai(bouken)\b[\s:：–—-]+(.{6,})$/i.exec(s)
      if (!m) continue
      const q = `${m[1]}${m[2]} ${m[3]}`.replace(/[^\w\s-]+/g, ' ').replace(/\s+/g, ' ').trim()
      const key = q.toLowerCase()
      if (seenDai657.has(key)) continue
      seenDai657.add(key)
      daiQueries657.push(q)
      if (daiQueries657.length >= 2) break
    }
    for (const q657b of daiQueries657) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q657b, rssOpts, 'or_daibouken_variant')
        if (rows?.length) {
          console.log(`[cascade] nyaa daibouken-variant "${q657b}" → ${rows.length} row(s)`)
          queryHits.push({ q: q657b, role: 'or_daibouken_variant', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('daibouken-variant fallback failed', q657b, e)
      }
    }
  }
  // R657-3: 1-ep franchise `MOVIE` with exact `target.year` and `PARENT`/`PREQUEL` serial where translated subtitle differs
  // by 1 synonym (`Let's Defeat the Haunted/Ghost Ship!! (1995)`): query `<franchiseHead> <year>` when still `!acceptable`.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.year) >= 1950) {
    const ty657 = Number(target.year)
    const parRels657 = (target?.relatedTitles || []).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
    if (parRels657.length) {
      const headQueries657 = []
      const seenHead657 = new Set()
      const pushHead657 = (rawH) => {
        const h = String(rawH || '').normalize('NFKC').replace(/[!！?？:：]+/g, ' ').replace(/\s+/g, ' ').trim()
        if (!h || /[^\u0000-\u024F\u2018\u2019]/.test(h) || h.replace(/[^A-Za-z0-9]/g, '').length < 8) return
        const key = h.toLowerCase()
        if (seenHead657.has(key)) return
        seenHead657.add(key)
        headQueries657.push(`"${h}" ${ty657}`)
      }
      for (const lt of [...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
        const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(String(lt || '').normalize('NFKC').trim())
        if (cm) pushHead657(cm[1])
      }
      for (const r of parRels657) {
        for (const pt of (r?.titles || [])) pushHead657(pt)
      }
      for (const q657c of headQueries657.slice(0, 3)) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const rows = await ask('searchNyaa', q657c, rssOpts, 'or_movie_franchise_year')
          if (rows?.length) {
            console.log(`[cascade] nyaa movie-franchise-year ${q657c} → ${rows.length} row(s)`)
            queryHits.push({ q: q657c, role: 'or_movie_franchise_year', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
            publishPartial()
            if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
              acceptable = true
              break
            }
          }
        } catch (e) {
          debug('movie-franchise-year fallback failed', q657c, e)
        }
      }
    }
  }
  // R658-2: Crossover `A VS B` / `A × B` 1-ep special with >=2 related serials (`Queen's Blade Rebellion VS Hagure Yuusha no Estetica`):
  // when still `!acceptable`, query `"<franchiseHead>" Complete` for each partner serial to surface Complete Series packs holding the guest special.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1) {
    const hasVs658 = [...(target?.rawSearchTitles || []), ...(target?.titles || [])].some((t) => /\s+(?:vs\.?|×)\s+/i.test(String(t || '')))
    const partnerRels658 = hasVs658 ? (target?.relatedTitles || []).filter((r) =>
      ['CHARACTER', 'PARENT', 'PREQUEL', 'OTHER', 'SIDE_STORY'].includes(String(r?.relationType || '').toUpperCase()) &&
      ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(String(r?.format || '').toUpperCase())) : []
    if (partnerRels658.length >= 2) {
      const seenCross658 = new Set()
      const crossQueries658 = []
      for (const r of partnerRels658) {
        for (const rt of (r?.titles || [])) {
          const head = String(rt || '').normalize('NFKC').split(/[:：\-–—]/)[0].trim()
          if (!head || /[^\u0000-\u024F\u2018\u2019]/.test(head) || head.replace(/[^A-Za-z0-9]/g, '').length < 8) continue
          const key = head.toLowerCase()
          if (seenCross658.has(key)) continue
          seenCross658.add(key)
          crossQueries658.push(`"${head}" Complete`)
          break
        }
        if (crossQueries658.length >= 2) break
      }
      for (const q658b of crossQueries658) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const rows = await ask('searchNyaa', q658b, rssOpts, 'or_crossover_franchise_pack')
          if (rows?.length) {
            console.log(`[cascade] nyaa crossover-franchise-pack ${q658b} → ${rows.length} row(s)`)
            queryHits.push({ q: q658b, role: 'or_crossover_franchise_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            publishPartial()
            if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
              acceptable = true
              break
            }
          }
        } catch (e) {
          debug('crossover-franchise-pack fallback failed', q658b, e)
        }
      }
    }
  }
  // R658-3: 1-ep `MOVIE`/`OVA`/`SPECIAL` titled `<Head> <Roman> <Tail>` with adjacent-Roman `PREQUEL`/`SEQUEL` sharing `<Head>` and `<Tail>`:
  // when still `!acceptable`, query `<Head> <rLo> <rHi> <Tail>` so compiled `III & IV` releases (`Daicon III & IV Opening Animation (1981-1983)`) surface.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      ['MOVIE', 'OVA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1) {
    const ROM658 = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 }
    const VROM658 = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI' }
    const parseR658 = (s) => {
      const m = /^([A-Za-z0-9][A-Za-z0-9\s'-]{2,}?)\s+(I|II|III|IV|V|VI)\s+([A-Za-z][A-Za-z0-9\s'-]{4,})$/i.exec(String(s || '').normalize('NFKC').trim())
      if (!m) return null
      const v = ROM658[m[2].toLowerCase()]
      return v ? { head: m[1].trim(), tail: m[3].trim(), val: v } : null
    }
    const ownR658 = [...(target?.rawSearchTitles || []), ...(target?.titles || [])].map(parseR658).filter(Boolean)
    const pairQueries658 = []
    const seenPair658 = new Set()
    for (const r of (target?.relatedTitles || [])) {
      const rt = String(r?.relationType || '').toUpperCase()
      if ((rt !== 'PREQUEL' && rt !== 'SEQUEL') || Number(r?.episodes) !== 1) continue
      const relR = (r?.titles || []).map(parseR658).filter(Boolean)
      for (const op of ownR658) {
        const want = rt === 'PREQUEL' ? op.val - 1 : op.val + 1
        if (relR.some((rp) => rp.head.toLowerCase() === op.head.toLowerCase() && rp.tail.toLowerCase() === op.tail.toLowerCase() && rp.val === want)) {
          const q = `${op.head} ${VROM658[Math.min(op.val, want)]} ${VROM658[Math.max(op.val, want)]} ${op.tail}`
          const key = q.toLowerCase()
          if (!seenPair658.has(key)) {
            seenPair658.add(key)
            pairQueries658.push(q)
          }
        }
      }
    }
    for (const q658c of pairQueries658.slice(0, 2)) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q658c, rssOpts, 'or_paired_roman_compiled')
        if (rows?.length) {
          console.log(`[cascade] nyaa paired-roman-compiled "${q658c}" → ${rows.length} row(s)`)
          queryHits.push({ q: q658c, role: 'or_paired_roman_compiled', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('paired-roman-compiled fallback failed', q658c, e)
      }
    }
  }
  // R659-1: 1-ep `SPECIAL`/`OVA`/`ONA` with a sole `PARENT` `MOVIE`: when still `!acceptable`, query `"<parentMovieHead> Movie"`
  // so 2-video movie+short releases (`[anon] Mahoutsukai Precure! Movie [1080p]`) enter the pool.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1) {
    const parMovs659 = (target?.relatedTitles || []).filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && String(r?.format || '').toUpperCase() === 'MOVIE' && Number(r?.episodes) === 1)
    if (parMovs659.length === 1) {
      const seenPm659 = new Set()
      const pmQueries659 = []
      for (const pt of (parMovs659[0]?.titles || [])) {
        const s = String(pt || '').normalize('NFKC').trim()
        if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) continue
        const head = s.split(/[:：\-–—!！?？]/)[0].trim()
        if (head.replace(/[^A-Za-z0-9]/g, '').length < 10) continue
        const key = head.toLowerCase()
        if (seenPm659.has(key)) continue
        seenPm659.add(key)
        pmQueries659.push(`"${head}" Movie`)
        if (pmQueries659.length >= 2) break
      }
      for (const q659a of pmQueries659) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const rows = await ask('searchNyaa', q659a, rssOpts, 'or_parent_movie_short')
          if (rows?.length) {
            console.log(`[cascade] nyaa parent-movie-short ${q659a} → ${rows.length} row(s)`)
            queryHits.push({ q: q659a, role: 'or_parent_movie_short', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            publishPartial()
            if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
              acceptable = true
              break
            }
          }
        } catch (e) {
          debug('parent-movie-short fallback failed', q659a, e)
        }
      }
    }
  }
  // R659-2: 1-ep `MOVIE` with a `PARENT`/`PREQUEL` serial (`TV`/`TV_SHORT`): when still `!acceptable`, query `"<relTitle>" Movies`
  // so `<Franchise> Movies` compilations (`[ARR-Ctenosaur] Dangard Ace Movies`, #8707) enter the pool.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1) {
    const serRels659 = (target?.relatedTitles || []).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
    if (serRels659.length) {
      const seenFm659 = new Set()
      const fmQueries659 = []
      for (const r of serRels659) {
        for (const pt of (r?.titles || [])) {
          const s = String(pt || '').normalize('NFKC').trim()
          if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s) || s.replace(/[^A-Za-z0-9]/g, '').length < 8) continue
          const key = s.toLowerCase()
          if (seenFm659.has(key)) continue
          seenFm659.add(key)
          fmQueries659.push(`"${s}" Movies`)
          if (fmQueries659.length >= 2) break
        }
        if (fmQueries659.length >= 2) break
      }
      for (const q659b of fmQueries659) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const rows = await ask('searchNyaa', q659b, rssOpts, 'or_franchise_movies_pack')
          if (rows?.length) {
            console.log(`[cascade] nyaa franchise-movies-pack ${q659b} → ${rows.length} row(s)`)
            queryHits.push({ q: q659b, role: 'or_franchise_movies_pack', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            publishPartial()
            if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
              acceptable = true
              break
            }
          }
        } catch (e) {
          debug('franchise-movies-pack fallback failed', q659b, e)
        }
      }
    }
  }
  // R659-3: Multi-ep sequel `TV`/`TV_SHORT` with a direct `PREQUEL` `TV` (`>= 4` words) and post-colon arc subtitle:
  // when still `!acceptable`, query the last 2 shared words + `Series` (`"Kaiketsu Zorori" Series`) to surface `<SharedCore> Series N Episodes lo-hi`.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      ['TV', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 6) {
    const preqs659 = (target?.relatedTitles || []).filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6)
    if (preqs659.length === 1) {
      const preqFolds659 = (preqs659[0]?.titles || []).map((x) => String(x || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ''))
      const seenCore659 = new Set()
      const coreQueries659 = []
      for (const lt of [...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
        const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(String(lt || '').normalize('NFKC').trim())
        if (!cm || /[^\u0000-\u024F\u2018\u2019]/.test(cm[1])) continue
        const ws = cm[1].trim().split(/\s+/).filter(Boolean)
        if (ws.length < 4) continue
        const suf = ws.slice(-2).join(' ')
        const sf = suf.toLowerCase().replace(/[^a-z0-9]+/g, '')
        if (sf.length < 10 || !preqFolds659.some((pf) => pf.endsWith(sf))) continue
        if (seenCore659.has(sf)) continue
        seenCore659.add(sf)
        coreQueries659.push(`"${suf}" Series`)
        if (coreQueries659.length >= 1) break
      }
      for (const q659c of coreQueries659) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (halted()) break
        try {
          const rows = await ask('searchNyaa', q659c, rssOpts, 'or_sequel_arc_core')
          if (rows?.length) {
            console.log(`[cascade] nyaa sequel-arc-core ${q659c} → ${rows.length} row(s)`)
            queryHits.push({ q: q659c, role: 'or_sequel_arc_core', count: rows.length })
            merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
            publishPartial()
            if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
              acceptable = true
              break
            }
          }
        } catch (e) {
          debug('sequel-arc-core fallback failed', q659c, e)
        }
      }
    }
  }
  // R660-1 / R660-2: 1-ep `3D` `MOVIE` with a `PARENT` TV series: when still `!acceptable`, query `"<firstWord> Shorts" Festival`
  // so CG/3D festival shorts bundles (`[RyRo] CG Toei Animation Festival - Digimon Shorts`, #8490/#8491) enter the pool.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      String(target?.format || '').toUpperCase() === 'MOVIE' && Number(target?.episodes) === 1 &&
      [...(target?.rawSearchTitles || []), ...(target?.titles || [])].some((t) => /\b3d\b/i.test(String(t || '')))) {
    const parTvs660 = (target?.relatedTitles || []).filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()))
    const seen3d660 = new Set()
    const queries3d660 = []
    for (const r of parTvs660) {
      for (const pt of (r?.titles || [])) {
        const w0 = String(pt || '').normalize('NFKC').trim().split(/[\s:：\-–—]+/)[0]
        if (!w0 || /[^A-Za-z0-9]/.test(w0) || w0.length < 6) continue
        const key = w0.toLowerCase()
        if (seen3d660.has(key)) continue
        seen3d660.add(key)
        queries3d660.push(`"${w0} Shorts" Festival`)
        if (queries3d660.length >= 1) break
      }
      if (queries3d660.length >= 1) break
    }
    for (const q660a of queries3d660) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q660a, rssOpts, 'or_3d_festival_shorts')
        if (rows?.length) {
          console.log(`[cascade] nyaa 3d-festival-shorts ${q660a} → ${rows.length} row(s)`)
          queryHits.push({ q: q660a, role: 'or_3d_festival_shorts', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('3d-festival-shorts fallback failed', q660a, e)
      }
    }
  }
  // R660-3: 1-ep brand commercial `SPECIAL`/`ONA` carrying `CM` in titles/synonyms: when still `!acceptable`, query
  // `<brandWord> Commercial <lastSubtitleWord>` (`Taisei Commercial Tunnel`, #13675) to surface English-titled commercials.
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      ['SPECIAL', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
      [...(target?.rawSearchTitles || []), ...(target?.titles || [])].some((t) => /\bcm\b/i.test(String(t || '')))) {
    const seenCm660 = new Set()
    const cmQueries660 = []
    for (const lt of [...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
      const m = /^([A-Za-z]{6,})\b[^:：]*[:：]\s*(.+)$/.exec(String(lt || '').normalize('NFKC').trim())
      if (!m) continue
      const subWs = (m[2].match(/[A-Za-z]{5,}/g) || [])
      if (!subWs.length) continue
      const q = `${m[1]} Commercial ${subWs[subWs.length - 1]}`
      const key = q.toLowerCase()
      if (seenCm660.has(key)) continue
      seenCm660.add(key)
      cmQueries660.push(q)
      if (cmQueries660.length >= 1) break
    }
    for (const q660c of cmQueries660) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q660c, rssOpts, 'or_brand_commercial_cm')
        if (rows?.length) {
          console.log(`[cascade] nyaa brand-commercial-cm "${q660c}" → ${rows.length} row(s)`)
          queryHits.push({ q: q660c, role: 'or_brand_commercial_cm', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('brand-commercial-cm fallback failed', q660c, e)
      }
    }
  }
  // R661-1: 1-ep `OVA` whose `PARENT` serial is Season 2 with a repeated adjacent word or `@` in its title
  // (`Puchimas!!: Petit Petit iDOLM@STER` → `Puchimas Petit Idolmaster OVA2`): when still `!acceptable`, query the
  // `@`→`a` adjacent-dedup parent title + `OVA2` so Season-1-head OVA2 releases enter the pool (#102582).
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      String(target?.format || '').toUpperCase() === 'OVA' && Number(target?.episodes) === 1) {
    const par661 = (target?.relatedTitles || []).filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' &&
      ['TV', 'ONA', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 6)
    const seen661 = new Set()
    const queries661 = []
    for (const r of par661) {
      for (const pt of (r?.titles || [])) {
        const raw = String(pt || '').normalize('NFKC')
        const rawWords = raw.replace(/@/g, 'a').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
        const dedup = []
        let hadDup = false
        for (const w of rawWords) {
          if (dedup.length && dedup[dedup.length - 1].toLowerCase() === w.toLowerCase()) { hadDup = true; continue }
          dedup.push(w)
        }
        if (!hadDup && !raw.includes('@')) continue
        if (dedup.length < 2) continue
        const q = `${dedup.join(' ')} OVA2`
        const key = q.toLowerCase()
        if (seen661.has(key)) continue
        seen661.add(key)
        queries661.push(q)
        if (queries661.length >= 1) break
      }
      if (queries661.length >= 1) break
    }
    for (const q661 of queries661) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q661, rssOpts, 'or_s2_dedup_ova2')
        if (rows?.length) {
          console.log(`[cascade] nyaa s2-dedup-ova2 "${q661}" → ${rows.length} row(s)`)
          queryHits.push({ q: q661, role: 'or_s2_dedup_ova2', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('s2-dedup-ova2 fallback failed', q661, e)
      }
    }
  }
  // R662-3: 1-ep `ONA`/`SPECIAL` with a `CHARACTER` TV series (`episodes >= 24`): when still `!acceptable`, query
  // `"<charTvTitle>" Specials Bonus` so franchise `+ Specials and Bonus Content` packs enter the pool (#145059).
  if (!acceptable && !halted() && trackerOpts.domain === 'nyaa.si' &&
      ['ONA', 'SPECIAL'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1) {
    const charTvs662 = (target?.relatedTitles || []).filter((r) => String(r?.relationType || '').toUpperCase() === 'CHARACTER' &&
      ['TV', 'TV_SHORT'].includes(String(r?.format || '').toUpperCase()) && Number(r?.episodes) >= 24)
    const seen662 = new Set()
    const queries662 = []
    for (const r of charTvs662) {
      for (const pt of (r?.titles || [])) {
        const clean = String(pt || '').normalize('NFKC').replace(/["]+/g, ' ').replace(/\s+/g, ' ').trim()
        if (clean.length < 8) continue
        const q = `"${clean}" Specials Bonus`
        const key = q.toLowerCase()
        if (seen662.has(key)) continue
        seen662.add(key)
        queries662.push(q)
        if (queries662.length >= 1) break
      }
      if (queries662.length >= 1) break
    }
    for (const q662 of queries662) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q662, rssOpts, 'or_char_tv_specials_bonus')
        if (rows?.length) {
          console.log(`[cascade] nyaa char-tv-specials-bonus ${q662} → ${rows.length} row(s)`)
          queryHits.push({ q: q662, role: 'or_char_tv_specials_bonus', count: rows.length })
          merged = mergeByHash(merged, merged.length > 0 ? rows.map((it) => ({ ...it, idLead: true, parentNameLead: true })) : rows)
          publishPartial()
          if (await hasAcceptableRelease(merged.filter((it) => Number(it?.seeders) > 0), target, ladderProbeSettings, ledgerOpts)) {
            acceptable = true
            break
          }
        }
      } catch (e) {
        debug('char-tv-specials-bonus fallback failed', q662, e)
      }
    }
  }

  // Sukebei escalation. Host routing sends a show to the adult tracker only when AniList
  // flags it `isAdult` or tags it Hentai, which makes that one flag a single point of
  // failure: the flag is community-maintained and routinely missing on exactly the
  // obscure OVAs that live nowhere else. Those entries then audit as "nothing exists on
  // any index" while their only release sits on sukebei — measured on a sample of 36
  // `no_index_hits`, four were there and reachable.
  //
  // Escalation, not routing: it runs only after every SFW query has come back with
  // nothing acceptable, so a correctly-flagged SFW show pays no extra request. Still
  // gated on the *user's* preference — this widens where we look for a show they already
  // asked for, and never overrides `adult: 'none'`.
  if (
    !acceptable &&
    trackerOpts.domain === 'nyaa.si' &&
    // The adult preference lives on the global settings, not the seasonal ones — same
    // place `classifyNsfwMode` reads it from when it routes hosts in the first place.
    (appSettings.value || {}).adult === 'hentai' &&
    SUKEBEI_ESCALATION_FORMATS.has(String(target.format || '').toUpperCase())
  ) {
    // R229-3: Put `or_bare` first on Sukebei escalation (mirroring Nyaa escalation below) so unnumbered
    // 1-ep OVAs/movies (`Kairaku no Houteishiki Level-C (1995) - OVA + Extra`) aren't starved by `(01|S01E01)`.
    const sukebeiBareFirst = [specs.find((spec) => spec.role === 'or_bare' || spec.role === 'bare_stem'), ...specs]
      .filter((spec, index, all) => spec && all.indexOf(spec) === index)
    let sukebeiFound = false
    for (const spec of sukebeiBareFirst.slice(0, SUKEBEI_ESCALATION_MAX_QUERIES)) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', spec.q, { ...rssOpts, domain: 'sukebei.nyaa.si', category: '1_1' }, `sukebei_${spec.role}`)
        if (!rows?.length) continue
        promotePageOne(rows)
        const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
        const fresh = rows
          .filter((it) => !seen.has(it.infoHash || it.guid || it.title))
          .map((it) => ({ ...it, host: 'sukebei' }))
        if (!fresh.length) continue
        console.log(`[cascade] sukebei escalation role=${spec.role} → ${fresh.length} row(s)`)
        queryHits.push({ q: spec.q, role: `sukebei_${spec.role}`, count: fresh.length })
        merged = mergeByHash(merged, fresh)
        publishPartial()
        sukebeiFound = true
        break
      } catch (e) {
        debug('sukebei escalation failed', spec.role, e)
      }
    }
    // R229-3: When Latin Sukebei escalation found nothing acceptable (e.g. Romaji typo `Keiraku` vs `Kairaku`),
    // try the show's own native title on Sukebei (`sukebei_or_native`) under `nativeTitleSearch`.
    if (!sukebeiFound && ledgerOpts.nativeTitleSearch === true && !halted() &&
        !(await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts))) {
      const nq = nativeTitleQuery(target)
      if (nq) {
        if (gap) await pacingOf(ctx).sleep(gap)
        if (!halted()) {
          try {
            const rows = await ask('searchNyaa', nq, { ...rssOpts, domain: 'sukebei.nyaa.si', category: '1_1' }, 'sukebei_or_native')
            if (rows?.length) {
              promotePageOne(rows)
              const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
              const fresh = rows
                .filter((it) => !seen.has(it.infoHash || it.guid || it.title))
                .map((it) => ({ ...it, host: 'sukebei' }))
              if (fresh.length) {
                console.log(`[cascade] sukebei native escalation → ${fresh.length} row(s)`)
                queryHits.push({ q: nq, role: 'sukebei_or_native', count: fresh.length })
                merged = mergeByHash(merged, fresh)
                publishPartial()
              }
            }
          } catch (e) {
            debug('sukebei native escalation failed', e)
          }
        }
      }
    }
  }

  // Nyaa escalation, the mirror. A show AniList tags Hentai is routed to sukebei alone, and the same community tag sits on works nyaa
  // carries and sukebei does not (a boys'-love or ecchi OVA: every sukebei search for `Yarichin☆Bitch-bu` returns nothing, while nyaa
  // holds `[YS] Yarichin Bitchi-bu/Yarichin Bitch Club OVA 1+2`). The same questions, asked of nyaa's whole anime category once every
  // sukebei query has come back with nothing acceptable: the titles-only one first (`or_bare`), since a work found this way is mostly
  // a finished OVA whose releases are batches stating no episode.
  if (!acceptable && trackerOpts.domain === 'sukebei.nyaa.si' && SUKEBEI_ESCALATION_FORMATS.has(String(target.format || '').toUpperCase())) {
    const bareFirst = [specs.find((spec) => spec.role === 'or_bare' || spec.role === 'bare_stem'), ...specs]
      .filter((spec, index, all) => spec && all.indexOf(spec) === index)
    for (const spec of bareFirst.slice(0, SUKEBEI_ESCALATION_MAX_QUERIES)) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', spec.q, { ...rssOpts, domain: 'nyaa.si', category: '1_0' }, `nyaa_${spec.role}`)
        if (!rows?.length) continue
        promotePageOne(rows)
        const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
        const fresh = rows
          .filter((it) => !seen.has(it.infoHash || it.guid || it.title))
          .map((it) => ({ ...it, host: 'nyaa' }))
        if (!fresh.length) continue
        console.log(`[cascade] nyaa escalation role=${spec.role} → ${fresh.length} row(s)`)
        queryHits.push({ q: spec.q, role: `nyaa_${spec.role}`, count: fresh.length })
        merged = mergeByHash(merged, fresh)
        publishPartial()
        break
      } catch (e) {
        debug('nyaa escalation failed', spec.role, e)
      }
    }
  }
  // Owner R103 (2026-11-10, relayed: "we want the obscure shows too"). A release named only in the show's own native script
  // (`(無修正)ふたりの兄嫁 第二章`, `[Doomdos] - 财神窦占龙 - 第9话`) answers none of the latin phrases above, so once nothing acceptable came
  // back the native titles are asked last (`ledger.nativeTitleSearch`), on the tracker the show is routed to: nyaa's whole anime category, or
  // sukebei. A copy proven only by its native-named file is still taken last, after Usenet (verifiedSelection.js `nativeFallback`).
  if (ledgerOpts.nativeTitleSearch === true && !halted()) {
    const q = nativeTitleQuery(target)
    if (q && !(await hasAcceptableRelease(merged, target, ladderProbeSettings, ledgerOpts))) {
      const sukebei = String(trackerOpts.domain || '').includes('sukebei')
      if (gap) await pacingOf(ctx).sleep(gap)
      try {
        const rows = await ask('searchNyaa', q, { ...rssOpts, category: sukebei ? '1_1' : '1_0' }, 'or_native')
        promotePageOne(rows)
        const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
        const fresh = tagSourceBucket((rows || []).filter((it) => !seen.has(it.infoHash || it.guid || it.title)))
          .map((it) => sukebei ? { ...it, host: 'sukebei' } : it)
        queryHits.push({ q, role: 'or_native', count: fresh.length })
        if (fresh.length) {
          console.log(`[cascade] native-title search → ${fresh.length} row(s)`)
          merged = mergeByHash(merged, fresh)
          publishPartial()
        }
        // R637: When the exact full native-title phrase returns 0 rows (`ウサビッチ: 労働の時間（裏）`,
        // `帰ってきた トップをねらえ! 科学講座`, `影技 (1999) [邪技 ぢゃどうすぎる]`), ask ONE targeted structured native-head query.
        if (!(rows || []).length && !halted() &&
            ['SPECIAL', 'OVA', 'ONA'].includes(String(target?.format || '').toUpperCase())) {
          const headQs = []
          for (const nt of (target?.nativeTitles || [])) {
            const s = String(nt || '').normalize('NFKC').trim()
            const cm = /^([^:：]+)[:：]\s*(.+)$/.exec(s)
            if (cm) {
              const hd = cm[1].trim()
              if ((hd.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 3) headQs.push(`"${hd}"`)
              else {
                const sub = cm[2].trim().replace(/\s*(?:第\s*[0-9一二三四五六七八九十]+\s*[季期部]|[0-9]+|[ⅠⅡⅢⅣⅤ]+)\s*$/, '').trim()
                if ((sub.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 4) headQs.push(`"${sub}"`)
              }
            }
            // R712-1: Middle-dot (`·` / `・`) franchise-prefix native titles (`剑网3·侠肝义胆沈剑心 第二季`)
            // are often fansubbed under the post-dot series subtitle alone (`[侠肝义胆沈剑心 第2季]`).
            const dm = /^[^·・]+[·・]\s*(.+)$/.exec(s)
            if (dm) {
              const sub = dm[1].trim().replace(/\s*(?:第\s*[0-9一二三四五六七八九十]+\s*[季期部]|[0-9]+|[ⅠⅡⅢⅣⅤ]+)\s*$/, '').trim()
              if ((sub.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 4) headQs.push(`"${sub}"`)
            }
            const parts = s.split(/\s+/).filter(Boolean)
            if (parts.length === 3 &&
                (parts[0].match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 4 &&
                (parts[1].match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 4 &&
                (parts[2].match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 3) {
              headQs.push(`"${parts[1]}" 特典`)
            }
            const bm = /\[([^\]]+)\]/.exec(s)
            if (bm) {
              const bToks = bm[1].match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2,}/gu) || []
              if (bToks.length >= 2 && bToks.reduce((a, b) => a + b.length, 0) >= 6) {
                headQs.push(bToks.map((t) => `"${t}"`).join(' '))
              }
            }
          }
          const hq = headQs[0]
          if (hq) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (!halted()) {
              const hRows = await ask('searchNyaa', hq, { ...rssOpts, category: sukebei ? '1_1' : '1_0' }, 'or_native_head')
              promotePageOne(hRows)
              const seenH = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
              const freshH = tagSourceBucket((hRows || []).filter((it) => !seenH.has(it.infoHash || it.guid || it.title)))
                .map((it) => sukebei ? { ...it, host: 'sukebei' } : it)
              queryHits.push({ q: hq, role: 'or_native_head', count: freshH.length })
              if (freshH.length) {
                console.log(`[cascade] native-title head search → ${freshH.length} row(s)`)
                merged = mergeByHash(merged, freshH)
                publishPartial()
              }
            }
          }
        }
        // R639-2: When initial `or_bare` found 0 rows and target starts with a PARENT/PREQUEL Romaji title prefix
        // (`Kidou Senshi Gundam <Suffix>`), search Nyaa with the parent's alternate English title substituted
        // (`Mobile Suit Gundam Battlefield Record`) so translated franchise spinoffs are reachable.
        if (!halted() && !queryHits.some((h) => (h.role === 'or_bare' || h.role === 'or_bare_alt') && h.count > 0)) {
          const parents639 = (target?.relatedTitles || []).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()))
          const swapQs = []
          const seenSwap = new Set()
          const normStr = (s) => String(s || '').normalize('NFKC').replace(/[^A-Za-z0-9]+/g, '').toLowerCase()
          for (const par of parents639) {
            const pTitles = [...new Set((par?.titles || []).map((t) => String(t || '').normalize('NFKC').trim()).filter((t) => /^[A-Za-z0-9\s:'"!?&.,-]+$/.test(t) && normStr(t).length >= 8))]
            if (pTitles.length < 2) continue
            for (const lt of (target?.rawSearchTitles || target?.titles || []).slice(0, 4)) {
              const s = String(lt || '').normalize('NFKC').trim()
              const sFold = normStr(s)
              for (const pA of pTitles) {
                const pAFold = normStr(pA)
                if (pAFold.length < 10 || !sFold.startsWith(pAFold) || !s.toLowerCase().startsWith(pA.toLowerCase())) continue
                const rest = s.slice(pA.length).replace(/^[\s:：–—-]+/, '').trim()
                if (normStr(rest).length < 10) continue
                const restHead = rest.split(/[:：]/)[0].trim().split(/\s+/).slice(0, 4).join(' ')
                if (normStr(restHead).length < 8) continue
                for (const pB of pTitles) {
                  if (normStr(pB) === pAFold) continue
                  const q = `${pB} ${restHead}`.replace(/\s+/g, ' ').trim()
                  const qk = q.toLowerCase()
                  if (!seenSwap.has(qk)) { seenSwap.add(qk); swapQs.push(q) }
                }
              }
            }
          }
          for (const sq of swapQs.slice(0, 2)) {
            if (halted()) break
            if (gap) await pacingOf(ctx).sleep(gap)
            if (halted()) break
            const sRows = await ask('searchNyaa', sq, { ...rssOpts, category: sukebei ? '1_1' : '1_2' }, 'or_parent_prefix_swap')
            promotePageOne(sRows)
            const seenS = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
            const freshS = tagSourceBucket((sRows || []).filter((it) => !seenS.has(it.infoHash || it.guid || it.title)))
              .map((it) => sukebei ? { ...it, host: 'sukebei' } : it)
            queryHits.push({ q: sq, role: 'or_parent_prefix_swap', count: freshS.length })
            if (freshS.length) {
              console.log(`[cascade] nyaa parent-prefix-swap "${sq}" → ${freshS.length} row(s)`)
              merged = mergeByHash(merged, freshS)
              publishPartial()
            }
          }
        }
        // R226-1: When native-title search saturates page 1 (>= 50 rows, typically later seasons/episodes of a
        // multi-season franchise flooding newer uploads) and yields no seeded English acceptable release, ask one
        // targeted season-qualified native query (`("雪鹰领主") ("Season 1"|"S01")` or `("Season N"|"S0N")`).
        const nativePool = (ctx.answerDriven === true ? merged.filter((it) => Number(it?.seeders) > 0) : merged)
          .filter((it) => !it?.fallbackLanguage)
        if ((rows || []).length >= 50 && !halted() &&
            !(await hasAcceptableRelease(nativePool, target, ladderProbeSettings, ledgerOpts))) {
          const sHint = Number(target?.seasonHint)
          const seasonClause = sHint >= 2
            ? `("Season ${sHint}"|"S${String(sHint).padStart(2, '0')}"|"S${sHint}")`
            : (relatedOf(target).some((r) => r?.relationType === 'SEQUEL') ? '("Season 1"|"S01")' : '')
          if (seasonClause) {
            if (gap) await pacingOf(ctx).sleep(gap)
            if (!halted()) {
              const sQ = `(${q}) ${seasonClause}`
              const sRows = await ask('searchNyaa', sQ, { ...rssOpts, category: sukebei ? '1_1' : '1_0' }, 'or_native_season')
              promotePageOne(sRows)
              const seenS = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
              const freshS = tagSourceBucket((sRows || []).filter((it) => !seenS.has(it.infoHash || it.guid || it.title)))
                .map((it) => sukebei ? { ...it, host: 'sukebei' } : it)
              queryHits.push({ q: sQ, role: 'or_native_season', count: freshS.length })
              if (freshS.length) {
                console.log(`[cascade] native-title season search → ${freshS.length} row(s)`)
                merged = mergeByHash(merged, freshS)
                publishPartial()
              }
            }
          }
        }
      } catch (e) {
        debug('native-title search failed', e)
      }
    }
  }
  // The Raw category, the LAST question of the ladder (owner rule R244, relayed 2026-11-13: raw video and other languages are the
  // fallback when nothing else matches, under their own label). The language fallback above asks nyaa's whole anime category by TITLE
  // and stops at its first answer: the 75 newest rows under the name. A long run's raw of an old episode sits far below them
  // (`[shincaps] Doraemon (2005) - 126`, the only download of that episode), and a pack named by its parent alone (`Sore Ike! Anpanman`,
  // one 29 GiB pack holding the specials of 23 entries) answers to no text of the special. Only when nothing acceptable was found: the
  // numbered text, the pack text and the parent name are asked in `Anime - Raw` (`RAW_CATEGORY`), three requests at most, stopping at
  // the first that makes something acceptable. What comes back keeps its raw mark as every row of another category does
  // (`tagSourceBucket`).
  // It stands after every other question, never between them: its first place was right after the language fallback, and there a raw
  // row in the pool kept the parent-name question (asked only of an empty pool) from being asked, and a Raw request that failed ended
  // the ladder before the parent name, the adult tracker and the native titles were tried. Measured in the comparison with the best
  // run on that form (run-np27-next1113-3f5917c, 9,291 rows): three shows lost their download (`[o7] Ojisan to Marshmallow + OVA`,
  // found by the parent name; `Yoasobi Gurashi! [01-08]`, on the adult tracker) and three English copies gave way to a raw.
  const rawPool = ctx.answerDriven === true ? merged.filter((it) => Number(it?.seeders) > 0) : merged
  if (trackerOpts.category === '1_2' && !halted() && !(await hasAcceptableRelease(rawPool, target, ladderProbeSettings, ledgerOpts))) {
    for (const { q, role } of rawCategoryQueries(target, specs)) {
      if (gap) await pacingOf(ctx).sleep(gap)
      if (halted()) break
      try {
        const rows = await ask('searchNyaa', q, { ...rssOpts, category: RAW_CATEGORY }, role)
        promotePageOne(rows)
        const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
        const fresh = tagSourceBucket((rows || []).filter((it) => !seen.has(it.infoHash || it.guid || it.title)))
        queryHits.push({ q, role, count: fresh.length })
        if (!fresh.length) continue
        console.log(`[cascade] nyaa raw category ${role} → ${fresh.length} row(s)`)
        merged = mergeByHash(merged, fresh)
        publishPartial()
        const rawCheck = ctx.answerDriven === true ? merged.filter((it) => Number(it?.seeders) > 0) : merged
        if (await hasAcceptableRelease(rawCheck, target, ladderProbeSettings, ledgerOpts)) break
      } catch (e) {
        debug('raw category search failed', role, e)
      }
    }
  }
  if (ctx.queryHitLog && Array.isArray(ctx.queryHitLog)) {
    ctx.queryHitLog.push(...queryHits)
  }
  return merged
}

/**
 * Post-cascade DMHY / Mikan tail fallback for non-Chinese CJK works (e.g. obscure MAL >10,000 Japanese anime
 * with zero acceptable releases across SeaDex + AnimeTosho + Nyaa + Sukebei).
 * Runs ONLY on a complete cascade miss so passing shows incur zero extra work and never hit DMHY/Mikan
 * when SeaDex/AnimeTosho/Nyaa already answered.
 */
async function runCjkTailFallback (items, target, hostCtx, queryHitLog, waves) {
  if (chineseWork(target) || !hasCjkNativeTitle(target) || hostCtx.nsfwMode === 'hentai') return { items, added: 0 }
  if (!dmhyAvailable() && !mikanAvailable()) return { items, added: 0 }
  let merged = items
  let totalAdded = 0
  for (const [hostName, avail, fetcher, role] of [
    ['dmhy', dmhyAvailable(), fetchDmhy, 'dmhy_tail_fallback'],
    ['mikan', mikanAvailable(), fetchMikan, 'mikan_tail_fallback']
  ]) {
    if (!avail) continue
    const started = Date.now()
    try {
      const rows = await fetcher(target, hostCtx)
      const seen = new Set(merged.map((it) => it.infoHash || it.guid || it.title))
      const fresh = tagSourceBucket((rows || []).filter((it) => !seen.has(it.infoHash || it.guid || it.title)))
        .map((it) => ({ ...it, host: hostName }))
      queryHitLog.push({ q: String(target?.nativeTitles?.[0] || target?.native || ''), role, count: fresh.length })
      waves.push({ wave: 'T', host: hostName, ok: true, ms: Date.now() - started, count: fresh.length, added: fresh.length })
      if (!fresh.length) continue
      console.log(`[cascade] ${hostName} tail fallback → ${fresh.length} row(s)`)
      merged = mergeByHash(merged, fresh)
      totalAdded += fresh.length
    } catch (e) {
      debug(`${hostName} tail fallback failed`, e)
      waves.push({ wave: 'T', host: hostName, ok: false, ms: Date.now() - started, count: 0, error: String(e?.message || e) })
    }
  }
  return { items: merged, added: totalAdded }
}

/**
 * The show's own native titles that are written in a non-Latin script, each as a quoted phrase, OR'ed (nyaa's phrase-OR shape, unparenthesised:
 * a parenthesised group with nothing AND'd after it finds nothing). A year in brackets after a title is left out (`オバケのQ太郎 (1985)`).
 * Null when the show has none, or when the query would not fit a request.
 * @param {any} target
 * @returns {string | null}
 */
export function nativeTitleQuery (target) {
  const own = [...new Set((target?.nativeTitles || [])
    .map((title) => String(title || '').replace(/[\s\u3000]*[(（]\s*(?:19|20)\d\d[^)）]*[)）]\s*$/u, '').replace(/"/g, '').trim())
    .filter((title) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(title) && [...title].length >= 2))]
  if (!own.length) return null
  const q = own.map((title) => `"${title}"`).join('|')
  return encodeURIComponent(q).length <= 1800 ? q : `"${own[0]}"`
}
