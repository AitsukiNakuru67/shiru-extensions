/**
 * Release-index search rows: the torrents (Nyaa, or Anime Tosho NEW alone) the index attributes to a target's (AniList id, episode), by the file's hash (tiers
 * 1-2) or by its name (tier 5), asked by id rather than by title. They reach what no title search spells: `Wakaba*Girl: Onsen
 * Tsukaritai` <- `[SallySubs] Wakaba Girl - Vol.07 [BD 1080p FLAC]`, `Kinnikuman: Kinnikusei Oui Soudatsu-hen` <- `Kinnikuman Scramble
 * for The Throne 01`.
 *
 * A row is a lead, never a verdict: nothing the index decided travels with it. The name stage and the walk's file proof decide it as
 * any Nyaa row (and a tier 1-2 file is proven by its hash only through `releaseIndexProof.js`'s own source). A name-only answer the
 * walk cannot prove is what the "Possibly inaccurate" section lists.
 *
 * The app connects the hosted index through `releaseIndexClient.js` (the `releaseIndexUrl` setting): the search starts its question
 * first (`prefetchReleaseIndex`) and reads the answer from memory, never waiting on it. The benchmark connects a local snapshot of the
 * same answers (`candidates` of SHIRU_RELEASE_INDEX_SNAPSHOT). The index's instant events (`releaseIndexEvents.js`) add their leads
 * beside it (`addReleaseIndexCandidateSource`). The app's built-in Shiru source reads its rows as the listing itself (`primary`).
 */

import { ANIMETOSHO_SITE } from './animetoshoHosts.js'

/** @type {((target: any) => Array<{ btih: string, name?: string, size?: number | null, nyaa?: number | null, atId?: number | null, uploaded?: string | null }>) | null} */
let source = null

/** @type {((btih: string, seeders: number) => void) | null} */
let measuredSeedersSink = null

/**
 * Connect (or, with null, disconnect) where the picker's measured seeder counts go (the app: the release index's shared counts,
 * `releaseIndexClient.js`). Nothing is connected in the index's own runs.
 */
export function setMeasuredSeedersSink (fn) {
  measuredSeedersSink = typeof fn === 'function' ? fn : null
}

/** Hand a seeder count the picker measured to the connected sink (pick.js); fire and forget, nothing when none is connected. */
export function shareMeasuredSeeders (btih, seeders) {
  if (!measuredSeedersSink) return
  try { measuredSeedersSink(btih, seeders) } catch {}
}

/** @type {Set<(target: any) => any[]>} */
const extraSources = new Set()

/** @type {((target: any) => any) | null} */
let prefetcher = null

/** @type {((target: any) => string) | null} */
let statusOf = null

/** Connect (or, with null, disconnect) the source: `(target) => [{ btih, name, size, nyaa, uploaded }]`. */
export function setReleaseIndexCandidateSource (fn) {
  source = typeof fn === 'function' ? fn : null
}

/**
 * Add a source beside the main one (the index's instant events, `releaseIndexEvents.js`); its rows join the main source's and a
 * failing one gives none. Returns the function that removes it.
 * @param {(target: any) => any[]} fn
 */
export function addReleaseIndexCandidateSource (fn) {
  if (typeof fn !== 'function') return () => {}
  extraSources.add(fn)
  return () => { extraSources.delete(fn) }
}

/** Connect (or, with null, disconnect) the prefetch: `(target) => void`, started when a search starts (`releaseIndexClient.js`). */
export function setReleaseIndexPrefetch (fn) {
  prefetcher = typeof fn === 'function' ? fn : null
}

/**
 * Connect (or disconnect) the main source's state: `(target) => 'ok' | 'pending' | 'outage' | 'idle'` (`releaseIndexClient.js`).
 * `releaseIndexSearch` reports an outage, or an answer not in hand when the search reads it, as its `error`.
 */
export function setReleaseIndexStatus (fn) {
  statusOf = typeof fn === 'function' ? fn : null
}

/** Ask the index for the target's episode now; nothing waits on it (its rows join the pool if they arrive in time). */
export function prefetchReleaseIndex (target) {
  if (!prefetcher || !target) return
  try { Promise.resolve(prefetcher(target)).catch(() => {}) } catch {}
}

/**
 * What the index states about one of the target's releases: its last nyaa existence check (`{ status, checkedAt }`) and the latest
 * shared seeder count (`{ seeders, leechers, checkedAt, source }`), each null when the index states none.
 * @param {any} target @param {string} infoHash
 */
export function releaseIndexFacts (target, infoHash) {
  const hash = String(infoHash || '').trim().toLowerCase()
  if (!source || !target || !hash) return { existence: null, seedersShared: null }
  let rows = []
  try { rows = source(target) } catch {}
  const row = (Array.isArray(rows) ? rows : []).find((r) => String(r?.btih || '').toLowerCase() === hash)
  return { existence: row?.existence ?? null, seedersShared: row?.seedersShared ?? null }
}

