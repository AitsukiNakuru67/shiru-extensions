/**
 * Fold and family-alias release-group names for preference matching.
 *
 * Pure — no localStorage — so `sortEngine.js` / `variety.js` can import it without
 * dragging the affinity store into ranking.
 */

/**
 * Group names vary in case and spacing ("Erai-raws" / "erai-raws"), so comparison is
 * on a folded form.
 * @param {string} group
 * @returns {string}
 */
export function foldGroup (group) {
  return String(group || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * HorribleSubs shut down October 2020; SubsPlease filled the same simulcast niche.
 * Treat them as one family for preference boosts, ladder membership, last-played
 * affinity, and ripper slots in the search modal.
 *
 * Blacklist stays exact (`foldGroup` only): a user who blocked HorribleSubs is not
 * silently blocking SubsPlease.
 */
const GROUP_FAMILY = new Map([
  ['horriblesubs', 'subsplease']
])

/**
 * @param {string} group
 * @returns {string}
 */
export function foldGroupFamily (group) {
  const key = foldGroup(group)
  return GROUP_FAMILY.get(key) || key
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function groupsMatch (a, b) {
  const fa = foldGroupFamily(a)
  return !!fa && fa === foldGroupFamily(b)
}
