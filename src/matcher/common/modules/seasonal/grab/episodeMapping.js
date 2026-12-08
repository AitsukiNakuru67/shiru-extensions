/**
 * Season-relative vs absolute / offset episode numbers for Nyaa AutoGrab.
 */
import {
  declaredSeasonFromMediaTitle,
  foldAlnum,
  installmentNumberFromTitles,
  partSplitFromTitles,
  releaseEpisodeSpan,
  releaseSeasonSpan,
  seasonHintFromTrailingDigit,
  seasonTokenFromReleaseTitle,
  stripSeasonWords,
  titleNumeralIsShowName,
  tvSlotEpisodeFromTitles
} from './titleNormalize.js'
import { episodesFromFileName } from '../../anime/episodeFromName.js'
import { isVideoFilePath } from '../../anime/videoFiles.js'
// The benchmark's target builder adds a target's catalog aliases through this namespace: the gate lifts `buildTarget` into a module
// whose only imports are a fixed list, and this module is one of them (`EPISODE_MAPPING.addCatalogAliases`).
export { addCatalogAliases } from './catalogAliases.js'

/**
 * @typedef {'seasonal' | 'absolute' | 'offset'} EpisodeNumbering
 */

/**
 * @typedef {Object} PerShowEpisodeRules
 * @property {EpisodeNumbering} [episodeNumbering]
 * @property {number} [episodeOffset]
 */

/**
 * Absolute episode for a season-relative ep from ani.zip mappings.
 * @param {any} mappings
 * @param {number} seasonEpisode
 * @returns {number | null}
 */
export function absoluteFromMappings (mappings, seasonEpisode) {
  const ep = Number(seasonEpisode)
  if (!Number.isFinite(ep) || ep < 1 || driftedNumber(mappings, ep, absoluteNumberOf)) return null
  const row = mappings?.episodes?.[ep]
  return continuousAbsolute(row, Object.keys(mappings?.episodes || {}).filter((key) => /^\d+$/.test(key)).length)
}

/**
 * A row's absolute as groups count it. TVDB's first season numbers the run from its start, so an absolute running ahead of
 * it there by less than the entry's run (`run` keys) counts a special TVDB keeps out of the season (a prologue `00`, a recap
 * between the parts: `Tales of Zestiria the X - 15` is S01E15, absolute 16), and reads one number as two of the entry's
 * keys. No group's continuous number counts that special: the season's own number is the continuous one. (A whole earlier
 * series counted on, `D.Gray-man Hallow` at 104, names no other key.)
 */
function continuousAbsolute (row, run) {
  const absolute = absoluteNumberOf(row)
  const season = Number(row?.episodeNumber) > 0 && Number(row?.seasonNumber) === 1 ? Number(row.episodeNumber) : null
  return absolute != null && season != null && absolute > season && absolute - season < run ? season : absolute
}

/** The regular (numbered) rows of an ani.zip episode map, as [key, row] pairs. */
const numberedRows = (rows) => Object.entries(rows).filter(([key]) => /^\d+$/.test(key))
const absoluteNumberOf = (row) => Number(row?.absoluteEpisodeNumber) > 0 ? Number(row.absoluteEpisodeNumber) : null
const tvdbSlotOf = (row) => Number(row?.episodeNumber) > 0 ? [row?.seasonNumber, Number(row.episodeNumber)] : null

/**
 * Whether ani.zip's number for regular key `episode` (`read`: an absolute, or a TVDB season and episode) has left AniList's
 * count: it is one ani.zip gives an earlier key too (TVDB lumping two of AniList's episodes into one: a double premiere, a Netflix
 * part filed as one episode, two weekly episodes under one number), or it no longer keeps step with the first key numbered in
 * its season (`Nagatoro 2nd Attack`: keys 1 and 2 at absolute 13, so key 3's 14 is one behind; `Metal Fight Beyblade 4D`: a
 * number skipped before key 15). Such a number names no key and is no evidence.
 */
function driftedNumber (mappings, episode, read) {
  const rows = mappings?.episodes
  if (!rows || typeof rows !== 'object') return false
  const at = (key) => [].concat(read(rows[key]) ?? [])
  const own = at(episode)
  if (!own.length) return false
  const group = own.length > 1 ? String(own[0]) : ''
  const keys = Object.keys(rows).filter((key) => /^\d+$/.test(key) && at(key).length && (own.length > 1 ? String(at(key)[0]) : '') === group).map(Number)
  const first = Math.min(...keys)
  // Of the keys sharing a number, the lowest keeps it while it keeps step (the merged premiere's first half, the
  // finale before a merged recap); only the later sharers lose it.
  if (keys.some((key) => key < episode && at(key).at(-1) === own.at(-1))) return true
  // Where most keys share their number (broadcast slots each holding two or more of AniList's episodes: `NEET
  // Kunoichi`), a slot's lowest key keeps step with the slots before it, not with the keys; a lone merged pair
  // (a double premiere: streams keep AniList's numbers) leaves every later key's number one behind.
  const steps = broadcastSlots(keys.sort((a, b) => a - b).map((key) => at(key).at(-1)))
    ? new Set(keys.filter((key) => key < episode).map((key) => at(key).at(-1))).size
    : episode - first
  return own.at(-1) - at(first).at(-1) !== steps
}

/**
 * Whether numbers in key order count broadcast slots each holding two or more keys: most keys share their number, in two
 * or more slots, each slot the one after the last (`1, 1, 2, 2, 3, 3`). Numbers running backwards or skipping (`1, 2, 3,
 * 4, 2, 2`, `1, 2, 2, 2, 5`) are no such count.
 * @param {number[]} numbers
 */
function broadcastSlots (numbers) {
  const sharing = numbers.filter((n, i) => numbers.some((m, j) => i !== j && m === n))
  return sharing.length * 2 >= numbers.length && new Set(sharing).size >= 2 &&
    numbers.every((n, i) => !i || n - numbers[i - 1] === 0 || n - numbers[i - 1] === 1)
}

/**
 * True when AniList's chain makes the entry a first season: its relations are known and it follows no anime work at all, no prequel
 * of any format and no parent. Only direct edges are known here, and a chain often runs through a film or an OVA (`Initial D FOURTH
 * STAGE` after the `Third Stage` film, `Genshiken 2` after its OVA), so a non-serial prequel leaves the season to TVDB as before.
 * Unknown relations decide nothing. A work that began in a later year than the entry is no installment before it, whatever place its
 * story has: `ONE PIECE` (1999) is linked as the sequel of the ONA `MONSTERS` (2024), `Uchuu Kyoudai` (2012) of its film `#0` (2014).
 * With that edge counted, ONE PIECE kept TVDB's season 23 for its current keys, every episode search asked `one piece Season 23`, and
 * its releases (`[SubsPlease] One Piece - 1161`) were never found (build 275bddf2: keys 1161-1184 "wrong_episode", nothing ranked).
 * @param {any} media
 */
function anilistFirstInstallment (media) {
  const edges = media?.relations?.edges
  if (!Array.isArray(edges)) return false
  const startYear = (work) => Number(work?.startDate?.year) || Number(work?.seasonYear) || null
  const own = startYear(media)
  return !edges.some((edge) => ['PREQUEL', 'PARENT'].includes(edge?.relationType) &&
    (edge.node?.type == null || String(edge.node.type).toUpperCase() === 'ANIME') && !(own && startYear(edge.node) > own))
}

/**
 * Resolve the scene-facing season number for either search entry point.
 *
 * Ani.zip can count intervening specials and films as seasons. Title-declared seasons
 * therefore outrank its franchise counter; single-entry films are never seasons.
 *
 * @param {any} media
 * @param {any} mappings
 * @param {number} [episode]
 * @returns {number | null}
 */
