/**
 * Whether a show is still running, for the purposes of unattended grabbing.
 *
 * Deliberately dependency-free. `missed.js` holds the app-facing `isCurrentlyAiring`, but
 * it pulls in playback history, caches and the schedule collector, which drags a Svelte
 * component graph behind it — too heavy for the pure filter path and impossible to test in
 * the node harness. The rule here reads plain AniList fields and nothing else.
 */

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * The newest aired episode, as AutoGrab's queue reads it: AniList's next airing episode minus one, else the latest schedule
 * node that has aired (the latest by air time, ties to the higher episode), else a finished show's episode count. The
 * schedule node rule is `lastAired` of anime.js, read here so this module stays import-free.
 * @param {{ status?: string, episodes?: number | null, nextAiringEpisode?: { episode?: number } | null, airingSchedule?: { nodes?: Array<{ episode?: number, airingAt?: number }> } } | null | undefined} media
 * @param {number} [now]
 * @returns {number}
 */
export function latestAiredEpisode (media, now = Date.now()) {
  if (!media) return 0
  // Prefer nextAiringEpisode — schedule nodes can over-report for unknown totals.
  if (media.nextAiringEpisode?.episode != null) {
    return Math.max(0, Number(media.nextAiringEpisode.episode) - 1)
  }
  let last = null
  for (const node of media.airingSchedule?.nodes || []) {
    if (!(Number(node?.airingAt) * 1000 < now)) continue
    if (!last || node.airingAt > last.airingAt || (node.airingAt === last.airingAt && (node.episode || 0) > (last.episode || 0))) last = node
  }
  let aired = last?.episode ?? 0
  if (!aired && media.status === 'FINISHED' && media.episodes) {
    aired = media.episodes
  }
  return aired || 0
}

/**
 * Local midnight before `ms`.
 *
 * Deliberately a local-time boundary, not UTC: "the day it aired" is the user's day. Mirrors
 * `startOfLocalDay` in `weekSchedule.js`, reimplemented here only because this module is kept
 * import-free (that one reaches the schedule collector's dependency graph).
 * @param {number} ms
 */
function startOfLocalDay (ms) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/**
 * The most recent already-aired entry in an AniList airing schedule.
 * @param {Array<{ episode?: number, airingAt?: number }> | undefined} nodes
 * @param {number} now
 */
function lastAiredAt (nodes, now) {
  let latest = 0
  for (const node of nodes || []) {
    const at = Number(node?.airingAt) * 1000
    if (Number.isFinite(at) && at <= now && at > latest) latest = at
  }
  return latest || null
}

/**
 * Local-day timestamp for an AniList date, which carries no time of day.
 *
 * Partial dates are common (year only, or year and month). `round` says which way to fill the
 * gaps, and it matters: an end date must never resolve *earlier* than the show really ended,
 * or the window closes before the finale is grabbable — while a start date must never resolve
 * *later* than it really began, or an overlap check wrongly excludes the show.
 *
 * @param {{ year?: number, month?: number, day?: number } | null | undefined} date
 * @param {'late' | 'early'} [round]
 * @returns {number | null}
 */
