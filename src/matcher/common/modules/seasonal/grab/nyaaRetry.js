/**
 * Retry with backoff for one nyaa.si / sukebei.nyaa.si search, and the AutoGrab reason for a
 * search that still failed.
 *
 * nyaa.si is the only source that answers a nyaa search: there is no mirror fallback. A
 * search that times out, errors, or answers 429/5xx is retried with exponential backoff and
 * jitter (1 s, 2 s, 4 s), never sooner than a `Retry-After` the server sent, within a bounded
 * number of attempts and within the caller's `deadlineAt`. When it still fails, the error is
 * thrown, and the search counts as no rows: AutoGrab picks from what the other sources answered
 * and notes the outage (owner, 2026-11-01: "dont wait on any source just note the outage and
 * return 0"). A nyaa torrent is still taken only once nyaa confirms it exists (nyaaExistence.js).
 *
 * Every search at one nyaa host also shares one pacing gate per process (`createNyaaHostGate`):
 * retries keep the ladder's start gap, a `Retry-After` holds back every search, and once a
 * search has given up on a failing host, the next ones fail at once for a while instead of
 * retrying it again. A 400/404 is nyaa's answer about one query (`nyaaQueryRefused`), and so,
 * after several polls, is a query nyaa never answers in time while it answers others
 * (`createNyaaSlowQueryLog`, `nyaaQueryTooSlow`).
 *
 * Pure: no Electron, no network. `electron/src/main/seasonal/nyaa.js` runs its requests
 * through `nyaaSearchWithRetry` and one gate; the clock, sleep and randomness are injectable
 * for tests.
 */

/**
 * Grab-event reason (and cascade `reason`) under which, before 2026-11-01, a show whose nyaa search failed after its retries
 * waited for the next poll. No cascade ends so any more; events and benchmark records written before still carry it.
 */
export const NYAA_UNAVAILABLE_REASON = 'nyaa_unavailable'

/**
 * Whether a cascade result ended deferred for a failed nyaa search (`NYAA_UNAVAILABLE_REASON`): only results recorded before
 * 2026-11-01. A result's `nyaaFailures` is the outage noted beside a pick, never a hold.
 * @param {any} cascade
 */
export function cascadeNyaaUnavailable (cascade) {
  return cascade?.reason === NYAA_UNAVAILABLE_REASON || cascade?.pick?.deferred === NYAA_UNAVAILABLE_REASON ||
    cascade?.debug?.deferred === NYAA_UNAVAILABLE_REASON
}

export const NYAA_RETRY_POLICY = Object.freeze({
  /** First try plus three retries. */
  maxAttempts: 4,
  /** Backoff before retry n (1-based): baseDelayMs * 2^(n-1), capped at maxDelayMs. */
  baseDelayMs: 1000,
  maxDelayMs: 4000,
  /** Each backoff is scaled by a random factor in [1 - jitter, 1 + jitter]. */
  jitterRatio: 0.25,
  /**
   * A `Retry-After` longer than this ends the search instead of waiting: nyaa is asking
   * for a pause no single AutoGrab attempt should sit through, and the next poll retries.
   */
  maxRetryAfterMs: 30_000,
  /**
   * Per-attempt timeout of an RSS search. nyaa.si's RSS answers in ~0.9-4 s (p95); a hung
   * request past 6 s is retried rather than waited on, so a 15 s host budget still has room
   * for another attempt.
   */
  attemptTimeoutMs: 6000,
  /** A retry is not started with less than this left before `deadlineAt`. */
  minAttemptMs: 1000,
  /** Bound on the whole search (attempts and waits) when the caller gives no deadline. */
  defaultBudgetMs: 30_000
})

/** The seeder-sorted HTML listing is a rendered page (measured 4.6-7.2 s), not a feed. */
export const NYAA_HTML_RETRY_POLICY = Object.freeze({ ...NYAA_RETRY_POLICY, attemptTimeoutMs: 12_000 })

