/**
 * The release index's instant events: its stream (`GET /events`, Server-Sent Events) of releases the index's precomputed Shiru
 * judgement matched to a new episode of an airing show, minutes after the upload. Each event becomes a lead for its (AniList id,
 * episode): the same row `releaseIndexSearch.js` makes of the index's answers (a Nyaa row with `idLead`), so the name stage and the
 * walk's file proof decide it as any other row. Nothing the index decided travels with it: the event's proof and file are not read.
 *
 * The stream carries every show (the request names none, so the index learns nothing about what this user watches); the app keeps
 * the leads in memory for `LEAD_TTL_MS` and wakes AutoGrab for an event of a show on the user's list.
 *
 * Nothing connects until the index is hosted (`connectReleaseIndexEvents` is called with no URL, it does nothing).
 */
import { addReleaseIndexCandidateSource } from './releaseIndexSearch.js'

export const LEAD_TTL_MS = 3 * 24 * 3600 * 1000
const MAX_LEADS = 5000

/**
 * A Server-Sent Events parser: feed it decoded text in any chunking; `onMessage({ id, event, data, retry })` per dispatched message.
 * @param {(m: { id: string | null, event: string, data: string, retry: number | null }) => void} onMessage
 */
export function createSseParser (onMessage) {
  let buffer = ''
  let data = []
  let event = ''
  let id = null
  let retry = null
  const dispatch = () => {
    if (data.length) onMessage({ id, event: event || 'message', data: data.join('\n'), retry })
    data = []
    event = ''
    retry = null
  }
  return {
    feed (text) {
      buffer += text
      let nl
      while ((nl = buffer.search(/\r\n|\r|\n/)) >= 0) {
        const line = buffer.slice(0, nl)
        buffer = buffer.slice(nl + (buffer.startsWith('\r\n', nl) ? 2 : 1))
        if (line === '') { dispatch(); continue }
        if (line.startsWith(':')) continue
        const colon = line.indexOf(':')
        const field = colon < 0 ? line : line.slice(0, colon)
        const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '')
        if (field === 'data') data.push(value)
        else if (field === 'event') event = value
        else if (field === 'id' && !value.includes('\0')) id = value
        else if (field === 'retry' && /^\d+$/.test(value)) retry = Number(value)
      }
    }
  }
}

/**
 * The lead an event carries, or null: a positive AniList id and episode, a 40-hex info hash, a Nyaa id and a name (what the
 * existence check, the `.torrent` link and the name stage read).
 * @param {any} event
 * @returns {{ anilistId: number, episode: number, row: { btih: string, name: string, size: number | null, nyaa: number, uploaded: string | null } } | null}
 */
export function eventLead (event) {
  const anilistId = Number(event?.anilistId)
  const episode = Number(event?.episode)
  const r = event?.release
  const btih = String(r?.btih || '').trim().toLowerCase()
  const nyaa = Number(r?.nyaa)
  const name = typeof r?.name === 'string' ? r.name.trim() : ''
  if (!Number.isSafeInteger(anilistId) || anilistId <= 0 || !Number.isSafeInteger(episode) || episode <= 0) return null
  if (!/^[a-f0-9]{40}$/.test(btih) || !Number.isSafeInteger(nyaa) || nyaa <= 0 || !name) return null
  const size = Number(r?.size)
  return { anilistId, episode, row: { btih, name, size: Number.isFinite(size) && size > 0 ? size : null, nyaa, uploaded: typeof r?.uploaded === 'string' ? r.uploaded : null } }
}

/**
 * Leads by (AniList id, episode), kept `ttlMs` and at most `max` (oldest dropped first).
 * @param {{ ttlMs?: number, max?: number, now?: () => number }} [o]
 */
