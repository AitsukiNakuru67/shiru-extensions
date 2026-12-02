/**
 * Enqueue AutoGrab candidates into Shiru's torrent stack (renderer-side).
 * Uses stock `stage()` — never a second WebTorrent client.
 * Torrent modules are imported lazily to avoid boot-time circular deps.
 */
import { cache, caches } from '@/modules/cache.js'
import { settings } from '@/modules/settings.js'
import { SEASONAL } from '@/modules/bridge.js'
import { getSeasonalSettings } from '../settings.js'
import { directTorrentMetadataUrls, normalizeTorrentId, selectedTorrentV1InfoHash } from './torrentId.js'
import { resolveVerifiedTorrentStagePayload, validateTorrentPayloadInfoHash } from './torrentPayload.js'
import { deliveryFileIndexHintsForCandidate, seasonalDeliveryPlan, seasonalRuntimeProofForCandidate } from './deliveryPlan.js'
import { nzbFetchAuth } from './usenetIndexers.js'
import { toast } from 'svelte-sonner'
import Debug from 'debug'

const debug = Debug('ui:seasonal:enqueue')

const STAGE_WAIT_MS = 20_000
const STAGE_POLL_MS = 350

async function torrentApi () {
  const [{ stage, stagingTorrents, seedingTorrents, completedTorrents, loadedTorrent }, { getHash }, { TORRENT }] = await Promise.all([
    import('@/modules/torrent.js'),
    import('@/modules/anime/animehash.js'),
    import('@/modules/bridge.js')
  ])
  return { stage, stagingTorrents, seedingTorrents, completedTorrents, loadedTorrent, getHash, TORRENT }
}

/**
 * @param {string} [hash]
 * @param {Awaited<ReturnType<typeof torrentApi>>} api
 */
function findActiveTorrent (hash, api) {
  if (!hash) return null
  const h = String(hash).toLowerCase()
  const pools = [
    api.loadedTorrent.value,
    ...(api.stagingTorrents.value || []),
    ...(api.seedingTorrents.value || []),
    ...(api.completedTorrents.value || [])
  ]
  return pools.find((t) => t?.infoHash && String(t.infoHash).toLowerCase() === h) || null
}

/**
 * Stock onStage writes the hash into GENERAL cache immediately (before activity UI refresh).
 * @param {string} hash
 */
function hashInTorrentCache (hash) {
  const h = String(hash || '').toLowerCase()
  if (!h) return false
  try {
    for (const key of ['stagingTorrents', 'seedingTorrents', 'completedTorrents']) {
      const list = cache.getEntry(caches.GENERAL, key) || []
      if (list.some((x) => String(x).toLowerCase() === h)) return true
    }
  } catch (_) {}
  return false
}

/**
 * True only if Shiru has a strict child-file proof for this exact media+episode.
 *
 * An info hash is a swarm identity, not a file identity: parent packs are routinely shared
 * by several episodes and extras. Treating an active same-hash torrent as already-local
 * skipped staging the second target and made the UI claim success for a file never selected.
 * @param {number} anilistId
 * @param {number} episode
 * @param {string} [expectedHash] Restrict a ledger transition to one swarm when known.
 */
export async function isAlreadyLocal (anilistId, episode, expectedHash) {
  try {
    const api = await torrentApi()
    const found = api.getHash(anilistId, {
      episode,
      client: true,
      fileOnly: true,
      seasonalRuntimeVerifiedOnly: true
    }, false, true, true)
    const hashes = Array.isArray(found) ? found : []
    const expected = String(expectedHash || '').trim().toLowerCase()
    return expected
      ? hashes.some((hash) => String(hash || '').trim().toLowerCase() === expected)
      : hashes.length > 0
  } catch (e) {
    debug('isAlreadyLocal failed', e)
    return false
  }
}

/**
 * Renderer-facing alias for the pure, fail-closed direct-metadata resolver. Keeping this
 * export lets focused tests and existing importers exercise the exact stage boundary.
 * @param {string} torrentID
 * @param {string | null | undefined} expectedInfoHash selected item identity
 * @param {Parameters<typeof resolveVerifiedTorrentStagePayload>[2]} [deps]
 * @returns {Promise<{ payload: string | Uint8Array, kind: string, bytes?: number, error?: string, expectedInfoHash?: string | null, observedInfoHash?: string | null, parseError?: string }>}
 */
export async function resolveStagePayload (torrentID, expectedInfoHash, deps = {}) {
  return resolveVerifiedTorrentStagePayload(torrentID, expectedInfoHash, deps)
}

