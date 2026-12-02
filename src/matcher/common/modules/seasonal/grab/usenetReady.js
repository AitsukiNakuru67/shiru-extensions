/**
 * Whether NZB candidates can actually be downloaded with the current settings.
 *
 * Indexers (aniNZB / ameNZB) can be on while SABnzbd/NZBGet and the built-in NNTP
 * provider are unconfigured. Picking those NZBs used to claim the episode and then
 * fail at enqueue — and the download matrix scored them as selection failures.
 *
 * @param {import('../types.js').SeasonalSettings['usenet'] | null | undefined} usenet
 * @returns {boolean}
 */
export function usenetDownloadReady (usenet) {
  if (!usenet?.enabled) return false
  const key = String(usenet.clientApiKey || '').trim()
  const url = String(usenet.clientUrl || '').trim()
  if (key && url) return true
  const provider = usenet.provider || {}
  const host = String(provider.host || '').trim()
  const user = String(provider.user || '').trim()
  // Password may be empty on some providers; host + user is the minimum to dial NNTP.
  return !!(host && user)
}