export function resolveSeasonHint (media, mappings, episode) {
  const format = formatOf(media)
  const eps = Number(media?.episodes)
  if (format === 'MOVIE' || eps === 1) return null
  const fromMap = seasonHintFromMappings(mappings, episode)
  const romaji = media?.title?.romaji || media?.title?.english || ''
  const english = media?.title?.english || ''
  const declared =
    declaredSeasonFromMediaTitle(romaji) ||
    declaredSeasonFromMediaTitle(english) ||
    null
  if (declared) return declared
  // A title's closing roman numeral is a season only in capitals and within one of TVDB's season for the key:
  // `To Be Hero X` (TVDB's season 1), `Jashin-chan Dropkick X` (3), `Voltes V` and `Raise wa Tanin ga Ii` carry a name.
  const titleSeason = (title) => {
    const season = stripSeasonWords(title).season
    const roman = /\s(II|III|IV|V|VI|VII|VIII|IX|X)(?=\s*$|\s*[-–~[(])(?![-–]\p{L})/iu.exec(title)
    if (!season || !roman || stripSeasonWords(title.replace(roman[0], ' ')).season) return season
    // Nor where the numeral is the work's name (`titleNumeralIsShowName`: `Combattler V`, every form carrying it, no prequel).
    if (titleNumeralIsShowName(media, roman[1])) return null
    return roman[1] === roman[1].toUpperCase() && !(fromMap && season - fromMap > 1) ? season : null
  }
  const fromTitle = titleSeason(romaji) || titleSeason(english) || null
  if (fromTitle && fromTitle > 1 && (!fromMap || fromMap < fromTitle)) {
    return fromTitle
  }
  if (format === 'OVA' || format === 'ONA' || format === 'SPECIAL' || format === 'MUSIC') {
    if (fromTitle) return fromTitle
    return seasonHintFromTrailingDigit(media)
  }
  const edges = media?.relations?.edges || []
  const heads = new Set([romaji, english].map(foldAlnum).filter(Boolean))
  // ani.zip's season is TVDB's split of the franchise, not AniList's. A direct serial sequel of the same name that AniList titles as a
  // season at or below that number contradicts it: a 175-episode first run that TVDB cuts into seasons 1-4 is not "Season 2" when its
  // sequel is the entry called `<Name> Season 2`.
  const mapContradicted = fromMap > 1 && edges.some((edge) => edge?.relationType === 'SEQUEL' && serialFormat(edge.node) &&
    [edge.node?.title?.romaji, edge.node?.title?.english, ...(edge.node?.synonyms || [])].some((title) => {
      const season = declaredSeasonFromMediaTitle(title || '') || stripSeasonWords(title || '').season
      return season > 0 && season <= fromMap && heads.has(foldAlnum(stripSeasonWords(title).body))
    }))
  // AniList's season where TVDB's differs (owner spec E4): a run TVDB cuts into seasons (its first key TVDB's season 1, a later key
  // season N) is season 1 throughout when the entry follows no anime work in AniList's chain. TVDB's number stays the target's
  // `mappedSeason`. An entry TVDB files under a later season from its first key on (a spin-off or a sequel AniList links only as a
  // side story: `Saint Beast` (2007), `Danganronpa 3`) keeps TVDB's season: groups number those by it, and the replay
  // (season-ctl-7fa8ddbd vs season-dbfb5e7b) refused `[izu] Saint Beast ... Season 02` under AniList's 1.
  if (fromMap && !mapContradicted) {
    return fromMap > 1 && seasonHintFromMappings(mappings, 1) === 1 && anilistFirstInstallment(media) ? 1 : fromMap
  }
  if (fromTitle) return fromTitle
  const trailing = seasonHintFromTrailingDigit(media)
  if (trailing) return trailing
  // A direct, explicitly numbered Season 2 of the same title establishes the base TV
  // season. Mere absence of a number does not: named later arcs must stay unresolved.
  if (!['TV', 'TV_SHORT'].includes(format) ||
      edges.some((edge) => ['PREQUEL', 'PARENT'].includes(edge?.relationType) &&
        !['OVA', 'SPECIAL', 'MUSIC'].includes(formatOf(edge?.node))) ||
      partSplitFromTitles([romaji, english]) > 1) return null
  const numberedSequel = edges.some((edge) => edge?.relationType === 'SEQUEL' && serialFormat(edge.node) &&
    [edge.node?.title?.romaji, edge.node?.title?.english].some((title) =>
      (declaredSeasonFromMediaTitle(title || '') || stripSeasonWords(title || '').season) === 2 &&
      heads.has(foldAlnum(stripSeasonWords(title).body))
    ))
  if (numberedSequel) return 1
  // An explicitly recorded adaptation root is different from missing metadata. Finished TV adaptations with source material, a
  // same-franchise sequel/alternate adaptation, and no predecessor form their own first run. This also covers named sequels such as
  // Tokyo Ghoul Root A and alternate adaptations such as FMAB. Do not infer anything from absent/empty relations, an unnamed later arc
  // with a predecessor, extras, or a source-less standalone title.
  const hasSource = edges.some((edge) => edge?.relationType === 'SOURCE' &&
    ['MANGA', 'NOVEL', 'ONE_SHOT'].includes(formatOf(edge?.node)))
  const relatedAdaptation = edges.some((edge) => ['SEQUEL', 'ALTERNATIVE'].includes(edge?.relationType) &&
    serialFormat(edge?.node) && [edge.node?.title?.romaji, edge.node?.title?.english].some((title) => {
      const key = foldAlnum(stripSeasonWords(title || '').body)
      return key.length >= 8 && [...heads].some((head) => head.length >= 8 &&
        (key.startsWith(head) || head.startsWith(key)))
    }))
  return (media?.mediaStatus || media?.status) === 'FINISHED' && eps > 1 && hasSource && relatedAdaptation ? 1 : null
}

/**
 * The immediate anime parent of a one-entry extra, if AniList gives one unambiguous parent.
 *
 * An OVA's own title often omits the TV season it belongs to (`One Punch Man OVA`), while a
 * release names that season explicitly (`One Punch Man Season 2 + OVA`). The parent is the
 * authoritative association; a franchise head or a guessed trailing number is not.
 *
 * @param {any} media
 * @returns {any | null}
 */
export function extrasParentMedia (media) {
  const format = formatOf(media)
  if (!['OVA', 'ONA', 'SPECIAL'].includes(format)) return null
  const parents = (media?.relations?.edges || [])
    .filter((edge) => edge?.relationType === 'PARENT')
    .map((edge) => edge?.node)
    .filter((node) => {
      if (!node?.id) return false
      // Older cached AniList objects omit `type`; their format is still enough to exclude
      // a novel/manga source relation. Never infer a season from a non-anime parent.
      return node.type === 'ANIME' || ['TV', 'TV_SHORT', 'ONA', 'OVA', 'SPECIAL'].includes(formatOf(node))
    })
  const unique = new Map(parents.map((node) => [Number(node.id), node]))
  return unique.size === 1 ? [...unique.values()][0] : null
}

/**
 * Season associated with a one-entry OVA/ONA/SPECIAL through its AniList parent.
 *
 * This is intentionally `null` when the parent mapping cannot establish a season. A guessed
 * "season 1" would recreate the exact cross-season error this hint prevents; callers retain
 * the normal conservative resolver behaviour in that case.
 *
 * @param {any} media
 * @param {any} parentMappings
 * @returns {number | null}
 */
export function resolveExtrasParentSeasonHint (media, parentMappings) {
  const parent = extrasParentMedia(media)
  if (!parent) return null
  const season = resolveSeasonHint(parent, parentMappings, 1)
  return Number.isFinite(season) && season > 0 ? season : null
}

const STREAMED_SERIAL = new Set(['TV', 'ONA'])
const SHORT_STREAMED_SERIAL = new Set(['ONA', 'TV_SHORT'])
/**
 * The PREQUEL edges of `node` a prior-part walk (`sumPrequelEpisodes`) of an entry of `format` may follow: those of the entry's own
 * format, and where the node has none, for a TV or streamed (ONA) entry, its TV and ONA prequels (`Baki (2018)`, an ONA after the TV
 * series), or for an ONA/TV_SHORT short-form continuation, its ONA/TV_SHORT prequels (`Yoru wa Neko to Issho Season 2`, an ONA after
 * a TV_SHORT first season; guarded by the count-comparability check in `sumPrequelEpisodes`). The benchmark probe freezes the nodes
 * these reach for the report, which replays the walk over them.
 * @param {any} node
 * @param {string} format
 */
export function prequelWalkEdges (node, format) {
  const prequels = (node?.relations?.edges || []).filter((e) => e?.relationType === 'PREQUEL')
  const own = prequels.filter((e) => String(e?.node?.format || '') === format)
  if (own.length) return own
  if (format === 'ONA') return prequels.filter((e) => STREAMED_SERIAL.has(String(e?.node?.format || '')) || String(e?.node?.format || '') === 'TV_SHORT')
  if (format === 'TV') return prequels.filter((e) => STREAMED_SERIAL.has(String(e?.node?.format || '')))
  if (format === 'TV_SHORT') return prequels.filter((e) => SHORT_STREAMED_SERIAL.has(String(e?.node?.format || '')))
  return own
}
// Where a title's own sub-series name ends: the first stage / part / season / cour marker, a Roman numeral, an ordinal, a closing number.
const SUB_SERIES_MARK = new RegExp([
  String.raw`\b\d+(?:st|nd|rd|th)\b`,
  String.raw`\b(?:season|part|cour|stage|series|chapter|act)\s*\d+\b`,
  String.raw`\b(?:second|third|fourth|fifth|final)\s+(?:season|part|cour|stage)\b`,
  String.raw`\b(?:ii|iii|iv|vi|vii|viii)\b`,
  String.raw`\s\d{1,2}$`
].join('|'), 'i')
/** A title's sub-series name, folded: `JoJo no Kimyou na Bouken: Steel Ball Run - 2nd & 3rd STAGE` -> `jojo no kimyou na bouken steel ball run`. */
export function subSeriesStem (title) {
  // R453-3: Strip stacked markers (`Oshiri Tantei 7 Part 2` -> `oshiri tantei 7` -> `oshiri tantei`)
  // so `subSeriesPriorEpisodes` walks cleanly across split-cour intermediate seasons.
  let text = String(title || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  for (let pass = 0; pass < 3; pass++) {
    const mark = SUB_SERIES_MARK.exec(text)
    if (!mark) break
    const next = text.slice(0, mark.index).trim()
    if (!next || next === text) break
    text = next
  }
  return text
}

/**
 * The name of the run an entry continues, as its own titles spell it before their stage, part, season or cour marker
 * (`subSeriesStem`: `pripara` of `PriPara 2nd Season`, `cang lan jue` of `Cang Lan Jue Part 2`, `jojo no kimyou na bouken steel ball
 * run` of `... Steel Ball Run - 2nd & 3rd STAGE`). A group that numbers a later season on from the first names its releases so
 * (`PriPara - 61` for `PriPara 2nd Season` key 23; `Steel Ball Run - 08`), which none of the later entry's own texts ask for.
 * @param {any} media @returns {string[] | null} the romaji and the English name's stems
 */
export function runNames (media) {
  const out = []
  for (const raw of [media?.title?.romaji, media?.title?.english]) {
    const stem = subSeriesStem(raw)
    if (stem.length >= 3) out.push(stem)
    const dm = /^(.+?)\s+[-–—]\s+.+$/.exec(String(raw || '').trim())
    if (dm) {
      const head = subSeriesStem(dm[1])
      if (head.length >= 12 && head !== stem) out.push(head)
    }
  }
  return out.length ? [...new Set(out)] : null
}

/**
 * The episode count of the earlier entries of the entry's NEAREST SUB-SERIES: its one serial PREQUEL, and that one's, as long as each
 * is titled by the entry's own sub-series name (`subSeriesStem` of the romaji titles) and its count is known. `JoJo no Kimyou na
 * Bouken: Steel Ball Run - 2nd & 3rd STAGE` after `... - 1st STAGE` (1 episode): 1, where AniList's whole chain before it runs to 191
 * (every JoJo series). A group numbers such a show on within its own name (`Steel Ball Run - 08` is the 2nd & 3rd STAGE's key 7), not
 * through the franchise. Null when the entry has no such prequel, two of them, or one whose count is unknown.
 * @param {any} media @param {{ resolveMedia?: (id: number) => any }} [opts]
 * @returns {number | null}
 */
export function subSeriesPriorEpisodes (media, opts = {}) {
  const resolveMedia = typeof opts.resolveMedia === 'function' ? opts.resolveMedia : null
  const format = String(media?.format || '')
  const ownRaw = String(media?.title?.romaji || media?.title?.english || '').trim()
  const own = subSeriesStem(ownRaw)
  if (!format || !own || !Array.isArray(media?.relations?.edges)) return null
  let sum = 0
  let current = media
  const seen = new Set([Number(media?.id)])
  for (let depth = 0; depth < 40; depth++) {
    const edges = prequelWalkEdges(current, format)
    if (edges.length !== 1) break
    const node = edges[0].node
    const count = Number(node?.episodes)
    if (seen.has(Number(node?.id)) || subSeriesStem(node?.title?.romaji || node?.title?.english) !== own) break
    if (!(count > 0)) return null
    seen.add(Number(node.id))
    sum += count
    current = resolveMedia ? resolveMedia(Number(node.id)) : null
    if (!Array.isArray(current?.relations?.edges)) break
  }
  if (sum > 0) return sum
  // R470-1: Subtitled multi-cour sub-series sharing a `>=12`-char pre-dash sub-series head
  // (`BLEACH: Sennen Kessen-hen - Kashin-tan` -> `- Soukoku-tan` -> `- Ketsubetsu-tan` -> `BLEACH: Sennen Kessen-hen`),
  // anchored by reaching a root prequel whose full `subSeriesStem` equals that dash head (stopping before `#269 BLEACH`).
  const dashM = /^(.+?)\s+[-–—]\s+.+$/.exec(ownRaw)
  const ownDash = dashM ? subSeriesStem(dashM[1]) : ''
  if (ownDash.length >= 12 && ownDash !== own) {
    const dashOf = (t) => {
      const s = String(t || '').trim()
      const m = /^(.+?)\s+[-–—]\s+.+$/.exec(s)
      return m ? subSeriesStem(m[1]) : subSeriesStem(s)
    }
    let dSum = 0
    let dCur = media
    let reachedRoot = false
    const dSeen = new Set([Number(media?.id)])
    for (let depth = 0; depth < 40; depth++) {
      const edges = prequelWalkEdges(dCur, format)
      if (edges.length !== 1) break
      const node = edges[0].node
      const nodeRaw = String(node?.title?.romaji || node?.title?.english || '').trim()
      const count = Number(node?.episodes)
      if (dSeen.has(Number(node?.id)) || dashOf(nodeRaw) !== ownDash) break
      if (!(count > 0)) return null
      dSeen.add(Number(node.id))
      dSum += count
      if (subSeriesStem(nodeRaw) === ownDash) reachedRoot = true
      dCur = resolveMedia ? resolveMedia(Number(node.id)) : null
      if (!Array.isArray(dCur?.relations?.edges)) break
    }
    if (dSum > 0 && reachedRoot) return dSum
  }
  return null
}

/**
 * Sum same-format PREQUEL episode counts by walking the relation chain.
 *
 * One hop is what a bare relations edge gives; Part 3+ needs every earlier cour's
 * length, so the caller may supply `resolveMedia` to load each prequel's own edges.
 * `complete` is true only when the walk reaches a node with no further same-format
 * prequel (the franchise root) or stops on an unambiguous one-hop sibling set.
 *
 * @param {any} media
 * @param {{ resolveMedia?: (id: number) => any }} [opts]
 * @returns {{ episodes: number | null, complete: boolean, depth: number }}
 */
export function sumPrequelEpisodes (media, opts = {}) {
  const resolveMedia = typeof opts.resolveMedia === 'function' ? opts.resolveMedia : null
  const format = String(media?.format || '')
  if (!format) return { episodes: null, complete: false, depth: 0 }

  let sum = 0
  let depth = 0
  let current = media
  const seen = opts._seen instanceof Set ? new Set(opts._seen) : new Set()

  while (current) {
    if (!Array.isArray(current?.relations?.edges)) {
      return { episodes: depth > 0 ? sum : null, complete: false, depth }
    }
    const id = Number(current.id)
    if (Number.isFinite(id)) {
      if (seen.has(id)) return { episodes: null, complete: false, depth }
      seen.add(id)
    }

    // A TV series and a streamed one count on as one serial chain (`Kanojo, Okarishimasu 4th Season`, an ONA after three TV
    // seasons): the other of the two is followed where no prequel of the walk's own format is, a season at least half the
    // entry's own count (no one-episode prologue).
    const edges = prequelWalkEdges(current, format).filter((e) => String(e?.node?.format || '') === format ||
      (Number(media?.episodes) > 0 && Number(e?.node?.episodes) * 2 >= Number(media.episodes)))
    if (edges.length === 0) {
      return depth > 0
        ? { episodes: sum, complete: true, depth }
        : { episodes: null, complete: false, depth: 0 }
    }

    // R484-1: Convergent ALTERNATIVE prequel fork (e.g. original S1+Prologue 17+4=21 vs its 21-ep Remaster):
    // if 2 branches both walk completely to the exact same total episode sum and are linked by ALTERNATIVE,
    // their episode count is unambiguous.
    if (edges.length === 2 && resolveMedia) {
      const walkBranch = (edge) => {
        const eps0 = Number(edge?.node?.episodes)
        const nid = Number(edge?.node?.id)
        if (!(eps0 > 0) || !Number.isFinite(nid) || seen.has(nid)) return null
        const node = resolveMedia(nid)
        if (!node) return null
        const branchIds = new Set([nid])
        const altIds = new Set(
          (node?.relations?.edges || [])
            .filter((r) => r?.relationType === 'ALTERNATIVE')
            .map((r) => Number(r?.node?.id))
            .filter(Number.isFinite)
        )
        const sub = sumPrequelEpisodes(node, { ...opts, _seen: new Set(seen) })
        if (sub.episodes == null) {
          const subEdges = prequelWalkEdges(node, format).filter((e) => String(e?.node?.format || '') === format ||
            (Number(media?.episodes) > 0 && Number(e?.node?.episodes) * 2 >= Number(media.episodes)))
          if (subEdges.length !== 0) return null
          return { total: eps0, depth: 1, branchIds, altIds }
        }
        if (!sub.complete) return null
        let cur = node
        const walkSeen = new Set([nid])
        for (let step = 0; step < 12 && cur; step++) {
          const se = prequelWalkEdges(cur, format).filter((e) => String(e?.node?.format || '') === format ||
            (Number(media?.episodes) > 0 && Number(e?.node?.episodes) * 2 >= Number(media.episodes)))
          if (se.length !== 1) break
          const sid = Number(se[0]?.node?.id)
          if (!Number.isFinite(sid) || walkSeen.has(sid)) break
          walkSeen.add(sid)
          branchIds.add(sid)
          const sn = resolveMedia(sid)
          if (!sn) break
          for (const r of (sn?.relations?.edges || [])) {
            if (r?.relationType === 'ALTERNATIVE' && Number.isFinite(Number(r?.node?.id))) altIds.add(Number(r.node.id))
          }
          cur = sn
        }
        return { total: eps0 + sub.episodes, depth: 1 + sub.depth, branchIds, altIds }
      }
      const b0 = walkBranch(edges[0])
      const b1 = walkBranch(edges[1])
      if (b0 && b1 && b0.total === b1.total &&
          ([...b0.altIds].some((aid) => b1.branchIds.has(aid)) || [...b1.altIds].some((aid) => b0.branchIds.has(aid)))) {
        return { episodes: sum + b0.total, complete: true, depth: depth + Math.max(b0.depth, b1.depth) }
      }
    }

    // Equal durations do not disambiguate two different prequels.
    if (edges.length !== 1) return { episodes: null, complete: false, depth }
    const counts = new Set(
      edges.map((e) => Number(e?.node?.episodes)).filter((n) => Number.isFinite(n) && n > 0)
    )
    if (counts.size !== 1) {
      return depth > 0
        ? { episodes: sum, complete: false, depth }
        : { episodes: null, complete: false, depth: 0 }
    }

    const eps = [...counts][0]
    sum += eps
    depth++

    const nextId = Number(edges[0]?.node?.id)
    if (!resolveMedia || !Number.isFinite(nextId)) {
      return { episodes: sum, complete: false, depth }
    }
    const next = resolveMedia(nextId)
    if (!next) {
      return { episodes: sum, complete: false, depth }
    }
    current = next
  }

  return { episodes: depth > 0 ? sum : null, complete: false, depth }
}

/**
 * Prequel episode total for cour/season absolute offset.
 *
 * Part 3+ refuses a partial chain: one prequel length undercounts (SHIBUYA Part 3
 * with only Part 2's 12 → abs 13, which is Part 1's last episode). Part 2 and
 * unnamed later arcs accept the best figure the walk produced.
 *
 * @param {any} media
 * @param {{ resolveMedia?: (id: number) => any, titles?: string[] }} [opts]
 * @returns {{ priorPartEpisodes: number | null, priorChainComplete: boolean }}
 */
export function priorPartOffset (media, opts = {}) {
  const walked = sumPrequelEpisodes(media, opts)
  if (walked.episodes == null) {
    return { priorPartEpisodes: null, priorChainComplete: false }
  }
  const part = partSplitFromTitles(opts.titles || [])
  if (Number.isFinite(part) && part > 2 && !walked.complete) {
    return { priorPartEpisodes: null, priorChainComplete: false }
  }
  return {
    priorPartEpisodes: walked.episodes,
    priorChainComplete: walked.complete
  }
}

/**
 * Absolute / installment index for search + resolve.
 *
 * For TV / multi-ep entries, ani.zip absolute wins.
 *
 * For MOVIE / single-entry works, title installment (`Towa no Quon 3`, `Chapter 3`)
 * is authoritative. ani.zip often stamps a franchise-absolute that is not an
 * installment index (`Whisper of the Heart` → 10) — using that engages the
 * Movie-N gate and refuses every unlabeled Nyaa rip of a standalone film.
 *
 * @param {{
 *   mappings?: any,
 *   episode?: number,
 *   titles?: string[],
 *   format?: string,
 *   episodes?: number | null,
 *   priorPartEpisodes?: number | null,
 *   priorChainComplete?: boolean,
 *   seasonHint?: number | null
 * }} opts
 * @returns {number | null}
 */
export function resolveAbsoluteEpisodeForTarget (opts = {}) {
  const {
    mappings = null,
    episode = 1,
    titles = [],
    format = '',
    episodes = null,
    priorPartEpisodes = null,
    priorChainComplete = false,
    seasonHint = null
  } = opts
  const fmt = String(format || '').toUpperCase()
  const epCount = Number(episodes)
  // Unknown length (null/0) is not a film. Airing TV_SHORT Part 2 entries ship `episodes: null` and must take the cour-offset path —
  // treating them as movie-like made `Part 2` an installment index (abs=2) and refused continuous S01E13.
  const isMovieLike = fmt === 'MOVIE' || epCount === 1
  const fromMap = absoluteFromMappings(mappings, episode)
  if (!isMovieLike) {
    // Multi-ep OVA/ONA: ani.zip franchise absolutes (3x3 Eyes Seima Densetsu → 5) are not season-relative and poison the installment /
    // wrong_episode gates. Nothing downstream may guess in their place either — the point is that this entry's numbering is unknown,
    // not that it is something else (a number TVDB merges included).
    const stated = absoluteNumberOf(mappings?.episodes?.[episode])
    // A later season's borrowed record (laterSeasonMappings.js) is its first season's own rows, so the number a row states is the
    // running number across those seasons (Youkoso Japari Park 2 episode 1 = 25), not another work's: the guard below does not drop it.
    if (
      !mappings?.laterSeasonOf &&
      stated != null &&
      Number.isFinite(epCount) &&
      epCount > 1 &&
      stated > epCount &&
      (fmt === 'OVA' || fmt === 'ONA' || fmt === 'SPECIAL')
    ) {
      return null
    }
    if (fromMap != null) return fromMap
    // A number ani.zip lets drift (`absoluteFromMappings`) gives way to the chain count only where its list skips no
    // number: where it does, TVDB numbers segments (`New Panty & Stocking`: key 11 at 50, the next at 53), and a chain
    // count would read a segment's number as a key.
    const absolutes = Object.entries(mappings?.episodes || {}).filter(([key]) => /^\d+$/.test(key)).map(([, row]) => absoluteNumberOf(row))
    if (stated != null && absolutes.some((n, i) => i > 0 && n != null && absolutes[i - 1] != null && n - absolutes[i - 1] > 1)) return null
    // Continuous numbering uses preceding episode counts, never the current season's length. Season/cour 3+ requires the complete
    // chain: S2's length alone would point S3E01 back into an earlier season. Explicit mapping data above takes precedence.
    const part = partSplitFromTitles(titles || [])
    const season = Number(seasonHint)
    const prior = Number(priorPartEpisodes)
    const ep = Number(episode)
    const unnamedLaterArc =
      part == null &&
      !(Number.isFinite(season) && season >= 1) &&
      priorChainComplete &&
      Number.isFinite(prior) &&
      prior > 0
    const laterInstallment =
      part === 2 ||
      (Number.isFinite(part) && part > 2 && priorChainComplete) ||
      (season === 2 || (Number.isFinite(season) && season > 2 && priorChainComplete)) ||
      unnamedLaterArc
    if (laterInstallment && Number.isFinite(prior) && prior > 0 && Number.isFinite(ep) && ep >= 1) {
      return prior + ep
    }
    return null
  }

  const fromTitle = installmentNumberFromTitles(titles || [])
  if (fromTitle != null) return fromTitle
  if (fromMap != null && fromMap > 1) return null
  return fromMap
}

/**
 * Whether a target is known to hold more than one episode.
 *
 * Deliberately not `Number(latestAired) <= 1` inverted: both counts can be absent, and a
 * comparison against NaN answers "no" to every question asked of it. A target that has
 * not said how long it is reads as single here, which is the safe answer for the TV-slot
 * gates — they tighten what a single-entry work will accept.
 *
 * @param {{ latestAired?: number, episodes?: number | null }} target
 * @returns {boolean}
 */
export function isMultiEpisode (target) {
  return Number(target?.latestAired) > 1 || Number(target?.episodes) > 1
}

/**
 * TV-slot episode from SPECIAL/OVA synonyms (`Episode 14`), for search + resolve only.
 * Never folded into `absoluteEpisode` — that field also drives the film-installment gate.
 *
 * @param {{ titles?: string[], format?: string, episodes?: number | null }} opts
 * @returns {number | null}
 */
export function resolveTvSlotEpisodeForTarget (opts = {}) {
  const fmt = formatOf(opts)
  if (fmt !== 'SPECIAL' && fmt !== 'OVA' && fmt !== 'ONA') return null
  const epCount = Number(opts.episodes)
  if (Number.isFinite(epCount) && epCount > 1) return null
  return tvSlotEpisodeFromTitles(opts.titles || [])
}

/**
 * Where installment N sits inside a complete-run pack, in the pack's own numbering.
 *
 * A multi-episode film "Part" is its own AniList entry that restarts at episode 1, so
 * `nextEpisode` and `absoluteEpisode` both address the wrong thing when the release on
 * offer is the whole run: `Soukyuu no Fafner: Dead Aggressor - THE BEYOND Part 4` is 3
 * episodes numbered 1..3, while Erai's `The Beyond - 01 ~ 12` numbers those same three
 * files 10, 11 and 12. `absoluteEpisode` carries the *installment index* (4) for these
 * entries — see `resolveAbsoluteEpisodeForTarget` — not an episode number, so it cannot
 * be used to pick a file.
 *
 * The partition is only assumed when the pack itself corroborates it: a run starting at
 * 1 whose length divides evenly into installments of this size and is long enough to
 * reach this one. `01 ~ 12` with 3 episodes per part gives four parts and puts Part 4 at
 * 10..12. A pack that does not divide evenly is not an equal partition of this work, and
 * a short one does not reach this installment; both decline rather than guess.
 *
 * Restricted to MOVIE entries because that is the only shape where `absoluteEpisode`
 * holds an installment index. For everything else it is a real episode number, and
 * reading it as an index invents an offset: a TV Part 2 at absolute 13 against a
 * long-running `01 ~ 156` pack divides evenly and reaches "installment 13", which would
 * point at episodes 145-156 of something it has nothing to do with.
 *
 * @param {{ installment?: number | null, episodesPerInstallment?: number | null, span?: { lo: number, hi: number } | null, format?: string }} opts
 * @returns {{ lo: number, hi: number } | null}
 */
export function installmentAbsoluteRange ({ installment, episodesPerInstallment, span, format } = {}) {
  if (String(format || '').toUpperCase() !== 'MOVIE') return null
  const n = Number(installment)
  const per = Number(episodesPerInstallment)
  if (!Number.isFinite(n) || n < 2) return null
  if (!Number.isFinite(per) || per < 2) return null
  const lo = Number(span?.lo)
  const hi = Number(span?.hi)
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo !== 1 || hi <= 1) return null
  if (hi % per !== 0) return null
  if (hi / per < n) return null
  const start = (n - 1) * per + 1
  return { lo: start, hi: start + per - 1 }
}

const SERIAL_FORMATS = new Set(['TV', 'TV_SHORT', 'ONA'])
/** A work AniList files as a series (TV, TV short, ONA), not an extra or a film. */
/** A work's format word, upper-cased (`TV`, `MOVIE`; empty when it states none). */
export const formatOf = (work) => String(work?.format || '').toUpperCase()
export const serialFormat = (work) => SERIAL_FORMATS.has(formatOf(work))
/** The target's related works (`relatedTitles`), or none. */
export const relatedOf = (target) => target?.relatedTitles || []
/** A work's titles, or none. */
export const titlesOf = (work) => work?.titles || []
/** A direct serial prequel among the target's related works. */
export const serialPrequel = (relation) => relation?.relationType === 'PREQUEL' && serialFormat(relation)
export const serialSequel = (relation) => relation?.relationType === 'SEQUEL' && serialFormat(relation)
const MIN_CONTINUOUS_PREQUEL_EPISODES = 4
// The file oracle re-reads the same manifest once per candidate file; parse each path once.
const continuousPackPathReadings = new Map()

/**
 * The show title a file basename spells, folded to letters and digits: leading `[Group]`
 * tags dropped, then cut at the stated episode number, with a trailing `EP` / `Episode`
 * label removed. `[HorribleSubs] Tokyo Ghoul re - 01 [1080p]` reads `tokyoghoulre`.
 *
 * Neither a spaced dash nor a later bracket is a cut. Fansub names spell a colon as a
 * dash, so `Mahou Gakuen - Kiseki - 05` reads `mahougakuenkiseki` (the title
 * `Mahou Gakuen: Kiseki`), never its prefix `Mahou Gakuen`. A bracketed qualifier is often
 * all that separates a season from its prequel, so `Mahou Gakuen (2020) - 05` reads
 * `mahougakuen2020`, never the prequel's `mahougakuen`. The key is only ever compared for
 * equality, so a reading that keeps stray words (a tag before the episode number) fails
 * closed.
 *
 * @param {string} text
 * @param {number} [episode]
 */
function continuousPackTitleKey (text, episode) {
  return foldAlnum(continuousPackTitleStem(text, episode))
}

/**
 * @param {string} text
 * @param {number} [episode]
 */
function continuousPackTitleStem (text, episode) {
  let stem = String(text || '').replace(/^(?:\s*(?:\[[^\]]*\]|\([^)]*\)|【[^】]*】))+/, '')
  if (Number.isInteger(episode)) {
    const at = new RegExp(`(?:^|[\\s_.#-])(?:e(?:p(?:isode)?)?\\.?\\s*)?0*${episode}(?:v\\d+)?(?=$|[\\s_.\\[(-])`, 'i').exec(stem)
    if (at) stem = stem.slice(0, at.index)
  }
  return stem.replace(/[_.]+/g, ' ').replace(/(?:^|\s)(?:ep|episode)\.?\s*$/i, '').trim()
}

