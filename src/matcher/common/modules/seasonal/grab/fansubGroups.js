/**
 * Known fansub groups, generated — do not edit by hand.
 *
 * Source: https://fansubdb.com/wiki/Archive, seasons 2010–2026
 * (0 pages live, 65 from the Wayback Machine's raw copy; no usable page: Autumn 2012, Winter 2026, Autumn 2026).
 * 42 show keys no archived page covers come from the previous scrape (same rules).
 * Regenerate with:
 *   node --import ./scripts/shiru-node-hooks.mjs --experimental-default-type=module scripts/scrape-fansubdb.mjs
 *
 * Owner rule (C2): green only ("released at least 1 episode"), no simulcasts, nothing crossed
 * out. A group struck through ("dropped after releasing something") is dropped for that show
 * unless every group for the show is struck, and placeholder names (Anonymous, Unknown, N/A)
 * are not groups.
 *
 * FANSUB_SHOWS maps a folded show title (`foldAlnum`) to the groups that subbed it, for the
 * targeted follow-up query. Written by the same run from the same rows as FANSUB_GROUPS, so
 * the two cannot disagree.
 *
 * 788 groups and 1572 shows across 65 season pages.
 */

import data from './fansubGroups.json' with { type: 'json' }

/** @type {ReadonlySet<string>} */
export const FANSUB_GROUPS = new Set(data.groups)

/** Show title → groups mapping. */
export const FANSUB_SHOWS = data.shows
