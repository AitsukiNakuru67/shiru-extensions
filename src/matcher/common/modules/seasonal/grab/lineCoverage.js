/**
 * Line coverage: whether a release's group carries the show past the wanted episode, read from the whole search pool.
 *
 * Owner rule "AutoGrab continuity first" (2026-11-01): AutoGrab takes the release that keeps a show's episodes in one line. The
 * group standing (known > named) must not outrank that: measured in the pick-change replay of d637756a, Meitantei Conan's
 * 123-episode Erai-raws pack lost to a lone VARYG S01E01 (VARYG has episode 1 and 1212-1217 only), and Kimengumi, Magi Lumiere
 * S2 and Binan Koukou Haikara lost a group with episodes 1..N to a group with episode 1 alone.
 *
 * A release's run is the number of consecutive episodes, containing the wanted one, that its group's releases in the pool cover
 * (packs by their stated range, singles by their number; any row the caller records, so a sibling season's numbers can only
 * lengthen a run. The index's picker records the target's own rows and its relations' only, `ledger.lineOwnWorkOnly` in pick.js: a
 * group's batch of an unrelated show the search returned is no line of this one). A no-name release has no group to carry anything: its run is its own span. A film or a one-episode entry has
 * no line, so the rule is inert there.
 *
 * Imports only modules that import nothing from the app, so it loads in the plain-Node selftest.
 */
import { parseEpisodeField } from './episodeField.js'
import { foldGroupName, isNoNameGroup, statedGroup } from './knownGroup.js'
import { isFilmTarget } from './variety.js'

/** Ranges longer than this are not expanded (a malformed `1-99999`). */
const MAX_RANGE = 3000

/**
 * Adds one parsed search row's episodes to its group's set.
 * @param {Map<string, Set<number>>} episodesByGroup
 * @param {any} parsed the release's own parse (`parseReleaseTitle`), before the resolved episode overwrites it
 * @param {any} [item]
 */
export function recordLineEpisodes (episodesByGroup, parsed, item = null) {
  const group = statedGroup(parsed?.releaseGroup || item?.releaseGroup || '', item?.title)
  if (isNoNameGroup(group)) return
  const key = foldGroupName(group)
  if (!key) return
  const field = parseEpisodeField(parsed?.episodeNumber)
  let set = episodesByGroup.get(key)
  if (!set) episodesByGroup.set(key, (set = new Set()))
  if (field.single != null) set.add(field.single)
  else if (field.lo != null && field.hi != null && field.hi >= field.lo && field.hi - field.lo <= MAX_RANGE) {
    for (let e = field.lo; e <= field.hi; e++) set.add(e)
  }
}

/** A film or a one-episode entry has no line to carry. @param {any} target */
export function lineCoverageApplies (target) {
  if (isFilmTarget(target)) return false
  return Number(target?.episodes) !== 1
}

/**
 * Consecutive episodes in `set` around `episode` (counting `episode` itself).
 * @param {Set<number>} set
 * @param {number} episode
 */
function runAround (set, episode) {
  let run = 1
  for (let e = episode + 1; set.has(e); e++) run++
  for (let e = episode - 1; set.has(e); e--) run++
  return run
}

/**
 * Sets `lineRun` on every accepted candidate (`toRankCandidate` rows): its group's run around the episode it answers. Removes
 * it where the rule does not apply, so the comparator stays inert. A property of the pool, like `markSupersededVersions`.
 * @param {any[]} rows
 * @param {Map<string, Set<number>>} episodesByGroup
 * @param {any} target
 * @returns {any[]} the same array
 */
export function markLineRuns (rows, episodesByGroup, target) {
  const list = Array.isArray(rows) ? rows : []
  const applies = lineCoverageApplies(target)
  for (const r of list) {
    if (!r || typeof r !== 'object') continue
    if (!applies) { delete r.lineRun; continue }
    // A pack carries several episodes even when its name states no range (`Show S02 [1080p]`, `[Batch]`).
    const stated = Math.max(1, Number(r.episodesCovered) || 1)
    const span = stated > 1 || r.item?.isBatch === true ? Math.max(2, stated) : 1
    const group = statedGroup(r.parsed?.releaseGroup || r.parseObject?.release_group || r.releaseGroup || '', r.title || r.item?.title)
    const episode = Number(r.releaseEpisode ?? target?.nextEpisode)
    // An untrusted upload under a normally trusted name (pick.js `nameWithoutStanding`) carries nobody's line: a lone release.
    if (r.nameWithoutStanding === true || isNoNameGroup(group) || !Number.isFinite(episode)) { r.lineRun = span; continue }
    const set = new Set(episodesByGroup.get(foldGroupName(group)) || [])
    set.add(episode)
    r.lineRun = Math.max(span, runAround(set, episode))
  }
  return list
}

/**
 * 1 when the release's group carries the show past the wanted episode (a run of two or more), 0 when it stands alone, null
 * when unmarked (the rule did not run).
 * @param {any} r
 * @returns {0 | 1 | null}
 */
export function lineTier (r) {
  const run = Number(r?.lineRun)
  if (!Number.isFinite(run) || run <= 0) return null
  return run >= 2 ? 1 : 0
}

/**
 * A release that carries the show first; 0 unless both rows are marked.
 * @param {any} a
 * @param {any} b
 */
export function compareLineCoverage (a, b) {
  const ta = lineTier(a)
  const tb = lineTier(b)
  if (ta == null || tb == null) return 0
  return tb - ta
}

/**
 * True when the release's group carries every episode of an entry whose count is known. The standing order reads it after the
 * size order, so it decides between releases of the same size class only: Binan Koukou Haikara's in-band LoliHouse 01-12 pack
 * lost to ToonsHub's in-band weekly episodes 1-4 on group standing (pick-change replay of 616f411d), but read above size it
 * took a 137 GiB remux over in-band Blu-ray episodes (Uma Musume: Cinderella Gray, replay of 8c43313e).
 * @param {any} r
 * @param {any} target
 */
export function lineCoversEntry (r, target) {
  const run = Number(r?.lineRun)
  const count = Number(target?.episodes)
  return Number.isFinite(run) && count > 1 && run >= count
}