/**
 * Every title a release headline could be spelling: the stem cut before each later bracket
 * (`Show (2020) [BD]` names `Show`, `Show (2020)` and the whole line) and, within each of
 * those, every prefix that ends at a spaced dash (`Show - Batch` names `Show`;
 * `Base - Subtitle - Batch` names `Base: Subtitle`). Used only to refuse a mapping, so
 * reading too many titles fails closed.
 *
 * @param {string} text
 */
function continuousPackHeadlineKeys (text) {
  const stem = continuousPackTitleStem(text)
  const cuts = [...stem.matchAll(/[[(【]/g)].map(match => match.index)
  const keys = new Set()
  for (const cut of [...cuts, stem.length]) {
    const parts = stem.slice(0, cut).split(/\s+[-–~]\s+/)
    for (let end = 1; end <= parts.length; end++) {
      const key = foldAlnum(parts.slice(0, end).join(' '))
      if (key) keys.add(key)
    }
  }
  return [...keys]
}

/**
 * A title's folded key, plus the same title with its bracketed qualifiers removed:
 * releases of `Mahou Gakuen (2020)` often spell it `Mahou Gakuen`.
 *
 * @param {string} title
 */
function continuousPackTitleKeys (title) {
  const bare = title.replace(/\([^)]*\)|\[[^\]]*\]|【[^】]*】/g, ' ')
  return [foldAlnum(title), foldAlnum(bare)].filter(Boolean)
}

function continuousPackPathReading (name, statesSeason) {
  if (!isVideoFilePath(name)) return null
  let reading = continuousPackPathReadings.get(name)
  if (!reading) {
    const basename = name.replace(/\\/g, '/').split('/').at(-1) || ''
    const episodes = episodesFromFileName(name)
    reading = { episodes, season: episodes.length > 0 && statesSeason(basename),
      titleKey: episodes.length ? continuousPackTitleKey(basename.replace(/\.[a-z0-9]{2,4}$/i, ''), episodes[0]) : '' }
    if (continuousPackPathReadings.size >= 20000) continuousPackPathReadings.clear()
    continuousPackPathReadings.set(name, reading)
  }
  return reading.episodes.length ? reading : null
}

/**
 * A later season delivered inside a pack that numbers its direct prequel and itself as one
 * continuous run.
 *
 * `[HorribleSubs] Tokyo Ghoul Re (01-24)` holds `Tokyo Ghoul:re` (12 episodes) as files
 * 01-12 and `Tokyo Ghoul:re 2nd Season` as files 13-24. For the second season, file 01 is
 * its prequel's first episode and its own episode 1 is file 13. Nothing in either filename
 * says so; the file list and the relation record do, together:
 *
 * - the target has exactly one serial (TV/TV_SHORT/ONA) PREQUEL, and both its own and that
 *   prequel's episode counts are known (`P` and `N`, with `P` at least four);
 * - the pack's episode-numbered videos are exactly `1..P+N` — every number present, none
 *   past the end — so it is longer than the target alone could number locally;
 * - no headline or video basename states a season or season span. `Show S2 (01-24)` is a
 *   season-local run of a 24-episode season, not this shape;
 * - every numbered video basename spells one of the prequel's titles and none of the
 *   target's (`Tokyo Ghoul re - 13`), and no headline spells a target title. A target-only
 *   BD pack `Show - 01..16` whose 13-16 are numbered extras fits `1..P+N` for a four-episode
 *   prequel, but its files name the target, so its local numbers stand.
 *
 * A pack of only the later season numbered `01-12` never reaches `P+N` and is untouched.
 * ani.zip absolutes play no part: they count the whole franchise (`:re 2` episode 1 is 37,
 * not 13) and are unreliable even on first seasons.
 *
 * When the target has a serial SEQUEL of the prequel's length, or one of unknown length,
 * `1..P+N` equally reads as target + sequel. The result is then `ambiguous`: the numbering
 * settles nothing, and callers leave the files to their own title evidence.
 *
 * @param {{ format?: string, episodes?: number | null, nextEpisode?: number, relatedTitles?: Array<{ relationType?: string, format?: string, episodes?: number | null }> } | null | undefined} target
 * @param {string[]} paths Every path in the torrent, in manifest order.
 * @param {{ headlines?: string[] }} [opts] Release title and torrent name.
 * @returns {{ status: 'mapped' | 'ambiguous', prequelEpisodes: number, episodes: number, span: { lo: number, hi: number }, localEpisode: number, packEpisode: number } | null}
 */
export function prequelContinuousPackMapping (target, paths, opts = {}) {
  const format = formatOf(target)
  if (!SERIAL_FORMATS.has(format)) return null
  const episodes = Number(target?.episodes)
  const local = Number(target?.nextEpisode)
  if (!Number.isInteger(episodes) || episodes < 1) return null
  if (!Number.isInteger(local) || local < 1 || local > episodes) return null
  const related = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
  const prequels = related.filter(serialPrequel)
  if (prequels.length !== 1) return null
  const prequelEpisodes = Number(prequels[0].episodes)
  // A very short prequel is indistinguishable from a season's own bonus numbers: a
  // 12-episode season with BD extras 13-14 also spans `1..P+N` when P is 2.
  if (!Number.isInteger(prequelEpisodes) || prequelEpisodes < MIN_CONTINUOUS_PREQUEL_EPISODES) return null
  const hi = prequelEpisodes + episodes

  const headlines = (opts.headlines || []).map(value => String(value || '')).filter(Boolean)
  const statesSeason = (text) => seasonTokenFromReleaseTitle(text) != null || !!releaseSeasonSpan(text)
  if (headlines.some(statesSeason)) return null
  for (const headline of headlines) {
    const span = releaseEpisodeSpan(headline)
    if (span && (span.lo !== 1 || span.hi !== hi)) return null
  }

  const numbers = new Set()
  /** @type {string[]} */
  const fileTitleKeys = []
  for (const path of paths || []) {
    const reading = continuousPackPathReading(String(path || ''), statesSeason)
    if (!reading) continue
    if (reading.season) return null
    fileTitleKeys.push(reading.titleKey)
    for (const episode of reading.episodes) {
      if (episode > hi) return null
      numbers.add(episode)
    }
  }
  if (numbers.size !== hi) return null
  for (let episode = 1; episode <= hi; episode++) {
    if (!numbers.has(episode)) return null
  }

  // The numbers alone fit a target-only pack that numbers its own extras on (N+1..N+P) just as well. What separates the shapes is whose
  // title the files carry: the prequel's (`Tokyo Ghoul re - 13` for `:re 2`, whose prequel is `Tokyo Ghoul:re`), never one the target
  // owns. A title both entries share proves neither, and bare `01.mkv` files prove nothing: the folder name alone is how a target-only
  // pack is usually labelled too.
  //
  // A target title read without its bracketed qualifier is still the target's: when `Mahou Gakuen (2020)` follows `Mahou Gakuen`, files
  // named `Mahou Gakuen - 05` cannot say which entry they are, so the numbering is not re-read. Prequel titles keep their exact key
  // only; dropping a qualifier there would widen what counts as the prequel.
  const list = (value) => Array.isArray(value) ? value : []
  const strings = (titles) => titles.filter(title => typeof title === 'string')
  const targetKeys = new Set(strings([target?.title, ...list(target?.titles), ...list(target?.rawSearchTitles)])
    .flatMap(continuousPackTitleKeys))
  const prequelKeys = new Set(strings(list(prequels[0].titles)).map(title => foldAlnum(title)).filter(Boolean))
  if (headlines.some(headline => continuousPackHeadlineKeys(headline).some(key => targetKeys.has(key)))) return null
  if (!fileTitleKeys.length) return null
  if (!fileTitleKeys.every(key => prequelKeys.has(key) && !targetKeys.has(key))) return null

  const sequels = related.filter(serialSequel)
  const ambiguous = sequels.some(relation => {
    const count = Number(relation.episodes)
    return !Number.isInteger(count) || count < 1 || count === prequelEpisodes
  })
  return {
    status: ambiguous ? 'ambiguous' : 'mapped',
    prequelEpisodes,
    episodes,
    span: { lo: 1, hi },
    localEpisode: local,
    packEpisode: prequelEpisodes + local
  }
}

/**
 * Episode number used by the mapped TV season (often 13 for a cour whose AniList
 * entry restarts at 1).
 * @param {any} mappings
 * @param {number} seasonEpisode
 * @returns {number | null}
 */
export function mappedEpisodeFromMappings (mappings, seasonEpisode) {
  const ep = Number(seasonEpisode)
  if (!Number.isFinite(ep) || ep < 1) return null
  const at = (key) => mappings?.episodes?.[key]
  const row = at(ep)
  const next = at(ep + 1)
  const mapped = Number(row?.episodeNumber)
  if (driftedNumber(mappings, ep, tvdbSlotOf)) return null
  // A key TVDB splits into several episodes (`Pucca` key 13 = S01E37-E39, the next key at E40, no special
  // between) has no one TVDB number: its first names one segment, never the key.
  const season = Number(row?.seasonNumber)
  if (season >= 1 && Number(next?.seasonNumber) === season && Number(next?.episodeNumber) > mapped + 1 &&
    !Object.entries(mappings.episodes).some(([key, value]) => !/^\d+$/.test(key) && Number(value?.seasonNumber) === season &&
      Number(value?.episodeNumber) > mapped && Number(value?.episodeNumber) < Number(next.episodeNumber))) return null
  return Number.isFinite(mapped) && mapped > 0 ? mapped : null
}

/**
 * A renumbering of `episode` from ani.zip (`mappedEpisode`, `absoluteEpisode`,
 * `absoluteEpisodePrior`) that the target may carry as evidence for it, else null.
 *
 * Those numbers follow TVDB/AniDB episode lists, which merge or split episodes AniList does
 * not (a double-length premiere is one entry there and two here), so they drift by one for
 * the rest of the run. A drifted number inside this entry's own count names a *different*
 * episode of this very entry: taking it as evidence delivers episode N when N+1 was asked.
 * Only a number past the entry's own count (continuous numbering from earlier parts) cannot
 * mean anything else, and only on a later part: a first part (no serial prequel, and no later
 * season its title declares after a prequel extra: `Show season 2` whose only prequel is the OVA
 * between the seasons) has no earlier part to number on from. Films and one-episode entries keep theirs: there
 * the number is an installment index, not an episode.
 *
 * @param {number | null | undefined} number
 * @param {number} episode the season-relative episode the number was mapped from
 * @param {{ format?: string | null, episodes?: number | null, relations?: { edges?: any[] } }} media
 * @returns {number | null}
 */