/**
 * @param {string} hash
 * @param {Awaited<ReturnType<typeof torrentApi>>} api
 * @param {number} [timeoutMs]
 */
async function waitUntilStaged (hash, api, timeoutMs = STAGE_WAIT_MS) {
  const h = String(hash || '').toLowerCase()
  if (!h) return false
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (findActiveTorrent(h, api) || hashInTorrentCache(h)) return true
    await new Promise((r) => setTimeout(r, STAGE_POLL_MS))
  }
  return !!(findActiveTorrent(h, api) || hashInTorrentCache(h))
}

/**
 * Stage a candidate into Shiru torrents (or SABnzbd/NZBGet for NZB) and claim ledger on success.
 * @param {{ item: import('./types.js').NyaaItem, target: import('./types.js').GrabTarget, event?: import('./types.js').GrabEvent }} opts
 */
export async function enqueueCandidate ({ item, target, event, matchedEpisode, preparedPayload } = {}) {
  if (!item || !target?.anilistId) {
    const detail = {
      cause: 'missing_candidate',
      message: 'Enqueue called without a Nyaa item or AniList target.'
    }
    return { ok: false, reason: /** @type {const} */ ('enqueue_failed'), detail }
  }

  if (item.kind === 'nzb') {
    return enqueueNzbCandidate({ item, target, event })
  }

  // Keep the enqueue identity rule identical to the benchmark and payload resolver. A
  // magnet-only legacy row may still state a literal v1 btih, but an invalid explicit field
  // remains a fail-closed rejection rather than being silently replaced by URL text.
  const hash = selectedTorrentV1InfoHash(item)
  const trackers = settings.value?.trackers || []
  // A merged index row can retain more than one direct .torrent mirror for the same hash.
  // Keep their order here so the resolver exhausts every hash-bound direct option before it
  // falls back to a magnet for that exact selected hash.
  const directMetadataUrls = directTorrentMetadataUrls(item)
  const torrentID = directMetadataUrls[0] || normalizeTorrentId(item, trackers)

  if (!torrentID) {
    const detail = {
      cause: 'missing_torrent_id',
      message: 'No magnet or torrent link on the Nyaa item (missing infoHash and link).',
      hash: hash || undefined
    }
    await SEASONAL.upsertGrab({
      ...(event || {}),
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'failed',
      reason: 'enqueue_failed',
      detail,
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    })
    return { ok: false, reason: 'enqueue_failed', detail }
  }

  if (await isAlreadyLocal(target.anilistId, target.nextEpisode)) {
    const ready = {
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: /** @type {const} */ ('ready'),
      reason: /** @type {const} */ ('already_local'),
      group: event?.group,
      hash: hash || undefined,
      title: item.title,
      link: torrentID,
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    }
    await SEASONAL.upsertGrab(ready)
    await SEASONAL.markSeen({ infoHash: hash, guid: item.guid })
    debug(`already local ${target.anilistId}:${target.nextEpisode}`)
    try {
      const { notifyGrabReady } = await import('./notify.js')
      await notifyGrabReady(ready, { force: true })
    } catch (_) {}
    return { ok: true, alreadyLocal: true, event: ready }
  }

  if (!settings.value.torrentPersist) {
    settings.value = { ...settings.value, torrentPersist: true }
    debug('enabled torrentPersist for AutoGrab enqueue')
  }

  let media = cache.getMedia(target.anilistId)
  if (!media?.id) {
    try {
      media = await cache.requestMedia(target.anilistId)
    } catch (e) {
      debug('requestMedia failed', e)
    }
  }
  if (!media?.id) {
    media = { id: target.anilistId, title: { userPreferred: target.displayTitle }, coverImage: { large: target.cover } }
  }

  try {
    const api = await torrentApi()
    const TORRENT = api.TORRENT
    // WebTorrent MessagePort must be up — otherwise stage() silently queues forever.
    let portReady = false
    try {
      if (typeof TORRENT.whenPortReady === 'function') {
        await TORRENT.whenPortReady(10_000)
        portReady = true
      } else if (typeof TORRENT.isPortReady === 'function') {
        portReady = !!TORRENT.isPortReady()
      } else {
        portReady = true
      }
    } catch (_) {
      portReady = false
    }
    if (!portReady) {
      const detail = {
        cause: 'webtorrent_unavailable',
        message: 'WebTorrent background window is not connected. Torrents cannot be staged until it loads (often a dev-server race). Restart the app after webpack is ready.',
        hash: hash || undefined
      }
      await SEASONAL.upsertGrab({
        anilistId: target.anilistId,
        episode: target.nextEpisode,
        status: 'failed',
        reason: 'enqueue_failed',
        detail,
        hash: hash || undefined,
        title: item.title,
        link: torrentID,
        displayTitle: target.displayTitle,
        cover: target.cover,
        updatedAt: Date.now()
      })
      toast.error('AutoGrab enqueue failed', { description: detail.message })
      return { ok: false, reason: 'enqueue_failed', detail }
    }

    // Reuse the inspected bytes, not a mutable URL. Recheck their swarm identity at
    // this boundary; the worker still independently verifies the selected child files.
    const preparedIdentity = preparedPayload == null ? null : await validateTorrentPayloadInfoHash(preparedPayload, hash)
    const resolved = preparedIdentity
      ? { ...preparedIdentity, payload: preparedIdentity.ok ? preparedPayload : '', kind: 'prepared_metadata', error: preparedIdentity.reason }
      : await resolveStagePayload(torrentID, hash, {
      directUrls: directMetadataUrls,
      trackers,
      title: item.title,
      // This IPC route is an exact hash lookup, not a title search. `torrentPayload` still
      // rejects rows that do not repeat `hash`, and still parses any returned bytes before
      // staging them, so the main-process response cannot substitute another swarm.
      indexLookup: (expectedInfoHash) => SEASONAL.toshoByHash([expectedInfoHash])
    })
    const stageId = resolved.payload
    if (!stageId) {
      const detail = {
        cause: 'torrent_metadata_identity_failed',
        message: 'No metadata route could prove the selected torrent identity, so it was not queued.',
        hash: hash || undefined,
        expectedInfoHash: resolved.expectedInfoHash || hash || undefined,
        observedInfoHash: resolved.observedInfoHash || undefined,
        stageKind: resolved.kind,
        stageError: resolved.error,
        ...(Number.isFinite(resolved.bytes) ? { bytes: resolved.bytes } : {}),
        ...(resolved.parseError ? { parseError: resolved.parseError } : {}),
        ...(Array.isArray(resolved.directAttempts) ? { directAttempts: resolved.directAttempts } : {}),
        ...(resolved.indexLookup ? { indexLookup: resolved.indexLookup } : {})
      }
      await SEASONAL.upsertGrab({
        anilistId: target.anilistId,
        episode: target.nextEpisode,
        status: 'failed',
        reason: 'enqueue_failed',
        detail,
        hash: hash || undefined,
        title: item.title,
        link: torrentID,
        displayTitle: target.displayTitle,
        cover: target.cover,
        updatedAt: Date.now()
      })
      toast.error('AutoGrab enqueue rejected', { description: detail.message })
      return { ok: false, reason: 'enqueue_failed', detail }
    }
    const stageLink = typeof stageId === 'string' ? stageId : torrentID
    const seasonalPath = String(getSeasonalSettings().downloadPath || '').trim()
    const downloadPath = seasonalPath || undefined
    // The benchmark reuses this exact plan against a parsed torrent manifest. Keeping the
    // arithmetic in one pure helper prevents an audit from certifying a different set of
    // files than the client is actually asked to download.
    const deliveryPlan = seasonalDeliveryPlan(target, item.title || '', {
      format: media?.format,
      resolvedEpisode: matchedEpisode,
      fileIndexHints: deliveryFileIndexHintsForCandidate(item)
    })
    const runtimeProof = seasonalRuntimeProofForCandidate({
      ...target,
      ...(target.format || media?.format ? { format: target.format || media?.format } : {})
    }, item)
    await api.stage(
      stageId,
      { media, episode: target.nextEpisode },
      hash || undefined,
      downloadPath,
      deliveryPlan.wantedEpisodes,
      {
        targetMediaId: target.anilistId,
        targetEpisode: target.nextEpisode,
        ...(deliveryPlan.seasonHint ? { seasonHint: deliveryPlan.seasonHint } : {}),
        ...(runtimeProof ? { runtimeProof } : {}),
        ...(deliveryPlan.extrasTarget || deliveryPlan.fileIndexHints?.length
          ? {
              ...(deliveryPlan.extrasTarget ? { extrasTarget: true, extrasKind: deliveryPlan.extrasKind } : {}),
              ...(deliveryPlan.fileIndexHints?.length ? { fileIndexHints: deliveryPlan.fileIndexHints } : {})
            }
          : {})
      }
    )

    if (hash) {
      const landed = await waitUntilStaged(hash, api, STAGE_WAIT_MS)
      if (!landed) {
        const detail = {
          cause: 'stage_timeout',
          message: `Torrent client did not list hash within ${STAGE_WAIT_MS / 1000}s after stage(). WebTorrent may be down, or the torrent never resolved.`,
          hash,
          magnetPreview: String(stageLink).slice(0, 140),
          waitedMs: STAGE_WAIT_MS,
          stageKind: resolved.kind
        }
        await SEASONAL.upsertGrab({
          anilistId: target.anilistId,
          episode: target.nextEpisode,
          status: 'failed',
          reason: 'enqueue_failed',
          detail,
          hash,
          title: item.title,
          link: stageLink,
          displayTitle: target.displayTitle,
          cover: target.cover,
          updatedAt: Date.now()
        })
        toast.error('AutoGrab enqueue failed', { description: detail.message })
        return { ok: false, reason: 'enqueue_failed', detail }
      }
    }

    const queued = {
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: /** @type {const} */ ('queued'),
      group: event?.group,
      hash: hash || undefined,
      title: item.title,
      link: stageLink,
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    }
    await SEASONAL.upsertGrab(queued)
    debug(`queued ${target.displayTitle} ep${target.nextEpisode}`)
    return { ok: true, event: queued }
  } catch (e) {
    const detail = {
      cause: 'stage_exception',
      message: e?.message || String(e),
      error: e?.stack || e?.message || String(e),
      hash: hash || undefined,
      magnetPreview: torrentID?.slice?.(0, 140)
    }
    debug('stage failed', detail)
    await SEASONAL.upsertGrab({
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'failed',
      reason: 'enqueue_failed',
      detail,
      hash: hash || undefined,
      title: item.title,
      link: torrentID,
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    })
    toast.error('AutoGrab enqueue failed', { description: detail.message })
    return { ok: false, reason: 'enqueue_failed', detail, error: detail.message }
  }
}

