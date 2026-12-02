/**
 * Import / export of the grab-rule set — preferred groups and how to read them, the trust
 * and resolution filters, and per-show search fixes.
 *
 * Split out of `notify.js`, where these two grew up beside the notification queue for no
 * reason beyond both being reached from the settings screen. They are pure functions over a
 * settings object, while `notify.js` reaches the notification manager, the AniList client
 * and the IndexedDB cache — so living there made the round-trip untestable in the node
 * harness, which is exactly where a serialisation format wants a test.
 */
import { getSeasonalSettings } from '../settings.js'

/**
 * Export grab-rules JSON (groups + filters + per-show overrides).
 * @param {import('../types.js').SeasonalSettings} [settings]
 */
export function exportGrabRules (settings = getSeasonalSettings()) {
  return {
    version: 1,
    kind: 'shiru-seasonal-grab-rules',
    exportedAt: new Date().toISOString(),
    groups: [...(settings.groups || [])],
    // Without these the list round-trips into a different rule: the same four groups mean
    // "rank these higher" under `equivalent` and "hold the episode for each in turn" under
    // `ladder`, so exporting the names alone would silently change behaviour on import.
    groupPriority: settings.groupPriority || 'equivalent',
    groupLadderStepMins: Number(settings.groupLadderStepMins) || 180,
    blacklistGroups: [...(settings.blacklistGroups || [])],
    trustedFirst: settings.trustedFirst !== false,
    allowRemake: !!settings.allowRemake,
    resolution: settings.resolution ?? '1080',
    perShow: { ...(settings.perShow || {}) }
  }
}

/**
 * Validate + normalize imported grab rules.
 * @param {any} raw
 * @returns {{ ok: true, patch: Partial<import('../types.js').SeasonalSettings> } | { ok: false, reason: string }}
 */
export function parseGrabRulesImport (raw) {
  let data = raw
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw) } catch {
      return { ok: false, reason: 'invalid_json' }
    }
  }
  if (!data || typeof data !== 'object') return { ok: false, reason: 'not_object' }
  if (data.kind && data.kind !== 'shiru-seasonal-grab-rules') {
    return { ok: false, reason: 'wrong_kind' }
  }

  /** @type {Partial<import('../types.js').SeasonalSettings>} */
  const patch = {}

  if (Array.isArray(data.groups)) {
    patch.groups = data.groups.map((g) => String(g || '').trim()).filter(Boolean)
  }
  if (data.groupPriority === 'ladder' || data.groupPriority === 'equivalent') {
    patch.groupPriority = data.groupPriority
  }
  if (data.groupLadderStepMins != null) {
    const mins = Number(data.groupLadderStepMins)
    // Clamped to the range the settings screen offers, so a hand-edited file cannot import a
    // zero step (every rung open at once, i.e. no ladder) or a step so long the show stalls.
    if (Number.isFinite(mins)) patch.groupLadderStepMins = Math.min(1440, Math.max(5, Math.round(mins)))
  }
  if (Array.isArray(data.blacklistGroups)) {
    patch.blacklistGroups = data.blacklistGroups.map((g) => String(g || '').trim()).filter(Boolean)
  }
  if (typeof data.trustedFirst === 'boolean') patch.trustedFirst = data.trustedFirst
  if (typeof data.allowRemake === 'boolean') patch.allowRemake = data.allowRemake
  if (data.resolution != null) {
    const r = String(data.resolution)
    if (['2160', '1080', '720', '540', '480', ''].includes(r)) patch.resolution = /** @type {any} */ (r)
  }
  if (data.perShow && typeof data.perShow === 'object') {
    /** @type {Record<number, {
     *   preferredGroup?: string,
     *   enabled?: boolean,
     *   titleOverrides?: string[],
     *   episodeNumbering?: 'seasonal' | 'absolute' | 'offset',
     *   episodeOffset?: number
     * }>} */
    const perShow = {}
    for (const [idRaw, cfg] of Object.entries(data.perShow)) {
      const id = Number(idRaw)
      if (!Number.isFinite(id) || id <= 0 || !cfg || typeof cfg !== 'object') continue
      /** @type {{
       *   preferredGroup?: string,
       *   enabled?: boolean,
       *   titleOverrides?: string[],
       *   episodeNumbering?: 'seasonal' | 'absolute' | 'offset',
       *   episodeOffset?: number
       * }} */
      const entry = {}
      if (cfg.enabled === false) entry.enabled = false
      if (typeof cfg.preferredGroup === 'string' && cfg.preferredGroup.trim()) {
        entry.preferredGroup = cfg.preferredGroup.trim()
      }
      if (Array.isArray(cfg.titleOverrides)) {
        const titles = cfg.titleOverrides.map((s) => String(s || '').trim()).filter(Boolean)
        if (titles.length) entry.titleOverrides = titles
      }
      if (cfg.episodeNumbering === 'seasonal' || cfg.episodeNumbering === 'absolute' || cfg.episodeNumbering === 'offset') {
        entry.episodeNumbering = cfg.episodeNumbering
      }
      const off = Number(cfg.episodeOffset)
      if (Number.isFinite(off)) entry.episodeOffset = off
      if (Object.keys(entry).length) perShow[id] = entry
    }
    patch.perShow = perShow
  }

  if (!Object.keys(patch).length) return { ok: false, reason: 'empty' }
  return { ok: true, patch }
}
