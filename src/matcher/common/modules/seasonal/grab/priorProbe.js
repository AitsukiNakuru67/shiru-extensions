/**
 * Miss-only prior-episode Nyaa probe: infer stem/group/numbering, never persist.
 */
import { parseReleaseTitle, applyIndexerMetadata } from '@/modules/anime/anitomyParse.js'
import { releaseMatchesTargetTitles, unaccountedDerivativeMarker, isLatinSearchable } from './titleNormalize.js'
import {
  applyEpisodeRules,
  inferEpisodeMapping,
  preferredSearchEpisode
} from './episodeMapping.js'
import { groupLadder } from './filters.js'
import { searchTargetOf } from './catalogAliases.js'
import Debug from 'debug'

const debug = Debug('ui:seasonal:priorProbe')

/**
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {string[]}
 */
export function buildPriorProbeQueries (target, settings) {
  const priorSeason = Number(target.nextEpisode) - 1
  if (!Number.isFinite(priorSeason) || priorSeason < 1) return []

  // A query never reads a catalog alias (`searchTargetOf`).
  const stem = (target.searchQueries?.length ? target.searchQueries : searchTargetOf(target).titles)
    .filter(isLatinSearchable)[0]
  if (!stem) return []

  const group = target.preferredGroup || settings.groups?.[0] || ''
  const priorAbs = Number(target.absoluteEpisodePrior)
  /** @type {number[]} */
  const eps = [priorSeason]
  if (Number.isFinite(priorAbs) && priorAbs > 0 && priorAbs !== priorSeason) eps.push(priorAbs)

  /** @type {string[]} */
  const out = []
  for (const ep of eps) {
    if (group) out.push(`${stem} ${String(ep).padStart(2, '0')} ${group}`)
    else out.push(`${stem} ${ep}`)
  }
  // One probe query max — prior inference is best-effort, not worth multi-hit fan-out
  return [...new Set(out)].slice(0, 1)
}

/**
 * @param {import('./types.js').NyaaItem[]} items
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {number} priorSeasonEp
 * @returns {Promise<null | {
 *   stem: string,
 *   group: string,
 *   episodeNumbering: import('./episodeMapping.js').EpisodeNumbering,
 *   episodeOffset?: number,
 *   sampleTitle: string
 * }>}
 */
export async function inferFromPriorItems (items, target, settings, priorSeasonEp) {
  const ladder = groupLadder(target, settings)
    .map((g) => (g == null ? '' : String(g).toLowerCase()))
    .filter(Boolean)

  /** @type {Array<{ score: number, stem: string, group: string, episodeNumbering: any, episodeOffset?: number, sampleTitle: string }>} */
  const ranked = []

  for (const item of items || []) {
    let parsed
    try {
      parsed = applyIndexerMetadata(await parseReleaseTitle(item.title), item)
    } catch {
      continue
    }
    const animeTitle = String(parsed?.animeTitle || '').trim()
    if (!animeTitle || !isLatinSearchable(animeTitle)) continue
    if (!releaseMatchesTargetTitles(animeTitle, target.titles || [])) continue
    // A fan re-dub names the show and numbers its episodes the same way, so it passes the
    // gate above — and teaching the stem, group and numbering off "Hellsing Ultimate
    // Abridged" would then aim the real search at the wrong work. The modal is where a
    // re-dub is allowed to be useful; nothing should be *learned* from one.
    if (unaccountedDerivativeMarker(item.title || animeTitle, target.titles || [])) continue

    const group = String(parsed?.releaseGroup || '').trim()
    const parsedEp = Number(parsed?.episodeNumber)
    if (!Number.isFinite(parsedEp)) continue

    const absPrior = Number(target.absoluteEpisodePrior)
    const mapping = inferEpisodeMapping({
      seasonEpisode: priorSeasonEp,
      parsedEpisode: parsedEp,
      absoluteEpisode: Number.isFinite(absPrior) ? absPrior : null
    })

    let score = 1
    if (group && ladder.includes(group.toLowerCase())) {
      score += 10 - Math.min(9, ladder.indexOf(group.toLowerCase()))
    }
    if (item.trusted) score += 2
    if (mapping.episodeNumbering !== 'seasonal') score += 1

    ranked.push({
      score,
      stem: animeTitle,
      group,
      episodeNumbering: mapping.episodeNumbering,
      episodeOffset: mapping.episodeOffset,
      sampleTitle: item.title
    })
  }

  ranked.sort((a, b) => b.score - a.score)
  const best = ranked[0]
  if (!best) return null
  return {
    stem: best.stem,
    group: best.group,
    episodeNumbering: best.episodeNumbering,
    episodeOffset: best.episodeOffset,
    sampleTitle: best.sampleTitle
  }
}

/**
 * Run at most one prior-ep probe + rebuild target for a current-episode retry.
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{
 *   searchNyaa: (q: string) => Promise<{ ok?: boolean, items?: import('./types.js').NyaaItem[] }>,
 *   sleep?: (ms: number) => Promise<void>,
 *   searchGapMs?: number
 * }} deps
 * @returns {Promise<{
 *   ok: boolean,
 *   target?: import('./types.js').GrabTarget,
 *   inferred?: {
 *     stem: string,
 *     group: string,
 *     episodeNumbering: import('./episodeMapping.js').EpisodeNumbering,
 *     episodeOffset?: number,
 *     sampleTitle: string
 *   },
 *   probeQueries?: string[],
 *   reason?: string
 * }>}
 */
export async function tryPriorEpisodeProbe (target, settings, deps) {
  const priorSeason = Number(target.nextEpisode) - 1
  if (!Number.isFinite(priorSeason) || priorSeason < 1) {
    return { ok: false, reason: 'no_prior_episode' }
  }

  const probeQueries = buildPriorProbeQueries(target, settings)
  if (!probeQueries.length) return { ok: false, reason: 'no_probe_query' }

  /** @type {import('./types.js').NyaaItem[]} */
  let items = []
  const gap = deps.searchGapMs ?? 450
  for (const q of probeQueries) {
    try {
      const res = await deps.searchNyaa(q)
      if (res?.ok && res.items?.length) {
        items = [...items, ...res.items]
        break
      }
    } catch (e) {
      debug('probe search failed', q, e)
    }
    if (deps.sleep) await deps.sleep(gap)
  }

  if (!items.length) return { ok: false, reason: 'probe_no_result', probeQueries }

  const inferred = await inferFromPriorItems(items, target, settings, priorSeason)
  if (!inferred) return { ok: false, reason: 'probe_no_infer', probeQueries }

  // Map inferred numbering onto current episode absolute if needed
  let absoluteEpisode = target.absoluteEpisode
  if (inferred.episodeNumbering === 'absolute') {
    // Prefer known absolute for current ep; else derive from prior absolute + 1
    if (!(Number(absoluteEpisode) > 0) && Number(target.absoluteEpisodePrior) > 0) {
      absoluteEpisode = Number(target.absoluteEpisodePrior) + 1
    }
  }

  let next = applyEpisodeRules(
    { ...target, absoluteEpisode: absoluteEpisode ?? target.absoluteEpisode },
    {
      titleStem: inferred.stem,
      preferredGroup: inferred.group || target.preferredGroup,
      episodeNumbering: inferred.episodeNumbering,
      episodeOffset: inferred.episodeOffset
    }
  )

  // Sanity: preferred search ep for current target should be computable
  if (!preferredSearchEpisode(next)) {
    return { ok: false, reason: 'probe_bad_mapping', probeQueries, inferred }
  }

  debug('inferred from prior', target.anilistId, inferred)
  return { ok: true, target: next, inferred, probeQueries }
}

