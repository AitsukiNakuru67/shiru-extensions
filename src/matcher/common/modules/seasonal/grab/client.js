import { writable } from 'simple-store-svelte'
import { SEASONAL, TORRENT } from '@/modules/bridge.js'
import { getSeasonalSettings, seasonalSettings } from '../settings.js'
import { buildGrabWorkQueue } from './workQueue.js'
import { inQuietHours } from './filters.js'
import { missingEpisodeList, runMissingSequence, withManualPicker } from './runMissing.js'
import { enqueueCandidate, isAlreadyLocal } from './enqueue.js'
import { startStatusBridge } from './statusBridge.js'
import { ensureRelations, mapEpisode } from './relations.js'
import { ensureFansubGroups } from './fansubTier.js'
import { overrideTitlesFor } from './titleOverrides.js'
import { getSeasonalListEntries } from '../listTargets.js'
import Helper from '@/modules/providers/helper.js'
import { tryPriorEpisodeProbe } from './priorProbe.js'
import { cascadeSearch, searchIndexerHash } from './cascadeSearch.js'
import { hashIndexers, nzbFetchAuth } from './usenetIndexers.js'
import { classifyNsfwMode } from './nsfwHosts.js'
import { rememberGroup } from './groupAffinity.js'
import { releaseLineOf } from './releaseLine.js'
import { episodesCovered } from './sortEngine.js'
import { listForeignMatches, pickAcceptableRelease, UNREAD_DELIVERY_UNVERIFIED } from './pick.js'
import { identifyRelease, appIdentityDeps } from './identityService.js'
import { selectVerifiedRelease, screenNzbDelivery, screenNzbFallback, privateTrackerOnlyOutcome, deadHashNzbRows, deadTorrentHashes } from './verifiedSelection.js'
import { usenetDownloadReady } from './usenetReady.js'
import { possiblyInaccurateFromWalk } from './possiblyInaccurate.js'
import { createNyaaExistenceChecker, NYAA_DELETED_REASON } from './nyaaExistence.js'
import { deliveryWalkFailureReason } from './reasons.js'
import { hydrateSeeders } from './hydrateSeeders.js'
import { aliveRank } from './rankCandidates.js'
import { deadRetriesExhausted } from './hashRematch.js'
import { listedCandidate } from './candidateInspection.js'
import { settings as appSettings } from '@/modules/settings.js'
import { connectReleaseIndex, releaseIndexClient, RELEASE_INDEX_DEFAULT_URL } from './releaseIndexClient.js'
import Debug from 'debug'

const debug = Debug('ui:seasonal:grab')

/** Anime Tosho's exact-hash record of one torrent, mapped (`toshoByHash`), or null. */
const lookupToshoHash = async (/** @type {string} */ hash) => (await SEASONAL.toshoByHash([hash]))?.rows
  ?.find((/** @type {any} */ row) => String(row?.infoHash || '').toLowerCase() === hash) ?? null

/** Gap between two indexer requests of one dead-hash lookup (indexers are asked one at a time). */
const INDEXER_LOOKUP_GAP_MS = 1000

/**
 * A dead torrent's Usenet post: Anime Tosho's exact-hash record when it carries an NZB, else the first NZB one of the user's
 * indexers states for that hash (`searchIndexerHash`, the user's own key per indexer). The screen still proves every one by its
 * files (`deadHashNzbRows`, `screenNzbDelivery`).
 * @param {any} usenet `settings.usenet`
 * @param {any[]} pool the rows the torrent came in (its trust)
 */
function deadHashLookup (usenet, pool) {
  // Only indexers that state torrent hashes (`hashIndexers`; ameNZB does not): asking any other spends its daily budget for nothing.
  const indexers = usenetDownloadReady(usenet) ? hashIndexers(usenet) : []
  let asked = 0
  return async (/** @type {string} */ hash) => {
    const tosho = await lookupToshoHash(hash).catch(() => null)
    if (tosho?.nzbUrl || !indexers.length) return tosho
    for (const indexer of indexers) {
      if (asked++) await new Promise((resolve) => setTimeout(resolve, INDEXER_LOOKUP_GAP_MS))
      const { rows } = await searchIndexerHash(hash, indexer, usenet, pool)
      if (rows.length) return rows[0]
    }
    return tosho
  }
}

const MAX_SEARCHES_PER_SWEEP = 10
const SEARCH_GAP_MS = 600

const MAX_ENQUEUES_PER_SWEEP = 8

/** @type {import('simple-store-svelte').Writable<import('./types.js').GrabEvent[]>} */
export const grabQueue = writable([])

/** @type {import('simple-store-svelte').Writable<'idle' | 'running' | 'error'>} */
export const grabStatus = writable('idle')

/** @type {import('simple-store-svelte').Writable<string | null>} */
export const grabError = writable(null)

/** Show currently searched on seasonal home poster cards. */
/** @type {import('simple-store-svelte').Writable<{ anilistId: number, episode: number } | null>} */
export const grabSearching = writable(null)

/** @type {import('simple-store-svelte').Writable<{ lastPollAt: number | null, nextPollAt: number | null, quiet: boolean, running: boolean }>} */
export const grabMeta = writable({ lastPollAt: null, nextPollAt: null, quiet: false, running: false })

/**
 * Last sweep debug log (Shift+Grab). Per-target queries, hit counts, skip tallies.
 * @type {import('simple-store-svelte').Writable<null | {
 *   at: number,
 *   stats: { matched: number, skipped: number, searched: number, enqueued: number },
 *   targets: Array<{
 *     anilistId: number,
 *     displayTitle: string,
 *     episode: number,
 *     queries: Array<{ q: string, ok: boolean, count: number, error?: string }>,
 *     itemCount: number,
 *     sampleTitles: string[],
 *     outcome: string,
 *     reason?: string,
 *     skipReasons?: Record<string, number>,
 *     skipSamples?: Array<{ reason: string, title?: string, group?: string }>
 *   }>
 * }>}
 */
export const grabDebugLog = writable(null)

/** Centered AutoGrab debug modal visibility (Shift+Grab / Shift+AutoGrab info). */
export const grabDebugOpen = writable(false)

/** Optional AniList id to focus when opening the debug modal from a poster. */
export const grabDebugFocusId = writable(/** @type {number | null} */ (null))

/**
 * Open the centered AutoGrab debug modal.
 * @param {{ anilistId?: number | null }} [opts]
 */
export function openGrabDebug ({ anilistId = null } = {}) {
  grabDebugFocusId.value = anilistId != null ? Number(anilistId) : null
  grabDebugOpen.value = true
}

let pollTimer = null
let sweepPromise = null
let started = false
/** @type {null | any[]} */
let activeDebugTargets = null

/**
 * Whether streamed (selective) download is on: the torrent client then fetches only the files
 * a seasonal delivery selects, so a pack's size is judged by those (`packSizeBySelectedFiles`).
 * On by default. Read exactly as the torrent client reads it (`if (settings.torrentStreamedDownload)`
 * in webtorrent.js): a value the client treats as off, `null` or missing included, downloads the
 * whole torrent, so the pack must then be judged whole.
 */
function streamedDownloadOn () {
  return appSettings.value?.torrentStreamedDownload === true
}

