/**
 * AutoGrab → Shiru notification bridge (grab complete / foreign-only miss).
 * Air reminders stay on stock animeschedule / Interface → releasesNotify.
 */
import { queueNotification } from '@/modules/notification/manager.js'
import { cache } from '@/modules/cache.js'
import { anilistClient } from '@/modules/providers/anilist/anilist.js'
import { getSeasonalSettings } from '../settings.js'
import { inQuietHours } from './filters.js'
import Debug from 'debug'

const debug = Debug('ui:seasonal:notify')

/** @type {Set<string>} */
const notifiedReady = new Set()
/** @type {Set<string>} */
const notifiedForeign = new Set()

/**
 * @param {number} anilistId
 * @returns {Promise<{ media: any, title: string, cover: string | undefined }>}
 */
async function mediaBits (anilistId, displayTitle, coverHint) {
  let media = cache.getMedia(anilistId)
  if (!media?.id) {
    try { media = await cache.requestMedia(anilistId) } catch (_) {}
  }
  const title = displayTitle
    || anilistClient.title(media)
    || media?.title?.userPreferred
    || `#${anilistId}`
  const cover = coverHint || media?.coverImage?.medium
  return { media, title, cover }
}

/**
 * Bound a notify-dedupe set so long sessions cannot grow without limit.
 * @param {Set<string>} set
 * @param {string} key
 */
function rememberNotifyKey (set, key) {
  if (set.has(key)) return false
  set.add(key)
  if (set.size > 400) {
    const drop = [...set].slice(0, 100)
    for (const k of drop) set.delete(k)
  }
  return true
}

/**
 * @param {import('./types.js').GrabEvent} ev
 * @param {{ force?: boolean }} [opts]
 */
export async function notifyGrabReady (ev, opts = {}) {
  if (!ev?.anilistId || ev.episode == null) return
  const settings = getSeasonalSettings()
  if (settings.grabNotify === false) return
  if (!opts.force && inQuietHours(Date.now(), settings.quietHours)) {
    debug('skip notify (quiet hours)', ev.anilistId, ev.episode)
    return
  }

  const key = `${ev.anilistId}:${ev.episode}:${ev.hash || ''}`
  if (!rememberNotifyKey(notifiedReady, key)) return

  const { media, title, cover } = await mediaBits(ev.anilistId, ev.displayTitle, ev.cover)
  const link = ev.link || (ev.hash ? `magnet:?xt=urn:btih:${ev.hash}` : '')

  queueNotification({
    id: ev.anilistId,
    title,
    message: `Episode ${ev.episode} is ready to watch${ev.group ? ` · ${ev.group}` : ''}`,
    icon: cover,
    iconXL: media?.coverImage?.extraLarge || cover,
    heroImg: media?.bannerImage,
    episode: ev.episode,
    timestamp: Math.floor(Date.now() / 1000),
    format: media?.format,
    click_action: 'TORRENT',
    hash: ev.hash,
    magnet: link,
    button: [
      { text: 'Watch Now', activation: link ? `shiru://torrent/${link}` : `shiru://anime/${ev.anilistId}` },
      { text: 'View Anime', activation: `shiru://anime/${ev.anilistId}` }
    ],
    activation: {
      type: 'protocol',
      launch: `shiru://anime/${ev.anilistId}`
    }
  })
  debug('queued grab-ready notify', key)
}

/**
 * AutoGrab found matching releases, but every one is non-English / RAW.
 *
 * Never downloads them — notifies once per episode so the miss is not silent, and the
 * user can open the modal's foreign fold and decide.
 *
 * @param {{
 *   anilistId: number,
 *   episode: number,
 *   displayTitle?: string,
 *   cover?: string,
 *   languageLabel?: string,
 *   sampleTitle?: string,
 *   count?: number
 * }} ev
 * @param {{ force?: boolean }} [opts]
 */
export async function notifyForeignOnly (ev, opts = {}) {
  if (!ev?.anilistId || ev.episode == null) return
  const settings = getSeasonalSettings()
  if (settings.grabNotify === false) return
  if (!opts.force && inQuietHours(Date.now(), settings.quietHours)) {
    debug('skip foreign notify (quiet hours)', ev.anilistId, ev.episode)
    return
  }

  const key = `${ev.anilistId}:${ev.episode}`
  if (!rememberNotifyKey(notifiedForeign, key)) return

  const { media, title, cover } = await mediaBits(ev.anilistId, ev.displayTitle, ev.cover)
  const lang = ev.languageLabel || 'Non-English / RAW'
  const n = Number(ev.count) > 1 ? Number(ev.count) : 1
  const countBit = n > 1 ? `${n} releases` : 'a release'
  queueNotification({
    id: ev.anilistId,
    title,
    message: `Episode ${ev.episode}: ${countBit} found, but only ${lang} — AutoGrab skipped it`,
    icon: cover,
    iconXL: media?.coverImage?.extraLarge || cover,
    heroImg: media?.bannerImage,
    episode: ev.episode,
    timestamp: Math.floor(Date.now() / 1000),
    format: media?.format,
    click_action: 'TORRENT',
    button: [
      { text: 'View Releases', activation: `shiru://search/${ev.anilistId}` },
      { text: 'View Anime', activation: `shiru://anime/${ev.anilistId}` }
    ],
    activation: {
      type: 'protocol',
      launch: `shiru://search/${ev.anilistId}`
    }
  })
  debug('queued foreign-only notify', key, ev.sampleTitle || '')
}