export function ownEpisodeRenumbering (number, episode, media) {
  const n = Number(number)
  if (number == null || !Number.isFinite(n) || n < 1) return null
  const own = Number(media?.episodes)
  if (n === Number(episode) || formatOf(media) === 'MOVIE' || own === 1) return n
  if (!(n > (own > 0 ? own : Number(episode)))) return null
  const edges = media?.relations?.edges || []
  const serial = (edge) => serialFormat(edge?.node)
  // A first part has no earlier part to number on from: a number past its own count is TVDB counting the franchise's specials into its
  // absolute list (`Ai Tenchi Muyo! - 51-55` read as episodes 41-45), or, beside a serial sequel, the sequel's numbering.
  const prequels = edges.filter((edge) => edge?.relationType === 'PREQUEL')
  const laterSeason = prequels.length > 0 && [media?.title?.romaji, media?.title?.english]
    .some((title) => (declaredSeasonFromMediaTitle(title || '') || stripSeasonWords(title || '').season) > 1)
  return prequels.some(serial) || laterSeason ? n : null
}

const DAY_MS = 86400000
const JST_OFFSET_MS = 9 * 3600000

/**
 * When an ani.zip episode row first aired, as an ISO instant, or null. A row carries TVDB's
 * date (`airDate`, with `airDateUtc`) and AniDB's (`airdate`); they disagree whenever one files
 * a later channel, or the TV broadcast after the stream premiered (`Nozomanu Fushi no
 * Boukensha`: AniDB 2024-01-05, the stream; TVDB 2024-01-08). A calendar date is a Japanese
 * date: it starts at midnight JST, the evening before in UTC. The earliest of them all is
 * taken, so no source's later channel makes an episode look later than it first aired.
 *
 * @param {any} row
 * @returns {string | null}
 */
export function episodeRowAirDate (row) {
  const out = []
  const exact = Date.parse(String(row?.airDateUtc || ''))
  if (Number.isFinite(exact)) out.push(exact)
  for (const value of [row?.airDate, row?.airdate]) {
    const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim())
    if (date) out.push(Date.UTC(Number(date[1]), Number(date[2]) - 1, Number(date[3])) - JST_OFFSET_MS)
  }
  return out.length ? new Date(Math.min(...out)).toISOString() : null
}

/**
 * When an AniList entry premiered (its `startDate`, a Japanese date, at midnight JST), as an
 * ISO instant, or null unless year, month and day are all known.
 *
 * @param {{ startDate?: { year?: number | null, month?: number | null, day?: number | null } | null }} media
 * @returns {string | null}
 */
export function mediaStartAirDate (media) {
  const { year, month, day } = media?.startDate || {}
  if (!(Number(year) > 1900 && Number(month) >= 1 && Number(day) >= 1)) return null
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)) - JST_OFFSET_MS).toISOString()
}

/**
 * TVDB's (scene) numbering of `episode` when it runs behind AniList's because AniList counts an
 * episode TVDB files as a special (a prologue `Episode 0`, an intermission): ani.zip then maps
 * AniList episode k to `S01E(k-1)` (`Tales of Zestiria the X`, `High School DxD HERO`, `Fate/stay
 * night: Unlimited Blade Works`), and a group numbering by TVDB calls AniList's episode 12 `- 11`
 * and its episode 13 `- 12`. The prologue itself is TVDB's special, and TVDB's `- 01` is
 * AniList's episode 2.
 *
 * Two shifts count. `special`: a regular key up to this one (this one included) TVDB files as a
 * special (season 0); TVDB's season syntax then numbers by TVDB. `merge`: TVDB numbers broadcast
 * slots, most keys sharing one TVDB episode with another (every half-episode pair of `NEET
 * Kunoichi`, a week of daily shorts); there the streams may split a slot as AniList does or
 * number the slots as TVDB does, so neither reading of a number proves the episode by itself,
 * this key's own TVDB number included. A lone merged pair (a double premiere TVDB lumps
 * together) is no shift, nor is a TVDB season split (keys 13-24 as `S02E01-12`).
 *
 * `beyond`: AniList counts one episode past the mapping's last regular key (an `Episode 0` it
 * numbers among the regular ones: `Mushoku Tensei II` counts 13 where AniDB and TVDB count 12),
 * so its last number is no episode of TVDB's own and may be the sequel's first under TVDB's
 * season-continuous count (`S02E13`).
 *
 * `counted`: TVDB numbers one of AniDB's specials among the regular episodes at this key's AniList
 * number; `sameNumberAirDate` is that special's air date.
 *
 * @param {any} mappings ani.zip mappings
 * @param {number} episode the AniList (ani.zip key) episode
 * @returns {{ season: number, episode: number, sameNumberKey: number | null, sameNumberSeason: number | null, sameNumberAirDate: string | null, shift: 'special' | 'merge' | 'beyond' | 'counted' | 'drift' } | null}
 *   `season` / `episode`: the TVDB numbering of this key (season 0 for a key TVDB files as a
 *   special; for `beyond`, the number after the last key's); `sameNumberKey`: the later regular
 *   key TVDB numbers as this key's AniList number (`- 12` read by TVDB), with its TVDB season and
 *   its air date.
 */
export function sceneNumberingFromMappings (mappings, episode) {
  const rows = mappings?.episodes
  const k = Number(episode)
  if (!rows || typeof rows !== 'object' || !Number.isInteger(k) || k < 1) return null
  const row = rows[k]
  const regular = numberedRows(rows)
    .map(([key, value]) => ({ key: Number(key), season: Number(value?.seasonNumber), episode: Number(value?.episodeNumber), row: value }))
  const numbered = regular.filter((r) => Number.isInteger(r.season) && r.season >= 1 && Number.isInteger(r.episode) && r.episode >= 1)
  // A key TVDB numbers ahead of AniList within its season (segment numbering, `Robot Girls Z` keys at E1/E4/E7; a key TVDB
  // splits into several, `Pucca` key 26 at E76) whose slot `mappedEpisodeFromMappings` drops has no TVDB number a release
  // states for it, and its own AniList number is another key's segment: `drift`. So in a season TVDB numbers on from an
  // earlier entry (`Spider Riders` sequel keys from E27): its own number is that entry's. Not a key TVDB runs behind in a
  // season of its own (a double premiere lumped into one slot: streams keep AniList's numbers).
  // Only where TVDB's numbers run forwards with the keys: numbers running backwards are no numbering at all (below).
  const inSeason = numbered.filter((r) => r.season === Number(row?.seasonNumber)).sort((a, b) => a.key - b.key)
  const first = inSeason.every((r, i) => !i || r.episode >= inSeason[i - 1].episode) && inSeason[0]
  // Not where specials TVDB files in the season between them account for the lead (extras beside their episodes).
  const between = first ? Object.entries(rows).filter(([key, value]) => !/^\d+$/.test(key) && Number(value?.seasonNumber) === first.season &&
    Number(value?.episodeNumber) > first.episode && Number(value?.episodeNumber) < Number(row.episodeNumber)).length : 0
  if (first && (Number(row.episodeNumber) - first.episode - between > k - first.key || first.episode > first.key) && mappedEpisodeFromMappings(mappings, k) == null) {
    return { season: Number(row.seasonNumber), episode: Number(row.episodeNumber), sameNumberKey: null, sameNumberSeason: null, sameNumberAirDate: null, shift: 'drift' }
  }
  // TVDB numbers that run backwards within a season, or keys sharing a number that later keys jump past
  // (`1, 2, 2, 4, 3`, keys 10-12 all at E1), are no numbering at all: they say nothing of a release's. Not where
  // TVDB's slots, an unbroken run, each bundle three or more of AniList's episodes (a week of daily shorts,
  // `Onipan!`: 60 keys in weekly slots 1-12, whatever order ani.zip lists them in): releases number those slots.
  const numbers = new Map()
  for (const r of numbered) numbers.set(r.season, (numbers.get(r.season) || new Set()).add(r.episode))
  const bundles = [...numbers.values()].every((set) => Math.max(...set) - Math.min(...set) + 1 === set.size) &&
    regular.length >= 3 * [...numbers.values()].reduce((sum, set) => sum + set.size, 0)
  const bySeason = new Map()
  for (const r of bundles ? [] : [...numbered].sort((a, b) => a.key - b.key)) {
    const last = bySeason.get(r.season)
    if (last && (r.episode < last.episode || (r.episode > last.episode + 1 && last.shared))) return null
    bySeason.set(r.season, { episode: r.episode, shared: !!last && last.episode === r.episode })
  }
  if (!row) {
    const last = numbered.reduce((max, r) => (!max || r.key > max.key ? r : max), null)
    if (!last || last.key !== k - 1 || regular.some((r) => r.key >= k)) return null
    return { season: last.season, episode: last.episode + 1, sameNumberKey: null, sameNumberSeason: null, sameNumberAirDate: null, shift: 'beyond' }
  }
  const season = Number(row?.seasonNumber)
  const number = Number(row?.episodeNumber)
  if (!Number.isInteger(season) || season < 0 || !Number.isInteger(number) || number < 1) return null
  // A special (an AniDB `S#` key) TVDB counts among this season's regular episodes at this key's AniList number (`Outlaw Star`: S2 is
  // TVDB's S01E23, key 23 its S01E25): a group numbering by TVDB names that special `- 23`. Only where TVDB runs ahead of AniList by
  // exactly the specials it counts before this key (not extras TVDB files beside the episodes they came with).
  const specials = Object.entries(rows).filter(([key, value]) => !/^\d+$/.test(key) && Number(value?.seasonNumber) === season)
  const counted = season >= 1 && number > k && specials.filter(([, value]) => Number(value?.episodeNumber) < number).length === number - k &&
    specials.find(([, value]) => Number(value?.episodeNumber) === k)
  if (counted) {
    return { season, episode: number, sameNumberKey: null, sameNumberSeason: season, sameNumberAirDate: episodeRowAirDate(counted[1]), shift: 'counted' }
  }
  // TVDB counting broadcast slots that each hold several of AniList's episodes (half-episode pairs aired together, a week of daily
  // shorts: `NEET Kunoichi`, `Onipan!`): most keys share their TVDB number with another, and a release numbered by the slot names a
  // later key by any number. A lone merged pair (a double premiere TVDB lumps into one: `Tensei Shitara Ken Deshita`, `Ao no Hako`) is
  // a filing choice the streams do not follow; their numbers stay AniList's.
  const shared = numbered.filter((r) => numbered.some((o) => o.key !== r.key && o.season === r.season && o.episode === r.episode))
  const groups = new Set(shared.map((r) => `${r.season}|${r.episode}`))
  const slots = groups.size >= 2 && shared.length * 2 >= numbered.length
  // A regular season's number at the key is AniList's own; past it, a continuing count (a later
  // part), not a shift. A special's number is never a regular episode's (`S00E01` beside `S01E01`).
  if (season >= 1 && number >= k && !slots) return null
  const upTo = regular.filter((r) => r.key <= k)
  const special = upTo.some((r) => r.season === 0)
  const merge = !special && slots
  if (!special && !merge) return null
  const later = regular.filter((r) => r.key > k && Number.isInteger(r.season) && r.season >= 1).sort((a, b) => a.key - b.key)
  // The TVDB season a later key would carry this key's number in: this key's own, or for a key
  // TVDB files as a special, the season its regular episodes resume in.
  const laterSeason = season >= 1 ? season : later[0]?.season
  // A key of the same broadcast (aired the same day: the other half of this key's slot) is this key's slot, not a later one.
  const aired = Date.parse(episodeRowAirDate(row) || '')
  const sameBroadcast = (r) => Number.isFinite(aired) && Math.abs(Date.parse(episodeRowAirDate(r.row) || '') - aired) <= DAY_MS
  // Where AniList counts the prologue TVDB files as a special, every later key carries the number before it, aired
  // with it or not (`Saenai Heroine no Sodatekata`'s double finale).
  const prologue = prologueNumberedZero(mappings, null)
  const same = later.find((r) => r.season === laterSeason && r.episode === k && (prologue || !sameBroadcast(r)))
  // A key TVDB files as a special, or one TVDB numbers as AniList does (the first half of a
  // slot), matters only where a later key carries its number.
  if ((season === 0 || number >= k) && !same) return null
  return {
    season,
    episode: number,
    sameNumberKey: same ? same.key : null,
    sameNumberSeason: same ? same.season : null,
    sameNumberAirDate: same ? episodeRowAirDate(same.row) : null,
    shift: special ? 'special' : 'merge'
  }
}

/**
 * Whether the schedule date `at` (epoch seconds) of `key` is stale: some later key of the same entry is dated more than a day before it.
 * AniList's schedule answers only the episodes still to come, and the server keeps every date it once saw (`flushScheduleDates`: "nothing
 * known is dropped"), so a show moved to a faster schedule keeps the old future dates of the keys it has since aired: Da Xia Shou Mu Ren
 * (214974) key 16 dated 30 Dec beside key 17 dated 18 Nov refused its own `S01E16` of 12 Nov as out before it aired (p8-8-68, 2026-11-21).
 * @param {Record<string, number> | undefined} dates @param {number} key @param {number} at
 */
export function staleScheduleDate (dates, key, at) {
  if (!dates || typeof dates !== 'object') return false
  for (const [k, v] of Object.entries(dates)) {
    if (Number(k) > key && Number(v) > 0 && Number(v) < at - 86400) return true
  }
  return false
}

/**
 * The calendar facts a target carries for `episode` of `media`: when that episode aired
 * (ani.zip, moved earlier by a stream's lead over the broadcast: see below), when the episode after it aired (`followingAirDate`), when the entry premiered
 * (AniList), the TVDB season ani.zip files the episode under (`mappedSeason`, the season of
 * `mappedEpisode`), and its TVDB numbering when that runs behind AniList's
 * (`sceneNumberingFromMappings`), and the episode titles around it (`episodeTitleKeys`). A release
 * published clearly before the episode aired cannot be it; one published before the entry
 * premiered cannot be the entry.
 *
 * @param {any} media
 * @param {any} mappings
 * @param {number} episode
 * @returns {{ episodeAirDate: string | null, followingAirDate: string | null, startAirDate: string | null, mappedSeason: number | null, sceneNumbering: ReturnType<typeof sceneNumberingFromMappings>, episodeTitles: ReturnType<typeof episodeTitleKeys>, weeklyRelease: ReturnType<typeof weeklyReleaseFacts> }}
 */
export function targetCalendarFacts (media, mappings, episode, chain = null) {
  const at = (key) => mappings?.episodes?.[key]
  const row = at(episode)
  const next = Number.isInteger(Number(episode)) ? at(Number(episode) + 1) : null
  const startAirDate = mediaStartAirDate(media)
  // Where the catalogue dates no row of the episode, AniList's own schedule does (`media.scheduleDates`: the entry's episode number ->
  // epoch seconds, which the index attaches from its schedule-dates file; nothing else reads the field). A new show ani.zip has not
  // mapped yet carried no air date at all, so no reading could tell a release out the day its episode aired from one out before it
  // (LuluttoLilly Part 2, Chibi Godzilla Season 4, JoJo Steel Ball Run 2nd & 3rd STAGE, 2026-11-13). A fallback only: the catalogue's
  // date wins wherever it has one, and with a date in neither place the fact stays unknown.
  // A key dated later than a later key of the same entry is a stale date (`staleScheduleDate`): unknown, not a date.
  const scheduled = (key) => { const at = Number(media?.scheduleDates?.[key]); return Number.isInteger(Number(key)) && at > 0 && !staleScheduleDate(media?.scheduleDates, Number(key), at) ? new Date(at * 1000).toISOString() : null }
  const aired = (row ? episodeRowAirDate(row) : null) ?? scheduled(episode)
  // A stream running a broadcast week ahead of the channel ani.zip dates (AniList's premiere days before key 1's ani.zip date: `Jantama
  // Pong` streamed from 2 April, TVDB and AniDB date its first episode 8 April) runs ahead by as much on every episode: the episode
  // aired that much earlier than its row says. A lead beyond a week is a pre-premiere screening of the first episodes, not the stream's
  // schedule, and moves nothing.
  const first = at(1) ? Date.parse(episodeRowAirDate(at(1)) || '') : NaN
  const lead = Number.isFinite(first) && startAirDate ? first - Date.parse(startAirDate) : 0
  const episodeAirDate = aired && lead > AIRDATE_MARGIN_MS && lead <= STREAM_LEAD_MAX_MS
    ? new Date(Date.parse(aired) - lead).toISOString()
    : aired
  return {
    episodeAirDate,
    followingAirDate: (next ? episodeRowAirDate(next) : null) ?? (Number.isInteger(Number(episode)) ? scheduled(Number(episode) + 1) : null),
    startAirDate,
    mappedSeason: Number(row?.seasonNumber) > 0 ? Number(row.seasonNumber) : seasonCarriedForward(mappings, episode),
    sceneNumbering: sceneNumberingFromMappings(mappings, episode),
    episodeTitles: episodeTitleKeys(mappings, episode),
    weeklyRelease: weeklyReleaseFacts(mappings, episode, chain, media?.episodes)
  }
}

