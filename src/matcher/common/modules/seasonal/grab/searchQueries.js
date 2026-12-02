/**
 * Grab search queries.
 * Live Nyaa path: baseline OR escalate, then hybrid cheap stems on miss.
 */
import { buildBaselineOrSearchSpecs, anchoredEpisodePhrases, chunkPhraseQueries } from './baselineOrSearch.js'
import { buildCheapSearchQueries } from './simpleSearchQueries.js'
import { withSearchReading } from './titleNormalize.js'
import { keyCatalogSeason, countedOnNumbers } from './benchmarkVerifier.js'

/**
 * Production-reachable Nyaa specs (same as cascade OR wave).
 * Pass `includeHybrid: true` or `wave: 'all'` to append miss-fallback cheap stems.
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} [settings]
 * @param {{ maxQueries?: number, wave?: 'cheap'|'all'|'or'|'hybrid', maxTitles?: number, includeHybrid?: boolean, modal?: boolean }} [opts]
 * @returns {Array<{ q: string, role: string, label?: string, episode?: number, wave?: string }>}
 */
export function buildSearchQueries (target, settings, opts = {}) {
  // The search texts keep the title reading they were recorded with (titleNormalize.js `withSearchReading`).
  return withSearchReading(() => searchQueriesOf(target, settings, opts))
}

/**
 * `buildSearchQueries`, inside the search reading: the entry's own texts, then the texts of the season the catalogue files the key in,
 * for an entry read as a first season throughout (benchmarkVerifier.js `keyCatalogSeason`: ONE PIECE, read as season 1 while TVDB
 * files key 435 in season 13). The judge accepts `One Piece Season 13 - Impel Down [422-458]` for that key since the version of
 * 2026-11-13, but the search asked only the season-1 forms (`S01E435`), so the pack never reached the pool: 1,495 episodes of 6 entries
 * lost every season-named candidate that way (replay arms seasonfix-ctl / seasonfix-fix). The catalogue's season forms are asked
 * again BESIDE the entry's own, never instead of them; the one-text `cheap` wave stays the entry's own.
 * @param {any} target @param {any} settings @param {any} opts
 */
function searchQueriesOf (target, settings, opts) {
  const texts = seasonQueriesOf(target, settings, opts)
  if (opts.wave === 'cheap' || opts.wave === 'hybrid') return texts
  const seen = new Set(texts.map((s) => s.q))
  return [...texts, ...runningNumberQueries(target).filter((s) => !seen.has(s.q))]
}

/**
 * The run's own name with the key's running number, for a later season or part (`"pripara - 61"|"pripara 61"|"pripara S01E61"`
 * for `PriPara 2nd Season` key 23, 38 episodes before it). The entry's own texts state its own season (`pripara 2nd Season`, `pripara
 * S2`) with both numbers, and a group counting on from the first season names neither: of 327 episodes a later entry served nothing
 * for while the earlier entry held a download (read on the server, 2026-11-13), 229 never had that download among their candidates.
 * One text, the name pinned to the number (`anchoredEpisodePhrases`: a bare name and number floods), asked after the entry's own;
 * what it finds is judged like any candidate. None for an entry that continues no run or whose key has no counted-on number.
 * @param {any} target @returns {Array<{ q: string, role: string, wave: 'or', episode?: number }>}
 */
function runningNumberQueries (target) {
  const key = Number(target?.nextEpisode)
  const names = Array.isArray(target?.runNames) ? target.runNames.filter(Boolean) : []
  const numbers = [...new Set(countedOnNumbers(target))].filter((n) => Number.isInteger(n) && n > key)
  if (!names.length || !numbers.length || !(key > 0)) return []
  const q = chunkPhraseQueries(anchoredEpisodePhrases(names, numbers, 1))[0]
  return q ? [{ q, role: 'or_running_anchored', wave: 'or', episode: key }] : []
}

/** The entry's own texts, then its catalogue season's (see `searchQueriesOf`). @param {any} target @param {any} settings @param {any} opts */
function seasonQueriesOf (target, settings, opts) {
  const own = ownSeasonQueries(target, settings, opts)
  const season = Number(target?.mappedSeason)
  if (opts.wave === 'cheap' || !keyCatalogSeason(target, season)) return own
  const seen = new Set(own.map((s) => s.q))
  // The season's own titles and stems, as the target builder wrote them for that season (grabTarget.js `catalogSeasonSearch`).
  return [...own, ...ownSeasonQueries({ ...target, seasonHint: season, ...(target.catalogSeasonSearch || {}) }, settings, opts).filter((s) => s.q && !seen.has(s.q))]
}

/** The search texts of the season the target is read as (`seasonHint`). @param {any} target @param {any} settings @param {any} opts */
function ownSeasonQueries (target, settings, opts) {
  // Title count is bounded by query length inside buildBaselineOrQuery; callers only
  // pass maxTitles to deliberately narrow it.
  const orSpecs = buildBaselineOrSearchSpecs(target, {
    maxTitles: Number(opts.maxTitles) || undefined,
    includeAbsolute: true,
    modal: opts.modal === true
  })
  if (opts.wave === 'cheap') {
    return orSpecs.filter((s) => s.role === 'or_episode').slice(0, 1)
  }
  if (opts.wave === 'or') return orSpecs

  const wantHybrid = opts.includeHybrid === true || opts.wave === 'all' || opts.wave === 'hybrid'
  if (!wantHybrid) return orSpecs

  const hybridMax = Number(target.seasonHint) > 1 ? 3 : 2
  const hybrid = buildCheapSearchQueries(target, settings || {}, { maxQueries: hybridMax }).map((s) => ({
    ...s,
    role: `hybrid_${s.role}`,
    wave: 'hybrid'
  }))
  if (opts.wave === 'hybrid') return hybrid
  const seen = new Set(orSpecs.map((s) => s.q))
  return [...orSpecs, ...hybrid.filter((s) => s.q && !seen.has(s.q))]
}
