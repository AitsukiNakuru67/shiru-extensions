import { sizeToBytes } from './rankCandidates.js'
import { statedReleaseLanguage, hasEnglishReleaseMarker } from '../../anime/releaseLanguage.js'
import { NYAA_CACHE_PROVENANCE } from './nyaaCache.js'

/**
 * Read provider-backed file hints without accepting arbitrary numeric fields. A merged row
 * can retain Torrentio provenance even after Nyaa becomes the visible host/link.
 *
 * The path is intentionally part of the identity. Two requests that name the same numeric
 * index but different inner files are a conflict, not corroboration: the index coordinate
 * is not established by Torrentio's public response shape.
 * @param {any} item
 * @returns {Array<{ index: number, path: string }>}
 */
function torrentioFileHints (item) {
  const source = String(item?.fileIdxSource || (item?.host === 'torrentio' ? 'torrentio' : '')).toLowerCase()
  if (source !== 'torrentio') return []
  const raw = Array.isArray(item?.fileIdxConflict) && item.fileIdxConflict.length
    ? item.fileIdxConflict
    : [{ index: item?.fileIdx, path: item?.fileIdxPath }]
  const result = []
  const seen = new Set()
  for (const value of raw) {
    const rawIndex = value && typeof value === 'object' ? value.index ?? value.fileIdx : value
    if (rawIndex == null || (typeof rawIndex === 'string' && !rawIndex.trim())) continue
    const index = Number(rawIndex)
    if (!Number.isInteger(index) || index < 0) continue
    const path = String(value && typeof value === 'object' ? value.path ?? value.fileIdxPath ?? '' : '').trim()
    const key = `${index}\u0000${path.replace(/\\/g, '/').toLocaleLowerCase()}`
    if (!seen.has(key)) {
      seen.add(key)
      result.push({ index, path })
    }
  }
  return result
}

/**
 * True when this row's seeder count came from (or is attributable to) a live Nyaa listing.
 *
 * A row NyaaCacheV2 answered (`discoveredVia: 'nyaa_cache'`, see nyaaCache.js; only recorded
 * v9/v10 strict runs carry them, since nothing asks the cache any more) looks like a
 * nyaa row but its count is a stale mirror figure, demoted to `seedersHint` with `seeders`
 * unset. It is not a live source: letting it win would overwrite another copy's measured
 * count with "unmeasured".
 */
function isNyaaSeederSource (it) {
  if (!it) return false
  if (it.discoveredVia === NYAA_CACHE_PROVENANCE) return false
  if (String(it.host || '').toLowerCase() === 'nyaa') return true
  const link = String(it.link || it.guid || '')
  return /(?:^|\.)nyaa\.si\//i.test(link)
}

/**
 * Prefer live Nyaa seeder counts over AnimeTosho's cached figures.
 *
 * AT routinely reports decades-old "complete" counts (Devil S2 = 198 while Nyaa shows 0).
 * `Math.max` used to keep those ghosts alive in ranking. When either side is Nyaa, that
 * side wins — including an explicit 0. Non-Nyaa rows still take max among measured values;
 * `null` means unmeasured and never invents a number.
 * @param {import('./types.js').NyaaItem} prev
 * @param {import('./types.js').NyaaItem} it
 * @returns {number | null | undefined}
 */
export function mergeSeeders (prev, it) {
  const prevNyaa = isNyaaSeederSource(prev)
  const itNyaa = isNyaaSeederSource(it)
  if (prevNyaa && !itNyaa) return prev.seeders
  if (itNyaa && !prevNyaa) return it.seeders
  if (prev.seeders == null) return it.seeders
  if (it.seeders == null) return prev.seeders
  return Math.max(Number(prev.seeders) || 0, Number(it.seeders) || 0)
}

/**
 * Positive non-English evidence a single copy carries, beyond its title: Nyaa's own category
 * when it is anything but `1_2` English-translated (`1_3` non-English, `1_4` raw, `1_1` AMV,
 * …), or a tag the cascade marked `languageStated` because it rests on the row's own
 * classification (that category, or a language named in its title) rather than on a search
 * scope.
 * @param {any} c
 */