/**
 * What a weekly release of key `k` may state and until when it goes out (`weeklyAiringDoubt`): the
 * numbers no other regular key carries by any count (its key, ani.zip's absolute, TVDB's), and the end of its
 * window, a week after the key aired and before the next key did (an hour before a broadcast instant, a day before a
 * date). Null without an air date, or where TVDB and AniDB date the key or the next one more than a day and a half
 * apart (a schedule the sources do not agree on places no release).
 *
 * @param {any} mappings
 * @param {number} k
 * @param {number | null} [chain] AniList's chain count before the entry (`chainEpisodesOf`)
 * @param {number | null} [episodes] AniList's episode count of the entry
 * @returns {{ numbers: number[], until: string, later?: number[], earlier?: number[], counted?: Array<{ number: number, until: string, overAbsolute?: boolean }> } | null}
 */
export function weeklyReleaseFacts (mappings, k, chain = null, episodes = null) {
  const rows = mappings?.episodes || {}
  const regular = Object.keys(rows).filter((key) => /^\d+$/.test(key)).map((key) => ({ key: Number(key), row: rows[key] }))
  const own = regular.find((r) => r.key === Number(k))
  const next = regular.find((r) => r.key === Number(k) + 1)
  const aired = Date.parse(episodeRowAirDate(own?.row) || '')
  const agree = (row) => !row?.airDate || !row?.airdate || Math.abs(Date.parse(row.airDate) - Date.parse(row.airdate)) <= 1.5 * DAY_MS
  if (!own || !Number.isFinite(aired) || !agree(own.row) || !agree(next?.row)) return null
  // A key's counts: ani.zip's absolute as groups count it (`continuousAbsolute`) and TVDB's number, the key's own in a
  // regular season (`Moriarty - 15`, S01E15 for Part 2's key 4; `Show S2 - 23` for the second cour's key 11).
  const counts = (row, regularOnly = false) => [continuousAbsolute(row, regular.length),
    !regularOnly || Number(row?.seasonNumber) >= 1 ? Number(row?.episodeNumber) : null].filter((n) => n > 0)
  const holders = (n) => regular.filter((r) => r.key !== own.key && (r.key === n || counts(r.row).includes(n)))
  const numbers = [own.key, ...counts(own.row, true)].filter((n, i, all) => n > 0 && all.indexOf(n) === i && !holders(n).length)
  // A count of the key's that only later keys carry too (`Show - 23`, the second season's key 10 after 13, and its own key 23; the
  // key itself, TVDB's number of a later key in a later season): within the week, before any of them aired, it is still the key's.
  const later = [own.key, ...counts(own.row, true)].filter((n, i, all) => all.indexOf(n) === i && holders(n).length && holders(n).every((r) => r.key > own.key))
  // The key's own number that only earlier keys count to as well, each aired over a month before it (`Oshi no Ko 2nd Season - 12`:
  // key 12, and key 1 counted on from the first season's 11): within its week it is the key's, the earlier one's window long closed.
  const earlier = holders(own.key).length && holders(own.key).every((r) => r.key < own.key && Date.parse(episodeRowAirDate(r.row) || '') <= aired - 30 * DAY_MS)
  const following = Date.parse(episodeRowAirDate(next?.row) || '') - (next?.row?.airDateUtc ? 3600000 : DAY_MS)
  // The key's other counts, each from the key's air date for as long as it is nearer that date than the air date of a key numbered
  // so by any count (a week where none is): ani.zip's absolute where it counts the specials TVDB keeps out of the season, which
  // `continuousAbsolute` reads as the season's number (`Ai Tenchi Muyo! - 37` for key 30), and AniList's chain count
  // numbered on to the key (`Swallowed Star - Tunshi Xingkong - 135`, the fourth season's key 50 after 85; `Sakamoto Days S01E16`,
  // the second part's key 5 after 11, ani.zip's absolute of key 6). Where the two counts name two keys, the chain count is the
  // groups' (`Bungou Stray Dogs - 14`: the second season's key 2 by the chain count, key 3 by ani.zip's absolute; `Yuukoku no
  // Moriarty - 13`: key 2, ani.zip's absolute of key 1). No number an earlier key counts to. The last key's count no other key
  // carries is open (`until` null): no later key can be meant, only a later part (`countedKeyNumber`). Nor a number within the
  // entry's own count past ani.zip's last key (`Ookami to Koushinryou - 13`, ani.zip mapping 12 of AniList's 13): that is the
  // entry's own unmapped episode. The chain count an earlier key holds by ani.zip's absolute alone (`Boku no Kokoro no Yabai Yatsu -
  // 17`, the second season's key 5 after 12, ani.zip's absolute of key 4 counting a special) is the key's within a day of its airing
  // (`overAbsolute`: where the line's group counts by the chain, `countedKeyNumber`), a week from the earlier key's.
  const count = Number(episodes) > 0 ? Number(episodes) : null
  const chained = (r) => countsOn({ chainEpisodes: chain, episodes }) ? Number(chain) + r.key : null
  const counters = (n, raw = true) => regular.filter((r) => r.key !== own.key && [r.key, ...counts(r.row), raw ? absoluteNumberOf(r.row) : null, chained(r)].includes(n))
  const byChain = chained(own)
  const absolute = absoluteNumberOf(own.row)
  const absoluteOnly = (r, n) => n === byChain && r.key !== n && Number(r.row?.episodeNumber) !== n && chained(r) !== n
  // TVDB's count is read within the week only (`later`): a stream ahead of TVDB's dates posts the next key under it.
  const counted = [...new Set([absolute !== byChain && !regular.some((r) => chained(r) === absolute) ? absolute : null, byChain])]
    .filter((n) => n > 0 && n !== own.key && !(n <= count && n > Math.max(...regular.map((r) => r.key))) &&
      counters(n, n !== byChain).every((r) => r.key > own.key || absoluteOnly(r, n)))
    .map((n) => ({ number: n, overAbsolute: counters(n, false).some((r) => r.key < own.key), until: aired + Math.min(...counters(n, n !== byChain)
      .map((r) => r.key < own.key ? DAY_MS : (Date.parse(episodeRowAirDate(r.row) || '') - aired) / 2).filter(Number.isFinite), counters(n, n !== byChain).length || !next ? Infinity : 7 * DAY_MS) }))
    .filter(({ until }) => until > aired).map(({ number, until, overAbsolute }) => ({ number, until: Number.isFinite(until) ? new Date(until).toISOString() : null,
      ...(overAbsolute ? { overAbsolute } : {}) }))
  return { numbers, until: new Date(Math.min(aired + 7 * DAY_MS, Number.isFinite(following) ? following : Infinity)).toISOString(), ...(later.length ? { later } : {}),
    ...(earlier ? { earlier: [own.key] } : {}), ...(counted.length ? { counted } : {}) }
}

/**
 * The ani.zip special AniList counts as its episode 1, or null: a prologue AniDB files as a special aired before key 1,
 * on the day the entry premiered (`Saenai Heroine no Sodatekata`: S1 aired 9 January, AniList's start, a week before
 * key 1), while AniList counts every regular key one past it. AniList counts one more episode than ani.zip has regular
 * keys: its declared count, or while it airs, its schedule (AniList's episode e airing the day ani.zip's key e-1 does).
 * Where the schedule, reaching AniList's last episode, numbers a key as ani.zip does, AniList counts no prologue.
 *
 * The prologue aired, by TVDB's date or AniDB's, within a day of AniList's premiere, or in the week before it where
 * TVDB files it before episode 1 (`Kimi ni Todoke 2nd Season`'s recap), and no later than key 1 by the same source's
 * date (AniDB dates both of `Kamitsubaki-shi Kensetsuchuu.`'s by a pre-premiere screening, TVDB by the broadcast). Of
 * several, the one closest to the premiere. Not one under half key 1's runtime (`Warau Salesman`'s 4-minute pilot beside
 * 10-minute episodes), unless AniList's schedule shows the keys one ahead.
 *
 * @param {any} media AniList media (`format`, `episodes`, `startDate`, `nextAiringEpisode`, `airingSchedule`)
 * @param {any} mappings ani.zip mappings
 * @returns {string | null} the special's key (`S1`)
 */
export function zeroPrologueKey (media, mappings) {
  const rows = mappings?.episodes
  if (!rows || typeof rows !== 'object' || !serialFormat(media)) return null
  const keys = Object.keys(rows).filter((key) => /^\d+$/.test(key)).map(Number).sort((a, b) => a - b)
  if (!keys.length || keys.at(-1) !== keys.length) return null
  const day = (row) => Date.parse(episodeRowAirDate(row) || '')
  const start = Date.parse(mediaStartAirDate(media) || '')
  if (!Number.isFinite(day(rows[1])) || !Number.isFinite(start)) return null
  // AniList's schedule against ani.zip's dates: which key airs the day AniList's episode e does.
  const nodes = [media?.nextAiringEpisode, ...(media?.airingSchedule?.nodes || [])]
    .filter((node) => Number(node?.episode) >= 2 && Number(node?.airingAt) > 0)
  const airsWith = (node, key) => !!rows[key] && Math.abs(day(rows[key]) - Number(node.airingAt) * 1000) <= 1.5 * DAY_MS
  // A schedule stopping short of AniList's count (`ChäoS;Child`: 13 counted, 12 scheduled) leaves the uncounted one's place
  // open: it vetoes nothing.
  const whole = !(Number(media?.episodes) > 0) || nodes.some((node) => Number(node.episode) >= Number(media.episodes))
  if (whole && nodes.some((node) => airsWith(node, node.episode) && !airsWith(node, node.episode - 1))) return null
  const ahead = nodes.some((node) => airsWith(node, node.episode - 1) && !airsWith(node, node.episode))
  if (!(Number(media?.episodes) === keys.length + 1 || (!(Number(media?.episodes) > 0) && ahead))) return null
  // Each source's date of a row (TVDB's `airDate`, AniDB's `airdate`), and the distance from the premiere of a special's
  // date no later than key 1's by the same source.
  const dated = (row, field) => Date.parse(episodeRowAirDate({ [field]: row?.[field] }) || '')
  const lead = (row) => Math.min(...['airDate', 'airdate'].map((field) => {
    const aired = dated(row, field)
    const first = Number.isFinite(dated(rows[1], field)) ? dated(rows[1], field) : day(rows[1])
    if (!(aired <= first)) return Infinity
    return Math.abs(aired - start) <= DAY_MS || (Number(row?.airedBeforeEpisodeNumber) === 1 && aired >= start - 8 * DAY_MS && aired <= start)
      ? Math.abs(aired - start) : Infinity
  }))
  // A special under half a regular episode's runtime (a 4-minute pilot beside 10-minute episodes) is no episode AniList
  // counts in the run, unless its schedule shows the keys one ahead.
  const minutes = (row) => Number(row?.runtime ?? row?.length)
  const short = (row) => minutes(row) > 0 && minutes(rows[1]) > 0 && minutes(row) * 2 < minutes(rows[1]) && !ahead
  const prologues = Object.entries(rows).filter(([key, row]) => /^S\d+$/i.test(key) && lead(row) < Infinity && !short(row))
    .sort((a, b) => lead(a[1]) - lead(b[1]))
  return prologues[0]?.[0] ?? null
}

/**
 * ani.zip mappings keyed as AniList numbers the entry: where AniList counts a prologue special as its episode 1
 * (`zeroPrologueKey`), that special becomes key 1 (filed as TVDB files it, a special) and every regular key moves one
 * up, so each AniList episode reads its own ani.zip row (AniDB eid, air date, titles, TVDB number). The entry then has
 * the shape of one whose first key AniDB already counts as the prologue (`Fate/stay night: Unlimited Blade Works`):
 * groups numbering the prologue `00` call AniList's episode N `- N-1` (`prologueNumberedZero`). Other mappings are
 * returned as they are.
 *
 * @param {any} media
 * @param {any} mappings
 */
export function aniListKeyedMappings (media, mappings) {
  const prologue = zeroPrologueKey(media, mappings)
  if (!prologue) return mappings
  /** @type {Record<string, any>} */
  const episodes = {}
  for (const [key, row] of Object.entries(mappings.episodes)) {
    if (key !== prologue) episodes[/^\d+$/.test(key) ? String(Number(key) + 1) : key] = row
  }
  // The prologue is TVDB's special: its own special number where TVDB gives one, else the first.
  const row = mappings.episodes[prologue]
  episodes['1'] = { ...row, seasonNumber: 0, episodeNumber: Number(row?.seasonNumber) === 0 && Number(row?.episodeNumber) >= 1 ? Number(row.episodeNumber) : 1 }
  return { ...mappings, episodes, episodeCount: Object.keys(episodes).filter((key) => /^\d+$/.test(key)).length, specialCount: Math.max(0, Number(mappings.specialCount) - 1) || 0 }
}

/**
 * Whether AniList's first episode is a prologue TVDB files as a special and AniList counts, every later key's TVDB
 * number running one behind its own in a single season (`Fate/stay night: Unlimited Blade Works`: key 1 `Episode 00:
 * Prologue` is TVDB's special, key 2 its `S01E01`): groups number that prologue `00`, so their `- 11` is AniList's 12.
 *
 * @param {any} mappings ani.zip mappings, keyed as AniList numbers the entry (`aniListKeyedMappings`)
 * @param {any} media
 */
export function prologueNumberedZero (mappings, media) {
  const rows = mappings?.episodes
  if (!rows || Number(rows[1]?.seasonNumber) !== 0) return false
  const keys = Object.keys(rows).filter((key) => /^\d+$/.test(key)).map(Number)
  const season = Number(rows[2]?.seasonNumber)
  const own = Number(media?.episodes)
  return keys.length >= 2 && Math.max(...keys) === keys.length && season >= 1 && (!(own > 0) || own === keys.length) &&
    keys.every((key) => key === 1 || (Number(rows[key]?.seasonNumber) === season && Number(rows[key]?.episodeNumber) === key - 1))
}

/** How many regular keys either side of the target's an episode-title check reads. */
const EPISODE_TITLE_WINDOW = 26
// A placeholder title (`Episode S37`, `Special 72`, `OVA 2`) names nothing but a number.
export const PLACEHOLDER_TITLE = /^(?:episode|special|sp|ova|oad|ona|recap|part|vol(?:ume)?)\s*[a-z]?\d+$/i

/** A credits sequence's title (`Episode 6 Ending`, `Creditless Opening`, `NCOP 2`). */
const CREDITS_TITLE = /\b(?:opening|ending|creditless|non-?credit|NC\s*(?:OP|ED)\d*|OP|ED)\b/i
/**
 * The ani.zip episode titles (English and romanised, each ` / ` segment of a multi-story episode
 * on its own) folded to letters and digits: `own`, those of `episode`; `other`, the distinctive
 * ones (two words or more, ten characters or more, no placeholder, spelled by one key only, none
 * holding an own title or held by one) of the regular keys within a broadcast half-year of it
 * and of every special. A release spelling one of those beside its number numbers by another
 * count than AniList's (`[OZC] Gundam E37 'Char and Sayla'`, key 38's title), or null.
 *
 * `split` says how the entry's keys divide what groups may number as one: `segments` for a long run
 * (a hundred keys or more) whose keys nearly all hold two or more ` / ` stories (a group may number each
 * story), `parts` when most keys are `Part 1:` / `Part 2:` halves of one episode (a group may number
 * the whole episodes).
 *
 * `inserted`: the places (`10.4`) of the specials AniDB files between regular episodes (`at`), and of those first
 * released after the last regular episode aired (`disc`).
 *
 * @param {any} mappings ani.zip mappings
 * @param {number} episode
 * @returns {{ own: string[], parts?: string[], other: string[], split?: 'segments' | 'parts', extras?: number[], inserted?: { at: number[], disc: number[] } } | null}
 */