/**
 * Milliseconds a `Retry-After` header asks for, or null when absent or unreadable.
 * Accepts delta-seconds or an HTTP date.
 * @param {unknown} value
 * @param {number} [nowMs]
 * @returns {number | null}
 */
export function parseRetryAfterMs (value, nowMs = Date.now()) {
  const text = String(Array.isArray(value) ? value[0] : (value ?? '')).trim()
  if (!text) return null
  if (/^\d+$/.test(text)) return Number(text) * 1000
  const at = Date.parse(text)
  if (!Number.isFinite(at)) return null
  return Math.max(0, at - nowMs)
}

/**
 * Whether a failed attempt may be retried: a timeout, a network error, an unreadable body,
 * HTTP 429 or 5xx. Any other HTTP status is not retried, and the caller's own deadline running
 * out ends the search.
 *
 * A status that is not retried still fails the search (`gaveUp: 'not_retryable'`), except
 * where nyaa is answering about the query itself: `nyaaQueryRefused` (400, 404) is read by
 * the Electron client as "no rows for this query", loudly, like its over-long-URL guard, so
 * one malformed query cannot defer a show on every poll. Anything else (403, 410, 451, ...)
 * says nyaa will not serve us at all, and the show waits for the next poll.
 * @param {any} error
 */
export function nyaaSearchRetryable (error) {
  const code = String(error?.code || '')
  if (code === 'HOST_DEADLINE_ABORTED' || code === 'CASCADE_DEADLINE_ABORTED') return false
  if (nyaaEsTimeout(error)) return true
  const status = Number(error?.status)
  if (Number.isInteger(status) && status > 0) return status === 429 || status >= 500
  return true
}

/**
 * Whether a search failed because nyaa refused this one query (HTTP 400 for a malformed or
 * over-long URL, 404) after `nyaaSearchWithRetry` gave up on it without retrying. That is an
 * answer about the query, not nyaa being unavailable.
 * @param {any} error
 */
export function nyaaQueryRefused (error) {
  const status = Number(error?.status)
  if (error?.gaveUp === 'es_timeout') return status === 400
  return error?.gaveUp === 'not_retryable' && (status === 400 || status === 404)
}

/** How many times one search is tried when nyaa answers its Elasticsearch timeout (measured: 15 of 21 such queries answered by the third try). */
export const NYAA_ES_TIMEOUT_MAX_ATTEMPTS = 3

/**
 * HTTP 400 whose body is nyaa's Elasticsearch read timeout (`ReadTimeoutError`): the search backend gave up on this query this time (it
 * answers the same long OR-query on another try), unlike a malformed or over-long query, whose 400 is final. `esTimeout` is set by
 * the transport that read the body (electron/src/main/seasonal/nyaa.js `fetchText`).
 * @param {any} error
 */
export function nyaaEsTimeout (error) {
  return Number(error?.status) === 400 && error?.esTimeout === true
}

/**
 * Backoff before retry `retry` (1-based), with jitter.
 * @param {number} retry
 * @param {{ baseDelayMs: number, maxDelayMs: number, jitterRatio: number }} policy
 * @param {() => number} random
 */
export function nyaaRetryBackoffMs (retry, policy = NYAA_RETRY_POLICY, random = Math.random) {
  const base = Math.min(policy.maxDelayMs, policy.baseDelayMs * 2 ** Math.max(0, retry - 1))
  const factor = 1 - policy.jitterRatio + 2 * policy.jitterRatio * Math.min(1, Math.max(0, Number(random()) || 0))
  return Math.round(base * factor)
}

/**
 * Whether an attempt failed by running out of its own timeout.
 * @param {any} error
 */
export function nyaaAttemptTimedOut (error) {
  return error?.code === 'NYAA_TIMEOUT' || error?.timeout === true || /^timeout\b/i.test(String(error?.message || ''))
}

const defaultSleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Pacing shared by every search at one nyaa host (nyaa.si, sukebei.nyaa.si) in one process.
 *
 * The cascade paces the first request of each search (its ladder's in-flight cap and start
 * gap), as master does: two first requests to a healthy host are the ladder's business. Every
 * other request goes through this gate, which keeps it as polite as the ladder:
 * - a retry, and a first request while the host is failing (a retryable failure in the last
 *   `failingMs`), starts at least `minStartGapMs` after the host's last ACTUAL send, whichever
 *   search made it;
 * - a first request to a healthy host starts at least `minStartGapMs` after the last request
 *   the gate paced (a retry, or a request that waited here), so it never lands next to one;
 * - a waiting request plans again when it wakes (`nyaaSearchWithRetry`): a `Retry-After`
 *   received meanwhile, or another request sent meanwhile, moves it on. Its start is recorded
 *   when it is sent, never when it was planned;
 * - a `Retry-After` (or a 429 without one) delays every search at that host, not only the one
 *   that received it, including searches already waiting here;
 * - once a search has given up on a failing host (its retries exhausted, or a `Retry-After`
 *   too long to wait for), later searches fail at once without contacting it for `openMs`
 *   (longer if nyaa asked for longer, up to `maxOpenMs`). Their shows wait for the next poll,
 *   as the failed one does. Any answer from the host closes the gate again. A search whose
 *   attempts only timed out does not open it: one query nyaa is slow to answer says nothing
 *   about the others (`createNyaaSlowQueryLog` remembers that query instead).
 */
export const NYAA_GATE_POLICY = Object.freeze({
  /** The serial ladder's start gap (cascadeSearch.js `SERIAL_REQUEST_GAP_MS`). */
  minStartGapMs: 600,
  failingMs: 30_000,
  openMs: 30_000,
  maxOpenMs: 10 * 60_000,
  /** How long a 429 without `Retry-After` holds every search back. */
  rateLimitPauseMs: 1000
})

/**
 * @param {{ policy?: typeof NYAA_GATE_POLICY }} [opts]
 */
