/**
 * "The official upload *is* the release."
 *
 * A whole class of AniList entries has no torrent anywhere, and never will: a run of
 * one-minute instant-noodle commercials, a two-minute web short, a four-minute promo
 * film for a ward office. Nobody rips them because there is nothing to rip from — the
 * studio published them on its own YouTube channel and that is the distribution. In a
 * library audit they are indistinguishable from a real coverage failure: every host
 * returns zero and the entry sits on the miss list forever.
 *
 * AniList already carries the link in `trailer`, which for an entry like this is not a
 * trailer at all but the work itself. Surfacing it turns a dead end into something the
 * user can actually watch.
 *
 * Measured on the JaPawn list: of 36 entries still auditing as a miss, 17 match this
 * test, including every one whose AniList page carries an official YouTube or Vimeo
 * streaming link.
 *
 * `trailer` is not the only place AniList files that link, and it is not even the usual
 * one. Asked directly about the 405 audit misses that return zero rows from every host —
 * no torrent exists for them anywhere — 192 carry an official `externalLinks` entry of
 * type STREAMING, and 75 of those name YouTube while `trailer` is empty. Same fact, a
 * different field, and reading only one of them wrote off entries whose distribution
 * link was sitting on the media record the whole time.
 *
 * YouTube is embeddable. The rest of that 192 is not: 117 unique entries name Bilibili,
 * iQIYI, Tencent Video or Youku (AniList also stores those as "iQ", "Bilibili TV",
 * "Youku TV"). Those get a link-out, not a player — Shiru cannot embed them, and the
 * caller already established the torrent search came back empty.
 */

/**
 * Formats where a very short runtime means "web/promo piece", not "episode of a series".
 *
 * `TV` is deliberately absent: a full-length broadcast series gets ripped, and its
 * `trailer` is a trailer.
 *
 * `TV_SHORT` was excluded on the same reasoning — "still a broadcast series, still
 * ripped" — and the audit falsifies that for the short end of the format. Across the
 * four coverage corpora, 40 TV_SHORT entries running 1–13 minutes carry an official
 * YouTube upload and return **zero rows from every host**: Ohiru no Shocker-san
 * (1 min × 50), Liella no Uta, Kumarba, Looney Tunes Gokko, the Tiniping shorts. They
 * are the same web-native piece an ONA short is; only the AniList format label differs.
 * The 15-minute YouTube gate below still applies — most YouTube ids on a long
 * entry are trailers — and the only caller asks after the search came back empty,
 * so a TV short that *is* ripped never reaches this.
 */
const WEB_FORMATS = new Set(['ONA', 'SPECIAL', 'MUSIC', 'MOVIE', 'OVA', 'TV_SHORT'])

/**
 * Longest runtime still readable as "the YouTube *trailer* is the work".
 *
 * Shorts are the exception: AniList files the work under `trailer`, and that clip
 * really is the short. A 24-minute ONA or a 90-minute film's `trailer` is almost
 * always a trailer, so it is not embedded.
 *
 * A YouTube id in `externalLinks` of type STREAMING is different: when the torrent
 * search already came back empty, that link is the distribution at any runtime and
 * is embedded. Other platforms still go out as a CTA.
 */
const MAX_SHORT_MINUTES = 15

/**
 * AniList site strings (lowercased) that cannot be embedded and are offered as a
 * link-out instead. Netflix / Hulu / WeTV stay out — those are subscription shelves,
 * not the studio publishing the work itself.
 *
 * @type {Record<string, { site: string, label: string }>}
 */
const LINK_OUT_SITES = {
  bilibili: { site: 'bilibili', label: 'Bilibili' },
  'bilibili tv': { site: 'bilibili', label: 'Bilibili' },
  iqiyi: { site: 'iqiyi', label: 'iQIYI' },
  iq: { site: 'iqiyi', label: 'iQIYI' },
  'tencent video': { site: 'tencent', label: 'Tencent Video' },
  tencent: { site: 'tencent', label: 'Tencent Video' },
  youku: { site: 'youku', label: 'Youku' },
  'youku tv': { site: 'youku', label: 'Youku' }
}

/**
 * The YouTube video id inside an `externalLinks` URL, or ''.
 *
 * Covers the three shapes AniList stores: `watch?v=`, `youtu.be/`, and the `/embed/`
 * form. A channel or playlist URL yields nothing on purpose — "the studio has a channel"
 * is not "this work is at this address".
 *
 * @param {string} url
 */
