/**
 * Sequencing for a multi-episode download.
 *
 * Kept free of imports so the plain-Node selftest can cover it — `client.js`, where it is
 * used, reaches Svelte components and cannot be loaded outside the app. Same split as
 * `library/actions.js`.
 */

/**
 * Aired episodes the user does not have yet, oldest first.
 *
 * @param {number} progress last watched episode
 * @param {number} latestAired newest episode that has aired
 * @param {number} [max] ceiling, so a long back catalogue cannot queue hundreds of searches
 * @returns {number[]}
 */
export function missingEpisodeList (progress, latestAired, max = 8) {
  const start = Math.max(1, Number(progress) + 1)
  const end = Math.max(start, Number(latestAired) || start)
  const cap = Math.max(0, Number(max) || 0)
  /** @type {number[]} */
  const eps = []
  for (let ep = start; ep <= end && eps.length < cap; ep++) eps.push(ep)
  return eps
}

/**
 * Grab a run of episodes, holding them to one release group.
 *
 * Downloading a season one episode at a time picks each independently, so a run can end up
 * a patchwork of groups with mismatched subtitle styling, naming and timing — the exact
 * thing a user avoids by asking for the whole set at once. The first episode is chosen on
 * merit; whatever group it settles on is then preferred for the rest.
 *
 * The lock is the run's last-played group (`groupPreferencesFor`), so it is a gate like the
 * learned one: an episode the locked group never released is not filled from another group on
 * the user's behalf. It misses, and the run's first miss opens the search modal for that
 * episode (`withManualPicker`), where the user can take whichever group they like.
 *
 * Episodes run in sequence rather than in parallel, because the lock is only knowable once
 * the first has finished.
 *
 * @param {number[]} episodes
 * @param {(episode: number, ctx: { preferredGroup: string, index: number }) => Promise<{ group?: string } | null>} grabOne
 * @returns {Promise<{ results: any[], group: string }>}
 */
export async function runMissingSequence (episodes, grabOne) {
  /** @type {any[]} */
  const results = []
  let group = ''
  const list = Array.isArray(episodes) ? episodes : []
  for (let index = 0; index < list.length; index++) {
    const res = await grabOne(list[index], { preferredGroup: group, index })
    results.push(res)
    // Only the first success sets the lock. Letting a later episode re-set it would let one
    // episode the preferred group happened to skip redirect the whole rest of the run.
    if (!group && res?.group) group = String(res.group)
  }
  return { results, group }
}

/**
 * A hand grab's result, with `picker` set when the asked episode took nothing.
 *
 * The sweep lists every hand-asked target that took nothing in `misses` (with the ledger's reason);
 * this picks the one the user asked for — a sweep already running may answer for other shows too —
 * so the caller can open the search modal on it instead of reporting a download that never started.
 *
 * @template {{ reason?: string, misses?: Array<{ anilistId: number, episode: number, reason: string }> }} R
 * @param {R} res
 * @param {number} anilistId
 * @param {number} [episode] unset: any episode of that show
 * @returns {R & { picker?: { anilistId: number, episode: number, reason: string } }}
 */
export function withManualPicker (res, anilistId, episode) {
  const miss = (res?.misses || []).find((m) => Number(m.anilistId) === Number(anilistId) &&
    (episode == null || Number(m.episode) === Number(episode)))
  return miss ? { ...res, reason: res.reason || miss.reason, picker: miss } : res
}