export function createNyaaHostGate ({ policy = NYAA_GATE_POLICY } = {}) {
  /** @type {Map<string, { lastStartAt: number, lastPacedStartAt: number, notBefore: number, failingUntil: number, openUntil: number, openCause: string }>} */
  const hosts = new Map()
  /** @param {string} host */
  const state = (host) => {
    let s = hosts.get(host)
    if (!s) {
      s = { lastStartAt: -Infinity, lastPacedStartAt: -Infinity, notBefore: 0, failingUntil: 0, openUntil: 0, openCause: '' }
      hosts.set(host, s)
    }
    return s
  }
  return {
    policy,
    /**
     * The error a search fails with at once while the host's gate is open, or null.
     * @param {string} host
     * @param {number} nowMs
     */
    openError (host, nowMs) {
      const s = state(host)
      if (!(s.openUntil > nowMs)) return null
      const secs = Math.ceil((s.openUntil - nowMs) / 1000)
      return Object.assign(new Error(`${host} failing, not asked for ${secs}s (after: ${s.openCause})`), {
        code: 'NYAA_GATE_OPEN', attempts: 0, gaveUp: 'gate_open'
      })
    },
    /**
     * When the next request at this host may start, and what holds it back. `paced`: the request
     * is one the gate paces (a retry, a request while the host is failing, or one it holds back);
     * pass it to `started`. A request that waited plans again when it wakes.
     * @param {string} host
     * @param {{ retry: boolean, nowMs: number }} opts
     * @returns {{ startAt: number, cause: 'retry_after' | 'pacing' | null, paced: boolean }}
     */
    plan (host, { retry, nowMs }) {
      const s = state(host)
      // Whole milliseconds, as `started` records them: a request planned at `nowMs` and recorded at the
      // same `nowMs` is at least `minStartGapMs` after the last recorded start, never 599.x ms.
      const at = Math.floor(nowMs)
      const paced = retry || s.failingUntil > at
      const gapAt = (paced ? s.lastStartAt : s.lastPacedStartAt) + policy.minStartGapMs
      const startAt = Math.max(at, s.notBefore, gapAt)
      const cause = startAt <= at ? null : s.notBefore >= gapAt ? 'retry_after' : 'pacing'
      return { startAt, cause, paced: paced || cause != null, at }
    },
    /**
     * A request is sent now (`atMs`: the time it is actually sent, not the time it planned for;
     * pass the `at` of the plan that let it start, so the gap is checked on the time recorded).
     * Recorded in whole milliseconds.
     * @param {string} host @param {number} atMs @param {{ paced?: boolean }} [opts]
     */
    started (host, atMs, { paced = false } = {}) {
      const s = state(host)
      const at = Math.floor(atMs)
      s.lastStartAt = Math.max(s.lastStartAt, at)
      if (paced) s.lastPacedStartAt = Math.max(s.lastPacedStartAt, at)
    },
    /**
     * A retryable failure at the host (not one the caller's own deadline cut short).
     * @param {string} host @param {any} error @param {number} nowMs
     */
    failed (host, error, nowMs) {
      const s = state(host)
      s.failingUntil = Math.max(s.failingUntil, nowMs + policy.failingMs)
      const retryAfterMs = Number.isFinite(error?.retryAfterMs) ? Math.max(0, error.retryAfterMs) : null
      const pauseMs = retryAfterMs != null ? retryAfterMs : Number(error?.status) === 429 ? policy.rateLimitPauseMs : 0
      if (pauseMs > 0) s.notBefore = Math.max(s.notBefore, nowMs + Math.min(pauseMs, policy.maxOpenMs))
    },
    /**
     * A search gave up on a failing host: later ones fail at once until the gate reopens.
     * @param {string} host @param {any} error @param {number} nowMs
     */
    gaveUp (host, error, nowMs) {
      const s = state(host)
      const retryAfterMs = Number.isFinite(error?.retryAfterMs) ? Math.max(0, error.retryAfterMs) : 0
      s.openUntil = Math.max(s.openUntil, nowMs + Math.min(policy.maxOpenMs, Math.max(policy.openMs, retryAfterMs)))
      const attempts = Number(error?.attempts)
      s.openCause = `${error?.message || error}${attempts > 1 ? ` (${attempts} attempts)` : ''}`
    },
    /** The host answered: it is not failing. A `Retry-After` it sent still stands. @param {string} host */
    answered (host) {
      const s = state(host)
      s.failingUntil = 0
      s.openUntil = 0
      s.openCause = ''
    },
    reset () { hosts.clear() },
    /** @param {string} host */
    snapshot (host) { return { ...state(host) } }
  }
}

/** @typedef {ReturnType<typeof createNyaaHostGate>} NyaaHostGate */

/**
 * A query nyaa answers more slowly than the attempt timeout, poll after poll (recorded: 25
 * distinct long OR / breadth queries timed out at 6 s in every master run that asked them).
 *
 * - A search whose every failure was an attempt timeout (no 5xx, 429 or network error) is a
 *   strike against that query (not against the host: the gate stays closed).
 * - The next search of a query with a strike gets one long attempt instead of the usual
 *   ladder of short ones: `slowAttemptTimeoutMs`, capped by the caller's deadline.
 * - After `maxStrikes` such searches in a row, while nyaa answered other queries since the
 *   first strike, the query is read as no rows, loudly (`nyaaQueryTooSlow`), like a query nyaa
 *   refuses: one query nyaa cannot answer in time must not defer its show on every poll. It is
 *   still asked (with the long attempt) on every poll; an answer clears its strikes.
 * - Strikes are forgotten after `forgetMs`.
 */
export const NYAA_SLOW_QUERY_POLICY = Object.freeze({
  slowAttemptTimeoutMs: 30_000,
  maxStrikes: 3,
  forgetMs: 24 * 60 * 60_000
})

/**
 * @param {{ policy?: typeof NYAA_SLOW_QUERY_POLICY }} [opts]
 */
