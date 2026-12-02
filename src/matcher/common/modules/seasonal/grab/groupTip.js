/**
 * The one place that words "which release group will AutoGrab take for this show".
 *
 * The same sentence has to appear on the seasonal poster, in the library and in the
 * torrent modal. Written three times it would drift, and this is a claim about what the
 * app is about to *download* — three slightly different answers on the same screen would
 * be worse than none.
 *
 * Resolved through `configuredGroup`, the function AutoGrab itself ranks by, rather than
 * through `effectivePreferredGroup`, which is the *modal's* rule. Those two now differ:
 * browsing reads `perShow.preferredGroup` while unattended grabbing reads
 * `perShow.autoGrabGroup`, and a tooltip that answers "what will AutoGrab take" using the
 * modal's rule was wrong in exactly the case it exists to explain.
 */
import { lastGroupFor } from './groupAffinity.js'
import { configuredGroup } from './filters.js'
import { getSeasonalSettings } from '../settings.js'

/**
 * @param {number|string} mediaId
 * @param {string} [explicit] `perShow[id].autoGrabGroup` — the unattended pin
 * @returns {string} tooltip text, empty when there is nothing to say
 */
export function describeAutoGrabGroup (mediaId, explicit) {
  const settings = getSeasonalSettings()
  // A stand-in target carrying only what the resolution actually reads. Stating the scope is
  // the whole point: it is what selects the unattended preference over the browsing one.
  const group = configuredGroup(
    { anilistId: Number(mediaId), groupScope: 'autograb', preferredGroup: explicit },
    settings
  )
  // No preference is the normal state for a show never downloaded — and "we have not
  // decided yet" is worth saying, because the alternative reading of a missing tooltip is
  // that the feature is broken.
  if (!group) {
    return 'AutoGrab: no preferred group yet.\nThe first download picks on quality, then later episodes stay with that group.'
  }

  // Which of the three sources answered decides how the tooltip explains itself.
  const pinnedHere = String(explicit || '').trim()
  const pinnedInSettings = String(settings?.perShow?.[mediaId]?.autoGrabGroup || '').trim()
  if (pinnedHere || pinnedInSettings) {
    return `AutoGrab prefers ${group} for this show.\nPinned for AutoGrab — it outranks the group you last downloaded.`
  }

  const last = lastGroupFor(mediaId)
  const ep = Number(last?.episode)
  const from = Number.isFinite(ep) && ep > 0 ? ` (episode ${ep})` : ''
  return `AutoGrab waits for ${group} for this show.\nLearned from your last download${from} so the season stays consistent: no other group is taken, and you are asked when ${group} has not released an episode.\nRight-click to reset, or pin a different group in Fix the search.`
}