export function episodeTitleKeys (mappings, episode) {
  const rows = mappings?.episodes
  const k = Number(episode)
  if (!rows || typeof rows !== 'object' || !Number.isInteger(k)) return null
  const segments = (row) => [row?.title?.en, row?.title?.['x-jat']].flatMap((title) => String(title || '').split(/\s+\/\s+/))
    .map((title) => title.trim()).filter(Boolean)
  const own = [...new Set(segments(rows[k]).map(foldAlnum).filter(Boolean))]
  // The parts the key's titles set off by punctuation (`Side Story! Ichigo and the Magic Lamp`, `Epilogue, the Final`): `parts`.
  const parts = [...new Set(segments(rows[k]).flatMap((title) => title.split(/\s*[:!?,;~–—]\s*|\s+-\s+/)).map(foldAlnum)
    .filter((part) => part.length >= 4 && !own.includes(part)))]
  const keys = new Map()
  for (const [key, row] of Object.entries(rows)) {
    for (const title of segments(row)) {
      const folded = foldAlnum(title)
      if (folded.length < 10 || (title.match(/\p{L}+/gu) || []).length < 2 || PLACEHOLDER_TITLE.test(title)) continue
      keys.set(folded, keys.has(folded) && keys.get(folded) !== key ? null : key)
    }
  }
  const other = [...keys].filter(([folded, key]) => key != null && key !== String(k) &&
    (!/^\d+$/.test(key) || Math.abs(Number(key) - k) <= EPISODE_TITLE_WINDOW) &&
    !own.some((title) => title.includes(folded) || (title.length >= 6 && folded.includes(title)))).map(([folded]) => folded)
  const regular = numberedRows(rows).map(([, row]) => String(row?.title?.en || row?.title?.['x-jat'] || ''))
  const share = (re) => regular.filter((title) => re.test(title)).length / (regular.length || 1)
  const split = regular.length >= 100 && share(/\s\/\s/) >= 0.8 ? 'segments' : share(/^part\s*[12]\s*:/i) > 0.5 ? 'parts' : null
  // The numbers AniDB's specials and other episodes of the entry carry (`S1`, `O1`): a group may number one so.
  const extras = [...new Set(Object.keys(rows).map((key) => Number(/^[OS](\d{1,3})$/i.exec(key)?.[1])).filter((n) => n > 0))].sort((a, b) => a - b)
  // Specials AniDB places between regular episodes (`Episode 10.4`): a pack counting them numbers past the entry's count.
  // Those first released after the last regular key aired are disc episodes (`disc`), sitting among the regular ones on the
  // discs, where a disc rip may number them in sequence.
  const day = (row) => Date.parse(episodeRowAirDate(row) || '')
  const last = Math.max(...numberedRows(rows).map(([, row]) => day(row)).filter(Number.isFinite))
  const places = Object.entries(rows).filter(([key]) => /^S\d+$/i.test(key))
    .map(([, row]) => ({ at: Number(/\bEpisode\s+(\d{1,4}\.\d{1,2})\b/i.exec(String(row?.title?.en || ''))?.[1]), disc: day(row) > last + AIRDATE_MARGIN_MS }))
    .filter(({ at }) => at > 0 && at % 1 !== 0).sort((a, b) => a.at - b.at)
  const inserted = places.length ? { at: places.map(({ at }) => at), disc: places.filter(({ disc }) => disc).map(({ at }) => at) } : null
  // Specials AniDB keeps with no place among the episodes, no absolute number and no air date, where every regular key aired (Remy's
  // three never-aired DVD episodes): a disc order may count them in among the regular ones anywhere.
  const regularRows = numberedRows(rows)
  const unplaced = regularRows.length && regularRows.every(([, row]) => Number.isFinite(day(row)))
    ? Object.entries(rows).filter(([key, row]) => /^S\d+$/i.test(key) && !Number.isFinite(day(row)) && !(Number(row?.absoluteEpisodeNumber) > 0) &&
      !/\bEpisode\s+\d{1,4}\.\d{1,2}\b/i.test(String(row?.title?.en || ''))).length
    : 0
  // The last number the catalogue counts the entry to, its regular keys and the episode-length specials it numbers on from its
  // first key (Clannad's 22 keys and specials 23 and 24): a pack running to it is the entry's own run. A credits sequence
  // (`Episode 6 Ending`, a creditless opening) or a special far shorter than the episodes is no episode a pack counts.
  const first = Number(rows['1']?.absoluteEpisodeNumber)
  const minutes = (row) => Number(row?.length ?? row?.runtime)
  const lengths = regularRows.map(([, row]) => minutes(row)).filter((n) => n > 0).sort((a, b) => a - b)
  const episodeLength = (row) => !CREDITS_TITLE.test(String(row?.title?.en || row?.title?.['x-jat'] || '')) &&
    !(lengths.length && minutes(row) > 0 && minutes(row) * 2 < lengths[lengths.length >> 1])
  const through = Math.max(0, ...Object.entries(rows).map(([key, row]) => /^\d+$/.test(key) ? Number(key)
    : /^S\d+$/i.test(key) && first > 0 && episodeLength(row) ? Number(row?.absoluteEpisodeNumber) - first + 1 : 0).filter((n) => Number.isInteger(n) && n > 0))
  // Regular keys TVDB files as specials (season 0: a recap AniList and AniDB count among the episodes) while every other regular key
  // sits in one TVDB season, numbered from 1 in key order without them (Monogatari Series Second Season: 26 keys, `Summary 1-3` at 6,
  // 11 and 16, TVDB numbering the other 23 as 1-23): a disc release leaving them out numbers the kept keys so (`skipped`, the left-out
  // keys). At most a third of the keys, and four kept keys at least: fewer says nothing a pack's own count could confirm. Not where the
  // first key is the one left out: that is a prologue (`prologueFirstKey`, `zeroPrologueKey`), which groups number 0 and its own rules read.
  const kept = regularRows.filter(([, row]) => Number(row?.seasonNumber) >= 1).sort(([a], [b]) => Number(a) - Number(b))
  const left = regularRows.filter(([, row]) => Number(row?.seasonNumber) === 0 && Number(row?.episodeNumber) > 0).map(([key]) => Number(key)).sort((a, b) => a - b)
  const skipped = left.length > 0 && left[0] > 1 && kept.length >= 4 && left.length * 3 <= regularRows.length && kept.length + left.length === regularRows.length &&
    new Set(kept.map(([, row]) => Number(row.seasonNumber))).size === 1 && kept.every(([, row], index) => Number(row?.episodeNumber) === index + 1)
    ? left : null
  // Several keys to one broadcast episode (`perFile`): every regular key sits in one TVDB season, the keys are a whole multiple (k, two at
  // least) of that season's count, and the two catalogues' own lengths say the same (TVDB's runtime is k times AniDB's length, to half
  // a step): The Disastrous Life of Saiki K., 120 keys of 5 minutes, TVDB's 24 episodes of 25. A release of the broadcast episodes
  // holds k keys in each file (`perFileRunOffset`). ani.zip's own key-to-slot numbers are not read: for such entries they are filled unevenly.
  const slotted = regularRows.filter(([, row]) => Number(row?.seasonNumber) >= 1 && Number(row?.episodeNumber) > 0)
  const slotSeasons = [...new Set(slotted.map(([, row]) => Number(row.seasonNumber)))]
  const slots = Math.max(0, ...slotted.map(([, row]) => Number(row.episodeNumber)))
  const median = (list) => { const sorted = list.filter((n) => n > 0).sort((a, b) => a - b); return sorted.length ? sorted[sorted.length >> 1] : 0 }
  const perKey = regularRows.length && slots > 0 ? regularRows.length / slots : 0
  const keyLength = median(regularRows.map(([, row]) => Number(row?.length)))
  const slotLength = median(regularRows.map(([, row]) => Number(row?.runtime)))
  const perFile = !skipped && slotSeasons.length === 1 && slots >= 2 && Number.isInteger(perKey) && perKey >= 2 && keyLength > 0 && slotLength > 0 &&
    Math.abs(slotLength / keyLength - perKey) <= 0.5 && !regularRows.some(([, row]) => Number(row?.seasonNumber) === 0)
    ? { k: perKey, files: slots, season: slotSeasons[0] } : null
  // The distinctive titles (as `other` keeps them: one key's only) of the regular key before this one and the one after (`near`, by
  // step -1 and 1): a pack numbering by another count than the catalogue's still names its files by their episodes, and the file of
  // this key is the one a neighbour of which carries one of these (`titledRunOffset` in the file check).
  const near = {}
  for (const step of [-1, 1]) {
    const titles = segments(rows[k + step]).map(foldAlnum).filter((title) => title.length >= 10 && keys.get(title) === String(k + step))
    if (titles.length) near[step] = [...new Set(titles)]
  }
  const hasNear = Object.keys(near).length > 0
  return own.length || other.length || split || extras.length || inserted || skipped || perFile
    ? { own, ...(parts.length ? { parts } : {}), other, ...(split ? { split } : {}), ...(extras.length ? { extras } : {}), ...(inserted ? { inserted } : {}), ...(through ? { through } : {}),
        ...(unplaced ? { unplaced } : {}), ...(skipped ? { skipped } : {}), ...(perFile ? { perFile } : {}), ...(hasNear ? { near } : {}) }
    : null
}

/** The most a stream can run ahead of the broadcast ani.zip dates: a week and a day. */
export const STREAM_LEAD_MAX_MS = 8 * DAY_MS

/** One day: the margin a publication date must clear before an air date it precedes counts. */
export const AIRDATE_MARGIN_MS = DAY_MS

/**
 * The episode facts a target carries for `episode` of `media`: its season hint, absolute,
 * season-mapped and prior absolute numbers. One derivation serves the AutoGrab queue and the
 * modal search, so the two never resolve the same episode differently: the TVDB season goes
 * through `resolveSeasonHint` (title seasons and a contradicting sequel outrank it) and every
 * ani.zip renumbering through `ownEpisodeRenumbering`.
 *
 * @param {any} media
 * @param {any} mappings ani.zip mappings, or null
 * @param {number} episode
 * @param {{ titles?: string[], priorPartEpisodes?: number | null, priorChainComplete?: boolean, seasonHint?: number | null }} [opts]
 *   `seasonHint` is the fallback when this episode's own mapping yields none (the queue's
 *   hint for the entry's first queued episode).
 * @returns {{ seasonHint: number | null, absoluteEpisode: number | null, mappedEpisode: number | null, absoluteEpisodePrior: number | null, chainEpisodes: number | null } & ReturnType<typeof targetCalendarFacts>}
 */
export function targetEpisodeFacts (media, mappings, episode, opts = {}) {
  const seasonHint = resolveSeasonHint(media, mappings, episode) ?? opts.seasonHint ?? null
  const absoluteEpisode = ownEpisodeRenumbering(resolveAbsoluteEpisodeForTarget({
    mappings,
    episode,
    titles: opts.titles || [],
    format: media?.format,
    episodes: media?.episodes,
    priorPartEpisodes: opts.priorPartEpisodes ?? null,
    priorChainComplete: !!opts.priorChainComplete,
    // The same hint the target will carry, so the offset and the season gate that consumes
    // it cannot disagree about which season this is.
    seasonHint
  }), episode, media)
  const mappedEpisode = ownMappedEpisode(mappings, episode, media)
  const absoluteEpisodePrior = episode > 1
    ? ownEpisodeRenumbering(absoluteFromMappings(mappings, episode - 1), episode - 1, media)
    : null
  const chainEpisodes = chainEpisodesOf(opts)
  return { seasonHint, absoluteEpisode, mappedEpisode, absoluteEpisodePrior, chainEpisodes, ...targetCalendarFacts(media, mappings, episode, chainEpisodes) }
}

/**
 * AniList's serial chain count before an entry (`priorPartOffset`), where the walk reached the chain's start: the count a
 * number running on through the franchise names a key by (`Show - 26`, the second season's key 2 after 24); for a film, the
 * films before it (`ownFilmCounts`). Null otherwise. A one-episode work counts on to nothing (`countsOn`).
 * @param {{ priorPartEpisodes?: number | null, priorChainComplete?: boolean }} offset
 * @returns {number | null}
 */
export const chainEpisodesOf = ({ priorPartEpisodes = null, priorChainComplete = false } = {}) =>
  priorChainComplete && Number(priorPartEpisodes) > 0 ? Number(priorPartEpisodes) : null

/**
 * AniList's chain count numbered on to the target's keys (`chainEpisodes`), or null: a one-episode work counts on to nothing, its
 * line states no counted number (`<film> - 02` after a one-episode prequel names another part).
 * @param {{ chainEpisodes?: number | null, episodes?: number | null }} target
 */
export const countsOn = (target) => Number(target?.chainEpisodes) > 0 && Number(target?.episodes) !== 1 ? Number(target.chainEpisodes) : null

/**
 * Whether a number the target's key carries by another count (ani.zip's absolute) reads, counted on through AniList's
 * chain (`chainEpisodes`), as another of the target's keys: groups count either way (`High School DxD BorN - 28`: key 1's
 * absolute, counting three specials, and the chain count of key 4 after 24 episodes; `[PM] AG - 283`: key 4's absolute,
 * and key 7 after AniList's 276), so the number names neither key on its own. A count reaching no key of the entry
 * (`Hanyou no Yashahime - 33` after a 217-episode chain) is no reading.
 * @param {any} target
 * @param {number} n
 */
export function chainReadsOtherKey (target, n) {
  const chain = Number(target?.chainEpisodes)
  const key = Number(n) - chain
  return chain > 0 && key >= 1 && key !== Number(target?.nextEpisode) && !(Number(target?.episodes) > 0 && key > Number(target.episodes))
}

/**
 * The TVDB number the target may carry for `episode` (`ownEpisodeRenumbering`), or, where TVDB's slots each hold
 * two or more of AniList's episodes (`NEET Kunoichi`: keys 3 and 4 are `S01E02`), the slot's number for its lowest
 * key: a release numbered by the slot (`- 02`) holds that key. A later key of the slot is left without one. Where
 * AniList counts a prologue TVDB files as a special (`prologueNumberedZero`), TVDB's number one behind AniList's: the
 * count of groups numbering that prologue `00`.
 * @param {any} mappings
 * @param {number} episode
 * @param {any} media
 * @returns {number | null}
 */
export function ownMappedEpisode (mappings, episode, media) {
  const mapped = mappedEpisodeFromMappings(mappings, episode)
  const own = ownEpisodeRenumbering(mapped, episode, media)
  if (own != null || mapped == null) return own
  if (mapped === Number(episode) - 1 && prologueNumberedZero(mappings, media)) return mapped
  const rows = mappings?.episodes || {}
  const season = Number(rows[episode]?.seasonNumber)
  const inSeason = Object.entries(rows).filter(([key, value]) => /^\d+$/.test(key) && Number(value?.seasonNumber) === season &&
    Number(value?.episodeNumber) > 0).map(([key, value]) => [Number(key), Number(value.episodeNumber)]).sort((a, b) => a[0] - b[0])
  return season >= 1 && broadcastSlots(inSeason.map(([, n]) => n)) && inSeason.some(([key, n]) => key > episode && n === mapped) ? mapped : null
}

/** How many regular episodes a single entry over several TVDB seasons holds at least before its TVDB slots name its keys (`longEntryTvdbSlot`). */
const LONG_ENTRY_EPISODES = 50

/**
 * The TVDB season and episode ani.zip files a key of a long single entry under (weekend item p0-tvdb-season-file-reads-key, from
 * p0-mapped-season-tvdb-number): Inuyasha is one AniList entry of 167 episodes over TVDB's seasons 1 to 7, and its key 41 is TVDB's
 * `S02E14`; files named so (`Inuyasha.S02E14.1080p.NF.WEB-DL...`) were read as episode 14 and refused. Only for an entry of at least
 * `LONG_ENTRY_EPISODES` regular rows over two or more TVDB seasons, a key whose own row states both numbers, and a slot no other key's
 * row states (TVDB merging or splitting keys gives no slot). Season 1's slots are left out: there the slot's number is the key's own
 * number or another key's. Else null.
 * @param {any} mappings
 * @param {number} episode
 * @returns {{ season: number, episode: number } | null}
 */
export function longEntryTvdbSlot (mappings, episode) {
  const rows = mappings?.episodes
  const ep = Number(episode)
  if (!rows || !Number.isInteger(ep) || ep < 1) return null
  const row = rows[ep]
  const season = Number(row?.seasonNumber), number = Number(row?.episodeNumber)
  if (!Number.isInteger(season) || season < 2 || !Number.isInteger(number) || number < 1) return null
  // A slot that left its season's step (`driftedNumber`) names no key.
  if (driftedNumber(mappings, ep, tvdbSlotOf)) return null
  const regular = Object.entries(rows).filter(([key, value]) => /^\d+$/.test(key) && Number(value?.seasonNumber) >= 1 && Number(value?.episodeNumber) >= 1)
  if (regular.length < LONG_ENTRY_EPISODES || new Set(regular.map(([, value]) => Number(value.seasonNumber))).size < 2) return null
  const same = regular.filter(([, value]) => Number(value.seasonNumber) === season && Number(value.episodeNumber) === number)
  return same.length === 1 ? { season, episode: number } : null
}

/** How many of the nearest rows with a season before an unseasoned tail must agree for their season to carry on. */
const SEASON_CARRY_ROWS = 10