function youtubeIdFromUrl (url) {
  const s = String(url || '').trim()
  if (!s) return ''
  const m =
    /[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)/.exec(s) ||
    /youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/.exec(s) ||
    /youtube\.com\/(?:embed|v|shorts)\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/.exec(s)
  return m ? m[1] : ''
}

/**
 * An http(s) URL string, or ''.
 *
 * @param {string | null | undefined} url
 */
function httpUrl (url) {
  const s = String(url || '').trim()
  if (!/^https?:\/\//i.test(s)) return ''
  try {
    const parsed = new URL(s)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    return s
  } catch {
    return ''
  }
}

/**
 * Link-out identity from a URL's host, for the case AniList's `site` string drifts.
 * Host match is a fallback, not the primary key — `v.qq.com` only, never bare `qq.com`.
 *
 * @param {string} url
 * @returns {{ site: string, label: string } | null}
 */
function linkOutFromHost (url) {
  let host
  try {
    host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase()
  } catch {
    return null
  }
  if (host === 'bilibili.com' || host.endsWith('.bilibili.com') || host === 'bilibili.tv' || host.endsWith('.bilibili.tv') || host === 'b23.tv') {
    return LINK_OUT_SITES.bilibili
  }
  if (host === 'iqiyi.com' || host.endsWith('.iqiyi.com') || host === 'iq.com' || host.endsWith('.iq.com')) {
    return LINK_OUT_SITES.iqiyi
  }
  if (host === 'v.qq.com') return LINK_OUT_SITES['tencent video']
  if (host === 'youku.com' || host.endsWith('.youku.com') || host === 'youku.tv' || host.endsWith('.youku.tv')) {
    return LINK_OUT_SITES.youku
  }
  return null
}

/**
 * STREAMING rows only — INFO and SOCIAL are the studio homepage and its Twitter.
 *
 * @param {{ externalLinks?: Array<{ site?: string, type?: string, url?: string }> | null }} media
 */
function streamingLinks (media) {
  const links = Array.isArray(media?.externalLinks) ? media.externalLinks : []
  return links.filter((link) => String(link?.type || '').toUpperCase() === 'STREAMING')
}

/**
 * The first embeddable official stream on the media record, or null.
 *
 * Only YouTube, because that is what the caller can actually embed. Chinese-platform
 * STREAMING links go through `linkOutStreamFor`.
 *
 * @param {{ externalLinks?: Array<{ site?: string, type?: string, url?: string }> | null }} media
 */
function embeddableStreamFor (media) {
  for (const link of streamingLinks(media)) {
    if (String(link?.site || '').trim().toLowerCase() !== 'youtube') continue
    const id = youtubeIdFromUrl(link?.url)
    if (id) return { id, site: 'youtube' }
  }
  return null
}

/**
 * The first official stream the player cannot embed, or null.
 *
 * @param {{ externalLinks?: Array<{ site?: string, type?: string, url?: string }> | null }} media
 * @returns {{ site: string, url: string, label: string } | null}
 */
function linkOutStreamFor (media) {
  for (const link of streamingLinks(media)) {
    const url = httpUrl(link?.url)
    if (!url) continue
    const named = LINK_OUT_SITES[String(link?.site || '').trim().toLowerCase()]
    const ident = named || linkOutFromHost(url)
    if (!ident) continue
    return { site: ident.site, url, label: ident.label }
  }
  return null
}

/**
 * @param {{ duration?: number } | null | undefined} media
 * @returns {'short' | 'long' | 'unknown'}
 */
function runtimeClass (media) {
  const minutes = Number(media?.duration)
  if (!Number.isFinite(minutes) || minutes <= 0) return 'unknown'
  return minutes > MAX_SHORT_MINUTES ? 'long' : 'short'
}

/**
 * The official upload for a work that only ever existed as one, or null.
 *
 * Two YouTube sources, two gates, then a clip check:
 *
 * - A YouTube id in `externalLinks` of type STREAMING is the studio publishing
 *   the work. Short pieces embed immediately. After an empty torrent search it
 *   is tried at any runtime — 24-minute ONAs and films included.
 * - `trailer` is tried only when the runtime says the clip can be the work:
 *   ≤15 minutes, or unknown duration after the torrent search came back empty.
 *   STREAMING is preferred when both exist: measured on the coverage corpora,
 *   eight shorts file a 30–90s PV under `trailer` and the film under STREAMING.
 *
 * `confirmOfficialUpload` then fetches the YouTube title and duration. A 11-minute
 * TV_SHORT whose `trailer` is a 37-second 予告 is not the work (Tiniping, Kumarba).
 * A 2-minute CM whose AniList duration is also 2 minutes is, even if titled PV.
 *
 * A STREAMING link to any other platform is a link-out CTA, not a player.
 * With `lastResort` those CTAs are also offered at any runtime.
 *
 * @param {{ format?: string, duration?: number, trailer?: { id?: string, site?: string } | null, externalLinks?: Array<{ site?: string, type?: string, url?: string }> | null } | null | undefined} media
 * @param {{ lastResort?: boolean }} [opts]
 * @returns {{ id: string, site: string } | { site: string, url: string, label: string } | null}
 */
export function officialUploadFor (media, opts = {}) {
  if (!WEB_FORMATS.has(String(media?.format || '').toUpperCase())) return null
  const lastResort = !!opts.lastResort
  const runtime = runtimeClass(media)

  const trailer = youtubeTrailerFor(media)
  const stream = embeddableStreamFor(media)
  // STREAMING first: when the ids differ, `trailer` is the PV more often than the film.
  if (stream) {
    if (runtime === 'short') return stream
    if (lastResort) return stream
  }
  if (trailer) {
    if (runtime === 'short') return trailer
    if (runtime === 'unknown' && lastResort) return trailer
  }

  const linkOut = linkOutStreamFor(media)
  if (!linkOut) return null
  if (runtime === 'short') return linkOut
  if (lastResort) return linkOut
  return null
}

/**
 * @param {{ trailer?: { id?: string, site?: string } | null } | null | undefined} media
 * @returns {{ id: string, site: string } | null}
 */
function youtubeTrailerFor (media) {
  const trailerId = String(media?.trailer?.id || '').trim()
  const trailerSite = String(media?.trailer?.site || '').trim().toLowerCase()
  return trailerId && trailerSite === 'youtube' ? { id: trailerId, site: trailerSite } : null
}

/**
 * Title tokens that mean the YouTube clip is a PV, not the work.
 *
 * Duration still wins: a 2-minute AniList entry whose clip is 114 seconds titled
 * "TVCM" *is* the commercial. Title-only rejects need a much shorter clip.
 */
const TRAILER_TITLE_RE = /(?:\b(?:official\s+)?(?:trailer|teaser|preview|promo(?:tional)?|tv\s*spot|tvspot|tv\s*cm)\b|\b(?:pv|cm)\d*\b|予告(?:編)?|トレーラー|ティザー|プロモ(?:ーション)?|预告(?:片)?|預告(?:片)?|宣传片|宣傳片|先导片|先導片|예고편)/i

/**
 * Whether a YouTube clip is a trailer of the AniList entry, not the entry itself.
 *
 * Measured on 1,522 empty-search YouTube ids (2026-08-13): duration ratio is the
 * load-bearing signal (106 / 106 long ripped-show trailers). Title keywords only
 * caught 81 of those, and 50 of 118 short PVs we would have embedded had no
 * trailer word in the title.
 *
 * @param {{ title?: string | null, seconds?: number | null, durationMinutes?: number | null }} clip
 * @returns {boolean}
 */
export function isLikelyTrailerClip (clip = {}) {
  const title = String(clip?.title || '')
  const seconds = Number(clip?.seconds)
  const hasSeconds = Number.isFinite(seconds) && seconds > 0
  const alMinutes = Number(clip?.durationMinutes)
  const alSec = Number.isFinite(alMinutes) && alMinutes > 0 ? alMinutes * 60 : null
  const titledTrailer = TRAILER_TITLE_RE.test(title)

  if (!hasSeconds) {
    // No YouTube runtime: only refuse a labeled PV of a longer (or unknown) work.
    return titledTrailer && (alSec == null || alSec >= 10 * 60)
  }
  if (alSec != null) {
    const ratio = seconds / alSec
    if (ratio >= 0.70) return false
    if (ratio <= 0.35) return true
    if (seconds <= 210 && alSec >= 10 * 60) return true
    if (titledTrailer) return true
    return false
  }
  if (titledTrailer && seconds <= 4 * 60) return true
  return false
}

/** @type {Map<string, Promise<{ title: string, seconds: number | null } | null> | { title: string, seconds: number | null } | null>} */
const clipCache = new Map()

/**
 * YouTube title + duration via the innertube player endpoint. No API key.
 * Fail-soft: network / age-gate / parse errors return null and the caller
 * keeps the AniList id (same as before this check existed).
 *
 * @param {string} id
 * @returns {Promise<{ title: string, seconds: number | null } | null>}
 */
export async function fetchYoutubeClip (id) {
  const vid = String(id || '').trim()
  if (!/^[A-Za-z0-9_-]{11}$/.test(vid)) return null
  if (clipCache.has(vid)) return clipCache.get(vid)

  const pending = (async () => {
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), 8000)
    try {
      const res = await globalThis.fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        },
        body: JSON.stringify({
          context: { client: { clientName: 'WEB', clientVersion: '2.20240813.01.00', hl: 'en', gl: 'US' } },
          videoId: vid
        }),
        signal: ac.signal
      })
      if (!res || typeof res.json !== 'function' || !res.ok) return null
      const data = await res.json()
      const details = data?.videoDetails || {}
      const seconds = Number(details.lengthSeconds)
      return {
        title: String(details.title || ''),
        seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : null
      }
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  })()

  clipCache.set(vid, pending)
  const got = await pending
  clipCache.set(vid, got)
  return got
}

