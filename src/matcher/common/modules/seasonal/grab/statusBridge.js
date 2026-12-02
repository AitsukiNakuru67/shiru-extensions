/**
 * Map Shiru torrent store activity → AutoGrab ledger statuses.
 * Torrent modules are imported lazily to avoid boot-time circular deps.
 */
import { SEASONAL } from '@/modules/bridge.js'
import Debug from 'debug'

import { deadSwarmVerdict } from './hashRematch.js'

const debug = Debug('ui:seasonal:status')

/** Queued with no matching torrent for this long → treat as failed enqueue. */
const ORPHAN_QUEUED_MS = 12_000

let started = false
let syncTimer = null
let syncInFlight = false
let syncPending = false
/** @type {null | { stagingTorrents: any, seedingTorrents: any, completedTorrents: any, loadedTorrent: any, loadingSession: any }} */
let stores = null

function sessionReady () {
  // Avoid false "torrent_removed" while WebTorrent restores / reconnects (stores are empty).
  return !!stores && stores.loadingSession?.value === false
}

function allTorrents () {
  if (!stores) return []
  const list = []
  if (stores.loadedTorrent.value?.infoHash) list.push(stores.loadedTorrent.value)
  for (const t of stores.stagingTorrents.value || []) list.push(t)
  for (const t of stores.seedingTorrents.value || []) list.push(t)
  for (const t of stores.completedTorrents.value || []) list.push(t)
  return list
}

/**
 * @param {import('./types.js').GrabEvent} ev
 * @param {any} torrent
 * @returns {Promise<{ status: string, reason?: string | null, detail?: any } | null>}
 */
async function nextState (ev, torrent) {
  if (!torrent) return null
  const hasExactDelivery = async () => {
    try {
      const { isAlreadyLocal } = await import('./enqueue.js')
      return await isAlreadyLocal(ev.anilistId, ev.episode, ev.hash)
    } catch (e) {
      debug('exact delivery lookup failed', e)
      return false
    }
  }
  if (await hasExactDelivery()) return { status: 'ready', reason: null }
  if (torrent.selectionVetoed || (torrent.selectionVetoedTargets || []).some((target) =>
    Number(target.targetMediaId) === Number(ev.anilistId) && Number(target.targetEpisode) === Number(ev.episode))) {
    return {
      status: 'failed',
      reason: 'delivery_unverified',
      detail: {
        cause: 'file_selection_vetoed',
        message: 'Shiru could not safely select the requested episode from this torrent. No video was selected; inspect the release or choose another one.'
      }
    }
  }
  const progress = Number(torrent.progress) || 0
  // A rounded 99.9% UI progress value is not torrent completion. Only the torrent's own
  // done signal or a full progress value with no incomplete flag may produce an unverified
  // completion failure.
  const done = torrent.done === true || (progress >= 1 && torrent.incomplete !== true)
  if (done) {
    // File-done mapping and activity updates cross separate MessagePort messages.  A short
    // retry prevents their ordinary ordering race from turning a newly proven child into a
    // permanent false failure; failed delivery rows stay eligible for later reconciliation.
    await new Promise((resolve) => setTimeout(resolve, 250))
    if (await hasExactDelivery()) return { status: 'ready', reason: null }
    return {
      status: 'failed',
      reason: 'delivery_unverified',
      detail: {
        cause: 'delivery_unverified',
        message: 'The torrent completed, but Shiru could not independently prove a completed file for this exact season and episode. It was not marked ready.'
      }
    }
  }

  const incomplete = !done && (!!torrent.incomplete || progress < 1)
  // Soft-paused downloads stay in completedTorrents with paused:true
  if (torrent.paused && incomplete) {
    return { status: 'downloading', reason: 'paused' }
  }
  if (progress > 0.01 || torrent.incomplete) {
    return { status: 'downloading', reason: null }
  }
  return { status: 'queued', reason: null }
}