/**
 * The season an episode takes from the show's mapped episodes before it, where its own map row states none (weekend item
 * p3-3-3-season-carried-forward): ani.zip's rows for Chibi Maruko-chan (1995) carry TVDB's season 2 up to 1477 and from 1478 on only
 * an air date, so the newest episodes lost every season-2 spelling ("Chibi Maruko-chan II") and their own copies were no match. Only
 * for an episode past the last row stating a season (no later row states one: the map simply stops before the newest episodes), and
 * only when the nearest `SEASON_CARRY_ROWS` rows stating a season all state the same one. Else null.
 * A gap between two rows stating a season (weekend item p0-maruko-season-gap-carry): ani.zip states Chibi Maruko-chan (1995)'s
 * season 2 only in stretches (1191-1220, 1343, 1400-1477, ...), so 1221-1342 and 1344-1399 had no season-2 spelling and the
 * "[YYSUB-RAW]Chibi Maruko-chan II [1244-1329]" pack was no match at 1255. An episode in such a gap takes the season when the nearest
 * row stating one before it and the nearest after it state the same season above 0; a season 0 on either side (a TVDB special), two
 * different seasons, or no stated row before it give none.
 * @param {any} mappings
 * @param {number} episode
 * @returns {number | null}
 */
export function seasonCarriedForward (mappings, episode) {
  const ep = Number(episode)
  const rows = mappings?.episodes
  if (!rows || !Number.isInteger(ep) || ep < 1) return null
  // A row stating a season, 0 included (TVDB's specials: Golden Kamuy 4th Season 13 is S00E57), keeps it: nothing is carried over it,
  // and nothing is carried past it (the train's full check of 21 Nov lost that episode's own "S04E13" copy when 4 was carried onto it).
  const stated = (row) => row?.seasonNumber != null && row.seasonNumber !== '' && Number.isFinite(Number(row.seasonNumber))
  if (stated(rows[ep])) return null
  const statedKeys = Object.entries(rows).filter(([key, row]) => /^\d+$/.test(key) && stated(row)).map(([key]) => Number(key))
  const after = statedKeys.filter((key) => key > ep)
  if (after.length) {
    const before = statedKeys.filter((key) => key < ep)
    if (!before.length) return null
    const lo = Number(rows[Math.max(...before)].seasonNumber)
    const hi = Number(rows[Math.min(...after)].seasonNumber)
    return lo > 0 && lo === hi ? lo : null
  }
  const seasoned = Object.entries(rows).filter(([key, row]) => /^\d+$/.test(key) && Number(row?.seasonNumber) > 0)
    .map(([key, row]) => [Number(key), Number(row.seasonNumber)]).sort((a, b) => a[0] - b[0])
  if (seasoned.length < SEASON_CARRY_ROWS || seasoned.at(-1)[0] >= ep) return null
  const lastSeasoned = seasoned.at(-1)[0]
  if (Object.entries(rows).some(([key, row]) => /^\d+$/.test(key) && Number(key) > lastSeasoned && Number(key) <= ep && stated(row))) return null
  const nearest = seasoned.slice(-SEASON_CARRY_ROWS).map(([, season]) => season)
  return nearest.every((season) => season === nearest[0]) ? nearest[0] : null
}

/**
 * Season number hint from mappings for a season-relative episode, or null.
 * Prefers the requested episode's seasonNumber (Part 2 / cour media often restart
 * at ep 1 with season 2) before falling back to episode 1.
 * @param {any} mappings
 * @param {number} [episode]
 * @returns {number | null}
 */
export function seasonHintFromMappings (mappings, episode) {
  const ep = Number(episode)
  if (Number.isFinite(ep) && ep > 0) {
    const row = mappings?.episodes?.[ep]
    const n = Number(row?.seasonNumber)
    if (Number.isFinite(n) && n > 0) return n
    const carried = seasonCarriedForward(mappings, ep)
    if (carried) return carried
  }
  const row1 = mappings?.episodes?.[1]
  const n1 = Number(row1?.seasonNumber)
  return Number.isFinite(n1) && n1 > 0 ? n1 : null
}

/**
 * Whether the target's first key is a prologue TVDB files as a special before its S01E01 (scene season 0, shift
 * `special`, TVDB's first regular episode AniList's key 2): the episode a group numbers `00`. Not when AniList catalogues a
 * one-episode prequel of its own (`Zenonzard: THE ANIMATION - Episode 0` before the ONA): TVDB's special is that entry, and the
 * target's key 1 its own episode 1. Nor when the mapping counts its keys past AniList's own count (`episodeTitles.through` over
 * `episodes`: `One Room: Second Season`, 12 episodes, keys to 13): the prologue is a key ani.zip puts before the entry's own episodes,
 * outside the count, and AniList's key 1 is the season's first regular episode (`- 01`).
 * @param {any} target
 */
export function prologueFirstKey (target) {
  return prologueShape(target) && !prologueOutsideCount(target) &&
    !relatedOf(target).some((relation) => relation?.relationType === 'PREQUEL' && Number(relation.episodes) === 1)
}

/** The mapping's reading of the target's first key as a prologue TVDB files as a special (`prologueFirstKey`). @param {any} target */
function prologueShape (target) {
  return Number(target?.nextEpisode) === 1 && target?.sceneNumbering?.shift === 'special' && Number(target.sceneNumbering.season) === 0 &&
    Number(target.sceneNumbering.sameNumberKey) === 2
}

/**
 * That reading where the mapping counts its keys past AniList's own count (`episodeTitles.through` over `episodes`): the prologue is
 * a key ani.zip puts before the entry's own episodes, so AniList's key 1 is TVDB's first regular episode and no special shift of it.
 * @param {any} target
 */
export function prologueOutsideCount (target) {
  return prologueShape(target) && Number(target.episodes) > 0 && Number(target.episodeTitles?.through) > Number(target.episodes)
}

/**
 * A target asking for its episode 0 by number (the user picked it, a prologue). A missing episode is not one: `Number(null)`,
 * `Number('')` and `Number(false)` are all 0.
 * @param {any} target
 */
export function zeroEpisodeTarget (target) {
  const episode = target?.nextEpisode
  return (typeof episode === 'number' || (typeof episode === 'string' && episode.trim() !== '')) && Number(episode) === 0
}

/**
 * Episodes that may appear in Nyaa titles / search for this grab.
 * @param {{
 *   nextEpisode: number,
 *   mappedEpisode?: number | null,
 *   absoluteEpisode?: number | null,
 *   episodeNumbering?: EpisodeNumbering,
 *   episodeOffset?: number
 * }} target
 * @returns {number[]}
 */
export function allowedSearchEpisodes (target) {
  // Episode 0 asked for by number (a prologue, a `- 00` the user picked) is its own number and no other count's.
  if (zeroEpisodeTarget(target)) return [0]
  const season = Number(target.nextEpisode)
  if (!Number.isFinite(season) || season < 1) return []

  const abs = Number(target.absoluteEpisode)
  const hasAbs = Number.isFinite(abs) && abs > 0
  const mapped = Number(target.mappedEpisode)
  const hasMapped = Number.isFinite(mapped) && mapped > 0
  const tvSlot = Number(target.tvSlotEpisode)
  const hasTvSlot = Number.isFinite(tvSlot) && tvSlot > 0
  const numbering = target.episodeNumbering
  const offset = Number(target.episodeOffset)

  /** @type {number[]} */
  const out = []
  const push = (n) => {
    const v = Number(n)
    if (!Number.isFinite(v) || v < 1) return
    if (!out.includes(v)) out.push(v)
  }

  // Single-entry SPECIAL/OVA with a TV-slot synonym: seasonal `nextEpisode` is a placeholder 1. Accepting/searching it grabs
  // parent-series ep 1 instead of the extras entry (`Momentary Lily - 01` ≠ `Episode 14`).
  //
  // Written as "not more than one" rather than `<= 1`: a target assembled without `latestAired` compares NaN, `NaN <= 1` is false, and
  // the whole guard would quietly switch itself off on the targets it exists to protect.
  const tvSlotOnly = hasTvSlot && !isMultiEpisode(target)

  if (numbering === 'absolute') {
    if (hasAbs) push(abs)
    else if (!tvSlotOnly) push(season)
    if (hasTvSlot) push(tvSlot)
    return out
  }

  if (numbering === 'offset') {
    if (Number.isFinite(offset)) push(season + offset)
    else if (!tvSlotOnly) push(season)
    if (hasTvSlot) push(tvSlot)
    return out
  }

  if (tvSlotOnly) {
    push(tvSlot)
    // `mappedEpisode` / `absoluteEpisode` are the same placeholder 1 on these entries
    // often enough that letting them through reopens the hole this branch just closed.
    if (hasMapped && mapped !== tvSlot && mapped > 1) push(mapped)
    if (hasAbs && abs !== tvSlot && abs > 1) push(abs)
    return out
  }

  // Default / seasonal: try season ep, and absolute when it differs
  push(season)
  if (hasMapped && mapped !== season) push(mapped)
  if (hasAbs && abs !== season) push(abs)
  if (hasTvSlot && tvSlot !== season) push(tvSlot)
  // The key counted on within the entry's own sub-series (`subSeriesEpisodes`, set only where the catalogue maps no row of the key).
  if (Number(target.subSeriesEpisodes) > 0) push(season + Number(target.subSeriesEpisodes))
  return out
}

/**
 * Prefer which ep number to put first in Nyaa queries.
 * @param {{
 *   nextEpisode: number,
 *   absoluteEpisode?: number | null,
 *   episodeNumbering?: EpisodeNumbering,
 *   episodeOffset?: number
 * }} target
 * @returns {number}
 */
export function preferredSearchEpisode (target) {
  const allowed = allowedSearchEpisodes(target)
  if (!allowed.length) return Number(target.nextEpisode) || 1
  if (target.episodeNumbering === 'absolute' || target.episodeNumbering === 'offset') {
    return allowed[0]
  }
  // TV-slot SPECIAL/OVA: Nyaa numbers the parent series episode (`Momentary Lily - 14`), not seasonal 01 of the AniList extras entry.
  const tvSlot = Number(target.tvSlotEpisode)
  if (Number.isFinite(tvSlot) && tvSlot > 0 && allowed.includes(tvSlot)) return tvSlot
  // Default: seasonal first (fansub S2 packs use 01/02). Absolute stays in allowedSearchEpisodes as fallback.
  return allowed[0]
}

/**
 * Infer numbering from a parsed Nyaa episode vs season ep (+ optional ani.zip absolute).
 * @param {{ seasonEpisode: number, parsedEpisode: number, absoluteEpisode?: number | null }} opts
 * @returns {{ episodeNumbering: EpisodeNumbering, episodeOffset?: number }}
 */
export function inferEpisodeMapping ({ seasonEpisode, parsedEpisode, absoluteEpisode = null }) {
  const season = Number(seasonEpisode)
  const parsed = Number(parsedEpisode)
  const abs = absoluteEpisode != null ? Number(absoluteEpisode) : NaN

  if (!Number.isFinite(season) || !Number.isFinite(parsed)) {
    return { episodeNumbering: 'seasonal' }
  }
  if (parsed === season) {
    return { episodeNumbering: 'seasonal' }
  }
  if (Number.isFinite(abs) && abs > 0 && parsed === abs) {
    return { episodeNumbering: 'absolute' }
  }
  return {
    episodeNumbering: 'offset',
    episodeOffset: parsed - season
  }
}

/**
 * Apply taught / ephemeral mapping onto a target for search + accept.
 * @param {import('./types.js').GrabTarget} target
 * @param {PerShowEpisodeRules & { titleStem?: string, preferredGroup?: string }} rules
 * @returns {import('./types.js').GrabTarget}
 */
export function applyEpisodeRules (target, rules = {}) {
  /** @type {import('./types.js').GrabTarget} */
  const next = { ...target }
  if (rules.episodeNumbering) next.episodeNumbering = rules.episodeNumbering
  if (rules.episodeOffset != null && Number.isFinite(Number(rules.episodeOffset))) {
    next.episodeOffset = Number(rules.episodeOffset)
  }
  if (rules.preferredGroup) next.preferredGroup = String(rules.preferredGroup).trim()
  if (rules.titleStem) {
    const stem = String(rules.titleStem).trim()
    if (stem) {
      next.titles = [...new Set([stem, ...titlesOf(next)])]
      const seasonNum = Number(next.seasonHint)
      // Prefer season-tagged search stem when we already know this is a sequel.
      const searchStem = Number.isFinite(seasonNum) && seasonNum > 1 && !/\bs\d+\b/i.test(stem)
        ? `${stem} S${seasonNum}`
        : stem
      next.searchQueries = [...new Set([searchStem, ...(next.searchQueries || [])])]
    }
  }
  return next
}

/**
 * Normalize per-show episode fields when reading/writing settings.
 * @param {any} cfg
 * @returns {PerShowEpisodeRules}
 */
export function pickEpisodeRules (cfg) {
  /** @type {PerShowEpisodeRules} */
  const out = {}
  const n = cfg?.episodeNumbering
  if (n === 'seasonal' || n === 'absolute' || n === 'offset') out.episodeNumbering = n
  const off = Number(cfg?.episodeOffset)
  if (Number.isFinite(off)) out.episodeOffset = off
  return out
}

/**
 * Parent specials (parent-special-v1). The AniDB identity of an extra AniDB keeps as a special of its parent series.
 *
 * AniList and MyAnimeList catalogue many OVAs, ONAs and specials as works of their own, while AniDB files them as `S#` episodes of the
 * series they came with (`Angel Beats! Tokubetsu-hen` is AniDB 6564's S2, `Stairway to Heaven`). No id dataset links the two: ani.zip
 * maps such an entry to no AniDB work, so its target carries no AniDB episode, no episode title, no TVDB special number and no length, and
 * every proof aimed at those has nothing to aim at. The link is read from the two catalogues themselves: the entry's one AniList PARENT
 * (`extrasParentMedia`, the series it belongs to), whose ani.zip record lists AniDB's specials, and the one special among them that is
 * this entry by its name (the entry's own title past the parent's) and its air date (AniList's premiere, within a day of AniDB's or TVDB's
 * date for the special). Nothing is guessed: two specials answering, a title naming nothing but a kind and a number, or an entry of
 * several episodes whose first one the catalogues do not single out, map nothing.
 */
export const PARENT_SPECIAL_VERSION = 'parent-special-v1'


/** Lower-case letters, digits, kana and CJK of a title, everything else dropped (`Angel Beats!` -> `angelbeats`). */
function foldSpecialTitle (title) {
  return String(title || '').normalize('NFKC').toLowerCase().replace(/[`´’']/g, '')
    .replace(/[^0-9a-z぀-ヿ㐀-鿿]+/g, '')
}

// What remains of a title that names only an extra's kind and a number (`Tokubetsu-hen`, `Specials`, `OVA 2`, `Episode S1`, `Recap`):
// it names no special in particular.
const KIND_ONLY = /^(?:(?:episode|ep|specials?|sp|ova|oad|oav|ona|extras?|bonus|omake|recap|summary|picturedrama|tokubetsuhen|tokubetsu|hen|movie|film|gekijouban|preview|trailers?|pv|cm|the|special(?:episode)?|特別編|総集編|特典|映像特典)+[a-z]?\d*)$/

// A whole title that is a work's kind words and at most a number (`Specials`, `OVA 2`, `The Movie`, `Picture Drama`, `Tokubetsu-hen`).
// Narrower than `KIND_ONLY`: no letter after the kind (`Special A` is a series), no `hen`, `cm` or `ep` alone (`Hen` is an OVA).
const KIND_WORDS_ONLY = /^(?:the|specials?|sps?|ovas?|oads?|oavs?|onas?|movies?|films?|extras?|bonus|omake|recaps?|picturedramas?|tokubetsuhen|soushuuhen|gekijouban|specialepisodes?|特別編|総集編|特典|映像特典)+\d*$/

/**
 * Whether a title names only a work's kind and a number (`Specials`, `OVA 2`, `The Movie`, `Movies`): it is no name of any one work.
 * Letters the fold drops (`ผ่าพิภพไททัน OAD`, `에로망가 선생 OVA`) are a name.
 */
export function namesOnlyAKind (title) {
  const folded = foldSpecialTitle(title)
  const letters = String(title || '').normalize('NFKC').toLowerCase().replace(/[`´’']/g, '').replace(/[^\p{L}\p{N}]+/gu, '')
  return !!folded && folded === letters && KIND_WORDS_ONLY.test(folded)
}

/** A folded title past the parent's name it starts with (its longest), or the whole title. */
function pastParent (title, parentNames) {
  const name = parentNames.filter((p) => p.length >= 3 && title.startsWith(p) && title.length > p.length).sort((a, b) => b.length - a.length)[0]
  return name ? title.slice(name.length) : title
}

/** Whether a folded remainder names a special of its own: long enough, and more than a kind and a number. */
const distinctive = (title) => title.length >= 6 && !KIND_ONLY.test(title) && !/^\d+$/.test(title)

function rowTitles (row) {
  return [...new Set(Object.values(row?.title || {}).map(foldSpecialTitle).filter(Boolean))]
}

// Words that name no special: articles and conjunctions, and an extra's kinds.
const PLAIN_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'special', 'specials', 'ova', 'oad', 'oav', 'ona', 'episode', 'extra', 'extras',
  'bonus', 'omake', 'recap', 'movie', 'tokubetsu', 'hen', 'picture', 'drama'])

