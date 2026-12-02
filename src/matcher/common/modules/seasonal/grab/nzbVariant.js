import { nyaaIdentity } from './nyaaCache.js'

/**
 * The NZB row of a torrent row Anime Tosho posted to Usenet (`nzbUrl`): the same release, delivered by the Usenet downloader.
 * The NZB is not the nyaa torrent; it must not inherit that torrent's listing as its own identity or metadata URL. It is a post
 * of the same files, though, so the listing it came from rides along for AutoGrab's deletion check (`sourceNyaaUrl`).
 * @param {any} it a row carrying `nzbUrl`
 */
export function nzbVariant (it) {
  const nzb = { ...it, kind: 'nzb', link: it.nzbUrl, guid: `nzb:${it.guid}`, host: 'animetosho' }
  delete nzb.nyaaUrl
  const source = nyaaIdentity(it)
  if (source) nzb.sourceNyaaUrl = source.viewUrl
  return nzb
}
