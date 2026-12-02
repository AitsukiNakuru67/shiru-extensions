/**
 * Pure episode-number field helpers (single / range / batch).
 */

/**
 * @param {string | number | Array<string|number> | null | undefined} raw
 * @returns {{ single: number | null, lo: number | null, hi: number | null }}
 */
export function parseEpisodeField (raw) {
  if (raw == null || raw === '') return { single: null, lo: null, hi: null }
  if (Array.isArray(raw)) {
    const nums = raw.map((x) => Number(x)).filter((n) => Number.isFinite(n))
    if (!nums.length) return { single: null, lo: null, hi: null }
    if (nums.length === 1) return { single: nums[0], lo: null, hi: null }
    return { single: null, lo: Math.min(...nums), hi: Math.max(...nums) }
  }
  let s = String(raw).trim()
  // CJK counters. Anitomy hands the counter back attached to the digit (`第1巻` → `1巻`),
  // and the word decides whether the number counts *within* the work or counts works:
  //
  //   話 / 话 / 集 / 巻 / 卷 / 章  — episode, episode (zh), volume, chapter: an index
  //                                 inside this entry
  //   季 / 部 / 期                 — season, part, cour: an index of which entry this is
  //
  // Both used to fall through as "no episode stated", which is right for the second group
  // and wrong for the first — `… - 01 (…！2 THE ANIMATION 第1巻)` states episode 1 twice
  // and resolved as though it stated none, so the release then had to survive on pack
  // heuristics that reject anything carrying a `- 01`. Across the 2020+ non-TV corpus 237
  // sampled reject rows came back with a field in this shape. A volume or chapter index is
  // read as its first episode: volume V always opens on the episode it is numbered for, so
  // the disc named here does contain the wanted one.
  //
  // The second group is cleared rather than parsed: leaving `第2季` in the field would
  // make season 2 look like episode 2, which is the numbering mistake this whole file
  // exists to avoid.
  const cjk = /^(\d+(?:\.\d+)?)\s*([話话集巻卷章季部期])/u.exec(s)
  if (cjk) {
    if (!'話话集巻卷章'.includes(cjk[2])) return { single: null, lo: null, hi: null }
    s = cjk[1]
  }
  // Plain `01-12`, and Anitomy-style `039-E058` / `E039-E058` / `E39-E58`.
  const range = /^(?:E)?(\d+(?:\.\d+)?)\s*[-~–]\s*(?:E)?(\d+(?:\.\d+)?)$/i.exec(s)
  if (range) {
    const a = Number(range[1])
    const b = Number(range[2])
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return { single: null, lo: Math.min(a, b), hi: Math.max(a, b) }
    }
  }
  const n = Number(s.replace(/^E/i, ''))
  if (Number.isFinite(n) && /^(?:E)?\d+(?:\.\d+)?$/i.test(s)) {
    return { single: n, lo: null, hi: null }
  }
  return { single: null, lo: null, hi: null }
}

/**
 * @param {number} seasonEp
 * @param {number[]} allowed
 * @param {{ single: number | null, lo: number | null, hi: number | null }} parsed
 */
export function episodeFieldCoversTarget (seasonEp, allowed, parsed) {
  if (parsed.lo != null && parsed.hi != null) {
    if (Number.isFinite(seasonEp) && seasonEp >= parsed.lo && seasonEp <= parsed.hi) return true
    return (allowed || []).some((e) => e >= parsed.lo && e <= parsed.hi)
  }
  const ep = parsed.single
  if (!Number.isFinite(ep)) return false
  return ep === seasonEp || (allowed || []).includes(ep)
}

/**
 * Rows addressed by id rather than by search — allow missing episode tokens.
 *
 * A SeaDex entry is keyed by AniList id and an AnimeTosho `?eid=` row by AniDB episode id,
 * so in both cases the index already decided which episode this is and the file name need
 * not say. `episodeAddressed` is set per row by whatever fetched it.
 *
 * AnimeTosho is deliberately *not* trusted by host name here. It also answers `?aid=` with
 * the whole series and `?q=` with arbitrary search hits, and on those an untitled release
 * is genuinely ambiguous — an unnumbered pack still has to earn acceptance through the
 * ordinary pack rules.
 *
 * @param {{ single: number | null, lo: number | null, hi: number | null }} epField
 * @param {{ seadex?: boolean, host?: string, episodeAddressed?: boolean, seasonEp?: number }} opts
 */
export function seadexAllowsMissingEpisode (epField, opts = {}) {
  if (epField.single != null || epField.lo != null) return false
  if (!Number.isFinite(opts.seasonEp)) return false
  const host = String(opts.host || '').toLowerCase()
  return !!(opts.seadex || host === 'seadex' || opts.episodeAddressed === true)
}

/**
 * Single-file SeaDex torrents may stand in for ep 1 / movies only when unnumbered
 * (or when the parsed field actually covers the requested episode).
 * Never accept a file that clearly is a different episode (S01E02 for ep 1).
 * @param {{ single: number | null, lo: number | null, hi: number | null }} epField
 * @param {number} episode
 * @param {{ movie?: boolean }} [opts]
 */
export function allowSingleFileEpisodeFallback (epField, episode, opts = {}) {
  if (!(opts.movie || Number(episode) === 1)) return false
  if (epField.single != null) return epField.single === episode
  if (epField.lo != null && epField.hi != null) {
    return episode >= epField.lo && episode <= epField.hi
  }
  return true
}