/** A title's words of three letters or more, folded (`fold`), but those of the parent's names and the plain ones. */
function titleWords (title, parentWords) {
  return new Set(String(title || '').normalize('NFKC').toLowerCase().replace(/[`´’']/g, '').split(/[^0-9a-z぀-ヿ㐀-鿿]+/)
    .filter((word) => word.length >= 3 && !PLAIN_WORDS.has(word) && !parentWords.has(word)))
}

/** Two titles naming one special by their words in another order (`Venice Film Festival Footage`, `Footage at the Venice Film Festival`). */
function sameWords (a, b) {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  return small.size >= 2 && [...small].every((word) => large.has(word))
}

function specialEntryTitles (media, mappings) {
  const titles = [media?.title?.romaji, media?.title?.english, media?.title?.native, media?.title?.userPreferred, ...(media?.synonyms || []),
    ...Object.values(mappings?.titles || {})]
  return [...new Set(titles.map(foldSpecialTitle).filter(Boolean))]
}

/** Days between AniList's premiere and the row's dates (TVDB's, AniDB's), the nearest; Infinity without both. */
function airGapDays (media, row) {
  const start = Date.parse(mediaStartAirDate(media) || '')
  if (!Number.isFinite(start)) return Infinity
  const dates = [row?.airDate, row?.airdate].map((date) => Date.parse(episodeRowAirDate({ airDate: date }) || '')).filter(Number.isFinite)
  return dates.length ? Math.min(...dates.map((date) => Math.abs(date - start) / DAY_MS)) : Infinity
}

/**
 * The AniDB anime id of an extra's one AniList PARENT (`extrasParentMedia`), where ani.zip maps the extra to no AniDB work of its own:
 * AniDB keeps such an OVA, ONA or SPECIAL as an S-episode of the parent, so AnimeTosho files its releases (and the parent's packs that
 * hold it) under the parent's id, which neither the extra's MAL id nor its title reaches (`C³ Special` <- `C3 - Cube x Cursed x Curious
 * (BD)`). Null for any other entry, and where the parent's ani.zip record is not the parent's.
 *
 * @param {any} media the AniList entry
 * @param {any} mappings the entry's own ani.zip record, or null
 * @param {any} parentMappings the ani.zip record of its one AniList PARENT
 * @returns {number | null}
 */
export function extrasParentAnidbAid (media, mappings, parentMappings) {
  if (!['OVA', 'ONA', 'SPECIAL'].includes(String(media?.format || '').toUpperCase())) return null
  if (mappings?.mappings?.anidb_id != null) return null
  const parent = extrasParentMedia(media)
  const aid = Number(parentMappings?.mappings?.anidb_id)
  if (!parent?.id || !(aid > 0) || Number(parentMappings?.mappings?.anilist_id) !== Number(parent.id)) return null
  return aid
}

/**
 * The parent series' AniDB special this entry is, or null.
 *
 * `evidence`: `title` (one special's own title, past the parent's name, is the entry's title past it, or the other way round) and `date`
 * (AniList's premiere within a day of the special's air date). A title names one special or none; where it names none, the air date may
 * single one out. An entry of several episodes maps only where both agree (its first episode is the special its name and date name).
 *
 * @param {any} media the AniList entry (its relations, titles, start date, format and episode count)
 * @param {any} mappings the entry's own ani.zip record, or null
 * @param {any} parentMappings the ani.zip record of its one AniList PARENT (`extrasParentMedia`)
 * @returns {{ version: string, parentAnilistId: number, aid: number, key: string, eid: number | null, tvdbSpecial: number | null,
 *   length: number | null, airDate: string | null, titles: string[], evidence: string[] } | null}
 */
export function parentSpecialIdentity (media, mappings, parentMappings) {
  const aid = extrasParentAnidbAid(media, mappings, parentMappings)
  if (!aid) return null
  const parent = extrasParentMedia(media)
  const specials = Object.entries(parentMappings?.episodes || {}).filter(([key]) => /^S\d+$/.test(key))
  if (!specials.length) return null
  const parentNames = [...new Set([parent.title?.romaji, parent.title?.english, parent.title?.native, parent.title?.userPreferred,
    ...(parent.synonyms || []), ...Object.values(parentMappings?.titles || {})].map(foldSpecialTitle).filter(Boolean))]
  const own = specialEntryTitles(media, mappings).map((title) => pastParent(title, parentNames)).filter(distinctive)
  const parentWords = new Set([parent.title?.romaji, parent.title?.english, parent.title?.userPreferred, ...(parent.synonyms || []),
    ...Object.values(parentMappings?.titles || {})].flatMap((title) => [...titleWords(title, new Set())]))
  const ownWords = [media?.title?.romaji, media?.title?.english, ...(media?.synonyms || [])].map((title) => titleWords(title, parentWords))
  // 2: one of the special's titles spells the entry's (or the other way round); 1: the two name it by the same words in another order.
  const named = (row) => rowTitles(row).map((title) => pastParent(title, parentNames)).filter(distinctive)
    .some((title) => own.some((mine) => mine.includes(title) || title.includes(mine)))
    ? 2
    : Object.values(row?.title || {}).some((title) => ownWords.some((mine) => sameWords(titleWords(title, parentWords), mine))) ? 1 : 0
  // AniDB's length of the special against AniList's episode length: within two minutes or a quarter (null where either is unknown).
  const minutes = Number(media?.duration)
  const lengthFits = (row) => {
    const length = Number(row?.length ?? row?.runtime)
    if (!(minutes > 0) || !(length > 0)) return null
    return Math.abs(minutes - length) <= Math.max(2, 0.25 * Math.max(minutes, length))
  }
  const levels = specials.map(([, row]) => named(row))
  // The words count only where no special spells the entry's title (`... Full` beside its parts `... P1`, `... P2`).
  const level = Math.max(...levels)
  const rows = specials.map(([key, row], i) => ({ key, row, title: level > 0 && levels[i] === level, date: airGapDays(media, row) <= 1, length: lengthFits(row) }))
  // The one row left of `list` once each further agreement narrows it, or null.
  const single = (list, agreements) => {
    for (const keep of [() => true, ...agreements]) {
      const narrowed = list.filter(keep)
      if (narrowed.length === 1) return narrowed[0]
      if (narrowed.length) list = narrowed
    }
    return null
  }
  const titled = rows.filter((r) => r.title)
  const dated = rows.filter((r) => r.date)
  const fits = (r) => r.length === true
  const count = Number(media?.episodes)
  // An entry of several episodes is named for all of them: only its premiere singles out the special that is its first, among those its
  // name names where it names any.
  const pick = count > 1 ? single(titled.length ? dated.filter((r) => r.title) : dated, [fits])
    : titled.length ? single(titled, [(r) => r.date, fits]) : single(dated, [fits])
  // A length AniDB and AniList disagree on is another special's (a 2-minute ending beside a 25-minute episode).
  if (!pick || pick.length === false) return null
  // And the parent holds the entry's run from there: as many specials of its length, aired from its premiere on (or undated), as AniList
  // counts episodes. Fewer, and AniList's first episode is an earlier one, or AniDB files two of AniList's episodes as one special.
  if (count > 1) {
    const from = Date.parse(episodeRowAirDate(pick.row) || '') - DAY_MS
    const run = rows.filter((r) => r.length === true && !(Date.parse(episodeRowAirDate(r.row) || '') < from))
    if (run.length < count) return null
  }
  const evidence = [pick.title ? 'title' : null, pick.date ? 'date' : null, pick.length ? 'length' : null].filter(Boolean)
  const row = pick.row
  return {
    version: PARENT_SPECIAL_VERSION,
    parentAnilistId: Number(parent.id),
    aid,
    key: pick.key,
    eid: Number(row?.anidbEid) > 0 ? Number(row.anidbEid) : null,
    // TVDB's special number, where TVDB files the row as a special: a row TVDB merged onto a regular episode carries that episode's.
    tvdbSpecial: Number(row?.seasonNumber) === 0 && Number(row?.episodeNumber) > 0 ? Number(row.episodeNumber) : null,
    length: Number(row?.length ?? row?.runtime) > 0 ? Number(row?.length ?? row?.runtime) : null,
    airDate: episodeRowAirDate(row),
    titles: [...new Set(Object.values(row?.title || {}).filter(Boolean).map(String))],
    evidence
  }
}

/**
 * For a multi-episode extra AniDB catalogues inside its parent's specials (`S1..SN`, exact count matching `media.episodes`,
 * every special placed in a distinct TVDB season-0 slot) whose first episode `parentSpecialIdentity` already proves to be `S1`,
 * returns the parent's `S<episode>` row for any key `1..N`. For `episode === 1` returns `parentSpecialIdentity`'s own row.
 */
function parentSpecialSeriesRow (media, mappings, parentMappings, episode) {
  const ep = Number(episode)
  if (!(ep >= 1)) return null
  const identity = parentSpecialIdentity(media, mappings, parentMappings)
  if (!identity) return null
  if (ep === 1) {
    const row = parentMappings?.episodes?.[identity.key]
    return row ? { identity, key: identity.key, row, tvdbSpecial: identity.tvdbSpecial } : null
  }
  const count = Number(media?.episodes)
  if (!(count >= 2) || ep > count || identity.key !== 'S1') return null
  const specials = Object.entries(parentMappings?.episodes || {}).filter(([key]) => /^S\d+$/.test(key))
  if (specials.length !== count) return null
  const slots = new Set()
  for (let k = 1; k <= count; k++) {
    const row = parentMappings.episodes[`S${k}`]
    if (!row || Number(row.seasonNumber) !== 0 || !(Number(row.episodeNumber) > 0)) return null
    slots.add(Number(row.episodeNumber))
  }
  if (slots.size !== count) return null
  const key = `S${ep}`
  const row = parentMappings.episodes[key]
  return { identity, key, row, tvdbSpecial: Number(row.episodeNumber) }
}

/**
 * The episode titles (`episodeTitleKeys`: `own`, `parts`, `other`) of an entry's episode where ani.zip has none of its own and the
 * entry is its parent's AniDB special (`parentSpecialIdentity` for episode 1, or `parentSpecialSeriesRow` when the parent's AniDB
 * specials are the exact 1-to-1 run `S1..SN` of a multi-episode extra): the special's titles are its own, every other episode and
 * special of the parent another key's. The title proof and the other-title checks then read them as they read any key's; the entry's
 * numbers, absolute and TVDB numbering stay its own (a special's TVDB absolute counts the parent's episodes).
 *
 * @param {any} media
 * @param {any} mappings the entry's own ani.zip record, or null
 * @param {any} parentMappings the ani.zip record of its one AniList PARENT (`extrasParentMedia`)
 * @param {number} episode
 * @returns {{ own: string[], parts?: string[], other: string[] } | null}
 */
export function parentSpecialEpisodeTitles (media, mappings, parentMappings, episode) {
  const picked = parentSpecialSeriesRow(media, mappings, parentMappings, episode)
  if (!picked) return null
  // The parent's other rows under keys no reader takes for the entry's own episodes or AniDB specials: every other special, and the
  // regular episodes of the broadcast half-year around the special's air date (`episodeTitleKeys`' own window; a long run's thousand
  // titles are no confusion of this special's).
  const special = picked.row
  const aired = Date.parse(episodeRowAirDate(special) || '')
  const near = (row) => Math.abs(Date.parse(episodeRowAirDate(row) || '') - aired) <= EPISODE_TITLE_WINDOW * 7 * DAY_MS
  const rows = { 1: special }
  for (const [key, row] of Object.entries(parentMappings.episodes)) {
    if (key !== picked.key && (!/^\d+$/.test(key) || near(row))) rows[`P${key}`] = row
  }
  const titles = episodeTitleKeys({ episodes: rows }, 1)
  if (!titles?.own?.length) return null
  const place = Number(episode) === 1 ? parentSpecialPlace(media, mappings, parentMappings) : null
  return { own: titles.own, ...(titles.parts ? { parts: titles.parts } : {}), other: titles.other, ...(place ? { parentSpecialPlace: place } : {}) }
}

/**
 * Where a one-episode extra stands among its parent's AniDB specials (`parentSpecialIdentity`), ordered by air date: groups number a
 * parent's extras folder by it (`[Judas] Clannad S1/Extras/[Judas] Clannad - S01OVA02` is CLANNAD's second special, Tomoyo-hen, after the
 * Summer Vacation episode). AniList's own order of the parent's extras is not used: it lists only the extras AniList catalogues apart
 * (CLANNAD's are Tomoyo-hen and After Story's Kyou-hen, never the Summer Vacation episode), so its first is AniDB's second.
 *
 * Only where every special is dated and no two share a day, and the entry's identity rests on its own title or air date. `season`: the
 * parent's own season (`resolveExtrasParentSeasonHint`), null where unknown.
 *
 * @param {any} media
 * @param {any} mappings the entry's own ani.zip record, or null
 * @param {any} parentMappings the ani.zip record of its one AniList PARENT (`extrasParentMedia`)
 * @returns {{ parentAnilistId: number, place: number, count: number, season: number | null } | null}
 */
export function parentSpecialPlace (media, mappings, parentMappings) {
  if (Number(media?.episodes) !== 1) return null
  const identity = parentSpecialIdentity(media, mappings, parentMappings)
  if (!identity || !identity.evidence.some((kind) => kind === 'title' || kind === 'date')) return null
  const specials = Object.entries(parentMappings?.episodes || {}).filter(([key]) => /^S\d+$/.test(key))
    .map(([key, row]) => ({ key, aired: Date.parse(episodeRowAirDate(row) || '') }))
  if (!specials.length || specials.some(({ aired }) => !Number.isFinite(aired))) return null
  if (new Set(specials.map(({ aired }) => Math.floor(aired / DAY_MS))).size !== specials.length) return null
  specials.sort((a, b) => a.aired - b.aired)
  const place = specials.findIndex(({ key }) => key === identity.key) + 1
  if (place < 1) return null
  return { parentAnilistId: identity.parentAnilistId, place, count: specials.length, season: resolveExtrasParentSeasonHint(media, parentMappings) }
}

export const PARENT_SPECIAL_SLOT_VERSION = 'parent-special-slot-v1'

/**
 * An extra's place in its parent series' TVDB specials (season 0), where TVDB keeps it there: the number a pack of the parent files its
 * key under (`True Tears - S00E09` for the Raigomaru special), and every season-0 number TVDB gives the parent's AniDB specials and the
 * extra's own keys (`known`), the list a pack's season 0 is read against (`parentSlotFileIndex`). The slot is the extra's own ani.zip
 * row for the key where TVDB files it in season 0 of the parent's TVDB series, else, for the first key of an extra ani.zip maps to no
 * AniDB work, its parent's AniDB special (`parentSpecialIdentity`). Null for any other entry or key.
 *
 * @param {any} media the AniList entry
 * @param {any} mappings the entry's own ani.zip record, or null
 * @param {any} parentMappings the ani.zip record of its one AniList PARENT (`extrasParentMedia`)
 * @param {number} episode
 * @returns {{ version: string, slot: number, known: number[] } | null}
 */
export function parentSpecialSlot (media, mappings, parentMappings, episode) {
  if (!['OVA', 'ONA', 'SPECIAL'].includes(String(media?.format || '').toUpperCase())) return null
  const parent = extrasParentMedia(media)
  if (!parent?.id || Number(parentMappings?.mappings?.anilist_id) !== Number(parent.id)) return null
  const seasonZero = (record) => Object.values(record?.episodes || {}).filter((row) => Number(row?.seasonNumber) === 0 &&
    Number(row?.episodeNumber) > 0).map((row) => Number(row.episodeNumber))
  const tvdb = Number(parentMappings?.mappings?.thetvdb_id)
  const ownRow = mappings?.episodes?.[episode]
  // The extra's own row counts only in the parent's TVDB series: another series' season 0 is another list.
  const own = mappings?.mappings?.anidb_id != null && tvdb > 0 && Number(mappings?.mappings?.thetvdb_id) === tvdb &&
    Number(ownRow?.seasonNumber) === 0 && Number(ownRow?.episodeNumber) > 0 ? Number(ownRow.episodeNumber) : null
  const slot = own ?? parentSpecialSeriesRow(media, mappings, parentMappings, episode)?.tvdbSpecial ?? null
  if (!(slot > 0)) return null
  const known = [...new Set([...seasonZero(parentMappings), ...(own != null ? seasonZero(mappings) : []), slot])].sort((a, b) => a - b)
  return { version: PARENT_SPECIAL_SLOT_VERSION, slot, known }
}
