/**
 * Releases only a private tracker serves (BakaBT and the like, mirrored by Anime Tosho): kept and shown in their own section right
 * after Usenet, only when the episode has some (owner 2026-11-03: "should be like kept anyways but displayed in its own section
 * that is shown after usenet if such torrents exist in the current pool"). The index serves them per episode in
 * `privatelyAvailable[]`. The app can't download them and AutoGrab never takes them: they never enter the candidate pool, and the
 * modal lists them with no magnet or NZB link.
 *
 * Only the tracker's registrable domain is ever shown (`bakabt.me`), never an announce URL or anything after the host.
 */

/** @type {((target: any) => Array<{ btih: string, name?: string, size?: number | string | null, tracker?: string | null, uploaded?: string | null }>) | null} */
let privateSource = null

/** Connect (or, with null, disconnect) the release index's private-tracker-only rows (`releaseIndexClient.js` `privateRows`). */
export function setReleaseIndexPrivateSource (fn) {
  privateSource = typeof fn === 'function' ? fn : null
}

/**
 * The registrable domain of a tracker as the index names it ("bakabt.me", "https://tracker.bakabt.me:2710/announce?passkey=…" →
 * "bakabt.me"); '' when it isn't a host name. Two labels, or three under a two-letter country code's second level ("co.uk").
 * @param {unknown} value
 */
export function trackerDomain (value) {
  let host = String(value || '').trim().toLowerCase()
  if (!host) return ''
  host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split(/[/?#]/)[0].replace(/^[^@]*@/, '').replace(/:\d+$/, '').replace(/\.$/, '')
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return ''
  const labels = host.split('.')
  const tld = labels[labels.length - 1]
  const second = labels[labels.length - 2]
  const keep = labels.length > 2 && tld.length === 2 && /^(co|com|net|org|ac|gov|edu|ne|or)$/.test(second) ? 3 : 2
  return labels.slice(-keep).join('.')
}

/**
 * The index's private-tracker-only rows for the target's episode, as `{ infoHash, title, size, tracker, pubDate }`: a row without a
 * name or a tracker domain is left out. None when nothing is connected, and none when the source fails.
 * @param {any} target
 */
export function releaseIndexPrivateAnswers (target) {
  if (!privateSource || !target) return []
  try {
    const rows = privateSource(target)
    /** @type {Array<{ infoHash: string, title: string, size: number | string | null, tracker: string, pubDate: string }>} */
    const out = []
    for (const row of Array.isArray(rows) ? rows : []) {
      const infoHash = String(row?.btih || '').trim().toLowerCase()
      const title = typeof row?.name === 'string' ? row.name.trim().slice(0, 500) : ''
      const tracker = trackerDomain(row?.tracker)
      if (!/^[a-f0-9]{40}$/.test(infoHash) || !title || !tracker || out.some((prior) => prior.infoHash === infoHash)) continue
      out.push({ infoHash, title, tracker, size: typeof row?.size === 'number' || typeof row?.size === 'string' ? row.size : null,
        pubDate: typeof row?.uploaded === 'string' ? row.uploaded : '' })
    }
    return out
  } catch {
    return []
  }
}