export function createLeadStore ({ ttlMs = LEAD_TTL_MS, max = MAX_LEADS, now = Date.now } = {}) {
  /** @type {Map<string, { at: number, row: any }>} key `${anilistId}:${episode}:${btih}` */
  const leads = new Map()
  const prune = () => {
    const cutoff = now() - ttlMs
    for (const [k, v] of leads) if (v.at < cutoff) leads.delete(k)
    while (leads.size > max) leads.delete(leads.keys().next().value)
  }
  return {
    /** Add a lead; true when it is new. */
    add (lead) {
      if (!lead) return false
      const key = `${lead.anilistId}:${lead.episode}:${lead.row.btih}`
      if (leads.has(key)) return false
      leads.set(key, { at: now(), row: lead.row })
      prune()
      return true
    },
    /** The leads of a grab target's episode (`anilistId`, `nextEpisode`), as `releaseIndexSearch.js` rows. */
    rowsFor (target) {
      prune()
      const prefix = `${Number(target?.anilistId)}:${Number(target?.nextEpisode)}:`
      const out = []
      for (const [k, v] of leads) if (k.startsWith(prefix)) out.push(v.row)
      return out
    },
    size: () => { prune(); return leads.size }
  }
}

const sleep = (ms, signal) => new Promise((resolve) => {
  const t = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => { clearTimeout(t); resolve(undefined) }, { once: true })
})

/**
 * Subscribe to the index's event stream: reconnects with a growing pause (the server's `retry:` first), resuming after the last
 * event seen (`Last-Event-ID`). `onEvent` gets each parsed `release` event; a malformed one is skipped.
 * @param {{ url: string, fetch?: typeof fetch, onEvent: (e: any) => void, onState?: (s: string) => void, lastEventId?: string | null,
 *   retryMs?: number, maxRetryMs?: number }} o
 */
export function subscribeReleaseIndexEvents ({ url, fetch: fetchImpl = globalThis.fetch, onEvent, onState = () => {}, lastEventId = null, retryMs = 5000, maxRetryMs = 5 * 60000 }) {
  const controller = new AbortController()
  let last = lastEventId
  let serverRetry = null
  let closed = false
  const loop = (async () => {
    let pause = retryMs
    for (;;) {
      if (closed) break
      try {
        onState('connecting')
        const res = await fetchImpl(url, { headers: { accept: 'text/event-stream', ...(last ? { 'last-event-id': String(last) } : {}) }, signal: controller.signal })
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
        onState('open')
        pause = retryMs
        const parser = createSseParser((m) => {
          if (m.retry != null) serverRetry = m.retry
          if (m.id != null) last = m.id
          if (m.event !== 'release') return
          let e
          try { e = JSON.parse(m.data) } catch { return }
          try { onEvent(e) } catch { /* a consumer's failure never ends the stream */ }
        })
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          parser.feed(decoder.decode(value, { stream: true }))
        }
        onState('closed')
      } catch {
        if (closed) break
        onState('error')
      }
      if (closed) break
      await sleep(serverRetry ?? pause, controller.signal)
      pause = Math.min(maxRetryMs, pause * 2)
    }
  })()
  return {
    lastEventId: () => last,
    done: loop,
    close () { closed = true; controller.abort() }
  }
}

/**
 * Connect the index's events to AutoGrab: every event's lead joins the release-index search rows of its (AniList id, episode), and
 * `wake({ anilistId, episode })` is called once per new lead, at most once per `wakeGapMs` per show and episode (the caller checks
 * whether the show is on the list and asks AutoGrab to look at that episode now). Returns `{ close, store }`; without a URL nothing
 * is connected.
 * @param {{ url?: string | null, fetch?: typeof fetch, wake?: (t: { anilistId: number, episode: number }) => any, store?: ReturnType<typeof createLeadStore>,
 *   wakeGapMs?: number, now?: () => number, retryMs?: number }} o
 */
export function connectReleaseIndexEvents ({ url = null, fetch: fetchImpl, wake = () => {}, store = createLeadStore(), wakeGapMs = 60000, now = Date.now, retryMs } = {}) {
  if (!url) return { close () {}, store, connected: false }
  const removeSource = addReleaseIndexCandidateSource((target) => store.rowsFor(target))
  const woke = new Map()
  const sub = subscribeReleaseIndexEvents({
    url,
    fetch: fetchImpl,
    retryMs,
    onEvent (event) {
      const lead = eventLead(event)
      if (!store.add(lead)) return
      const key = `${lead.anilistId}:${lead.episode}`
      if (now() - (woke.get(key) || -Infinity) < wakeGapMs) return
      woke.set(key, now())
      Promise.resolve().then(() => wake({ anilistId: lead.anilistId, episode: lead.episode })).catch(() => {})
    }
  })
  return { close () { sub.close(); removeSource() }, store, connected: true, subscription: sub }
}