/**
 * @param {import('./types.js').GrabEvent} ev
 * @param {{ status: string, reason?: string | null, detail?: any }} next
 */
function needsUpdate (ev, next) {
  if (ev.status !== next.status) return true
  const prevReason = ev.reason || null
  const nextReason = next.reason || null
  if (prevReason !== nextReason) return true
  return String(ev.detail?.cause || '') !== String(next.detail?.cause || '')
}

async function dismissGone (ev, why = 'torrent gone') {
  debug(`${why} dismiss ${ev.anilistId}:${ev.episode} hash=${ev.hash || '-'}`)
  await SEASONAL.dismissGrab({ anilistId: ev.anilistId, episode: ev.episode })
}

/**
 * Drop "ready" ledger rows when the torrent and local files are both gone
 * (keeps catch-up / Incoming from showing ghost ready eps).
 * @param {import('./types.js').GrabEvent[]} queue
 * @param {Map<string, any>} byHash
 */
async function cleanupReadyOrphans (queue, byHash) {
  if (!sessionReady()) return
  const readyEvents = (queue || []).filter((ev) => ev?.status === 'ready' && ev.anilistId != null && ev.episode != null)
  if (!readyEvents.length) return

  const { isAlreadyLocal } = await import('./enqueue.js')
  let dismissed = 0
  for (const ev of readyEvents) {
    const hash = String(ev.hash || '').toLowerCase()
    let local = false
    try {
      local = await isAlreadyLocal(ev.anilistId, ev.episode, hash || undefined)
    } catch (e) {
      debug('isAlreadyLocal failed', e)
      continue
    }
    if (local) continue
    if (hash && byHash.has(hash)) {
      // The swarm is still present, but its root hash is not proof for this target.  Downgrade
      // stale/legacy ready rows instead of preserving an attractive but false completion.
      await SEASONAL.upsertGrab({
        ...ev,
        status: 'failed',
        reason: 'delivery_unverified',
        detail: {
          cause: 'delivery_unverified',
          message: 'The torrent is still available, but Shiru has no independently verified completed file for this exact season and episode.'
        },
        updatedAt: Date.now()
      })
      continue
    }
    await dismissGone(ev, 'ready orphan')
    dismissed++
  }
  if (dismissed) {
    try {
      const { scheduleLocalDiskScan } = await import('./localDisk.js')
      scheduleLocalDiskScan()
    } catch (_) {}
  }
}

