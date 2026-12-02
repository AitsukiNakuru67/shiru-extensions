/**
 * Per-show title overrides: the user's Seasonal "Fix the search" strings. Nothing is shipped per show: a work's names come from
 * its catalog entries (AniList titles and synonyms, ani.zip's titles).
 */
import { getSeasonalSettings } from '../settings.js'

/**
 * Extra search/match title strings the user set for a media id.
 * @param {number} anilistId
 * @returns {string[]}
 */
export function overrideTitlesFor (anilistId) {
  const settings = getSeasonalSettings()
  const user = settings.perShow?.[anilistId]?.titleOverrides || []
  return [...new Set(
    [...(user || [])].map((s) => String(s || '').trim()).filter(Boolean)
  )]
}