/**
 * The index's releases for the target's episode as search rows. Only releases with a name and a Nyaa id or, listed on Anime Tosho
 * NEW alone, an Anime Tosho id (`atId`): the id is what the existence check and the link read, the name is what the name stage
 * reads. None when nothing is connected, and none when the source fails (`releaseIndexSearch` says which).
 *
 * `primary`: the rows are the listing itself (the app's built-in Shiru source), not leads beside a search: no `idLead`, the index's
 * tracker scrape as the seeder count, and a release the index found on Anime Tosho NEW marked as listed there (the walk still proves
 * its nyaa listing and its files before anything is trusted, `listedTrust.js`).
 * @param {any} target
 * @param {{ primary?: boolean }} [opts]
 * @returns {import('./types.js').NyaaItem[]}
 */
export function releaseIndexSearchRows (target, opts = {}) {
  return releaseIndexSearch(target, opts).rows
}

/**
 * `releaseIndexSearchRows` with the main source's failure: `error` when the connected index threw, is down (an outage), or had not
 * answered when the search read it (no rows either way, and an outage the cascade notes; nothing waits for it, owner 2026-11-01),
 * else null. The extra sources' rows (events) join in every case; a failing one gives none.
 * @param {any} target
 * @param {{ primary?: boolean }} [opts] see `releaseIndexSearchRows`
 * @returns {{ rows: import('./types.js').NyaaItem[], error: string | null }}
 */
export function releaseIndexSearch (target, { primary = false } = {}) {
  if ((!source && !extraSources.size) || !target) return { rows: [], error: null }
  /** @type {any[]} */
  const rows = []
  /** @type {string | null} */
  let error = null
  if (source) {
    try {
      const got = source(target)
      if (Array.isArray(got)) rows.push(...got)
    } catch (e) {
      error = String(e?.message || e || 'failed').slice(0, 200)
    }
    let state = null
    try { state = statusOf ? String(statusOf(target) || '') : null } catch { state = 'outage' }
    if (!error && state === 'outage') error = 'release index unavailable'
    if (!error && state === 'pending') error = 'release index had not answered'
  }
  for (const fn of extraSources) {
    try {
      const got = fn(target)
      if (Array.isArray(got)) rows.push(...got)
    } catch {}
  }
  /** @type {import('./types.js').NyaaItem[]} */
  const out = []
  for (const row of rows) {
    const infoHash = String(row?.btih || '').trim().toLowerCase()
    const nyaa = Number(row?.nyaa)
    const atId = Number(row?.atId)
    const onNyaa = Number.isSafeInteger(nyaa) && nyaa > 0
    const title = typeof row?.name === 'string' ? row.name.trim() : ''
    if (!/^[a-f0-9]{40}$/.test(infoHash) || !title) continue
    // A row the latest index run no longer finds is shown in Possibly inaccurate only; AutoGrab never takes it (owner 2026-11-03).
    if (row?.stale === true) continue
    // A release only Anime Tosho NEW lists (no nyaa id): the row Anime Tosho's own parser makes (animetoshoParse.js
    // `mapAnimetoshoRow`) - a magnet, its listing page, Anime Tosho listed, no nyaa listing of its own. The rules after it are
    // the ones every Anime Tosho row meets: the deletion check reads Anime Tosho's record of the hash (`nyaaHashLookupApplies`),
    // and the trust module decides whether such a listing counts as trusted (`listedTrust.js`).
    if (!onNyaa && !(Number.isSafeInteger(atId) && atId > 0)) continue
    if (out.some((prior) => prior.infoHash === infoHash)) continue
    const size = Number(row?.size)
    out.push(/** @type {any} */ ({
      title,
      ...(onNyaa
        ? {
            link: `https://nyaa.si/download/${nyaa}.torrent`,
            guid: `https://nyaa.si/view/${nyaa}`,
            nyaaUrl: `https://nyaa.si/view/${nyaa}`,
            host: 'nyaa'
          }
        : {
            link: `magnet:?xt=urn:btih:${infoHash}`,
            guid: String(atId),
            toshoUrl: `${ANIMETOSHO_SITE}/view/${atId}`,
            host: 'animetosho',
            animetoshoListed: true
          }),
      infoHash,
      kind: 'torrent',
      // Nyaa's trusted flag as the index read it (`nyaaTrusted`): only `true` on a nyaa listing counts, so `false`, `null` (unknown)
      // and an index that doesn't serve the field yet stay untrusted until the walk's checks say otherwise. The swarm is unmeasured.
      trusted: onNyaa && row?.nyaaTrusted === true,
      remake: false,
      seeders: null,
      leechers: null,
      // The index's own scrape of nyaa's tracker (the Raw list's Completed); null when unknown.
      downloads: Number.isSafeInteger(row?.downloads) ? row.downloads : null,
      size: Number.isFinite(size) && size > 0 ? size : '',
      pubDate: typeof row?.uploaded === 'string' ? row.uploaded : '',
      releaseIndex: true,
      ...(primary
        ? {
            seeders: Number.isSafeInteger(row?.seeders) ? row.seeders : null,
            // When the index counted them: the card dims a count older than a day (`seedersAt`).
            seedersAt: Number.isSafeInteger(row?.seeders) && row?.scrapedAt != null ? row.scrapedAt : null,
            ...(Array.isArray(row?.source) && row.source.includes('animetosho') ? { animetoshoListed: true } : {})
          }
        // Found by id only: taken after every row a host listed (`idLead` in pick.js).
        : { idLead: true })
    }))
  }
  return { rows: out, error }
}
