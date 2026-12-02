import { replaySeederScrapeReceipt } from './seederScrape.js'
let requestSequence = 0

/**
 * Preserve listing measurements; tracker evidence is separately attached to a clone. A listing
 * zero the picker re-measured (`confirmListingZeros`) carries that tracker receipt, which then
 * decides, exactly as for an unmeasured row.
 */
export async function hydrateSeeders (item, options = {}) {
  if (!item || item.kind === 'nzb') return item
  if (item.seeders != null && !(item.seeders === 0 && item.seederScrape)) return item
  const hash = String(item.infoHash || '').toLowerCase().trim()
  if (!/^[a-f0-9]{40}$/.test(hash)) return item
  const counts = item.seederScrape
    ? await replaySeederScrapeReceipt(item.seederScrape, item.seederScrape.hashes)
    : await scrapeSeederCounts([hash], { ...options,
      source: item.host === 'sukebei' ? 'sukebei' : 'nyaa' })
  return { ...item, ...(counts.has(hash) ? { sourceSeeders: item.seeders ?? null, seeders: counts.get(hash) } : {}),
    ...(counts.receipt ? { seederScrape: counts.receipt } : {}) }
}

/** Node audit/replay injects the same receipt producer explicitly; UI uses its native worker. */
export async function scrapeSeederCounts (hashes, { scrape, source = 'nyaa' } = {}) {
  const unique = [...new Set((hashes || []).map(h => String(h).toLowerCase().trim())
    .filter(h => /^[a-f0-9]{40}$/.test(h)))].sort()
  if (!unique.length) return new Map()
  if (!scrape && typeof process !== 'undefined' && !process.versions?.electron) return new Map()
  if (scrape) return replaySeederScrapeReceipt(await scrape(unique, { source }), unique)
  try {
    const { TORRENT } = await import('@/modules/bridge.js')
    if (typeof TORRENT?.scrape !== 'function') return new Map()
    if (typeof TORRENT.whenPortReady === 'function' && !await TORRENT.whenPortReady(10000)) return new Map()
    let timer
    try {
      // The worker owns the 8s network deadline. Allow its terminal receipt to cross IPC,
      // while a dead worker cannot leave AutoGrab waiting indefinitely.
      const receipt = await Promise.race([
        TORRENT.scrape(`autograb-scrape-${Date.now()}-${++requestSequence}`, unique,
          { receipt: true, source }),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), 9000) })
      ])
      return await replaySeederScrapeReceipt(receipt, unique)
    } finally { clearTimeout(timer) }
  } catch { return new Map() }
}