export function createNyaaSlowQueryLog ({ policy = NYAA_SLOW_QUERY_POLICY } = {}) {
  /** @type {Map<string, { strikes: number, firstAt: number, lastAt: number }>} */
  const queries = new Map()
  /** @type {Map<string, number>} when each host last answered any query */
  const answeredAt = new Map()
  const keyOf = (/** @type {string} */ host, /** @type {string} */ query) => `${host}\n${query}`
  /** @param {string} host @param {string} query @param {number} nowMs */
  const entry = (host, query, nowMs) => {
    const key = keyOf(host, query)
    const known = queries.get(key)
    if (known && nowMs - known.lastAt > policy.forgetMs) queries.delete(key)
    return queries.get(key) || null
  }
  return {
    policy,
    /** Strikes this query has (0 when none). @param {string} host @param {string} query @param {number} nowMs */
    strikes (host, query, nowMs) { return entry(host, query, nowMs)?.strikes || 0 },
    /**
     * A search of this query ended on attempt timeouts alone. Returns whether the query is now
     * too slow to wait for (read as no rows).
     * @param {string} host @param {string} query @param {number} nowMs
     */
    timedOut (host, query, nowMs) {
      const known = entry(host, query, nowMs)
      const next = known ? { ...known, strikes: known.strikes + 1, lastAt: nowMs } : { strikes: 1, firstAt: nowMs, lastAt: nowMs }
      queries.set(keyOf(host, query), next)
      return next.strikes >= policy.maxStrikes && (answeredAt.get(host) ?? -Infinity) > next.firstAt
    },
    /** nyaa answered this query (its strikes are cleared) and is answering. @param {string} host @param {string} query @param {number} nowMs */
    answered (host, query, nowMs) {
      queries.delete(keyOf(host, query))
      answeredAt.set(host, Math.max(answeredAt.get(host) ?? -Infinity, nowMs))
    },
    reset () { queries.clear(); answeredAt.clear() }
  }
}

/** @typedef {ReturnType<typeof createNyaaSlowQueryLog>} NyaaSlowQueryLog */

/**
 * Whether a search ended because its query is too slow for nyaa to answer
 * (`createNyaaSlowQueryLog`): read as no rows, loudly, like `nyaaQueryRefused`.
 * @param {any} error
 */
export function nyaaQueryTooSlow (error) {
  return error?.gaveUp === 'too_slow'
}

/** Bound on how often one attempt plans again after waiting at the gate. */
const MAX_GATE_WAITS = 1000

/**
 * One nyaa search with retries.
 *
 * - `attempt(timeoutMs)` performs one request with that timeout and resolves to parsed rows.
 *   Its rows (an empty list included) are the answer. It rejects with an error carrying
 *   `status` (HTTP) and `retryAfterMs` (a `Retry-After` it read) when it can.
 * - A retryable failure (`nyaaSearchRetryable`) waits `nyaaRetryBackoffMs`, or the
 *   `Retry-After`, whichever is longer, and tries again, up to `policy.maxAttempts`.
 * - No attempt starts past `deadlineAt` (or the default budget without one), and no retry
 *   starts with less than `policy.minAttemptMs` left after its wait. Each attempt's timeout is
 *   capped by what is left.
 * - With a `gate` (`createNyaaHostGate`), every attempt also waits for the host's shared
 *   pacing (planning again each time it wakes), and a search fails at once (`NYAA_GATE_OPEN`)
 *   while the host's gate is open.
 * - With a `slowQueries` log and a `query` key (`createNyaaSlowQueryLog`), a query that ended
 *   on attempt timeouts before gets one long attempt, and one that keeps doing so while nyaa
 *   answers others ends as `too_slow` (`nyaaQueryTooSlow`).
 * - When it gives up, the last error is thrown with `attempts` and `gaveUp` ('exhausted' |
 *   'deadline' | 'retry_after' | 'not_retryable' | 'gate_open' | 'too_slow') set on it.
 * - An attempt whose timeout `deadlineAt` cut short, and that timed out on that cut, did not
 *   see nyaa fail: the caller's budget ran out. When every failed attempt was such a cut (or
 *   the host's pacing alone left no time to start), the search ends as `host_deadline_aborted`
 *   (code `HOST_DEADLINE_ABORTED`), like a search sent past the deadline, so the cascade tells
 *   its own truncated ladder from a failing nyaa. A `Retry-After` that leaves no time is nyaa
 *   asking us to wait: that is a failure.
 *
 * @template T
 * @param {{
 *   attempt: (timeoutMs: number, attemptNumber: number) => Promise<T[]>,
 *   deadlineAt?: number,
 *   policy?: typeof NYAA_RETRY_POLICY,
 *   now?: () => number,
 *   sleep?: (ms: number, why?: 'backoff' | 'gate') => Promise<void>,
 *   random?: () => number,
 *   onRetry?: (info: { attempt: number, delayMs: number, error: any }) => void,
 *   gate?: NyaaHostGate,
 *   host?: string,
 *   slowQueries?: NyaaSlowQueryLog,
 *   query?: string
 * }} opts
 * @returns {Promise<{ items: T[], attempts: number }>}
 */