/**
 * Hand NZB to SABnzbd / NZBGet.
 * @param {{ item: import('./types.js').NyaaItem, target: import('./types.js').GrabTarget, event?: import('./types.js').GrabEvent }} opts
 */
async function enqueueNzbCandidate ({ item, target, event }) {
  const usenet = getSeasonalSettings().usenet || {}
  if (!usenet.enabled) {
    const detail = {
      cause: 'usenet_disabled',
      message: 'NZB pick won but Usenet archives are disabled in Seasonal settings.'
    }
    await SEASONAL.upsertGrab({
      ...(event || {}),
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'failed',
      reason: 'enqueue_failed',
      detail,
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    })
    return { ok: false, reason: 'enqueue_failed', detail }
  }

  const nzbUrl = item.nzbUrl || item.link
  const res = await SEASONAL.enqueueNzb({
    client: usenet.client || 'sabnzbd',
    url: usenet.clientUrl,
    apiKey: usenet.clientApiKey,
    username: usenet.clientUsername,
    password: usenet.clientApiKey,
    category: usenet.category,
    nzbUrl,
    // Only the NZB's own indexer gets a key (usenetIndexers.js); Anime Tosho's NZBs are fetched without one.
    ...nzbFetchAuth(nzbUrl, usenet),
    name: item.title || target.displayTitle,
    // The files AutoGrab's screen proved (verifiedSelection.js `nzbSelection`): the client is handed an NZB of those alone.
    ...(item.nzbSelection ? { selection: { files: [...(item.nzbSelection.files || [])], archive: item.nzbSelection.archive === true } } : {})
  })

  if (!res?.ok) {
    const detail = {
      cause: 'nzb_client_error',
      message: res?.error || 'Download client rejected NZB'
    }
    await SEASONAL.upsertGrab({
      ...(event || {}),
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'failed',
      reason: 'enqueue_failed',
      detail,
      title: item.title,
      link: nzbUrl,
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    })
    toast.error('Usenet enqueue failed', { description: detail.message })
    return { ok: false, reason: 'enqueue_failed', detail }
  }

  const queued = {
    ...(event || {}),
    anilistId: target.anilistId,
    episode: target.nextEpisode,
    status: /** @type {const} */ ('queued_nzb'),
    group: event?.group,
    hash: item.infoHash || undefined,
    title: item.title,
    link: nzbUrl,
    displayTitle: target.displayTitle,
    cover: target.cover,
    updatedAt: Date.now(),
    detail: { message: `NZB queued in ${usenet.client || 'sabnzbd'}`, cause: 'nzb_queued' }
  }
  await SEASONAL.upsertGrab(queued)
  if (item.infoHash) {
    try { await SEASONAL.markSeen({ infoHash: item.infoHash, title: item.title }) } catch (_) {}
  }
  debug(`queued_nzb ${target.displayTitle} ep${target.nextEpisode}`)
  return { ok: true, queuedNzb: true, event: queued }
}