/**
 * Same gates as `officialUploadFor`, then drop YouTube ids that are actually PVs.
 *
 * Call this from the empty-search CTA and the coverage probe. Unit tests inject
 * `fetchClip` so they do not hit the network.
 *
 * A long `trailer` (AniList duration > 15) is offered only when the clip runtime
 * matches the work — SpoGOMI / Fiore Storia 本編, not a theatrical 予告.
 *
 * @param {{ format?: string, duration?: number, trailer?: { id?: string, site?: string } | null, externalLinks?: Array<{ site?: string, type?: string, url?: string }> | null } | null | undefined} media
 * @param {{ lastResort?: boolean, fetchClip?: (id: string) => Promise<{ title?: string, seconds?: number | null } | null> }} [opts]
 * @returns {Promise<{ id: string, site: string, clip?: { title: string, seconds: number | null } } | { site: string, url: string, label: string } | null>}
 */
export async function confirmOfficialUpload (media, opts = {}) {
  if (!WEB_FORMATS.has(String(media?.format || '').toUpperCase())) return null
  const lastResort = !!opts.lastResort
  const runtime = runtimeClass(media)
  const trailer = youtubeTrailerFor(media)
  const stream = embeddableStreamFor(media)
  const fetchClip = typeof opts.fetchClip === 'function' ? opts.fetchClip : fetchYoutubeClip

  /** @type {Array<{ id: string, site: string, from: 'stream' | 'trailer' | 'trailer-long' }>} */
  const youtube = []
  if (stream && (runtime === 'short' || lastResort)) {
    youtube.push({ ...stream, from: 'stream' })
  }
  if (trailer) {
    if (runtime === 'short' || (runtime === 'unknown' && lastResort)) {
      if (!youtube.some((c) => c.id === trailer.id)) youtube.push({ ...trailer, from: 'trailer' })
    } else if (runtime === 'long' && lastResort && (!stream || stream.id !== trailer.id)) {
      youtube.push({ ...trailer, from: 'trailer-long' })
    }
  }

  for (const cand of youtube) {
    let clip = null
    try {
      clip = await fetchClip(cand.id)
    } catch {
      clip = null
    }
    const title = clip?.title || ''
    const seconds = clip?.seconds ?? null
    const reject = isLikelyTrailerClip({
      title,
      seconds,
      durationMinutes: media?.duration
    })
    if (cand.from === 'trailer-long') {
      const alSec = Number(media?.duration) * 60
      if (!Number.isFinite(seconds) || seconds <= 0) continue
      if (reject) continue
      if (Number.isFinite(alSec) && alSec > 0 && seconds / alSec < 0.70) continue
      return { id: cand.id, site: 'youtube', clip: { title, seconds } }
    }
    if (reject) continue
    return { id: cand.id, site: 'youtube', clip: { title, seconds } }
  }

  const linkOut = linkOutStreamFor(media)
  if (!linkOut) return null
  if (runtime === 'short' || lastResort) return linkOut
  return null
}