function statesForeign (c) {
  const category = String(c?.category || '')
  if (category && category !== '1_2') return true
  return !!(c?.fallbackLanguage && c.languageStated)
}

/**
 * Language fields for two copies of one torrent, or `null` when the merge should carry none.
 *
 * A `fallbackLanguage` tag is sometimes a *guess*: the cascade tags whatever Nyaa's `1_0`
 * fallback returned with no category and no evidence either way, and the spread in
 * `mergeByHash` used to let that tag ride over an untagged copy from another host whatever
 * the copies themselves said. Here the copies' own evidence decides, with the same precedence
 * `sourceBucketLanguageLabel` applies to one row:
 *
 *  1. Positive non-English evidence on either copy keeps the row folded: a title that names
 *     another language (beside a `1_2` copy, only an outright subtitle claim — see
 *     `statedReleaseLanguage`), a known Nyaa category other than `1_2`, or a stated listing
 *     (`languageStated`). English markers in any title do not overturn it — the row alone
 *     would have stayed folded, and a duplicate must not change that.
 *  2. Otherwise positive English evidence on either copy — Nyaa's own `1_2`, or an explicit
 *     English marker in the title — drops the tag: a blanket bucket guess is not evidence.
 *  3. Otherwise the tag survives. An untagged copy is the absence of a tag, not proof of
 *     English, and absence of evidence never unfolds.
 *
 * @param {any} prev
 * @param {any} it
 * @returns {{ fallbackLanguage: true, languageLabel?: string, languageStated?: true } | null}
 */
function mergedLanguage (prev, it) {
  const tagged = [it, prev].filter((c) => c?.fallbackLanguage)
  if (!tagged.length) return null
  const copies = [it, prev]
  const categories = copies.map((c) => String(c?.category || '')).filter(Boolean)
  // Nyaa's `1_2` on the torrent (and no other category) is read the way the single row is:
  // only an outright subtitle claim in a title overturns it, not a word of the show's name.
  const category = categories.length && categories.every((c) => c === '1_2') ? '1_2' : ''
  const titled = copies.find((c) => !!statedReleaseLanguage(c?.title, { category }))
  const foreign = titled || copies.find(statesForeign)
  if (!foreign) {
    const english = category === '1_2' || copies.some((c) => hasEnglishReleaseMarker(c?.title))
    if (english) return null
  }
  // Prefer the label of the copy that carries the evidence, then the later copy's.
  const source = (foreign?.fallbackLanguage && foreign) || tagged[0]
  return {
    fallbackLanguage: true,
    ...(source.languageLabel ? { languageLabel: source.languageLabel } : {}),
    ...(foreign ? { languageStated: true } : {})
  }
}

/**
 * Collapse two indexer lists so the same torrent is one row, carrying the better swarm
 * count, link, and trust. AutoGrab and the modal both need this: concatenating hosts
 * leaves an AnimeTosho copy at `seeders: null` beside the Nyaa twin with 202.
 *
 * @param {import('./types.js').NyaaItem[]} a
 * @param {import('./types.js').NyaaItem[]} b
 */