function localDayFromAniListDate (date, round = 'late') {
  if (!date?.year) return null
  const late = round === 'late'
  const month = (date.month || (late ? 12 : 1)) - 1
  const day = date.day || (late ? daysInMonth(date.year, month) : 1)
  const d = new Date(date.year, month, day)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** @param {number} year @param {number} monthIndex */
function daysInMonth (year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate()
}

/**
 * @param {Array<{ episode?: number, airingAt?: number }> | undefined} nodes
 * @param {number} now
 */
function hasFutureAiring (nodes, now) {
  return (nodes || []).some((node) => Number(node?.airingAt) * 1000 > now)
}

/**
 * Whether unattended grabbing still applies to this show.
 *
 * AutoGrab is for shows airing now. A finished one belongs to the search modal, where the
 * user is present to choose — so the queue stops producing work for it rather than quietly
 * pulling down a back catalogue.
 *
 * A show whose finale aired today stays eligible for the rest of that day: AniList flips
 * `status` the moment the broadcast ends, while the episode is still being subbed and
 * uploaded, so cutting off at that instant loses exactly the episode being waited on.
 *
 * Decided by AniList's status and dates, never by how old the *releases* look. Release age
 * reflects an indexer's housekeeping — AnimeTosho prunes its mirrors after roughly six
 * months — and says nothing about whether a show is still running.
 *
 * @param {{ status?: string, nextAiringEpisode?: { episode?: number } | null, airingSchedule?: { nodes?: Array<{ episode?: number, airingAt?: number }> }, endDate?: { year?: number, month?: number, day?: number } } | null | undefined} media
 * @param {number} [now]
 * @returns {boolean}
 */
export function isAiringOrJustFinished (media, now = Date.now()) {
  return airingWindowState(media, now) !== 'closed'
}

/**
 * Could this finished show have aired inside the window being rendered?
 *
 * A finished show carries no `airingSchedule` from the lean bulk list query, so the schedule
 * grid has to fetch its nodes on demand. Fetching them for the whole completed backlog on
 * every render would be absurd, and fetching none means the show is **absent from the grid on
 * every day, including the historical day its finale aired**. This is the filter between
 * those: only shows whose run overlaps the window being drawn.
 *
 * Read off `endDate`/`startDate`, the fields that query does carry. Generous when `startDate`
 * is missing, which happens often enough that excluding on it would drop real entries.
 *
 * @param {{ status?: string, endDate?: { year?: number, month?: number, day?: number }, startDate?: { year?: number, month?: number, day?: number } } | null | undefined} media
 * @param {number} fromMs
 * @param {number} toMs
 * @returns {boolean}
 */
export function finishedCouldAirIn (media, fromMs, toMs) {
  if (media?.status !== 'FINISHED') return false
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return false
  const endDay = localDayFromAniListDate(media.endDate)
  if (endDay == null) return false
  // The finale airs somewhere within the recorded day, so the day's end is the boundary.
  if (endDay + DAY_MS - 1 < fromMs) return false
  const startDay = localDayFromAniListDate(media.startDate, 'early')
  if (startDay != null && startDay >= toMs) return false
  return true
}

/**
 * When one specific episode aired in Japan, in local ms.
 *
 * The group ladder measures its escalation from broadcast, not from when the sweep happened
 * to notice — "relax after three hours" has to mean three hours after the episode existed,
 * or a user who opens the app a day late gets the whole ladder at once and the lock they
 * asked for never applies.
 *
 * AniList's schedule is the only per-episode timestamp available, and it is not always
 * there: the lean bulk list query carries nodes only for releasing shows, and even those
 * prune old entries once a season is long enough. `null` means unknown, and callers must
 * treat that as "no timing information" rather than "aired at epoch" — the difference is
 * a permanently-open ladder versus a permanently-shut one.
 *
 * @param {{ airingSchedule?: { nodes?: Array<{ episode?: number, airingAt?: number }> } } | null | undefined} media
 * @param {number} episode
 * @returns {number | null}
 */
export function episodeAiredAt (media, episode) {
  const want = Number(episode)
  if (!Number.isFinite(want)) return null
  for (const node of media?.airingSchedule?.nodes || []) {
    if (Number(node?.episode) !== want) continue
    const at = Number(node?.airingAt) * 1000
    return Number.isFinite(at) && at > 0 ? at : null
  }
  return null
}

/**
 * @typedef {'airing' | 'grace' | 'closed'} AiringWindowState
 */

/**
 * Which side of the unattended-grabbing window this show is on.
 *
 * The three states are distinguished because the sweep treats them differently: `airing`
 * shows are picked up from the day's broadcast schedule as they always were, `grace` shows
 * have no schedule entry left to be found by and so must be admitted explicitly, and
 * `closed` shows are the search modal's business.
 *
 * `grace` is one **local day**, not a fixed tail: the day the last episode aired, running to
 * local midnight. It replaces an arbitrary week-long fudge with the date AniList already
 * knows. The window is the whole day rather than "from the airing instant", so a sweep that
 * ran earlier the same day still grabs the episode and the grid and the queue agree on what
 * is in scope.
 *
 * For a **finished** show `endDate` is the operative field, not the schedule: the lean bulk
 * list query carries `status`/`endDate` but no `airingSchedule`, and `resolveMediaPool` only
 * hydrates schedule nodes for shows that are still releasing. A finished show therefore
 * usually arrives here with no nodes at all, and keying on them would leave this permanently
 * `closed` — the finale would never be grabbable.
 *
 * @param {{ status?: string, nextAiringEpisode?: { episode?: number } | null, airingSchedule?: { nodes?: Array<{ episode?: number, airingAt?: number }> }, endDate?: { year?: number, month?: number, day?: number } } | null | undefined} media
 * @param {number} [now]
 * @returns {AiringWindowState}
 */
export function airingWindowState (media, now = Date.now()) {
  if (!media) return 'closed'
  if (media.status === 'RELEASING') return 'airing'
  if (media.nextAiringEpisode?.episode != null) return 'airing'
  if (hasFutureAiring(media.airingSchedule?.nodes, now)) return 'airing'

  // Nothing to grab yet, and a cancelled show never will have anything more.
  if (media.status !== 'FINISHED') return 'closed'

  // Prefer a real airing timestamp when the show happens to carry schedule nodes; fall back
  // to `endDate`, which is what a finished show actually has.
  const lastDay = lastAiredAt(media.airingSchedule?.nodes, now) ??
    localDayFromAniListDate(media.endDate)
  if (lastDay == null) return 'closed'

  return startOfLocalDay(lastDay) === startOfLocalDay(now) ? 'grace' : 'closed'
}