async function syncOnce () {
  // During restore/reconnect the stores are deliberately empty. Do not transition a ledger
  // row based on a half-restored worker or a stale volatile proof witness.
  if (!sessionReady()) return
  let queue = []
  try {
    queue = await SEASONAL.getQueue()
  } catch (e) {
    debug('getQueue failed', e)
    return
  }

  const torrents = allTorrents()
  const byHash = new Map(torrents.map((t) => [String(t.infoHash || '').toLowerCase(), t]))
  const now = Date.now()
  const ready = sessionReady()

  const active = (queue || []).filter((ev) =>
    ev?.hash && (
      ['queued', 'downloading', 'matched'].includes(ev.status) ||
      (ev.status === 'failed' && ev.reason === 'delivery_unverified')
    )
  )

  for (const ev of active) {
    const hash = String(ev.hash || '').toLowerCase()
    const torrent = byHash.get(hash)
    if (torrent) {
      let next = await nextState(ev, torrent)
      if (!next) continue
      // The mapping bridge can revoke a proof while this run awaited a status lookup. Read it
      // once more immediately before any ready upsert, then let the serialized scheduler
      // reconcile the newer state instead of allowing an old snapshot to win the race.
      if (next.status === 'ready') {
        next = await nextState(ev, torrent)
        if (!next || !sessionReady()) return
      }
      // A staged grab that joined a swarm and still moved nothing is abandoned so the
      // next ranked candidate gets a turn — the alternative is an episode that sits
      // queued forever behind a torrent nobody is seeding.
      if (next.status !== 'ready' && next.status !== 'failed') {
        const { dead, exhausted } = deadSwarmVerdict(torrent, ev, { now })
        if (dead) {
          const deadRetries = (Number(ev.deadRetries) || 0) + 1
          debug(`${ev.anilistId}:${ev.episode} dead swarm (try ${deadRetries}) → ${exhausted ? 'skipped' : 'failed'}`)
          await SEASONAL.upsertGrab({
            ...ev,
            // `skipped` stops the cycle; `failed` leaves the episode retriable with a
            // different release. Either way the dead hash stays burned in the ledger.
            status: exhausted ? 'skipped' : 'failed',
            reason: 'dead_swarm',
            deadRetries,
            updatedAt: now
          })
          continue
        }
      }
      if (!needsUpdate(ev, next)) continue
      debug(`${ev.anilistId}:${ev.episode} ${ev.status}/${ev.reason || '-'} → ${next.status}/${next.reason || '-'}`)
      /** @type {import('./types.js').GrabEvent} */
      const updated = {
        ...ev,
        status: next.status,
        updatedAt: now,
        reason: next.reason || null,
        ...(next.reason == null ? { detail: undefined } : (next.detail ? { detail: next.detail } : {}))
      }
      await SEASONAL.upsertGrab(updated)
      if (next.status === 'ready') {
        try {
          const { notifyGrabReady } = await import('./notify.js')
          await notifyGrabReady(updated)
        } catch (e) {
          debug('notify failed', e)
        }
        try {
          const { scheduleLocalDiskScan } = await import('./localDisk.js')
          scheduleLocalDiskScan()
        } catch (_) {}
      }
      continue
    }

    // Stores empty during restore/crash — never treat as deleted yet.
    if (!ready) continue

    const age = now - Number(ev.updatedAt || 0)

    // Active download / match disappeared → deleted; clear badge, no fail state.
    if (ev.status === 'downloading' || ev.status === 'matched') {
      await dismissGone(ev, 'active removed')
      continue
    }

    // Queued never landed, or was removed before first byte.
    if (ev.status === 'queued' && age >= ORPHAN_QUEUED_MS) {
      await dismissGone(ev, 'queued orphan')
    }
  }

  await cleanupReadyOrphans(queue, byHash)
}

function scheduleSync () {
  if (syncInFlight) {
    syncPending = true
    return
  }
  if (syncTimer) return
  syncTimer = setTimeout(() => {
    syncTimer = null
    runScheduledSync().catch((e) => debug('sync failed', e))
  }, 400)
}

async function runScheduledSync () {
  if (syncInFlight) {
    syncPending = true
    return
  }
  syncInFlight = true
  try {
    do {
      syncPending = false
      await syncOnce()
    } while (syncPending)
  } finally {
    syncInFlight = false
    if (syncPending) scheduleSync()
  }
}

/** Request a serialized status reconciliation after an exact-file proof changes. */
export function requestStatusBridgeSync () {
  scheduleSync()
}

/**
 * Start watching torrent stores. Idempotent.
 */
export async function startStatusBridge () {
  if (started) return
  started = true
  try {
    const mod = await import('@/modules/torrent.js')
    stores = {
      stagingTorrents: mod.stagingTorrents,
      seedingTorrents: mod.seedingTorrents,
      completedTorrents: mod.completedTorrents,
      loadedTorrent: mod.loadedTorrent,
      loadingSession: mod.loadingSession
    }
    stores.stagingTorrents.subscribe(scheduleSync)
    stores.seedingTorrents.subscribe(scheduleSync)
    stores.completedTorrents.subscribe(scheduleSync)
    stores.loadedTorrent.subscribe(scheduleSync)
    stores.loadingSession.subscribe(scheduleSync)
    scheduleSync()
    // Periodic orphan sweep even if torrent stores are quiet
    const orphanTick = setInterval(scheduleSync, 5_000)
    orphanTick.unref?.()
  } catch (e) {
    started = false
    debug('status bridge failed to start', e)
  }
}