export function mergeByHash (a, b) {
  const map = new Map()
  const isHttpTorrent = (link) => {
    const id = String(link || '')
    return /^https?:\/\//i.test(id) && (/\.torrent(\?|#|$)/i.test(id) || /\/download\/\d+/i.test(id))
  }
  const isMagnet = (link) => /^magnet:/i.test(String(link || ''))
  for (const it of [...(a || []), ...(b || [])]) {
    const kind = it.kind || 'torrent'
    const key = `${kind}:${it.infoHash || it.guid || it.link || it.title}`
    const prev = map.get(key)
    if (!prev) {
      map.set(key, it)
      continue
    }
    // A copy only an id lead found (`idLead`: the parent's AniDB id, the release index) never changes a row a host listed: that
    // row keeps its own title, link and evidence (an Anime Tosho parent-route copy's longer title re-read the listed `[EJF] Honey
    // and Clover - 01v2` as a pack). Two leads merge as any two rows, and stay a lead.
    // R200-1: When the listed row has no live Nyaa seeder measurement (e.g. an AnimeTosho copy) and the idLead is a live Nyaa
    // listing of the exact same infoHash, carry over Nyaa's live seeder count / host / category without touching the listed row's
    // title or non-lead standing.
    const hydrateFromNyaaLead = (listed, lead) => {
      if (isNyaaSeederSource(listed) || !isNyaaSeederSource(lead)) return listed
      if (!Number.isSafeInteger(lead.seeders) || lead.seeders < 0) return listed
      const out = {
        ...listed,
        host: lead.host,
        seeders: lead.seeders,
        ...(isHttpTorrent(lead.link) && !isHttpTorrent(listed.link) ? { link: lead.link } : {}),
        ...(lead.category && !listed.category ? { category: lead.category } : {}),
        trusted: !!(listed.trusted || lead.trusted),
        ...(Number.isSafeInteger(lead.downloads) && !Number.isSafeInteger(listed.downloads) ? { downloads: lead.downloads } : {})
      }
      delete out.discoveredVia
      delete out.seedersLent
      delete out.fallbackLanguage
      delete out.languageLabel
      delete out.languageStated
      const lang = mergedLanguage(listed, lead)
      if (lang) Object.assign(out, lang)
      return out
    }
    if (prev.idLead === true && it.idLead !== true) {
      map.set(key, hydrateFromNyaaLead(it, prev))
      continue
    }
    if (it.idLead === true && prev.idLead !== true && prev.titleStandIn !== true) {
      map.set(key, hydrateFromNyaaLead(prev, it))
      continue
    }
    // Prefer an HTTP .torrent URL over a magnet — magnets need a metadata round-trip
    // that often times out on thin/old swarms (AnimeTosho-only HorribleSubs/ASW rows).
    let link = it.link || prev.link
    if (isHttpTorrent(prev.link) && isMagnet(it.link)) link = prev.link
    else if (isHttpTorrent(it.link)) link = it.link
    else if (isHttpTorrent(prev.link)) link = prev.link
    const seeders = mergeSeeders(prev, it)
    /**
     * Size follows the title that survives the merge, not whichever number is bigger.
     *
     * `{...prev, ...it}` below means `it`'s title wins, so `it`'s size is the one that
     * describes the merged row. Taking the larger instead paired a SeaDex row naming a
     * single episode with the Nyaa row's whole-pack byte count — the two feeds agree on
     * the infohash and disagree on what the row *is*, and the gate then read a 1.4 GB
     * episode as an 86 GiB one.
     *
     * Falling back to `prev` when `it` is unmeasured is the original reason this branch
     * exists: a SeaDex `size: ''` used to spread over a Nyaa row that already had one and
     * turn the merge unknown.
     */
    const size = sizeToBytes(it.size) > 0 ? it.size : (prev.size || it.size || '')
    const queryRoles = [...new Set([
      ...(Array.isArray(prev.queryRoles) ? prev.queryRoles : []),
      ...(Array.isArray(it.queryRoles) ? it.queryRoles : [])
    ])]
    // A Torrentio stream's file hint is target-specific. Retain one consistent claim
    // regardless of which host supplied the preferred title/link, but never guess when two
    // requests for the same hash disagree — falling back to filename matching is safer than
    // downloading a potentially unrelated file.
    const fileHints = []
    const seenFileHints = new Set()
    for (const hint of [...torrentioFileHints(prev), ...torrentioFileHints(it)]) {
      const key = `${hint.index}\u0000${hint.path.replace(/\\/g, '/').toLocaleLowerCase()}`
      if (!seenFileHints.has(key)) {
        seenFileHints.add(key)
        fileHints.push(hint)
      }
    }
    // Keep richer row
    const merged = {
      ...prev,
      ...it,
      link,
      seeders,
      size,
      ...(queryRoles.length ? { queryRoles } : {}),
      // A tracker's trusted flag is a property of the release, never of the route that found it.
      trusted: !!(prev.trusted || it.trusted),
      seadex: !!(prev.seadex || it.seadex),
      seadexBest: !!(prev.seadexBest || it.seadexBest),
      ...(prev.hdSource || it.hdSource ? { hdSource: prev.hdSource || it.hdSource } : {}),
      // SeaDex's id-pinned lookup is the only route that states these; a copy from another host never erases them.
      ...(prev.sourceAnilistId != null || it.sourceAnilistId != null ? { sourceAnilistId: it.sourceAnilistId ?? prev.sourceAnilistId } : {}),
      // Nyaa's completed count (the Raw list): a copy that states none never erases its twin's.
      ...(Number.isSafeInteger(prev.downloads) || Number.isSafeInteger(it.downloads) ? { downloads: Number.isSafeInteger(it.downloads) ? it.downloads : prev.downloads } : {}),
      ...(it.sourceFiles?.length || prev.sourceFiles?.length ? { sourceFiles: it.sourceFiles?.length ? it.sourceFiles : prev.sourceFiles } : {}),
      /**
       * One route tying the torrent to the wanted episode is enough. An Anime Tosho
       * `/json/v1/episodes/<eid>` row (or an aid row filed under the wanted eid) shares its
       * hash with title-search copies that never state it; the spread above let whichever
       * copy merged second decide, so a later copy carrying `false` erased the index's word.
       */
      ...(prev.episodeAddressed === true || it.episodeAddressed === true ? { episodeAddressed: true } : {}),
      nzbUrl: it.nzbUrl || prev.nzbUrl
    }
    // A curated row named after a stand-in file (`titleStandIn`, cascadeSearch.js `seadexItemsFromTorrents`: none of its files states
    // the asked episode) never replaces the name another copy lists the torrent under, nor that copy's size: the download is judged
    // as what its own name says, a pack file by file (open work 3.1), not as the one episode its first file names.
    const standIn = prev.titleStandIn === true ? prev : it.titleStandIn === true ? it : null
    const named = standIn === prev ? it : standIn === it ? prev : null
    if (standIn && named && named.titleStandIn !== true && named.title) {
      merged.title = named.title
      merged.size = named.size || merged.size
      delete merged.titleStandIn
      if (prev.idLead !== true) {
        delete merged.idLead
        delete merged.parentNameLead
      }
    }
    // A copy a live nyaa listing measured is no longer "discovered via" a mirror: keeping the
    // other copy's provenance would make a later merge distrust the measured count.
    if (prev.discoveredVia !== it.discoveredVia && (isNyaaSeederSource(prev) || isNyaaSeederSource(it))) {
      delete merged.discoveredVia
    }
    // A row found on any page-1 route is not deep-page-only (`cascadeSearch.js deepenSaturated`).
    if (prev.deepPage !== true || it.deepPage !== true) {
      delete merged.deepPage
    }
    delete merged.fallbackLanguage
    delete merged.languageLabel
    delete merged.languageStated
    const language = mergedLanguage(prev, it)
    if (language) Object.assign(merged, language)
    // Spread above may have copied an undefined/foreign field over a valid hint. Normalize
    // after the merge so the result is order-independent.
    delete merged.fileIdx
    delete merged.fileIdxPath
    delete merged.fileIdxSource
    delete merged.fileIdxConflict
    if (fileHints.length === 1) {
      merged.fileIdx = fileHints[0].index
      if (fileHints[0].path) merged.fileIdxPath = fileHints[0].path
      merged.fileIdxSource = 'torrentio'
    } else if (fileHints.length > 1) {
      // Keep full claims for the audit ledger. This is intentionally not an actionable
      // hint; `deliveryFileIndexHintsForCandidate` drops all conflicted rows.
      merged.fileIdxConflict = fileHints
      merged.fileIdxSource = 'torrentio'
    }
    map.set(key, merged)
  }
  return [...map.values()]
}
