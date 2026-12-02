/** Merging the extension results that name the same release (`dedupe`, extensionResults.js), clear of the renderer so a selftest can hold it. */
const ACCURACY = { high: 2, medium: 1, low: 0 }

/**
 * Keep `null` (unmeasured) distinct from `0` (known dead). Cap absurd tracker junk.
 * @param {unknown} n
 * @returns {number | null}
 */
function normalizePeerCount (n) {
  if (n == null) return null
  const v = Number(n)
  if (!Number.isFinite(v) || v < 0) return null
  if (v >= 30_000) return 0
  return v
}

/** Modal rows may lack `host`; Nyaa is still identifiable from the download URL. */
function isNyaaPeerSource (entry) {
  if (!entry) return false
  if (String(entry.host || '').toLowerCase() === 'nyaa') return true
  const link = String(entry.link || entry.guid || '')
  return /(?:^|\.)nyaa\.si\//i.test(link)
}

/**
 * Same policy as the server's `mergeSeeders` (cascadeSearch.js): Nyaa live counts win (including 0);
 * `null` stays unmeasured and never invents a number via Math.max.
 * @param {Result} a
 * @param {Result} b
 * @returns {number | null}
 */
function mergePeerSeeders (a, b) {
  const aSeeds = normalizePeerCount(a?.seeders)
  const bSeeds = normalizePeerCount(b?.seeders)
  const aNyaa = isNyaaPeerSource(a)
  const bNyaa = isNyaaPeerSource(b)
  if (aNyaa && !bNyaa) return aSeeds
  if (bNyaa && !aNyaa) return bSeeds
  if (aSeeds == null) return bSeeds
  if (bSeeds == null) return aSeeds
  return Math.max(aSeeds, bSeeds)
}

/**
 * One row per release *and kind*. A torrent and an NZB of the same release share its info hash (Anime Tosho lists the NZB beside the
 * torrent), but they are two ways to download it: merged by hash alone, the later row's link replaced the other's, and a torrent row
 * played from the modal opened an NZB URL. Rows with no hash are keyed by their link (or title), never all together under one
 * empty key.
 * @param {any} entry
 * @returns {string}
 */
export function resultKey (entry) {
  const hash = String(entry?.hash || '').toLowerCase()
  const kind = entry?.kind === 'nzb' ? 'nzb' : 'torrent'
  if (hash) return `${kind}:${hash}`
  return `${kind}:link:${String(entry?.link || entry?.nzbUrl || entry?.title || '')}`
}

/**
 * @param {any[]} entries
 * @param {(title: string) => string} [cleanTitle] the extension handler's file-name cleaner (`AnimeResolver.cleanFileName`)
 */
export function dedupeResults (entries, cleanTitle = (title) => title) {
  /** @type {Record<string, any>} */
  const deduped = {}
  for (const entry of entries) {
    const key = resultKey(entry)
    if (deduped[key] && !deduped[key]?.source?.managed) {
      const entryAccuracy = ACCURACY[entry.accuracy] ?? -1
      const dupeAccuracy = ACCURACY[deduped[key].accuracy] ?? -1
      const prev = deduped[key]
      const dupe = entryAccuracy > dupeAccuracy ? entry : prev
      const other = dupe === entry ? prev : entry
      dupe.title = cleanTitle(entry.title)
      dupe.link = entry.link
      dupe.id ??= entry.id
      // Merge peers from both sides before overwriting — accuracy winner is not
      // always the better swarm measurement (SeaDex high accuracy + null seeds).
      dupe.seeders = mergePeerSeeders(dupe, other)
      dupe.leechers = (() => {
        const a = normalizePeerCount(dupe.leechers)
        const b = normalizePeerCount(other.leechers)
        if (a == null) return b
        if (b == null) return a
        return Math.max(a, b)
      })()
      dupe.downloads ||= entry.downloads
      dupe.accuracy ??= entry.accuracy
      dupe.size ||= entry.size
      dupe.date ||= entry.date
      dupe.type ??= entry.type
      dupe.trusted ||= entry.trusted
      dupe.remake ||= entry.remake
      dupe.seadex ||= entry.seadex || other.seadex
      dupe.seadexBest ||= entry.seadexBest || other.seadexBest
      if (typeof entry.qualityScore === 'number') {
        dupe.qualityScore = Math.max(dupe.qualityScore || 0, entry.qualityScore)
      }
      // Keep Nyaa host/link when present so later merges still see the live source.
      if (!isNyaaPeerSource(dupe) && isNyaaPeerSource(other)) {
        if (other.host) dupe.host = other.host
        if (other.link && /nyaa\.si/i.test(String(other.link))) dupe.link = other.link
      }
      deduped[key] = dupe
    } else {
      entry.title = cleanTitle(entry.title)
      entry.seeders = normalizePeerCount(entry.seeders)
      entry.leechers = normalizePeerCount(entry.leechers)
      // Completed is what a source or tracker stated; unknown stays null, never an invented 0 (owner).
      entry.downloads = entry.downloads == null || entry.downloads === '' || !Number.isSafeInteger(Number(entry.downloads)) || Number(entry.downloads) < 0 ? null : Number(entry.downloads)
      entry.date ||= new Date(Date.now() - 1_000).toUTCString()
      deduped[key] = entry
    }
  }

  return Object.values(deduped)
}