export async function nyaaSearchWithRetry ({ attempt, deadlineAt, policy = NYAA_RETRY_POLICY, now = Date.now, sleep = defaultSleep, random = Math.random, onRetry, gate, host = 'nyaa', slowQueries, query }) {
  const started = now()
  const hasDeadline = typeof deadlineAt === 'number' && Number.isFinite(deadlineAt)
  const until = hasDeadline ? deadlineAt : started + policy.defaultBudgetMs
  /** @param {number} attempts @param {any} [cause] */
  const deadlineAborted = (attempts, cause) => Object.assign(new Error('host_deadline_aborted'), {
    code: 'HOST_DEADLINE_ABORTED', attempts, gaveUp: 'deadline', ...(cause !== undefined ? { cause } : {})
  })
  // Nothing starts once the caller's deadline has passed: its answer could not be used.
  if (started >= until) throw deadlineAborted(0)
  const slowLog = slowQueries && typeof query === 'string' && query ? slowQueries : null
  // A query that ended on attempt timeouts before: one long attempt, not a ladder of short ones.
  const slowQuery = !!slowLog && slowLog.strikes(host, /** @type {string} */ (query), started) > 0
  const attemptTimeoutMs = slowQuery ? Math.max(policy.attemptTimeoutMs, NYAA_SLOW_QUERY_POLICY.slowAttemptTimeoutMs) : policy.attemptTimeoutMs
  // Whether nyaa itself failed at least once, as opposed to the caller's budget only cutting
  // attempts short; and whether any of those failures was more than an attempt timing out.
  let nyaaFailed = false
  let hostFailed = false
  /** @type {any} */
  let lastError = null
  /**
   * The error a search that gives up after `n` attempts throws.
   * @param {any} error @param {number} n @param {string} gaveUp
   */
  const giveUp = (error, n, gaveUp) => {
    if (!nyaaFailed && !nyaaEsTimeout(error)) return deadlineAborted(n, error)
    const failure = error instanceof Error ? error : new Error(String(error))
    if (failure.attempts == null) failure.attempts = n
    failure.gaveUp = gaveUp
    // A host that failed this search's retries (or asked for a pause too long to wait out)
    // is failing for every search: the gate holds the others back for a while. Attempts that
    // only timed out are this query's (the slow-query log), not the host's.
    if (gate && hostFailed && nyaaSearchRetryable(failure) && (gaveUp === 'exhausted' || gaveUp === 'retry_after' || (gaveUp === 'deadline' && n >= 2))) {
      gate.gaveUp(host, failure, now())
    }
    if (slowLog && !hostFailed && nyaaAttemptTimedOut(failure) && slowLog.timedOut(host, /** @type {string} */ (query), now())) {
      failure.gaveUp = 'too_slow'
    }
    return failure
  }
  /** The host's gate is open: fail now (a search part-way through keeps its own last error). @param {number} n */
  const gateClosedOn = (n) => {
    const open = gate?.openError(host, now())
    if (!open) return null
    if (n === 1) return open
    nyaaFailed = true
    return giveUp(lastError, n - 1, 'gate_open')
  }
  const maxAttempts = slowQuery ? 1 : policy.maxAttempts
  for (let n = 1; ; n++) {
    if (gate) {
      let paced = false
      let sendAt = 0
      for (let waits = 0; ; waits++) {
        const closed = gateClosedOn(n)
        if (closed) throw closed
        // Planned again after every wait: a Retry-After received, or a request sent, meanwhile counts.
        const slot = gate.plan(host, { retry: n > 1, nowMs: now() })
        if (!slot.cause) {
          paced = paced || slot.paced
          // The instant the plan checked is the start recorded: a clock read again here could read earlier
          // (a clock resync) and record a start closer than the gap to the last one.
          sendAt = slot.at
          break
        }
        if (slot.startAt + policy.minAttemptMs > until || waits >= MAX_GATE_WAITS) {
          if (slot.cause === 'retry_after') {
            // nyaa asked every search to wait past this one's budget: nyaa is not answering it.
            nyaaFailed = true
            hostFailed = true
            if (n === 1) {
              throw Object.assign(new Error(`${host} asked to wait ${Math.ceil((slot.startAt - now()) / 1000)}s (Retry-After)`), {
                code: 'NYAA_RETRY_AFTER', attempts: 0, gaveUp: 'retry_after'
              })
            }
            throw giveUp(lastError, n - 1, 'retry_after')
          }
          // The host's pacing alone leaves no time: the caller's budget ran out.
          throw n === 1 ? deadlineAborted(0) : giveUp(lastError, n - 1, 'deadline')
        }
        paced = true
        await sleep(Math.max(0, slot.startAt - now()), 'gate')
      }
      // Recorded at the actual send (nothing is awaited between the plan and the request), so the next
      // request's gap runs from here.
      gate.started(host, sendAt, { paced })
    }
    const timeoutMs = Math.max(1, Math.min(attemptTimeoutMs, until - now()))
    const cut = timeoutMs < policy.attemptTimeoutMs
    try {
      const items = await attempt(timeoutMs, n)
      gate?.answered(host)
      if (slowLog) slowLog.answered(host, /** @type {string} */ (query), now())
      return { items, attempts: n }
    } catch (error) {
      lastError = error
      const retryable = nyaaSearchRetryable(error)
      const esTimeout = nyaaEsTimeout(error)
      if (esTimeout) {
        // nyaa answered (its search backend timed out on this query): the host is up, the query is retried a limited number of times.
        gate?.answered(host)
      } else if (!(cut && nyaaAttemptTimedOut(error))) {
        nyaaFailed = true
        if (!nyaaAttemptTimedOut(error)) hostFailed = true
        if (retryable) gate?.failed(host, error, now())
        // A status nyaa will not retry is still the host answering.
        else if (Number(error?.status) > 0) gate?.answered(host)
      }
      if (!retryable) throw giveUp(error, n, 'not_retryable')
      if (esTimeout && n >= Math.min(maxAttempts, NYAA_ES_TIMEOUT_MAX_ATTEMPTS)) throw giveUp(error, n, 'es_timeout')
      if (n >= maxAttempts) throw giveUp(error, n, 'exhausted')
      const retryAfterMs = Number.isFinite(error?.retryAfterMs) ? Math.max(0, error.retryAfterMs) : null
      if (retryAfterMs != null && retryAfterMs > policy.maxRetryAfterMs) throw giveUp(error, n, 'retry_after')
      const delayMs = Math.max(nyaaRetryBackoffMs(n, policy, random), retryAfterMs ?? 0)
      if (now() + delayMs + policy.minAttemptMs > until) throw giveUp(error, n, retryAfterMs != null && retryAfterMs >= delayMs ? 'retry_after' : 'deadline')
      onRetry?.({ attempt: n, delayMs, error })
      await sleep(delayMs, 'backoff')
    }
  }
}
