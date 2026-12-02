/**
 * Anime Tosho endpoints, in one place.
 *
 * - `ANIMETOSHO_FEED` is Anime Tosho NEW's API/feed host. Its canonical domain moved from
 *   `.xyz` to `.net` on 2026-09-27; `.xyz` now answers every request with a 308 (kept until
 *   May 2027), which `redirect: 'error'` fetches treat as a failure. It serves the JSON API
 *   (`/json`, `/json/v1/*`) and the Torznab API (`/api`).
 * - NyaaCacheV2 (cache.animetosho.net), Anime Tosho's nyaa.si / sukebei mirror, is asked by
 *   nothing any more: a failed nyaa.si search is retried, and otherwise the app waits for the
 *   next poll (nyaaRetry.js) and the strict benchmark defers the row. Only recorded v9/v10
 *   strict runs name it (nyaaCache.js).
 *
 * The original animetosho.org is a frozen archive whose content Anime Tosho NEW imported in
 * full (the extra `.org`-only rows were AniDB mis-tags), so nothing asks it any more.
 */
export const ANIMETOSHO_FEED = 'https://feed.animetosho.net'
export const ANIMETOSHO_SITE = 'https://animetosho.net'
/** Torznab/Newznab endpoint of Anime Tosho NEW (`t=tvsearch|movie|search`). */
export const ANIMETOSHO_TORZNAB = `${ANIMETOSHO_FEED}/api`

const LEGACY_FEED_ORIGINS = ['https://feed.animetosho.xyz']

/**
 * Evidence recorded before the domain move carries `feed.animetosho.xyz` URLs. Compare a
 * recorded URL against the URL we would build today with the legacy origin mapped onto the
 * current one, so retained receipts keep validating. Nothing else is normalised.
 *
 * @param {unknown} recorded
 * @param {unknown} expected
 */
export function sameAnimetoshoFeedUrl (recorded, expected) {
  if (typeof recorded !== 'string' || typeof expected !== 'string') return false
  if (recorded === expected) return true
  for (const legacy of LEGACY_FEED_ORIGINS) {
    if (recorded.startsWith(`${legacy}/`) && `${ANIMETOSHO_FEED}${recorded.slice(legacy.length)}` === expected) return true
  }
  return false
}