function sleep (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * The episode's AniList airing time, for a ledger row this sweep writes. The pending-decisions
 * banner fires 24 hours after it (`decisionClock`), and the cached media the banner reads often
 * has no schedule node, while the target was built with one.
 * @param {import('./types.js').GrabTarget} target
 */
function airedAtField (target) {
  const at = Number(target?.airedAt)
  return Number.isFinite(at) && at > 0 ? { airedAt: at } : {}
}

export function syncSettingsToMain (settings = getSeasonalSettings()) {
  try {
    SEASONAL.settingsUpdated(settings)
  } catch (e) {
    debug('settings sync failed', e)
  }
}

export async function refreshGrabQueue () {
  try {
    const queue = await SEASONAL.getQueue()
    grabQueue.value = Array.isArray(queue) ? queue : []
  } catch (e) {
    debug('getQueue failed', e)
  }
}

/**
 * @param {import('./types.js').GrabEvent[]} skips
 */
function tallySkips (skips = []) {
  /** @type {Record<string, number>} */
  const reasons = {}
  /** @type {Array<{ reason: string, title?: string, group?: string, hash?: string }>} */
  const all = []
  for (const s of skips) {
    const r = s.reason || 'unknown'
    reasons[r] = (reasons[r] || 0) + 1
    all.push({ reason: r, title: s.title, group: s.group, hash: s.hash })
  }
  /**
   * A group hold outranks the count.
   *
   * Every other reason says a release was unusable; `wrong_group` says one was *usable* and
   * is only being waited on. A pool where forty rows missed the episode and one was held is
   * a show that will download itself in three hours, and reporting the plurality reason
   * would tell the user their search is broken and send them to fix an episode-numbering
   * rule that is working correctly.
   */
  const dominant = reasons.wrong_group
    ? 'wrong_group'
    : Object.entries(reasons).sort((a, b) => b[1] - a[1])[0]?.[0] || null
  return { reasons, samples: all.slice(0, 6), all, dominant }
}

/**
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{ manual?: boolean, debug?: boolean, thorough?: boolean, confirmNyaaExists?: (item: any) => Promise<any> }} opts
 * @param {{ matched: number, skipped: number, searched: number, enqueued: number, misses?: Array<{ anilistId: number, episode: number, reason: string }> }} stats
 */
async function processTarget (target, settings, opts, stats) {
  if (stats.searched >= MAX_SEARCHES_PER_SWEEP) return
  if (stats.enqueued >= MAX_ENQUEUES_PER_SWEEP) return

  grabSearching.value = { anilistId: target.anilistId, episode: target.nextEpisode }
  const before = { matched: stats.matched, enqueued: stats.enqueued }
  try {
    await processTargetBody(target, settings, opts, stats)
    // A hand-asked episode that took nothing is the user's to pick (`grabShow` hands it to the
    // search modal): matched counts a release taken or already on disk, so neither moving means
    // the sweep ended at a skip or a failed delivery — whose reason the ledger row now holds.
    if (opts.manual && stats.matched === before.matched && stats.enqueued === before.enqueued) {
      const flags = await SEASONAL.ledgerFlags({ anilistId: target.anilistId, episode: target.nextEpisode })
      ;(stats.misses ||= []).push({ anilistId: target.anilistId, episode: target.nextEpisode, reason: flags?.grabReason || 'no_match' })
    }
  } finally {
    const cur = grabSearching.value
    if (cur?.anilistId === target.anilistId && cur?.episode === target.nextEpisode) {
      grabSearching.value = null
    }
  }
}

/**
 * The sources a search's cascade could not reach, as the grab event and AutoGrab's log carry them (`sourceOutages`): each counted
 * as no rows and none held the pick back (owner, 2026-11-01: "dont wait on any source just note the outage and return 0").
 * @param {Array<{ host?: string, error?: string, timedOut?: boolean }>} [list]
 * @returns {Array<{ host: string, error: string, timedOut: boolean }>}
 */
function outagesOf (list) {
  /** @type {Map<string, { host: string, error: string, timedOut: boolean }>} */
  const byHost = new Map()
  for (const o of Array.isArray(list) ? list : []) {
    const host = String(o?.host || '')
    if (host && !byHost.has(host)) byHost.set(host, { host, error: String(o?.error || 'failed').slice(0, 200), timedOut: !!o?.timedOut })
  }
  return [...byHost.values()].slice(0, 8)
}

/**
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{ manual?: boolean, debug?: boolean, thorough?: boolean, confirmNyaaExists?: (item: any) => Promise<any> }} opts
 * @param {{ matched: number, skipped: number, searched: number, enqueued: number }} stats
 */
async function processTargetBody (target, settings, opts, stats) {
  /** @type {any} */
  const dbg = opts.debug
    ? {
        anilistId: target.anilistId,
        displayTitle: target.displayTitle,
        episode: target.nextEpisode,
        queries: [],
        itemCount: 0,
        sampleTitles: [],
        outcome: 'pending'
      }
    : null

  const flags = await SEASONAL.ledgerFlags({
    anilistId: target.anilistId,
    episode: target.nextEpisode
  })
  // The user deliberately deleted or dismissed this episode — never fetch it again
  // on a sweep. Only an explicit retry (which clears the decline) may override it.
  if (flags?.declined && !opts.manual) {
    debug(`skip declined ${target.anilistId}:${target.nextEpisode}`)
    if (dbg) {
      dbg.outcome = 'skipped_declined'
      dbg.reason = 'declined'
      activeDebugTargets?.push(dbg)
    }
    return
  }
  // Manual grab may retry a false "queued" that never landed in Torrents
  if (flags?.claimedEpisode && !opts.manual) {
    debug(`skip claimed ${target.anilistId}:${target.nextEpisode}`)
    if (dbg) {
      dbg.outcome = 'skipped_claimed'
      dbg.reason = 'claimed'
      activeDebugTargets?.push(dbg)
    }
    return
  }
  const hold = ['queued', 'downloading', 'ready']
  if (hold.includes(flags?.grabStatus) && !opts.manual) {
    debug(`skip active ${flags.grabStatus} ${target.anilistId}:${target.nextEpisode}`)
    if (dbg) {
      dbg.outcome = 'skipped_active'
      dbg.reason = flags.grabStatus
      activeDebugTargets?.push(dbg)
    }
    return
  }
  // The dead-swarm cap: its last dead pick left the row `skipped`, which no sweep may search
  // again. It waits on the pending-decisions banner; a hand grab or retry still runs.
  if (deadRetriesExhausted({ status: flags?.grabStatus, reason: flags?.grabReason, deadRetries: flags?.deadRetries }) && !opts.manual) {
    debug(`skip dead-swarm cap ${target.anilistId}:${target.nextEpisode}`)
    if (dbg) {
      dbg.outcome = 'skipped_dead_swarm_cap'
      dbg.reason = 'dead_swarm'
      activeDebugTargets?.push(dbg)
    }
    return
  }

  if (await isAlreadyLocal(target.anilistId, target.nextEpisode)) {
    await SEASONAL.upsertGrab({
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'ready',
      reason: 'already_local',
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    })
    stats.matched++
    if (dbg) {
      dbg.outcome = 'already_local'
      activeDebugTargets?.push(dbg)
    }
    return
  }

  // Merge per-show / global override titles into search set
  const extra = overrideTitlesFor(target.anilistId)
  if (extra.length) {
    const seasonNum = Number(target.seasonHint)
    const seasonKnown = Number.isFinite(seasonNum) && seasonNum > 1
    const taggedExtra = extra.map((t) => {
      const s = String(t || '').trim()
      if (!s || !seasonKnown || /\bs\d+\b/i.test(s)) return s
      return `${s} S${seasonNum}`
    }).filter(Boolean)
    target = {
      ...target,
      titles: [...new Set([...target.titles, ...extra])],
      searchQueries: [...new Set([...(target.searchQueries || []), ...taggedExtra])]
    }
  }

  // Relations: if continuous numbering maps our nextEpisode elsewhere, still search local ep
  await mapEpisode(target.anilistId, target.nextEpisode)

  const nsfwMode = classifyNsfwMode(
    { id: target.anilistId, isAdult: target.mediaIsAdult, genres: target.mediaGenres || [] },
    { adult: appSettings.value?.adult || 'none' }
  )
  if (nsfwMode == null) {
    stats.skipped++
    await SEASONAL.upsertGrab({
      anilistId: target.anilistId,
      episode: target.nextEpisode,
      status: 'skipped',
      reason: 'adult_blocked',
      displayTitle: target.displayTitle,
      cover: target.cover,
      updatedAt: Date.now()
    })
    if (dbg) {
      dbg.outcome = 'adult_blocked'
      dbg.reason = 'settings.adult blocks this media'
      activeDebugTargets?.push(dbg)
    }
    return
  }

  if (stats.searched >= MAX_SEARCHES_PER_SWEEP) return
  stats.searched++

  // Context-menu / Grab next / library download: user asked for this episode. Trust is an
  // automatic-AutoGrab rule for airing shows; a hand pick may take untrusted rows (and
  // still honour autoGrabSize). Automatic polls leave `userInitiated` unset.
  if (opts.manual) {
    target = { ...target, userInitiated: true }
  }

  /** @type {Set<string>} */
  const seenSet = new Set()
  const cascadeOpts = {
    ledger: {
      isSeenHash: (h) => (opts.manual ? false : seenSet.has(h)),
      isClaimed: () => (opts.manual ? false : !!flags?.claimedEpisode),
      // A pool whose every accepted row shows 0 seeders on its listing is scraped once
      // before the pick gives up (pick.js): a fresh upload's listing can lag its swarm. Zeros its own
      // tracker keeps are asked again on this client's public trackers (seeder-scrape-v5).
      confirmListingZeros: true,
      confirmListingZerosPublic: true,
      // Streamed download fetches only a pack's selected files, so the verified walk below
      // judges a pack by those bytes (pick.js size tiers). Off, the whole torrent downloads
      // and its whole size per episode stays the measure.
      packSizeBySelectedFiles: streamedDownloadOn(),
      // Every torrent pick is delivered through the verified walk below, which reads its files first, so an
      // oversized release the listing only doubts is ranked last instead of excluded (pick.js size tiers).
      oversizeWalkProof: true,
      // Size only orders releases (pick.js / verifiedSelection.js `sizeOrdersOnly`): standing first, nothing refused for size.
      sizeOrdersOnly: true,
      stopOnDeliverable: true,
      // Stop early only on a counted live swarm of known size within the setting (pick.js `stopOnLiveInBand`).
      stopOnLiveInBand: true,
      // An NZB with no proof yet is ranked: the screen below reads Anime Tosho's file list before delivery.
      nzbFilesPending: true,
      // The screen reads the NZB itself, proves and selects a post by its files and downloads that selection, so an NZB is sized
      // by its selected files and a big one is ranked last, never excluded (pick.js size tiers, verifiedSelection.js screen).
      usenetFileProof: true,
      nzbManifestPending: true
    },
    debug: !!opts.debug,
    // Automatic polls: one API request at a time. Manual grab keeps parallel fan-out.
    serial: !opts.manual,
    requestGapMs: opts.manual ? 0 : SEARCH_GAP_MS,
    /**
     * A deliberate download asks every host and waits, the way the search modal does.
     *
     * An unattended sweep stops as soon as it has something acceptable, because it runs
     * unprompted and often, and a good-enough episode now beats a better one later. A user
     * choosing "download all missing episodes" has made the opposite trade: they are
     * waiting on the result and want the full field considered, so the cascade fans out in
     * parallel and every host gets to answer before anything is ranked.
     */
    modal: !!opts.thorough
  }
  let cascade = await cascadeSearch(target, settings, cascadeOpts)
  // A source that failed counted as no rows; the pick goes ahead on the rest and the outage rides on the grab event.
  let outages = outagesOf(cascade.sourceOutages)
  if (outages.length) {
    console.warn(`[AutoGrab] ${target.anilistId}:${target.nextEpisode}: sources down this check, counted as no rows:`,
      outages.map(o => `${o.host} (${o.error})`).join(', '))
  }

  for (const it of cascade.items || []) {
    if (!it.infoHash || seenSet.has(it.infoHash)) continue
    const f = await SEASONAL.ledgerFlags({ infoHash: it.infoHash })
    if (f?.seenHash) seenSet.add(it.infoHash)
  }

  if (dbg) {
    dbg.itemCount = cascade.items?.length || 0
    dbg.sampleTitles = (cascade.items || []).slice(0, 8).map((it) => it.title)
    dbg.allTitles = (cascade.items || []).map((it) => it.title).filter(Boolean)
    dbg.preferredGroups = (settings.groups || []).slice()
    dbg.targetEpisode = target.nextEpisode
    dbg.absoluteEpisode = target.absoluteEpisode
    dbg.episodeNumbering = target.episodeNumbering || null
    dbg.cascade = cascade.debug
    if (cascade.pick) dbg.pick = cascade.pick
    if (outages.length) dbg.sourceOutages = outages
    dbg.queries = (cascade.debug?.waves || []).map((w) => ({
      q: `${w.wave}:${w.host}`,
      ok: !!w.ok,
      count: w.count || 0,
      error: w.error,
      phase: 'cascade'
    }))
  }

  let pass = cascade.ok && cascade.item
    ? { ok: true, reason: null, items: cascade.items, result: cascade, skips: cascade.skips || [] }
    : {
        ok: false,
        reason: cascade.reason || 'no_match',
        items: cascade.items || [],
        result: cascade,
        skips: cascade.skips || []
      }
  let activeTarget = target

  if (!pass.ok && pass.reason === 'no_result' && target.nextEpisode > 1 && stats.searched < MAX_SEARCHES_PER_SWEEP) {
    // The probe asks nyaa.si only (no mirror answers it); a probe search that still failed
    // after its retries means "no release" was never established.
    /** @type {string[]} */
    const probeFailures = []
    const probe = await tryPriorEpisodeProbe(target, settings, {
      searchNyaa: async (q) => {
        if (stats.searched >= MAX_SEARCHES_PER_SWEEP) return { ok: false, items: [], error: 'budget' }
        stats.searched++
        const res = await SEASONAL.searchNyaa(q, { trustedOnly: false })
        if (res?.ok === false) probeFailures.push(String(res.error || 'nyaa search failed'))
        return res
      },
      sleep,
      searchGapMs: SEARCH_GAP_MS
    })
    if (dbg) {
      dbg.probe = {
        ok: !!probe.ok,
        reason: probe.reason,
        queries: probe.probeQueries || [],
        inferred: probe.inferred || null
      }
    }
    // A probe search nyaa did not answer counts as no rows, like any failed source.
    if (probeFailures.length) {
      outages = outagesOf([...outages, { host: 'nyaa', error: probeFailures[0] }])
      if (dbg) dbg.sourceOutages = outages
    }
    if (probe.ok && probe.target) {
      activeTarget = target.userInitiated
        ? { ...probe.target, userInitiated: true }
        : probe.target
      stats.searched++
      const retry = await cascadeSearch(activeTarget, settings, {
        ...cascadeOpts,
        ledger: {
          isSeenHash: (h) => (opts.manual ? false : seenSet.has(h)),
          isClaimed: () => false,
          confirmListingZeros: true,
          confirmListingZerosPublic: true,
          packSizeBySelectedFiles: streamedDownloadOn(),
          oversizeWalkProof: true,
          // Size only orders releases (pick.js / verifiedSelection.js `sizeOrdersOnly`): standing first, nothing refused for size.
          sizeOrdersOnly: true,
          stopOnDeliverable: true,
          // Stop early only on a counted live swarm of known size within the setting (pick.js `stopOnLiveInBand`).
          stopOnLiveInBand: true,
          nzbFilesPending: true,
          usenetFileProof: true,
          nzbManifestPending: true
        },
        debug: false
      })
      outages = outagesOf([...outages, ...(retry.sourceOutages || [])])
      if (dbg && outages.length) dbg.sourceOutages = outages
      if (retry.ok && retry.item) {
        pass = { ok: true, reason: null, items: retry.items, result: retry, skips: retry.skips || [] }
        if (dbg) {
          dbg.probeRecovered = true
          dbg.cascade = retry.debug
        }
      }
    }
  }

  // Every release the pick accepted is a dead torrent and the pool holds no NZB of it: a torrent found only on nyaa never brought the
  // NZB Anime Tosho posted of its files. With a Usenet downloader ready, their exact-hash records name those posts
  // (`deadHashNzbRows`), and the pick runs again over the pool with them; an NZB it takes goes through the NZB screen below like
  // any other (its file list, nyaa's deletion check, trust).
  if (!pass.ok && pass.reason === 'no_seeders' && usenetDownloadReady(settings.usenet)) {
    // Indexer posts join only because the NZB screen below reads each one's own files (`usenetFileProof`).
    const { rows } = await deadHashNzbRows(pass.items, deadTorrentHashes(pass.skips), deadHashLookup(settings.usenet, pass.items),
      { ownManifest: cascadeOpts.ledger.usenetFileProof === true })
    if (rows.length) {
      const items = [...pass.items, ...rows]
      const repick = await pickAcceptableRelease(items, activeTarget, settings, cascadeOpts.ledger)
      if (dbg) dbg.deadHashNzbRows = rows.map((row) => ({ title: row.title, hash: row.infoHash, picked: repick.item === row }))
      if (repick.ok && repick.item?.kind === 'nzb') pass = { ok: true, reason: null, items, result: { ...repick, items }, skips: repick.skips || [] }
    }
  }

  if (!pass.ok || !pass.result?.item) {
    stats.skipped++
    const lastSkip = pass.skips?.[pass.skips.length - 1]
    const { reasons, samples, all, dominant } = tallySkips(pass.skips)
    let reason = dominant || pass.reason || lastSkip?.reason || 'no_match'
    const missingEid = !!cascade.debug?.missingAnidbEid ||
      (cascade.debug?.hostsSkipped || []).some((s) => s.host === 'animetosho' && s.reason === 'missing_eid')
    // English pick failed, but language-fallback / ID hosts still found matching
    // foreign or RAW rows. Do not call that "nothing on Nyaa" — notify once and
    // record foreign_only so the poster / debug explain the real miss.
    let foreignMatches = []
    if (reason === 'no_result' || reason === 'no_match' || reason === 'no_seeders') {
      try {
        foreignMatches = await listForeignMatches(pass.items || cascade.items || [], activeTarget)
      } catch (e) {
        debug('foreign match scan failed', e)
      }
    }
    if (foreignMatches.length) {
      reason = 'foreign_only'
      try {
        const { notifyForeignOnly } = await import('./notify.js')
        const sample = foreignMatches[0]
        await notifyForeignOnly({
          anilistId: target.anilistId,
          episode: target.nextEpisode,
          displayTitle: target.displayTitle,
          cover: target.cover,
          languageLabel: sample.languageLabel,
          sampleTitle: sample.item?.title,
          count: foreignMatches.length
        })
      } catch (e) {
        debug('foreign notify failed', e)
      }
    }
    const surfaced = (reason === 'no_result' || reason === 'no_match') && missingEid
      ? 'missing_anidb_eid'
      : reason
    // A group hold explains itself — which rungs are open, which joins next — and that text
    // lives on the individual candidate's skip, not on this summary. Without carrying it
    // across, the poster would say "Waiting for your group" and never say *which*, which is
    // the only part the user cannot work out for themselves.
    const heldDetail = surfaced === 'wrong_group'
      ? pass.skips?.find((s) => s.reason === 'wrong_group' && s.detail)?.detail
      : null
    await SEASONAL.upsertGrab({
      anilistId: target.anilistId,
      sourceOutages: outages,
      episode: target.nextEpisode,
      status: 'skipped',
      reason: surfaced,
      title: foreignMatches[0]?.item?.title || lastSkip?.title,
      group: lastSkip?.group,
      displayTitle: target.displayTitle,
      cover: target.cover,
      ...airedAtField(target),
      ...(heldDetail ? { detail: heldDetail } : {}),
      updatedAt: Date.now()
    })
    if (dbg) {
      dbg.outcome = surfaced === 'no_result' || surfaced === 'adult_blocked' || surfaced === 'foreign_only'
        ? surfaced
        : 'filtered'
      dbg.reason = surfaced === 'no_result'
        ? 'No acceptable candidates from cascade hosts'
        : surfaced === 'foreign_only'
          ? `Only non-English / RAW match(es): ${foreignMatches.map((m) => m.languageLabel).join(', ')}`
          : surfaced
      dbg.missingAnidbEid = missingEid
      if (foreignMatches.length) {
        dbg.foreignOnly = foreignMatches.map((m) => ({
          title: m.item?.title,
          languageLabel: m.languageLabel,
          seeders: m.item?.seeders
        }))
      }
      if (cascade.debug?.queryHits) dbg.queryHits = cascade.debug.queryHits
      if (Object.keys(reasons).length) {
        dbg.skipReasons = reasons
        dbg.skipSamples = samples
        dbg.skips = all
      }
      activeDebugTargets?.push(dbg)
    }
    return
  }

  const result = pass.result
  let activeResult = result
  let activeItem = result.item
  let preparedPayload
  // Releases the walk refused as private-tracker-only: never downloaded, kept on the grab (hosts only).
  /** @type {any[]} */
  let privatelyAvailable = []
  // Releases the walk refused only because their files do not prove the episode: never downloaded,
  // shown in the torrent modal's "Possibly inaccurate" section. Null until a walk runs.
  /** @type {any[] | null} */
  let possiblyInaccurate = null
  // A nyaa torrent is delivered only once nyaa confirms it was not deleted (mirrors keep
  // listing deleted uploads, which can be malware). The gate is never skipped: a caller
  // without the sweep's shared checker gets one for this target.
  const confirmExists = opts.confirmNyaaExists || createNyaaExistenceChecker({ request: url => SEASONAL.nyaaExists(url), lookupByHash: url => SEASONAL.toshoHashRecord(url) })
  const deliveryLedger = {
    isSeenHash: (/** @type {string} */ h) => opts.manual ? false : seenSet.has(h),
    isClaimed: () => false,
    confirmListingZeros: true,
    confirmListingZerosPublic: true,
    packSizeBySelectedFiles: streamedDownloadOn(),
    oversizeWalkProof: true,
    // Size only orders releases (pick.js / verifiedSelection.js `sizeOrdersOnly`): standing first, nothing refused for size.
    sizeOrdersOnly: true,
    // A verified release whose swarm no tracker or peer could count, and that no tracker of its own measured at zero, outranks
    // every weaker release (verifiedSelection.js v18): unknown seeders count normally.
    uncountedStands: true,
    stopOnDeliverable: true,
    // Stop early only on a counted live swarm of known size within the setting (pick.js `stopOnLiveInBand`).
    stopOnLiveInBand: true,
    // A release the walk set aside for size whose files verified and whose swarm counted a seeder is its delivery when nothing
    // else counted delivers (verifiedSelection.js v16): big releases go last, never out.
    oversizeProvenReturn: true,
    // A transient failure holds back every weaker release, not only one of lower standing (verifiedSelection.js v19).
    holdEveryWeaker: true,
    // A proven release set aside for its size is delivered over a weaker one it clearly outranks: standing, trust or a clearly
    // healthier swarm (verifiedSelection.js v20; owner 2026-11-01, "Yes, health wins").
    healthOverSize: true,
    // A walk that would end with nothing delivers the best proven release it held back for a stronger one that never settled
    // (verifiedSelection.js v21; owner 2026-11-01: nothing waits on a source that does not answer).
    heldReturn: true,
    // The walk's re-picks take last the rows whose listing states an episode past a movie's, OVA's or special's own count; nothing
    // is refused (verifiedSelection.js, pick.js `statedNumberPastCount`; benchmark profile v81).
    walkPastCountLast: true,
    // Once a release that names the show only loosely (`Natsume Yuujinchou Shichi` for `Natsume Yuujinchou`) proved not to be it,
    // the walk's re-picks take the loosely named rows after the ones naming the show outright; nothing is refused
    // (verifiedSelection.js `walkLooseNamesLast`, looseName.js).
    walkLooseNamesLast: true,
    // An extra's rows named only by its parent's name are a middle tier: once one proved not to be the extra, the rows naming the
    // extra itself go first, the loose ones after them (looseName.js `namesTargetByParentOnly`); nothing is refused.
    walkParentNamesLoose: true,
    // A copy taken although nyaa could not confirm it exists, whose metadata then could not be fetched, holds no verified release
    // back (verifiedSelection.js `unconfirmedHoldsNothing`; owner: "dont wait on any source"); once a release's files contradicted
    // the show, its same-name siblings (another resolution or codec) go last in the re-picks; nothing is refused
    // (verifiedSelection.js `walkContradictedSiblingsLast`, pick.js `contradictedFamiliesLast`).
    unconfirmedHoldsNothing: true,
    walkContradictedSiblingsLast: true,
    // Owner 2026-11-06 ("Seeded single episode"): when both copies are trusted, a single-episode copy with a live counted swarm beats
    // a season batch no listing counted a swarm for (verifiedSelection.js `seededSingleOverBatch`).
    seededSingleOverBatch: true,
    // Size never refuses (owner 2026-10-31): a release set aside for its size keeps its own attempt outcome and carries a separate
    // mark, so no attempt record reads as a size refusal (verifiedSelection.js `applySelectedFilesSize`; benchmark profile v85).
    sizeSetAsideMark: true,
    nzbFilesPending: true,
    usenetFileProof: true,
    nzbManifestPending: true,
    // A verified torrent whose swarm nobody could count is replaced by a Usenet post its own files prove (owner rule I3,
    // verifiedSelection.js `screenNzbFallback`); with no such post the torrent is delivered as before.
    unknownSwarmUsenet: true
  }
  // The whole pool the pick ranked: NZB rows are never attempted by the verified walk, but an
  // in-band one keeps the oversized tier shut (bandSurvivesOutsideWalk).
  let deliveryPool = pass.items || cascade.items || []
  // The search listing the pick saw: a group's own rows say how it numbers the work (`groupListing`).
  const listingTitles = deliveryPool.map((row) => row?.title)
  let walkInitial = result
  // The file list Anime Tosho catalogues for the torrent an NZB posts (its exact-hash record).
  const fetchListedFiles = async (/** @type {any} */ item) => (await SEASONAL.toshoByHash([item.infoHash]))?.rows
    ?.find((/** @type {any} */ row) => row?.listedFiles?.infoHash === String(item.infoHash || '').toLowerCase())?.listedFiles ?? null
  // The NZB itself: every posted file's name and size, read before anything downloads (nzbManifest.js).
  const fetchNzbManifest = async (/** @type {any} */ item) => {
    const nzbUrl = item.nzbUrl || item.link
    // Only the NZB's own indexer gets a key (usenetIndexers.js); Anime Tosho's NZBs are fetched without one.
    const res = await SEASONAL.nzbManifest({ nzbUrl, ...nzbFetchAuth(nzbUrl, settings.usenet), name: item.title })
    return res?.ok ? res.manifest : null
  }
  // An NZB is a Usenet post of a nyaa torrent's files, so it passes the same deletion check
  // on the listing it was posted from. A deleted one is refused with its whole listing and
  // the pick moves on (a torrent re-pick then takes the verified walk below); one nyaa cannot
  // vouch for right now waits for the next poll.
  if (activeItem.kind === 'nzb') {
    const screened = await screenNzbDelivery({
      items: deliveryPool, target: activeTarget, settings, initialResult: result, ledger: deliveryLedger, confirmExists, fetchListedFiles,
      fetchNzbManifest
    })
    const screenAttempts = screened.attempts.map(attempt => ({
      title: attempt.result?.item?.title,
      decision: attempt.decision,
      reason: attempt.reason,
      source: attempt.existence?.url || null
    }))
    if (dbg) dbg.nzbExistenceAttempts = screenAttempts
    if (!screened.ok) {
      stats.skipped++
      // A screen ending on a listing refusal (`listingRefusal`, its code the cause) is no deletion,
      // and a pool that ran out (or hit the attempt cap) is a deletion only when every NZB it
      // tried was deleted on nyaa; one that also refused unproven listings proved nothing.
      const ranOut = ['candidate_pool_exhausted', 'repeated_candidate', 'delivery_attempt_limit'].includes(screened.reason)
      const allDeleted = screened.attempts.length > 0 && screened.attempts.every((attempt) => attempt.reason === NYAA_DELETED_REASON)
      // Every post left was measured above the size preference with the oversized tiers shut: a size ending, as the walk's.
      const failureReason = screened.reason === 'existence_unconfirmed' ? 'nyaa_existence_unconfirmed'
        : screened.reason === 'over_size_band' ? deliveryWalkFailureReason('over_size_band', null)
          : ranOut ? (allDeleted ? 'nyaa_deleted' : 'delivery_unproven') : UNREAD_DELIVERY_UNVERIFIED
      await SEASONAL.upsertGrab({
        anilistId: activeTarget.anilistId,
        sourceOutages: outages,
        episode: activeTarget.nextEpisode,
        status: 'failed',
        reason: failureReason,
        detail: { cause: screened.reason, attempts: screenAttempts },
        title: activeItem.title,
        hash: activeItem.infoHash,
        displayTitle: activeTarget.displayTitle,
        cover: activeTarget.cover,
        ...airedAtField(activeTarget),
        updatedAt: Date.now()
      })
      if (dbg) {
        dbg.outcome = failureReason
        dbg.reason = failureReason
        dbg.pickedTitle = activeItem.title
        dbg.pickedHash = activeItem.infoHash
        activeDebugTargets?.push(dbg)
      }
      return
    }
    activeResult = screened.result
    activeItem = screened.result.item
    deliveryPool = screened.items
    walkInitial = screened.result
  }
  // NZB delivery is owned by the external Usenet downloader. Torrent candidates must
  // prove the requested episode before staging; failed hashes are excluded only here.
  if (activeItem.kind !== 'nzb') {
    const verified = await selectVerifiedRelease({
      items: deliveryPool,
      target: activeTarget,
      settings,
      initialResult: walkInitial,
      // The full-pool pick: after the NZB screen, walkInitial is a narrowed re-pick.
      fullPoolResult: result,
      ledger: deliveryLedger,
      confirmExists,
      inspectCandidate: async (item, pick) => {
        let hydrated = await hydrateSeeders(item)
        if (hydrated.seeders != null && aliveRank(hydrated) === 0) {
          return { fetchReason: 'no_seeders', verification: { verdict: 'unavailable' }, seederScrape: hydrated.seederScrape }
        }
        hydrated = listedCandidate(hydrated, listingTitles)
        const inspection = await TORRENT.inspectSeasonalCandidate({
          item: hydrated,
          target: activeTarget,
          matchedEpisode: pick.pick?.winner?.matchedEpisode
        })
        if (inspection?.verification?.verdict === 'verified' && !(inspection.preparedPayload instanceof Uint8Array)) {
          return { fetchReason: 'inspected_payload_missing', verification: { verdict: 'unavailable' } }
        }
        return { ...inspection, hydratedItem: hydrated,
          ...((inspection?.seederScrape || hydrated.seederScrape)
            ? { seederScrape: inspection?.seederScrape || hydrated.seederScrape } : {}) }
      }
    })
    const attempts = verified.attempts.map(attempt => ({
      hash: attempt.result.item.infoHash,
      title: attempt.result.item.title,
      decision: attempt.decision,
      reason: attempt.inspection?.fetchReason || attempt.reason,
      conflicts: attempt.inspection?.verification?.conflicts || [],
      uncertainties: attempt.inspection?.verification?.uncertainties || []
    }))
    if (dbg) {
      dbg.deliveryAttempts = attempts
      dbg.deliveryFinalAttemptIndex = verified.finalAttemptIndex
      dbg.deliveryContinuationReason = verified.continuationReason
      dbg.deliveryAvailability = verified.finalAttemptIndex == null ? null
        : verified.attempts[verified.finalAttemptIndex]?.availability?.status ?? null
      if (verified.privatelyAvailable?.length) dbg.privatelyAvailable = verified.privatelyAvailable
    }
    privatelyAvailable = verified.privatelyAvailable || []
    possiblyInaccurate = possiblyInaccurateFromWalk(verified)
    // Every torrent the walk could deliver failed (dead, unproven, refused): the Usenet post of the same files may still be
    // fetchable, under the first pick's NZB screen (Anime Tosho's file list, nyaa's deletion check). A delivered torrent whose
    // swarm nobody could count asks it too (`unknownSwarmUsenet`); every other delivered walk gets null.
    const nzbFallback = await screenNzbFallback({ walk: verified, items: deliveryPool, target: activeTarget, settings,
      ledger: deliveryLedger, confirmExists, fetchListedFiles, fullPoolResult: result, fetchNzbManifest,
      deadHashes: deadTorrentHashes(pass.skips), lookupHash: deadHashLookup(settings.usenet, deliveryPool) })
    if (dbg && nzbFallback) {
      dbg.nzbFallbackAttempts = nzbFallback.attempts.map(attempt => ({ title: attempt.result?.item?.title, decision: attempt.decision,
        reason: attempt.reason, source: attempt.existence?.url || null }))
    }
    if (nzbFallback?.ok) {
      activeResult = nzbFallback.result
      activeItem = nzbFallback.result.item
    } else if (!verified.ok) {
      stats.skipped++
      // A walk that ends at over_size_band downloaded nothing; it gets its own reason so the
      // user is not told a torrent completed, and the walk's sizeBandHold says whether a
      // release that fits is still pending (held) or every one was ruled out (exhausted).
      // When its only acceptable releases are private-tracker torrents, the grab says so (and names the host).
      const failureReason = privateTrackerOnlyOutcome(verified) ? 'private_tracker_only'
        : deliveryWalkFailureReason(verified.reason, verified.sizeBandHold)
      await SEASONAL.upsertGrab({
        anilistId: activeTarget.anilistId,
        sourceOutages: outages,
        episode: activeTarget.nextEpisode,
        status: 'failed',
        reason: failureReason,
        detail: { cause: verified.reason, attempts },
        title: activeItem.title,
        hash: activeItem.infoHash,
        displayTitle: activeTarget.displayTitle,
        cover: activeTarget.cover,
        ...airedAtField(activeTarget),
        ...(privatelyAvailable.length ? { privatelyAvailable } : {}),
        possiblyInaccurate,
        updatedAt: Date.now()
      })
      if (dbg) {
        dbg.outcome = failureReason
        // The debug headline reads dbg.reason; an over_size_band walk ending is not "All
        // releases too large", so it shows the held / exhausted reason instead.
        dbg.reason = failureReason === 'delivery_unproven' ? verified.reason : failureReason
        dbg.pickedTitle = activeItem.title
        dbg.pickedHash = activeItem.infoHash
        activeDebugTargets?.push(dbg)
      }
      return
    } else {
      activeResult = verified.result
      activeItem = verified.inspection.hydratedItem || activeResult.item
      preparedPayload = verified.inspection.preparedPayload
    }
  }

  stats.matched++
  const event = {
    ...(activeResult.event || result.event),
    sourceOutages: outages,
    title: activeItem.title,
    hash: activeItem.infoHash,
    group: (activeResult.event || result.event)?.group,
    // Kept on the row so a dead swarm that later uses up its retries reaches the banner on the airing clock.
    ...airedAtField(target),
    // A public release was taken, but the private-tracker copies the walk refused stay on record.
    ...(privatelyAvailable.length ? { privatelyAvailable } : {}),
    // The latest walk's word replaces the last one's (an empty list clears it); no walk, no change.
    ...(possiblyInaccurate ? { possiblyInaccurate } : {})
  }
  await SEASONAL.upsertGrab(event)
  if (dbg) {
    if (activeResult.pick || result.pick) dbg.pick = activeResult.pick || result.pick
    const skipInfo = tallySkips(activeResult.skips || result.skips || pass.skips || [])
    if (Object.keys(skipInfo.reasons).length) {
      dbg.skipReasons = skipInfo.reasons
      dbg.skipSamples = skipInfo.samples
      dbg.skips = skipInfo.all
    }
    dbg.matches = [{
      title: activeItem?.title,
      group: event?.group,
      hash: activeItem?.infoHash,
      link: activeItem?.link,
      seeders: activeItem?.seeders,
      parsedEpisode: activeResult.pick?.winner?.parsedEpisode ?? result.pick?.winner?.parsedEpisode,
      matchedEpisode: activeResult.pick?.winner?.matchedEpisode ?? result.pick?.winner?.matchedEpisode,
      resolution: activeResult.pick?.winner?.resolution ?? result.pick?.winner?.resolution,
      preferredSlot: activeResult.pick?.winner?.preferredSlot ?? result.pick?.winner?.preferredSlot,
      kind: activeResult.kind || activeResult.pick?.winner?.kind || result.kind || result.pick?.winner?.kind
    }]
  }
  const enq = await enqueueCandidate({
    item: activeItem,
    target: activeTarget,
    event,
    preparedPayload,
    // `resolveReleaseToTarget` selected this exact accepted number. Delivery must use it
    // rather than downloading every alternate numbering a target can legally search for.
    matchedEpisode: activeResult.pick?.winner?.matchedEpisode
  })
  if (enq.ok) {
    stats.enqueued++
    // Reported back so a multi-episode run can hold every later episode to the group the
    // first one settled on. Nothing else reads it; a sweep that grabs several shows just
    // overwrites it, which is why only the single-episode callers use it.
    /**
     * Record the group here, where a release was actually taken.
     *
     * Not in `pickAcceptableRelease`: the modal runs that picker only to discard the result,
     * so writing there fired on every *search* and changed the show's last-used group before
     * the user clicked anything. An enqueue that returned ok is the unattended equivalent of
     * the modal's play/queue — a real download, not a computed opinion.
     */
    if (event?.group) {
      stats.group = event.group
      // With the line it was taken in (resolution, size per episode: `releaseLine.js`), so the next episode follows the same encode.
      rememberGroup(target.anilistId, event.group, target.nextEpisode,
        releaseLineOf({ ...activeItem, episodesCovered: episodesCovered(activeItem, activeTarget) }))
    }
  }
  if (dbg) {
    dbg.outcome = enq.ok ? (enq.alreadyLocal ? 'already_local' : (enq.queuedNzb ? 'queued_nzb' : 'enqueued')) : 'enqueue_failed'
    dbg.reason = enq.ok
      ? event?.title
      : (enq.detail?.message || enq.reason || 'enqueue_failed')
    dbg.pickedTitle = activeItem?.title
    dbg.pickedHash = activeItem?.infoHash
    dbg.pickedGroup = event?.group
    dbg.enqueue = enq.ok
      ? { ok: true, alreadyLocal: !!enq.alreadyLocal, queuedNzb: !!enq.queuedNzb }
      : { ok: false, reason: enq.reason, ...(enq.detail || {}) }
    activeDebugTargets?.push(dbg)
  }
}

/**
 * One work-queue sweep: search → match → enqueue.
 * @param {{ manual?: boolean, anilistId?: number, episode?: number, debug?: boolean, thorough?: boolean, preferredGroup?: string }} [opts]
 */
export async function checkNow (opts = {}) {
  if (sweepPromise) return sweepPromise
  sweepPromise = runSweep(opts).finally(() => { sweepPromise = null })
  return sweepPromise
}

async function runSweep ({ manual = false, anilistId, episode, debug: debugMode = false, thorough = false, preferredGroup = '' } = {}) {
  const settings = getSeasonalSettings()
  if (!settings.autoGrab && !manual) {
    debug('skip: autoGrab off')
    return { ok: false, reason: 'disabled' }
  }
  if (!Helper.isAuthorized()) {
    debug('skip: not authorized')
    return { ok: false, reason: 'unauthorized' }
  }

  const quiet = inQuietHours(Date.now(), settings.quietHours)
  grabMeta.value = { ...grabMeta.value, quiet }
  if (quiet && !manual) {
    debug('skip: quiet hours')
    grabMeta.value = { ...grabMeta.value, nextPollAt: Date.now() + (settings.pollIntervalSec || 300) * 1000 }
    return { ok: false, reason: 'quiet_hours' }
  }

  grabStatus.value = 'running'
  grabError.value = null
  grabMeta.value = { ...grabMeta.value, running: true, lastPollAt: Date.now() }
  activeDebugTargets = debugMode ? [] : null

  /** @type {{ matched: number, skipped: number, searched: number, enqueued: number }} */
  const stats = { matched: 0, skipped: 0, searched: 0, enqueued: 0 }
  // Deletion safety: one existence check per nyaa torrent per sweep, shared by every target.
  const confirmNyaaExists = createNyaaExistenceChecker({ request: url => SEASONAL.nyaaExists(url), lookupByHash: url => SEASONAL.toshoHashRecord(url) })

  try {
    await ensureRelations()
    // Settle one bounded refresh before building the queue. Ranking reads this table
    // synchronously, so allowing it to change halfway through a sweep makes otherwise
    // identical targets see different candidate tiers. The loader falls back to the bundled
    // table on timeout or any invalid response.
    await ensureFansubGroups()

    try {
      const entries = await getSeasonalListEntries()
      /** @type {Record<number, number>} */
      const progressById = {}
      for (const { media, progress } of entries) {
        if (media?.id) progressById[media.id] = progress
      }
      await SEASONAL.pruneByProgress(progressById)
    } catch (e) {
      debug('prune failed', e)
    }

    /** @type {{ forceEpisode?: Record<number, number>, backfillMax?: number, todayOnly?: boolean, preferredGroup?: string }} */
    const queueOpts = {
      backfillMax: Math.max(1, Number(settings.backfillMax) || 1)
    }
    // Holds a multi-episode run to one group once the first episode has settled it.
    if (preferredGroup) queueOpts.preferredGroup = preferredGroup
    if (anilistId != null && episode != null) {
      queueOpts.forceEpisode = { [anilistId]: episode }
    } else {
      // List sweeps (auto poll + Manual Check): only shows with an episode on today's schedule.
      queueOpts.todayOnly = true
    }

    let targets = await buildGrabWorkQueue(queueOpts)
    if (anilistId != null) targets = targets.filter((t) => t.anilistId === anilistId)

    if (!targets.length) {
      debug('no targets')
      grabStatus.value = 'idle'
      grabMeta.value = {
        ...grabMeta.value,
        running: false,
        nextPollAt: Date.now() + (settings.pollIntervalSec || 300) * 1000
      }
      if (debugMode) {
        grabDebugLog.value = { at: Date.now(), stats, targets: [], note: 'no work-queue targets' }
      }
      await refreshGrabQueue()
      return { ok: true, ...stats }
    }

    for (let i = 0; i < targets.length; i++) {
      // Space out show searches on automatic polls so cascades don't back-to-back hammer APIs.
      if (!manual && i > 0) await sleep(SEARCH_GAP_MS)
      await processTarget(targets[i], settings, { manual, debug: debugMode, thorough, confirmNyaaExists }, stats)
    }

    await refreshGrabQueue()
    grabStatus.value = 'idle'
    grabMeta.value = {
      ...grabMeta.value,
      running: false,
      nextPollAt: Date.now() + (settings.pollIntervalSec || 300) * 1000
    }
    if (debugMode) {
      grabDebugLog.value = {
        at: Date.now(),
        stats: { ...stats },
        targets: activeDebugTargets || []
      }
      debug('sweep debug', grabDebugLog.value)
    }
    activeDebugTargets = null
    debug('sweep done', stats)
    return { ok: true, ...stats, debug: debugMode ? grabDebugLog.value : undefined }
  } catch (e) {
    debug('sweep failed', e)
    grabStatus.value = 'error'
    grabError.value = e?.message || String(e)
    grabMeta.value = { ...grabMeta.value, running: false }
    grabSearching.value = null
    if (debugMode) {
      grabDebugLog.value = {
        at: Date.now(),
        stats: { ...stats },
        targets: activeDebugTargets || [],
        error: grabError.value
      }
    }
    activeDebugTargets = null
    return { ok: false, error: grabError.value, ...stats }
  }
}

function clearPollTimer () {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

function scheduleNextPoll () {
  clearPollTimer()
  const settings = getSeasonalSettings()
  if (!settings.autoGrab || !settings.enabled) return
  const sec = Math.max(60, Number(settings.pollIntervalSec) || 300)
  grabMeta.value = { ...grabMeta.value, nextPollAt: Date.now() + sec * 1000 }
  pollTimer = setTimeout(() => {
    checkNow({ manual: false }).finally(() => scheduleNextPoll())
  }, sec * 1000)
}

export function startGrabClient () {
  if (started) return
  started = true
  syncSettingsToMain()
  refreshGrabQueue()
  startStatusBridge()

  SEASONAL.onQueueUpdated((queue) => {
    grabQueue.value = Array.isArray(queue) ? queue : []
  })
  // The identity service answers the main process (IPC, and the local HTTP endpoint when the user turns it on) with this matcher.
  SEASONAL.onIdentityRequest?.((request) => identifyRelease(request, appIdentityDeps()))

  seasonalSettings.subscribe((s) => {
    syncSettingsToMain(s)
    if (s.autoGrab && s.enabled) scheduleNextPoll()
    else {
      clearPollTimer()
      grabMeta.value = { ...grabMeta.value, nextPollAt: null, running: false }
    }
  })
  connectReleaseIndexEventStream()
}

/**
 * The hosted release index (`releaseIndexClient.js`): its answers asked first by every search, its stored rows while nyaa is down,
 * the shared seeder counts, and its instant events (each a lead of its episode; an event of a show on the list whose episode is not
 * watched yet asks AutoGrab to look at that episode now). The base URL is `releaseIndexUrl` (default RELEASE_INDEX_DEFAULT_URL:
 * empty until the index is hosted, so nothing connects).
 */
function connectReleaseIndexEventStream () {
  if (releaseIndexClient()) return
  connectReleaseIndex({ url: appSettings.value?.releaseIndexUrl ?? RELEASE_INDEX_DEFAULT_URL, wake: wakeForReleaseIndexEvent })
}

/** @param {{ anilistId: number, episode: number }} lead */
async function wakeForReleaseIndexEvent ({ anilistId, episode }) {
  const s = getSeasonalSettings()
  if (!s.enabled || !s.autoGrab || !Helper.isAuthorized()) return
  const entry = (await getSeasonalListEntries()).find((e) => Number(e.media?.id) === anilistId)
  if (!entry || Number(entry.progress || 0) >= episode) return
  await checkNow({ manual: false, anilistId, episode })
}

/**
 * Manual grab for one show (bypasses quiet hours).
 *
 * When it takes nothing for the asked episode, the result carries `picker`: the episode and why,
 * for the caller to open the search modal on (`openGrabPicker`). A hand grab never falls back to
 * another group on the user's behalf — when the group it waits for is absent, the user picks.
 *
 * @param {{ anilistId: number, episode?: number }} opts
 */
export async function grabShow ({ anilistId, episode, debug = false, thorough = false, preferredGroup = '' } = {}) {
  if (anilistId == null) return { ok: false, reason: 'bad_args' }
  const res = await checkNow({
    manual: true,
    anilistId,
    episode: episode != null ? episode : undefined,
    debug,
    thorough,
    preferredGroup
  })
  return withManualPicker(res, anilistId, episode)
}

/**
 * Grab every missing aired episode from progress+1 … latestAired (capped).
 *
 * A deliberate, user-initiated download rather than a sweep, so it searches the way the
 * torrent modal does: every host asked in parallel and waited on, with the extended mirrors
 * tried automatically when the anime-native hosts come back with nothing.
 *
 * The group is locked to whatever the first episode settles on. Downloading a season one
 * episode at a time otherwise picks each independently, and a run can easily end up as a
 * patchwork of groups with mismatched subtitle styling, naming and timing — the thing the
 * user was avoiding by asking for the whole set at once. The lock only applies to episodes
 * *after* the first, so the first is still chosen on merit.
 *
 * @param {{ anilistId: number, progress: number, latestAired: number, max?: number, debug?: boolean }} opts
 */
export async function grabMissing ({ anilistId, progress = 0, latestAired = 0, max = 8, debug = false } = {}) {
  if (anilistId == null) return { ok: false, reason: 'bad_args' }
  const eps = missingEpisodeList(progress, latestAired, max)
  const { results, group } = await runMissingSequence(eps, (episode, { preferredGroup, index }) =>
    grabShow({ anilistId, episode, debug: debug && index === 0, thorough: true, preferredGroup })
  )
  const enqueued = results.filter((r) => r?.ok && (r.enqueued > 0 || r.matched > 0)).length
  // The run's first miss opens the picker; the rest stay on the ledger for the banner.
  const picker = results.find((r) => r?.picker)?.picker
  return { ok: true, episodes: eps, results, enqueued, group, debug: results[0]?.debug, ...(picker ? { picker } : {}) }
}

/**
 * Dismiss a grab event from the ledger / Incoming list.
 * @param {{ anilistId: number, episode: number }} opts
 */
export async function dismissGrab ({ anilistId, episode } = {}) {
  if (anilistId == null || episode == null) return false
  await SEASONAL.dismissGrab({ anilistId, episode })
  await refreshGrabQueue()
  return true
}

/**
 * Record that the user does not want this episode fetched — deleting the downloaded
 * file, or dismissing it from Incoming. Survives ledger housekeeping and list-progress
 * pruning, so AutoGrab will not silently re-download it on the next sweep.
 * @param {{ anilistId: number, episode: number, reason?: string }} opts
 */
export async function declineGrab ({ anilistId, episode, reason = 'user' } = {}) {
  if (anilistId == null || episode == null) return false
  await SEASONAL.declineGrab({ anilistId, episode, reason })
  await refreshGrabQueue()
  return true
}

/**
 * Retry a skipped / failed target. An explicit retry is the one thing that clears a
 * decline — the user is asking for this episode again.
 * @param {{ anilistId: number, episode: number }} opts
 */
export async function retryGrab ({ anilistId, episode } = {}) {
  await SEASONAL.undeclineGrab({ anilistId, episode })
  await dismissGrab({ anilistId, episode })
  return grabShow({ anilistId, episode })
}
