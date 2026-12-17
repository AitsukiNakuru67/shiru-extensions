/**
 * Resolve a parsed Nyaa release against a GrabTarget (title + episode + relations).
 */
import { dotWordRespelled, episodeListItemLine, releaseMatchesTargetTitles, unaccountedDerivativeMarker, namesTargetDerivative, releaseSeasonFromTitle, releaseSeasonSpan, releaseEpisodeSpan, partSplitNumber, releaseStatedPartAnyForm, numberBelongsToTitle, explicitSeasonFromTitle, seasonTokenFromReleaseTitle, releaseHeadlineNamesTarget, romanSeasonIsTitleIdentity, arabicSeasonIsTitleIdentity, compoundBrandDigitIsTitleIdentity, movieInstallmentFromRelease, isFranchiseCompleteMoviePack, stripFranchisePackMarkers, stripFilmInstallmentMarkers, franchiseHeadTitles, anthologyListsTargetTitle, releaseAliasNamesTarget, releaseAliasNamesSibling, headlineAddsInstallment, lineAddsInstallment, releaseAliasSegments, releaseNamesInstallmentFilm, releaseCarriesNativeTitle, releaseCarriesNativeInstallmentTitle, headlineBesideNativeAlias, seasonWordsOnlyInOwnName, extraInstallmentNumber, extraSeriesEpisode, namedInstallments, foldAlnum, latinMatchForm, stripSeasonWords, stripReleaseNoise, decodeHtmlEntities } from './titleNormalize.js'
import { parseReleaseTitle } from '../../anime/anitomyParse.js'
import { isVideoFilePath } from '../../anime/videoFiles.js'
import { explicitEpisodeFromTitle } from '../../anime/episodeFromName.js'
import { maskLiteralTargetTitles } from '../../anime/titleOwnedTokens.js'
import { extrasParentTitles, extrasKindFromTitles, releaseMatchesExtrasKind, releaseMatchesExtrasParent, targetCanUseExtrasParent } from './baselineOrSearch.js'
import { mapEpisode, findSourceMappingTo } from './relations.js'
import { allowedSearchEpisodes, countsOn, isMultiEpisode, prologueFirstKey, serialFormat, formatOf, relatedOf, serialPrequel, titlesOf, serialSequel, namesOnlyAKind } from './episodeMapping.js'
import { parseEpisodeField, episodeFieldCoversTarget, seadexAllowsMissingEpisode } from './episodeField.js'
import { catalogOwnSeason, chainRunHolds, filmTypography, targetInstallment, ownDeclaredSeason, ownSpelling, releaseTypeset, statedEpisode, verifyBenchmarkCandidate, keyCatalogSeason, bracketedRunningNumber, ownNamesAside, seasonLabelCountsOn, seasonRepeatedRun, countedOnInKeyWeek, pairedRelatedTitleBundle, commaListedMoviePackOwnSubtitleCandidate, standaloneSingleVideoGluedKindVersionCandidate, singleVideoSlashBilingualKindAnnotatedOwnTitleTranslatedLeafCandidate, franchiseNumberedInstallmentListPackCandidate, crossoverDashNormalizedSingleVideoCandidate, parentBundledSpecialsExactColonSubtitleCandidate, parentTvPackSoleSpecialMatchingParentHeadCandidate, prequelPackExactOwnTitleExtraCandidate, relatedSeriesPackSpecialsSubfolderSolePreviewCandidate, standaloneMovieSingleVideoExactTitleOvaTaggedCandidate, parentPackExactMainRunPlusZeroPilotSpecialCandidate, franchiseHeadMovieExactYearUniqueSingleVideoCandidate, jpDaiPrefixBoukenSingleVideoCandidate, parentExactYearMovieExactSubtitleOneWordDiffCandidate, crossoverFranchisePackOtherAnimeSpecialZeroCandidate, pairedRomanPrequelSequelExactYearSpanCompiledSingleVideoCandidate, parentMoviePackTwoVideoDistinctiveWordsShortCandidate, sequelTvSeriesNumberSpanPackOwnArcSubtitleCandidate, festivalShortsPackExactSubtitleMovieCandidate, cgFestivalShortsPackParentTitle3dMovieCandidate, brandCmCommercialSingleVideoFuzzyLocationCandidate, seasonTwoSoleOneEpOvaNumberedOva2SingleVideoCandidate, characterTvSpecialsBonusPackExactOwnTitleShortCandidate } from './benchmarkVerifier.js'
import { countedKeyNumber, discSourced, explicitTitleYears, ownTitleList, nameSeasonOneCountsOn, nativeKey, releaseTitlePrefix, sharedNameIndex, sharedOpening, titleOpenings, titleOpeningCuts, ownTitleSeasonOne, ownerNumberingRunsOn, ownerOffAirAt, premieredAfter, prequelNumberingContinues, publishedWhileAiring, weeklyAiringDoubt, spacedLeaf, seasonPartPriorEpisodes, ownTitleWithOwnSubtitle, canonicalTitle } from './aliasOwnership.js'
import { inspectionEra } from './inspectionEra.js'

/**
 * Season the release states in a way an alias cannot withdraw, or null.
 *
 * Read by `aliasOwnsSeason`, which exists for the container shape: `Catch! Teenieping
 * Season 4 (Star Catch! Teenieping)` numbers the *umbrella*, and the parenthetical is
 * the only thing naming the entry, so the container's season tag has to yield. This
 * function is the exception to that — the season the release states about *itself*.
 *
 * Two shapes carry it, and the second is why this term never fired.
 *
 * 1. Inside the segment that names the target: `(Kimi to Boku … Season 02)`. Compared on
 *    the season-stripped fold as well as the raw one, because a segment still carrying
 *    its season words never folds equal to the bare title — the old exact-fold test
 *    excluded precisely the segments it was looking for.
 * 2. In a segment of its *own*: `Nanatsu no Taizai (The Seven Deadly Sins) (Season 3)`,
 *    `… | Season 02`, `… - Season 4 (S04)`. `releaseAliasSegments` splits parentheticals
 *    apart, so the season was never in the same segment the alias matched and this
 *    returned null for every release written that way. That is the entire
 *    `soft_pack_fallback` population — 27 rows, every one of them TV, reaching rank 38:
 *    `[fig] Konosuba S03` for season-1 KonoSuba, `hchcsen`'s JoJo Golden Wind box for
 *    `JoJo no Kimyou na Bouken (TV)`, `[DB] [Oshi no Ko] 3rd Season`, Oregairu `Kan`.
 *
 * A segment that is *nothing but* a season names no work, so it cannot be some other
 * work's container tag — it qualifies this release, and the alias has nothing to
 * overrule. A season glued to the headline's own name phrase is the container case and
 * stays waived, which is what keeps Tiniping working.
 *
 * The standalone reading is taken only above season 1, and that bound is the claim being
 * made rather than a fitted threshold. `Season N` for N>1 asserts that N-1 seasons of the
 * named work already exist, which a first-season target contradicts. `Season 1` asserts
 * nothing — every work's first season is its first — so it cannot contradict a target
 * whose season number belongs to a different counting. The mined corpus holds the case:
 * `[Anime Time] Bleach: Thousand-Year Blood War (Season 1) (2022) [BD]` is the entry, and
 * ani.zip numbers that entry season **17** of Bleach. Reading its `(Season 1)` as a
 * competing claim refused the release for the work it is actually of. Every row this
 * function was written to catch states 2, 3, 4 or 5, so the bound costs the fix nothing.
 */
function matchingAliasDeclaresSeason (releaseTitle, targetTitles) {
  const wanted = new Set()
  for (const t of targetTitles || []) {
    const fa = foldAlnum(t)
    if (fa.length >= 6) wanted.add(fa)
  }
  if (!wanted.size) return null
  let namesTargetSomewhere = false
  let standalone = null
  for (const seg of releaseAliasSegments(releaseTitle)) {
    const stripped = stripSeasonWords(seg)
    const declared = explicitSeasonFromTitle(seg)
    const fromWords = stripped.season
    const season = Number.isFinite(declared) && declared > 0
      ? declared
      : (Number.isFinite(fromWords) && fromWords > 0 ? fromWords : null)
    const fa = foldAlnum(seg)
    const faStripped = foldAlnum(stripped.body)
    if (
      (fa.length >= 6 && wanted.has(fa)) ||
      (faStripped.length >= 6 && wanted.has(faStripped))
    ) {
      namesTargetSomewhere = true
      if (season != null) return season
      continue
    }
    if (season != null && season > 1 && !faStripped && standalone == null) standalone = season
  }
  return namesTargetSomewhere ? standalone : null
}

/**
 * Whether a batch / complete pack could satisfy this target at all.
 *
 * Always, unless the caller explicitly opts out. A pack is a legitimate way to get the
 * episode — it is just a worse one, because it downloads a whole season to watch one
 * episode. That is a *ranking* judgement, not an eligibility one, and it lives in the
 * sort engine (`episodeSpanRank`), which puts every single episode above every pack.
 *
 * Gating eligibility on list status instead used to mean a currently-watching show with
 * no single on the index came back empty-handed while a perfectly good batch sat there.
 * @param {import('./types.js').GrabTarget} target
 */
export function packsAreAcceptable (target) {
  return target.allowPackFallback !== false
}

/**
 * @param {import('./types.js').GrabTarget} target
 * @returns {number | null}
 */
function targetPartHint (target) {
  const blob = [
    target.title,
    target.english,
    target.displayTitle,
    ...titlesOf(target),
    ...(target.searchQueries || [])
  ]
    .filter(Boolean)
    .join(' ')
  return partSplitNumber(blob)
}

const REMAKE = /\b(?:remakes?|reboots?|reimagining|reimagined)\b/i

/** A bracket claiming a different work (`[Remake]`) for a target no title of which is one; a direct relation's qualifier in one
 * (`Dragon Ball Z` + `[Kai]`) is the verifier's sibling evidence. */
const bracketedRemake = (line, target) => !titlesOf(target).some((title) => REMAKE.test(title)) &&
  [...String(line || '').matchAll(/\[([^\]]+)\]/g)].some((match) => REMAKE.test(match[1]))

/**
 * Per-target resolution memo.
 *
 * A single search resolves the same pool three times — the acceptability gate, the pick,
 * and the modal's own ranking pass — with the same target and the same rows. Benchmarked,
 * those three passes are 71% of all CPU the search spends. The work is deterministic, so
 * the repeats are pure waste.
 *
 * Keyed by the *target object identity* rather than a constructed string: a target is
 * built once per search and never mutated, so identity is exactly the right scope, and a
 * WeakMap lets the whole table go when the search ends. Constructing a key from target
 * fields would risk two different targets colliding on the same key, which is the one
 * failure mode that would silently mis-resolve releases.
 * @type {WeakMap<object, Map<string, any>>}
 */
const RESOLVE_CACHE = new WeakMap()
/** Set to compare cached vs uncached decisions — see the match-form cache for the same idea. */
const RESOLVE_CACHE_OFF = typeof process !== 'undefined' && !!process.env?.SHIRU_NO_RESOLVE_CACHE

/** @type {WeakMap<object, object>} */
const KIND_WORDLESS_TARGETS = new WeakMap()
const OWN_TITLE_LISTS = ['titles', 'rawSearchTitles', 'nativeTitles', 'mappingTitles']
/**
 * The target without its own titles that are only a kind word (`namesOnlyAKind`: AniList's `Specials` for Usagi Drop Mini Story),
 * where the era has it (inspectionEra.js `kindWordNoName`, profile v95): such a title names no work, and read as one it let every
 * other work's `... Specials` line through the title gate (`[nekotan] Kobato. S00E01-E08 Specials`). One view per target, so the
 * per-target cache keys it like any other.
 * @param {any} target
 */
function withoutKindWordTitles (target) {
  if (!inspectionEra().kindWordNoName || !target || typeof target !== 'object') return target
  const known = KIND_WORDLESS_TARGETS.get(target)
  if (known) return known
  const lists = OWN_TITLE_LISTS.filter((key) => Array.isArray(target[key]) && target[key].some((title) => typeof title === 'string' && namesOnlyAKind(title)))
  const view = lists.length
    ? { ...target, ...Object.fromEntries(lists.map((key) => [key, target[key].filter((title) => !(typeof title === 'string' && namesOnlyAKind(title)))])) }
    : target
  KIND_WORDLESS_TARGETS.set(target, view)
  return view
}

/**
 * True when the target is a single-entry work in a format AniList never seasons, and states
 * neither a season nor an episode of its own.
 *
 * For these, the `want`/`seasonEp` defaults of 1 below are placeholders, not facts. The
 * release, meanwhile, inherits both numbers from the franchise it was ripped alongside:
 * `Star Blazers Space Battleship Yamato S13E00 … Chronicle 2202` states season 13 episode 0
 * for what AniList files as a standalone film. Comparing a defaulted 1 against a stated 13
 * throws away the only release of the only thing the entry describes — and the title match
 * that got the row this far is already the whole of its identity.
 *
 * Excluded the moment either number is a fact rather than a default: an explicit
 * `seasonHint` makes the season comparison real, and `absoluteEpisode > 1` marks a numbered
 * instalment (Break Blade 5, the Kara no Kyoukai chapters) where telling one film from the
 * next is the entire job.
 *
 * @param {any} target
 * @returns {boolean}
 */
function targetHasNoNumberingOfItsOwn (target) {
  const fmt = formatOf(target)
  if (fmt !== 'MOVIE' && fmt !== 'SPECIAL' && fmt !== 'OVA' && fmt !== 'ONA') return false
  if (Number(target?.episodes) > 1) return false
  if (Number(target?.latestAired) > 1) return false
  if (Number(target?.nextEpisode) > 1) return false
  const season = Number(target?.seasonHint)
  if (Number.isFinite(season) && season > 0) return false
  const abs = Number(target?.absoluteEpisode)
  if (Number.isFinite(abs) && abs > 1) return false
  // A TV-slot synonym (`Episode 14`) is real numbering — without this, every parent
  // series episode would soft-accept via the single-entry waiver.
  const tvSlot = Number(target?.tvSlotEpisode)
  if (Number.isFinite(tvSlot) && tvSlot > 1) return false
  return true
}

/**
 * The release spells one of the target's full, reasonably distinctive titles somewhere on the
 * line. This is intentionally stricter than ordinary title matching: a franchise head can be
 * enough to discover a release, but it is not enough to assign a TVDB `SxxE00` bonus to a
 * one-entry film or OVA.
 *
 * @param {string} line
 * @param {string[]} titles
 * @returns {boolean}
 */
function releaseCarriesFullTargetTitle (line, titles) {
  const releaseKey = foldAlnum(line)
  if (!releaseKey) return false
  return (titles || []).some((title) => {
    const key = foldAlnum(title)
    return key.length >= 8 && releaseKey.includes(key)
  })
}

/** The head of a title before its subtitle (`Show` of `Show: Subtitle`, `Show -Subtitle-`, `Show - Subtitle`). */
const titleHead = (title) => /^(.*?\p{L}.*?)\s*(?:[:：]|\s[-–—~])\s*(?=\S)/u.exec(String(title || '').trim())?.[1] || null

/**
 * A headline that is the head of one of the target's own titles (`titleHead`) or one of their openings (`titleOpeningCuts`:
 * `Kino no Tabi - The Beautiful World`, which the 2003 series' title opens with too), on a line stating the target's own start
 * year, when no other work of that head related to it or answering to its names premiered that year.
 * @param {string} line
 * @param {string} headline the parsed title
 * @param {any} target
 */
function headWithOwnYear (line, headline, target) {
  const year = Number(target?.year)
  const head = foldAlnum(headline)
  if (!(year > 0) || head.length < 6 || !explicitTitleYears(line).includes(year)) return false
  if (!ownTitleList(target).some((title) => foldAlnum(titleHead(title)) === head ||
    titleOpeningCuts(title).some((opening) => foldAlnum(opening) === head))) return false
  return !relatedOf(target).some((relation) => Number(relation?.year) === year && titlesOf(relation).some((title) => foldAlnum(title).startsWith(head))) &&
    !(target?.aliasOwners || []).some((owner) => Number(owner?.year) === year && Number(owner?.id) !== Number(target?.anilistId) && foldAlnum(String(owner.key || '').split('|')[0]).startsWith(head))
}

/**
 * A headline that is one of the target's own title openings (`titleOpenings`: `Gorilla no Kami` of `Gorilla no Kami kara Kago
 * sareta Reijou wa …`), stating no season or part of its own. Words are compared by their letters, so a hyphen or an apostrophe
 * may split them differently (`Yuusha-kei ni Shosu` of `Yuusha Kei ni Shosu: …`).
 * @param {string} headline the parsed title
 * @param {any} target
 */
function ownTitleOpening (headline, target) {
  const head = foldAlnum(headline)
  if (head.length < 10 || foldAlnum(stripSeasonWords(headline).body) !== head || partSplitNumber(headline) != null) return false
  return titleOpenings(target).some((opening) => foldAlnum(opening) === head)
}

/**
 * A later installment named by its franchise's name and its own season (`Shin no Nakama S2` for `Shin no Nakama ja Nai to Yuusha
 * no Party wo Oidasareta node, … 2nd`, `Gochuumon wa Usagi Desu ka S3`): the line's name, its season words off, is the first
 * whole words of one of the target's own Latin titles and of a prequel's, its season the target's, and it went out in
 * the key's airing week when no other work answering to the name could have aired the number (`weeklyAiringDoubt`). A first
 * installment's openings are `ownTitleOpening`'s.
 * @param {string} line the release line
 * @param {string} headline the parsed title
 * @param {any} target
 * @param {number | null} episode the stated episode
 * @param {number | null} published epoch ms
 */
function franchiseNameWithOwnSeason (line, headline, target, episode, published) {
  const want = Number(target?.seasonHint)
  if (!(want > 1) || !(Number(episode) >= 1) || !(published > 0) || partSplitNumber(headline) != null) return false
  const { body, season } = stripSeasonWords(headline)
  const wordsOf = (text) => (String(text || '').normalize('NFKD').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(' ')
  const head = wordsOf(body)
  const own = ownTitleList(target)
  // Its own season, or one its catalog names declare (`catalogOwnSeason`: `… To the Top 2nd Season` of `Haikyuu!! TO THE TOP 2`).
  if (season !== want && !catalogOwnSeason(target, season, episode)) return false
  const leads = (titles) => (titles || []).some((title) => wordsOf(title) === head || wordsOf(title).startsWith(`${head} `))
  const prequels = relatedOf(target).filter((relation) => relation?.relationType === 'PREQUEL' && leads(relation.titles))
  if (head.replace(/ /g, '').length < 4 || !leads(own) || !prequels.length) return false
  // AniList's chain running on past the prequels (`Tokyo Ghoul:re 2`: 36 keys before it, 12 of them `Tokyo Ghoul:re`'s) puts
  // earlier installments under a head shorter than every prequel's name: its season is theirs (`Tokyo Ghoul S2`, `√A`).
  const before = prequels.reduce((sum, relation) => sum + (Number(relation.episodes) || 0), 0)
  if (Number(target?.chainEpisodes) > before && !prequels.some((relation) => titlesOf(relation).some((title) => wordsOf(stripSeasonWords(title).body) === head))) return false
  return weeklyAiringDoubt(target, { lines: [line], episode: Number(episode), season }, published) == null
}

/**
 * `Persona 4 - 01` of `Persona 4 the Animation`: the line's whole name is an own title up to its number, words running on after
 * it, so the number is the name's, not a season. Not an opening other catalog works' titles open with too (`sharedOpening`:
 * `Danganronpa 3 - 01`, either half of the third season), nor where a serial work related to the target opens a title so and had
 * premiered when the line went out; an undated line proves nothing.
 * @param {string} line
 * @param {any} target
 * @param {number | null} number the number the season reader lifted
 * @param {number | null} published epoch ms
 */
function numberedNameOpensOwnTitle (line, target, number, published) {
  const name = foldAlnum(stripReleaseNoise(String(line || '')))
  if (!(number > 1) || !name || !(published > 0)) return false
  const opening = (title) => { const m = new RegExp(String.raw`^(.*[A-Za-z])\s+${number}\s+[A-Za-z]`).exec(String(title || '')); return m && foldAlnum(`${m[1]} ${number}`) === name ? `${m[1]} ${number}` : null }
  const opens = (titles) => (titles || []).some(opening)
  const own = ownTitleList(target).map(opening).filter(Boolean)
  return own.length > 0 && !own.some(sharedOpening) &&
    !relatedOf(target).some((relation) => serialFormat(relation) && opens(relation.titles) && !premieredAfter(relation, published))
}

/**
 * A direct serial prequel's own name with the target's absolute number past both counts (`Mushoku Tensei - 17` for the second
 * part's episode 6 after an 11-episode first part): a group numbering on from the prequel, and no local reading is left. Only
 * when the target's own title opens with that name, the line states no season, and no other related work that could hold the
 * number answers to it (by its title, or the head before its subtitle) and had premiered when the line went out.
 * @param {string} headline the parsed title
 * @param {any} target
 * @param {number} episode the stated episode
 */
function prequelNameNumbersOn (headline, target, episode, line, published) {
  const head = foldAlnum(headline)
  const count = Number(target?.episodes)
  // Past its own count, or posted in the key's week before its own episode of that number aired (`Mushoku Tensei - 12` for the
  // 12-episode second part's key 1: `weeklyAiringDoubt`).
  // A count AniList does not know yet (a show still airing): the number counted on to the key in a line out in the key's own week
  // (`countedOnInKeyWeek`, by the dates the target carries) stands where "past its own count" does.
  const inKeyWeek = countedOnInKeyWeek(target, episode, published)
  if (head.length < 4 || !(count > 0 || inKeyWeek) || stripSeasonWords(headline).season != null ||
    !(episode > count || inKeyWeek || weeklyAiringDoubt(target, { lines: [line], episode, season: null }, published) == null)) return false
  // Named by its title or by the head before its subtitle; another work too short to hold the number names nothing here.
  const names = (relation) => titlesOf(relation).filter((title) => foldAlnum(title) === head || foldAlnum(titleHead(title)) === head)
  const named = relatedOf(target).filter((relation) => names(relation).length)
  // The prequel numbers from 1 under that name: none of its titles there states a later season or part (`… Part 2`).
  const prequels = named.filter((relation) => serialPrequel(relation) && Number(relation.episodes) > 0 &&
    names(relation).every((title) => !(stripSeasonWords(title).season > 1) && !(partSplitNumber(title) > 1)))
  return prequels.length === 1 && named.every((relation) => relation === prequels[0] || Number(relation?.episodes) < episode || premieredAfter(relation, published)) &&
    episode - Number(prequels[0].episodes) === Number(target?.nextEpisode) &&
    (target?.rawSearchTitles || []).some((title) => foldAlnum(title).length > head.length && foldAlnum(title).startsWith(head))
}

/** A sequel out by `published` whose own title states season `season` (`Kengan Ashura Season 2` after `Kengan Ashura Part 2`): the season is not the target's. */
const relatedStatesSeason = (target, season, published = null) => relatedOf(target).some((relation) => relation?.relationType === 'SEQUEL' &&
  !premieredAfter(relation, published) && titlesOf(relation).some((title) => stripSeasonWords(title).season === season))

/**
 * `Mushishi S2` for the entry TVDB counts as season 2: the headline is a direct serial prequel's own name, and the season it
 * states is this entry's; or, out before any serial sequel had premiered, this entry's own part (`Mushoku Tensei S2`, a group's
 * name for `Part 2`).
 * @param {string} headline the parsed title, its season appended (`Mushishi S2`)
 * @param {any} target
 * @param {number | null} published
 */
function prequelNamedSeason (headline, target, published) {
  const m = /^(.*\S)\s+S(\d{1,2})$/i.exec(String(headline || '').trim())
  const n = Number(m?.[2])
  // The target's season, or one its own catalog names declare where TVDB numbers it on (`ownDeclaredSeason`).
  const want = m && (n === Number(target?.seasonHint) || ownDeclaredSeason(target, n) ||
    (n === targetPartHint(target) && !relatedOf(target).some((relation) => relation?.relationType === 'SEQUEL' && serialFormat(relation) && !premieredAfter(relation, published)))) ? n : 0
  if (!(want > 1)) return false
  const head = foldAlnum(m[1])
  return head.length >= 4 && !relatedStatesSeason(target, want, published) && relatedOf(target).some((relation) => relation?.relationType === 'PREQUEL' &&
    serialFormat(relation) && titlesOf(relation).some((title) => foldAlnum(title) === head))
}

/**
 * A shared franchise-head alias is appropriate for searching, not for unattended ownership.
 * If a related AniList entry explicitly has the same literal title, a release naming only that
 * title is indeterminate: it might be the target or the related entry. Accept it only when the
 * release also literally names an alias unique to this target. This is intentionally exact
 * fold identity; a longer target alias is the positive fact that resolves the ambiguity.
 * A related entry with fewer episodes than the release states cannot be what it names, except
 * a direct serial prequel whose numbering may carry on into the target (`Show - 15` after a
 * 13-episode first season, inside the target's own count, may be the target's episode 2), and
 * a serial work whose own numbering may run on into its own sequel (`Show - 26` after a
 * 25-episode remake is that remake's second season: `ownerNumberingRunsOn`).
 */
function releaseOnlyNamesSharedRelatedAlias (releaseTitle, target, episode = null, publishedAt = null) {
  const relationKeys = new Set()
  const statedSeason = seasonTokenFromReleaseTitle(releaseTitle)
  // A line stating the target's own year (`Fairy Tail (2014) - 03`) names no relation of another year; a torrent names no relation that
  // premiered after it was published, nor, published while the target's episode aired, one then off the air.
  const ownYear = Number(target?.year)
  const statesOwnYear = ownYear > 0 && explicitTitleYears(releaseTitle).includes(ownYear)
  const onAir = Number.isFinite(episode) && publishedWhileAiring(target, publishedAt, releaseTitle)
  const ownLaterSeason = statedSeason > 1 && statedSeason === Number(target?.seasonHint) && !relatedStatesSeason(target, statedSeason)
  for (const relation of Array.isArray(target?.relatedTitles) ? target.relatedTitles : []) {
    if (Number(relation?.episodes) > 0 && Number.isFinite(episode) && episode > Number(relation.episodes) &&
        !prequelNumberingContinues(target, relation, episode, Number.isFinite(statedSeason) ? statedSeason : null) &&
        !ownerNumberingRunsOn(target, relation, episode)) continue
    if (statesOwnYear && Number(relation?.year) > 0 && Number(relation.year) !== ownYear) continue
    if (premieredAfter(relation, publishedAt) || (onAir && ownerOffAirAt(relation, Number(publishedAt)))) continue
    // A line stating the target's own later season (`Solo Leveling S02E05`), which no sequel's title states, names no prequel series.
    if (ownLaterSeason && serialPrequel(relation)) continue
    // Nor, stating TVDB's own season and number of the target's key (`Show s03e01`), an extra or film of the name, which TVDB
    // files among its specials.
    if (ownLaterSeason && !serialFormat(relation) && Number(target?.mappedSeason) === statedSeason && Number.isFinite(episode) &&
        episode === Number(target?.mappedEpisode)) continue
    for (const title of Array.isArray(relation?.titles) ? relation.titles : []) {
      const key = foldAlnum(title)
      if (key.length >= 6) relationKeys.add(key)
    }
  }
  if (!relationKeys.size) return false

  const targetKeys = new Set(
    [...(Array.isArray(target?.titles) ? target.titles : []), ...(Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : [])]
      .map((title) => foldAlnum(title))
      .filter((key) => key.length >= 6)
  )
  const shared = new Set([...targetKeys].filter((key) => relationKeys.has(key)))
  if (!shared.size) return false
  const specific = new Set([...targetKeys].filter((key) => !shared.has(key)))

  const texts = [
    releaseTitle,
    stripReleaseNoise(releaseTitle),
    stripSeasonWords(stripReleaseNoise(releaseTitle)).body,
    ...releaseAliasSegments(releaseTitle)
  ]
  const literal = new Set(texts.map((value) => foldAlnum(value)).filter((key) => key.length >= 6))
  return [...literal].some((key) => shared.has(key)) &&
    ![...literal].some((key) => specific.has(key))
}

function releaseHasUnanchoredSingleWordAlias (identityTitle, target) {
  const identityKey = value => foldAlnum(value) || String(value).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const literalTitles = (target.rawSearchTitles?.length ? target.rawSearchTitles : target.titles || []).filter(Boolean)
  const singleWordAliases = literalTitles.filter(title => /^[A-Za-z]{3,}$/.test(String(title).trim()))
  if (!singleWordAliases.some(alias => new RegExp(`(?:^|[^A-Za-z])${String(alias).trim()}(?=$|[^A-Za-z])`, 'i').test(identityTitle))) return false
  // Translated aliases cannot disable this check. Keep the original listing so
  // parsing cannot erase an unowned prefix such as Re: before identity checks.
  const cornerQuoted = releaseCarriesNativeTitle(identityTitle, target.nativeTitles)
    ? [...String(identityTitle || '').matchAll(/[「『]([^「」『』]+)[」』]/g)].map((m) => m[1].trim()).filter(Boolean)
    : []
  const segments = [identityTitle, ...releaseAliasSegments(identityTitle), ...identityTitle.split(/\s+\+\s+/), ...cornerQuoted]
  // Whether `text` opens with `words`, read by their letters: a hyphen or an apostrophe splits words differently on each
  // side (`Kaihatsu-bu` / `Kaihatsubu`, `Shoten'in` / `Shotenin`, `Ooyuki Umi` / `Ooyukiumi`), so the folded text has to
  // start with the folded words and reach their end on one of its own word boundaries.
  // A word is read without a particle's or a plural's spelling (`Sekai o` / `Sekai wo`, `Twintails` / `Twintail`).
  const wordKey = (word) => { const key = identityKey(word); return key === 'wo' ? 'o' : key.length >= 5 ? key.replace(/s$/, '') : key }
  // R485-1: Multi-word literal title opening with Hepburn long-vowel drift (`Chou`↔`Cho`) or `Robo`↔`Robot`.
  const hepburnRoboKey = (word) => {
    const key = identityKey(word).replace(/ou|oo/g, 'o').replace(/uu/g, 'u').replace(/^robots?$/, 'robo')
    return key === 'wo' ? 'o' : key.length >= 5 ? key.replace(/s$/, '') : key
  }
  const opensBy = (text, words, keyOf) => {
    const want = words.map(keyOf).join('')
    let seen = ''
    for (const word of want ? String(text).match(/[\p{L}\p{N}]+/gu) || [] : []) {
      seen += keyOf(word)
      if (seen === want) return true
      if (!want.startsWith(seen)) return false
    }
    return false
  }
  const opensWith = (text, words) => opensBy(text, words, identityKey) || opensBy(text, words, wordKey) || (words.length >= 2 && opensBy(text, words, hepburnRoboKey))
  const relatedKeys = new Set(relatedOf(target).flatMap((relation) => relation?.titles || []).map(identityKey))
  // A phrase a dash opens whose words are mostly the target's own (`Ebiten - Koritsu Ebisugawa Koukou Tenmon-Bu`, the own subtitle respelled).
  const ownWords = new Set(literalTitles.flatMap((title) => String(title).match(/\p{L}+/gu) || []).map(identityKey))
  const opensOwnWords = (phrase) => {
    const words = (phrase.match(/\p{L}+/gu) || []).slice(0, 3).map(identityKey)
    return words.length > 0 && words.filter((word) => ownWords.has(word)).length * 2 >= words.length
  }
  return !segments.some(segment => {
    const stripped = stripReleaseNoise(segment).trim()
    // R497-3: Leading parenthesized group tag `(Group) Multi Word Title ...` (before any `[...]`, matching line 478)
    // is no part of the work's name for multi-word literal title anchoring either.
    const strippedNoLeadParen = /^\s*\([^)]*\)\s*\S/.test(String(segment))
      ? stripReleaseNoise(String(segment).replace(/^\s*\([^)]*\)(?:\s*\[[^\]]*\])*\s*(?:[-–—]\s+)?/, '')).trim()
      : ''
    const line = stripSeasonWords(stripped).body || stripped
    return literalTitles.some(alias => {
      const catalogHead = String(alias).split(/[:：]/)[0].match(/[\p{L}\p{N}]+/gu) || []
      // A multiword catalog head may name a parent package (`Code Geass`), even when a short alternate alias is only its final word
      // (`geass`). Existing installment checks and file proof still determine eligibility of that pack.
      if (/[:：]/.test(String(alias)) && catalogHead.length > 1 && (opensWith(stripped, catalogHead) || (strippedNoLeadParen && opensWith(strippedNoLeadParen, catalogHead)))) return true
      const literalWords = String(alias).trim().match(/[\p{L}\p{N}]+/gu) || []
      // Preserve catalog-owned Roman numerals and other literal title words.
      if (literalWords.length > 1 && (opensWith(stripped, literalWords) || (strippedNoLeadParen && opensWith(strippedNoLeadParen, literalWords)))) return true
      // R688-1: Titles with Unicode multiplication sign `×` (`Jinzou Konchuu Kabutoborg V×V`) also anchor releases spelling ASCII `x` (`VxV`).
      if (/×/.test(String(alias))) {
        const timesWords = String(alias).replace(/×/g, 'x').trim().match(/[\p{L}\p{N}]+/gu) || []
        const strippedTimes = stripped.replace(/×/g, 'x')
        const strippedNoLeadTimes = strippedNoLeadParen ? strippedNoLeadParen.replace(/×/g, 'x') : ''
        if (timesWords.length > 1 && (opensWith(strippedTimes, timesWords) || (strippedNoLeadTimes && opensWith(strippedNoLeadTimes, timesWords)))) return true
      }
      const label = stripSeasonWords(stripReleaseNoise(alias)).body || alias
      const words = String(label).trim().match(/[\p{L}\p{N}]+/gu) || []
      if (words.length === 1) {
        if (identityKey(label) && identityKey(line) === identityKey(label)) return true
        // Scene metadata and episode subtitles follow an explicit boundary.
        // A plain next title word (`Monster Eater`) does not create one. The line's leading group tags, bracketed or one in
        // parentheses before them, and a dash after them are no part of its name (`(Group)_Show_-_06`, `[Group] - Show 02`); a
        // parenthesis after a tag is (`[Group] (Other) Show 02`).
        const rawSegment = String(segment).replace(/_/g, ' ').replace(/^(?:\s*\([^)]*\))?(?:\s*\[[^\]]*\])*\s*(?:[-–—]\s+)?/, '').trim()
        const first = rawSegment.match(/^([\p{L}\p{N}]+)(.*)$/u)
        if (!first || identityKey(first[1]) !== identityKey(label)) return false
        // Nor where it runs on into another work's name: a number before another number or a subtitle (`Tensura 2 02`, `Show 2
        // Ep.6`: an installment, unless the target's season), a phrase a dash opens no own title spells (`Tsurune - The Linking Shot -
        // 02`), or a related work's title or a name the shared index gives other works only (`Tensura 2 - 02`, `DMDP Part 2 02`); a
        // number a dash sets apart is the episode (`Show - 2`).
        const installment = /^[\s.!]*([2-9]|[1-9]\d)(?:\s+(?:ep\.?\s*)?\d|\s*:\s*\p{L})/iu.exec(first[2])
        if ((installment && Number(installment[1]) !== Number(target.seasonHint)) ||
          (/^\s+[-–—]\s+(?!(?:ep(?:isodes?)?|sp|specials?|ova|oad)\.?\s*\d|(?:ep(?:isodes?)?|sp|specials?|ova|oad|(?:the\s+)?(?:movie|film)s?|gekijou?ban|batch|complete|season|part|tv|subs?|dub(?:bed)?|s\d)\b|vol(?:ume)?\.?\s*\d)\p{L}{2,}/iu.test(first[2]) &&
            !opensOwnWords(first[2].split(/[[(\d]/)[0]))) return false
        const tokens = rawSegment.match(/[\p{L}\p{N}]+/gu)
        for (let end = 2; end <= Math.min(tokens.length, 6); end++) {
          const key = tokens.slice(0, end).map(identityKey).join('')
          const owners = sharedNameIndex().get(`${key}|1|1`) || []
          if (!(end === 2 && /^\d+$/.test(tokens[1]) && /^\s*[-–—]/.test(first[2])) && (relatedKeys.has(key) ||
            (owners.length && !owners.some((owner) => owner.id === Number(target.anilistId))))) return false
        }
        // A version tag after the name is copy too (`Akira v2 [BDRip]`). A series' format word before its numbers is the series'
        // (`[ARR] Bakegyamon TV 01-51`, `Yoshimune TV 01-24`), as `(TV)` is.
        const after = ['TV', 'TV_SHORT'].includes(String(target?.format || '')) ? first[2].replace(/^\s+TV(?=\s*(?:[-–—]\s*)?\d)/i, '') : first[2]
        return /^(?:\s*[-–—|[(]|[\s.!]*\d|[\s.!]+(?:S\d|E\d|EP\b|Ep\.?\s*\d|v\d{1,2}\b|episodes?\b|seasons?\b|parts?\b|cour\b|complete\b|batch\b|collection\b|OVA\b|OAD\b|OAV\b|dvd(?:rip|iso|remux)?\b|bd(?:rip|remux|mv)?\b|blu-?ray\b|web-?(?:dl|rip)\b|hdtv\b|ldrip\b|vhsrip\b|x26[45]\b|h\.?26[45]\b|hevc\b|avc\b|av1\b|xvid\b|divx\b))/i.test(after)
      }
      return words.length > 1 && opensWith(line, words)
    })
  })
}

/**
 * Whether a release line names the target by one of its own titles exactly, punctuation and all (`... | Gintama.` for `Gintama.`), as a
 * part of its own (an alias segment), that no related work bears, and names no related work by a title of its own.
 * @param {string} release
 * @param {any} target
 */
function namesExactOwnTitle (release, target) {
  const written = (title) => String(title || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
  const related = new Set(relatedOf(target).flatMap((relation) => titlesOf(relation)).map(written).filter(Boolean))
  const own = new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.nativeTitles || [])]
    .map(written).filter((title) => title.length >= 3 && !related.has(title)))
  const segments = releaseAliasSegments(release).map(written)
  return segments.some((segment) => own.has(segment)) && !segments.some((segment) => related.has(segment))
}

/** A count of extras joined on after a run (`& 4 specials`, `+ 3 OVAs`, `and 2 movies`). */
const EXTRAS_COUNT = /\s*(?:[&+,]|\band\b)\s*\d{1,2}\s+(?:specials?|sps?|ovas?|oads?|onas?|extras?|movies?|films?|shorts?|bonus(?:es)?)\b/gi

/**
 * @param {import('./types.js').ParsedRelease} parsed
 * @param {import('./types.js').GrabTarget} target
 * @param {{ seadex?: boolean, host?: string, releaseTitle?: string, sourceAnilistId?: number }} [opts]
 * @returns {Promise<{ ok: true, episode: number } | { ok: false, reason: import('./types.js').SkipReason }>}
 */
/**
 * Round 23 (coordinator 2026-11-11): a pack stating no episode, named by the one earlier part of the target's season by that part's own
 * name (`[AniArchive] Shaonian Bai Ma Zui Chun Feng [www][1920x1080][HEVC]` for `Shaonian Bai Ma Zui Chun Feng Part 2`; `No Doubt in Us
 * S01 VOSTFR ...` for `Liang Bu Yi Part 2`), may hold the target's run after the earlier part's: its files decide (the manifest verifier's
 * both-parts numbering and slot names). Not where the line states a part, or a season other than the target's own (TVDB's, else its own
 * name's, none: 1).
 */
function earlierPartPackName (release, target) {
  const earlier = relatedOf(target).filter(serialPrequel)
  const mappedPrior = earlier.length === 1 && Number(earlier[0].episodes) > 0 &&
    Number(target?.mappedEpisode) > 0 && Number(target?.nextEpisode) > 0 &&
    Number(target.mappedEpisode) === Number(earlier[0].episodes) + Number(target.nextEpisode)
    ? Number(earlier[0].episodes) : 0
  const prior = Number(target?.priorPartEpisodes) > 0 ? Number(target.priorPartEpisodes)
    : (Number(seasonPartPriorEpisodes(target)) || mappedPrior)
  if (!(prior > 0)) return false
  if (earlier.length !== 1 || Number(earlier[0].episodes) !== prior) return false
  const own = [target?.title, target?.english, ...ownTitleList(target)].filter(Boolean).map(canonicalTitle).find((c) => c.base && c.part > 1)
  const ownSeason = Number(target?.mappedSeason) > 0 ? Number(target.mappedSeason) : (own?.season ?? 1)
  const line = canonicalTitle(releaseTitlePrefix(release))
  const season = line.season ?? seasonTokenFromReleaseTitle(release)
  if (!line.base || line.part != null || releaseStatedPartAnyForm(releaseTitlePrefix(release)) != null || (season != null && season !== ownSeason)) return false
  return titlesOf(earlier[0]).some((title) => { const c = canonicalTitle(title); return c.base === line.base && (c.part == null || c.part === 1) && (c.season ?? 1) === ownSeason })
}

export async function resolveReleaseToTarget (parsed, target, opts = {}) {
  target = withoutKindWordTitles(target)
  // A line naming an own title in another romanization (`Prisma Ilya`, `Fundo no Shinpan`) that fails as written is read with that
  // title in its place; not one naming a film by an own title its film word splits (`filmTypography`), which the verifier reads so first.
  const asWritten = decodeHtmlEntities(opts.releaseTitle || '') || parsed?.raw?.file_name || ''
  // A line listing episodes and runs (`Show 3, 5, 9-10, ..., 55-81`), which the parser reads by one of its items, failing as written is
  // read through the item holding the key (`episodeListItemLine`: `Show 55-81`).
  // `Dot Hack` for the target's own `.hack` (`dotWordRespelled`): read with the dot written back.
  const dotLine = !opts.dotRead && asWritten ? dotWordRespelled(asWritten, [target?.title, target?.english, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]) : asWritten
  if (dotLine && dotLine !== asWritten) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, dotRead: true })
    if (written.ok) return written
    const dotted = await resolveReleaseToTarget(await parseReleaseTitle(dotLine), target, { ...opts, releaseTitle: dotLine, dotRead: true })
    return dotted.ok ? dotted : written
  }
  // R464-2: Spanish/Portuguese/Italian fansubs abbreviate `Temporada <N>` as `T<N>` alongside an explicit
  // Romance-language tag (`[KnF] Nanami-chan T2 [DVDRip 404p] [Spanish Sub]`). Try as written first; only
  // when that fails and no target literal title carries `T<N>`, reread standalone `T<N>` as `S<N>`.
  const romanceSeasonLine = (() => {
    if (opts.romanceSeasonRead || !asWritten) return asWritten
    if (!/\b(?:spanish|espa[nñ]ol|castellano|latino|sub[\s._-]*esp|vose|portugu[eê]s|pt[\s._-]*br|sub[\s._-]*pt|italiano|sub[\s._-]*ita)\b/i.test(asWritten)) return asWritten
    const m = /(?<=[\s._-])T0*([1-9]\d?)(?=$|[\s._\-\[\(])/.exec(asWritten)
    if (!m) return asWritten
    const n = Number(m[1])
    const targetTitles = [target?.title, target?.english, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    if (targetTitles.some((lt) => new RegExp(`\\bT0*${n}\\b`, 'i').test(String(lt || '')))) return asWritten
    return asWritten.replace(/(?<=[\s._-])T0*([1-9]\d?)(?=$|[\s._\-\[\(])/, `S${n}`)
  })()
  if (romanceSeasonLine && romanceSeasonLine !== asWritten) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, romanceSeasonRead: true })
    if (written.ok) return written
    const reread = await resolveReleaseToTarget(await parseReleaseTitle(romanceSeasonLine), target, { ...opts, releaseTitle: romanceSeasonLine, romanceSeasonRead: true })
    return reread.ok ? reread : written
  }
  // A pack naming how many extras it holds after its run (`Kobo-chan TV 1-63 & 4 specials`): the parser takes the count for an episode
  // (`["1-63", "4"]`) and a season (`4 specials`); failing as written, a series target's line is read without the count (round 20 case:
  // 19585 Kobo-chan, 59 answers). Not an extras target's: for it the count is what the pack holds (season adjudication corpus: `Angel Beats!
  // (2010) 1-13 + 2 OVA` stays refused for the specials entry).
  // Nor a series with a related series of its own: the line's other numbers may be the only mark of which season it holds (corpus 182205-282:
  // `Slime ... Complete 01-24 + Recap + 2 OADs` stays refused for the 2026 season).
  const serialFormats = ['TV', 'TV_SHORT', 'ONA']
  const seriesTarget = serialFormats.includes(String(target?.format || '')) && !(Number(target?.seasonHint) > 1) &&
    !relatedOf(target).some((relation) => serialFormats.includes(String(relation?.format || '')))
  const extrasCountLine = !opts.extrasCountRead && asWritten && seriesTarget ? asWritten.replace(EXTRAS_COUNT, ' ').replace(/\s+/g, ' ').trim() : asWritten
  if (extrasCountLine && extrasCountLine !== asWritten) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, extrasCountRead: true })
    if (written.ok) return written
    const counted = await resolveReleaseToTarget(await parseReleaseTitle(extrasCountLine), target, { ...opts, releaseTitle: extrasCountLine, extrasCountRead: true })
    return counted.ok ? counted : written
  }
  const listLine = !opts.listRead && asWritten ? episodeListItemLine(asWritten, [target?.nextEpisode, target?.absoluteEpisode]) : null
  if (listLine) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, listRead: true })
    if (written.ok) return written
    const listed = await resolveReleaseToTarget(await parseReleaseTitle(listLine), target, { ...opts, releaseTitle: listLine, listRead: true })
    return listed.ok ? listed : written
  }
  // A run written with its season on both ends (`S01E01-S01E12`), which the parser reads by its first episode alone: failing as written,
  // it is read in the form stating the season once (`seasonRepeatedRun`: `S01E01-E12`), parsed again so the run is the line's episodes.
  const runLine = !opts.runRead && asWritten ? seasonRepeatedRun(asWritten) : asWritten
  if (runLine && runLine !== asWritten) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, runRead: true })
    if (written.ok) return written
    const run = await resolveReleaseToTarget(await parseReleaseTitle(runLine), target, { ...opts, releaseTitle: runLine, runRead: true })
    return run.ok ? run : written
  }
  // A file numbered twice (benchmarkVerifier.js `bracketedRunningNumber`: `One Piece S13E15 (0436)`, key 436 in the catalogue's season
  // 13) and an aside listing only the target's own names (`ownNamesAside`): failing as written, the line is read in its plain form.
  const plainLine = !opts.plainRead && asWritten ? (bracketedRunningNumber(asWritten, target) || ownNamesAside(asWritten, target)) : null
  if (plainLine) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, plainRead: true })
    if (written.ok) return written
    const plain = await resolveReleaseToTarget(await parseReleaseTitle(plainLine), target, { ...opts, releaseTitle: plainLine, plainRead: true })
    return plain.ok ? plain : written
  }
  // Installment words are read in their one form (`releaseTypeset`: `2nd Cour` is `Cour 2`).
  if (releaseTypeset(asWritten, target) !== asWritten) {
    return resolveReleaseToTarget({ ...parsed, animeTitle: releaseTypeset(parsed?.animeTitle || '', target) }, target, { ...opts, releaseTitle: releaseTypeset(asWritten, target) })
  }
  if (!opts.spellingRead && asWritten && ownSpelling(asWritten, target) !== asWritten && filmTypography(asWritten, target) === asWritten) {
    const written = await resolveReleaseToTarget(parsed, target, { ...opts, spellingRead: true })
    if (written.ok) return written
    return resolveReleaseToTarget({ ...parsed, animeTitle: ownSpelling(parsed?.animeTitle || '', target) }, target,
      { ...opts, spellingRead: true, releaseTitle: ownSpelling(asWritten, target) })
  }
  // `host` and `seadex` change the outcome (they relax the episode/season gates), and the parsed title is what everything else keys
  // off, so all three belong in the key.
  const cacheKey = RESOLVE_CACHE_OFF || !target || typeof target !== 'object'
    ? null
    // `episodeAddressed` belongs in the key: the same release can arrive both from the
    // episode endpoint and from the series one, and the two get different answers.
    : `${opts.host || ''}|${opts.seadex ? 1 : 0}|${opts.filesPending ? 1 : 0}|${Number(opts.sourceAnilistId) || ''}|${opts.episodeAddressed ? 1 : 0}|${opts.pubDate || ''}|${parsed?.animeTitle || ''}|${opts.releaseTitle || parsed?.raw?.file_name || ''}`
  if (cacheKey) {
    const perTarget = RESOLVE_CACHE.get(target)
    const hit = perTarget?.get(cacheKey)
    if (hit) return hit
  }
  let result = await resolveReleaseToTargetUncached(parsed, target, opts)
  const rawLine629 = decodeHtmlEntities(opts.releaseTitle || '') || parsed.raw?.file_name || parsed.fileName || parsed.animeTitle || ''
  if (result.ok && !opts.seadex && opts.host !== 'seadex' &&
      releaseHasUnanchoredSingleWordAlias(rawLine629, target) &&
      !namesAnthologyProjectMainTitle(rawLine629, target) &&
      !(inspectionEra().extraFileProof && (namesMovieShortOwnTitle(rawLine629, target) || isCreatorCommaAnthologyYearRange(rawLine629, target) || isCreatorWorksDashCommaAnthology(rawLine629, target) || namesUltraShortPromoOwnTitle(rawLine629, target) || isNativeAnchoredBilingualYearPack(rawLine629, target) || isBrandColonExactSpanStandalonePack(rawLine629, target) || isLeadingStoryPrefixDroppedExactOwnTitleEp(rawLine629, target) || isRlIyFirstWordOwnTitle(rawLine629, target) || isKatakanaLetterNameHyphenOwnTitle(rawLine629, target) || isParentPrefixedDistinctiveOwnTitle(rawLine629, target)))) {
    result = { ok: false, reason: 'no_match' }
  }
  if (cacheKey) {
    let perTarget = RESOLVE_CACHE.get(target)
    if (!perTarget) { perTarget = new Map(); RESOLVE_CACHE.set(target, perTarget) }
    perTarget.set(cacheKey, result)
  }
  return result
}

function isParentPrefixedDistinctiveOwnTitle (release, target) {
  if (!inspectionEra().extraFileProof || !release || !target) return false
  if (!['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target))) return false
  const parents = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT')
  if (!parents.length) return false
  const clean = String(release).normalize('NFKC')
    .replace(/\.[^./\\]{2,4}$/, '')
    .replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
    .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '')
    .trim()
  const sep = /^(.+?)\s*(?:-|–|—|:|：)\s+(.+?)$/.exec(clean)
  if (!sep) return false
  const lf = foldAlnum(sep[1])
  const rf = foldAlnum(sep[2])
  const relAllFolds = new Set(relatedOf(target).flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean))
  const parHit = lf.length >= 6 && parents.some((p) => (p.titles || []).some((pt) => foldAlnum(pt) === lf))
  const ownHit = rf.length >= 8 && !relAllFolds.has(rf) && ownTitleList(target).some((ot) => foldAlnum(ot) === rf)
  return parHit && ownHit
}

function isRlIyFirstWordOwnTitle (release, target) {
  if (!inspectionEra().extraFileProof || !release || !target) return false
  if (Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  if (relatedOf(target).length || (target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const rlIy = (w) => foldAlnum(w).replace(/r/g, 'l').replace(/y/g, 'i')
  const ownAll = [target?.title, target?.english, ...(target?.titles || []), ...(target?.rawSearchTitles || [])].filter(Boolean)
  const firstWords = [...new Set(ownAll.map((t) => String(t || '').trim().split(/[\s,.:;!?()[\]]+/)[0]).filter((w) => /^[A-Za-z]{3,}$/.test(w)))]
  const relFold = foldAlnum(String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, ''))
  return ownAll.some((t) => {
    const m = /^([A-Za-z]{3,})\s+(.+)$/.exec(String(t || '').trim())
    if (!m) return false
    const restWords = m[2].replace(/[()[\]]/g, ' ').trim().split(/\s+/).filter(Boolean)
    const restFold = foldAlnum(m[2])
    if (restWords.length < 3 || restFold.length < 12) return false
    const fwKey = rlIy(m[1])
    return firstWords.some((alt) => foldAlnum(alt) !== foldAlnum(m[1]) && rlIy(alt) === fwKey && relFold.includes(foldAlnum(alt) + restFold))
  })
}

const KATAKANA_LETTER_PREFIX_MAP = {
  p: { kana: /ぴー|ピー/, roman: 'pi' },
  b: { kana: /びー|ビー/, roman: 'bi' },
  d: { kana: /でぃー|ディー/, roman: 'di' },
  t: { kana: /てぃー|ティー/, roman: 'ti' },
  g: { kana: /じー|ジー/, roman: 'ji' },
  c: { kana: /しー|シー/, roman: 'shi' },
  v: { kana: /ゔぃー|ヴイー|ブイ/, roman: 'vi' },
  z: { kana: /ずぃー|ズィー/, roman: 'zi' }
}

function isKatakanaLetterNameHyphenOwnTitle (release, target) {
  if (!inspectionEra().extraFileProof || !release || !target) return false
  if (!(Number(target?.episodes) >= 2)) return false
  const tid = Number(target?.anilistId)
  if (relatedOf(target).filter((r) => Number(r?.id) !== tid && !['MANGA', 'NOVEL', 'ONE_SHOT'].includes(formatOf(r))).length > 0) return false
  if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== tid)) return false
  const natives = (target?.nativeTitles || []).map((s) => String(s || '').normalize('NFKC'))
  if (!natives.length) return false
  const relFold = foldAlnum(String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, ''))
  const ownAll = [target?.title, target?.english, ...(target?.titles || []), ...(target?.rawSearchTitles || [])].filter(Boolean)
  for (const t of ownAll) {
    const s = String(t || '').normalize('NFKC').trim()
    if (s.split(/\s+/).filter(Boolean).length < 3 || foldAlnum(s).length < 14) continue
    const m = /(^|[\s:])([PBDTGCVZ])-([A-Za-z]{4,})/i.exec(s)
    if (!m) continue
    const spec = KATAKANA_LETTER_PREFIX_MAP[m[2].toLowerCase()]
    if (!spec || !natives.some((nt) => spec.kana.test(nt))) continue
    const alt = `${s.slice(0, m.index)}${m[1]}${spec.roman}-${m[3]}${s.slice(m.index + m[0].length)}`
    const altFold = foldAlnum(alt)
    if (altFold.length >= 15 && relFold.includes(altFold)) return true
  }
  return false
}

function isLeadingStoryPrefixDroppedExactOwnTitleEp (release, target) {
  if (!inspectionEra().extraFileProof || !release || !target) return false
  if (!['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const wanted = Number(target?.nextEpisode)
  if (!(wanted >= 1 && wanted <= Number(target.episodes))) return false
  const clean = String(release || '').normalize('NFKC')
    .replace(/\.[^./\\]+$/, '')
    .replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '')
    .replace(/[_.]+/g, ' ')
    .trim()
  const em = new RegExp(`^(.+?)\\s*[-–—]\\s*0*${wanted}(?:v\\d+)?(?=$|[\\s\\[(])`).exec(clean)
  if (!em || /\b(?:OVA|OAD|SP|Special|Movie|Film|Recap|Preview)\b/i.test(clean)) return false
  const stemF = foldAlnum(em[1])
  if (stemF.length < 12) return false
  const relFolds = relatedOf(target).filter((r) => ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)) || Number(r?.episodes) >= 2).flatMap((r) => r?.titles || []).map(foldAlnum).filter(Boolean)
  return (target?.titles || []).some((ot) => {
    const m = /^(?:(?:The\s+)?Adventures\s+of|The\s+(?:Story|Legend|Tales)\s+of)\s+(.+)$/i.exec(String(ot || '').normalize('NFKC').trim())
    return m && foldAlnum(m[1]) === stemF && !relFolds.some((rf) => rf === stemF)
  })
}

function isBrandColonExactSpanStandalonePack (release, target) {
  if (!inspectionEra().extraFileProof || !release || isVideoFilePath(release)) return false
  if (!['ONA', 'TV_SHORT', 'TV'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  if (relatedOf(target).some((r) => r?.relationType && !['CHARACTER', 'MUSIC'].includes(r.relationType) && formatOf(r) !== 'MUSIC')) return false
  if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const span = releaseEpisodeSpan(String(release), ownTitleList(target))
  if (!span || span.lo !== 1 || span.hi !== Number(target.episodes)) return false
  const noGroup = String(release).replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
  const bm = /^[^:：]{2,30}[:：]\s*([A-Za-z0-9][A-Za-z0-9 '&-]{4,40}?)(?=\s+0*1\s*[-~–—])/i.exec(noGroup)
  if (!bm) return false
  const postFk = foldAlnum(bm[1])
  return postFk.length >= 6 && ownTitleList(target).some((lt) => foldAlnum(lt) === postFk)
}

function isNativeAnchoredBilingualYearPack (release, target) {
  if (!inspectionEra().extraFileProof || !release || isVideoFilePath(release)) return false
  const y = Number(target?.year)
  if (!(y >= 1950) || !new RegExp(`(?<!\\d)${y}(?!\\d)`).test(String(release))) return false
  const natives = (target?.nativeTitles || []).map((n) => String(n || '').trim()).filter((n) => n.length >= 3 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(n))
  return natives.some((n) => String(release).includes(n))
}

function isCreatorCommaAnthologyYearRange (release, target) {
  if (!inspectionEra().extraFileProof || !release || isVideoFilePath(release)) return false
  if (!['MOVIE', 'OVA', 'SPECIAL'].includes(formatOf(target)) || Number(target?.episodes) !== 1 || !(Number(target?.year) > 1950)) return false
  if (relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r)))) return false
  if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const sp = String(release || '').replace(/[._]/g, ' ')
  const ym = /\((19\d\d|20\d\d)\s*[-–—]\s*(19\d\d|20\d\d)\)/.exec(sp)
  if (!ym) return false
  const y1 = Number(ym[1]), y2 = Number(ym[2]), ty = Number(target.year)
  if (!(y1 <= ty && ty <= y2 && y2 - y1 >= 3)) return false
  const colonIdx = sp.indexOf(':', ym.index + ym[0].length - 1)
  if (colonIdx < 0) return false
  const tail = sp.slice(colonIdx + 1).replace(/\s+[-–—]\s+\d{3,4}p.*$/i, '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
  const items = tail.split(/\s*,\s*/).map((x) => foldAlnum(x)).filter((f) => f.length >= 4)
  if (items.length < 3) return false
  const ownFks = ownTitleList(target).map(foldAlnum).filter((f) => f.length >= 7)
  return ownFks.some((fk) => items.includes(fk))
}

/**
 * R513-1: Unparenthesized `<Creator> Works <y1>-<y2> - item1, item2, ..., itemK` anthology
 * (`[Abystoma] Mirai Mizue Works 2003-2010 - Minamo, ..., Modern, Fantastic Cell (DVD 480p)`)
 * where `y1 <= target.year <= y2`, target is a 1-ep `MOVIE`/`ONA`/`OVA` with no serial relations,
 * and a `>=5`-alnum own literal title (with no rival `aliasOwners` owning it) appears as an exact
 * comma-delimited item (`creatorWorksYearRangeCommaListSingleVideoFile` proves the exact file).
 */
function isCreatorWorksDashCommaAnthology (release, target) {
  if (!inspectionEra().extraFileProof || !release || isVideoFilePath(release)) return false
  if (!['MOVIE', 'ONA', 'OVA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const tYear = Number(target?.year) || 0
  if (!(tYear >= 1950 && tYear <= 2099)) return false
  if (relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 2)) return false
  const cm = /\bworks\b[^-–—]*\b(19\d{2}|20\d{2})\s*[-–—]\s*(19\d{2}|20\d{2})\b[^-–—]*[-–—]\s*(.+)$/i.exec(String(release))
  if (!cm) return false
  const y1 = Number(cm[1]); const y2 = Number(cm[2])
  if (!(tYear >= y1 && tYear <= y2 && y2 >= y1)) return false
  const listRaw = cm[3].replace(/\s*\([^)]*\)\s*$/g, '').replace(/\s*\[[^\]]*\]\s*$/g, '')
  const items = listRaw.split(/\s*,\s*/).map((s) => foldAlnum(s)).filter((f) => f.length >= 3)
  if (items.length < 3) return false
  const tid = Number(target?.anilistId)
  const rivalKeys = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean)
  const ownFks = ownTitleList(target).map(foldAlnum).filter((f) => f.length >= 3 && !rivalKeys.includes(f))
  return ownFks.some((fk) => items.includes(fk))
}

/** @param {any} parsed @param {any} target @param {any} opts */
async function resolveReleaseToTargetUncached (parsed, target, opts = {}) {
  // Anitomy reads the count of `Show OVA 4 - 01` (the extras series) as the episode; the marker after it is. With no marker, it is the
  // episode unless the target's own names carry that installment (`Show OVA 2` for the second OVA series).
  const line = decodeHtmlEntities(opts.releaseTitle || '') || parsed?.raw?.file_name || ''
  const extraSeries = extraSeriesEpisode(line)
  const installment = extraSeries?.installment ?? extraInstallmentNumber(line)
  if (installment > 1 && Number(parsed?.episodeNumber) === installment && (extraSeries ||
      namedInstallments([...titlesOf(target), ...(target?.rawSearchTitles || [])]).has(installment) ||
      seasonTwoSoleOneEpOvaNumberedOva2SingleVideoCandidate(line, target, opts?.publishedAt))) {
    parsed = { ...parsed, episodeNumber: extraSeries ? String(extraSeries.episode) : undefined }
  }
  // R122-2: Calendar/era abbreviations like `C.E. 73` are not episode numbers (`Gundam SEED C.E. 73 Stargazer + MSV Astray OVAs`).
  if (inspectionEra().extraFileProof && parsed?.episodeNumber != null && !Array.isArray(parsed.episodeNumber)) {
    const epStr = String(parsed.episodeNumber).trim()
    if (/^\d{1,4}$/.test(epStr)) {
      const n = Number(epStr)
      const eraRe = new RegExp(`\\b[A-Za-z]\\.E\\.\\s*0*${n}(?!\\d)`, 'i')
      if (eraRe.test(line)) {
        const withoutEra = line.replace(/\b[A-Za-z]\.E\.\s*\d{1,4}(?!\d)/gi, ' ')
        if (!new RegExp(`(?<!\\d)0*${n}(?!\\d)`).test(withoutEra)) {
          parsed = { ...parsed, episodeNumber: undefined }
        }
      }
      // R223-4: A literal `<S>x<E>` token inside the target's own title (`3x3 EYES Seima Densetsu`) is parsed by
      // anitomy as season S episode E (`EYES Seima Densetsu S3`, `ep: 3`); clear both when `<S>x<E>` belongs to an
      // own title and stripping it (+ audio track counts like `2.0x3`, `AC3x2`) leaves no standalone episode number.
      const xSeason = Number(parsed?.animeSeason)
      if (parsed.episodeNumber != null && xSeason > 0 && n > 0 && !isVideoFilePath(line)) {
        const xRe = new RegExp(`(?:^|[^A-Za-z0-9])0*${xSeason}[x×]0*${n}(?![0-9])`, 'i')
        if (xRe.test(line) && ownTitleList(target).some((lt) => xRe.test(String(lt || '')))) {
          const stripped = line
            .replace(new RegExp(`(?:^|[^A-Za-z0-9])0*${xSeason}[x×]0*${n}(?![0-9])`, 'gi'), ' ')
            .replace(/\b(?:AC3|AAC|FLAC|OPUS|DTS|EAC3|MP3|\d\.\d)x\d+\b/gi, ' ')
            .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
          if (!new RegExp(`(?<!\\d)0*${n}(?!\\d)`).test(stripped)) {
            const rawHead = line.replace(/^\s*\[[^\]]+\]\s*/, '').replace(/\s*[([].*$/, '').trim()
            parsed = {
              ...parsed,
              episodeNumber: undefined,
              animeSeason: undefined,
              animeTitle: rawHead.length >= 4 ? rawHead : parsed.animeTitle,
            }
          }
        }
      }
      // R224-2: Uploader catalog serial after parenthesized year-range + resolution + uppercase tag
      // (`[SÖSU NO FANSUB] MACROSS 7 DYNAMITE (1997-1998)(1456X1080) TXEMARIA MCSS - 13 ...`) on a multi-ep pack:
      // clear `episodeNumber` when `n > target.episodes` and `n` only appears in that catalog tag.
      if (parsed.episodeNumber != null && !isVideoFilePath(line) && Number(target?.episodes) >= 2 &&
          Number(target?.year) > 1950 && n > Number(target.episodes)) {
        const y = Number(target.year)
        const catTagRe = new RegExp(`\\(${y}\\s*[-–—]\\s*\\d{4}\\)\\s*\\(\\d{3,4}x\\d{3,4}\\)[^\\n]*\\b[A-Z]{2,}\\s*[-–—]\\s*0*${n}(?!\\d)`, 'i')
        if (catTagRe.test(line)) {
          const stripped = line.replace(new RegExp(`\\b[A-Z]{2,}\\s*[-–—]\\s*0*${n}(?!\\d)`, 'gi'), ' ')
            .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
          if (!new RegExp(`(?<!\\d)0*${n}(?!\\d)`).test(stripped)) {
            parsed = { ...parsed, episodeNumber: undefined }
          }
        }
      }
    }
  }
  // R122-6: Combined first-installment + sequel-2 bundle (`Hatsu Inu (1-2of2) / Hatsu Inu 2 (1-2of2)`): anitomy parses
  // the sequel's `2` as episode 2; clear it so the bundle proceeds as a pack for manifest subfolder verification.
  if (inspectionEra().extraFileProof && String(parsed?.episodeNumber || '').trim() === '2' && listedSequelBundlePack(line, target)) {
    parsed = { ...parsed, episodeNumber: undefined }
  }
  // R123-2: Multi-year anthology pack listing a year-titled OVA/SPECIAL/ONA (`Pikachu no Fuyuyasumi 1999, 2000, 2001 (OVA 1-7)`):
  // clear the combined anthology episode span so subfolder verification proves the exact year-titled run.
  if (inspectionEra().extraFileProof && Array.isArray(parsed?.episodeNumber) && yearTitledAnthologyPack(line, target)) {
    parsed = { ...parsed, episodeNumber: undefined }
  }
  // R225-1: Combined multi-group batch where the main series span precedes `+ [Group] <extraEps>`
  // (`[SubsAnon] Zombie-Loan 01 - 11 + [Shinsen-Subs] 12 & 13 (Unofficial Batch)`): anitomy parses only the trailing
  // extra episodes (`['12', '13']`) and swallows `01 - 11 +` into `animeTitle`. When the pre-`+` headline explicitly
  // states the target's full run `01 - <episodes>`, restore the main episode span and clean `animeTitle`.
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) && Array.isArray(parsed?.episodeNumber) &&
      Number(target?.episodes) >= 2 && Number(parsed.episodeNumber[0]) > Number(target.episodes)) {
    const epN = Number(target.episodes)
    const prePlus = line.split(/\s*\+\s*/)[0] || ''
    const spanRe = new RegExp(`^(.+?)\\s+0*1\\s*[-–~]\\s*0*${epN}\\s*$`)
    const m = spanRe.exec(prePlus.replace(/^\s*\[[^\]]+\]\s*/, '').trim())
    if (m && foldAlnum(m[1]).length >= 4) {
      parsed = { ...parsed, episodeNumber: ['1', String(epN)], animeTitle: m[1].trim() }
    }
  }
  // R663-1: Spaced tilde episode range (`[English]Hiyokoi Special 1 ~ 3 (2012) Updated`): anitomy splits `1 ~ 3`
  // across `animeTitle` (`"Hiyokoi Special 1 ~"`) and `episodeNumber` (`"3"`), rejecting interior episodes as
  // `wrong_episode`. When `animeTitle` ends with `<lo> ~` (`1 <= lo < hi <= target.episodes`) and the raw listing
  // literally states `<lo> ~ <hi>`, restore the true span `['<lo>', '<hi>']` and cleaned `animeTitle`.
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) &&
      parsed?.episodeNumber != null && !Array.isArray(parsed.episodeNumber) &&
      Number(target?.episodes) >= 2 && typeof parsed?.animeTitle === 'string') {
    const m663 = /^(.+?)\s+0*(\d{1,3})\s*[~～]\s*$/.exec(parsed.animeTitle.trim())
    const hiStr = String(parsed.episodeNumber).trim()
    if (m663 && /^\d{1,3}$/.test(hiStr)) {
      const lo = Number(m663[2])
      const hi = Number(hiStr)
      if (lo >= 1 && lo < hi && hi <= Number(target.episodes) && foldAlnum(m663[1]).length >= 4 &&
          new RegExp(`(?<!\\d)0*${lo}\\s*[~～]\\s*0*${hi}(?!\\d)`).test(line)) {
        parsed = { ...parsed, animeTitle: m663[1].trim(), episodeNumber: [String(lo), String(hi)] }
      }
    }
  }
  // R248-1: Subtitled TV-ordinal batch (`<Head> TV<K> - <ExtendedSubtitle> 1-<N>`, e.g.
  // `Huyao Xiao Hongniang TV3 - Wangquan Fugui 1-13`): anitomy reads `TV<K>` as `episodeNumber: "<K>"` and
  // swallows `- <ExtendedSubtitle> 1-<N>` into `episode_title`. When `<Head>` matches a colon-subtitled own title
  // `<Head>: <OwnSub>` whose `>= 6`-char `<OwnSub>` is unique across all related works and opens `<ExtendedSubtitle>`
  // at a word boundary, and `1-<N>` is a near-full/full run (`ceil(0.8 * episodes) <= N <= episodes`), restore the
  // true episode span `['1', '<N>']` and `<Head>: <OwnSub>` title for verification.
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) &&
      parsed?.episodeNumber != null && !Array.isArray(parsed.episodeNumber) &&
      ['ONA', 'TV'].includes(formatOf(target)) && Number(target?.episodes) >= 6) {
    const cleaned248 = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').trim()
    const m248 = /^(.+?)\s+TV\s*0*([1-9]\d?)\s*[-–—]\s*(.+?)\s+0*1\s*[-–~]\s*0*(\d{1,3})\s*$/i.exec(cleaned248)
    if (m248 && Number(parsed.episodeNumber) === Number(m248[2])) {
      const epN = Number(target.episodes)
      const hi = Number(m248[4])
      const headFold = foldAlnum(m248[1])
      const extSub = m248[3].trim()
      const extSubFold = foldAlnum(extSub)
      if (hi >= 2 && hi <= epN && hi >= Math.ceil(epN * 0.8) && headFold.length >= 10 && extSubFold.length >= 6) {
        const relAllFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
        const relSubFolds = relatedOf(target).flatMap((r) => titlesOf(r)).flatMap((t) => {
          const cm = /^[^:：]+[:：]\s*(.+)$/.exec(String(t || '').trim())
          const sf = cm ? foldAlnum(cm[1]) : ''
          return sf.length >= 5 ? [sf] : []
        })
        const matchedOwn = ownTitleList(target).map((t) => /^([^:：]+)[:：]\s*(.+)$/.exec(String(t || '').trim())).find((cm) => {
          if (!cm) return false
          const ownHead = cm[1].trim()
          const ownSub = cm[2].trim()
          const ownSubFold = foldAlnum(ownSub)
          if (foldAlnum(ownHead) !== headFold || ownSubFold.length < 6) return false
          if (relAllFolds.some((rf) => rf.includes(ownSubFold))) return false
          const subStartRe = new RegExp(`^${ownSub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|\\s)`, 'i')
          if (!subStartRe.test(extSub)) return false
          return !relSubFolds.some((rsf) => rsf !== ownSubFold && extSubFold.includes(rsf))
        })
        if (matchedOwn) {
          parsed = { ...parsed, episodeNumber: ['1', String(hi)], animeTitle: `${matchedOwn[1].trim()}: ${matchedOwn[2].trim()}` }
        }
      }
    }
  }
  // R413-2: Main-season pack listing explicit season + bounded extras span (`[Gecko] Cat's Tea - S01 + Specials 1-5 + Extra (E5.5) [BATCH]`):
  // anitomy lifts the extras' `1-5` as `episodeNumber: ['1', '5']` and appends `+ Specials` to `animeTitle`.
  // When target is a non-extra serial (`TV`/`TV_SHORT`/`ONA`) and NO main-series episode span exists outside that
  // `+ Specials/OVAs/SPs/Extras` clause, clear the borrowed extras span so the main season batch proceeds to manifest verification.
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) && Array.isArray(parsed?.episodeNumber) &&
      parsed.episodeNumber.length === 2 && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target))) {
    const spaced413 = String(line || '').replace(/[._]/g, ' ')
    const m413 = /(?:^|[\s\-–—\[(\/])(?:S0*\d{1,2}(?:\s*[-–—~]\s*S?0*\d{1,2})?|Season\s*0*\d{1,2}(?:\s*[-–—~]\s*0*\d{1,2})?)(?![E\d])\s*[+&]\s*(?:Specials?|OVAs?|OADs?|OAVs?|SPs?|Extras?|OMAs?|Movies?|Films?)\s*0*(\d{1,3})\s*[-~–—]\s*0*(\d{1,3})(?!\d)/i.exec(spaced413)
    if (m413 && Number(parsed.episodeNumber[0]) === Number(m413[1]) && Number(parsed.episodeNumber[1]) === Number(m413[2])) {
      const rest413 = spaced413.slice(0, m413.index) + ' ' + spaced413.slice(m413.index + m413[0].length)
      if (!releaseEpisodeSpan(rest413, ownTitleList(target))) {
        const cleanTitle413 = String(parsed.animeTitle || '')
          .replace(/\s*[+&]\s*(?:Specials?|OVAs?|OADs?|OAVs?|SPs?|Extras?|OMAs?|Movies?|Films?)\s*$/i, '')
          .replace(/\s+/g, ' ')
          .trim()
        parsed = { ...parsed, episodeNumber: undefined, ...(cleanTitle413 ? { animeTitle: cleanTitle413 } : {}) }
      }
    }
  }
  // R432-4: Multi-season bare ampersand pack (`Growing Up (天天成长记) 1&2 (CHN)`) for sequel target (`seasonHint >= 2`,
  // `episodes >= 4`): anitomy lifts `1&2` as `episodeNumber: ['1', '2']`. When the line carries a base title + CJK native
  // base title and `1&<hi>` (`hi >= seasonHint`, not preceded by `-`/`ep`/`e`/`#`), clear the lifted episodeNumber so
  // manifest verification selects the exact season subfolder (`天天成长记Ⅱ/天天成长记Ⅱ - 07`).
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) && Array.isArray(parsed?.episodeNumber) &&
      parsed.episodeNumber.length === 2 && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) &&
      Number(target?.seasonHint) >= 2 && Number(target?.episodes) >= 4) {
    const sh432 = Number(target.seasonHint)
    const m432 = /(?<![\-–—#]|ep\.?\s*|e)\b0*1\s*&\s*0*(\d{1,2})\b(?!\s*[-~–—]\s*\d)/i.exec(String(line || ''))
    if (m432 && Number(parsed.episodeNumber[0]) === 1 && Number(parsed.episodeNumber[1]) === Number(m432[1]) &&
        Number(m432[1]) >= sh432 && Number(m432[1]) <= 6 &&
        /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]{2,}/u.test(String(line || ''))) {
      parsed = { ...parsed, episodeNumber: undefined }
    }
  }
  // R415-3 / R699-1: Non-video bilingual `/` OR parenthesized `(<Native>)` pack carrying an exact unique `>= 6`-char CJK
  // `nativeTitles` entry (or base CJK title before `第2季`) with no episode number on the native side
  // (`Balala The Fairies 5 Enchanted Sea Firefly Castle / 巴啦啦小魔仙之魔法海萤堡 (web) (CHN)` or
  // `Balala The Fairies 4 Over the Rainbow (巴啦啦小魔仙之飞越彩灵堡) (CHN)`):
  // anitomy lifts the bare mid-title series ordinal (`4`/`5`) before the translated subtitle as `episodeNumber`; clear it
  // so manifest inspection verifies the exact native episode file.
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) && Number(target?.episodes) >= 2 &&
      parsed?.episodeNumber != null && !Array.isArray(parsed.episodeNumber)) {
    const epN415 = Number(parsed.episodeNumber)
    if (Number.isInteger(epN415) && epN415 >= 1 && epN415 <= 12) {
      const stripSeasonCjk699 = (s) => String(s || '').normalize('NFKC').trim().replace(/\s*第\s*[0-9一二三四五六七八九十]+\s*[季部期]$/, '').trim()
      const relNativeSet = new Set(relatedOf(target).flatMap((r) => [...(r?.nativeTitles || []), ...(r?.titles || [])]).map((s) => String(s || '').trim()).filter(Boolean))
      const ownNatives = [...new Set((target?.nativeTitles || []).flatMap((s) => {
        const raw = String(s || '').trim()
        const base = stripSeasonCjk699(raw)
        return base && base !== raw ? [raw, base] : [raw]
      }).filter((s) => s.length >= 6 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s) && !relNativeSet.has(s)))]
      let preNative415 = null
      if (String(line || '').includes('/')) {
        const slashParts = String(line || '').split(/\s*\/\s*/)
        const nativeSegIdx = slashParts.findIndex((seg) => ownNatives.some((nt) => {
          const idx = seg.indexOf(nt)
          if (idx < 0) return false
          const after = seg.slice(idx + nt.length)
          return !/^\s*(?:[-–—]\s*\d|第?\s*\d+\s*[話话集]|ep\.?\s*\d)/i.test(after)
        }))
        if (nativeSegIdx > 0) preNative415 = slashParts.slice(0, nativeSegIdx).join(' / ')
      }
      if (!preNative415 && ownNatives.length) {
        for (const pm of String(line || '').matchAll(/\(([^()]+)\)/g)) {
          const inner = pm[1].trim()
          if (ownNatives.some((nt) => inner === nt)) {
            preNative415 = String(line || '').slice(0, pm.index)
            break
          }
        }
      }
      if (preNative415) {
        const ordRe = new RegExp(`(?<![\\-–—\\d])\\s0*${epN415}\\s+[A-Za-z]{3,}\\s+[A-Za-z]{3,}`, 'i')
        if (ordRe.test(preNative415) && !new RegExp(`(?:[-–—]|\\b(?:ep|episode|e)\\.?)\\s*0*${epN415}\\b`, 'i').test(preNative415)) {
          parsed = { ...parsed, episodeNumber: undefined }
        }
      }
    }
  }
  // R472-1: Non-video bilingual `/` Season-1 pack (`Hello Jadoo 1 / 안녕 자두야 1 (KOR)`) where BOTH slash-separated
  // titles end in bare `1` and match a Season-1 serial target (`episodes >= 12`, has serial `SEQUEL`, no serial `PREQUEL`):
  // anitomy lifts the trailing `1` as `episodeNumber: '1'`; treat it as Season 1 pack for manifest verification.
  if (inspectionEra().extraFileProof && !isVideoFilePath(line) && Number(target?.episodes) >= 12 &&
      parsed?.episodeNumber != null && !Array.isArray(parsed.episodeNumber) &&
      Number(parsed.episodeNumber) === 1 && String(line || '').includes('/')) {
    const rels472 = relatedOf(target)
    const hasSeq472 = rels472.some((r) => String(r?.relationType || '').toUpperCase() === 'SEQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
    const hasPreq472 = rels472.some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
    if (hasSeq472 && !hasPreq472) {
      const parts472 = String(line || '').split(/\s*\/\s*/)
      if (parts472.length === 2) {
        const cleanSeg = (s) => String(s || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/(?:\s*(?:\([^)]*\)|\[[^\]]*\]))+\s*$/, '').trim()
        const mL = /^(.+?)\s+1$/.exec(cleanSeg(parts472[0]))
        const mR = /^(.+?)\s+1$/.exec(cleanSeg(parts472[1]))
        if (mL && mR) {
          const foldLat = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, '')
          const foldNat = (s) => String(s || '').normalize('NFKC').replace(/[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}0-9]+/gu, '')
          const lFold = foldLat(mL[1])
          const rFold = foldNat(mR[1])
          const ownLat = [...(target?.titles || []), ...(target?.rawSearchTitles || [])].map(foldLat).filter((k) => k.length >= 6)
          const ownNat = (target?.nativeTitles || []).map(foldNat).filter((k) => k.length >= 4)
          if (lFold.length >= 6 && rFold.length >= 4 && ownLat.includes(lFold) && ownNat.includes(rFold)) {
            parsed = { ...parsed, episodeNumber: undefined, animeTitle: mL[1].trim(), animeSeason: '1' }
          }
        }
      }
    }
  }
  const seadex = !!(opts.seadex || opts.host === 'seadex')
  // SeaDex's lookup for this very entry: its rows keep the AniList id they were asked for.
  const seadexPinned = seadex && Number(opts.sourceAnilistId) > 0 && Number(opts.sourceAnilistId) === Number(target?.anilistId)
  // AniDB episode ids pin the episode, so numbering drift is expected and safe to ignore. They do NOT prove the series: upstream id
  // mappings can point at the wrong entry, so AnimeTosho still has to satisfy the title check.
  //
  // The flag is a property of the row, not of the host. It used to read `opts.host === 'animetosho'`, which was true only while that
  // host was reachable exclusively through `?eid=`. It now also answers `?aid=` with every episode of the series at once, where a
  // blanket waiver would let episode 3 satisfy a request for episode 7 — so only rows the index itself tied to the wanted episode carry
  // it.
  const episodeIdMatched = seadex || opts.episodeAddressed === true
  const rawTitle = parsed.animeTitle || ''
  // Caller-supplied Nyaa line wins: anitomy's file_name is often the parsed headline
  // without the parenthetical that actually names the work (ToonsHub / Gecko tails).
  //
  // Decoded first, because that is the one thing anitomy's copy already did for us. Nyaa RSS entity-encodes, so the caller's line still
  // says `Yokoo&#39;s 3 Animation Films` and `SP1-42 &amp; Chiyuki no Fashion Check` — folded, that is `yokoo39s…` against a synonym of
  // `yokoos…`, and an `amp` token where the `&` that separates two works in one pack should be. Preferring the caller's line without
  // decoding it traded three entries' only release for the parenthetical tails this reordering was written to reach.
  const fileName = decodeHtmlEntities(opts.releaseTitle || '') || parsed.raw?.file_name || parsed.fileName || ''
  // The line as written (else the parsed title): what every reading below asks about.
  const release = fileName || rawTitle
  // The parsed episode field, the single episode it states, and when the release was published.
  const field = parseEpisodeField(parsed.episodeNumber)
  const single = field.single
  const published = Date.parse(String(opts.pubDate || '')) || null
  const wantPart = targetPartHint(target)
  const releasePartEarly = partSplitNumber(release)
  const rawTargetTitles = target.titles || []
  // R232-3 / R237-3: A leaked bare generic extra-format phrase (`"Mini Anime"`, `"Short Anime"`, `"Picture Drama"`,
  // `"Prologue"`, `"Epilogue"`, `"Specials"`, `"Bonus"`, `"Extras"`, `"Omake"`, `"Recap"`, `"Pilot"`) inside
  // `target.titles` alongside real show titles must not match unrelated shows' releases (`#10470` GOD EATER Prologue).
  const GENERIC_BARE_EXTRA_ALIAS = /^(?:mini\s+anime|short\s+anime|picture\s+dramas?|prologue|epilogue|specials?|bonus|extras?|omake|recap|pilot)$/i
  const titles = rawTargetTitles.some((t) => {
    const s = String(t || '').trim()
    return s && !GENERIC_BARE_EXTRA_ALIAS.test(s) && foldAlnum(s).length >= 6
  })
    ? rawTargetTitles.filter((t) => !GENERIC_BARE_EXTRA_ALIAS.test(String(t || '').trim()))
    : rawTargetTitles
  const seasonEp = Number(target.nextEpisode)
  const abs = Number(target.absoluteEpisode)
  // A numbered installment film: a one-episode work its catalog numbers past the first.
  // R234-1: An ongoing/uncounted TV series (`format === 'TV' && episodes == null`, e.g. `Doraemon (2005)` with
  // `latestAired: 1` and `abs: 2` from a 1979 prequel) is a TV series, never a numbered installment film.
  const installmentFilm = Number(target.latestAired) <= 1 && abs > 1 &&
    !(formatOf(target) === 'TV' && target.episodes == null)
  // The season the line states in a token (`S3`, `Season 3`), read once for every gate below.
  const statedSeasonToken = seasonTokenFromReleaseTitle(release)
  // An accepted key: the target's own episode, else the fallback.
  const accept = (fallback = 1) => ({ ok: true, episode: Number.isFinite(seasonEp) ? seasonEp : fallback })
  // The run the line's title states (`- 01 ~ 12`), read off the fullest text available: anitomy strips it from `rawTitle`.
  const titleSpan = releaseEpisodeSpan(release, titles)
  // Passing the wanted episodes lets the title gate discount "- 05" and judge a leftover digit as a sequel marker instead ("Steins;Gate
  // 0" for a Steins;Gate target). Without them it can only weigh word-shaped markers, since every episode number would otherwise look
  // like one.
  // A later part's number within its season (`seasonPartPriorEpisodes`: `Beastars Final Season - 13 ~ 24` for Part 2's key 1) is one
  // of them too: the part gate's span and continuous waivers read it. When the target builder already populated `mappedEpisode` from
  // the earlier part's count (`priorPartTvdbSlot`), `seasonPartPriorEpisodes` returns null; recover the same same-base/same-season
  // prior count so continuous-within-season part-2 batches (`Beastars Final Season - 13 ~ 24`) still keep `count + seasonEp` in
  // `wantedEpisodes`.
  const partPrior = seasonPartPriorEpisodes(target) || (
    inspectionEra().extraFileProof && wantPart > 1 && Number(target?.mappedEpisode) > 0 && Number.isFinite(seasonEp) && (() => {
      const earlier = relatedOf(target).filter(serialPrequel)
      const count = earlier.length === 1 ? Number(earlier[0].episodes) : 0
      if (!(count > 0) || Number(target.mappedEpisode) !== count + seasonEp) return null
      const own = [target?.title, target?.english, ...ownTitleList(target)].filter(Boolean).map(canonicalTitle).filter((c) => c.base && c.part === wantPart)
      const prev = titlesOf(earlier[0]).map(canonicalTitle).filter((c) => c.base && (c.part == null || c.part === wantPart - 1))
      return own.some((o) => prev.some((e) => e.base === o.base && e.season === o.season)) ? count : null
    })()
  )
  const wantedEpisodes = [target.nextEpisode, target.absoluteEpisode, target.tvSlotEpisode, target.episode, partPrior ? partPrior + seasonEp : null]
    .map(Number).filter((n) => n > 0)
  // The related works' own titles, for a line named by one as written (`releaseNamesCourNativePart`); not a work of
  // another year than one the line states (`Hataraku Maou-sama!! (2023)`), nor a prequel whose count the line's number
  // runs past (`Bleach - Thousand-Year Blood War - 014` for the second part).
  const statedYears = explicitTitleYears(release)
  const relatedTitles = relatedOf(target).filter((relation) => (!statedYears.length || statedYears.includes(Number(relation?.year))) &&
    !(relation?.relationType === 'PREQUEL' && Number(relation.episodes) > 0 && Number(parsed?.episodeNumber) > Number(relation.episodes)))
    .flatMap((relation) => relation?.titles || [])
  // `seasonalEpisode`: which of `wantedEpisodes` is the season-relative one. The part gate's continuous waiver needs to tell a prior
  // cour's own numbering apart from this cour's absolute, and both sit in the same list. `statedPart`: anitomy folds `Season 3 Part 2`
  // into `S3`, so the part is gone from `rawTitle` and the gate that refuses a later cour has to be told what the line said.
  const matchOpts = { seasonHint: target.seasonHint, partHint: wantPart || undefined, wantedEpisodes, seasonalEpisode: seasonEp || undefined,
    ownTitles: target.rawSearchTitles, relatedTitles, episodeSpan: titleSpan, statedPart: releaseStatedPartAnyForm(release) }
  let titleOk = releaseMatchesTargetTitles(rawTitle, titles, matchOpts) || (fileName && releaseMatchesTargetTitles(fileName, titles, matchOpts))
  // A series' format word the parse leaves closing the name (`Kobo-chan TV 1-63`, `[ARR] Tokyo Pig TV 01-61`, `KissXSis TV - 07` all
  // parse as `<title> TV`) states the series, as `(TV)` does: the name is read without it (the verifier's `tvMarked` reading).
  const tvWord = /^(.*\S)\s+TV$/i.exec(String(rawTitle || '').trim())
  if (!titleOk && tvWord && ['TV', 'TV_SHORT'].includes(String(target?.format || ''))) titleOk = releaseMatchesTargetTitles(tvWord[1], titles, matchOpts)
  // An entry read as a first season throughout whose key the catalogue files in a later season (`keyCatalogSeason`: ONE PIECE's key 639,
  // TVDB's S17): the name is read once more with that season as the entry's (`One Piece Season 17 (Dress Rosa) - Vol.03`), as it was
  // read while the entry itself carried TVDB's season. A name stating any other season still matches nothing.
  const keySeason = Number(target.mappedSeason)
  if (!titleOk && keyCatalogSeason(target, keySeason)) {
    const keyOpts = { ...matchOpts, seasonHint: keySeason }
    titleOk = releaseMatchesTargetTitles(rawTitle, titles, keyOpts) || (!!fileName && releaseMatchesTargetTitles(fileName, titles, keyOpts))
  }
  // The headline was the franchise head every sibling season shares, and the row's own tail names which sibling it is. If that is not
  // this entry, the head matched a container. Runs before the recovery paths below on purpose: the one that reads the same tail
  // (`releaseAliasNamesTarget`) is exact-equality, so a row this entry really owns comes back through it and is never left refused by
  // the veto. A veto below (a sibling's or a later part's name) is the gate's own reading: no other proof overrides it.
  const titleVetoed = !!titleOk && !seadex && !!releaseAliasNamesSibling(release, rawTitle, titles)
  if (titleVetoed) titleOk = false
  // The line's whole name is a name the catalog gives only to other works (`sharedNameIndex`, e.g. `Tonari no Kaibutsu-kun`, 14227 and its
  // OVA 16866), and none of the target's own: that work's release, whatever own title it contains (round 20 case: `[Chihiro] Tonari no
  // Kaibutsu-kun [1920x1080 Blu-ray]` passed this gate for 3130 Kaibutsu-kun (1980)). A version tag after the name is no part of it.
  if (titleOk && !seadex) {
    const headKey = foldAlnum(String(releaseTitlePrefix(release) || '').replace(/\s+v\d{1,2}$/i, ''))
    const owners = headKey.length >= 6 ? sharedNameIndex().get(`${headKey}|1|1`) || [] : []
    const ownKeys = new Set([...titles, ...(target.rawSearchTitles || []), target.title, target.english].filter(Boolean).map((t) => foldAlnum(t)))
    // Only a name that runs past an own title it holds (`Tonari no` + `Kaibutsu-kun`): a parent's name an extras target's pack carries
    // (`Wolf's Rain (Serie + Ova)` for `Wolf's Rain OVA`) holds none of the target's titles whole and stays the extras-parent reading's.
    // Words before the own title (`Tonari no` + `Kaibutsu-kun`); words after it are a season or installment the gates below read
    // (`DATE A LIVE II`, `Nazo no Kanojo X`, `KONOSUBA ... S03`: season adjudication corpus).
    const runsPastOwn = [...ownKeys].some((k) => k.length >= 4 && headKey !== k && headKey.endsWith(k))
    // Nor a name a work related to the target owns (its series, sequel or parent): the season, episode and extras gates below read those
    // (season adjudication corpus: `[IB] Nazo no Kanojo X - 01` for 13093, `DATE A LIVE II - 11` for 20767).
    const related = new Set(relatedOf(target).map((relation) => Number(relation?.id)).filter((id) => id > 0))
    if (owners.length && runsPastOwn && !owners.some((owner) => owner.id === Number(target.anilistId) || related.has(owner.id)) && !ownKeys.has(headKey) && !namesMovieShortOwnTitle(release, target) && !namesAnthologyProjectMainTitle(release, target)) return { ok: false, reason: 'no_match' }
    // R265-4 / R266-1 / R270-1: Year-scoped bare-prefix guard for an unrelated work's exact title (`[Erai-raws] Digimon Adventure (2020) - 01 ~ 67`
    // matching `Digimon Adventure: 20th Memorial Story`, or `[Some-Stuffs] Pocket Monsters (2023) 018` matching `Pocket Monsters: Haruka Naru Aoi Sora`).
    // Only fires when the release explicitly states a title year (`statedYears.length > 0`) that matches an unrelated owner in
    // `sharedNameIndex` (`yearOwners.length > 0`), never on un-yeared franchise packs/installments (`[philosophy-raws][Shakugan no Shana]`,
    // `[Pineapple Salad]Macross 7 (BD)`, `Initial D Complete All Seasons OVAs and Movies`, `Ai no Katachi Vol.1-2`, `UFO Ultramaiden Valkyrie 3/4`,
    // `[CAL] Bible Black`) whose franchise root sits 2+ hops outside 1-hop `relatedOf`.
    const rawKey = foldAlnum(rawTitle)
    if (inspectionEra().extraFileProof && statedYears.length && rawKey.length >= 6 && !ownKeys.has(rawKey) &&
        [...ownKeys].some((k) => k.length >= rawKey.length + 4 && k.startsWith(rawKey)) &&
        !releaseSeasonSpan(release) &&
        !(Number(target.seasonHint) >= 2 && seasonTokenFromReleaseTitle(release) === Number(target.seasonHint)) &&
        !(wantPart >= 2 && releaseStatedPartAnyForm(release) === wantPart) &&
        !(installmentFilm && /\b(?:movies?|films?|gekijou?ban)\b/i.test(String(release || ''))) &&
        !/\b(?:ovas?|oads?|oavs?|onas?|specials?|extras?|bonus(?:es)?|shorts?|omake|sp\s*\d|collection|anthology|box|complete|all\s+seasons?|vol\.?\s*\d)\b|\+/i.test(String(release || '')) &&
        !namesMovieShortOwnTitle(release, target) && !namesAnthologyProjectMainTitle(release, target)) {
      const rawOwners = sharedNameIndex().get(`${rawKey}|1|1`) || []
      const yearOwners = rawOwners.filter((o) => statedYears.includes(Number(o?.year)))
      const targetId = Number(target.anilistId)
      const inOwnerChain = (target.aliasOwners || []).some((o) => o?.key === `${rawKey}|1|1` &&
        statedYears.includes(Number(o?.year)) &&
        Array.isArray(o.chain) && o.chain.includes(targetId))
      if (yearOwners.length && !inOwnerChain && !yearOwners.some((owner) => owner.id === targetId || related.has(owner.id))) {
        const relFold = foldAlnum(release)
        const rawWords = new Set(String(rawTitle || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean))
        const ownSuffixWords = new Set(
          [...titles, ...(target.rawSearchTitles || []), target.title, target.english]
            .filter(Boolean)
            .flatMap((t) => {
              const s = String(t)
              const k = foldAlnum(s)
              if (k.startsWith(rawKey) && k.length >= rawKey.length + 4) {
                return s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !rawWords.has(w) && !/^(?:the|and|for|with|from|into)$/i.test(w))
              }
              const colonIdx = s.search(/[:：]/)
              if (colonIdx > 0) {
                return s.slice(colonIdx + 1).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !rawWords.has(w) && !/^(?:the|and|for|with|from|into)$/i.test(w))
              }
              return []
            })
        )
        const carriesSuffixWord = ownSuffixWords.size > 0 && [...ownSuffixWords].some((w) => relFold.includes(w))
        if (!carriesSuffixWord) return { ok: false, reason: 'no_match' }
      }
    }
  }
  // A row named only in the original script is still this show. `titles` is latin because the queries have to be; the rows do not, and
  // the ones that arrive named 镇魂街 or みちるレスキュー! were being thrown away with nothing else to match on.
  // Not when the line states an installment the entry's own titles do not (`进击的巨人 The Final Season完结篇` for the first season): the
  // native name is the whole franchise's, so it proves no single entry then (`lineAddsInstallment`).
  if (!titleOk) {
    const nativeHit = releaseCarriesNativeTitle(release, target.nativeTitles)
    const ownNativeCheck = [...titles, ...(target.nativeTitles || []), ...(target.rawSearchTitles || [])]
    // R354-2: When a `>= 6`-CJK-char own native arc title matches a sequel (`seasonHint >= 2`),
    // account for the target's own season number (`第3季`/`Ⅲ`) so `lineAddsInstallment` does not
    // misread the target's own season tag as a foreign installment.
    if (nativeHit && Number(target?.seasonHint) >= 2 &&
        (target.nativeTitles || []).some((nt) => (String(nt || '').match(/[぀-ヿ㐀-鿿豈-﫿가-힯]/g) || []).length >= 6 && releaseCarriesNativeTitle(release, [nt]))) {
      ownNativeCheck.push(`Season ${Number(target.seasonHint)}`)
    }
    titleOk = nativeHit && !lineAddsInstallment(release, ownNativeCheck)
  }
  // Continuous CJK donghua sequel under its prequel's bare native franchise title (`[武神主宰][第400集]` for `武神主宰 大威篇` after
  // 272 prequel episodes): match only when the line states the exact continuous CJK episode number `chainEpisodes + nextEpisode`, and
  // the leading native prefix of `target.nativeTitles` is certified as the prequel's own `nativeKey` in `aliasOwners`.
  if (!titleOk && formatOf(target) === 'ONA' && Number(target.chainEpisodes) > 0 && Number(target.nextEpisode) >= 1 &&
      !(Number(target.episodes) > 0 && Number(target.nextEpisode) > Number(target.episodes))) {
    const continuousNo = Number(target.chainEpisodes) + Number(target.nextEpisode)
    if (new RegExp(String.raw`第\s*0*${continuousNo}\s*[話话集回]`, 'u').test(String(release).normalize('NFKC'))) {
      const prequelNativeKeys = new Set((target.aliasOwners || [])
        .filter((o) => o?.native && (o.chain?.includes(Number(target.anilistId)) || relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && Number(r.id) === Number(o.id))))
        .map((o) => o.native))
      const nativePrefixes = (target.nativeTitles || []).flatMap((t) => {
        const head = String(t || '').trim().split(/[\s:：·・]+/)[0]
        return head && head !== String(t || '').trim() && /[^\x00-\x7F]/.test(head) && prequelNativeKeys.has(nativeKey(head)) ? [head] : []
      })
      if (nativePrefixes.length && releaseCarriesNativeTitle(release, nativePrefixes) &&
          !lineAddsInstallment(release, [...titles, ...(target.nativeTitles || []), ...nativePrefixes, ...(target.rawSearchTitles || [])])) {
        titleOk = true
      }
    }
    // Continuous Latin-titled donghua ONA sequel under its certified root franchise head (`Tunshi Xingkong - 086` for
    // `Tunshi Xingkong 4` ep 1 after chainEpisodes=85, where `aliasOwners` root ONA `chain` explicitly includes this target).
    if (!titleOk && statedEpisode(release, target) === continuousNo && seasonTokenFromReleaseTitle(release) == null && !(partSplitNumber(release) > 0)) {
      const c = canonicalTitle(releaseTitlePrefix(release))
      if (c.base && c.base.length >= 4 && c.season == null && c.part == null && !c.formatted && !c.numeral) {
        const headKey = `${c.base}|1|1`
        const targetId = Number(target.anilistId)
        const roots = (target.aliasOwners || []).filter((o) => o?.key === headKey && formatOf(o) === 'ONA' &&
          Array.isArray(o.chain) && o.chain.includes(targetId) &&
          Number(o.episodes) > 0 && continuousNo > Number(o.episodes) &&
          !(Number(o.reach) > 0 && continuousNo > Number(o.reach)))
        if (roots.length) titleOk = true
      }
    }
  }
  // An own title, then another own title's closing words (`One Piece Movie 04 - Dead End Adventure`, `ownTitleWithOwnSubtitle`).
  if (!titleOk) titleOk = !!ownTitleWithOwnSubtitle(releaseTitlePrefix(release), target)
  // Complete franchise boxes carry pack vocabulary the title gate treats as a different show (`Kara no Kyoukai Full Series` ≉ `Kara no
  // Kyoukai`). Strip those markers and retry so chapter-film targets can accept the box that holds them.
  //
  // Only for numbered installment films — the same precondition the Chapter/Movie token block below carries. Without it the waiver
  // degrades into a franchise-head wildcard: any complete box claims any entry sharing its head, whether or not the box holds it.
  // `Detective Conan Movies 01-23` took `Haibara Ai Monogatari` (a compilation special that is not a numbered Conan film), and `Otome
  // wa Boku ni Koishiteru [Complete]` — the 2006 TV run — took the 2020 `Mittsu no Kiraboshi` OVA. A box only demonstrably contains a
  // target that is an installment of it.
  // The parsed title, then the line, stripped of markers and matched against `names`.
  const strippedMatches = (strip, names) => [strip(rawTitle), strip(fileName || '')].some((text) => !!text && releaseMatchesTargetTitles(text, names, matchOpts))
  if (!titleOk && installmentFilm && isFranchiseCompleteMoviePack(release)) {
    const heads = franchiseHeadTitles(titles)
    const packTitles = heads.length ? [...titles, ...heads] : titles
    // Short franchise heads (`Tamayura`, 8 letters) fail containment in titlesLooselyMatch (<10). A complete pack that still carries
    // the head as a token is enough — the pack marker already says it holds every installment.
    const hay = foldAlnum(`${stripFranchisePackMarkers(fileName || '') || ''} ${stripFranchisePackMarkers(rawTitle) || ''}`)
    titleOk = strippedMatches(stripFranchisePackMarkers, packTitles) || packTitles.some((t) => foldAlnum(t).length >= 8 && hay.includes(foldAlnum(t)))
  }
  // R540-1: When manifest verification is pending (`options.filesPending === true`), allow a 1-ep MOVIE target
  // whose `PARENT` is a franchise series (`Doraemon`, etc.) to admit a numbered multi-movie franchise pack
  // (`isFranchiseCompleteMoviePack(release)`) naming that parent head so manifest inspection
  // (`moviePackNativeSubtitleAndYearMatchFile`) can prove the exact native subtitle + premiere year on the file.
  // Never admitted without `filesPending: true` so listing-only gates cannot accept unverified movie boxes.
  if (!titleOk && !titleVetoed && opts?.filesPending === true && inspectionEra().extraFileProof &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && isFranchiseCompleteMoviePack(release)) {
    const parentHeads = relatedOf(target)
      .filter((r) => r?.relationType === 'PARENT')
      .flatMap((r) => titlesOf(r))
      .map((t) => String(t || '').replace(/\s*\(\d{4}\)\s*$/, '').trim())
      .filter((t) => foldAlnum(t).length >= 6)
    if (parentHeads.length) {
      const hay = foldAlnum(`${stripFranchisePackMarkers(fileName || '') || ''} ${stripFranchisePackMarkers(rawTitle) || ''}`)
      if (parentHeads.some((h) => hay.includes(foldAlnum(h)))) titleOk = true
    }
  }
  // Chapter/Movie installment tokens left on the parsed title (`Kara no Kyoukai Chapter` after anitomy takes the digit) likewise block
  // franchise-head match. Only for numbered installment films — TV must keep "Chapter" as real title text.
  if (!titleOk && installmentFilm) titleOk = strippedMatches(stripFilmInstallmentMarkers, titles)
  // R120-1: 1-ep installment MOVIE whose own title ends in installment number N >= 2 (`Girls und Panzer: Saishuushou 2`)
  // shipped with fansub dash numbering `<stem> - 0N` (`[Erai-raws] Girls und Panzer Saishuushou - 02 [1080p]`): anitomy
  // strips `- 02` as the episode number, leaving `<stem>` without `2`. Rejoin `<rawTitle> <abs>` when `single === abs`
  // and `<rawTitle>` is a substantial (>=14-char, >=3-word) stem matching an own title ending in `abs`.
  if (!titleOk && !titleVetoed && inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' &&
      Number(target?.episodes) === 1 && single === abs && abs >= 2 && (!(wantPart > 0) || wantPart === abs) && rawTitle) {
    const stemFold = foldAlnum(rawTitle)
    const stemWords = String(rawTitle).trim().split(/[\s._:-]+/).filter((w) => /[A-Za-z]/.test(w))
    if (stemFold.length >= 14 && stemWords.length >= 3 &&
        releaseMatchesTargetTitles(`${rawTitle} ${abs}`, titles, { ...matchOpts, partHint: undefined }) &&
        titles.some((t) => new RegExp(`(?:^|[^\\d])${abs}$`).test(String(t || '').trim()) &&
          foldAlnum(String(t || '').trim().replace(new RegExp(`[\\s._:-]+0*${abs}$`), '')) === stemFold)) {
      titleOk = true
    }
  }
  // A franchise pack counted on through the target (owner rule 44's own example, `Ling Jian Zun - Spirit Sword Sovereign - Episodes 1-660
  // Complete` for Ling Jian Zun 2): the line is named by a serial prequel of the target, as written, and its stated run from 1 is exactly
  // AniList's chain count through the target (`chainRunHolds`: 30 + 30 + 40 + 560), the key's counted-on number inside. A shared
  // franchise name proves no single entry by itself (above); the exact chain total is ID evidence that the pack holds this one. The
  // identity and the file proof still decide which file, if any, is the key.
  if (!titleOk && !titleVetoed && titleSpan && chainRunHolds(target, titleSpan)) {
    const prequelNames = relatedOf(target).filter((relation) => relation?.relationType === 'PREQUEL' && serialFormat(relation)).flatMap((relation) => relation?.titles || [])
    if (prequelNames.length && releaseMatchesTargetTitles(rawTitle, prequelNames, { wantedEpisodes, episodeSpan: titleSpan })) titleOk = true
  }
  // Set when the release matched only as an extras pack of a parent series. Those packs often carry the parent's franchise number as a
  // fake episode (`Mob Psycho 100` → ep 100) or no episode at all; the extras marker is what identifies them, not the digit.
  let extrasMatched = false

  // An OVA/Special is published under its parent series' name, either alone ("Net-juu no Susume - Ova") or inside the season pack ("…
  // S01 + OVA"), so the release never carries the extra's own AniList title. Accept the parent name — but only when the release itself
  // says it holds an extra, or a plain episode of the parent would satisfy an extras target. Parent-plus-extra matching is only for
  // AniList entries filed as extras. `Gaiden` is also a normal spin-off word: Sword Oratoria is a 12-episode TV series, so its name may
  // yield a DanMachi parent but a `DanMachi S03 + OVA` pack is not Sword Oratoria.
  const targetAllowsExtrasParent = targetCanUseExtrasParent(target)
  // A one-entry extra often has no season in its own name. When its immediate AniList parent mapping established one, that fact is
  // strong enough to distinguish `S01 + OVA` from `S02 + OVA` without narrowing the search query. Absent parent evidence remains
  // unknown on purpose — a guessed Season 1 would reject legitimate late-franchise OVAs.
  const effectiveExtrasSeason = Number(target.seasonHint) > 0 ? Number(target.seasonHint)
    : Number(target.extrasParentSeasonHint) > 0 ? Number(target.extrasParentSeasonHint) : null
  // Both spellings of the line, for the extras readings below.
  const bothLines = `${fileName || ''} ${rawTitle || ''}`
  // Pack notes write "Specials", "OVAs", "Serie + Ova", and TVDB S00E01. A lone "SP" token is too short to trust on its own inside
  // a long scene name. Kind-specific: a mini target must see mini/Specials, not a bare OVA pack (Mob Psycho mini ≠ REIGEN OVA even
  // though both live under the parent name).
  const parents = !titleOk && targetAllowsExtrasParent ? extrasParentTitles(titles) : []
  if (parents.length && releaseMatchesExtrasKind(bothLines, extrasKindFromTitles(titles))) {
    titleOk = releaseMatchesExtrasParent(rawTitle, parents) || (!!fileName && releaseMatchesExtrasParent(fileName, parents))
    if (titleOk) extrasMatched = true
  }
  // And the title of the extra's one PARENT where its own catalog name opens with it (`Triage X: RECOLLECTION XOXO` after `Triage X`),
  // only in a line that is that title and a kind word, with nothing else but the extra's own subtitle (`[RH] Triage X OVA`, `Dragon Ball
  // Z OVA The Plan to Eradicate the Super Saiyans`; not `Hibike Euphonium Ensemble Contest OVA`, another OVA, nor `Comet Lucifer S1+OVA`,
  // a pack whose episode files are the parent's). Round 26: `[RH] Triage X OVA` had matched only the old reading's `triage X`.
  if (!titleOk && targetAllowsExtrasParent && !seadex && [rawTitle, fileName].some((line) => line && namesParentHeadAndKind(line, target))) {
    titleOk = extrasMatched = true
  }
  // R113-4: 1-ep OVA/SPECIAL/ONA with sole serial PARENT and own title `<head>: <sub>`, where the release carries
  // `<head>` (or parent title) + format kind word (`OVA`/`OAD`/`Special`) + corner-quoted/delimited exact `<sub>`.
  if (!titleOk && targetAllowsExtrasParent && !seadex && namesParentHeadKindAndQuotedSubtitle(release, target)) {
    titleOk = extrasMatched = true
  }
  // A parent+extra pack naming the extra's sole serial PARENT/PREQUEL (`Show (Season 1+Extra)`, `Show TV + OVA`,
  // `[group][Show][TV 01-12+OVA+SP]`, `Show S1 + S2 + OVAs`): delivery verification still requires proof from the torrent's files.
  if (!titleOk && targetAllowsExtrasParent && !seadex && single == null && !isVideoFilePath(release) &&
      (namesParentExtraPack(release, target) || namesParentBdRemuxPack(release, target) || namesPrequelDiscPackForCodedExtra(release, target))) {
    titleOk = extrasMatched = true
  }
  // R180-2: Franchise anthology pack that factors a shared franchise word (`GUNDAM Series (Pack 5): Mobile Suit 00 (Special Edition OVAs, ...)`)
  // out of each listed sub-entry into the opening header: when the release opens with `<W> Series/Collection/Pack/Anthology/Box`
  // (`W >= 5` letters) and lists both the factored PARENT title (with `W` omitted, `>= 10` alnum chars) AND the extra's own
  // `>= 8`-char distinguishing suffix (e.g. `Special Edition`) plus an extra kind word, allow through to manifest file-proof.
  if (!titleOk && !titleVetoed && targetAllowsExtrasParent && !seadex && !isVideoFilePath(release) &&
      inspectionEra().extraFileProof && releaseMatchesExtrasKind(bothLines, extrasKindFromTitles(titles))) {
    const cleanPack = String(release || '').replace(/^(?:\s*\[[^\]]*\])+/, '').trim()
    const headM = /^([A-Za-z][A-Za-z0-9'-]{4,})\s+(?:Series|Collection|Pack|Anthology|Box)\b/i.exec(cleanPack)
    if (headM) {
      const fWord = headM[1].toLowerCase()
      const fRe = new RegExp(`\\b${fWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi')
      const packFold = foldAlnum(cleanPack.slice(headM[0].length))
      const parentTitles = relatedOf(target)
        .filter((r) => r?.relationType === 'PARENT' && serialFormat(r))
        .flatMap((r) => titlesOf(r))
      const ownTitles = [target?.title, ...(target?.titles || []), ...(target?.rawSearchTitles || [])].filter(Boolean)
      const factoredHit = parentTitles.some((pt) => {
        const ps = String(pt || '').trim()
        if (!fRe.test(ps)) return false
        fRe.lastIndex = 0
        const factored = foldAlnum(ps.replace(fRe, ' '))
        if (factored.length < 10 || !packFold.includes(factored)) return false
        const pFold = foldAlnum(ps)
        return ownTitles.some((ot) => {
          const oFold = foldAlnum(ot)
          if (!oFold.startsWith(pFold) || oFold.length < pFold.length + 8) return false
          const suffix = oFold.slice(pFold.length)
          return suffix.length >= 8 && packFold.includes(suffix)
        })
      })
      if (factoredHit) titleOk = extrasMatched = true
    }
  }
  // R185-2b: Factored franchise anthology pack (`[MiraiAnime] Agent AIKa [Complete + Special] ... Trial / Zero / R-16`)
  // for a SPECIAL/OVA whose sole multi-ep OVA/TV/TV_SHORT PARENT has a 2-word title `W1 W2` (each `>= 4` alnum chars):
  // when the pack states Complete/Collection/Anthology + Special/OVA/Extras, its head contains `W1`, and its slash-list
  // names `W2` as a distinct slash entry, admit to manifest file-proof.
  if (!titleOk && !titleVetoed && targetAllowsExtrasParent && !seadex && single == null && !isVideoFilePath(release) &&
      inspectionEra().extraFileProof && ['SPECIAL', 'OVA'].includes(formatOf(target))) {
    const cleanPack = String(release || '').replace(/^(?:\s*\[[^\]]*\])+/, '').trim()
    const hasPackAndSpecial = /\b(?:complete|collection|anthology|box)\b/i.test(cleanPack) &&
      /\b(?:specials?|ovas?|extras?)\b/i.test(cleanPack)
    if (hasPackAndSpecial && cleanPack.includes('/')) {
      const mParents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' &&
        ['TV', 'TV_SHORT', 'OVA'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
      if (mParents.length === 1) {
        const slashTokens = new Set(cleanPack.split('/').map((s) => foldAlnum(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim())).filter(Boolean))
        const tailSlash = cleanPack.replace(/^.*[\])]\s*/, '')
        for (const seg of tailSlash.split('/')) {
          const sk = foldAlnum(seg)
          if (sk) slashTokens.add(sk)
        }
        const candHeadFold = foldAlnum(cleanPack.split(/[[(/]/)[0])
        const slashFactored = titlesOf(mParents[0]).some((pt) => {
          const pWords = String(pt || '').trim().split(/\s+/).filter(Boolean)
          if (pWords.length !== 2) return false
          const w1 = foldAlnum(pWords[0])
          const w2 = foldAlnum(pWords[1])
          return w1.length >= 4 && w2.length >= 4 && candHeadFold.includes(w1) && slashTokens.has(w2)
        })
        if (slashFactored) titleOk = extrasMatched = true
      }
    }
  }
  // R445-3: Multi-work parent franchise pack (`S1+S2+OVAs+Movies ... | Petit | ...`) for a TV_SHORT/ONA/SPECIAL/OVA
  // (`count >= 4`) with a serial PARENT whose title shares >=3 words with the PARENT title and introduces a unique
  // >=5-letter distinguishing word `W` (absent from PARENT and all other related titles), when the pack carries both
  // the PARENT title (>=12 alnum) and a standalone delimited token matching `W`: admit to manifest file-proof.
  if (!titleOk && !titleVetoed && !seadex && single == null && !isVideoFilePath(release) &&
      inspectionEra().extraFileProof && ['TV_SHORT', 'ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 4) {
    const rels = relatedOf(target)
    const pParents = rels.filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'ONA', 'OVA'].includes(formatOf(r)))
    if (pParents.length === 1) {
      const cleanPack = String(release || '').replace(/^(?:\s*\[[^\]]*\])+/, '').trim()
      const hasMultiPack = /(?:S0*1\s*\+\s*S0*2|\+\s*(?:OVAs?|Specials?|Movies?)|\b(?:Complete|Collection|Anthology)\b)/i.test(cleanPack)
      if (hasMultiPack) {
        const packFold = foldAlnum(cleanPack)
        const parentTitles = titlesOf(pParents[0])
        if (parentTitles.some((pt) => { const pf = foldAlnum(pt); return pf.length >= 12 && packFold.includes(pf) })) {
          const relWords = new Set(rels.flatMap((r) => titlesOf(r)).flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{3,}/g) || []))
          const parentWordSets = parentTitles.map((pt) => new Set(String(pt || '').toLowerCase().match(/[a-z]{3,}/g) || []))
          const ownTitles = [target?.title, ...(target?.titles || []), ...(target?.rawSearchTitles || [])].filter(Boolean)
          const uniqueWords = new Set()
          for (const ot of ownTitles) {
            const ow = String(ot || '').toLowerCase().match(/[a-z]{3,}/g) || []
            if (!parentWordSets.some((pws) => ow.filter((w) => pws.has(w)).length >= 3)) continue
            for (const w of ow) {
              if (w.length >= 5 && !relWords.has(w) && !/^(?:season|series|special|anime|short|episode|movie|video|edition|version|part|cour)$/.test(w)) {
                uniqueWords.add(w)
              }
            }
          }
          if (uniqueWords.size) {
            const delimitedTokens = new Set(cleanPack.split(/[|/+]/).map((s) => foldAlnum(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim())).filter(Boolean))
            if ([...uniqueWords].some((w) => delimitedTokens.has(w))) {
              titleOk = extrasMatched = true
            }
          }
        }
      }
    }
  }
  // R105-1: A 1-ep movie prologue/special extra whose alias segment prefixes a movie marker (`Gekijouban ` / `Eiga `) onto an
  // exact >=14-char literal title extending a related MOVIE title by a distinctive >=8-char own subtitle.
  if (!titleOk && !seadex && single == null && namesMoviePrefixedExtra(release, target)) {
    titleOk = extrasMatched = true
  }
  // R113-1: A release naming an exact >=8-char own literal title (absent from all related works) with a trailing
  // bonus-supplement clause (`+ Trailer`, `+ PV`, `+ Teaser`, `+ Preview`, `+ CM`).
  if (!titleOk && !seadex && !titleVetoed && namesOwnTitleWithBonusSupplement(rawTitle, release, target)) {
    titleOk = true
  }
  // R227-2: 1-ep ultra-short promo/crossover ONA/SPECIAL (`1 <= duration <= 2`, zero rival extras/aliasOwners)
  // with a >=12-char own literal title absent from all related titles, released as `<OwnLiteralTitle> - Trailer|Teaser|PV|Promo`.
  if (!titleOk && !seadex && !titleVetoed && namesUltraShortPromoOwnTitle(release, target)) {
    titleOk = true
  }
  // R114-1: A 1-ep release joining an exact literal own title and a distinctive >=10-char (>=2-word) post-colon own
  // subtitle from another own title (`Bleach Jump Festa 2005 - The Sealed Sword Frenzy OVA`).
  if (!titleOk && !seadex && !titleVetoed && namesOwnTitlePlusDistinctiveOwnSubtitle(release, target)) {
    titleOk = true
  }
  // R115-5: A 1-ep short promo SPECIAL/ONA whose native title includes `漫画` (Manga) and own title is `<head> Special PV`
  // or `<head> PV`, when the release inserts `Manga` before `(Special) PV` (`Bakemonogatari Manga Special PV`).
  if (!titleOk && !seadex && !titleVetoed && namesMangaSpecialPv(release, target)) {
    titleOk = true
  }
  // R116-3: A 1-ep SPECIAL/OVA/ONA with a single CHARACTER/PARENT/SIDE_STORY serial TV/ONA relation and zero rival
  // extras, released as `<Related Serial Title> Short Anime - <Subtitle>`.
  if (!titleOk && !seadex && !titleVetoed && namesRelatedSerialShortAnime(release, target)) {
    titleOk = true
  }
  // R284-1b: A 1-ep SPECIAL crossover whose ONLY relations are CHARACTER serials (>= 2), inside a CHARACTER serial's
  // OVA/Special pack whose stated year range covers `target.year` (`Urusei Yatsura OVAs 01-12 (1985-2008)`): leave to
  // manifest verification to prove a verbatim full-title + exact-year video inside.
  if (!titleOk && !seadex && (!titleVetoed || inspectionEra().extraFileProof) &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 && Number(target?.year) >= 1970) {
    const rels = relatedOf(target)
    if (rels.length >= 2 && rels.every((r) => r?.relationType === 'CHARACTER')) {
      const tYear = Number(target.year)
      const relStr = String(release || '').replace(/[._]/g, ' ')
      const ym = /\(\s*(19\d{2}|20\d{2})\s*[-–—~]\s*(19\d{2}|20\d{2})\s*\)/.exec(relStr)
      if (ym && tYear >= Number(ym[1]) && tYear <= Number(ym[2]) && /\b(?:ovas?|specials?)\b/i.test(relStr)) {
        const foldAscii = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
        const relFold = foldAscii(relStr)
        if (rels.some((r) => (r?.titles || []).some((rt) => { const k = foldAscii(rt); return k.length >= 8 && relFold.includes(k) }))) {
          titleOk = true
        }
      }
    }
    // R285-1a: A 1-ep SPECIAL with no PARENT relation in `relatedTitles`, sharing a >=2-word >=10-char colon-head
    // franchise prefix with at least one related anime (`Inazuma Eleven: Reloaded` / `Inazuma Eleven: Outer Code`),
    // inside a same-franchise disc pack (`BD`/`BDRip`/`Blu-ray`/`DVD`/`DVDRip`) whose stated year (if any) matches
    // `target.year`: leave to manifest verification to prove a sole verbatim full-own-title video inside.
    if (!titleOk && inspectionEra().extraFileProof && !isVideoFilePath(release) && single == null &&
        rels.length >= 1 && !rels.some((r) => r?.relationType === 'PARENT')) {
      const tYear = Number(target.year)
      const relStr = String(release || '').replace(/[._]/g, ' ')
      const strippedLead = relStr.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const hasDiscTag = /\b(?:BD|BDRip|Blu-?Ray|DVD|DVDRip)\b/i.test(relStr)
      const years = [...relStr.matchAll(/[[(]\s*(19\d{2}|20\d{2})(?:\s*[-–—~]\s*(19\d{2}|20\d{2}))?\s*[\])]/g)]
      const yearOk = !years.length || years.some((m) => m[2] ? (tYear >= Number(m[1]) && tYear <= Number(m[2])) : Number(m[1]) === tYear)
      if (hasDiscTag && yearOk) {
        const foldAscii = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
        const wordsAscii = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
        const colonHead = (s) => {
          const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(String(s || '').trim())
          if (!cm) return ''
          const ws = wordsAscii(cm[1])
          const fk = ws.join('')
          return (ws.length >= 2 && fk.length >= 10) ? fk : ''
        }
        const ownHeads = new Set([...(target?.rawSearchTitles || []), ...(target?.titles || []), target?.title].map(colonHead).filter(Boolean))
        const sharedHeads = [...ownHeads].filter((h) => rels.some((r) => (r?.titles || []).some((rt) => colonHead(rt) === h || foldAscii(rt) === h)))
        const leadFold = foldAscii(strippedLead)
        if (sharedHeads.some((h) => leadFold.startsWith(h))) {
          titleOk = true
        }
      }
    }
  }
  // R116-4: A 1-ep OVA/SPECIAL whose sole relation is a PREQUEL multi-ep OVA, released as `<Prequel OVA> Extra - <Title>`.
  if (!titleOk && !seadex && !titleVetoed && namesPrequelOvaExtra(release, target)) {
    titleOk = true
  }
  // R116-2: A 1-ep theatrical short SPECIAL/OVA released as `<Franchise> Movie [N] Short - <Exact >=14-char Own Title>`.
  const movieShortOwn = !seadex && (!titleVetoed || inspectionEra().extraFileProof) && namesMovieShortOwnTitle(release, target)
  if (!titleOk && movieShortOwn) titleOk = true
  // R117-5: A standalone 1-ep OVA (`Head: Subtitle THE ANIMATION`) released as `<Head> THE ANIMATION` alongside its CJK native prefix.
  if (!titleOk && !seadex && !titleVetoed && namesStandaloneOvaPreColonTheAnimationWithNative(release, target)) {
    titleOk = true
  }
  // R118-3: A multi-ep compiled extra single video carrying its Latin colon-head, >=3-CJK native prefix, and exact `全<count>話`.
  const cjkFullCountCompiled = !seadex && !titleVetoed && namesCjkFullCountCompiledExtra(release, target)
  if (!titleOk && cjkFullCountCompiled) titleOk = true
  // R426-4: Numbered TV remake (`Himitsu no Akko-chan 2`, ALTERNATIVE TV with diff year/count) matching base title + `第<N>作目` + exact `target.year` + exact `全<count>話`.
  const cjkSeriesOrdinalRemake = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof && namesCjkSeriesOrdinalRemakePack(release, target)
  if (!titleOk && cjkSeriesOrdinalRemake) titleOk = true
  // R119-1: 1-ep extra with `<Head>: <Unique >=15-char >=3-word Sub>` where both appear in order with an intermediate subseries/short tag.
  const colonHeadUniqueSub = !seadex && !titleVetoed && namesColonHeadAndUniqueSubExtra(release, target)
  if (!titleOk && colonHeadUniqueSub) titleOk = true
  // R119-3: 1-ep anthology movie/extra released as `<Anthology Synonym> - <Main Title>` (`Young Animator Training Project 2011 - Buta`).
  const anthologyProjectMain = !seadex && namesAnthologyProjectMainTitle(release, target)
  if (!titleOk && anthologyProjectMain) titleOk = true
  // R119-4: 2-part theatrical double-bill MOVIE (`episodes === 2`) released as a single compiled movie carrying its unique >=30-char subtitle.
  const compiledTwoPartMovie = !seadex && !titleVetoed && namesCompiledTwoPartMovieUniqueSubtitle(release, target)
  if (!titleOk && compiledTwoPartMovie) titleOk = true
  // R119-5: 1-ep extra carrying its unique >=12-char own title + extra kind + `| Episode <rel.episodes + 1>` (unaired post-finale bonus).
  const unairedNextEpOwnExtra = !seadex && !titleVetoed && namesUnairedNextEpOwnTitledExtra(release, target)
  if (!titleOk && unairedNextEpOwnExtra) titleOk = true
  // R119-6: Multi-ep SPECIAL whose PARENT is a multi-ep OVA, inside `<Parent> 01-N + SP` pack.
  const parentOvaSpPack = !seadex && !titleVetoed && !isVideoFilePath(release) && parentOvaPlusSpPack(release, target)
  if (!titleOk && parentOvaSpPack) titleOk = true
  // R119-7: Multi-ep TV series inside `<Title Variant> Series + Movie` combo pack (single vowel variance matching own romaji).
  const seriesPlusMoviePack = !seadex && !titleVetoed && !isVideoFilePath(release) && seriesPlusMovieOwnVowelVariantPack(release, target)
  if (!titleOk && seriesPlusMoviePack) titleOk = true
  // R123-2: Multi-year anthology pack listing a year-titled OVA/SPECIAL/ONA (`Pikachu no Fuyuyasumi 1999, 2000, 2001 (OVA 1-7)`).
  const yearTitledAnthology = !seadex && !isVideoFilePath(release) && yearTitledAnthologyPack(release, target)
  if (!titleOk && !titleVetoed && yearTitledAnthology) titleOk = extrasMatched = true
  if (!titleOk && !seadex && !titleVetoed && !isVideoFilePath(release) && prequelYearPackOwnSubtitle(release, target)) {
    titleOk = extrasMatched = true
  }

  // The mirror of the block above, and the reason it is not enough on its own.
  //
  // An extras entry's AniList name is the parent's name plus a marker word — `Kabukichou Sherlock OVA`, `Munou na Nana: Mini Anime`,
  // `Hyakushou Kizoku OVA`. That marker is 3-4 characters against a 15-20 character parent name, which puts it under every length
  // threshold the title gate has: `titlesLooselyMatch` needs an 8-character difference before it reads a trailing addition as
  // meaningful, so a plain `Kandagawa Jet Girls - 01` — an episode of the *TV series* — matches `Kandagawa JET GIRLS OVA` outright and
  // never reaches the parent branch above at all.
  //
  // So the extras marker has to be required, not merely accepted: the entry is an extra, and a release that says nothing about holding
  // one is the parent series. The kind vocabulary is the same one the parent branch uses, which keeps this from becoming a rule about
  // short words in general — `Ghost in the Shell SAC` and `THE FIRST SLAM DUNK` end in short tags too and are not extras of anything.
  //
  // Two exemptions, both reading facts the target already carries:
  //   - A TV-slot extra is *broadcast as* a numbered parent episode (Honzuki's OVA aired
  //     as episode 15), so its releases are named exactly like the parent's and carry no
  //     marker by design. `tvSlotEpisode` is precisely that fact.
  //   - SeaDex rows are keyed by AniList id, so their title text proves nothing either way.
  //
  // Placement: run only after every route to `titleOk` has had its say. Four recovery rules sit below the primary gate; asking the
  // extras question while only the primary answer is known leaves those routes unguarded — a parent episode that fails the primary gate
  // and then recovers via an alias/inventory rule would skip this check. Measured across the four coverage corpora the move is a no-op
  // today; it ships with the comma-head match-key fix because that is what closes the known false accept.

  // A franchise number *inside* the title costs the parser everything after it: "Mob Psycho 100 Reigen Shirarezaru Kiseki no
  // Reinouryokusha" parses as episode 100 of "Mob Psycho", so the title no longer matches and the episode is wrong by two orders of
  // magnitude at once. `numberBelongsToTitle` settles it from the target's own titles — it only says yes when the release spells one of
  // them out in full, number included — and the episode side of the same mistake is undone further down using the identical test.
  // Erai-raws, FreakCrSuBuS and KiyoshiStar all carry this OVA and every one of them was rejected as `no_match`.
  if (!titleOk && !seadex && single != null && numberBelongsToTitle(release, titles, single)) titleOk = true

  // The head the target's own title opens with (`Kino no Tabi` of `Kino no Tabi -the Beautiful World- the Animated Series`)
  // beside the target's own start year (`Kino no Tabi (2017)`): the year names this version of the head, unless another work
  // of that head related to it or answering to its names premiered that year too.
  if (!titleOk && !seadex) {
    titleOk = headWithOwnYear(release, rawTitle, target) || prequelNamedSeason(rawTitle, target, published) || ownTitleOpening(rawTitle, target) ||
      prequelNameNumbersOn(rawTitle, target, single, release, published) ||
      (!titleVetoed && franchiseNameWithOwnSeason(release, rawTitle, target, single, published))
  }
  // R489-1: Bilingual dash/slash-joined franchise head with exact continuous chain absolute episode
  // (`[VipapkStudios] Douluo Dalu - Soul Land | 154v1 |` for `Douluo Dalu: Haishen Zhi Guang`, `chain=143, abs=154`):
  // both halves fold to distinct stripped franchise head bases of `target` (`>=6` alnum chars each).
  if (!titleOk && !seadex && inspectionEra().extraFileProof && single != null &&
      Number(target?.chainEpisodes) > 0 && Number(target?.absoluteEpisode) === single &&
      !(Number(target?.episodes) > 0 && single <= Number(target.episodes))) {
    const cleanLead = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split('|')[0]
      .replace(/\s*[-–—]\s*0*\d{1,4}(?:v\d+)?\s*(?:[\[(]|$).*$/, '').trim()
    const pairM = /^(.{4,80}?)\s+(?:[-–—]|\/)\s+(.{4,80}?)$/.exec(cleanLead)
    if (pairM) {
      const f1 = foldAlnum(pairM[1].trim())
      const f2 = foldAlnum(pairM[2].trim())
      if (f1.length >= 6 && f2.length >= 6 && f1 !== f2) {
        const ownHeads = new Set()
        for (const t of [...(target?.rawSearchTitles || []), ...(target?.titles || []), target?.title, target?.english].filter(Boolean)) {
          const base = String(t).replace(/[:：].*$/, '').replace(/\b(?:part|cour|season)\s*\d+\b/gi, '').trim()
          const fk = foldAlnum(stripSeasonWords(base).body || base)
          if (fk.length >= 6) ownHeads.add(fk)
        }
        if (ownHeads.has(f1) && ownHeads.has(f2)) titleOk = true
      }
    }
  }
  // A line the identity verifier proves is the target's, out while the key aired (a head its airing week places: `[HorribleSubs]
  // Magi - 05`) or a film's own title its film word splits (`Show Movie 20 - Subtitle`), passes the title gate as well; every
  // gate below still runs, and delivery verifies again. A season stated in `SxxEyy` must be the one TVDB files the key under,
  // with TVDB's own number for it, or one the target's own catalog names declare (`catalogOwnSeason`: `Ascendance of a Bookworm
  // S04E04` of `… Season 4`, which TVDB numbers on in its season 1); a season word or tag the verifier weighs (`Fairy Tail S2 -
  // 05`, the catalog's own `Season 2`).
  const bridgeSeason = statedSeasonToken
  if (!titleOk && !seadex && !titleVetoed && (publishedWhileAiring(target, published, release) ||
      filmTypography(release, target) !== release) &&
      (!Number.isFinite(bridgeSeason) || !/(?:^|[^a-z0-9])S\d{1,2}[ ._-]?E\d/i.test(String(release).replace(/_/g, ' ')) ||
      (bridgeSeason === Number(target.mappedSeason) && single === Number(target.mappedEpisode)) ||
      (bridgeSeason > 1 && single === seasonEp && catalogOwnSeason(target, bridgeSeason, single)))) {
    // Not on an alias other catalog works' titles open with too where the line's name runs on past it (`sharedOpening`: `Super
    // Robot Wars OG: The Animation - 05`, another work's title).
    const proof = verifyBenchmarkCandidate({ title: release, pubDate: opts.pubDate }, target)
    const head = foldAlnum(stripReleaseNoise(String(release).replace(/_/g, ' ')).split(/\s[-–—]\s*\d|\bS\d{1,2}E\d/i)[0])
    titleOk = proof.verdict === 'verified' && !(proof.matchedAlias && sharedOpening(proof.matchedAlias) && head.length > foldAlnum(proof.matchedAlias).length)
  }

  // Classic short anthologies list every film in parentheses; bare title match refuses
  // short names inside that long line, so recover when the inventory names this entry.
  if (!titleOk && !seadex && anthologyListsTargetTitle(release, titles)) titleOk = true

  // An extra's own title closing in its kind word (`Saki Biyori Animation`), named without it on a line stating the kind itself
  // (`[Koro-tan yay] Saki Biyori - OAD 01`, its only seeded copy; trace of 2026-11-21, p8-8-31), when no related work answers to the
  // shorter name. A line stating no kind (`Saki Biyori - 01`) is no proof.
  if (!titleOk && !seadex && ownTitleWithoutKindWord(rawTitle, release, target, titles, relatedTitles)) titleOk = true
  // A line naming the target by an own title's words in order with one short inner part left out, its other parts an own title's part
  // before its colon (`Hokuto no Ken - Ten no Haoh - Legends of the Dark King` for `Hokuto no Ken: Raoh Gaiden Ten no Haoh`, whose
  // English title is `Legends of the Dark King: A Fist of the North Star Story`; trace of 2026-11-21, p8-8-31).
  if (!titleOk && !seadex && ownTitleInParts([rawTitle, releaseTitlePrefix(release)], titles, relatedTitles)) titleOk = true

  // Web-rip groups publish under the streamer's English name and carry the entry's own title as an alias tail — `… S01E16 … (Hokuto no
  // Ken: Kenou-gun Zako-tachi no Banka Part 2, Multi-Subs)`. Anitomy hands the title gate the headline only, so the row is refused with
  // the matching spelling written on it. Exact fold-equality against a full target title, so a tail that merely lists the franchise
  // cannot stand in for it.
  //
  // That exact identity also outranks the headline season tag: ToonsHub files Star Catch Tiniping as `Catch! Teenieping S02` with
  // `(Shooting Star Catch! Tiniping)` in the tail. Wiki Star Catch is S5; the S02 is a container, not a claim about this work.
  const namedByAlias = !seadex && releaseAliasNamesTarget(release, titles)
  // Whether the headline *names this entry*, asked blind to the season tag it carries.
  //
  // Not `titleOk`: by this point the primary gate has already refused an `Attack on Titan S03E01` headline against a season-1 target —
  // on the season, which is the very thing the waiver below is deciding — so reading `titleOk` here would answer the question with its
  // own conclusion. Anitomy hands back `rawTitle` with the season tag already stripped, so a fold comparison against the entry's own
  // names is exactly "is this headline this work's name, whatever season it claims". Anitomy keeps the tag *in* the title (`Attack on
  // Titan S3`), so it comes off with `stripSeasonWords` first.
  //
  // Two ways a headline can name this entry, and both have to be asked.
  //
  // Exact first: the headline, minus its season words, folds to one of the entry's names.
  //
  // Then the shape Judas writes — `Shingeki no Kyojin (Attack on Titan) (Season 3)`, both of the entry's names in one headline. No
  // single fold matches that, so the waiver stayed open on the most popular entries in the library (418 rows, 109 entries, reaching
  // rank 1). A headline carrying **two distinct names of this entry** is naming the work outright, and its season tag is a claim about
  // the work rather than a container label.
  //
  // Deliberately not a parenthetical-stripping ladder, which was the first attempt: stripping `Fairy Tail (2014) | Fairy Tail S2` down
  // to bare `Fairy Tail` matches the franchise head, and that headline is precisely the container case the waiver exists for — the
  // entry's own year-disambiguated name is the season-free half. Requiring two *distinct* names keeps the year form on one side and the
  // head on the other, so it stays waived.
  const body = stripSeasonWords(rawTitle).body
  const bodyKey = foldAlnum(body)
  const ownBodies = new Set(titles.map((t) => foldAlnum(stripSeasonWords(String(t || '')).body)).filter((k) => k.length >= 6))
  //
  // …and when the headline is this entry's own name *followed by a sequel's subtitle*. AniList files `Nanatsu no Taizai: Fundo no
    // Shinpan` as a separate work, so a release headlined `Nanatsu no Taizai - Fundo no Shinpan Season 5` has named the franchise this
    // entry heads and then said which season of it this is. The tail alias repeating the head's name in another language adds nothing
  // the headline did not already say, so it cannot be the thing that carries the identity. Measured as the largest remaining source
  // of wrong-season accepts on the head population, reaching rank 23 (`Re ZERO - Starting Life in Another World S04`, `Shokugeki no
  // Souma: Shin no Sara S4`, `DanMachi (S03+OVA)`).
  //
  // Prefix, deliberately, rather than substring: the waiver's own motivating case is a
  // *suffix* — `Catch! Teenieping` sits inside `Star Catch! Teenieping` — and there the
  // headline genuinely is a different, umbrella work that has to yield to the alias.
  const headlineNamesTarget = ownBodies.size > 0 && (ownBodies.has(bodyKey) || [...ownBodies].some((k) => bodyKey.length > k.length && bodyKey.startsWith(k)) ||
    new Set(String(body).split(/[()|\[\]]+/).map((seg) => foldAlnum(stripSeasonWords(seg).body)).filter((seg) => seg.length >= 6 && ownBodies.has(seg))).size >= 2)
  // Not when the headline is one of the entry's names with an installment of its own (`Attack on Titan: The Final Season - 01 | Shingeki
  // no Kyojin`): it names a later installment, and a tail that is the bare name adds nothing (`headlineAddsInstallment`).
  if (!titleOk && namedByAlias && !headlineAddsInstallment(rawTitle, titles)) titleOk = true
  // The line's own name beside its original-script alias (`headlineBesideNativeAlias`) spelling one of the target's titles exactly, no
  // related work's: anitomy read the alias into the title, so the gate above never saw the name alone.
  if (!titleOk && !seadex && !titleVetoed) {
    const head = foldAlnum(headlineBesideNativeAlias(release) || '')
    titleOk = head.length >= 6 && titles.some((title) => foldAlnum(title) === head) &&
      !relatedOf(target).flatMap((relation) => titlesOf(relation)).some((title) => foldAlnum(title) === head)
  }
  // Waive a headline S0N only when the matching alias names this work and does not itself declare a season (Star Catch Tiniping in
  // parens, ToonsHub S02). An alias that *does* declare a season (`Jiu Cang Miao Wo Season 2.5`) still has to agree with the file's S03
  // / S02 tag.
  //
  // …and only when the alias is *doing work the headline could not*. Measured: this waiver was the second-largest source of
  // wrong-season accepts on the mal-top head population — 545 rows across 151 entries, reaching rank 1. `[LostYears] Attack on Titan
  // S03E01 (38) … (Shingeki no Kyojin)` carries the franchise's romaji name in the tail; that alias folds to the season-1 entry's
  // title, declares no season, and so switched off a perfectly good `S03` tag. The season-3 episode was then handed to a season-1
  // request.
  //
  // The discriminator is whether the headline is this entry's own name. For Tiniping the headline (`Catch! Teenieping`) is the
  // franchise umbrella, not the Star Catch entry — only the parenthetical names it, so the alias carries the identity and the container
  // tag must yield to it. For Attack on Titan the headline *is* one of the entry's names and the tail is the same name in the other
  // language: it adds nothing, so it cannot overrule the one piece of season evidence the release actually states. …and only when the
  // headline is a *related* work. The waiver reads a headline that does not name this entry as a container the alias has to overrule,
  // but `[Sylvar] WIND BREAKER Season 2 … | Gakuen Mokushiroku: HIGHSCHOOL OF THE DEAD` is no container of Highschool of the Dead: it
  // is an unrelated show, and it carries this entry's romaji name only because Sylvar appends `| <romaji>` to every release it posts.
  // The sibling row `[Sylvar] High School of the Dead Season 1 … | Gakuen Mokushiroku` is the one that actually belongs here.
  //
  // A genuine container shares vocabulary with the work it umbrellas — `Catch! Teenieping` over `Star Catch! Teenieping`, `Fairy Tail`
  // over `Fairy Tail (2014)`. An unrelated headline shares none, which separates the two without needing to know the franchise tree.
  // Withdrawn only on positive evidence of unrelatedness, never on absence of evidence.
  //
  // Only latin words compare this way. A CJK headline — `物語シリーズ セカンドシーズン 猫物語 (白) 第一巻` for Monogatari Series: Second Season —
  // tokenises to nothing at all, and reading "no shared words" as "unrelated" there refused the one BDMV that is the entry.
  const latinWords = (s) => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4)
  const headWords = new Set(latinWords(body))
  const headlineLooksUnrelated = headWords.size > 0 && !titles.some((t) => latinWords(stripSeasonWords(String(t || '')).body).some((w) => headWords.has(w)))
  const aliasOwnsSeason = namedByAlias && !headlineNamesTarget && !headlineLooksUnrelated && matchingAliasDeclaresSeason(release, titles) == null

  // English specials brand without the "Specials" marker: `Smash Hit!` for `Smash Hit Specials`. Only unnumbered packs — a numbered
  // `Smash Hit! - 01` is the parent TV series. Full-run `Batch` / `Complete` lines without an extras marker are the parent too.
  const kind = extrasKindFromTitles(titles)
  const unnumbered = field.single == null && field.lo == null
  if (!titleOk && !seadex && kind === 'special' && unnumbered && !/\b(?:batch|complete|intégrale|integral)\b/i.test(bothLines)) {
    const relKey = foldAlnum(rawTitle) || foldAlnum(latinMatchForm(fileName || '') || '')
    titleOk = extrasMatched = !!relKey && titles.some((t) => {
      const m = String(t || '').trim().match(/^(.+?)\s+Specials?\s*$/i)
      return !!m && foldAlnum(m[1]) === relKey
    })
  }

  // Title already matched the extras entry itself (`2.43 … Mini Anime` bookends, or an OVA-tagged short name), but the extras-parent
  // branch above only runs when the primary gate fails — so `extrasMatched` stayed false and the episode gates then refused the
  // unnumbered pack. An extras-kind release with no episode number *is* the pack.
  if (titleOk && !extrasMatched && !seadex && kind && releaseMatchesExtrasKind(bothLines, kind) && unnumbered) extrasMatched = true

  if (titleOk && bracketedRemake(release, target)) return { ok: false, reason: 'derivative_work' }

  // A release that carries only a literal alias shared with a relation cannot be credited to
  // either entry. The source title matcher is deliberately broad for discovery; AutoGrab must
  // wait for a target-specific spelling rather than silently assigning a parent/sibling file.
  // Unless, for a single episode, the week it went out places it: the target's episode aired then and no other work of the name could
  // have (`weeklyAiringDoubt`); or, a broadcast release stating no season, nor a part or cour in its name (no disc rip, which a week
  // cannot date), the identity verifier proves the name the target's, every other work answering to it set aside. A stated installment
  // (`Show? Cour 1 - 01`) is one the shared name's other works may hold as well, unless it is the season TVDB files the target under
  // (`ReZero - S02E03` for the second season) or one its own catalog names declare (`catalogOwnSeason`), and no serial sequel
  // had premiered by then (a group may number the sequel as a season of its own); a part in the episode's title (`- 06 - Song, Part 2`) is none.
  // A torrent stating no episode and named as no single video (`Show (01-13)`, `Show (BD 720p)`) is left to the manifest
  // verifier: its files' own names and its count (`countClosedPack`) settle which work of the shared name it holds, or none.
  const lineSeason = statedSeasonToken ?? null
  const packLine = single == null && !isVideoFilePath(release)
  const sequelOut = relatedOf(target).some((relation) => serialSequel(relation) && Number(relation.year) > 0 && !premieredAfter(relation, published))
  // R492-2a: Explicit `(TV)` / `[TV]` format tag on a release for a `TV`/`TV_SHORT` target disambiguates it
  // from related non-TV (`ONA`/`OVA`/`SPECIAL`/`MOVIE`) entries sharing the same title (`Ore, Tsushima (TV)` vs `(ONA)`).
  const explicitTvDisambiguatesNonTvRels = inspectionEra().extraFileProof &&
    ['TV', 'TV_SHORT'].includes(formatOf(target)) &&
    /(?:\(\s*tv\s*\)|\[\s*tv\s*\])/i.test(String(release || '')) &&
    !/(?:\(\s*(?:ona|ova|oad|special|movie)\s*\)|\[\s*(?:ona|ova|oad|special|movie)\s*\])/i.test(String(release || '')) &&
    relatedOf(target).length > 0 &&
    relatedOf(target).every((r) => !['TV', 'TV_SHORT'].includes(formatOf(r)))
  if (titleOk && !extrasMatched && !seadex && !packLine && !explicitTvDisambiguatesNonTvRels && releaseOnlyNamesSharedRelatedAlias(release, target, single, published) &&
      (single == null || (weeklyAiringDoubt(target, { lines: [release], episode: single, season: lineSeason }, published) != null &&
        ((lineSeason != null && ((lineSeason !== Number(target.mappedSeason) && !catalogOwnSeason(target, lineSeason, single)) || sequelOut)) || releaseStatedPartAnyForm(releaseTitlePrefix(release)) != null || discSourced(release) ||
          verifyBenchmarkCandidate({ title: release, pubDate: opts.pubDate }, target).verdict !== 'verified')))) return { ok: false, reason: 'shared_relation_alias' }

  // A line naming a related work by two of its own titles, the first none of the target's own catalog names (`Samurai X - Rurouni Kenshin
  // [Complete]` for Rurouni Kenshin (2023): `Samurai X` is the 1996 series' own title, the remake's only with its year), names that work,
  // a pack line too (round 26, coordinator 2026-11-11: the guard before a closing X reads as a name).
  if (titleOk && !seadex && namesRelatedByTwoTitles(release, target)) return { ok: false, reason: 'shared_relation_alias' }

  // A later part's pack named by its earlier part's own name (`earlierPartPackName`) goes on to its files.
  if (!titleOk && !seadex && packLine && earlierPartPackName(release, target)) titleOk = true
  // R106-1 / R449-2: A multi-season franchise pack (`Recorder and Randsell (Season 1+2+3)`, `Infinity Nado / 战斗王之飓风战魂 saison 1, 2, 3, 5`)
  // whose season span/list covers the sequel's own season and whose >=2-word franchise head prefixes both an own title and a direct same-format prequel's title.
  const seasonListCommaPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    !packLine && single != null && (() => {
      const sp = releaseSeasonSpan(release)
      return !!(sp && single === sp.hi &&
        new RegExp(`\\b(?:seasons?|saisons?|stagion[ei]|temporadas?|staffeln?)\\s*\\d{1,2}(?:\\s*,\\s*\\d{1,2})*\\s*,\\s*${single}\\b`, 'i').test(String(release || '')) &&
        franchiseSeasonSpanPack(release, target))
    })()
  // R482-2: Multi-season `+`/`&`/`and` pack where Anitomy stole the last season digit as `single`
  // (`[WEB] The Furious Yama - Seasons 1 + 2 [1080P]...` -> `anime_title = "The Furious Yama - Seasons 1 +"`, `single = 2`).
  const seasonListPlusAndPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    !packLine && single != null && (() => {
      const sp = releaseSeasonSpan(release)
      if (!sp || single !== sp.hi) return false
      const re = new RegExp(`\\b(?:seasons?|saisons?|stagion[ei]|temporadas?|staffeln?)\\s*\\d{1,2}(?:\\s*(?:,|&|\\+|and)\\s*\\d{1,2})*\\s*(?:&|\\+|and)\\s*${single}\\b`, 'i')
      if (!re.test(String(release || ''))) return false
      if (franchiseSeasonSpanPack(release, target)) return true
      const hasPreq = relatedOf(target).some((r) => ['PREQUEL', 'PARENT'].includes(String(r?.relationType || '').toUpperCase()))
      if (hasPreq || sp.lo !== 1) return false
      const headRaw = String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*[-–—]?\s*\b(?:seasons?|saisons?|stagion[ei]|temporadas?|staffeln?)\s*\d{1,2}.*$/i, '').trim()
      const headFold = foldAlnum(headRaw)
      return headFold.length >= 6 && ownTitleList(target).some((ot) => foldAlnum(ot) === headFold)
    })()
  // R482-3: Tight singular `Season 1-N` franchise pack (`Gregory Horror Show Season 1-4 DVD-RIP mkv`) where Anitomy
  // stole `1-4` as `episode_number = ["1","4"]` (`titleSpan = {lo:1, hi:4}` equals `releaseSeasonSpan`).
  const franchiseTightSeasonRangePack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && (() => {
      const sp = releaseSeasonSpan(release)
      return !!(sp && sp.lo === 1 && sp.hi >= 2 && titleSpan && titleSpan.lo === sp.lo && titleSpan.hi === sp.hi &&
        franchiseSeasonSpanPack(release, target))
    })()
  // R680-3: Comma-listed Roman-numeral multi-season franchise pack (`Legend of the Condor Hero (Shen Diao Xia Lu) I,II,III eng+raw`)
  // covering a sequel season (`>=2`) whose franchise base title (`>=8` alnum) matches both own title (minus Roman season) and a `PREQUEL`.
  const romanListMultiSeasonPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) && (() => {
      const romans = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      let wantS = Number(target?.seasonHint) || 0
      if (!(wantS >= 2 && wantS <= 10)) {
        for (const t of ownAll) {
          const rm = /\b(II|III|IV|V|VI|VII|VIII|IX|X)\b\s*$/i.exec(String(t || '').trim())
          if (rm) { const idx = romans.indexOf(rm[1].toUpperCase()); if (idx >= 2) { wantS = idx; break } }
        }
      }
      if (!(wantS >= 2 && wantS <= 10)) return false
      const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL')
      if (!preqs.length) return false
      const candStr = String(release || '').normalize('NFKC')
      const listM = /\bI\s*,\s*II(?:\s*,\s*(?:III|IV|V|VI|VII|VIII|IX|X))*\b/.exec(candStr)
      if (!listM) return false
      const listed = listM[0].split(',').map((s) => romans.indexOf(s.trim().toUpperCase()))
      if (!listed.length || !listed.every((n, idx) => n === idx + 1) || !listed.includes(wantS)) return false
      const headFold = foldAlnum(candStr.slice(0, listM.index))
      const ownBases = [...new Set(ownAll
        .map((t) => String(t || '').replace(/\s+(?:II|III|IV|V|VI|VII|VIII|IX|X|Season\s*\d+|S\d+|\d+(?:nd|rd|th)\s+Season)\s*$/i, '').trim())
        .map(foldAlnum)
        .filter((f) => f.length >= 8 && headFold.includes(f)))]
      const preqFolds = preqs.flatMap((p) => titlesOf(p)).map((t) => foldAlnum(String(t || '').replace(/\s+(?:II|III|IV|V|VI|VII|VIII|IX|X|Season\s*\d+|S\d+|\d+(?:nd|rd|th)\s+Season)\s*$/i, '')))
      return ownBases.some((b) => preqFolds.some((pf) => pf === b || pf.includes(b) || b.includes(pf)))
    })()
  // R681-3: Continuous-numbered long-running sequel `ONA`/`TV` (`chainEpisodes >= 50`, direct same-format `PREQUEL`
  // with `preqEps >= 50`) in a prequel-titled `E001-E<hi>` pack where `hi > preqEps` and `hi >= chainEpisodes + wanted`.
  const prequelContinuousE001SpanPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) && Number(target?.chainEpisodes) >= 50 && (() => {
      const chainEps = Number(target.chainEpisodes)
      const wanted = Number(target?.nextEpisode) || 1
      const absEp = chainEps + wanted
      const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target) && Number(r?.episodes) >= 50)
      if (preqs.length !== 1) return false
      const preq = preqs[0]
      const candStr = String(release || '').normalize('NFKC')
      const spanM = /(?:^|[\s._\-[(\]])E0*1\s*[-–~]\s*E?0*(\d{2,4})(?=$|[\s._\-\])])/i.exec(candStr)
      if (!spanM) return false
      const hi = Number(spanM[1])
      if (!(hi > Number(preq.episodes) && hi >= absEp)) return false
      const candFold = foldAlnum(candStr)
      const preqFolds = [...new Set(titlesOf(preq).map(foldAlnum).filter((f) => f.length >= 8))]
      if (!preqFolds.some((pf) => candFold.includes(pf))) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownAll.some((ot) => preqFolds.some((pf) => foldAlnum(ot).startsWith(pf)))
    })()
  // R683-1: Multi-ep `OVA`/`ONA`/`SPECIAL` (`episodes >= 2`, `year >= 1980`) with a direct same-format
  // `SEQUEL`/`PREQUEL` (`other.episodes >= 2`, different year), inside a `<Head> Collection (y1-y2)` pack
  // whose listing states `(y1-y2)` matching the two years and carries exact own native title or shared head + `Collection`.
  const ovaChainCollectionYearSpanPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 2 && Number(target?.year) >= 1980 && (() => {
      const ownYr = Number(target.year)
      const fmt = formatOf(target)
      const partners = relatedOf(target).filter((r) => (r?.relationType === 'SEQUEL' || r?.relationType === 'PREQUEL') && formatOf(r) === fmt && Number(r?.episodes) >= 2 && Number(r?.year) >= 1980 && Number(r?.year) !== ownYr)
      if (!partners.length) return false
      const candStr = String(release || '').normalize('NFKC')
      const yrM = /\(\s*(\d{4})\s*[-–~]\s*(\d{4})\s*\)/.exec(candStr)
      if (!yrM) return false
      const y1 = Number(yrM[1]); const y2 = Number(yrM[2])
      const matchedPartner = partners.find((p) => Math.min(ownYr, Number(p.year)) === y1 && Math.max(ownYr, Number(p.year)) === y2)
      if (!matchedPartner) return false
      if (!/\bcollection\b/i.test(candStr)) return false
      const stripPunct = (s) => String(s || '').normalize('NFKC').replace(/[\s~～・：:「」『』()（）[\]【】\-–—]+/g, '')
      const candFlat = stripPunct(candStr)
      const nativeMatch = (target?.nativeTitles || []).some((nt) => {
        const nf = stripPunct(nt)
        return nf.length >= 4 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(nf) && candFlat.includes(nf)
      })
      if (nativeMatch) return true
      const ownAll = [target?.title, target?.english, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      const headMatch = ownAll.some((t) => {
        const cm = /^([^:：]{4,})\s*[:：]/.exec(String(t || '').trim())
        if (!cm) return false
        const hf = foldAlnum(cm[1]).replace(/\d+$/, '')
        return hf.length >= 4 && new RegExp(`\\b${hf}\\s+collection\\b`, 'i').test(candStr.replace(/[^A-Za-z0-9]+/g, ' '))
      })
      return headMatch
    })()
  // R683-2: Multi-ep `TV`/`TV_SHORT`/`ONA` (`episodes >= 12`) in a `<SubsetWords> TV 01-hi` pack (`hi <= episodes`)
  // whose listing title before `TV 01-hi` (`>= 14` alnum, `>= 3` tokens) has every token inside a single `>= 4`-word
  // own literal title of target and NOT all inside any same-format related entry.
  const omittedMiddleWordsOwnTitleTvSpanPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 12 && (() => {
      const fmt = formatOf(target)
      const count = Number(target.episodes)
      const wanted = Number(target?.nextEpisode) || 1
      if (!(wanted >= 1 && wanted <= count)) return false
      const candStr = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
      const fmtRe = fmt === 'ONA'
        ? /\bONA\s+0*1\s*[-–~]\s*0*(\d{2,3})(?=$|[\s._\-\])\[])/i
        : /\bTV\s+0*1\s*[-–~]\s*0*(\d{2,3})(?=$|[\s._\-\])\[])/i
      const fm = fmtRe.exec(candStr)
      if (!fm) return false
      const hi = Number(fm[1])
      if (!(hi >= 6 && hi <= count && wanted <= hi)) return false
      const head = candStr.slice(0, fm.index).trim()
      if (foldAlnum(head).length < 14) return false
      const toks = head.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
      if (toks.length < 3) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      const matchedOwn = ownAll.some((ot) => {
        const oToks = String(ot || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
        return oToks.length >= 4 && toks.every((tk) => oToks.includes(tk))
      })
      if (!matchedOwn) return false
      const sameFmtRels = relatedOf(target).filter((r) => formatOf(r) === fmt)
      if (sameFmtRels.some((r) => titlesOf(r).some((rt) => {
        const rToks = String(rt || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
        return toks.every((tk) => rToks.includes(tk))
      }))) return false
      return true
    })()
  // R684-2: Multi-ep `TV`/`TV_SHORT`/`OVA`/`ONA` (`episodes >= 2`, `year >= 1950`) inside a non-video pack
  // whose listing carries exact `target.year`, explicit matching format word (`TV`/`OVA`/`ONA`), and an exact
  // NFKC whitespace/underscore-stripped `>= 6`-char CJK/kana native title (`Wild 7 (ワイルド７_another_謀略運河) TV (2002)`).
  const nativeTitleExactYearFormatPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 && Number(target?.year) >= 1950 && (() => {
      const fmt = formatOf(target)
      const candStr = String(release || '').normalize('NFKC')
      if (/\b(?:ep\.?|episode)\s*\d|\bS\d{1,2}E\d{1,3}\b|-\s*0*\d{2,3}(?=$|[\s._\-\])\[])/i.test(candStr)) return false
      if (!new RegExp(`(?<!\\d)${Number(target.year)}(?!\\d)`).test(candStr)) return false
      const fmtRe = fmt === 'OVA' ? /\bOVA\b/i : fmt === 'ONA' ? /\bONA\b/i : /\bTV\b/i
      if (!fmtRe.test(candStr)) return false
      const flat = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s_\-–—~～・：:「」『』()（）[\]【】]+/g, '')
      const candFlat = flat(candStr)
      return (target?.nativeTitles || []).some((nt) => {
        const nf = flat(nt)
        return nf.length >= 6 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(nf) && candFlat.includes(nf)
      })
    })()
  // R684-3: Standalone multi-ep `OVA`/`TV`/`TV_SHORT`/`ONA` (`episodes >= 2`, zero `relatedTitles`, zero foreign
  // `aliasOwners`) with a `>= 9`-alnum, `>= 3`-word colon-head (`Ore no Sora` in `Ore no Sora: Keiji-hen`) whose
  // non-video pack headline (stripped of leading `[Group]` and trailing tags) equals that exact colon-head.
  const standaloneColonHeadMultiEpPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && ['OVA', 'TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
    relatedOf(target).length === 0 && !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const rawHead = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[\(\[]/)[0].replace(/[_]+/g, ' ').trim()
      const headFold = foldAlnum(rawHead)
      if (headFold.length < 9) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownAll.some((t) => {
        const m = /^([^:：]+)\s*[:：]\s*\S/.exec(String(t || '').trim())
        if (!m) return false
        const h = m[1].trim()
        return h.split(/\s+/).filter(Boolean).length >= 3 && foldAlnum(h) === headFold
      })
    })()
  // R685-1: Multi-ep `TV_SHORT`/`ONA`/`OVA`/`SPECIAL` (`2 <= episodes <= 26`, no `PREQUEL`) in a single-video
  // compiled release naming exact `>= 10`-alnum own title + `Season 1(st) all episodes` (`Inazma Delivery Season 1st all episodes`).
  const singleVideoSeasonOneAllEpisodesShort = !titleOk && !seadex && isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['TV_SHORT', 'ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 2 && Number(target?.episodes) <= 26 &&
    !relatedOf(target).some((r) => r?.relationType === 'PREQUEL') && (() => {
      const candStr = String(release || '').normalize('NFKC').replace(/[._]+/g, ' ')
      if (!/\b(?:season\s*1(?:st)?|1st\s+season)\s+all\s+episodes\b/i.test(candStr)) return false
      const candFold = foldAlnum(candStr)
      const ownFolds = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
        .filter(Boolean).map(foldAlnum).filter((f) => f.length >= 10))]
      return ownFolds.some((f) => candFold.includes(f))
    })()
  // R685-2: Multi-ep `SPECIAL`/`OVA` (`episodes >= 2`, `target.year >= parent.year`) with a single direct `PARENT`
  // `TV`/`ONA` (`parentEps >= 12`, zero competing extras on `parent.extras`), inside a bare non-video pack whose
  // cleaned headline equals a `>= 10`-alnum exact title of `PARENT` (`Glass Fleet`).
  const parentBareTitleZeroRivalPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 && (() => {
      const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 12)
      if (parents.length !== 1) return false
      const parent = parents[0]
      if (Number(target?.year) > 0 && Number(parent?.year) > 0 && Number(target.year) < Number(parent.year)) return false
      const rivalExtras = (Array.isArray(parent.extras) ? parent.extras : []).filter((ex) => Number(ex?.id) !== Number(target?.anilistId))
      if (rivalExtras.length > 0) return false
      const rawHead = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[\(\[]/)[0].replace(/[_]+/g, ' ').trim()
      const headFold = foldAlnum(rawHead)
      if (headFold.length < 10) return false
      return titlesOf(parent).some((pt) => foldAlnum(pt) === headFold)
    })()
  // R686-2: Standalone multi-ep `TV`/`TV_SHORT`/`ONA`/`OVA` (`episodes >= 2`, zero anime relations, zero foreign
  // `aliasOwners`) with a `>= 10`-alnum `>= 2`-word colon-head (`Kaeru no Pickles` in `Kaeru no Pickles: Kimochi no Iro`),
  // whose bilingual slash-separated release headline (`A/B - 01`) matches that exact colon-head on one side and states
  // the exact requested episode (`target.nextEpisode`).
  const standaloneColonHeadBilingualSlashEp = !titleOk && !seadex && inspectionEra().extraFileProof &&
    ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
    Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes) &&
    !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const wantEp = Number(target.nextEpisode)
      const pEp = Array.isArray(parsed?.episodeNumber) ? null : Number(parsed?.episodeNumber)
      if (pEp !== wantEp) return false
      const candStr = String(release || '').normalize('NFKC')
      if (/\b(?:S0*[2-9]|season\s*[2-9]|part\s*[2-9])\b/i.test(candStr)) return false
      if (formatOf(target) !== 'OVA' && /\b(?:ova|oad|oav|specials?|movies?|films?|pv|cm|preview|trailer)\b/i.test(candStr)) return false
      const headRaw = candStr.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*[-–—]\s*0*\d{1,3}(?:v\d+)?(?=\s|$|[\(\[]).*/i, '').split(/[\(\[]/)[0].trim()
      if (!/[\/／]/.test(headRaw)) return false
      const parts = headRaw.split(/[\/／]/).map((s) => foldAlnum(s)).filter(Boolean)
      if (parts.length < 2 || parts.length > 3) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownAll.some((t) => {
        const m = /^([^:：]+)\s*[:：]\s*\S/.exec(String(t || '').trim())
        if (!m) return false
        const h = m[1].trim()
        const hf = foldAlnum(h)
        return hf.length >= 10 && (h.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 2 && parts.includes(hf)
      })
    })()
  // R687-2: 1-ep `MOVIE` (`year >= 1950`, `PARENT`/`ALTERNATIVE` TV relation, zero competing same-year `MOVIE`
  // relations) with a `>= 10`-alnum `>= 2`-word colon-head (`Gegege no Kitarou` in `Gegege no Kitarou: Chisougan`),
  // matched by a release carrying its Hepburn-normalized colon-head + explicit `movie`/`film`/`gekijouban` + exact
  // `target.year` (`GeGeGe no Kitaro movie #02 (1980) - The Geomancer's Eye`) and no other 4-digit year.
  const franchiseColonHeadMovieExactYear = !titleOk && !seadex && inspectionEra().extraFileProof &&
    formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    Number(target?.year) >= 1950 && (() => {
      const rels = relatedOf(target)
      if (!rels.some((r) => ['PARENT', 'ALTERNATIVE'].includes(r?.relationType) && ['TV', 'TV_SHORT'].includes(formatOf(r)))) return false
      const tYear = Number(target.year)
      if (rels.some((r) => formatOf(r) === 'MOVIE' && (!Number(r?.year) || Number(r.year) === tYear))) return false
      const candStr = String(release || '').normalize('NFKC')
      if (!/\b(?:movie|film|gekijou?ban)\b/i.test(candStr)) return false
      const yrs = [...candStr.matchAll(/(?<!\d)(19[2-9]\d|20[0-3]\d)(?!\d)/g)].map((m) => Number(m[1]))
      if (!yrs.includes(tYear) || !yrs.every((y) => y === tYear)) return false
      const hep = (s) => foldAlnum(s).replace(/ou|oo/g, 'o').replace(/uu/g, 'u')
      const candHep = hep(candStr)
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownAll.some((t) => {
        const m = /^([^:：]+)\s*[:：]\s*\S/.exec(String(t || '').trim())
        if (!m) return false
        const h = m[1].trim()
        return foldAlnum(h).length >= 10 && (h.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 2 && candHep.includes(hep(h))
      })
    })()
  // R688-2: Multi-season continuous-run sequel `ONA`/`TV`/`TV_SHORT` (`episodes >= 6`, single direct same-format
  // `PREQUEL` with `preqEps >= 12` and `SEQUEL` with `seqEps >= 6`) inside a prequel-titled bracketed `[01-<hi> Fin]`
  // complete box where `hi >= prior + episodes + seqEps` (`[GM-Team][国漫][仙武传][Legend of Xianwu][2023][01-173 Fin]`).
  const prequelContinuousBracketFinMultiSeasonPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) && Number(target?.episodes) >= 6 && (() => {
      const fmt = formatOf(target)
      const count = Number(target.episodes)
      const rels = relatedOf(target)
      const preqs = rels.filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === fmt && Number(r?.episodes) >= 12)
      const seqs = rels.filter((r) => r?.relationType === 'SEQUEL' && formatOf(r) === fmt && Number(r?.episodes) >= 6)
      if (preqs.length !== 1 || seqs.length !== 1) return false
      const preq = preqs[0]
      const prior = Number(target?.chainEpisodes) > 0 ? Number(target.chainEpisodes) : Number(preq.episodes)
      if (!(prior >= 12)) return false
      const candStr = String(release || '').normalize('NFKC')
      if (/\b(?:S0*[2-9]|Season\s*[2-9]|2nd\s+Season|3rd\s+Season)\b|第\s*[2-9二三四五六七八九]\s*季/i.test(candStr)) return false
      const spanM = /\[\s*0*1\s*[-–~]\s*0*(\d{2,4})(?:\s*(?:fin|end|全|完))?\s*\]/i.exec(candStr)
      if (!spanM) return false
      const hi = Number(spanM[1])
      if (!(hi >= prior + count + Number(seqs[0].episodes))) return false
      const candFold = foldAlnum(candStr)
      const preqLatin = [...new Set(titlesOf(preq).map(foldAlnum).filter((f) => f.length >= 8))]
      const preqCjk = [...new Set(titlesOf(preq).map((s) => String(s || '').normalize('NFKC').replace(/\s+/g, '')).filter((s) => s.length >= 3 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s)))]
      const candNoSpace = candStr.replace(/\s+/g, '')
      if (!preqLatin.some((f) => candFold.includes(f)) && !preqCjk.some((c) => candNoSpace.includes(c))) return false
      const ownLatin = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean).map(foldAlnum)
      const ownCjk = (target?.nativeTitles || []).map((s) => String(s || '').normalize('NFKC').replace(/\s+/g, ''))
      return preqLatin.some((pf) => ownLatin.some((of) => of.startsWith(pf))) || preqCjk.some((pc) => ownCjk.some((oc) => oc.includes(pc)))
    })()
  // R689-1: Multi-ep `OVA` (`episodes >= 2`, `year >= 1950`, `>= 8`-alnum `>= 2`-word colon-head shared with a
  // `SEQUEL`/`PREQUEL` `OVA`) inside a non-video `[<y1>-<y2>] <ColonHead> ... OVA` collection pack spanning `target.year`
  // (`[1987-1990] Taiman Blues_たいまんぶるうす_OVA`).
  const ovaYearRangeHeadPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    formatOf(target) === 'OVA' && Number(target?.episodes) >= 2 && Number(target?.year) >= 1950 && (() => {
      const tYear = Number(target.year)
      const candStr = String(release || '').normalize('NFKC')
      if (!/(?:^|[^a-z0-9])ova(?:[^a-z0-9]|$)/i.test(candStr.replace(/_/g, ' '))) return false
      const yrM = /\[\s*(19[5-9]\d|20[0-3]\d)\s*[-–~]\s*(19[5-9]\d|20[0-3]\d)\s*\]/.exec(candStr)
      if (!yrM || tYear < Number(yrM[1]) || tYear > Number(yrM[2])) return false
      const ovaChain = relatedOf(target).filter((r) => ['SEQUEL', 'PREQUEL'].includes(r?.relationType) && formatOf(r) === 'OVA')
      if (!ovaChain.length) return false
      const candFold = foldAlnum(candStr)
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownAll.some((t) => {
        const m = /^([^:：]+)\s*[:：]\s*\S/.exec(String(t || '').trim())
        if (!m) return false
        const h = m[1].trim()
        const hf = foldAlnum(h)
        return hf.length >= 8 && (h.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 2 && candFold.includes(hf) &&
          ovaChain.some((r) => titlesOf(r).some((rt) => foldAlnum(rt).startsWith(hf)))
      })
    })()
  // R689-2: 1-ep `MOVIE` with a `PARENT` serial whose own title carries `3D` alongside a `>= 7`-alnum parent title
  // (zero other `3D` `MOVIE` relations), matched by a release stating `<ParentTitle>` + `3D` + `Movie`/`Film`
  // (`Atashin'chi The 3D Movie - English subtitles [1080p][ATTKC] (Atashinchi)`).
  const parentFranchise3dMovie = !titleOk && !seadex && inspectionEra().extraFileProof &&
    formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && (() => {
      const rels = relatedOf(target)
      const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)))
      if (!parents.length) return false
      if (rels.some((r) => formatOf(r) === 'MOVIE' && titlesOf(r).some((rt) => /\b3d\b/i.test(String(rt || ''))))) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      if (!ownAll.some((t) => /\b3d\b/i.test(String(t || '')))) return false
      const parentFolds = [...new Set(parents.flatMap((p) => titlesOf(p)).map(foldAlnum).filter((f) => f.length >= 7))]
      if (!parentFolds.length || !ownAll.some((t) => parentFolds.some((pf) => foldAlnum(t).includes(pf)))) return false
      const candStr = String(release || '').normalize('NFKC')
      if (!/\b3d\b/i.test(candStr) || !/\b(?:movie|film|gekijou?ban)\b/i.test(candStr)) return false
      const yrs = [...candStr.matchAll(/(?<!\d)(19[5-9]\d|20[0-3]\d)(?!\d)/g)].map((m) => Number(m[1]))
      if (yrs.length && Number(target?.year) > 0 && !yrs.includes(Number(target.year))) return false
      const candFold = foldAlnum(candStr)
      return parentFolds.some((pf) => candFold.includes(pf))
    })()
  // R689-3: 1-ep anthology short (`ONA`/`MOVIE`/`OVA`/`SPECIAL`, `year >= 1990`) with `>= 1` same-year `OTHER` 1-ep
  // co-short relation and a distinctive `>= 10`-alnum `>= 2`-word own colon-head (`Deliver Police` in
  // `DELIVER POLICE: Nishitokyo-shi Deliver Keisatsutai`), inside a comma-listed `<Project> <YYYY> - <Short1>, <Short2>, ...`
  // anthology pack naming exact `target.year`, own colon-head, and at least one co-short.
  const anthologyCommaListOwnColonHeadShort = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['ONA', 'MOVIE', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    Number(target?.year) >= 1990 && (() => {
      const tYear = Number(target.year)
      const candStr = String(release || '').normalize('NFKC')
      if (!candStr.includes(',') || !new RegExp(`(?<!\\d)${tYear}(?!\\d)`).test(candStr)) return false
      const coShorts = relatedOf(target).filter((r) => r?.relationType === 'OTHER' && Number(r?.episodes) === 1 && Number(r?.year) === tYear)
      if (!coShorts.length) return false
      const candFold = foldAlnum(candStr)
      const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
      const hasCoShort = coShorts.some((r) => titlesOf(r).some((rt) => { const rf = foldAlnum(rt); return rf.length >= 4 && candFold.includes(rf) }))
      if (!hasCoShort) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownAll.some((t) => {
        const m = /^([^:：]+)\s*[:：]\s*\S/.exec(String(t || '').trim())
        if (!m) return false
        const h = m[1].trim()
        const hf = foldAlnum(h)
        return hf.length >= 10 && (h.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 2 && candFold.includes(hf) && !relFolds.some((rf) => rf.includes(hf))
      })
    })()
  // R690-1: Multi-ep `OVA`/`ONA`/`SPECIAL` (`episodes >= 2`) with `>= 2` distinct own subtitled synonyms
  // (`<OwnHead>[: -]+<Sub>`, e.g. `Yuki Terai: Secret Films` & `Yuki Terai: Secret Live`) whose `<OwnHead>`
  // (`>= 8` alnum, `>= 2` words) is unshared with any relation or rival aliasOwner, inside `[Group] <OwnHead> Collection`.
  const ownTitleCollectionPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 2 && (() => {
      const tid = Number(target?.anilistId)
      const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
      const rivalKeys = new Set((target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean))
      const ownAll = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean))]
      const cleanCand = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/, '').trim()
      const colM = /^(.+?)\s+collection$/i.exec(cleanCand)
      if (!colM) return false
      const candHeadFold = foldAlnum(colM[1])
      if (candHeadFold.length < 8 || (colM[1].toLowerCase().match(/[a-z]{2,}/g) || []).length < 2) return false
      if (rivalKeys.has(candHeadFold) || relFolds.some((rf) => rf === candHeadFold || rf.startsWith(candHeadFold))) return false
      const hasHeadOwn = ownAll.some((t) => foldAlnum(t) === candHeadFold)
      if (!hasHeadOwn) return false
      const subFolds = new Set()
      for (const t of ownAll) {
        const sm = /^(.+?)\s*(?:[:：]|[-–—])\s*(\S.+)$/.exec(String(t || '').trim())
        if (!sm) continue
        if (foldAlnum(sm[1]) === candHeadFold) {
          const sf = foldAlnum(sm[2])
          if (sf.length >= 6) subFolds.add(sf)
        }
      }
      return subFolds.size >= 2
    })()
  // R690-2: 1-ep `MOVIE` whose certified `parentFilmPlace` (`>= 2`, `>= 3` exact-day-dated `parent.films`, no ties,
  // sole `PARENT` serial, no own number / `absoluteEpisode` conflict) matches `<ParentHead> [(Alt)] [The] Movie <place>`,
  // with optional pure language/subtitles tag (`- English subtitles`) or distinctive own subtitle word.
  const parentFilmPlaceNumberedMovie = !titleOk && !seadex && inspectionEra().extraFileProof &&
    formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && (() => {
      const tid = Number(target?.anilistId)
      const serialParents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
      if (serialParents.length !== 1 || !Array.isArray(serialParents[0].films)) return false
      const films = serialParents[0].films
      const ownFilm = films.find((f) => Number(f?.id) === tid)
      if (!ownFilm || films.length < 3 || films.some((f) => !(Number(f?.premiered) % 100 > 0)) ||
          films.some((f) => f !== ownFilm && Number(f?.premiered) === Number(ownFilm.premiered))) return false
      const place = films.filter((f) => Number(f.premiered) < Number(ownFilm.premiered)).length + 1
      if (!(place >= 2)) return false
      if (Number(target?.absoluteEpisode) > 0 && Number(target.absoluteEpisode) !== place) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      const primaryHeadFolds = [target?.title, target?.english, target?.displayTitle].filter(Boolean).map(foldAlnum)
      const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
      const candStr = String(release || '').normalize('NFKC')
      const yrs = [...candStr.matchAll(/(?<!\d)(19[5-9]\d|20[0-3]\d)(?!\d)/g)].map((m) => Number(m[1]))
      if (yrs.length && Number(target?.year) > 0 && !yrs.includes(Number(target.year))) return false
      const langNoteRe = /^[-–—:\s]*(?:(?:english|eng|japanese|jpn|chinese|spanish|french|german|multi|dual)\s+)?(?:subtitles?|subs?|dub(?:bed)?|raw|audio|uncensored|remastered|v\d+)\s*$/i
      const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      for (const head of titlesOf(serialParents[0])) {
        const headWords = String(head || '').match(/[\p{L}\p{N}]+/gu)
        const headFold = foldAlnum(head)
        if (!headWords || headFold.length < 5 || !primaryHeadFolds.some((p) => p.startsWith(headFold))) continue
        if (relFolds.some((rf) => rf === `${headFold}movie${place}` || rf === `${headFold}film${place}`)) continue
        const headRe = headWords.map(esc).join(String.raw`[^\p{L}\p{N}]+`)
        const re = new RegExp(
          String.raw`^(?:\s*\[[^\]]*\])*\s*${headRe}(?:\s*\(([^()]{2,40})\))?(?:[^\p{L}\p{N}]+the)?[^\p{L}\p{N}]+(?:movie|film)[^\p{L}\p{N}]+0*${place}(?!\d)(?!\s*[-~&+,]\s*\d)(?!\s*[+&])` +
          String.raw`(\s*[-–—:]\s*[^[\]()]+?)?(?=\s*(?:[[(]|\.[a-z0-9]{2,4}$|$))`,
          'iu'
        )
        const m = re.exec(candStr)
        if (!m) continue
        const alt = (m[1] || '').trim()
        if (alt && (/\d/.test(alt) || relFolds.some((rf) => rf.length >= 6 && rf !== headFold && foldAlnum(alt).includes(rf)))) continue
        const sub = (m[2] || '').trim()
        if (sub && !langNoteRe.test(sub)) {
          if (/[+&]|\b(?:movie|film)\s+\d/i.test(sub)) continue
          const subWords = sub.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]{6,}/g) || []
          const ownWords = new Set(ownAll.flatMap((t) => String(t || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]{6,}/g) || []))
          if (!subWords.some((w) => ownWords.has(w))) continue
        }
        return true
      }
      return false
    })()
  // R690-3: Feature-length (`duration >= 60`) 1-ep `OVA`/`SPECIAL` with a sole `PARENT` TV/TV_SHORT serial having
  // zero rival extras (`Array.isArray(parent.extras) && parent.extras.length === 0`) and zero other non-TV relations,
  // released as `<ParentHead> Movie` / `<ParentHead> Film` (`[tribute]_wellber_no_monogatari_movie_...mkv`).
  const featureLengthSoleParentExtraMovie = !titleOk && !seadex && inspectionEra().extraFileProof &&
    ['OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    Number(target?.duration) >= 60 && (() => {
      const rels = relatedOf(target)
      const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
      if (parents.length !== 1 || !Array.isArray(parents[0].extras) || parents[0].extras.length !== 0) return false
      if (rels.some((r) => r !== parents[0] && !['TV', 'TV_SHORT'].includes(formatOf(r)))) return false
      const candStr = String(release || '').normalize('NFKC').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ')
      const yrs = [...candStr.matchAll(/(?<!\d)(19[5-9]\d|20[0-3]\d)(?!\d)/g)].map((m) => Number(m[1]))
      if (yrs.length && Number(target?.year) > 0 && !yrs.includes(Number(target.year))) return false
      const headLine = candStr.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(]/)[0].trim()
      const movM = /^(.+?)\s+(?:movie|film|gekijou?ban)$/i.exec(headLine)
      if (!movM) return false
      const candHeadFold = foldAlnum(movM[1])
      if (candHeadFold.length < 10 || (movM[1].toLowerCase().match(/[a-z]{2,}/g) || []).length < 2) return false
      const ownPrimaryFold = foldAlnum(target?.title || target?.displayTitle || '')
      if (!ownPrimaryFold.startsWith(candHeadFold)) return false
      return titlesOf(parents[0]).some((pt) => {
        const pf = foldAlnum(pt)
        if (pf === candHeadFold) return true
        const cm = /^([^:：]+)\s*[:：]\s*\S/.exec(String(pt || '').trim())
        return cm && foldAlnum(cm[1]) === candHeadFold
      })
    })()
  // R483-1: Multi-episode (`>=3` ep) work whose colon-head (`>=8` alnum, e.g. `Utsunomiko` in `Utsunomiko: Tenjou-hen`)
  // is the ONLY multi-episode entry in its franchise (every related entry has `episodes === 1` and no foreign aliasOwner
  // has `episodes >= 2`), admitting a non-video pack whose colon-head equals it with a translated subtitle (`Utsunomiko: Heaven Chapter`).
  const soleMultiEpColonHeadPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && Number(target?.episodes) >= 3 && !/\b(?:movies?|films?|gekijou?ban)\b/i.test(String(release || '')) && (() => {
      const rels = relatedOf(target)
      if (!rels.length || !rels.every((r) => Number(r?.episodes) === 1)) return false
      if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId) && !(Number(o?.episodes) === 1))) return false
      const ownColonHeads = new Set(
        [target?.title, target?.english, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
          .filter(Boolean)
          .flatMap((t) => {
            const m = /^([^:：]{6,80}?)\s*[:：]\s*\S/.exec(String(t || '').trim())
            const k = m ? foldAlnum(m[1]) : ''
            return k.length >= 8 ? [k] : []
          })
      )
      if (!ownColonHeads.size) return false
      const cleanRel = String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const rm = /^([^:：]{6,80}?)\s*[:：]\s*\S/.exec(cleanRel)
      return !!(rm && ownColonHeads.has(foldAlnum(rm[1])))
    })()
  // R484-2: `TV` target (`episodes >= 6`, season 1) whose literal title includes `TV` before `: Season 1...`
  // (`Peeping Life TV: Season 1??`) receiving a non-video pack omitting `TV` while explicitly stating
  // `<Base> S1` / `<Base> Season 1` AND an exact `1..episodes` span (`[HorribleSubs] Peeping Life S1 (01-12)`),
  // where no related entry or foreign aliasOwner has `episodes >= target.episodes`.
  const tvFormatOmittedOwnSeasonExactSpanPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && formatOf(target) === 'TV' && Number(target?.episodes) >= 6 && !(Number(target?.seasonHint) > 1) &&
    titleSpan && titleSpan.lo === 1 && titleSpan.hi === Number(target.episodes) && (() => {
      const count = Number(target.episodes)
      if (relatedOf(target).some((r) => Number(r?.episodes) >= count)) return false
      const tid = Number(target?.anilistId)
      if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== tid && Number(o?.episodes) >= count)) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      const bases = new Set()
      for (const t of ownAll) {
        const m = /^(.+?)\s+TV(?:\s*[:：\-–—]?\s*(?:Season\s*0*1|S0*1|1st\s*Season)\b.*|\s*)$/i.exec(String(t).trim())
        if (!m) continue
        const b = m[1].trim()
        const fk = foldAlnum(b)
        const words = b.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        if (fk.length >= 8 && words.length >= 2) bases.add(fk)
      }
      if (!bases.size) return false
      const cleanRel = String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const sm = /^(.+?)\s+(?:S0*1|Season\s*0*1|1st\s*Season)(?![0-9])/i.exec(cleanRel)
      if (!sm) return false
      return bases.has(foldAlnum(sm[1]))
    })()
  // R485-3: Standalone multi-ep (`>=3` ep) anime with ZERO anime relations and ZERO foreign aliasOwners
  // whose colon-head (or colon-head minus 1 leading qualifier like `Bessatsu`) has `>=3` words & `>=12` alnum
  // (`Kamen Rider Saber` in `Bessatsu Kamen Rider Saber: Tanpen Katsudou Mangashuu`), packed as
  // `<CoreTitle> Anime 01-N` with exact `1..episodes` span.
  const standaloneCoreTitleAnimeTagExactSpanPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    packLine && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 3 && (() => {
      const dotSpan = titleSpan || releaseEpisodeSpan(String(release || '').replace(/[._]+/g, ' '))
      if (!dotSpan || dotSpan.lo !== 1 || dotSpan.hi !== Number(target.episodes)) return false
      if (relatedOf(target).some((r) => !['MANGA', 'NOVEL', 'ONE_SHOT'].includes(formatOf(r)))) return false
      const tid = Number(target?.anilistId)
      if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== tid)) return false
      const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      const cores = new Set()
      for (const t of ownAll) {
        const cm = /^([^:：]{8,100}?)\s*[:：]\s*\S/.exec(String(t).trim())
        if (!cm) continue
        const head = cm[1].trim()
        const toks = head.split(/[^A-Za-z0-9]+/).filter(Boolean)
        for (const slice of [toks, toks.slice(1)]) {
          if (slice.length >= 3 && slice.every((w) => w.length >= 2)) {
            const fk = foldAlnum(slice.join(' '))
            if (fk.length >= 12) cores.add(fk)
          }
        }
      }
      if (!cores.size) return false
      const cleanRel = String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/[._]+/g, ' ').trim()
      const am = /^(.+?)\s+Anime\b/i.exec(cleanRel)
      return !!(am && cores.has(foldAlnum(am[1])))
    })()
  const pairedRelatedBundle = !titleOk && !seadex && !isVideoFilePath(release) && pairedRelatedTitleBundle(release, target)
  // R489-2: Spin-off/companion series (`episodes >= 3`, unique `PARENT` serial, zero `SEQUEL`/`PREQUEL`) packed as
  // `<OwnTitle> - <ParentTitle> <ShortTag> (01-N)` (`[BlueLobster] Room Mate - One Room Side M (01-12)`).
  const ownTitleDashParentSpanPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 3 &&
    !relatedOf(target).some((r) => ['SEQUEL', 'PREQUEL'].includes(r?.relationType)) && (() => {
      const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && serialFormat(r))
      if (parents.length !== 1) return false
      const ownKeys = new Set([...(target?.rawSearchTitles || []), target?.title, target?.english].filter((t) => {
        const words = String(t || '').trim().split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        return words.length >= 2 && foldAlnum(t).length >= 6
      }).map(foldAlnum))
      if (!ownKeys.size) return false
      const tid = Number(target?.anilistId)
      if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== tid && ownKeys.has(String(o?.key || '').split('|')[0]))) return false
      const parentKeys = [...new Set(titlesOf(parents[0]).map(foldAlnum).filter((k) => k.length >= 5))]
      const cleanRel = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const sp = releaseEpisodeSpan(cleanRel)
      if (!sp || sp.lo !== 1 || sp.hi !== Number(target.episodes)) return false
      const headPart = cleanRel.replace(/\s*[\[(]?\s*0*1\s*[-~–]\s*0*\d{1,3}\s*[\])]?.*$/, '').trim()
      const cm = /^(.+?)\s+[-–—]\s+(.+)$/.exec(headPart)
      if (!cm || !ownKeys.has(foldAlnum(cm[1]))) return false
      const subFk = foldAlnum(cm[2])
      return parentKeys.some((pk) => subFk.startsWith(pk) && subFk.length <= pk.length + 18)
    })()
  // R490-2a: Sequel with bare trailing season digit (`<Head> N`, `N >= 2`, confirmed by a direct serial `PREQUEL`
  // ending in `N - 1`, or bare `<Head>` when `N === 2`) released as `<Head> [(<AltOwnHead>)] S<N> / Season <N>`
  // (`Spirit Realm (Ling Yu) S06 Ep 01-12 720p Eng sub`).
  const bareDigitSeasonPrequelConfirmed = !titleOk && !seadex && inspectionEra().extraFileProof &&
    formatOf(target) !== 'MOVIE' && Number(target?.episodes) !== 1 && (() => {
      const relSeason = releaseSeasonFromTitle(release) || Number(parsed?.animeSeason)
      if (!(Number.isFinite(relSeason) && relSeason >= 2)) return false
      const relPart = releaseStatedPartAnyForm(release)
      const wantPart = partSplitNumber(target?.title || '') || target?.partHint || null
      if (Number.isFinite(relPart) && relPart > 1 && relPart !== wantPart) return false
      const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && serialFormat(r))
      if (!preqs.length) return false
      const preqTitles = preqs.flatMap((r) => titlesOf(r))
      const ownPool = [...(target?.rawSearchTitles || []), ...(target?.titles || []), target?.title, target?.english].filter(Boolean)
      const heads = new Set()
      for (const t of ownPool) {
        const m = /^(.*[A-Za-z])\s+(\d{1,2})\s*$/.exec(String(t).trim())
        if (!m || Number(m[2]) !== relSeason) continue
        if (/\b(?:episodes?|eps?|specials?|ovas?|oads?|oavs?)\s+\d{1,2}\s*$/i.test(String(t))) continue
        const h = m[1].trim()
        if (foldAlnum(h).length >= 5) heads.add(h)
      }
      if (!heads.size) return false
      const headFolds = new Set([...heads].map(foldAlnum))
      const preqConfirms = preqTitles.some((pt) => {
        const s = String(pt || '').trim()
        if (relSeason === 2 && headFolds.has(foldAlnum(s))) return true
        const pm = /^(.*[A-Za-z])\s+(\d{1,2})\s*$/.exec(s)
        return !!(pm && Number(pm[2]) === relSeason - 1 && headFolds.has(foldAlnum(pm[1])))
      })
      if (!preqConfirms) return false
      const stripAltOwnParen = (s) => String(s || '').replace(/\s*\(([^()]{3,60})\)\s*(?=(?:S0*\d{1,2}|Season\s*0*\d{1,2})\b)/i, (full, inner) => {
        return headFolds.has(foldAlnum(inner)) ? ' ' : full
      }).replace(/\s+/g, ' ').trim()
      const wordedTargets = [...heads].flatMap((h) => [`${h} Season ${relSeason}`, `${h} S${relSeason}`])
      const candidates = [...new Set([parsed?.animeTitle, stripAltOwnParen(parsed?.animeTitle), stripAltOwnParen(release), release].filter(Boolean))]
      return candidates.some((c) => releaseMatchesTargetTitles(c, wordedTargets, { seasonHint: relSeason, partHint: wantPart }))
    })()
  // R491-3: Parent TV BD/DVD disc pack of a unique serial PARENT (zero rival extras) for an ONA/SPECIAL mini-anime
  // (`Puchi/Petit/Mini/Short/Chibi Anime Gekijou/Theater`, `episodes >= 3`) to inspect for a dedicated subfolder.
  const parentBdPackGekijouTheater = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 3 && (() => {
      const tid = Number(target?.anilistId)
      const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && serialFormat(r))
      if (parents.length !== 1) return false
      const parent = parents[0]
      if (Array.isArray(parent.extras) && parent.extras.some((e) => Number(e?.id) !== tid)) return false
      const tYear = Number(target?.year)
      if (tYear > 0 && Number(parent.year) > 0 && Number(parent.year) !== tYear) return false
      const ownAll = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      if (!ownAll.some((t) => /\b(?:puchi|petit|mini|short|chibi)\s+anime\s+(?:gekijou?|theater|theatre)\b/i.test(String(t)))) return false
      const candStr = String(release || '').normalize('NFKC')
      if (!/\b(?:bd|bdrip|bluray|blu-ray|dvd|dvdrip)\b/i.test(candStr)) return false
      const parentKeys = [...new Set(titlesOf(parent).map((t) => foldAlnum(String(t || '').replace(/\s*\([^)]*\)\s*/g, ' '))).filter((k) => k.length >= 6))]
      return parentKeys.some((pk) => foldAlnum(candStr).includes(pk))
    })()
  // R492-3a: Multi-season `ONA`/`TV`/`TV_SHORT` sequel (`episodes >= 6`, `chainEpisodes >= 6`, direct serial `PREQUEL`,
  // own title `<Head> N` with `>=10`-alnum `>=2`-word `<Head>`) packed under the bare franchise `<Head>` with no season tag
  // (`Ni Yian Jian Shen (The Fabulous Sword God)`) to inspect for an exact `1..(chainEpisodes + episodes)` bijection.
  // R714-1: only a pack whose stated span starts at 1 is that `1..(chainEpisodes + episodes)` run; one starting later (`Legend of
  // Xianwu Ep. 27-104`, the sequel's continuous numbering after the prequel) is read by the continuous-span rules (R415-2).
  const statedSpanLo = Array.isArray(parsed?.episodeNumber) ? Number(parsed.episodeNumber[0]) : null
  const statedSpanHi = Array.isArray(parsed?.episodeNumber) ? Number(parsed.episodeNumber[1]) : null
  const relSpan492 = releaseEpisodeSpan(release)
  const effectiveSpanLo = statedSpanLo ?? relSpan492?.lo ?? null
  const effectiveSpanHi = statedSpanHi ?? relSpan492?.hi ?? null
  const sequelBareFranchiseHeadPack = !titleOk && !seadex && packLine && inspectionEra().extraFileProof && !(effectiveSpanLo > 1) &&
    !(effectiveSpanHi > 0 && effectiveSpanHi <= Number(target?.chainEpisodes)) &&
    ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) && Number(target?.episodes) >= 6 && Number(target?.chainEpisodes) >= 6 &&
    relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && serialFormat(r)) && (() => {
      const candStr = String(release || '').normalize('NFKC')
      if (releaseSeasonFromTitle(candStr)) return false
      const candFold = foldAlnum(candStr)
      const ownPool = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      for (const t of ownPool) {
        const m = /^(.*[A-Za-z])\s+([2-9]|\d{2})\s*$/.exec(String(t).trim())
        if (!m) continue
        const h = m[1].trim()
        const words = h.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        const hk = foldAlnum(h)
        if (words.length >= 2 && hk.length >= 10 && candFold.includes(hk)) return true
      }
      return false
    })()
  // R493-1a: `TV`/`TV_SHORT`/`ONA` series with no serial `PREQUEL` and no season >= 2 hint, having a single earlier
  // `ALTERNATIVE` serial relation whose title is a strict prefix of target's own unique title (`Sister Princess` ⊂
  // `Sister Princess RePure`), packed as `<OwnFullTitle> - Season 2` (`Sister Princess Re Pure - Season 2`).
  const altEarlierSeriesOwnTitleSeasonTwo = !seadex && packLine && inspectionEra().extraFileProof &&
    ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 4 &&
    !(Number(target?.seasonHint) >= 2) && !(Number(target?.mappedSeason) >= 2) &&
    releaseSeasonFromTitle(String(release || '')) === 2 &&
    !relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && serialFormat(r)) && (() => {
      const tYear = Number(target?.year)
      const alts = relatedOf(target).filter((r) => r?.relationType === 'ALTERNATIVE' && serialFormat(r) && Number(r?.episodes) >= 4 && Number(r?.year) > 0 && tYear > Number(r.year))
      if (alts.length !== 1) return false
      const rel = alts[0]
      const relFolds = [...new Set(titlesOf(rel).map(foldAlnum).filter((k) => k.length >= 6))]
      const allRelFolds = new Set(relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean))
      const ownFolds = [...new Set([...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean).map(foldAlnum).filter((k) => k.length >= 10 && !allRelFolds.has(k)))]
      const candFold = foldAlnum(release)
      return ownFolds.some((ok) => candFold.includes(ok) && relFolds.some((rk) => ok.startsWith(rk) && ok.length >= rk.length + 4))
    })()
  // R493-2a: Multi-arc sequel season (`Yi Nian Yongheng: Hezong Pian`, no explicit season digit in own title, colon-head
  // `>= 10` alnum / `>= 2` words) whose single direct serial `PREQUEL` shares the exact same colon-head AND carries an
  // explicit season-`S` (`2 <= S <= 9`) alias `<Base> S` (`A Will Eternal 2`, `Yi Nian Yongheng 2`, `chainEpisodes > preq.episodes`),
  // packed under `<Base> - Season S` (`[WEB] A Will Eternal - Season 2 [...]`).
  const prequelSeasonArcContinuationPack = !titleOk && !seadex && packLine && inspectionEra().extraFileProof &&
    ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 4 && (() => {
      const ownPool = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      if (ownPool.some((t) => /(?:^|\s)(?:season\s*[2-9]|s0*[2-9]|[2-9](?:nd|rd|th)\s+season|[2-9])$/i.test(String(t).trim()))) return false
      const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && serialFormat(r) && Number(r?.episodes) >= 4)
      if (preqs.length !== 1) return false
      const preq = preqs[0]
      if (!(Number(target?.chainEpisodes) > Number(preq.episodes))) return false
      const ownHeads = new Set()
      for (const t of ownPool) {
        const cm = /^([^:：]+)[:：]\s*\S/.exec(String(t).trim())
        if (!cm) continue
        const h = cm[1].trim()
        const words = h.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        const hk = foldAlnum(h)
        if (words.length >= 2 && hk.length >= 10) ownHeads.add(hk)
      }
      if (!ownHeads.size) return false
      const preqTitles = titlesOf(preq)
      const sharesHead = preqTitles.some((pt) => {
        const cm = /^([^:：]+)[:：]\s*\S/.exec(String(pt).trim())
        return !!cm && ownHeads.has(foldAlnum(cm[1]))
      })
      if (!sharesHead) return false
      const relSeason = releaseSeasonFromTitle(String(release || ''))
      if (!(relSeason >= 2 && relSeason <= 9)) return false
      const candFold = foldAlnum(release)
      for (const pt of preqTitles) {
        const sm = /^(.*[A-Za-z])\s+([2-9])\s*$/.exec(String(pt).trim())
        if (!sm || Number(sm[2]) !== relSeason) continue
        const bk = foldAlnum(sm[1])
        if (bk.length >= 8 && candFold.includes(bk)) return true
      }
      return false
    })()
  // R494-1a: 1-ep theatrical compilation `MOVIE` (`SSSS.GRIDMAN Movie`, native title containing `劇場総集編`/`総集編`,
  // no competing `MOVIE` sharing `<Base>`) released under `<Base> Gekijou Soushuuhen` (`[IrizaRaws] SSSS.Gridman Gekijou Soushuuhen`).
  const movieGekijouSoushuuhenPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && (() => {
      const candStr = String(release || '').normalize('NFKC')
      if (!/\bgekijou(?:\s*ban)?\s*soushuu?hen\b/i.test(candStr)) return false
      const allNative = [...(target?.nativeTitles || []), ...(target?.rawSearchTitles || [])].map((s) => String(s || ''))
      if (!allNative.some((s) => /劇場総集編|総集編/.test(s))) return false
      const ownPool = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      const bases = []
      for (const t of ownPool) {
        const m = /^(.+?)\s+(?:the\s+)?movie\s*$/i.exec(String(t).trim())
        if (!m) continue
        const bk = foldAlnum(m[1])
        if (bk.length >= 6) bases.push(bk)
      }
      if (!bases.length) return false
      const tid = Number(target?.anilistId)
      const candFold = foldAlnum(candStr)
      return bases.some((bk) => candFold.includes(bk) &&
        !relatedOf(target).some((r) => formatOf(r) === 'MOVIE' && titlesOf(r).some((rt) => foldAlnum(rt).includes(bk))) &&
        !(target?.aliasOwners || []).some((o) => Number(o?.id) !== tid && formatOf(o) === 'MOVIE' && String(o?.key || '').split('|')[0].includes(bk)))
    })()
  // R495-1a: 1-ep `OVA`/`SPECIAL`/`ONA` with unique colon-subtitle `<Head>: <OwnSub>` (`Space Brothers: Apo's Dream`,
  // `>= 8`-alnum `>= 2`-word `<OwnSub>` absent from all relations & competing `aliasOwners`) related via
  // `SIDE_STORY`/`PARENT`/`PREQUEL` to a serial whose title matches `<Head>`, packed in a franchise `Complete` / `+ Sp` /
  // `+ Specials` / `+ OVA` pack (`[B0NES] Space Brothers (2012) Complete S01-S02 + Sp + Movies ...`).
  const sideStoryCompletePlusSpPack = !titleOk && !seadex && packLine && inspectionEra().extraFileProof &&
    ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && (() => {
      const candStr = String(release || '').normalize('NFKC')
      if (!/(?:\bcomplete\b|[+&]\s*(?:sp|specials?|ovas?)\b)/i.test(candStr)) return false
      const rels = relatedOf(target)
      const serialRels = rels.filter((r) => ['SIDE_STORY', 'PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) && serialFormat(r))
      if (!serialRels.length) return false
      const allRelFolds = new Set(rels.flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean))
      const tid = Number(target?.anilistId)
      const rivalKeys = new Set((target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid).map((o) => String(o?.key || '').split('|')[0]))
      const candFold = foldAlnum(candStr)
      const ownPool = [...(target?.rawSearchTitles || []), target?.title, target?.english].filter(Boolean)
      for (const t of ownPool) {
        const cm = /^([^:：]+)[:：]\s*(.+)$/.exec(String(t).trim())
        if (!cm) continue
        const hk = foldAlnum(cm[1])
        const subWords = cm[2].split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        const sk = foldAlnum(cm[2])
        if (hk.length < 6 || subWords.length < 2 || sk.length < 8) continue
        if ([...allRelFolds].some((rf) => rf.includes(sk)) || [...rivalKeys].some((rk) => rk.includes(sk))) continue
        if (candFold.includes(hk) && serialRels.some((r) => titlesOf(r).some((rt) => foldAlnum(rt) === hk))) return true
      }
      return false
    })()
  if (!titleOk && !seadex && ((packLine && franchiseSeasonSpanPack(release, target)) || seasonListCommaPack || seasonListPlusAndPack || franchiseTightSeasonRangePack || romanListMultiSeasonPack || prequelContinuousE001SpanPack || ovaChainCollectionYearSpanPack || omittedMiddleWordsOwnTitleTvSpanPack || nativeTitleExactYearFormatPack || standaloneColonHeadMultiEpPack || singleVideoSeasonOneAllEpisodesShort || parentBareTitleZeroRivalPack || standaloneColonHeadBilingualSlashEp || franchiseColonHeadMovieExactYear || prequelContinuousBracketFinMultiSeasonPack || ovaYearRangeHeadPack || parentFranchise3dMovie || anthologyCommaListOwnColonHeadShort || ownTitleCollectionPack || parentFilmPlaceNumberedMovie || featureLengthSoleParentExtraMovie || soleMultiEpColonHeadPack || tvFormatOmittedOwnSeasonExactSpanPack || standaloneCoreTitleAnimeTagExactSpanPack || pairedRelatedBundle || ownTitleDashParentSpanPack || bareDigitSeasonPrequelConfirmed || parentBdPackGekijouTheater || sequelBareFranchiseHeadPack || altEarlierSeriesOwnTitleSeasonTwo || prequelSeasonArcContinuationPack || movieGekijouSoushuuhenPack || sideStoryCompletePlusSpPack)) {
    titleOk = true
    if (ownTitleCollectionPack || featureLengthSoleParentExtraMovie) extrasMatched = true
  }
  // R449-1: Moved pre-colon sequel season digit (`El Hazard 2: The Magnificent World` -> `El-Hazard The Magnificent World 2 (BDRip...)`):
  // non-video pack whose headline prefix moves `<N>` (`2..9`) after the `>=2`-word colon subtitle while a `PREQUEL` owns `<Head>: <Subtitle>` without `<N>`.
  const movedColonSeasonPack = !titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof && (() => {
    const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL')
    if (!preqs.length) return false
    const rawPref = String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[\(\[]/)[0].replace(/\s+v\d{1,2}\s*$/i, '').trim()
    const prefFold = foldAlnum(rawPref)
    if (prefFold.length < 14) return false
    const relAllFolds = new Set(relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean))
    for (const lt of [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]) {
      const m = /^(.+?)\s+([2-9])\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
      if (!m) continue
      const num = Number(m[2])
      if (single != null && single !== num) continue
      const headFk = foldAlnum(m[1])
      const subWords = (String(m[3] || '').toLowerCase().match(/[a-z]{2,}/g) || [])
      const subFk = foldAlnum(m[3])
      if (headFk.length < 5 || subWords.length < 2 || subFk.length < 8) continue
      const baseFk = foldAlnum(`${m[1]} ${m[3]}`)
      const movedFk = `${baseFk}${num}`
      if (prefFold !== movedFk || relAllFolds.has(movedFk)) continue
      if (preqs.some((p) => titlesOf(p).some((pt) => foldAlnum(pt) === baseFk))) {
        if (!titleSpan || (seasonEp >= titleSpan.lo && seasonEp <= titleSpan.hi)) return true
      }
    }
    return false
  })()
  // R501-1: 1-ep `OVA`/`MOVIE`/`SPECIAL`/`ONA` with own title `<Base> <N>` (`N >= 2`, `foldAlnum(Base) >= 6`, e.g.,
  // `What's Michael? 2`), released as `<Base> <OwnFormatWord> <N>` (`[Orphan] What's Michael OVA 2 (LD).mkv`).
  const insertedFormatInstallmentOrdinal = !titleOk && !seadex && inspectionEra().extraFileProof &&
    ['OVA', 'MOVIE', 'SPECIAL', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && (() => {
      const fmtRe = {
        OVA: /^(.+?)\s+(?:ova|oav|oad)\s*0*([2-9]|[1-9]\d)\s*$/i,
        MOVIE: /^(.+?)\s+(?:the\s+movie|movie|film|gekijou?ban)\s*0*([2-9]|[1-9]\d)\s*$/i,
        SPECIAL: /^(.+?)\s+(?:special|sp)\s*0*([2-9]|[1-9]\d)\s*$/i,
        ONA: /^(.+?)\s+(?:ona|ova|oav)\s*0*([2-9]|[1-9]\d)\s*$/i
      }[formatOf(target)]
      if (!fmtRe) return false
      const cleanLead = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[\[(]/)[0].trim()
      const rm = fmtRe.exec(cleanLead)
      if (!rm) return false
      const candBaseFold = foldAlnum(rm[1])
      const ordNum = Number(rm[2])
      if (candBaseFold.length < 6 || !(ordNum >= 2 && ordNum <= 99)) return false
      const tYear = Number(target?.year) || 0
      const rYear = Number(parsed?.animeYear || parsed?.raw?.anime_year) || 0
      if (tYear > 0 && rYear > 0 && rYear !== tYear) return false
      const ownPool = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      return ownPool.some((lt) => {
        const m = /^(.+?)\s*0*([2-9]|[1-9]\d)\s*$/.exec(String(lt).trim())
        return !!m && Number(m[2]) === ordNum && foldAlnum(m[1]) === candBaseFold
      })
    })()
  // R502-1: 1-ep `MOVIE`/`OVA`/`SPECIAL`/`ONA` with a `PARENT`/`PREQUEL` whose title or pre-colon head (`>=6` alnum)
  // appears on the line alongside a distinctive `>=12`-alnum `>=3`-word post-`!` own subtitle absent from all
  // relations & rival `aliasOwners`, anchored by either exact `target.year` (`21 Emon - Uchuu ike! Hadashi no Princess! (1992)`)
  // or a distinctive `>=6`-char pre-`!` own word (`Crayon Shin-chan - Kureshin Paradise - Made in Saitama`).
  const relatedHeadDistinctiveExclamSubtitle = !titleOk && !seadex && inspectionEra().extraFileProof &&
    ['MOVIE', 'OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && (() => {
      const relParents = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()))
      if (!relParents.length) return false
      const headFolds = [...new Set(relParents.flatMap((r) => titlesOf(r)).flatMap((t) => {
        const s = String(t || '').trim()
        const out = [foldAlnum(s)]
        const cm = /^([^:：]+)\s*[:：]/.exec(s)
        if (cm) out.push(foldAlnum(cm[1].replace(/^(?:eiga|gekijou?ban)\s+/i, '')))
        return out
      }).filter((k) => k.length >= 6))]
      if (!headFolds.length) return false
      const candFold = foldAlnum(release)
      const matchedHeads = headFolds.filter((hk) => candFold.includes(hk))
      if (!matchedHeads.length) return false
      const tYear = Number(target?.year) || 0
      const lineYears = explicitTitleYears(release)
      if (tYear > 0 && lineYears.some((y) => y !== tYear)) return false
      const exactYearAnchored = tYear > 0 && lineYears.includes(tYear)
      const tid = Number(target?.anilistId)
      const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter((k) => k.length >= 4)
      const rivalKeys = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid).map((o) => String(o?.key || '').split('|')[0]).filter((k) => k.length >= 4)
      const ownPool = [target?.title, target?.english, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
      for (const lt of ownPool) {
        const em = /^(.+?)[!！]\s*(.+)$/.exec(String(lt).trim())
        if (!em) continue
        const preRaw = em[1].trim()
        const postRaw = em[2].trim()
        const postWords = postRaw.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        const postFold = foldAlnum(postRaw)
        if (postFold.length < 12 || postWords.length < 3) continue
        if (relFolds.some((rf) => rf.includes(postFold)) || rivalKeys.some((rk) => rk.includes(postFold))) continue
        if (!candFold.includes(postFold)) continue
        if (exactYearAnchored) return true
        const preDistinctWords = preRaw.split(/[^A-Za-z0-9]+/)
          .map((w) => w.toLowerCase())
          .filter((w) => w.length >= 6 && !matchedHeads.some((hk) => hk.includes(w)))
        if (preDistinctWords.some((w) => candFold.includes(w))) return true
      }
      return false
    })()
  if (insertedFormatInstallmentOrdinal || relatedHeadDistinctiveExclamSubtitle) titleOk = true
  if (movedColonSeasonPack) titleOk = true
  // R114-4: A 2-part same-year theatrical movie pair (`Zenpen`/`Kouhen`, `Part 1`/`Part 2`) packaged together under their
  // shared >=10-char head + `Movie` (`[Erai-raws] Bishoujo Senshi Sailor Moon Eternal - Movie [1080p]`).
  const twoPartMoviePack = !titleOk && !seadex && packLine && twoPartMoviePairPack(release, target)
  if (twoPartMoviePack) titleOk = true
  // R122-5: 1-ep OVA in a 1-ep OVA prequel/sequel chain sharing a >=8-char colon-head (`Violence Jack`), packed under that head.
  if (!titleOk && !seadex && packLine && ovaChainSharedColonHeadPack(release, rawTitle, target)) {
    titleOk = extrasMatched = true
  }
  // R123-4: 1-ep OVA/SPECIAL/ONA named `<Head> <Subseries> <N>` inside `<Head> <Subseries>` collection pack (`Detective Conan Magic File VOSTFR`).
  if (!titleOk && !seadex && packLine && numberedExtraSubseriesCollectionPack(release, rawTitle, target)) {
    titleOk = extrasMatched = true
  }
  // R124-1: Standalone work whose single-video release appends `Anime` right after an exact >=8-char literal own title (`SoulWorker Anime - Episode 1`).
  if (!titleOk && !seadex && standaloneTitlePlusAnimeSuffix(release, rawTitle, target)) titleOk = true
  // R278-3: Standalone work with zero related entries/aliasOwners whose Sukebei release leads with
  // Japanese adult/native parens + `[Group]<ColonHead> -0*<ep>_` (`(18禁アニメ)(聖娼女 THE ANIMATION)[EROBEAT]Sei Shoujo -01_...`, #21529),
  // where anitomy glues `-01` onto `rawTitle`, `<ColonHead>` matches a colon-subtitled own title's >=8-char head,
  // and the line also carries the target's own >=3-CJK-char native head.
  if (!titleOk && !seadex && inspectionEra().extraFileProof && !relatedOf(target).length &&
      !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) &&
      /[(（[【]\s*(?:18禁アニメ|無修正|アダルトアニメ)\s*[)）\]】]/u.test(String(release || ''))) {
    const cleanHead = String(rawTitle || '').replace(/\s+0*\d{1,3}\s*$/, '').trim()
    const headKey = foldAlnum(cleanHead)
    const ownNativeHeads = (target?.nativeTitles || [])
      .map((nt) => String(nt || '').trim().split(/[\s～〜~:：]+/)[0])
      .filter((h) => (h.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu)?.length || 0) >= 3)
    const hasNativeHead = ownNativeHeads.some((h) => String(release || '').includes(h))
    const hasColonHead = headKey.length >= 8 && ownTitleList(target).some((t) => {
      const cm = /^([^:：]+)[:：]\s*\S/.exec(String(t || ''))
      return !!cm && foldAlnum(cm[1]) === headKey
    })
    if (hasNativeHead && hasColonHead) titleOk = true
  }
  // R279-1: Paired-name `A x B` ↔ `A-B` post-colon subtitle combined with a >=2-word (>=10-char) leading
  // prefix of an own colon-head (`[YP-PG] Sono Hanabira - Risa-Miya Theater - 01-10 Complete` for
  // `Sono Hanabira ni Kuchizuke wo: Risa x Miya Gekijou` / `A Kiss For The Petals: Risa x Miya Theater`, #99361),
  // guarded so no related work shares that folded subtitle.
  if (!titleOk && !seadex && inspectionEra().extraFileProof) {
    const foldPairSub = (s) => foldAlnum(String(s || '').replace(/\b([a-z]{3,})\s*[x×]\s*([a-z]{3,})\b/gi, '$1$2'))
    const lineStem279 = String(release || '').replace(/^(?:\s*\[[^\]]*\])+/, '').replace(/\s*[-–—~]\s*\d{1,4}.*$/, '').trim()
    const sepMatch279 = /^(.+?)\s*[-–—:]\s*(.+)$/.exec(lineStem279)
    if (sepMatch279) {
      const headPart = sepMatch279[1].trim()
      const subPart = sepMatch279[2].trim()
      const headWords = headPart.match(/[a-z]{2,}/gi) || []
      const subWords = subPart.match(/[a-z]{2,}/gi) || []
      const headKey279 = foldAlnum(headPart)
      const subKey279 = foldPairSub(subPart)
      if (headWords.length >= 2 && headKey279.length >= 10 && subWords.length >= 3 && subKey279.length >= 12) {
        const ownTitles279 = ownTitleList(target)
        const headMatchesOwn = ownTitles279.some((t) => {
          const cm = /^([^:：]+)[:：]\s*\S/.exec(String(t || ''))
          return !!cm && foldAlnum(cm[1]).startsWith(headKey279)
        })
        const subMatchesOwn = ownTitles279.some((t) => {
          const cm = /^[^:：]+[:：]\s*(.+)$/.exec(String(t || ''))
          return !!cm && /\b[a-z]{3,}\s*[x×]\s*[a-z]{3,}\b/i.test(cm[1]) && foldPairSub(cm[1]) === subKey279
        })
        const relSubCollision = relatedOf(target).flatMap(titlesOf).some((t) => {
          const cm = /^[^:：]+[:：]\s*(.+)$/.exec(String(t || ''))
          return !!cm && foldPairSub(cm[1]) === subKey279
        })
        if (headMatchesOwn && subMatchesOwn && !relSubCollision) titleOk = true
      }
    }
  }
  // R124-2: Standalone 1-ep ONA/OVA/SPECIAL whose listing appends `: Short (Short) Story` right after a >=14-char literal own title.
  const colonShortStory = !seadex && standaloneColonShortStoryTitle(release, target)
  if (!titleOk && colonShortStory) titleOk = extrasMatched = true
  // R124-3: Standalone multi-ep work whose listing has `...<Subtitle>(aka <Head>)1-N` glued right after `)`.
  const akaParenPack = !seadex && packLine && standaloneAkaParentheticalPack(release, target)
  if (!titleOk && akaParenPack) titleOk = true
  // R124-5: 1-ep MOVIE whose listing inserts `Movie N` / `Film N` between head and unique >=14-char own subtitle.
  const numMovUniqueSub = !seadex && numberedMovieUniqueSubtitle(release, target)
  if (!titleOk && numMovUniqueSub) titleOk = true
  // R124-6: Multi-ep OVA whose sole TV/TV_SHORT PREQUEL/PARENT has no rival OVA relations, packed as `<PrequelTitle> OVA`.
  const solePreqTvOva = !seadex && packLine && solePrequelTvOvaPack(release, target)
  if (!titleOk && solePreqTvOva) titleOk = extrasMatched = true
  // R125-2: First-season serial released as `<OwnTitle> Collection [vN]`.
  const franchiseColS1 = !seadex && packLine && franchiseCollectionSeasonOnePack(release, target)
  if (!titleOk && franchiseColS1) titleOk = true
  // R125-3: 1-ep Episode-0 OVA inside sole same-year sequel TV pack advertising `+ Episode 0 OVA`.
  const seqTvEp0Ova = !seadex && !isVideoFilePath(release) && sequelTvPlusEpisode0OvaPack(release, target)
  if (!titleOk && seqTvEp0Ova) titleOk = extrasMatched = true
  // R125-4: Multi-ep OVA/SPECIAL/ONA with PREQUEL MOVIE packed as `<SharedWord> + <OwnSubtitle>`.
  const preqPlusSubOva = !seadex && packLine && prequelPlusOwnSubtitleOvaPack(release, target)
  if (!titleOk && preqPlusSubOva) titleOk = extrasMatched = true
  // R125-5: Multi-ep extra with PARENT TV and SEQUEL extra inside `<Parent> ... SP/Specials` pack.
  const parentOwnExtraSeq = !seadex && packLine && parentPackOwnExtraSubfolderWithSequelPack(release, target)
  if (!titleOk && parentOwnExtraSeq) titleOk = extrasMatched = true
  // R125-6: 1-ep SPECIAL/OVA whose sole same-year PARENT is a MOVIE, inside that parent movie's multi-file rip.
  const parentMovSubSpec = !seadex && packLine && parentMoviePackRootSubtitleSpecialPack(release, target)
  if (!titleOk && parentMovSubSpec) titleOk = extrasMatched = true
  // R125-7: 1-ep MOVIE inside franchise pack sharing prefix with its sole ALTERNATIVE/PARENT TV series.
  const altTvMoviePack = !seadex && packLine && franchisePackAlternativeTvTitleSoleMoviePack(release, target)
  if (!titleOk && altTvMoviePack) titleOk = true
  // R126-2: Multi-ep extra with sole PARENT serial and distinctive `>=6`-char own word inside `<Parent> ... OVAs/Specials` pack.
  const parentExtraWordPack = !seadex && packLine && parentPackExtraWordSubfolderPack(release, target)
  if (!titleOk && parentExtraWordPack) titleOk = extrasMatched = true
  // R126-3: 1-ep `Part <N> - <Subtitle>` MOVIE inside plural `<SeriesPrefix> [Movies]` pack.
  const partMoviePack = !seadex && packLine && partNumberedMovieSeriesPack(release, target)
  if (!titleOk && partMoviePack) titleOk = true
  // R127-1: Multi-ep extra with sole PARENT serial and distinctive `>=8`-char colon-subtitle inside `<Parent> (01-<parentEps>) (OVA/Specials)` pack.
  const parentSubSpecPack = !seadex && packLine && parentPackSubtitleSpecialsSubfolderPack(release, target)
  if (!titleOk && parentSubSpecPack) titleOk = extrasMatched = true
  // R128-2: 1-ep MOVIE carrying shared franchise word + movie marker + verbatim >=20-char (>=4-word) own subtitle.
  const franMovVerbSub = !seadex && franchiseMovieVerbatimSubtitleMatch(release, target)
  if (!titleOk && franMovVerbSub) titleOk = true
  // R128-3: Extra titled `<Parent> <>=12-char >=3-word OwnQualifier>: <Prequel>` inside `<Parent> [Batch/BD]` pack.
  const parentQualExtraPack = !seadex && packLine && parentPackOwnQualifierPreColonExtraPack(release, target)
  if (!titleOk && parentQualExtraPack) titleOk = extrasMatched = true
  // R129-1: 1-ep MOVIE with sole PARENT serial & no rival MOVIE, listed with parent title + Movie marker + own title.
  const parentMovOwnSingle = !seadex && parentTitledMovieListingOwnTitleMatch(release, target)
  if (!titleOk && parentMovOwnSingle) titleOk = true
  // R129-2: 1-ep MOVIE carrying own `<Head> Movie <N>` synonym + distinctive >=14-char (>=3-word) own subtitle.
  const numFranMovSubSingle = !seadex && numberedFranchiseMovieSubtitleMatch(release, target)
  if (!titleOk && numFranMovSubSingle) titleOk = true
  // R131-1 / R176-3 / R178-2: Multi-ep OVA (`seasonHint >= 2`, has PREQUEL OVA), 1-ep Plus 1 OVA, or 1-ep SPECIAL with sole PREQUEL OVA listed as `<BaseHead> OVA <S>`.
  const ovaChainSeasonPack = !seadex && !isVideoFilePath(release) && ovaChainSeasonPackMatch(release, target)
  if (!titleOk && ovaChainSeasonPack) {
    titleOk = true
    if (formatOf(target) === 'SPECIAL') extrasMatched = true
  }
  // R131-2: Multi-ep extra with sole PARENT serial inside `<Parent> ... + ... Bonus/Extras/Specials` pack.
  const parentPlusBonusPack = !seadex && !isVideoFilePath(release) && parentPackPlusBonusOwnLiteralExtraPack(release, target)
  if (!titleOk && parentPlusBonusPack) titleOk = extrasMatched = true
  // R179-2: Multi-ep OVA/SPECIAL (`count >= 2`) of a `新`-native (`Shin <Romaji>`) / `<Base> II` English parent
  // listed under the literal `New` gloss (`[The] New <Base> Specials (01-<count>)`).
  const shinNewExtraPack = !seadex && !isVideoFilePath(release) && shinNewEnglishExtraPackMatch(release, target)
  if (!titleOk && shinNewExtraPack) titleOk = extrasMatched = true
  // R132-1: 1-ep extra with PARENT & distinctive >=14-char own subtitle inside franchise collection/extra pack.
  const parentFranOwnSubPack = !seadex && !isVideoFilePath(release) && parentPackFranchiseHeadOwnSubPack(release, target)
  if (!titleOk && parentFranOwnSubPack) titleOk = extrasMatched = true
  // R132-2: Multi-ep sequel serial strictly extending a >=10-char PREQUEL title inside bare-prequel pack.
  const preqBareSubfolderPack = !seadex && !isVideoFilePath(release) && prequelBarePackOwnSubfolderPack(release, target)
  if (!titleOk && preqBareSubfolderPack) titleOk = true
  // R132-3: 1-ep SPECIAL with PARENT serial & >=14-char own title + year inside franchise `Movie Pack`.
  const franMovYrSpecPack = !seadex && !isVideoFilePath(release) && franchiseMoviePackOwnSpecialPack(release, target)
  if (!titleOk && franMovYrSpecPack) titleOk = extrasMatched = true
  // R115-4: A dual-script franchise anthology pack (`Fatal Fury / 餓狼伝説 BDRip`) carrying both the target's Latin
  // colon-head and CJK native tail for a 1-ep SPECIAL/OVA/MOVIE; its files settle identity by exact native title.
  const dualScriptAnthology = !seadex && packLine && franchiseDualScriptAnthologyPack(release, target)
  if (!titleOk && dualScriptAnthology) titleOk = true
  // R223-2: Multi-ep sequel OVA (`episodes >= 2`, has PREQUEL OVA) whose own literal title is
  // `<Base>: The Animation - [The] <Subtitle> [Arc]` (`Tales of Symphonia: The Animation - The United World Arc`)
  // released as `<Base>: <Subtitle> - <Ord> Season 01-<episodes>` (omitting `The Animation` / `The` / `Arc`).
  const ovaAnimationArcSeasonPack = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    formatOf(target) === 'OVA' && Number(target?.episodes) >= 2 &&
    relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && formatOf(r) === 'OVA') && (() => {
      const epN = Number(target.episodes)
      const sp = String(release || '').replace(/[._]/g, ' ')
      if (/\b(?:specials?|bonus(?:es)?|omake|extras?|recaps?|pv|cm|trailer)\b/i.test(sp)) return false
      const spanM = new RegExp(`(?:^|[\\s[(-])0*1\\s*[-~–]\\s*0*${epN}(?=$|[\\s\\])_])`).test(sp)
      if (!spanM) return false
      const relFolds = relatedOf(target)
        .filter((r) => ['PREQUEL', 'SEQUEL', 'ALTERNATIVE'].includes(r?.relationType))
        .flatMap(titlesOf).map(foldAlnum).filter(Boolean)
      const relFold = foldAlnum(sp)
      for (const lt of ownTitleList(target)) {
        const m = /^(.+?)\s*[:：–—-]\s*the\s+animation\s*[:：–—-]\s*(?:the\s+)?(.+?)(?:\s+arc)?\s*$/i.exec(String(lt || '').trim())
        if (!m) continue
        const baseFk = foldAlnum(m[1])
        const subRaw = m[2].trim()
        const subFk = foldAlnum(subRaw)
        if (baseFk.length < 10 || subFk.length < 8 || (subRaw.toLowerCase().match(/[a-z]{3,}/g) || []).length < 2) continue
        if (relFolds.some((rf) => rf.includes(subFk))) continue
        if (relFold.includes(baseFk) && relFold.includes(subFk)) return true
      }
      return false
    })()
  if (!titleOk && ovaAnimationArcSeasonPack) titleOk = true
  // R223-1: Extra (`OVA`/`ONA`/`SPECIAL`) whose PARENT serial is `<Base> <Ord> Season` (`Ansatsu Kyoushitsu 2nd Season`)
  // and whose own literal title is `<Base> <N>: <Subtitle>` (`Ansatsu Kyoushitsu 2: Kagaijugyou-hen`, same ordinal `N`,
  // `<Subtitle>` >= 8 alnum absent from all related works), listed as `<Base> <Ord> Season <Subtitle>` where anitomy
  // truncates `animeTitle` at `2nd Season`.
  const parentSeasonOrdSubExtra = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 1 && (() => {
      const ordMap = { '2nd': 2, second: 2, '3rd': 3, third: 3, '4th': 4, fourth: 4, '5th': 5, fifth: 5 }
      const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
      if (!parents.length) return false
      const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean)
      const relFold = foldAlnum(String(release || '').replace(/[._]/g, ' '))
      for (const p of parents) {
        for (const pt of titlesOf(p)) {
          const pm = /^(.+?)\s+(2nd|3rd|4th|5th|second|third|fourth|fifth)\s+season\s*$/i.exec(String(pt || '').trim())
          if (!pm) continue
          const baseFk = foldAlnum(pm[1])
          const ordN = ordMap[pm[2].toLowerCase()]
          const ptFk = foldAlnum(pt)
          if (baseFk.length < 8 || !ordN || !relFold.includes(ptFk)) continue
          for (const lt of ownTitleList(target)) {
            const lm = /^(.+?)\s+(\d)\s*[:：–—-]\s*(.+)$/.exec(String(lt || '').trim())
            if (!lm || Number(lm[2]) !== ordN || foldAlnum(lm[1]) !== baseFk) continue
            const subFk = foldAlnum(lm[3])
            if (subFk.length < 8 || relFolds.some((rf) => rf.includes(subFk))) continue
            if (relFold.includes(`${ptFk}${subFk}`)) return true
          }
        }
      }
      return false
    })()
  if (!titleOk && parentSeasonOrdSubExtra) { titleOk = true; extrasMatched = true }
  // R223-3: Combined `<SharedHead> <PrequelSub> and/+ <OwnSub>` pack (`La Corda d'Oro ~primo passo~ and ~secondo passo~`):
  // target shares a >= 8-char colon-head with its PREQUEL serial (`episodes >= 2`) and has a distinct >= 8-char colon-subtitle
  // absent from all related works; listing explicitly names `<Head>`, `<PrequelSub>`, and `<OwnSub>` joined by `and`/`&`/`+`.
  const combinedPrequelAndOwnSubPack = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    Number(target?.episodes) >= 1 && (() => {
      const sp = String(release || '').replace(/[._~]/g, ' ')
      const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL')
      if (!preqs.length) return false
      const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean)
      const spFold = foldAlnum(sp)
      for (const lt of ownTitleList(target)) {
        const lm = /^(.+?)\s*[:：–—-]\s*(.+)$/.exec(String(lt || '').trim())
        if (!lm) continue
        const headFk = foldAlnum(lm[1])
        const ownSubFk = foldAlnum(lm[2])
        if (headFk.length < 8 || ownSubFk.length < 8 || relFolds.some((rf) => rf.includes(ownSubFk))) continue
        if (!spFold.includes(headFk) || !spFold.includes(ownSubFk)) continue
        for (const p of preqs) {
          for (const pt of titlesOf(p)) {
            const pm = /^(.+?)\s*[:：–—-]\s*(.+)$/.exec(String(pt || '').trim())
            if (!pm || foldAlnum(pm[1]) !== headFk) continue
            const pSubFk = foldAlnum(pm[2])
            if (pSubFk.length < 8 || pSubFk === ownSubFk || pSubFk.includes(ownSubFk) || ownSubFk.includes(pSubFk)) continue
            if (spFold.includes(pSubFk) && /\b(?:and|&|\+)\b|[&+]/i.test(sp)) return true
          }
        }
      }
      return false
    })()
  if (!titleOk && combinedPrequelAndOwnSubPack) { titleOk = true; extrasMatched = true }
  // R223-5: Standalone 1-ep work (`episodes === 1`, zero anime PREQUEL/SEQUEL/PARENT/SIDE_STORY relations) whose release
  // joins two disjoint literal own titles (`<Romaji> - <English> [OVA]`: `Jikuu Bouken Nuumamonjaa - Chrono Trigger OVA`)
  // so anitomy fuses both into one string.
  const dualOwnTitleHyphenJoin = !seadex && inspectionEra().extraFileProof &&
    ['OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
    !relatedOf(target).some((r) => ['PREQUEL', 'SEQUEL', 'PARENT', 'SIDE_STORY'].includes(r?.relationType) &&
      ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) && (() => {
      const sp = String(release || '').replace(/[._]/g, ' ')
      const relFold = foldAlnum(sp)
      const owns = [...new Set(ownTitleList(target).map((t) => String(t || '').trim()).filter(Boolean))]
        .map((t) => ({ raw: t, fk: foldAlnum(t), words: (t.toLowerCase().match(/[a-z]{3,}/g) || []).length }))
        .filter((x) => x.fk.length >= 8 && x.words >= 2)
      for (let i = 0; i < owns.length; i++) {
        for (let j = i + 1; j < owns.length; j++) {
          const a = owns[i], b = owns[j]
          if (Math.max(a.fk.length, b.fk.length) < 10) continue
          if (a.fk.includes(b.fk) || b.fk.includes(a.fk)) continue
          if (relFold.includes(a.fk) && relFold.includes(b.fk)) return true
        }
      }
      return false
    })()
  if (!titleOk && dualOwnTitleHyphenJoin) titleOk = true
  // R224-1: 1-ep MOVIE titled `<Head>: <Subtitle>` (`<Head>` >= 5 alnum, e.g. `Major: Yuujou no Ikkyuu`) with a
  // PREQUEL/SEQUEL TV serial titled `<Head> S<k>` inside a multi-season franchise pack explicitly listing
  // `<Head> S1+S2+...+Movie` (`Major S1+S2+S3+S4+S5+S6+OVAs+Movie`).
  const franchiseMultiSeasonMoviePack = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && (() => {
      const sp = String(release || '').replace(/[._]/g, ' ').replace(/^\s*\[[^\]]+\]\s*/, '').trim()
      if (!/[+&]\s*movies?\b/i.test(sp)) return false
      const sMatches = [...sp.matchAll(/\bS0*(\d{1,2})\b/gi)]
      if (sMatches.length < 2) return false
      const firstS = sp.search(/\bS0*\d{1,2}\b/i)
      const headFold = firstS > 0 ? foldAlnum(sp.slice(0, firstS)) : ''
      if (headFold.length < 5) return false
      const ownHasHead = ownTitleList(target).some((lt) => {
        const m = /^(.+?)\s*[:：–—-]\s*(.+)$/.exec(String(lt || '').trim())
        return !!m && foldAlnum(m[1]) === headFold
      })
      if (!ownHasHead) return false
      return relatedOf(target).some((r) => ['PREQUEL', 'SEQUEL', 'PARENT'].includes(r?.relationType) &&
        ['TV', 'TV_SHORT'].includes(formatOf(r)) &&
        titlesOf(r).some((rt) => {
          const rm = /^(.+?)\s+S0*\d{1,2}\b/i.exec(String(rt || '').trim())
          return !!rm && foldAlnum(rm[1]) === headFold
        }))
    })()
  if (!titleOk && franchiseMultiSeasonMoviePack) titleOk = true
  // R224-5: Standalone 1-ep work (`OVA`/`ONA`/`SPECIAL`/`MOVIE`, zero anime relations, zero rival aliasOwners)
  // titled `<Head>: <Subtitle>` (`<Head>` >= 10 alnum, >= 2 Latin words) released as `<Head> <OwnKind>`
  // (`[CMS] Marimo no Hana OVA [DVD][95047E20].mkv`).
  const standaloneColonHeadOwnKindExtra = !seadex && inspectionEra().extraFileProof &&
    ['OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
    !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const fmt = formatOf(target)
      const kindRe = fmt === 'OVA' ? /\b(?:ova|oad|oav)\b/i : fmt === 'ONA' ? /\bona\b/i : fmt === 'SPECIAL' ? /\bspecial\b/i : /\b(?:movie|film)\b/i
      const clean = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
      if (!kindRe.test(clean)) return false
      const cleanNoKind = clean.replace(/\b(?:ova|oad|oav|ona|special|movie|film)\b/gi, ' ').replace(/\s+/g, ' ').trim()
      const cleanFk = foldAlnum(cleanNoKind)
      if (cleanFk.length < 10) return false
      return ownTitleList(target).some((lt) => {
        const m = /^(.+?)\s*[:：–—-]\s*(.+)$/.exec(String(lt || '').trim())
        if (!m) return false
        const headRaw = m[1].trim()
        const headFk = foldAlnum(headRaw)
        return headFk.length >= 10 && (headRaw.toLowerCase().match(/[a-z]{3,}/g) || []).length >= 2 && headFk === cleanFk
      })
    })()
  if (!titleOk && standaloneColonHeadOwnKindExtra) titleOk = true
  // R235-1b: Relation-anchored Romaji prefix drop (`Kidou Keisatsu Patlabor EZY File 1` -> `Patlabor EZY File 1`):
  // when an own >=4-word Latin title has 1–2 leading qualifier words before a >=6-letter word opening a related title,
  // and the stripped >=3-word >=12-alnum suffix is absent from every related title, accept a release whose cleaned
  // headline opens with that exact stripped suffix (strictly checking any trailing digit/installment word boundary).
  const relPrefixDroppedOwn = !seadex && inspectionEra().extraFileProof && relatedOf(target).length > 0 && (() => {
    const relAll = relatedOf(target).flatMap(titlesOf).filter(Boolean)
    const relFirstWords = new Set(relAll.map((rt) => (String(rt).trim().toLowerCase().match(/^[a-z]{6,}\b/) || [])[0]).filter(Boolean))
    if (!relFirstWords.size) return false
    const relFolds = relAll.map(foldAlnum).filter(Boolean)
    const cleanRel = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
      .replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
    const cleanFold = foldAlnum(cleanRel)
    return ownTitleList(target).some((lt) => {
      const s = String(lt || '').replace(/\s+/g, ' ').trim()
      if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) return false
      const words = s.split(/\s+/)
      if (words.length < 4) return false
      for (const k of [1, 2]) {
        if (words.length - k < 3) continue
        const anchor = words[k].toLowerCase().replace(/[^a-z]/g, '')
        if (anchor.length < 6 || !relFirstWords.has(anchor)) continue
        const suffix = words.slice(k).join(' ')
        const sfk = foldAlnum(suffix)
        if (sfk.length < 12 || relFolds.some((rf) => rf === sfk || rf.includes(sfk))) continue
        if (!cleanFold.startsWith(sfk)) continue
        const tailChar = cleanFold.slice(sfk.length, sfk.length + 1)
        if (/[0-9]/.test(tailChar)) continue
        return true
      }
      return false
    })
  })()
  if (!titleOk && relPrefixDroppedOwn) titleOk = true
  // R234-3: Standalone 1-ep OVA/ONA/SPECIAL (zero anime relations, zero rival aliasOwners) released as
  // `<ExactOwnTitle>: <ShortEpisodeSubtitle> (ep. 1 of 1) ... <Year>` (`Newmanoid Cam: Cam Castin (ep. 1 of 1) [2010]`).
  const standaloneSubtitledEpOneOfOne = !seadex && inspectionEra().extraFileProof &&
    ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const sp = String(release || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      if (!/\(\s*ep\.?\s*0*1\s+of\s+0*1\s*\)/i.test(sp)) return false
      const ty = Number(target?.year)
      if (ty >= 1970 && !explicitTitleYears(sp).includes(ty)) return false
      const cm = /^([^:：]+?)\s*[:：]\s*([^[(]+?)(?=\s*[\[(])/.exec(sp)
      if (!cm) return false
      const headFk = foldAlnum(cm[1])
      const subRaw = cm[2].trim()
      if (headFk.length < 10 || (cm[1].toLowerCase().match(/[a-z]{3,}/g) || []).length < 2) return false
      if (/\b(?:season|s0*\d|part\s*\d|movie|film|ii|iii|iv|2nd|3rd|sequel)\b/i.test(subRaw)) return false
      const subWords = subRaw.split(/\s+/).filter(Boolean)
      if (subWords.length < 1 || subWords.length > 6) return false
      return ownTitleList(target).some((lt) => foldAlnum(lt) === headFk)
    })()
  if (!titleOk && standaloneSubtitledEpOneOfOne) { titleOk = true; extrasMatched = true }
  // R236-1a: Standalone 1-ep MOVIE/OVA/ONA/SPECIAL (zero anime relations, zero rival aliasOwners) titled `<Head>: <Sub>`
  // (`<Head>` >= 12 alnum, >= 2 Latin words) released as a single video `<Head> - <RelSub>` (1..5 words, no season/part/
  // sequel/ordinal marker) whose `<RelSub>` shares a >= 4-letter content word with `<Sub>` (`Phantom of the Kill: ZERO Kara
  // no Hangyaku` <-> `[Koby] Phantom of the Kill -  Zero's Rebellion (WEB 1080p AAC).mkv`).
  const standaloneTranslatedSubMatch = !seadex && isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['MOVIE', 'OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const sp = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const dm = /^(.+?)\s+-\s+([^[(]+?)(?=\s*[\[(]|$)/.exec(sp)
      if (!dm) return false
      const relHeadFk = foldAlnum(dm[1])
      const relSubRaw = dm[2].trim()
      if (relHeadFk.length < 12 || (dm[1].toLowerCase().match(/[a-z]{3,}/g) || []).length < 2) return false
      if (/\b(?:season|s0*\d|part\s*\d|cour\s*\d|movie\s*\d|film\s*\d|ova\s*\d|ep\.?\s*\d|ii|iii|iv|2nd|3rd|sequel|recap|pv|cm|trailer)\b/i.test(relSubRaw)) return false
      const relSubWords = relSubRaw.split(/\s+/).filter(Boolean)
      if (relSubWords.length < 1 || relSubWords.length > 5) return false
      const stop = new Set(['from', 'with', 'into', 'that', 'this', 'your', 'more', 'part', 'kara', 'made', 'yori', 'movie', 'film', 'special'])
      const stems = (s) => new Set((String(s).toLowerCase().replace(/['’]s\b/g, '').match(/[a-z]{4,}/g) || []).filter((w) => !stop.has(w)))
      const relStems = stems(relSubRaw)
      if (!relStems.size) return false
      return ownTitleList(target).some((lt) => {
        const cm = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
        if (!cm || foldAlnum(cm[1]) !== relHeadFk) return false
        for (const w of stems(cm[2])) if (relStems.has(w)) return true
        return false
      })
    })()
  if (!titleOk && standaloneTranslatedSubMatch) {
    titleOk = true
    if (['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target))) extrasMatched = true
  }
  // R236-3a: Standalone 1-ep ONA (zero anime relations, zero rival aliasOwners) with a 3-word Latin title `<W1> <W2> <W3>`
  // (`<W1> <W2>` >= 12 alnum, both words >= 4 Latin letters) released as a single video `<W1> <W2> ONA 01 ...`
  // (`Sakura Internet Shinsei` <-> `Sakura Internet ONA 01 sub [MovingLines] [1080p].mkv`).
  const standaloneOnaPrefixEpOne = !seadex && isVideoFilePath(release) && inspectionEra().extraFileProof &&
    formatOf(target) === 'ONA' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const sp = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const om = /^([^[(]+?)\s+ona\s*0*1(?:\b|$)/i.exec(sp)
      if (!om) return false
      const relHeadFk = foldAlnum(om[1])
      if (relHeadFk.length < 12) return false
      const ty = Number(target?.year)
      const yrs = explicitTitleYears(sp)
      if (ty >= 1970 && yrs.length && !yrs.includes(ty)) return false
      return ownTitleList(target).some((lt) => {
        const s = String(lt || '').replace(/\s+/g, ' ').trim()
        if (!s || /[^\u0000-\u024F\u2018\u2019]/.test(s)) return false
        const words = s.split(/\s+/)
        if (words.length !== 3) return false
        const w1 = words[0].replace(/[^a-z]/gi, ''), w2 = words[1].replace(/[^a-z]/gi, '')
        if (w1.length < 4 || w2.length < 4) return false
        return foldAlnum(`${words[0]} ${words[1]}`) === relHeadFk
      })
    })()
  if (!titleOk && standaloneOnaPrefixEpOne) { titleOk = true; extrasMatched = true }
  // R237-2a: Multi-ep ONA/SPECIAL/OVA (`episodes >= 6`, PARENT TV relation) whose own literal title carries a
  // parenthetical >= 8-alnum >= 2-word short name `(<ShortName>)` and explicit season `S >= 2` (`Re:Zero kara Hajimeru
  // Kyuukei Jikan (Break Time) 2nd Season`) matches a non-video franchise collection naming the parent franchise + a
  // season span covering `S` (`S1+S2`) + a pipe-delimited segment `| <ShortName> |` (`[Tenrai-Sensei] Re Zero ... S1+S2+OVAs+Movies ... | Break Time | ...`).
  const pipeListedParentSeasonShortPack = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 6 &&
    Number.isFinite(seasonEp) && seasonEp >= 1 && seasonEp <= Number(target.episodes) && (() => {
      const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
      if (parents.length !== 1) return false
      const ownLits = ownTitleList(target)
      let shortFk = ''
      let wantS = null
      for (const lt of ownLits) {
        const s = String(lt || '').trim()
        const pm = /\(([A-Za-z][A-Za-z0-9'\- ]{6,40})\)/.exec(s)
        if (!pm) continue
        const sfk = foldAlnum(pm[1])
        if (sfk.length < 8 || pm[1].trim().split(/\s+/).length < 2) continue
        const sm = /\b(?:season\s*0*([2-9])|([2-9])(?:nd|rd|th)\s+season|s0*([2-9]))\b/i.exec(s)
        if (!sm) continue
        shortFk = sfk
        wantS = Number(sm[1] || sm[2] || sm[3])
        break
      }
      if (!shortFk || !(wantS >= 2)) return false
      const relStr = String(release || '')
      const pipeSegs = relStr.split('|').map((seg) => foldAlnum(seg.trim())).filter(Boolean)
      if (!pipeSegs.includes(shortFk)) return false
      const sp = relStr.replace(/[._]/g, ' ')
      const spanMatches = [...sp.matchAll(/\bS0*(\d{1,2})\s*[+\-~–]\s*S0*(\d{1,2})\b/gi)]
      if (!spanMatches.some((m) => Number(m[1]) <= wantS && wantS <= Number(m[2]))) return false
      const relFold = foldAlnum(sp)
      const parTitles = titlesOf(parents[0]).map((t) => String(t || '').replace(/\b(?:season\s*\d+|\d+(?:nd|rd|th)\s+season|s0*\d+)\b/gi, '').trim())
      return parTitles.some((pt) => {
        const pfk = foldAlnum(pt)
        if (pfk.length >= 10 && relFold.includes(pfk)) return true
        const pWords = (pt.toLowerCase().match(/[a-z]{4,}/g) || [])
        return pWords.length >= 3 && pWords.every((w) => relFold.includes(w))
      })
    })()
  if (!titleOk && pipeListedParentSeasonShortPack) { titleOk = true; extrasMatched = true }
  // R238-1a: 1-ep multi-part MOVIE (`<Head>: <Arc> [Part] K [- <Sub>]`, adjacent PREQUEL/SEQUEL MOVIE sharing
  // `<Head>: <Arc> [Part] (K±1)`, `<Head>` >= 6 alnum, `<Arc>` >= 10 alnum, >= 2 Latin words) matches a non-video
  // franchise/arc pack naming both `<Head>` and `<Arc>` (`[WBDP] Tamayura (Complete) (OVA, ..., Sotsugyou Shashin)`,
  // `[neoHEVC] Tamayura Sotsugyou Shashin [Movies]`).
  const namedArcMultiPartMoviePack = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && (() => {
      const targetId = Number(target?.anilistId)
      const adjMovies = relatedOf(target).filter((r) => Number(r?.id) !== targetId && formatOf(r) === 'MOVIE' && ['PREQUEL', 'SEQUEL'].includes(r?.relationType))
      if (!adjMovies.length) return false
      const sp = String(release || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
      if (!/\b(?:complete|movies?|films?|box\s*set|bd(?:rip|remux)?|batch|collection)\b/i.test(sp)) return false
      const relFold = foldAlnum(sp)
      for (const lt of ownTitleList(target)) {
        const m = /^(.+?)\s*[:：]\s*(.+?)\s+(?:Part\s+)?([1-9])(?:\s*[-–—:]\s*.*|$)/i.exec(String(lt || '').trim())
        if (!m) continue
        const headFold = foldAlnum(m[1])
        const arcRaw = m[2].trim()
        const arcFold = foldAlnum(arcRaw)
        const ord = Number(m[3])
        if (headFold.length < 6 || arcFold.length < 10 || (arcRaw.toLowerCase().match(/[a-z]{3,}/g) || []).length < 2) continue
        const hasAdj = adjMovies.some((rm) => titlesOf(rm).some((rt) => {
          const rm2 = /^(.+?)\s*[:：]\s*(.+?)\s+(?:Part\s+)?([1-9])(?:\s*[-–—:]\s*.*|$)/i.exec(String(rt || '').trim())
          if (!rm2 || foldAlnum(rm2[2]) !== arcFold) return false
          const rOrd = Number(rm2[3])
          return (rm.relationType === 'PREQUEL' && rOrd === ord - 1) || (rm.relationType === 'SEQUEL' && rOrd === ord + 1)
        }))
        if (hasAdj && relFold.includes(headFold) && relFold.includes(arcFold)) return true
      }
      return false
    })()
  if (!titleOk && namedArcMultiPartMoviePack) titleOk = true
  // R234-4: Multi-ep TV/ONA (`episodes >= 12`, zero rival aliasOwners) whose unique >= 12-char >= 2-word own literal
  // title (absent from every related title) opens a non-video arc-subtitled batch pack `<ExactOwnTitle> <Arc> (01-M)`
  // where `1 <= wanted <= M <= episodes` (`Captain Tsubasa J Kid's Dream Eng Subs (01-34) [768x576]`).
  const arcSubtitledRangeBatch = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['TV', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 12 &&
    Number.isFinite(seasonEp) && seasonEp >= 1 &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      if (!titleSpan || !(titleSpan.lo <= seasonEp && seasonEp <= titleSpan.hi && titleSpan.hi <= Number(target.episodes))) return false
      const sp = String(release || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      const preParen = sp.split(/\s*[\[(]/)[0].trim()
      const preCleaned = preParen.replace(/\b(?:eng(?:lish)?\s+subs?|multi[- ]?subs?|dual[- ]?audio|subbed|dubbed|raw)\b.*$/i, '').trim()
      const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean)
      const preLower = preCleaned.toLowerCase()
      return ownTitleList(target).some((lt) => {
        const s = String(lt || '').trim()
        const fk = foldAlnum(s)
        if (fk.length < 12 || (s.toLowerCase().match(/[a-z]{3,}/g) || []).length < 2) return false
        if (relFolds.some((rf) => rf === fk || rf.startsWith(fk))) return false
        const sLow = s.toLowerCase()
        if (!preLower.startsWith(sLow + ' ')) return false
        const arc = preCleaned.slice(s.length).trim()
        const arcWords = arc.split(/\s+/).filter(Boolean)
        if (arcWords.length < 1 || arcWords.length > 4) return false
        return !/\b(?:season|s0*\d|part\s*\d|cour\s*\d|movie|film|ova|oad|ona|special|specials|recap|ii|iii|iv|2nd|3rd|final|new|shin|reload|reloaded)\b/i.test(arc)
      })
    })()
  if (!titleOk && arcSubtitledRangeBatch) titleOk = true
  // R231-2a: 1-ep SPECIAL prologue whose sole anime relation is a same-year SEQUEL TV/TV_SHORT (`seqEps >= 6`,
  // own literal title opens with `<SeqTitle>:`) released as `<SeqTitle> - <seqEps + 1> SP|Special`
  // (`[Ohys-Raws] Hand Shakers - 13 SP (BD 1280x720 x264 AAC).mp4`). Strictly requires `SP|Special` (never `OVA`).
  const sequelOverflowSpecialMatch = !seadex && inspectionEra().extraFileProof &&
    formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && (() => {
      const animeRels = relatedOf(target).filter((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r)))
      if (animeRels.length !== 1) return false
      const seq = animeRels[0]
      if (seq?.relationType !== 'SEQUEL' || !['TV', 'TV_SHORT'].includes(formatOf(seq)) || !(Number(seq?.episodes) >= 6)) return false
      const ty = Number(target?.year)
      if (!(ty >= 1970) || Number(seq?.year) !== ty) return false
      if ((seq?.extras || []).some((e) => Number(e?.id) !== Number(target?.anilistId) && formatOf(e) === 'SPECIAL' && Number(e?.year) === ty)) return false
      const seqFolds = new Set(titlesOf(seq).map(foldAlnum).filter((f) => f.length >= 6))
      if (!seqFolds.size) return false
      const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
      const ownOpensSeq = ownLits.some((lt) => {
        const m = /^([^:：]+?)\s*[:：]\s*\S/.exec(String(lt || '').trim())
        return !!m && seqFolds.has(foldAlnum(m[1]))
      })
      if (!ownOpensSeq) return false
      const clean = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
        .replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
      if (/\b0*1\s*[-~–]\s*0*\d+\b/.test(clean)) return false
      const overflowEp = Number(seq.episodes) + 1
      const m = new RegExp(`^(.+?)\\s*[-–—]\\s*0*${overflowEp}\\s+(?:\\(\\s*)?(?:SP|Special)(?:\\s*\\))?(?=\\s*(?:[\\[(]|$))`, 'i').exec(clean)
      return !!m && seqFolds.has(foldAlnum(m[1]))
    })()
  if (!titleOk && sequelOverflowSpecialMatch) { titleOk = true; extrasMatched = true }
  // R229-1b: Standalone 1-ep OVA/ONA/SPECIAL (zero anime relations, zero rival aliasOwners) with a long Romaji
  // `<Subject> no <Rest>` title (`>= 6` words, `<Subject>` 2–3 Latin words >= 8 alnum) released with reordered
  // own-title tokens (`[BSS]_Windows_7_-_Madobe_Nanami_Commercial_[EF04A41D].mkv`): every non-stopword token
  // in the cleaned release body appears verbatim in the target's own titles, including all tokens of `<Subject>`.
  const standaloneReorderedSubjectExtra = !seadex && inspectionEra().extraFileProof &&
    ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
    !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) && (() => {
      const ownTitles = ownTitleList(target).map((t) => String(t || '').trim()).filter(Boolean)
      const subjTokenLists = []
      const ownTokenSet = new Set()
      for (const lt of ownTitles) {
        for (const tok of lt.toLowerCase().match(/[a-z0-9]+/g) || []) ownTokenSet.add(tok)
        const s = lt.replace(/[!?]+/g, '').replace(/\s+/g, ' ').trim()
        if (s.split(/\s+/).length < 6) continue
        const m = /^([A-Za-z][A-Za-z0-9'-]+(?:\s+[A-Za-z][A-Za-z0-9'-]+){1,2})\s+no\s+.+$/i.exec(s)
        if (!m) continue
        const subToks = m[1].toLowerCase().match(/[a-z0-9]+/g) || []
        if (subToks.length >= 2 && foldAlnum(m[1]).length >= 8) subjTokenLists.push(subToks)
      }
      if (!subjTokenLists.length) return false
      const clean = String(release || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
        .replace(/[._–—-]+/g, ' ').replace(/\s+/g, ' ').trim()
      const relToks = (clean.toLowerCase().match(/[a-z0-9]+/g) || [])
        .filter((w) => !/^(?:raw|sub|dub|eng|jpn|bd|dvd|web|hd|sd|\d{3,4}p|x264|x265|hevc|avc|aac|flac|opus|mkv|mp4)$/.test(w))
      const alphaToks = relToks.filter((w) => /[a-z]{3,}/.test(w))
      if (relToks.length < 4 || alphaToks.length < 3) return false
      if (!subjTokenLists.some((st) => st.every((t) => relToks.includes(t)))) return false
      return relToks.every((t) => ownTokenSet.has(t))
    })()
  if (!titleOk && standaloneReorderedSubjectExtra) { titleOk = true; extrasMatched = true }
  // R225-2: Creator year-range comma-enumerated anthology (`Masamune Shirow's OVAs (1987-2006): Black Magic M-66, ..., Gundress, ...`):
  // standalone 1-ep MOVIE/OVA/SPECIAL (`year > 1950`, zero anime relations, zero rival aliasOwners) whose >= 7-char own literal
  // title appears as an exact comma-delimited item after `:` while `(y1-y2)` covers `target.year`.
  const creatorCommaAnthologyYearRange = !seadex && (isCreatorCommaAnthologyYearRange(release, target) || isCreatorWorksDashCommaAnthology(release, target))
  if (!titleOk && creatorCommaAnthologyYearRange) titleOk = true
  // R226-2: Multi-ep sequel ONA/TV (`episodes >= 6`, unsuffixed `seasonHint < 2`, has PREQUEL serial `preqEps >= 6`,
  // no SEQUEL whose own title states Season 2) packed as `<FranchiseStem> Season 2` (`A Record of a Mortal's Journey
  // to Immortality Season 2 (Best English Subtitles)`), where `<FranchiseStem>` matches a PREQUEL title prefix AND
  // shares a >= 14-char >= 3-word English stem suffix with one of target's own colon-head titles.
  const prequelStemSeasonTwoOnaPack = !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
    ['ONA', 'TV'].includes(formatOf(target)) && Number(target?.episodes) >= 6 &&
    !(Number(target?.seasonHint) >= 2) && Number(target?.nextEpisode) >= 1 && (() => {
      const rels = relatedOf(target)
      const preqs = rels.filter((r) => r?.relationType === 'PREQUEL' && ['ONA', 'TV'].includes(formatOf(r)) && Number(r?.episodes) >= 6)
      if (!preqs.length) return false
      if (rels.some((r) => r?.relationType === 'SEQUEL' && titlesOf(r).some((t) => /\b(?:season\s*0*2|2nd\s+season|s0*2)\b/i.test(String(t || ''))))) return false
      const sp = String(release || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
      if (/\b(?:S0*\d+E0*\d+|Ep(?:isode)?\.?\s*\d+)\b/i.test(sp) || /\s[-–—]\s*0*\d{1,3}(?=$|\s|[\[(])/.test(sp)) return false
      const sm = /^(.+?)\s+(?:season\s*0*2|s0*2)(?=$|[^0-9a-z])/i.exec(sp)
      if (!sm) return false
      const headRaw = sm[1].trim()
      const headWords = headRaw.toLowerCase().replace(/[`'’]s\b/g, 's').match(/[a-z]{2,}/g) || []
      const headFk = foldAlnum(headRaw)
      if (headWords.length < 3 || headFk.length < 14) return false
      const preqMatches = preqs.some((p) => titlesOf(p).some((pt) => {
        const pf = foldAlnum(String(pt || '').replace(/\s+(?:remastered(?:\s+edition)?|specials?)\s*$/i, '').split(/\s*[:：]\s*/)[0])
        if (pf.length < 14) return false
        return pf === headFk || (pf.startsWith(headFk.slice(0, 10)) && headFk.endsWith(pf.slice(-14))) ||
          (headFk.includes(pf.slice(-14)) && pf.includes(headFk.slice(-14)))
      }))
      if (!preqMatches) return false
      return ownTitleList(target).some((lt) => {
        const colonHead = String(lt || '').split(/\s*[:：]\s*/)[0].trim()
        const cw = colonHead.toLowerCase().replace(/[`'’]s\b/g, 's').match(/[a-z]{2,}/g) || []
        const cf = foldAlnum(colonHead)
        if (cw.length < 3 || cf.length < 14) return false
        const tail3 = cw.slice(-3).join('')
        const tailWords = cw.slice(-3)
        return tail3.length >= 14 && headFk.endsWith(tail3) && tailWords.every((w) => headWords.includes(w))
      })
    })()
  if (!titleOk && prequelStemSeasonTwoOnaPack) titleOk = true
  // R163-2: A creator/director collected-works anthology (`Kuri Youji Sakuhinshuu / 久里洋二作品集`) returned directly
  // by AnimeTosho for a standalone 1-ep MOVIE/OVA/SPECIAL with zero relations: pass to file inspection so the exact
  // short-film video file inside the anthology settles identity.
  const creatorAnthologyAt = !titleOk && !seadex && opts.host === 'animetosho' && !isVideoFilePath(release) &&
    ['MOVIE', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && !relatedOf(target).length &&
    /(?:\b(?:sakuhinshuu|sakuhinshu|short\s+films?|collected\s+works?|anthology)\b|作品集|短編集)/i.test(String(release || ''))
  if (creatorAnthologyAt) titleOk = true
  // R115-6: A franchise collection pack stating `MK lo-hi` covering an `Mk-II` / `Mk-III` OVA's ordinal.
  const mkCollectionPack = !titleOk && !seadex && !isVideoFilePath(release) && mkOrdinalCollectionPack(release, target)
  if (mkCollectionPack) titleOk = true
  // R116-5: A multi-season franchise pack named `<Head> TV<S>` (`Huyao Xiao Hongniang TV4`) for a chained ONA/TV whose
  // native title states ordinal `<S>` and whose exact episode count is unique among related serials.
  const tvOrdPack = !titleOk && !seadex && !isVideoFilePath(release) && franchiseTvOrdinalPack(release, target)
  if (tvOrdPack) titleOk = true
  // R117-3: A movie-series `+ Specials` pack (`Koukaku Kidoutai Arise: Ghost in the Shell + Specials (Border 1 - 4)`)
  // holding extras of its PARENT MOVIE installment(s), where files prove the exact extra by own episode synonyms or literal title.
  const multiParentMovieSpec = !seadex && !isVideoFilePath(release) && multiParentMovieSpecialsPack(release, target)
  if (!titleOk && multiParentMovieSpec) titleOk = true
  // A multi-season complete franchise pack (`Ling Jian Zun - Spirit Sword Sovereign - Episodes 1-660 Complete`) whose span
  // runs continuously from 1 through `chainEpisodes + nextEpisode` under the franchise head goes on to its files (`ownSeasonChainFileIndex`).
  let flatContinuousOnaChainPack = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && !Number.isFinite(statedSeasonToken) && Number(target?.chainEpisodes) > 0 && Number(target?.episodes) > 0 && Number(target?.nextEpisode) >= 1) {
    const chain = Number(target.chainEpisodes)
    const continuous = chain + Number(target.nextEpisode)
    const packSpan = releaseEpisodeSpan(release, titles)
    const isExtendedContinuousOna = inspectionEra().extraFileProof && formatOf(target) === 'ONA' &&
      chain >= 10 && Number(target.episodes) >= 10 &&
      relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && formatOf(r) === 'ONA' && Number(r?.episodes) >= 10) &&
      relatedOf(target).some((r) => r?.relationType === 'SEQUEL' && formatOf(r) === 'ONA') &&
      !/\b(?:II|III|IV|Part\s*\d+|Season\s*\d+|S0*[1-9])\b/i.test(String(release || '').replace(/[._]+/g, ' '))
    if (packSpan && (packSpan.lo === 1 || (isExtendedContinuousOna && packSpan.lo === chain + 1)) && packSpan.hi >= continuous &&
        ((packLine && packSpan.lo === 1 && packSpan.hi <= chain + Number(target.episodes)) ||
          (isExtendedContinuousOna && packSpan.hi >= chain + Number(target.episodes)))) {
      const preqHeads = isExtendedContinuousOna
        ? relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === 'ONA').flatMap(titlesOf)
        : []
      const headList = [...new Set([...franchiseHeadTitles(titles), ...titles.map((t) => stripSeasonWords(String(t || '')).body), ...preqHeads])]
        .map((h) => String(h || '').trim()).filter((h) => foldAlnum(h).length >= 6)
      const spacedRel = String(release || '').replace(/[._]+/g, ' ')
      if (headList.some((h) => {
        const words = h.match(/[\p{L}\p{N}]+/gu)
        return words && words.length >= 2 && new RegExp(String.raw`(?:^|[^\p{L}\p{N}])${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(String.raw`[^\p{L}\p{N}]+`)}(?=$|[^\p{L}\p{N}])`, 'iu').test(spacedRel)
      })) {
        titleOk = true
        if (isExtendedContinuousOna) flatContinuousOnaChainPack = true
      }
    }
  }
  // R625-1: Multi-season continuous pack explicitly declaring both season range AND slash-paired total absolute range
  // (`S01E01-S02E48/E01-E144`) where the declared absolute upper bound equals `chainEpisodes + episodes` exactly and the
  // release carries a >=2-word franchise head (`Fei Ren Zai`), leaving exact `SxxExx` mapping to manifest subfolders.
  let slashDeclaredAbsChainPack625 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) &&
      Number(target?.chainEpisodes) >= 2 && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const sm = /(?:^|[^A-Za-z0-9])S0*1E0*1\s*[-–—~]\s*S0*(\d{1,2})E0*(\d{1,4})\s*\/\s*E0*1\s*[-–—~]\s*E0*(\d{2,4})(?=$|[^0-9])/i.exec(String(release || ''))
    if (sm && Number(sm[1]) >= 2 && Number(sm[3]) >= Number(target.chainEpisodes) + Number(target.episodes)) {
      const preqHeads = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(r))).flatMap(titlesOf)
      const headList = [...new Set([...franchiseHeadTitles(titles), ...(target?.runNames || []), ...titles.map((t) => stripSeasonWords(String(t || '')).body), ...preqHeads])]
        .map((h) => String(h || '').trim()).filter((h) => foldAlnum(h).length >= 6)
      const spacedRel = String(release || '').replace(/[._]+/g, ' ')
      if (headList.some((h) => {
        const words = h.match(/[\p{L}\p{N}]+/gu)
        return words && words.length >= 2 && new RegExp(String.raw`(?:^|[^\p{L}\p{N}])${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(String.raw`[^\p{L}\p{N}]+`)}(?=$|[^\p{L}\p{N}])`, 'iu').test(spacedRel)
      })) {
        titleOk = true
        slashDeclaredAbsChainPack625 = true
      }
    }
  }
  // R625-2: Direct season-2 serial sequel (`<Lead> <Preq>`, where direct serial PREQUEL `<Preq>` has `episodes === chainEpisodes`)
  // matched by a `<Preq> Series 2 / Season 2` partial episode-span batch (`Kaiketsu Zorori Series 2 Episodes 21-30`) covering `nextEpisode`.
  let directSequelPreqSeriesTwoPack625 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.chainEpisodes) > 0 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const preqs = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' &&
      ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) === Number(target.chainEpisodes))
    const relNorm = String(release || '').normalize('NFKC')
    const spanM = /\b(?:episodes?|eps?)\s*0*(\d{1,3})\s*[-–—~]\s*0*(\d{1,3})\b/i.exec(relNorm)
    const wantEp = Number(target.nextEpisode)
    if (preqs.length && spanM && Number(spanM[1]) >= 1 && Number(spanM[1]) <= wantEp && wantEp <= Number(spanM[2]) && Number(spanM[2]) <= Number(target.episodes) &&
        /\b(?:series|season)\s*0*2\b/i.test(relNorm) && !/\b(?:series|season)\s*0*[3-9]\b/i.test(relNorm)) {
      const relFold = foldAlnum(relNorm)
      const preqFolds = [...new Set(preqs.flatMap(titlesOf).map((t) => String(t || '').normalize('NFKC').trim()).filter((t) => (t.match(/[A-Za-z0-9]+/g) || []).length >= 2 && foldAlnum(t).length >= 8).map(foldAlnum))]
      const ownMatchesPreqSuffix = preqFolds.some((pf) => relFold.includes(pf) && titles.some((ot) => {
        const of = foldAlnum(String(ot || '').normalize('NFKC'))
        return of.endsWith(pf) && of.length >= pf.length + 6
      }))
      if (ownMatchesPreqSuffix) {
        titleOk = true
        directSequelPreqSeriesTwoPack625 = true
      }
    }
  }
  // R626-2: 1-ep MOVIE/OVA/SPECIAL/ONA with a numbered anthology synonym (`<Stem> Vol.N` / `<Stem> N`, stem >= 8 chars)
  // matched by a `+`-bundled multi-work disc anthology (`[Group] <Stem> + <Other> (DVD, ...)`), delegating exact own-title
  // video identification to the manifest verifier (`anthologyPlusBundleOwnPrimaryTitleSingleVideoFile`).
  let anthologyPlusBundle626 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['MOVIE', 'OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relNorm = String(release || '').normalize('NFKC')
    if (/\s\+\s/.test(relNorm) && /\b(?:dvd|bd|bluray|blu-ray|bdrip|dvdrip)\b/i.test(relNorm)) {
      const relFold = foldAlnum(relNorm)
      const stems = [...new Set(titles.map((t) => {
        const m = /^(.+?)\s+(?:(?:vol(?:ume)?\.?\s*)|#\s*)?(\d{1,2})\s*$/i.exec(String(t || '').normalize('NFKC').trim())
        return m ? m[1].trim() : ''
      }).filter((s) => (s.match(/[A-Za-z0-9]+/g) || []).length >= 2 && foldAlnum(s).length >= 8))]
      if (stems.some((s) => relFold.includes(foldAlnum(s)))) {
        titleOk = true
        anthologyPlusBundle626 = true
      }
    }
  }
  // R628-1: Multi-ep ONA/SPECIAL/OVA with a PARENT serial admitted on the parent's BD/DVD pack (`[Group] <Parent> [BD ...]`)
  // so manifest inspection can match an `Extra/<SubDir>/` exact-count run with shared >=3-word own prefix (e.g. katakana loanword).
  let parentBdExtraSub628 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const relNorm = String(release || '').normalize('NFKC')
    if (/\b(?:bd|bdrip|bluray|blu-ray|dvd|dvdrip)\b/i.test(relNorm) && !/\b(?:ep(?:isode)?\s*\d+|s\d{1,2}e\d{1,3})\b/i.test(relNorm)) {
      const relCoreFold = foldAlnum(relNorm
        .replace(/^(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*/, '')
        .split(/[\[(]/)[0]
        .replace(/\b(?:complete(?:\s+(?:series|collection|tv|bd|ova))?|batch|bd(?:rip)?|blu-?ray|dvd(?:rip)?|1080p|720p|480p|remux)\b/gi, ' ')
        .trim())
      const parentFolds = relatedOf(target)
        .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'ONA', 'OVA'].includes(formatOf(r)))
        .flatMap(titlesOf)
        .map((t) => foldAlnum(String(t || '').normalize('NFKC')))
        .filter((f) => f.length >= 8)
      if (relCoreFold.length >= 8 && parentFolds.some((pf) => relCoreFold === pf)) {
        titleOk = extrasMatched = true
        parentBdExtraSub628 = true
      }
    }
  }
  // R628-2: Multi-ep SPECIAL/OVA/ONA with a PARENT serial matched by `<Parent> <DistinctiveOwnSubtitle> (1-<episodes>)`
  // span batch (allowing dotted acronym expansion like `S.A.C.` <-> `Stand Alone Complex`).
  let parentQuotedSubSpan628 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const relNorm = String(release || '').normalize('NFKC')
    const count = Number(target.episodes)
    const spanM = /(?:\(|\[|\s)0*1\s*[-~–]\s*0*(\d{1,3})(?:\)|\]|\s|$)/.exec(relNorm)
    if (spanM && Number(spanM[1]) === count) {
      const relFold = foldAlnum(relNorm)
      const parentTitles = relatedOf(target)
        .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['TV', 'ONA', 'OVA'].includes(formatOf(r)))
        .flatMap(titlesOf)
        .map((t) => String(t || '').normalize('NFKC'))
      const parentFoldSet = new Set(parentTitles.map(foldAlnum).filter(Boolean))
      const subFolds = [...new Set([target?.title, ...titles].flatMap((t) => {
        const s = String(t || '').normalize('NFKC')
        const out = []
        for (const qm of s.matchAll(/[""「『]([^""「『」』]{8,})[""」』]/g)) out.push(qm[1])
        const dm = /\s[-–—:]\s*([^-–—:]{8,})$/.exec(s)
        if (dm) out.push(dm[1])
        return out
      }).map(foldAlnum).filter((f) => f.length >= 10 && !parentFoldSet.has(f)))]
      const seqMark628 = /\b(?:2nd\s*gig|2nd\s*season|3rd\s*season|season\s*[2-9]|s0?[2-9])\b/i
      const candHasSeq628 = seqMark628.test(relNorm)
      const parentHasSeq628 = parentTitles.some((pt) => seqMark628.test(pt))
      const parentHeadOk = (candHasSeq628 === parentHasSeq628) && parentTitles.some((pt) => {
        const words = pt.match(/[A-Za-z0-9]+/g) || []
        const head = words.slice(0, 3).join('').toLowerCase()
        const tail2 = seqMark628.exec(pt)
        return head.length >= 8 && relFold.includes(head) && (!tail2 || relFold.includes(foldAlnum(tail2[0])))
      })
      if (parentHeadOk && subFolds.some((sf) => relFold.includes(sf))) {
        titleOk = extrasMatched = true
        parentQuotedSubSpan628 = true
      }
    }
  }
  // R628-3: Multi-ep OVA/SPECIAL/ONA with a PARENT MOVIE matched by a `+`-bundled `<ParentMovie> + <ExactOwnTitle>` pack.
  let parentMoviePlusOwn628 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const relNorm = String(release || '').normalize('NFKC')
    const plusIdx = relNorm.indexOf(' + ')
    if (plusIdx > 4) {
      const beforeFold = foldAlnum(relNorm.slice(0, plusIdx))
      const afterClean = relNorm.slice(plusIdx + 3).replace(/(?:\[[^\]]*\]|\([^)]*\)).*$/, '').trim()
      const afterFold = foldAlnum(afterClean)
      const parentMovTitles = relatedOf(target)
        .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && formatOf(r) === 'MOVIE')
        .flatMap(titlesOf)
      const parentFoldSet = new Set(parentMovTitles.map(foldAlnum).filter(Boolean))
      const ownFolds = [...new Set([target?.title, ...titles].map(foldAlnum).filter((f) => f.length >= 6 && !parentFoldSet.has(f)))]
      const parentWordMatch = parentMovTitles.some((pt) => (String(pt || '').match(/[A-Za-z]{6,}/g) || []).some((w) => beforeFold.includes(w.toLowerCase())))
      if (parentWordMatch && ownFolds.some((of) => afterFold === of || afterFold.startsWith(of))) {
        titleOk = extrasMatched = true
        parentMoviePlusOwn628 = true
      }
    }
  }
  // R629-1: 1-ep ONA/OVA/SPECIAL/MOVIE with a CHARACTER/PARENT franchise relation matched by `<FranchiseTitle> - <ExactOwnTitle>`
  // (`[TardS] Pokemon - A Ripple in Time (WEB 1080p)`), where `<ExactOwnTitle>` is >=12 alnum and >=3 words.
  let charPrefixOwnShort629 = false
  if (!titleOk && !seadex && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const tid629a = Number(target?.anilistId)
    const hasRivalOwner629a = (target?.aliasOwners || []).some((o) => Number(o?.id) !== tid629a)
    if (!hasRivalOwner629a) {
      const relStr629a = String(release || '').normalize('NFKC').replace(/\.[^./\\]+$/, '')
      const clean629a = relStr629a.replace(/^(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*/, '').replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '').trim()
      const split629a = /^(.+?)\s*(?:-|–|—|:)\s+(.+)$/.exec(clean629a)
      if (split629a) {
        const preFold = foldAlnum(split629a[1])
        const ownFold = foldAlnum(split629a[2])
        const rels629a = relatedOf(target)
        const allRelFolds = new Set(rels629a.flatMap(titlesOf).map((t) => foldAlnum(String(t || '').normalize('NFKC'))).filter(Boolean))
        const charParFolds = new Set(rels629a
          .filter((r) => ['CHARACTER', 'PARENT'].includes(String(r?.relationType || '').toUpperCase()))
          .flatMap(titlesOf)
          .map((t) => foldAlnum(String(t || '').normalize('NFKC')))
          .filter((f) => f.length >= 6))
        const ownExact = [target?.title, ...titles]
          .filter((t) => (String(t || '').normalize('NFKC').match(/[A-Za-z0-9]+/g) || []).length >= 3)
          .map((t) => foldAlnum(String(t || '').normalize('NFKC')))
          .filter((f) => f.length >= 12 && !allRelFolds.has(f))
        if (charParFolds.has(preFold) && ownExact.includes(ownFold)) {
          titleOk = extrasMatched = true
          charPrefixOwnShort629 = true
        }
      }
    }
  }
  // R629-2: 1-ep OVA/ONA/SPECIAL with a PREQUEL/PARENT sharing a >=8-alnum base stem (`Yurumates`), matched by a
  // multi-installment parenthesized-tag bundle (`Yurumates (wa?) (3D) (3D Plus)`) listing the own-title suffix (`wa?`).
  let franParenInstBundle629 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relStr629b = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
    const headM629b = /^([^(\[]+?)\s*(\([^)]+\)(?:\s*\([^)]+\))+)/.exec(relStr629b)
    if (headM629b) {
      const baseFold = foldAlnum(headM629b[1])
      const parenTags = [...headM629b[2].matchAll(/\(([^)]+)\)/g)].map((m) => foldAlnum(m[1])).filter((f) => f.length >= 2)
      if (baseFold.length >= 8 && parenTags.length >= 2) {
        const preqParFolds = new Set(relatedOf(target)
          .filter((r) => ['PREQUEL', 'PARENT'].includes(String(r?.relationType || '').toUpperCase()))
          .flatMap(titlesOf)
          .map((t) => foldAlnum(String(t || '').normalize('NFKC')))
          .filter((f) => f.length >= 8))
        if (preqParFolds.has(baseFold)) {
          const ownMatch = [target?.title, ...titles]
            .map((t) => foldAlnum(String(t || '').normalize('NFKC')))
            .some((of) => of.startsWith(baseFold) && of.length >= baseFold.length + 2 && parenTags.includes(of.slice(baseFold.length)))
          if (ownMatch) {
            titleOk = extrasMatched = true
            franParenInstBundle629 = true
          }
        }
      }
    }
  }
  // R629-3: Standalone multi-ep OVA/ONA/SPECIAL/MOVIE (2..6 eps, zero anime relations, zero competing aliasOwners)
  // matched by a Roman installment range pack (`[Orphan] Bavi Stock I & II`).
  let romanInstPair629 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.episodes) <= 6 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const tid629c = Number(target?.anilistId)
    const hasAnimeRel629c = relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r)))
    const hasRivalOwner629c = (target?.aliasOwners || []).some((o) => Number(o?.id) !== tid629c)
    if (!hasAnimeRel629c && !hasRivalOwner629c) {
      const clean629c = String(release || '').normalize('NFKC')
        .replace(/^(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*/, '')
        .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '').trim()
      const rm629c = /^(.+?)\s+(I)\s*(?:&|and|-|~|–)\s*(II|III|IV|V|VI)\s*$/.exec(clean629c)
      const romMap629c = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 }
      if (rm629c && romMap629c[rm629c[3]] === Number(target.episodes)) {
        const headFold = foldAlnum(rm629c[1])
        const ownFolds = [target?.title, ...titles].map((t) => foldAlnum(String(t || '').normalize('NFKC'))).filter((f) => f.length >= 8)
        if (headFold.length >= 8 && ownFolds.includes(headFold)) {
          titleOk = extrasMatched = true
          romanInstPair629 = true
        }
      }
    }
  }
  // R632-3: First-season serial (`TV`/`TV_SHORT`/`ONA`/`OVA`, no `PREQUEL`, no rival `aliasOwners`) with a direct
  // `SEQUEL` serial (`sequelEps >= 2`) matched by `<ExactOwnTitle> Season 1&2` (or `S1&2` / `Season 1+2`).
  let firstSeasonAmpersandS12Pack632 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const tid632c = Number(target?.anilistId)
    const rels632c = relatedOf(target)
    const hasPreq632c = rels632c.some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL')
    const seqs632c = rels632c.filter((r) => String(r?.relationType || '').toUpperCase() === 'SEQUEL' && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
    const seqIds632c = new Set(seqs632c.map((r) => Number(r.id)))
    const hasRival632c = (target?.aliasOwners || []).some((o) => Number(o?.id) !== tid632c && !seqIds632c.has(Number(o?.id)))
    if (!hasPreq632c && seqs632c.length && !hasRival632c) {
      const clean632c = String(release || '').normalize('NFKC')
        .replace(/^(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*/, '')
        .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '').trim()
      const sm632c = /^(.+?)\s+(?:Season|S)\s*1\s*(?:&|\+|and|-|~|–)\s*(?:(?:Season|S)\s*)?2\s*$/i.exec(clean632c)
      if (sm632c) {
        const headFold = foldAlnum(sm632c[1])
        const ownFolds = [target?.title, ...titles].map((t) => foldAlnum(String(t || '').normalize('NFKC'))).filter((f) => f.length >= 8)
        if (headFold.length >= 8 && ownFolds.includes(headFold)) {
          titleOk = true
          firstSeasonAmpersandS12Pack632 = true
        }
      }
    }
  }
  // R635-2: Multi-ep ONA/TV/OVA with `<Title> Remastered/Remake Edition` own literal title matched by article-normalized
  // `<Title> Remastered - 1-<count>` pack (`standaloneArticleRemasteredEditionExactSpanNativeSubtitleRunFile` proves exact native-subtitle files).
  let articleRemasteredEditionSpanPack635 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['ONA', 'TV', 'OVA'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const cnt635b = Number(target.episodes)
    const normNoArt635b = (s) => foldAlnum(String(s || '').normalize('NFKC').replace(/\b(?:a|an|the)\b/gi, ' '))
    const remHeads635b = [...new Set([target?.title, ...titles, ...(target?.rawSearchTitles || [])].filter(Boolean).flatMap((t) => {
      const m = /^(.+?)\s+(remastered|remake)(?:\s+edition)?\s*$/i.exec(String(t || '').normalize('NFKC').trim())
      if (!m) return []
      const f = normNoArt635b(`${m[1]} ${m[2]}`)
      return f.length >= 16 ? [f] : []
    }))]
    if (remHeads635b.length) {
      const sm635b = new RegExp(`^(.+?)\\s*[-–—:]\\s*0*1\\s*[-–—~]\\s*0*${cnt635b}(?!\\d)`, 'i').exec(String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, ''))
      if (sm635b && remHeads635b.includes(normNoArt635b(sm635b[1]))) {
        titleOk = true
        articleRemasteredEditionSpanPack635 = true
      }
    }
  }
  // R635-3: Multi-ep SPECIAL whose sole PARENT (season >= 2) has ZERO competing SPECIAL extras, matched by a franchise
  // multi-season `with specials` / `+ specials` pack covering parent's season (`Maria-sama ga Miteru season 1-4 with specials`).
  let multiSeasonWithSpecialsParentSubPack635 = false
  if (!seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const tid635c = Number(target?.anilistId)
    const parents635c = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' && ['OVA', 'TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
    if (parents635c.length === 1 && !relatedOf(target).some((r) => Number(r?.id) !== Number(parents635c[0].id) && formatOf(r) === 'SPECIAL') &&
        !(Array.isArray(parents635c[0].extras) && parents635c[0].extras.some((e) => Number(e?.id) !== tid635c && formatOf(e) === 'SPECIAL'))) {
      let pSeason635c = 0
      const baseHeads635c = new Set()
      for (const pt of titlesOf(parents635c[0])) {
        const m = /^(.+?)(?:\s*[:：-]\s*|\s+)(?:(\d)(?:st|nd|rd|th)\s+Season|Season\s*(\d)|S0*(\d))\b/i.exec(String(pt || '').normalize('NFKC').trim())
        if (m) {
          const n = Number(m[2] || m[3] || m[4])
          if (n >= 2 && n <= 9) {
            if (!pSeason635c) pSeason635c = n
            const bf = foldAlnum(m[1])
            if (bf.length >= 8) baseHeads635c.add(bf)
          }
        }
      }
      const relNorm635c = String(release || '').normalize('NFKC')
      const span635c = /\b(?:seasons?|s)\s*0*(\d)\s*[-–—~]\s*(?:s)?0*(\d)\b/i.exec(relNorm635c)
      if (pSeason635c >= 2 && baseHeads635c.size && /(?:\bwith|\+|&)\s+specials?\b/i.test(relNorm635c) && span635c &&
          Number(span635c[2]) > Number(span635c[1]) && pSeason635c >= Number(span635c[1]) && pSeason635c <= Number(span635c[2]) &&
          [...baseHeads635c].some((h) => foldAlnum(relNorm635c).includes(h))) {
        titleOk = extrasMatched = true
        multiSeasonWithSpecialsParentSubPack635 = true
      }
    }
  }
  // R636-1: 1-ep MOVIE with a PARENT/PREQUEL serial matched by a CJK multi-season `+劇場版` franchise box
  // (`KIDDY GRADE&KIDDY GiRL-AND 全51話(1期+2期+劇場版)`), left to `cjkFranchiseMultiSeasonPlusMovieBoxExactGekijoubanOwnSubtitleFile`.
  let cjkMultiSeasonPlusMovieBox636 = false
  if (!seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const parents636a = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)) && Number(r?.episodes) >= 6)
    const relNorm636a = String(release || '').normalize('NFKC')
    if (parents636a.length && /(?:\+|＋|&)\s*劇場版/.test(relNorm636a)) {
      const pFolds636a = parents636a.flatMap((p) => titlesOf(p)).map((t) => foldAlnum(String(t || '').normalize('NFKC'))).filter((f) => f.length >= 6)
      if (pFolds636a.some((pf) => foldAlnum(relNorm636a).includes(pf))) {
        titleOk = extrasMatched = true
        cjkMultiSeasonPlusMovieBox636 = true
      }
    }
  }
  // R637-2: Multi-ep SPECIAL/OVA whose native title is `<Prefix> <FranchiseNativeHead> <Suffix>` matched by a CJK
  // franchise `+特典` box carrying `<FranchiseNativeHead>` (`cjkFranchiseBoxBonusCompiledExactRangeNativeTokensSpecialFile` proves exact file).
  let cjkBoxBonusCompiled637 = false
  if (!seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const relNorm637b = String(release || '').normalize('NFKC')
    if (/(?:\+|＋|&)\s*特典/.test(relNorm637b)) {
      const ok637b = (target?.nativeTitles || []).some((nt) => {
        const parts = String(nt || '').normalize('NFKC').trim().split(/\s+/).filter(Boolean)
        if (parts.length !== 3) return false
        const [p, h, s] = parts
        return (p.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 4 &&
          (h.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 4 &&
          (s.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length >= 3 &&
          relNorm637b.includes(h)
      })
      if (ok637b) {
        titleOk = extrasMatched = true
        cjkBoxBonusCompiled637 = true
      }
    }
  }
  // R637-3: Single-video 1-ep OVA/SPECIAL/ONA with bracketed native subtitle (`影技 (1999) [邪技 ぢゃどうすぎる]`)
  // matched by release carrying parent Latin title + explicit kind + every CJK token in order.
  let singleVideoNativeBracketOva637 = false
  if (!titleOk && !seadex && isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const tid637c = Number(target?.anilistId)
    const parents637c = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()))
    if (parents637c.length && !(target?.aliasOwners || []).some((o) => Number(o?.id) !== tid637c)) {
      const fmt637c = formatOf(target)
      const kindRe637c = fmt637c === 'OVA' ? /\b(?:ova|oad|oav)\b/i : fmt637c === 'SPECIAL' ? /\b(?:special|sp)\b/i : /\b(?:ona|web)\b/i
      const relNorm637c = String(release || '').normalize('NFKC')
      const pLatin637c = parents637c.flatMap((p) => titlesOf(p)).flatMap((t) => {
        const s = String(t || '').normalize('NFKC')
        return [foldAlnum(s), ...s.split(/[:：]/).map((x) => foldAlnum(x.trim()))].filter((f) => f.length >= 6)
      })
      if (kindRe637c.test(relNorm637c.replace(/[_.-]/g, ' ')) && pLatin637c.some((pl) => foldAlnum(relNorm637c).includes(pl))) {
        const ok637c = (target?.nativeTitles || []).some((nt) => {
          const s = String(nt || '').normalize('NFKC').trim()
          if (!/\[[^\]]+\]/.test(s)) return false
          const toks = s.replace(/\((?:19|20)\d{2}\)/g, ' ').replace(/[[\]]/g, ' ').match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2,}/gu) || []
          if (toks.length < 2 || toks.reduce((a, b) => a + b.length, 0) < 8) return false
          let pos = 0
          for (const tk of toks) { const idx = relNorm637c.indexOf(tk, pos); if (idx < 0) return false; pos = idx + tk.length }
          return true
        })
        if (ok637c) {
          titleOk = extrasMatched = true
          singleVideoNativeBracketOva637 = true
        }
      }
    }
  }
  // R639-1: 1-ep SPECIAL/MOVIE/OVA whose title is `<Head>: <MidSub> - <TailSub>` matched by `<Head> Movie/Special/OVA - <UniqueMidSub>`.
  let headKindMidSub639 = false
  if (!titleOk && !seadex && inspectionEra().extraFileProof &&
      ['SPECIAL', 'MOVIE', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const tid639a = Number(target?.anilistId)
    const relFolds639a = relatedOf(target).filter((r) => Number(r?.id) !== tid639a).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
    const rivalKeys639a = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid639a).map((o) => foldAlnum(String(o?.key || '').split('|')[0])).filter(Boolean)
    const relBody639a = String(release || '').normalize('NFKC').replace(/\.[^./\\]+$/, '').replace(/^(?:\[[^\]]+\]\s*)+/, '').trim()
    const relM639a = /^(.+?)\s+(?:TV\s*Special|Movie|Special|OVA|OAD)\s*[-–—:]\s*(.+)$/i.exec(relBody639a)
    if (relM639a) {
      const hf639a = foldAlnum(relM639a[1])
      const rf639a = foldAlnum(relM639a[2])
      const ok639a = (target?.titles || []).some((lt) => {
        const m = /^([^:：]{4,}?)[:：]\s*([^:：–—-]{10,}?)\s+[-–—]\s+(.+)$/.exec(String(lt || '').normalize('NFKC').trim())
        if (!m) return false
        const headFold = foldAlnum(m[1])
        const midRaw = m[2].trim()
        const midFold = foldAlnum(midRaw)
        if (headFold.length < 4 || midFold.length < 14 || midRaw.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length < 2) return false
        if (relFolds639a.some((rf) => rf.includes(midFold)) || rivalKeys639a.some((rk) => rk.includes(midFold))) return false
        return hf639a === headFold && rf639a.startsWith(midFold)
      })
      if (ok639a) {
        titleOk = extrasMatched = true
        headKindMidSub639 = true
      }
    }
  }
  // R639-2: Parent/Prequel Romaji-to-English prefix substitution on unique own suffix (`Kidou Senshi Gundam <Suffix>` -> `Mobile Suit Gundam <Suffix>`).
  let parentPrefixSwapUniqueSuffix639 = false
  if (!titleOk && !seadex && inspectionEra().extraFileProof && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const tid639b = Number(target?.anilistId)
    const parents639b = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()))
    if (parents639b.length) {
      const relFolds639b = relatedOf(target).filter((r) => Number(r?.id) !== tid639b).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
      const rivalKeys639b = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid639b).map((o) => foldAlnum(String(o?.key || '').split('|')[0])).filter(Boolean)
      const relBody639b = String(release || '').normalize('NFKC').replace(/\.[^./\\]+$/, '').replace(/^(?:\[[^\]]+\]\s*)+/, '').trim()
      const relFold639b = foldAlnum(relBody639b)
      outer639b:
      for (const par of parents639b) {
        const pFolds = [...new Set(titlesOf(par).map(foldAlnum).filter((f) => f.length >= 8))]
        if (pFolds.length < 2) continue
        for (const lt of (target?.titles || [])) {
          const ltFold = foldAlnum(lt)
          for (const pfA of pFolds) {
            if (pfA.length < 10 || !ltFold.startsWith(pfA)) continue
            const sufFold = ltFold.slice(pfA.length)
            if (sufFold.length < 14) continue
            if (relFolds639b.some((rf) => rf.includes(sufFold)) || rivalKeys639b.some((rk) => rk.includes(sufFold))) continue
            for (const pfB of pFolds) {
              if (pfB === pfA) continue
              if (relFold639b.startsWith(pfB + sufFold)) {
                titleOk = extrasMatched = true
                parentPrefixSwapUniqueSuffix639 = true
                break outer639b
              }
            }
          }
        }
      }
    }
  }
  // R639-3: Multi-ep OVA/SPECIAL/ONA carrying unique `>= 10`-alnum, `>= 3`-word `OVA/Special <...>` suffix matched under a related franchise head.
  let franchiseHeadUniqueOvaSuffix639 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const tid639c = Number(target?.anilistId)
    const rels639c = relatedOf(target).filter((r) => Number(r?.id) !== tid639c)
    if (rels639c.length) {
      const relFolds639c = rels639c.flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
      const rivalKeys639c = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid639c).map((o) => foldAlnum(String(o?.key || '').split('|')[0])).filter(Boolean)
      const ownSufs639c = []
      for (const lt of (target?.titles || [])) {
        const m = /\b((?:OVA|OAD|OAV|Specials?)\s+.+)$/i.exec(String(lt || '').normalize('NFKC').trim())
        if (!m) continue
        const sufRaw = m[1].trim()
        const sufFold = foldAlnum(sufRaw)
        if (sufFold.length < 10 || sufRaw.split(/[\s._-]+/).filter(Boolean).length < 3) continue
        if (relFolds639c.some((rf) => rf.includes(sufFold)) || rivalKeys639c.some((rk) => rk.includes(sufFold))) continue
        ownSufs639c.push(sufFold)
      }
      if (ownSufs639c.length) {
        const heads639c = new Set()
        for (const r of rels639c) {
          for (const rt of titlesOf(r)) {
            const h = String(rt || '').normalize('NFKC').split(/[:：]/)[0].trim()
            for (const c of [h, h.replace(/^the\s+/i, '').trim()]) {
              const f = foldAlnum(c)
              if (f.length >= 8) heads639c.add(f)
            }
          }
        }
        const candCore639c = String(release || '').normalize('NFKC').replace(/^(?:\[[^\]]+\]\s*)+/, '').replace(/(?:\s*(?:\[[^\]]+\]|\([^)]+\)))+\s*$/, '').trim()
        const candFold639c = foldAlnum(candCore639c)
        const ok639c = ownSufs639c.some((suf) => {
          if (!candFold639c.endsWith(suf)) return false
          const pref = candFold639c.slice(0, candFold639c.length - suf.length)
          return heads639c.has(pref) || (pref.startsWith('the') && heads639c.has(pref.slice(3)))
        })
        if (ok639c) {
          titleOk = extrasMatched = true
          franchiseHeadUniqueOvaSuffix639 = true
        }
      }
    }
  }
  // R640-1: Multi-season franchise pack (`<FranchiseHead> Season <lo>-<hi>`) admitted for a target whose colon-head
  // matches `<FranchiseHead>` (`Gregory Horror Show: The Last Train` in `Gregory Horror Show Season 1-4`).
  let franchiseSeasonRangeHead640 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['TV', 'TV_SHORT', 'ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const spanM640 = /^(.+?)\s+Season\s*0?(\d+)\s*[-–—~]\s*0?(\d+)\b/i.exec(String(release || '').normalize('NFKC').replace(/^(?:\[[^\]]+\]\s*)+/, '').trim())
    if (spanM640 && Number(spanM640[3]) > Number(spanM640[2])) {
      const fh640 = foldAlnum(spanM640[1])
      if (fh640.length >= 8 && (target?.titles || []).some((t) => {
        const m = /^([^:：]+)[:：]\s*(.+)$/.exec(String(t || '').normalize('NFKC').trim())
        return m && foldAlnum(m[1]) === fh640 && foldAlnum(m[2]).length >= 10
      })) {
        titleOk = extrasMatched = true
        franchiseSeasonRangeHead640 = true
      }
    }
  }
  // R641-1: Franchise complete year-range pack (`SPACE Adventure COBRA - COMPLETE 1982-2010 Pack`) covering `target.year`
  // whose franchise anchor word matches the leading word of `target.title` and a related franchise work.
  let franchiseCompleteYearSpan641 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof && Number(target?.year) >= 1960) {
    const relNorm641a = String(release || '').normalize('NFKC')
    const yrM641a = /\bCOMPLETE\b[^0-9]*((?:19|20)\d{2})\s*[-–—~]\s*((?:19|20)\d{2})\b/i.exec(relNorm641a)
    if (yrM641a) {
      const y1 = Number(yrM641a[1]); const y2 = Number(yrM641a[2]); const ty = Number(target.year)
      if (y2 > y1 && (y2 - y1) <= 40 && ty >= y1 && ty <= y2) {
        const leadWord = String(target?.title || '').normalize('NFKC').trim().split(/[\s:：–—-]+/)[0] || ''
        const lw = leadWord.toLowerCase().replace(/[^a-z0-9]/g, '')
        const stopW = new Set(['the','new','shin','super','hyper','ultra','anime','movie','special','project','mobile','space'])
        if (lw.length >= 5 && !stopW.has(lw) && new RegExp(`\\b${lw}\\b`, 'i').test(relNorm641a.slice(0, yrM641a.index)) &&
            relatedOf(target).some((r) => titlesOf(r).some((rt) => new RegExp(`\\b${lw}\\b`, 'i').test(String(rt || ''))))) {
          titleOk = extrasMatched = true
          franchiseCompleteYearSpan641 = true
        }
      }
    }
  }
  // R641-2: 1-ep OVA/SPECIAL extending a sole multi-ep PARENT/PREQUEL OVA, matched by parent OVA pack carrying parent head + subtitle + OVA.
  let parentOvaPlusOne641 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const tid641b = Number(target?.anilistId)
    const relNorm641b = String(release || '').normalize('NFKC')
    if (/\b(?:OVA|OAD|OAV)\b/i.test(relNorm641b)) {
      const relFold641b = foldAlnum(relNorm641b)
      const pars641b = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) && formatOf(r) === 'OVA' && Number(r?.episodes) >= 2)
      if (pars641b.length === 1 && !(pars641b[0].extras || []).some((e) => Number(e?.id) !== tid641b)) {
        const ownF641b = (target?.titles || []).map(foldAlnum).filter((f) => f.length >= 12)
        const ok641b = titlesOf(pars641b[0]).some((pt) => {
          const s = String(pt || '').normalize('NFKC').trim()
          const pf = foldAlnum(s)
          if (pf.length < 18 || !ownF641b.some((of) => of.startsWith(pf))) return false
          const sm = /^(.+?[!?:：])\s*(.+)$/.exec(s)
          if (sm) {
            const hf = foldAlnum(sm[1]); const sf = foldAlnum(sm[2])
            return hf.length >= 8 && sf.length >= 8 && relFold641b.includes(hf) && relFold641b.includes(sf)
          }
          return relFold641b.includes(pf)
        })
        if (ok641b) {
          titleOk = extrasMatched = true
          parentOvaPlusOne641 = true
        }
      }
    }
  }
  // R642-1: Multi-ep first-season TV/TV_SHORT/ONA (no PREQUEL serial, has direct SEQUEL serial) matched by
  // `<ExactOwnTitle> - S01-S0<N>` multi-season batch pack (`My Lord and Me - S01-S02`).
  let ownTitleMultiSeasonSpanS01Pack642 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes) &&
      !relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && serialFormat(r)) &&
      relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'SEQUEL' && serialFormat(r))) {
    const relBody642a = String(release || '').normalize('NFKC').replace(/^(?:\[[^\]]+\]\s*)+/, '').trim()
    const sSpanM642a = /^(.+?)\s*[-–—]\s*S0*1\s*[-–—~]\s*S0*(\d+)\b/i.exec(relBody642a)
    if (sSpanM642a && Number(sSpanM642a[2]) >= 2) {
      const leadFold642a = foldAlnum(sSpanM642a[1])
      if (leadFold642a.length >= 10 && (target?.titles || []).some((t) => foldAlnum(t) === leadFold642a)) {
        titleOk = extrasMatched = true
        ownTitleMultiSeasonSpanS01Pack642 = true
      }
    }
  }
  // R642-2: 1-ep MOVIE carrying exact `target.year` and matching a unique >=12-alnum own title after normalizing
  // `&`/`and` <-> `-`/space (`Old Master Q & "San-T"` vs `Old Master Q - San-T (1983)`), bypassing `Part N` installment mismatch.
  let exactAmpDashSubtitleExactYearMovie642 = false
  if (!seadex && inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && Number(target?.year) >= 1950) {
    const ty642b = Number(target.year)
    const relNorm642b = String(release || '').normalize('NFKC').trim()
    if (new RegExp(`(?:^|[^0-9])${ty642b}(?:[^0-9]|$)`).test(relNorm642b)) {
      const stripAmp642 = (s) => String(s || '').normalize('NFKC').replace(/&/g, ' ').replace(/\band\b/gi, ' ').replace(/[^A-Za-z0-9]+/g, '').toLowerCase()
      const relPreYr642b = relNorm642b.replace(/\.[^./\\]+$/, '').replace(/^(?:\[[^\]]+\]\s*)+/, '').split(new RegExp(`[([]?${ty642b}[)\\]]?`))[0].trim()
      const relKey642b = stripAmp642(relPreYr642b)
      const tid642b = Number(target?.anilistId)
      const relKeys642b = relatedOf(target).filter((r) => Number(r?.id) !== tid642b).flatMap((r) => titlesOf(r)).map(stripAmp642).filter(Boolean)
      const rivalKeys642b = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid642b).map((o) => stripAmp642(String(o?.key || '').split('|')[0])).filter(Boolean)
      if (relKey642b.length >= 12 &&
          (target?.titles || []).some((t) => stripAmp642(t) === relKey642b) &&
          !relKeys642b.includes(relKey642b) && !rivalKeys642b.includes(relKey642b)) {
        titleOk = extrasMatched = true
        exactAmpDashSubtitleExactYearMovie642 = true
      }
    }
  }
  // R642-3: 1-ep MOVIE carrying exact `target.year` and an exact unique >=10-CJK/kana native title (`天才バカヴォン ~蘇るフランダースの犬~`)
  // even if the Romaji lead has a minor typo (`Iru` vs `Inu`).
  let exactFullNativeTitleExactYearMovie642 = false
  if (!titleOk && !seadex && inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 && Number(target?.year) >= 1950) {
    const ty642c = Number(target.year)
    const relNorm642c = String(release || '').normalize('NFKC')
    if (new RegExp(`(?:^|[^0-9])${ty642c}(?:[^0-9]|$)`).test(relNorm642c)) {
      const cjkOf = (s) => (String(s || '').normalize('NFKC').match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).join('')
      const relCjk642c = cjkOf(relNorm642c)
      const tid642c = Number(target?.anilistId)
      const relCjkList642c = relatedOf(target).filter((r) => Number(r?.id) !== tid642c).flatMap((r) => [...(r?.nativeTitles || []), ...titlesOf(r)]).map(cjkOf).filter((x) => x.length >= 6)
      if (relCjk642c.length >= 10 && (target?.nativeTitles || []).some((nt) => {
        const nc = cjkOf(nt)
        return nc.length >= 10 && relCjk642c.includes(nc) && !relCjkList642c.some((rc) => rc.includes(nc))
      })) {
        titleOk = extrasMatched = true
        exactFullNativeTitleExactYearMovie642 = true
      }
    }
  }
  // R643-3: 1-ep MOVIE/SPECIAL/OVA with a sole PARENT/PREQUEL TV (>=12 eps) matched by a `(COMPLETE)` pack carrying the
  // parent's exact title (`[X Nebula] Fang of the Sun Dougram (COMPLETE)`), deferring exact leaf proof to `parentCompletePackExactOwnTitleSideMovieLeafFile`.
  let parentCompletePackSideMovie643 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['MOVIE', 'SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relNorm643 = String(release || '').normalize('NFKC').trim()
    if (/\bCOMPLETE\b/i.test(relNorm643)) {
      const pars643 = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()) && formatOf(r) === 'TV' && Number(r?.episodes) >= 12)
      const relCore643 = foldAlnum(relNorm643.replace(/^(?:\[[^\]]+\]\s*)+/, '').replace(/(?:\s*(?:\[[^\]]+\]|\([^)]+\)))+\s*$/, '').trim())
      if (pars643.length === 1 && relCore643.length >= 10 && titlesOf(pars643[0]).some((t) => foldAlnum(t) === relCore643)) {
        titleOk = extrasMatched = true
        parentCompletePackSideMovie643 = true
      }
    }
  }
  // R645-1 / R645-2: Franchise `TV+Movie(+SP)` bundle matching a PREQUEL's >=12-alnum title that is a prefix of
  // `target.title` (or whose CJK base matches `target.nativeTitles`), admitting `Glass no Kamen Desu ga Z` & `Z OVA`.
  let prequelTvPlusMovieSpBundle645 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['TV', 'TV_SHORT', 'ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const relNorm645a = String(release || '').normalize('NFKC')
    if (/\bTV\s*\+\s*Movie(?:\s*\+\s*SPs?)?\b/i.test(relNorm645a)) {
      const relFold645a = foldAlnum(relNorm645a)
      const ownF645a = (target?.titles || []).map(foldAlnum).filter((f) => f.length >= 12)
      const preqs645a = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && serialFormat(r))
      const ok645a = preqs645a.some((pr) =>
        titlesOf(pr).some((pt) => {
          const pf = foldAlnum(pt)
          return pf.length >= 12 && relFold645a.includes(pf) && ownF645a.some((of) => of.startsWith(pf))
        }) ||
        (target?.nativeTitles || []).some((nt) => {
          const cjk = (String(nt || '').normalize('NFKC').match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{5,}/gu) || [])[0] || ''
          return cjk.length >= 6 && relNorm645a.includes(cjk)
        })
      )
      if (ok645a) {
        titleOk = extrasMatched = true
        prequelTvPlusMovieSpBundle645 = true
      }
    }
  }
  // R645-3: `<SeriesHead> + <Companion>` anthology bundle matching a numbered own-series alias (`Scrap Diary 3` -> `Scrap Diary + Animactions!!`).
  let anthologyPlusNumberedAlias645 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['MOVIE', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relCore645c = String(release || '').normalize('NFKC').replace(/^(?:\[[^\]]+\]\s*)+/, '').replace(/(?:\s*(?:\[[^\]]+\]|\([^)]+\)))+\s*$/, '').trim()
    if (/\s+\+\s+/.test(relCore645c)) {
      const parts645c = relCore645c.split(/\s+\+\s+/).map((x) => foldAlnum(x)).filter((f) => f.length >= 8)
      if (parts645c.length >= 2 && (target?.titles || []).some((lt) => {
        const m = /^(.+?)\s+(?:Vol\.?\s*)?([2-9]|\d{2})$/i.exec(String(lt || '').normalize('NFKC').trim())
        return m && parts645c.includes(foldAlnum(m[1]))
      })) {
        titleOk = extrasMatched = true
        anthologyPlusNumberedAlias645 = true
      }
    }
  }
  // R647-1: Paired `OVA I` + `OVA II` bundle (`<OwnTitle> (+ II | (II)) ... (OVA)`) for a multi-ep OVA with a direct
  // `SEQUEL` OVA (`II`/`2`), leaving exact `OVA I - 01..count` vs `OVA II - 01..seqEps` partition proof to manifest verification.
  let pairedRomanOvaBundle647 = false
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      formatOf(target) === 'OVA' && Number(target?.episodes) >= 2 &&
      Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= Number(target?.episodes)) {
    const relNorm647 = String(release || '').normalize('NFKC')
    if (/(?:\+\s*II|\(II\))(?=$|\s|\()/i.test(relNorm647) && /\bOVA\b/i.test(relNorm647)) {
      const hasSeqII = relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'SEQUEL' && formatOf(r) === 'OVA' && Number(r?.episodes) >= 2 &&
        titlesOf(r).some((t) => /(?:^|\s)(?:II|2)$/.test(String(t || '').normalize('NFKC').trim())))
      const relFold647 = foldAlnum(relNorm647)
      if (hasSeqII && (target?.titles || []).some((t) => { const f = foldAlnum(String(t || '').normalize('NFKC')); return f.length >= 10 && relFold647.includes(f) })) {
        titleOk = extrasMatched = true
        pairedRomanOvaBundle647 = true
      }
    }
  }
  // R649-3: 1-ep MOVIE (`episodes === 1`) with a PREQUEL MOVIE whose own colon-head is `<SeriesHead> <N>` (`N >= 2`),
  // matched by a single-video release inserting `Movie` before `<N>` (`Precure.All-Stars.New.Stage.Movie.2`).
  let movieInsertedBeforeColonHeadOrdinal649 = false
  if (!seadex && inspectionEra().extraFileProof &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const hasPreqMov649 = relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && formatOf(r) === 'MOVIE')
    if (hasPreqMov649) {
      const cleanRel649 = foldAlnum(String(release || '').normalize('NFKC')
        .replace(/\.[^./\\]+$/, '')
        .replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '')
        .replace(/[\s._-]+(?:blu-?ray|bd(?:rip)?|dvd(?:rip)?|web-?dl|webrip|1080p|720p|480p|x26[45]|h\.?26[45]|hevc|avc|flac|aac|dual|multi|sub(?:bed)?|\[.*|\(.*).*$/i, '')
        .trim())
      const ok649 = (target?.titles || []).some((ot) => {
        const head = String(ot || '').normalize('NFKC').trim().split(/[:：]/)[0].trim()
        const m = /^(.+?)\s+([2-9]|1\d)$/.exec(head)
        if (!m) return false
        const baseFold = foldAlnum(m[1])
        return baseFold.length >= 12 && cleanRel649 === `${baseFold}movie${m[2]}`
      })
      if (ok649) {
        titleOk = extrasMatched = true
        movieInsertedBeforeColonHeadOrdinal649 = true
      }
    }
  }
  // R649-2b: 1-ep MOVIE (`episodes === 1`, zero related MOVIEs) whose own title starts with a related TV title
  // (`Toriko 3D: ...` / `Toriko`), matched by `<RelatedTvTitle> Movie - 1` / `<RelatedTvTitle> Movie 1`.
  let relatedTvFirstMovieNumberedOne649 = false
  if (!seadex && inspectionEra().extraFileProof &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      !relatedOf(target).some((r) => formatOf(r) === 'MOVIE')) {
    const ownLows649 = (target?.titles || []).map((t) => String(t || '').normalize('NFKC').trim().toLowerCase())
    const tvBases649 = new Set()
    for (const r of relatedOf(target)) {
      if (formatOf(r) !== 'TV') continue
      for (const rt of (r?.titles || [])) {
        const s = String(rt || '').normalize('NFKC').trim()
        if (/\([^)]*\)/.test(s)) continue
        const f = foldAlnum(s)
        if (f.length < 5 || s.length > 40) continue
        const low = s.toLowerCase()
        if (ownLows649.some((ot) => ot === low || ot.startsWith(`${low} `) || ot.startsWith(`${low}:`) || ot.startsWith(`${low}：`))) {
          tvBases649.add(f)
        }
      }
    }
    if (tvBases649.size) {
      const cleanMov649 = String(release || '').normalize('NFKC')
        .replace(/\.[^./\\]+$/, '')
        .replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '')
        .replace(/[_.]+/g, ' ')
        .trim()
      const mm649 = /^(.+?)\s+(?:The\s+)?Movie\s*(?:[-–—:]\s*0?1|0?1)(?=$|[\s\[(])(.*)$/i.exec(cleanMov649)
      if (mm649) {
        const tail = mm649[2].trim()
        const tailOk = !tail || /^[\[(]/.test(tail) || /^(?:blu-?ray|bd(?:rip)?|dvd(?:rip)?|web-?dl|webrip|1080p|720p|480p|x26[45]|h\.?26[45]|hevc|avc|hi10p|flac|aac|dual|multi)\b/i.test(tail)
        if (tailOk && tvBases649.has(foldAlnum(mm649[1]))) {
          titleOk = extrasMatched = true
          relatedTvFirstMovieNumberedOne649 = true
        }
      }
    }
  }
  // R650-1: Standalone 1-ep MOVIE/ONA/SPECIAL (`episodes === 1`, zero relations) whose exact title is a colon-separated
  // timecode (`00:08`), matched by a release carrying `<Creator>: 00:08` or standalone `00:08` / `00.08`.
  let standaloneTimecodeTitle650 = false
  if (!seadex && inspectionEra().extraFileProof &&
      ['MOVIE', 'ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      !relatedOf(target).length) {
    const rawT650 = String(target?.title || '').normalize('NFKC').trim()
    if (/^\d{2}:\d{2}(?::\d{2})?$/.test(rawT650)) {
      const esc = rawT650.replace(/:/g, '[:.]')
      const relClean = String(release || '').normalize('NFKC').replace(/\.[^./\\]+$/, '')
      if (new RegExp(`(?:^|[\\s:\\]-])${esc}(?=$|[\\s\\[(])`).test(relClean)) {
        titleOk = extrasMatched = true
        standaloneTimecodeTitle650 = true
      }
    }
  }
  // R650-2: Single-video serial dropping leading English story prefix (`The Adventures of Hutch the Honeybee` → `Hutch the Honeybee - 01`).
  const leadingStoryPrefixDropped650 = !seadex && isLeadingStoryPrefixDroppedExactOwnTitleEp(release, target)
  if (leadingStoryPrefixDropped650) {
    titleOk = extrasMatched = true
  }
  // R650-3: Multi-movie chain year-span pack (`Tora-chan 1-3 (1947-1950) [TSHS]`) where target is a 1-ep MOVIE in a
  // PREQUEL/SEQUEL MOVIE chain, target.year lies in `(y1-y2)`, and the pack head before `1-N` (`>=6` alnum) appears in
  // both an own title and a PREQUEL/SEQUEL MOVIE title.
  let movieChainYearSpanPack650 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      Number(target?.year) >= 1900) {
    const tYear650 = Number(target.year)
    const chainMov650 = relatedOf(target).filter((r) => ['PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()) && formatOf(r) === 'MOVIE')
    if (chainMov650.length) {
      const relStr650 = String(release || '').normalize('NFKC')
      const ym650 = /\(\s*((?:19|20)\d\d)\s*[-–—~]\s*((?:19|20)\d\d)\s*\)/.exec(relStr650)
      if (ym650 && Number(ym650[1]) <= tYear650 && tYear650 <= Number(ym650[2]) && Number(ym650[2]) > Number(ym650[1]) && (Number(ym650[2]) - Number(ym650[1])) <= 20) {
        const clean650 = relStr650.replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '').replace(/\(\s*(?:19|20)\d\d\s*[-–—~]\s*(?:19|20)\d\d\s*\)/g, '').trim()
        const hm650 = /^(.+?)\s+0?1\s*[-–—~]\s*0?(\d{1,2})\b/.exec(clean650)
        if (hm650 && Number(hm650[2]) >= 2 && Number(hm650[2]) <= 15) {
          const headF = foldAlnum(hm650[1])
          if (headF.length >= 6 &&
              (target?.titles || []).some((t) => foldAlnum(t).includes(headF)) &&
              chainMov650.some((r) => (r?.titles || []).some((t) => foldAlnum(t).includes(headF)))) {
            titleOk = extrasMatched = true
            movieChainYearSpanPack650 = true
          }
        }
      }
    }
  }
  // R651-2/3: Historical pre-1975 (`Nihon Art Animation Eiga Senshuu`, `Japanese Anime Classic Collection`) or
  // standalone 1995-2020 independent animation (`L'Animation indépendante japonaise`) multi-film anthology packs:
  // admit non-video pack listing for exact-own-title manifest proof (listing-only NZBs stay ambiguous in benchmarkVerifier).
  let multiFilmAnimationAnthology651 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['MOVIE', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const ty651 = Number(target?.year)
    const relStr651 = String(release || '').normalize('NFKC')
    const noCoreRel651 = !relatedOf(target).some((r) => ['PARENT', 'PREQUEL', 'SEQUEL', 'ALTERNATIVE'].includes(String(r?.relationType || '').toUpperCase()))
    const noParentPreqSeq664 = !relatedOf(target).some((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()))
    const preqSeq665 = relatedOf(target).filter((r) => ['PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()))
    const altRels665 = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'ALTERNATIVE')
    const onlyOneEpMovieChain665 = formatOf(target) === 'MOVIE' && preqSeq665.length > 0 && altRels665.length === 0 &&
      !relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PARENT') &&
      preqSeq665.every((r) => formatOf(r) === 'MOVIE' && Number(r?.episodes) === 1)
    const colorRe665 = /\(\s*(?:colou?r\s*(?:version|ban|ver\.?)|カラー版)\s*\)\s*$/i
    const colorPairAlt665 = formatOf(target) === 'MOVIE' && noParentPreqSeq664 && altRels665.length === 1 &&
      formatOf(altRels665[0]) === 'MOVIE' && Number(altRels665[0]?.episodes) === 1 && (
        ownTitleList(target).some((lt) => colorRe665.test(String(lt || '').normalize('NFKC').trim())) !==
        titlesOf(altRels665[0]).some((t) => colorRe665.test(String(t || '').normalize('NFKC').trim()))
      )
    const isHist651 = (formatOf(target) === 'MOVIE' || (formatOf(target) === 'SPECIAL' && noCoreRel651)) && ty651 >= 1917 && ty651 <= 1975 &&
      /(?:eiga\s+senshuu|映画選集|art\s+animation|classic\s+collection|animation\s+anthology|masterpieces|roots\s+of\s+japanese\s+anime)/i.test(relStr651)
    const isIndie651 = formatOf(target) === 'MOVIE' && ty651 >= 1976 && ty651 <= 2020 && noCoreRel651 &&
      /(?:animation\s+ind[ée]pendante\s+japonaise|インディペンデントアニメーション|independent\s+animation|art\s+animation|animactions)/i.test(relStr651)
    const macTok665 = (w) => w.replace(/ou/g, 'o').replace(/uu/g, 'u')
    const candToks664 = new Set(relStr651.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4 && !/^(?:sakuhin|sakuhinshuu|shuu|animation|anime|film|films|movie|movies|short|shorts|works|collection|complete|edition|version|dvd|bluray|10bit|480p|720p|1080p|flac|x264|x265|hevc|self|portrait|special)$/.test(w)).map(macTok665))
    const authorMatch664 = !noCoreRel651 && noParentPreqSeq664 && /(?:sakuhin\s*shuu|作品集)/i.test(relStr651) &&
      ownTitleList(target).some((lt) => [...new Set(String(lt || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4).map(macTok665).filter((w) => candToks664.has(w)))].length >= 2)
    const disjointMovieAlt666 = formatOf(target) === 'MOVIE' && noParentPreqSeq664 && altRels665.length > 0 &&
      altRels665.every((r) => formatOf(r) === 'MOVIE' && Number(r?.episodes) === 1) &&
      ownTitleList(target).some((lt) => foldAlnum(lt).length >= 16) && (() => {
        const altToks = new Set(altRels665.flatMap((r) => titlesOf(r)).flatMap((t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4)))
        const ownToks = new Set(ownTitleList(target).flatMap((t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4)))
        return ![...ownToks].some((w) => altToks.has(w))
      })()
    const distantNonMovieAlt667 = formatOf(target) === 'MOVIE' && noParentPreqSeq664 && altRels665.length > 0 &&
      ty651 >= 1917 && ty651 <= 1970 &&
      altRels665.every((r) => formatOf(r) !== 'MOVIE' && Number(r?.year) >= ty651 + 25) &&
      ownTitleList(target).some((lt) => foldAlnum(lt).length >= 9)
    const isAuteur652 = ((noCoreRel651 || authorMatch664 || onlyOneEpMovieChain665) &&
      /(?:sakuhin\s*shuu|作品集|フィルムズ|(?:no\s+shouzou|の肖像)[\s\S]*a\s+portrait\s+of\b|a\s+portrait\s+of\b[\s\S]*(?:no\s+shouzou|の肖像)|dark\s+side\s+animation|ダークサイド・アニメーション|kokou\s+no\s+tensai|孤高の天才)/i.test(relStr651)) ||
      (colorPairAlt665 && /(?:sakuhin\s*shuu|作品集)/i.test(relStr651)) ||
      ((disjointMovieAlt666 || distantNonMovieAlt667) && /(?:フィルムズ|(?:no\s+shouzou|の肖像)[\s\S]*a\s+portrait\s+of\b|a\s+portrait\s+of\b[\s\S]*(?:no\s+shouzou|の肖像)|dark\s+side\s+animation|ダークサイド・アニメーション|kokou\s+no\s+tensai|孤高の天才)/i.test(relStr651))
    if (isHist651 || isIndie651 || isAuteur652) {
      titleOk = extrasMatched = true
      multiFilmAnimationAnthology651 = true
    }
  }
  // R669-2: Standalone multi-ep `TV_SHORT`/`OVA`/`SPECIAL` (`episodes === N >= 2`, `N <= 12`, zero core relations)
  // carrying `N` ordered own episode synonyms inside an auteur `Sakuhinshuu`/`作品集` anthology (`Karo to Piyobpt`, #7445).
  if (!multiFilmAnimationAnthology651 && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['TV_SHORT', 'OVA', 'SPECIAL'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.episodes) <= 12 &&
      !relatedOf(target).some((r) => ['PARENT', 'PREQUEL', 'SEQUEL', 'ALTERNATIVE'].includes(String(r?.relationType || '').toUpperCase())) &&
      /(?:sakuhin\s*shuu|作品集)/i.test(String(release || '').normalize('NFKC')) &&
      (target?.rawSearchTitles || []).length > Number(target?.episodes)) {
    titleOk = extrasMatched = true
    multiFilmAnimationAnthology651 = true
  }
  // R669-3: Standalone 1-ep `OVA`/`SPECIAL` (`>=18`-alnum unique own title, zero anime relations) linking a `PARENT`
  // source `MANGA`/`NOVEL` (`target.parentSourceTitles`), delivered inside a BD-BOX/Complete pack of that parent source (`PuriGorota`, #5656).
  if (!multiFilmAnimationAnthology651 && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      !relatedOf(target).length && (target?.parentSourceTitles || []).length > 0 &&
      ownTitleList(target).some((lt) => foldAlnum(lt).length >= 18)) {
    const relStr669 = String(release || '').normalize('NFKC')
    const relFold669 = foldAlnum(relStr669)
    if (/(?:bd[\s._-]*box|blu[\s._-]*ray[\s._-]*box|complete|tv\s*\+\s*(?:ova|sp))/i.test(relStr669) &&
        (target.parentSourceTitles || []).some((pt) => foldAlnum(pt).length >= 8 && relFold669.includes(foldAlnum(pt)))) {
      titleOk = extrasMatched = true
      multiFilmAnimationAnthology651 = true
    }
  }
  // R674-1: 1-ep prequel `OVA` (zero `PARENT`/`PREQUEL`, direct `SEQUEL` serial `year >= target.year`) delivered inside
  // a multi-season + numbered-OVA franchise pack naming the sequel serial + `OVA1` & `OVA2` (`Puchimas!: Petit iDOLM@STER (1080p) S1, S2, OVA1 & OVA2`, #15781).
  if (!multiFilmAnimationAnthology651 && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      formatOf(target) === 'OVA' && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relStr674 = String(release || '').normalize('NFKC')
    if (/(?:\bova\s*0?1\b.*\bova\s*0?2\b|\bova\s*0?1\s*[-&+,/]\s*0?2\b)/i.test(relStr674)) {
      const rels674 = relatedOf(target)
      const hasParOrPreq674 = rels674.some((r) => ['PARENT', 'PREQUEL'].includes(String(r?.relationType || '').toUpperCase()))
      const ty674 = Number(target?.year) || 0
      const foldAt674 = (s) => foldAlnum(String(s || '').replace(/@/g, 'a'))
      const relFold674 = foldAt674(relStr674)
      if (!hasParOrPreq674 && ty674 >= 1970 && rels674.some((r) =>
          String(r?.relationType || '').toUpperCase() === 'SEQUEL' &&
          ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.year) >= ty674 &&
          (r?.titles || []).some((st) => { const sf = foldAt674(st); return sf.length >= 10 && relFold674.includes(sf) }))) {
        titleOk = extrasMatched = true
        multiFilmAnimationAnthology651 = true
      }
    }
  }
  // R675-1: Multi-ep pack whose title contains a decimal installment number (`Memories Off 3.5 (DVD 10-bit) [ReDone]`, #363)
  // that Anitomy misparsed as `episodeNumber = "3.5"`: admit under `extraFileProof` when no related work carries that decimal.
  if (!multiFilmAnimationAnthology651 && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      Number(target?.episodes) >= 2 && /^\d+\.\d+$/.test(String(parsed?.episodeNumber || ''))) {
    const dec675 = String(parsed.episodeNumber)
    const escDec675 = dec675.replace('.', '\\.')
    const decRe675 = new RegExp(`^(.+?)\\s+${escDec675}(?:\\s*[:：\\-–—]|\\s|$)`, 'i')
    const relNoGrp675 = String(release || '').normalize('NFKC').replace(/^(?:\[[^\]]+\]\s*|\([^)]+\)\s*)+/, '').trim()
    const relDecMatch675 = new RegExp(`^(.+?)\\s+${escDec675}(?:\\s*(?:\\(|\\[|$))`, 'i').exec(relNoGrp675)
    if (relDecMatch675) {
      const relHead675 = foldAlnum(relDecMatch675[1])
      const relHasDec675 = relatedOf(target).some((r) => (r?.titles || []).some((rt) => new RegExp(`\\b${escDec675}\\b`).test(String(rt || ''))))
      if (relHead675.length >= 6 && !relHasDec675 && ownTitleList(target).some((lt) => {
        const m = decRe675.exec(String(lt || '').normalize('NFKC').trim())
        return m && foldAlnum(m[1]) === relHead675
      })) {
        titleOk = extrasMatched = true
        multiFilmAnimationAnthology651 = true
      }
    }
  }
  // R675-2: Multi-ep `Mini Anime` ONA/SPECIAL/TV_SHORT (`Adachi to Shimamura Mini Anime`, 30ep, #127465) delivered in a
  // `<RelatedTvTitle> - S00E01-E<N> - Mini Specials` pack matching exact episode count `N` (`[uba] Adachi and Shimamura - S00E01-E30 - Mini Specials`).
  if (!multiFilmAnimationAnthology651 && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['ONA', 'SPECIAL', 'TV_SHORT'].includes(formatOf(target)) && Number(target?.episodes) >= 2) {
    const n675 = Number(target.episodes)
    const relStr675b = String(release || '').normalize('NFKC')
    const span675b = /\bs00\s*e0?1\s*[-–~]\s*e?0*(\d{1,3})\b/i.exec(relStr675b)
    if (span675b && Number(span675b[1]) === n675 && /\bmini\b/i.test(relStr675b) &&
        ownTitleList(target).some((lt) => /\bmini(?:\s+(?:anime|specials?|shorts?|episodes?))?\b/i.test(String(lt || '')))) {
      const relFold675b = foldAlnum(relStr675b)
      const ty675b = Number(target?.year) || 0
      const hasRivalMini675 = relatedOf(target).some((r) => Number(r?.episodes) >= 2 && (r?.titles || []).some((rt) => /\bmini\b/i.test(String(rt || ''))))
      if (!hasRivalMini675 && relatedOf(target).some((r) =>
          ['CHARACTER', 'PARENT', 'SIDE_STORY'].includes(String(r?.relationType || '').toUpperCase()) &&
          formatOf(r) === 'TV' && (!(Number(r?.year) > 0) || !(ty675b > 0) || Number(r.year) <= ty675b) &&
          (r?.titles || []).some((rt) => { const rf = foldAlnum(rt); return rf.length >= 10 && relFold675b.includes(rf) }))) {
        titleOk = extrasMatched = true
        multiFilmAnimationAnthology651 = true
      }
    }
  }
  // R676-1: Sequel `ONA`/`TV`/`TV_SHORT` (`episodes = N >= 2`) with a `PREQUEL` serial (`episodes = P >= 2`) delivered in
  // a prequel-titled `01-(P+N)` compiled Web-range pack (`The Legend of Luoxiaohei 01-40` = 28+12, #131239).
  if (!multiFilmAnimationAnthology651 && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) && Number(target?.episodes) >= 2) {
    const n676 = Number(target.episodes)
    const relStr676 = String(release || '').normalize('NFKC')
    const sp676 = /(?:^|[\s._\-[])0*1\s*[-–~]\s*0*(\d{2,3})(?=$|[\s._\-\]])/.exec(relStr676)
    if (sp676) {
      const end676 = Number(sp676[1])
      const relFold676 = foldAlnum(relStr676)
      if (relatedOf(target).some((r) =>
          String(r?.relationType || '').toUpperCase() === 'PREQUEL' &&
          ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 2 &&
          Number(r.episodes) + n676 === end676 &&
          (r?.titles || []).some((rt) => { const rf = foldAlnum(rt); return rf.length >= 8 && relFold676.includes(rf) }))) {
        titleOk = extrasMatched = true
        multiFilmAnimationAnthology651 = true
      }
    }
  }
  // R653-1: 1-ep SPECIAL/OVA/ONA with a related MOVIE whose own title opens with `<RelatedMovieTitle>`, matched by a
  // non-video BD/DVD pack of that related movie (`[Harunatsu] Boruto - Naruto the Movie - v2 [BD 1080p-FLAC]`).
  let relatedMovieBdPack653 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relStr653a = String(release || '').normalize('NFKC')
    if (/\b(?:bd|bdrip|blu-?ray|dvd|dvdrip)\b/i.test(relStr653a)) {
      const relFold653a = foldAlnum(relStr653a)
      const relMovs653a = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()) && formatOf(r) === 'MOVIE')
      const movFolds653a = [...new Set(relMovs653a.flatMap((r) => r?.titles || []).map(foldAlnum).filter((f) => f.length >= 10))]
      const ownFull653a = [target?.title, target?.english, ...(target?.titles || [])].filter(Boolean).map(foldAlnum)
      if (movFolds653a.some((mf) => relFold653a.includes(mf) && ownFull653a.some((of) => of.length >= 20 && of.startsWith(mf) && of.length >= mf.length + 8))) {
        titleOk = extrasMatched = true
        relatedMovieBdPack653 = true
      }
    }
  }
  // R653-2 / R692-2: 1-ep SPECIAL/OVA with a PARENT serial whose >=10-alnum title appears in a non-video `<ParentTitle> ... + Special(s)` or `+特典(映像)` pack.
  let parentPlusSpecialPack653 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const relStr653b = String(release || '').normalize('NFKC')
    if (/\+\s*specials?\b|(?:\+|＋|&)\s*特典(?:映像)?/i.test(relStr653b)) {
      const relFold653b = foldAlnum(relStr653b)
      const parMatch653b = relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' &&
        ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)) &&
        (r?.titles || []).some((pt) => { const pf = foldAlnum(pt); return pf.length >= 10 && relFold653b.includes(pf) }))
      if (parMatch653b) {
        titleOk = extrasMatched = true
        parentPlusSpecialPack653 = true
      }
    }
  }
  // R698-1: 1-ep SPECIAL/OVA with a serial PARENT (`episodes >= 12`) in a non-video multi-season pack
  // `<ParentTitle> + <ParentTitle> <SequelQualifier>` (`Marie & Gali + Marie & Gali Ver. 2.0`),
  // deferring proof to manifest-level exact Special file verification.
  let parentPlusSequelPack698 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1) {
    const plusParts698 = String(release || '').normalize('NFKC').split(/\s*\+\s*/)
    if (plusParts698.length === 2) {
      const leftF = foldAlnum(plusParts698[0].replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\([^)]*\)|\[[^\]]*\])\s*/g, ' '))
      const rightF = foldAlnum(plusParts698[1].replace(/\s*(?:\([^)]*\)|\[[^\]]*\])\s*/g, ' '))
      const parMatch698 = relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 12 &&
        (r?.titles || []).some((pt) => {
          const pf = foldAlnum(pt)
          return pf.length >= 8 && leftF === pf && rightF.length > pf.length && rightF.startsWith(pf)
        }))
      if (parMatch698) {
        titleOk = extrasMatched = true
        parentPlusSequelPack698 = true
      }
    }
  }
  // R695-3: Standalone 1-ep work (zero relations, zero competing aliasOwners) whose romaji title `<FirstWord> <Rest>`
  // (`Rest` >= 3 words, >= 12 alnum) has an own synonym/title opening with `<AltFirst>` matching `<FirstWord>` under
  // Japanese `r/l` + `i/y` transliteration (`Riri` <-> `Lily`), matched when the release carries `<AltFirst> <Rest>`.
  let rlIyFirstWord695 = false
  if (!seadex && isRlIyFirstWordOwnTitle(release, target)) {
    titleOk = extrasMatched = true
    rlIyFirstWord695 = true
  }
  // R700-2: Standalone multi-ep work whose `>= 3`-token own title has `<L>-<stem(>=4)>` whose Japanese kana letter-name
  // (`ぴー`/`ピー` -> `Pi-`, etc.) literally appears in `target.nativeTitles` (`Gensei Shugoshin P-hyoro Ikka` <-> `Pi-hyoro`).
  if (!seadex && !titleOk && isKatakanaLetterNameHyphenOwnTitle(release, target)) {
    titleOk = extrasMatched = true
  }
  // R653-3: SPECIAL/OVA whose own literal title opens with `<ParentTvTitle> ` (`Air in Summer` / `Air`), matched by a
  // non-video BD/DVD parent pack `<ParentTvTitle> TV [BDRip ...]` for manifest-level exact own-title file proof.
  let parentShortTvBdPack653 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 1) {
    const relStr653c = String(release || '').normalize('NFKC')
      .replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '').trim()
    if (/\b(?:bd|bdrip|blu-?ray|dvd|dvdrip)\b/i.test(relStr653c)) {
      const m653c = /^(.+?)\s+TV(?=\s*[\[(])/i.exec(relStr653c)
      if (m653c) {
        const stemLow = m653c[1].trim().toLowerCase()
        const stemF = foldAlnum(stemLow)
        const parOk = stemF.length >= 3 && relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PARENT' &&
          formatOf(r) === 'TV' && (r?.titles || []).some((pt) => foldAlnum(pt) === stemF))
        const ownPref = parOk && (target?.titles || []).some((ot) => String(ot || '').normalize('NFKC').trim().toLowerCase().startsWith(`${stemLow} `))
        if (ownPref) {
          titleOk = extrasMatched = true
          parentShortTvBdPack653 = true
        }
      }
    }
  }
  // R654-1: Multi-ep sequel OVA/ONA (`episodes >= 2`) with a PREQUEL OVA/ONA whose >=12-alnum pre-colon head
  // (`Mobile Suit Gundam MS IGLOO`) prefixes an own literal title (`Mobile Suit Gundam MS IGLOO 2: ...`), matched by a
  // non-video BD/DVD franchise pack titled `<PrequelColonHead> (BD ...)` for manifest verification.
  let prequelColonHeadBdPack654 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['OVA', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2) {
    const relStr654a = String(release || '').normalize('NFKC')
    if (/\b(?:bd|bdrip|blu-?ray|dvd|dvdrip)\b/i.test(relStr654a)) {
      const cleanStem654a = foldAlnum(relStr654a
        .replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '')
        .replace(/\s*(?:\[[^\]]*\]|\([^)]*\)).*$/, '').trim())
      if (cleanStem654a.length >= 12) {
        const preqHit654a = relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' &&
          ['OVA', 'ONA'].includes(formatOf(r)) &&
          (r?.titles || []).some((pt) => foldAlnum(String(pt || '').split(/[:：]/)[0]) === cleanStem654a))
        const ownPref654a = preqHit654a && (target?.titles || []).some((ot) => {
          const f = foldAlnum(ot)
          return f.startsWith(cleanStem654a) && f.length > cleanStem654a.length
        })
        if (ownPref654a) {
          titleOk = extrasMatched = true
          prequelColonHeadBdPack654 = true
        }
      }
    }
  }
  // R654-2: Multi-ep OVA (`episodes >= 2`, `target.year >= 1970`) with a PREQUEL/SEQUEL OVA sharing a >=12-alnum
  // franchise prefix (`Mobile Suit SD Gundam`), matched by a non-video multi-year franchise collection pack
  // `<SharedPrefix> (y1-y2)` where `y1 <= target.year <= y2`.
  let franchiseYearSpanOvaPack654 = false
  if (!seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      formatOf(target) === 'OVA' && Number(target?.episodes) >= 2 && Number(target?.year) >= 1970) {
    const ty654b = Number(target.year)
    const relStr654b = String(release || '').normalize('NFKC')
    const ym654b = /\(\s*((?:19|20)\d\d)\s*[-–—~]\s*((?:19|20)\d\d)\s*\)/.exec(relStr654b)
    if (ym654b && Number(ym654b[1]) <= ty654b && ty654b <= Number(ym654b[2]) && Number(ym654b[2]) > Number(ym654b[1])) {
      const headF654b = foldAlnum(relStr654b.slice(0, ym654b.index).replace(/^(?:\[[^\]]+\][\s._-]*|\([^)]+\)[\s._-]*)+/, '').trim())
      if (headF654b.length >= 12 &&
          (target?.titles || []).some((ot) => foldAlnum(ot).startsWith(headF654b)) &&
          relatedOf(target).some((r) => ['PREQUEL', 'SEQUEL'].includes(String(r?.relationType || '').toUpperCase()) &&
            formatOf(r) === 'OVA' && (r?.titles || []).some((rt) => foldAlnum(rt).startsWith(headF654b)))) {
        titleOk = extrasMatched = true
        franchiseYearSpanOvaPack654 = true
      }
    }
  }
  // R188-2a: Short-film / duanpian ONA whose sole relation is a season-2+ serial PREQUEL, released under
  // `<PrequelTitleWithSeason> OVA` / `EPOVA<N>` (`Heaven Officials Blessing Season 2 OVA ...`).
  const preqSeasonOvaShort = !seadex && !isVideoFilePath(release) && prequelSeasonOvaShortFilmOnaMatch(release, target)
  if (preqSeasonOvaShort) {
    titleOk = extrasMatched = true
  }
  // R190-2a: 1-ep SPECIAL/OVA with a shared-franchise PARENT carrying a coded installment (`episode EX`) or
  // `Soushuuhen`/`Recap` marker, inside a multi-series franchise anthology `Pack <N>` naming franchise + code.
  const franAnthologyPackSpec = !titleOk && !seadex && !isVideoFilePath(release) && franchiseAnthologyPackSpecialMatch(release, target)
  if (franAnthologyPackSpec) {
    titleOk = extrasMatched = true
  }
  // R191-1b: Multi-ep extras ONA (`Extras`/`Specials`/`Fanwai`/`Omake`) whose sole PARENT is an ONA (`>= 6` eps),
  // inside a parent `S01` / `S01-S0N` season pack whose S01 run overflows contiguously to `parentEps + episodes`.
  const parentOnaS01OverflowPack = !titleOk && !seadex && !isVideoFilePath(release) && parentOnaS01OverflowPackMatch(release, target)
  if (parentOnaS01OverflowPack) {
    titleOk = extrasMatched = true
  }
  // R192-1a: Multi-ep SPECIAL (`episodes >= 2`, title carries `Specials`/`Omake`) whose sole PARENT is a
  // colon-subtitled OVA/TV (`<Head>: <Arc>`), inside a multi-arc parent anthology listing `<Head> (<Arc1>, <Arc2>, <Arc>)`.
  const parentArcAnthologySpec = !titleOk && !seadex && !isVideoFilePath(release) && parentArcAnthologySpecialsPackMatch(release, target)
  if (parentArcAnthologySpec) {
    titleOk = extrasMatched = true
  }
  // R192-2a: 1-ep SPECIAL whose SEQUEL (MOVIE/TV/OVA) shares an identical normalized literal title (so this special
  // is the prequel/prologue to that work), released as `<SharedBase> - Prologue`.
  const sameTitleSeqPrologue = !titleOk && !seadex && !isVideoFilePath(release) && sameTitleSequelPrologueSpecialMatch(release, target)
  if (sameTitleSeqPrologue) {
    titleOk = true
  }
  // R203-1: 1-ep Prologue SPECIAL (`<SequelTitle> - prologue`, zero rival SPECIAL relations, SEQUEL serial >= 6 eps)
  // inside a multi-season or BD/DVD/batch pack whose title literally names `<SequelTitle>`.
  const seqProloguePack = !titleOk && !seadex && !isVideoFilePath(release) && sequelTitlePrologueMultiSeasonPackMatch(release, target)
  if (seqProloguePack) {
    titleOk = extrasMatched = true
  }
  // R193-1a: Full-length 1-ep SPECIAL (`duration >= 18`) with `extrasParentSeasonHint = S >= 2` and verified
  // `parentSpecialSlot`, whose sole same-year PARENT ONA/TV (`episodes = P >= 6`) has zero same-or-later-year
  // rival extras, released as a single episode `<ParentStem> S<S> - <P+1>`.
  const parentOverflowSingleEpSpec = !titleOk && !seadex && !isVideoFilePath(release) && parentOverflowSingleEpisodeSpecialMatch(release, target)
  if (parentOverflowSingleEpSpec) {
    titleOk = extrasMatched = true
  }
  // R195-1a: 1-ep SPECIAL (`Special` in own title) whose sole same-year PREQUEL is a TV/TV_SHORT/ONA (`>= 6` eps,
  // zero rival SPECIAL/OVA/ONA relations), inside a franchise complete pack `<FranchiseHead> complete` where
  // `<FranchiseHead>` is a strict multi-word prefix of the prequel's title.
  const preqFranCompleteSpec = !titleOk && !seadex && !isVideoFilePath(release) && prequelFranchiseCompleteSpecialPackMatch(release, target)
  if (preqFranCompleteSpec) {
    titleOk = extrasMatched = true
  }
  // R195-2b: Main-line colon-subtitled feature MOVIE (`episodes === 1`, `duration >= 75`, sole long-running PARENT TV,
  // zero rival same-year MOVIE relations), inside an annual 1-to-1 numbered movie anthology pack
  // `<Franchise> Movies <A>-<B> (<Y1>-<Y2>)` where `B - A === Y2 - Y1 >= 4` and `Y1 <= target.year <= Y2`.
  const annualFranMovPack = !seadex && !isVideoFilePath(release) && annualFranchiseMovieCollectionPackMatch(release, target)
  if (annualFranMovPack) {
    titleOk = extrasMatched = true
  }
  // R342-6: Plural `<FranchiseHead> Movies` / `Films` collection pack for a 1-ep MOVIE whose own title and a related
  // work both start with `<FranchiseHead>` (`[DD] Touch Movies (WEB-DL 1080p)` -> verified exact movie file inside).
  const franPluralMovPack = !titleOk && !seadex && !isVideoFilePath(release) && franchisePluralMoviesPackMatch(release, target)
  if (franPluralMovPack) {
    titleOk = extrasMatched = true
  }
  // R196-3b: Multi-ep `Omake` SPECIAL (`episodes >= 2`, sole PARENT TV/TV_SHORT/OVA, zero rival SPECIAL relations),
  // inside a standalone exact-count `<ParentFullTitle> Omakes 1-<episodes>` pack.
  const parentOmakesRangePack = !titleOk && !seadex && !isVideoFilePath(release) && parentFullTitleOmakesRangePackMatch(release, target)
  if (parentOmakesRangePack) {
    titleOk = extrasMatched = true
  }
  // R202-1b: Multi-ep ONA (`episodes >= 2`, zero OVA/SPECIAL/MOVIE relations) released as an exact-count
  // `<OwnTitle> [ - <AltTitle>] OVA 1-<episodes>` batch (`Ano Hi no Kanojo-tachi - The Diary of Our Days OVA 1-8`).
  const onaOvaRangePack = !titleOk && !seadex && !isVideoFilePath(release) && onaExactCountOvaRangePackMatch(release, target)
  if (onaOvaRangePack) {
    titleOk = true
  }
  // R203-2a: Multi-ep companion ONA (`episodes >= 2`, sole PARENT serial/ONA >= 6 eps, distinctive own post-colon
  // subtitle absent from all related works) inside a `<ParentTitle>` `(Specials|OVA|Extras)` pack.
  const parentCompanionOnaPack = !titleOk && !seadex && !isVideoFilePath(release) && parentSerialCompanionOnaSpecialsPackMatch(release, target)
  if (parentCompanionOnaPack) {
    titleOk = extrasMatched = true
  }
  // R197-2b: 1-ep SPECIAL/OVA with a sole PARENT TV/TV_SHORT whose own title/synonym carries a distinctive
  // >=3-word >=18-char post-colon subtitle (`Rozen Maiden: S1 Detective Kunkun - Duell Walzer`), released as a
  // standalone extra file spelling that subtitle verbatim without repeating the parent title.
  const parentOmittedSubExtra = !titleOk && !seadex && parentOmittedDistinctSubtitleSingleExtraMatch(release, target)
  if (parentOmittedSubExtra) {
    titleOk = true
  }
  // R189-1a: Pre-TV 1-ep pilot OVA/SPECIAL (`year > 0`, sole relation is a strictly later `ALTERNATIVE` `TV`/`TV_SHORT`),
  // released as `<OwnTitle> ONA/OVA/Special ... <target.year>` (`[L59] Boukyaku Battery ONA Jump Festa 2020 ...`).
  if (!titleOk && !seadex && !isVideoFilePath(release) && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      Number(target?.year) > 1950 && relatedOf(target).length === 1 &&
      relatedOf(target)[0]?.relationType === 'ALTERNATIVE' && ['TV', 'TV_SHORT'].includes(formatOf(relatedOf(target)[0])) &&
      Number(relatedOf(target)[0]?.year) > Number(target.year)) {
    const tYear = Number(target.year)
    const clean = String(release || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
    const yrs = explicitTitleYears(clean)
    if (yrs.includes(tYear) && yrs.every((y) => y === tYear) && !releaseEpisodeSpan(clean, titles)) {
      const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
        .map((t) => String(t || '').trim()).filter((t) => foldAlnum(t).length >= 8)
      const headMatch = ownLits.some((lt) => {
        const esc = lt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
        return new RegExp(`^${esc}\\s+(?:[-–—]\\s*)?(?:ova|oad|oav|ona|special)\\b`, 'i').test(clean)
      })
      if (headMatch) titleOk = extrasMatched = true
    }
  }
  // R161-2: Extra whose own title differs from its serial PARENT prefix by a single singular/plural `-s` followed by
  // a distinguishing non-generic suffix (`Wake Up, Girls!` -> `Wake Up, Girl Zoo!`), when `rawTitle` folds identically
  // to `<ParentTitle> <OwnSuffix>` (`Wake Up, Girls ZOO!`).
  if (!titleOk && !seadex && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target))) {
    const wordsOf = (s) => String(s || '').normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
    const GENERIC_SFX = /^(?:specials?|ovas?|oads?|oavs?|onas?|extras?|bonus(?:es)?|shorts?|omake|recaps?|digests?|prologues?|epilogues?|pilots?|trailers?|pvs?|movies?|films?|seasons?|parts?|episodes?|batch|complete)$/i
    const rawFk = foldAlnum(rawTitle)
    if (rawFk.length >= 8) {
      const parentWordLists = relatedOf(target)
        .filter((r) => r?.relationType === 'PARENT' && serialFormat(r))
        .flatMap((r) => titlesOf(r))
        .map(wordsOf)
        .filter((w) => w.length >= 2)
      outerPlural: for (const tt of titles) {
        const tWords = wordsOf(tt)
        for (const pWords of parentWordLists) {
          if (tWords.length <= pWords.length) continue
          let diffs = 0
          let ok = true
          for (let i = 0; i < pWords.length; i++) {
            const pw = pWords[i], tw = tWords[i]
            if (pw === tw) continue
            if (pw.length >= 3 && tw.length >= 3 && (pw + 's' === tw || tw + 's' === pw)) { diffs++; continue }
            ok = false; break
          }
          if (!ok || diffs !== 1) continue
          const sfx = tWords.slice(pWords.length)
          if (!sfx.some((w) => w.length >= 3 && !GENERIC_SFX.test(w) && !pWords.includes(w))) continue
          if (rawFk === foldAlnum([...pWords, ...sfx].join(''))) {
            titleOk = true
            break outerPlural
          }
        }
      }
    }
  }
  // R169-1: Multi-ep extra whose sole relation is a serial PARENT (zero other relations, zero rival aliasOwners)
  // and whose literal title extends the parent's >=2-word title by >=2 distinctive non-generic alpha suffix words
  // (`Soul Eater Late Show`), when the release title starts with those exact parent words followed by the exact suffix
  // words in order with 1 non-structural English modifier word inserted strictly between two suffix words
  // (`Soul Eater - Late Night Show - 01`).
  if (!titleOk && !seadex && inspectionEra().extraFileProof && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && relatedOf(target).length === 1 &&
      relatedOf(target)[0]?.relationType === 'PARENT' && serialFormat(relatedOf(target)[0]) &&
      !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) {
    const wordsOf = (s) => String(s || '').normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
    const GENERIC_SFX = /^(?:specials?|ovas?|oads?|oavs?|onas?|extras?|bonus(?:es)?|shorts?|omake|recaps?|digests?|prologues?|epilogues?|pilots?|trailers?|pvs?|movies?|films?|seasons?|parts?|episodes?|batch|complete)$/i
    const EXCL_MID = /^(?:not|no|non|season|part|cour|vol|volume|movie|film|ova|oad|oav|ona|special|specials|recap|summary|digest|prologue|epilogue|extra|extras|bonus|ncop|nced|pv|cm|trailer|preview|abridged|parody|fandub|dub|raw|sub|subs|ii|iii|iv|vi|vii|viii|ix|2nd|3rd|4th|final|next|new|shin|kai|zero|ex)$/i
    const rawWords = wordsOf(rawTitle)
    const parentWordLists = titlesOf(relatedOf(target)[0]).map(wordsOf).filter((w) => w.length >= 2)
    outerInterp: for (const tt of titles) {
      const tWords = wordsOf(tt)
      for (const pWords of parentWordLists) {
        if (tWords.length < pWords.length + 2) continue
        if (!pWords.every((pw, i) => tWords[i] === pw)) continue
        const sfx = tWords.slice(pWords.length)
        if (sfx.length < 2 || sfx.join('').length < 8) continue
        if (sfx.some((w) => !/^[a-z]{3,}$/.test(w) || GENERIC_SFX.test(w))) continue
        if (rawWords.length !== pWords.length + sfx.length + 1) continue
        if (!pWords.every((pw, i) => rawWords[i] === pw)) continue
        const rSfx = rawWords.slice(pWords.length)
        for (let gap = 1; gap < sfx.length; gap++) {
          const mid = rSfx[gap]
          if (!/^[a-z]{3,}$/.test(mid) || EXCL_MID.test(mid)) continue
          const joined = [...rSfx.slice(0, gap), ...rSfx.slice(gap + 1)]
          if (joined.length === sfx.length && joined.every((w, i) => w === sfx[i])) {
            titleOk = true
            break outerInterp
          }
        }
      }
    }
  }
  // R258-1a: Under extraFileProof, a 1-ep OVA/SPECIAL with a direct PARENT serial (>= 6 eps) holding a sole same-year
  // extra partner (`R208-2` paired-OVA bundle shape: `<ParentHead> <Tok1> (and|&|+) <Tok2> OVAs/Specials`) matches when
  // `<ParentHead>` matches a parent head (>= 5 alnum) and exactly one of `<Tok1>`/`<Tok2>` is a distinctive non-parent
  // word in the target's own titles (so the 2nd-listed partner `Natsu` in `Negima Haru and Natsu OVAS` is not dropped as
  // `no_match` before `R208-2`'s double-locked file verification).
  if (!titleOk && !seadex && inspectionEra().extraFileProof && ['OVA', 'SPECIAL'].includes(formatOf(target)) &&
      Number(target?.episodes) === 1 && Number(target?.year) > 0) {
    const candClean = String(fileName || rawTitle || '').replace(/^[\s_]*(?:\[[^\]]*\][\s_]*)+/, '').replace(/[_.]/g, ' ').trim()
    const pm = /^(.*?)\b([A-Za-z]{3,})\s+(?:and|&|\+)\s+([A-Za-z]{3,})\s+(?:ovas?|oads?|oavs?|specials?)(?=$|[\s[\]().,\-–—])/i.exec(candClean)
    const PAIR_STOP = new Set(['the', 'and', 'ova', 'ovas', 'oad', 'oads', 'oav', 'oavs', 'special', 'specials', 'extra', 'extras', 'part', 'parts', 'vol', 'volume', 'episode', 'episodes', 'movie', 'movies', 'film', 'films', 'complete', 'batch', 'uncensored', 'dub', 'sub'])
    if (pm) {
      const tok1 = foldAlnum(pm[2])
      const tok2 = foldAlnum(pm[3])
      const headFold = foldAlnum(pm[1])
      if (tok1.length >= 3 && tok2.length >= 3 && tok1 !== tok2 && !PAIR_STOP.has(tok1) && !PAIR_STOP.has(tok2) && headFold.length >= 5) {
        const targetId = Number(target?.anilistId)
        const targetYear = Number(target.year)
        const parSerials = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && serialFormat(r) && Number(r?.episodes) >= 6)
        const wordsOf = (s) => String(s || '').normalize('NFKC').toLowerCase().match(/[a-z]{3,}/g) || []
        for (const par of parSerials) {
          const parTitles = titlesOf(par)
          const parHeads = [...new Set(parTitles.flatMap((t) => [t, String(t || '').split(/\s*[:：]\s*/)[0]]).map(foldAlnum).filter((f) => f.length >= 5))]
          if (!parHeads.some((ph) => headFold === ph || headFold.endsWith(ph))) continue
          const sameYearPartners = (par.extras || []).filter((ex) => Number(ex?.id) !== targetId && Number(ex?.year) === targetYear && Number(ex?.premiered) >= 19000101)
          if (sameYearPartners.length !== 1) continue
          const parWordSet = new Set(parTitles.flatMap((t) => wordsOf(t).map(foldAlnum)))
          const ownWordSet = new Set(titles.flatMap((t) => wordsOf(t).map(foldAlnum)).filter((w) => w.length >= 3 && !parWordSet.has(w)))
          const has1 = ownWordSet.has(tok1)
          const has2 = ownWordSet.has(tok2)
          if (has1 !== has2) {
            titleOk = true
            break
          }
        }
      }
    }
  }
  // R336-1: Unique pre-colon head of a colon-subtitled target (`AIKa R-16` from `AIKa R-16: VIRGIN MISSION`)
  // when `rawTitle` matches that exact head (`>= 6` alnum, `>= 2` tokens) and no related work or rival
  // aliasOwner shares that head (so manifest inspection verifies the exact episode run).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof && !isVideoFilePath(release)) {
    const rawFk = foldAlnum(rawTitle)
    const rawWords = String(rawTitle || '').normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
    if (rawFk.length >= 6 && rawWords.length >= 2) {
      const targetId = Number(target?.anilistId)
      const rivalFolds = [
        ...relatedOf(target).flatMap((r) => titlesOf(r)),
        ...(target?.aliasOwners || []).filter((o) => Number(o?.id) !== targetId).map((o) => String(o?.key || '').split('|')[0])
      ].map(foldAlnum).filter((k) => k.length >= 4)
      if (!rivalFolds.some((rk) => rk.includes(rawFk))) {
        const hitHead = titles.some((tt) => {
          const cm = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(tt || '').trim())
          if (!cm) return false
          const hWords = cm[1].normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
          return hWords.length >= 2 && foldAlnum(cm[1]) === rawFk
        })
        if (hitHead) titleOk = true
      }
    }
  }
  // R336-4: Dual-group bundled `[GroupA] <OwnTitle> - [GroupB] <DirectSequelTitle>` pack passes to manifest inspection.
  if (!titleOk && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) && Number(target?.episodes) >= 2) {
    const dm = /^\s*\[[^\]]+\]\s*(.+?)\s*(?:[-–—+&/|])\s*\[[^\]]+\]\s*(.+?)\s*$/.exec(String(release || '').trim())
    if (dm) {
      const leftFk = foldAlnum(dm[1].replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, ''))
      const rightFk = foldAlnum(dm[2].replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, ''))
      if (leftFk.length >= 8 && rightFk.length >= 8 && leftFk !== rightFk &&
          titles.some((tt) => foldAlnum(tt) === leftFk) &&
          relatedOf(target).some((r) => r?.relationType === 'SEQUEL' && Number(r?.episodes) >= 2 && titlesOf(r).some((st) => foldAlnum(st) === rightFk))) {
        titleOk = true
      }
    }
  }
  // R339-1 / R342-5: Franchise collection/batch headline (`Himitsukessha Taka no Tsume Complete Series Collection (..., Countdown)`,
  // `Cardfight!! Vanguard (Original Series Collection) | Asia Circuit | Link Joker | Legion Mate | ...`)
  // carrying `<FranchisePrefix>` (`>= 10` alnum) AND explicitly naming the target's distinguishing word (`>= 5` chars) or
  // multi-word distinguishing arc/subtitle tail (`>= 6` alnum) passes to manifest inspection so the verifier proves the exact subfolder & episode file.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      /\b(?:complete|collection|batch)\b/i.test(String(release || ''))) {
    const rawFk = foldAlnum(rawTitle)
    const relNorm = String(release || '').normalize('NFKC').toLowerCase()
    const relWords = new Set(relNorm.match(/[a-z]{5,}/g) || [])
    const STOP_COLL = /^(?:series|season|seasons|movie|movies|special|specials|complete|collection|batch|anime|edition|version|part|parts|chapter|story|stories|world|chronicles)$/i
    if (rawFk.length >= 10 && relWords.size) {
      const hitColl = titles.some((tt) => {
        const ts = String(tt || '').trim()
        const m = /^(.+?)\s+([A-Za-z]{5,})\s*$/.exec(ts)
        if (m && !STOP_COLL.test(m[2])) {
          const prefFk = foldAlnum(m[1])
          const tailW = m[2].toLowerCase()
          if (prefFk.length >= 10 && rawFk.startsWith(prefFk) && relWords.has(tailW)) return true
        }
        // R342-5: Colon/dash-separated multi-word distinguishing arc/subtitle (`Cardfight!! Vanguard: Legion Mate-hen`).
        const cm = /^(.+?)\s*(?:[:：]|\s[-–—]\s)\s*(.+)$/.exec(ts)
        if (cm) {
          const prefFk = foldAlnum(cm[1])
          const subClean = cm[2].replace(/[-\s]*hen\s*$/i, '').trim()
          const subWords = subClean.normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
          const nonStop = subWords.filter((w) => w.length >= 3 && !STOP_COLL.test(w))
          if (prefFk.length >= 10 && rawFk.startsWith(prefFk) && foldAlnum(subClean).length >= 6 && nonStop.length >= 1) {
            const phraseRe = new RegExp(`(?:^|[^a-z0-9])${subWords.join('[^a-z0-9]+')}(?![a-z0-9])`, 'i')
            if (phraseRe.test(relNorm)) return true
          }
        }
        return false
      })
      if (hitColl) titleOk = true
    }
  }
  // R339-4: Standalone zero-anime-relation `TV`/`TV_SHORT`/`ONA` (`>= 14`-alnum, `>= 3`-word own literal title)
  // whose release adds an adapted VN/LN/manga subtitle (`Nil Admirari no Tenbin - Teito Genwaku Kitan - 01 ~ 12`).
  if (!titleOk && !seadex && !titleVetoed && ['TV', 'TV_SHORT', 'ONA'].includes(String(target?.format || '').toUpperCase()) &&
      !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(String(r?.format || '').toUpperCase())) &&
      !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) {
    const sm = /^(.+?)\s*(?:[-–—]|[:：])\s+(.+)$/.exec(String(rawTitle || '').trim())
    if (sm) {
      const leftFk = foldAlnum(sm[1])
      const leftWords = String(sm[1]).normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
      const right = String(sm[2]).trim()
      if (leftFk.length >= 14 && leftWords.length >= 3 && foldAlnum(right).length >= 6 && !/\d/.test(right) &&
          !/\b(?:season|part|cour|ova|oad|oav|ona|specials?|movie|film|recap|digest|mini|chibi|omake|extras?|bonus|pv|cm|preview|trailer|prologue|abridged|parody|dub|ii|iii|iv)\b/i.test(right) &&
          titles.some((tt) => foldAlnum(tt) === leftFk)) {
        titleOk = true
      }
    }
  }
  // R340-3 + R341-1: Split-cour `S01P1-P2` / `S01 Part 1-2` or plain `S01 [BATCH]` combined continuous Season 1 pack
  // naming the sole direct same-format prequel (`[Gecko] YouTuNya S01P1-P2`, `[Gecko] Muzik Tiger In the Forest - S01 [BATCH]`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['TV', 'TV_SHORT', 'ONA'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) >= 2 &&
      (/\bS0*1\s*(?:P1\s*[-–—+&]\s*P2|Part\s*1\s*[-–—+&]\s*(?:Part\s*|P)?2)\b/i.test(String(release || '')) ||
       (/\bS0*1\b/i.test(String(release || '')) && !/\bS0*1E\d/i.test(String(release || '')) && /\b(?:batch|complete)\b/i.test(String(release || ''))))) {
    const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target) && Number(r?.episodes) >= 2)
    if (preqs.length === 1) {
      const preqFolds = titlesOf(preqs[0]).map(foldAlnum).filter((k) => k.length >= 6)
      const relFk = foldAlnum(release)
      if (preqFolds.some((pk) => relFk.includes(pk))) titleOk = true
    }
  }
  // R340-4: Two-work crossover/sequel `&`/`+` bundle explicitly naming both own 1-ep literal title (`>= 12` alnum)
  // and direct 1-ep SEQUEL/PREQUEL literal title (`>= 12` alnum) passes to manifest inspection.
  if (!titleOk && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['SPECIAL', 'OVA', 'MOVIE'].includes(String(target?.format || '').toUpperCase()) && Number(target?.episodes) === 1 &&
      /\s[&+]\s/.test(String(release || ''))) {
    const relFk = foldAlnum(release)
    const ownHit = titles.some((tt) => { const fk = foldAlnum(tt); return fk.length >= 12 && relFk.includes(fk) })
    const partnerHit = relatedOf(target).some((r) => ['SEQUEL', 'PREQUEL'].includes(r?.relationType) && Number(r?.episodes) === 1 &&
      titlesOf(r).some((st) => { const sfk = foldAlnum(st); return sfk.length >= 12 && relFk.includes(sfk) && !titles.some((tt) => foldAlnum(tt) === sfk) }))
    if (ownHit && partnerHit) titleOk = true
  }
  // R348-3: Native-leading bilingual classic/DVD-box pack (`ハゼドン (1972~1973) (640x480 WMV9) Hazedon`)
  // whose parsed title is an exact `>= 3`-char native title of target AND release also states a Latin title + exact premiere year.
  if (!titleOk && !seadex && inspectionEra().extraFileProof && !isVideoFilePath(release)) {
    const rawTrim = String(rawTitle || '').trim()
    const y = Number(target?.year)
    const natives = (target?.nativeTitles || []).map((n) => String(n || '').trim()).filter((n) => n.length >= 3 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(n))
    if (y >= 1950 && natives.includes(rawTrim) && new RegExp(`(?<!\\d)${y}(?!\\d)`).test(String(release || ''))) {
      const relFk = foldAlnum(release)
      if (titles.some((tt) => { const fk = foldAlnum(tt); return fk.length >= 6 && relFk.includes(fk) })) titleOk = true
    }
  }
  // R413-4: Standalone 1-ep `OVA`/`SPECIAL`/`ONA` (zero non-CHARACTER relations, no competing aliasOwner sharing the colon-head)
  // whose non-video bundle names exact `>= 10`-alnum `>= 2`-word colon-head + own kind (`[LonelyChaser] Scramble Wars OVA + Special`):
  // pass to manifest inspection so the exact full-titled video file verifies identity.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
      !relatedOf(target).some((r) => r?.relationType && r.relationType !== 'CHARACTER')) {
    const fmt = formatOf(target)
    const ownKindRe = fmt === 'OVA' ? /\b(?:ovas?|oads?|oavs?)\b/i : fmt === 'SPECIAL' ? /\b(?:specials?|sps?)\b/i : /\bonas?\b/i
    const rawTrim413 = String(rawTitle || '').trim()
    const strippedKind413 = rawTrim413
      .replace(/\s+(?:(?:OVAs?|OADs?|OAVs?|ONAs?|Specials?|SPs?|Extras?|Bonus)\s*(?:[+&]\s*(?:OVAs?|OADs?|OAVs?|ONAs?|Specials?|SPs?|Extras?|Bonus)\s*)*)$/i, '')
      .trim()
    const headFk413 = foldAlnum(strippedKind413)
    const headWords413 = strippedKind413.toLowerCase().match(/[a-z0-9]+/g) || []
    if (ownKindRe.test(rawTrim413) && strippedKind413 !== rawTrim413 && headFk413.length >= 10 && headWords413.length >= 2) {
      const tid413 = Number(target?.anilistId)
      const rivalOwnsHead = (target?.aliasOwners || []).some((o) => Number(o?.id) !== tid413 && String(o?.key || '').split('|')[0] === headFk413)
      if (!rivalOwnsHead) {
        const hasColonHead = ownTitleList(target).some((lt) => {
          const cm = /^([^:：]+)[:：]\s*\S/.exec(String(lt || '').trim())
          return Boolean(cm && foldAlnum(cm[1]) === headFk413)
        })
        if (hasColonHead) titleOk = true
      }
    }
  }
  // R414-2: Standalone `ONA`/`TV_SHORT`/`TV` (`episodes >= 2`, zero non-CHARACTER/non-MUSIC relations, zero competing aliasOwners)
  // whose non-video batch prefixes a studio/brand colon `<Brand>: <OwnTitle>` (`[TardS] Hololive: Umisea 1-4 + MV`)
  // alongside exact `1..episodes` span: pass to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof && !isVideoFilePath(release) &&
      ['ONA', 'TV_SHORT', 'TV'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      !relatedOf(target).some((r) => r?.relationType && !['CHARACTER', 'MUSIC'].includes(r.relationType) && formatOf(r) !== 'MUSIC') &&
      !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) {
    const bm414 = /^[^:：]{2,30}[:：]\s*(.+)$/.exec(String(rawTitle || '').trim())
    const span414 = releaseEpisodeSpan(release, titles)
    if (bm414 && span414 && span414.lo === 1 && span414.hi === Number(target.episodes)) {
      const postFk = foldAlnum(bm414[1])
      if (postFk.length >= 6 && ownTitleList(target).some((lt) => foldAlnum(lt) === postFk)) {
        titleOk = true
      }
    }
  }
  // R414-3: Colon-subtitled Season-N sequel (`TV`/`TV_SHORT`/`ONA`, `N >= 2`, sole direct same-format PREQUEL sharing the
  // exact `>= 10`-alnum colon-head `<Head>: <Sub1>` vs `<Head>: <Sub2>`) released as `<Head> S<N> - <ep>`
  // (`[NanakoRaws] Sai-Kyo-Oh! Zukan S2 - 02.mkv`): pass when stated season equals `targetInstallment(target)`.
  let sharedColonHeadSequelSeason414 = false
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target))) {
    const preqs414 = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target))
    const wantS414 = Number(targetInstallment(target)) ||
      (preqs414.length === 1 && !/\b(?:2|3|4|ii|iii|iv|s2|s3|season\s*[2-9])\b/i.test(titlesOf(preqs414[0]).join(' ')) ? 2 : 0)
    const tid414 = Number(target?.anilistId)
    if (wantS414 >= 2 && preqs414.length === 1 && statedSeasonToken === wantS414 &&
        !(target?.aliasOwners || []).some((o) => Number(o?.id) !== tid414 && Number(String(o?.key || '').split('|')[1]) === wantS414)) {
      const strippedS414 = String(rawTitle || '').trim()
        .replace(/\s*(?:S0*\d{1,2}|Season\s*0*\d{1,2}|\d{1,2}(?:st|nd|rd|th)\s+Season)\s*$/i, '')
        .trim()
      const headFk414 = foldAlnum(strippedS414)
      if (headFk414.length >= 10 && strippedS414 !== String(rawTitle || '').trim()) {
        const ownColonMatch = ownTitleList(target).some((lt) => {
          const cm = /^([^:：]+)[:：]\s*\S/.exec(String(lt || '').trim())
          return Boolean(cm && foldAlnum(cm[1]) === headFk414)
        })
        const preqColonMatch = titlesOf(preqs414[0]).some((pt) => {
          const cm = /^([^:：]+)[:：]\s*\S/.exec(String(pt || '').trim())
          return Boolean(cm && foldAlnum(cm[1]) === headFk414)
        })
        if (ownColonMatch && preqColonMatch) {
          titleOk = true
          sharedColonHeadSequelSeason414 = true
        }
      }
    }
  }
  // R420-4: Multi-ep SPECIAL whose own title carries `Omake` (`Tenshi no Shippo Omake`) bundled inside a
  // parent TV/TV_SHORT/ONA pack explicitly advertising `+ Omake` (`[Exiled-Destiny] Angel Tales (Dual Audio) + Omake`).
  let parentPlusOmake420 = false
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) >= 2 &&
      ownTitleList(target).some((t) => /\bomake\b/i.test(String(t || ''))) &&
      /(?:\+|&|\band\b|\bwith\b)\s*omake\b/i.test(String(release || ''))) {
    const parents420 = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
    const relFold420 = foldAlnum(String(release || ''))
    if (parents420.some((p) => titlesOf(p).some((pt) => { const fk = foldAlnum(pt); return fk.length >= 8 && relFold420.includes(fk) }))) {
      titleOk = true
      parentPlusOmake420 = true
    }
  }
  // R476-1: Multi-ep `<Stem> Omake` SPECIAL (`episodes >= 4`) with a `PARENT` whose title opens with `<Stem>`,
  // bundled inside a non-video `<Stem> - (The) Complete Series (BD/DVD)` pack (`[DmonHiro] Blue Seed - The Complete Series (BD remux 480i)`):
  // leave proof to dedicated `Omake` subfolder bijection in manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) >= 4 &&
      !isVideoFilePath(release) &&
      /\b(?:complete(?:\s+series)?|collection|bd-?box)\b/i.test(String(release || '')) &&
      /\b(?:bd|bdrip|blu-?ray|dvd|dvdrip|remux)\b/i.test(String(release || '')) &&
      !/\b(?:season\s*[2-9]|s0*[2-9])\b/i.test(String(release || ''))) {
    const relFold476 = foldAlnum(String(release || ''))
    const omakeStems476 = ownTitleList(target)
      .map((t) => /^(.+?)\s+omake$/i.exec(String(t || '').trim()))
      .filter(Boolean)
      .map((m) => foldAlnum(m[1]))
      .filter((fk) => fk.length >= 6)
    const parents476 = relatedOf(target).filter((r) => r?.relationType === 'PARENT')
    if (omakeStems476.some((sf) => relFold476.includes(sf) &&
        parents476.some((p) => titlesOf(p).some((pt) => foldAlnum(pt).startsWith(sf))))) {
      titleOk = true
    }
  }
  // R478-3: Multi-ep `<ParentTitle>: Side Story` / `Gaiden` ONA/SPECIAL/OVA (`episodes >= 2`) with a direct serial
  // `PARENT` whose folded title equals `<ParentTitle>` (`>=10` alnum), bundled inside a non-video `<ParentTitle>`
  // `(Batch|Complete|BD-Box|Collection)` pack (`[Seigyoku] Cap Kakumei Bottleman DX (Batch)`): leave proof to
  // dedicated own-titled subfolder bijection in manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      !isVideoFilePath(release) &&
      /\b(?:batch|complete(?:\s+series)?|collection|bd-?box)\b/i.test(String(release || '')) &&
      !/\b(?:season\s*[2-9]|s0*[2-9])\b/i.test(String(release || ''))) {
    const relFold478 = foldAlnum(String(release || ''))
    const sideStems478 = ownTitleList(target)
      .map((t) => /^(.+?)(?:\s*[:：\-–—]\s*|\s+)(?:side\s*story|gaiden)$/i.exec(String(t || '').trim()))
      .filter(Boolean)
      .map((m) => foldAlnum(m[1]))
      .filter((fk) => fk.length >= 10)
    const parents478 = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
    if (sideStems478.some((sf) => relFold478.includes(sf) &&
        parents478.some((p) => titlesOf(p).some((pt) => foldAlnum(pt) === sf)))) {
      titleOk = true
    }
  }
  // R511-1: 1-ep sequel (`ONA`/`OVA`/`SPECIAL`/`MOVIE`) whose own title starts with `<SharedHead> 2` (`>=10` alnum)
  // and which has a direct 1-ep `PREQUEL` whose title starts with `<SharedHead>`, inside a non-video combined pack
  // declaring `<SharedHead> 1+2` / `1-2` / `1 & 2` (`[Anime-Releases] Ryuukyuu Timeline 1+2 [raw+hardsubbed]`):
  // leave strict per-file proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
      !isVideoFilePath(release)) {
    const relStr511 = String(release || '')
    const comb511 = /(?:^|[^0-9])0*1\s*(?:\+|[-–—~]|&|and)\s*0*2(?=$|[^0-9])/i.test(relStr511)
    if (comb511) {
      const relFold511 = foldAlnum(relStr511)
      const seqHeads511 = ownTitleList(target)
        .map((t) => /^(.+?)\s+2(?:\s*[:：\-–—]|\s*$)/.exec(String(t || '').trim()))
        .filter(Boolean)
        .map((m) => foldAlnum(m[1]))
        .filter((fk) => fk.length >= 10)
      const preqs511 = relatedOf(target).filter((r) =>
        r?.relationType === 'PREQUEL' && ['ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(formatOf(r)) && Number(r?.episodes) === 1)
      if (seqHeads511.some((hf) => relFold511.includes(hf) &&
          preqs511.some((p) => titlesOf(p).some((pt) => {
            const pm = /^(.+?)(?:\s*[:：\-–—]|\s*$)/.exec(String(pt || '').trim())
            return pm && foldAlnum(pm[1]) === hf
          })))) {
        titleOk = true
      }
    }
  }
  // R512-1: Single inline word-level slash-gloss (`The Idolm@ster/Idolmaster SideM: PASSION of the PASSION`)
  // where expanding `wordA/wordB` to either branch yields an exact `>=14`-alnum own literal title match:
  // leave strict per-file proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL', 'ONA', 'MOVIE'].includes(formatOf(target)) && Number(target?.episodes) === 1) {
    const rawRel512 = String(release || '')
    const slashWord512 = /([A-Za-z0-9@'-]{3,})\/([A-Za-z0-9@'-]{3,})/.exec(rawRel512)
    if (slashWord512) {
      const altA = foldAlnum(rawRel512.replace(slashWord512[0], slashWord512[1]))
      const altB = foldAlnum(rawRel512.replace(slashWord512[0], slashWord512[2]))
      const ownFolds512 = ownTitleList(target).map(foldAlnum).filter((f) => f.length >= 14)
      if (ownFolds512.some((f) => altA.includes(f) || altB.includes(f))) {
        titleOk = true
      }
    }
  }
  // R512-2: 1-ep `OVA`/`SPECIAL` whose own title designates `<PrequelTitle> Gaiden` (`>=10`-alnum head) with a sole
  // direct multi-ep serial `PREQUEL`/`PARENT` (`episodes >= 6`, zero competing non-earlier extras), bundled inside a
  // non-video pack naming `<PrequelTitle>` (`[DmonHiro] Kishin Douji Zenki (DVD Remux)`): leave proof to dedicated
  // `Gaiden` subfolder verification in manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
      !isVideoFilePath(release)) {
    const gaidenHeads512 = ownTitleList(target)
      .map((t) => /^(.+?)\s+gaiden(?:\s*[:：\-–—]|\s*$)/i.exec(String(t || '').trim()))
      .filter(Boolean)
      .map((m) => foldAlnum(m[1]))
      .filter((fk) => fk.length >= 10)
    if (gaidenHeads512.length) {
      const tid512 = Number(target?.anilistId)
      const preqs512 = relatedOf(target).filter((r) =>
        ['PREQUEL', 'PARENT'].includes(r?.relationType) &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 6 &&
        !(Array.isArray(r.extras) && r.extras.some((e) => Number(e?.id) !== tid512 && !(Number(r?.premiered) > 0 && Number(e?.premiered) > 0 && Number(e.premiered) < Number(r.premiered)))))
      const relFold512 = foldAlnum(String(release || ''))
      if (preqs512.length === 1 && gaidenHeads512.some((hf) => relFold512.includes(hf) &&
          titlesOf(preqs512[0]).some((pt) => foldAlnum(pt) === hf))) {
        titleOk = true
      }
    }
  }
  // R513-3: 1-ep `SPECIAL`/`OVA` whose sole direct multi-ep `PREQUEL`/`PARENT` (`ONA`/`TV`/`TV_SHORT`, `episodes >= 6`,
  // zero competing non-earlier extras) has title `<Head>: <Sub>` / `<Head> Mini Anime` (`>=10`-alnum head), inside a
  // non-video pack naming `<Head>` + `SP`/`Special`/`Specials` (`[kmplx] Talentless Nana｜Munou na Nana｜S01, SP｜...`):
  // leave strict per-subfolder `1..(N+1)` bijection proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
      !isVideoFilePath(release) && /\b(?:sp|specials?|extras?)\b/i.test(String(release || ''))) {
    const tid513 = Number(target?.anilistId)
    const preqs513 = relatedOf(target).filter((r) =>
      ['PREQUEL', 'PARENT'].includes(r?.relationType) &&
      ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 6 &&
      !(Array.isArray(r.extras) && r.extras.some((e) => Number(e?.id) !== tid513 && !(Number(r?.premiered) > 0 && Number(e?.premiered) > 0 && Number(e.premiered) < Number(r.premiered)))))
    if (preqs513.length === 1) {
      const relFold513 = foldAlnum(String(release || ''))
      const preqHeads513 = titlesOf(preqs513[0])
        .map((pt) => /^(.+?)(?:\s*[:：\-–—]\s*|\s+mini\s+anime\b)/i.exec(String(pt || '').trim()))
        .filter(Boolean)
        .map((m) => foldAlnum(m[1]))
        .filter((fk) => fk.length >= 10)
      if (preqHeads513.some((hf) => relFold513.includes(hf))) {
        titleOk = true
      }
    }
  }
  // R514-2: 1-ep `MOVIE`/`OVA`/`SPECIAL` whose own title `<ParentTitle>[ Movie| OVA| Special]: <Subtitle>` carries a
  // Japanese honorific (`-kun`/`-chan`/`-san`/`-sama`) in `<Subtitle>` (`Please Save My Earth Movie: From Alice to Rin-kun`),
  // where stripping the honorific yields a unique `>=12`-alnum `>=2`-word subtitle that appears alongside `<ParentTitle>`
  // in the release title (`Please Save My Earth - From Alice to Rin & Music Image Video`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['MOVIE', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1) {
    const relFold514 = foldAlnum(String(release || ''))
    const relAllFolds514 = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
    const tid514 = Number(target?.anilistId)
    const rivalKeys514 = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid514).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean)
    for (const lt of ownTitleList(target)) {
      const m514 = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
      if (!m514 || !/-(?:kun|chan|san|sama)\b/i.test(m514[2])) continue
      const headClean = foldAlnum(m514[1].replace(/\s+(?:movie|ova|special|film)\s*$/i, '').trim())
      const subCleanStr = m514[2].replace(/-(?:kun|chan|san|sama)\b/gi, '').replace(/\s+/g, ' ').trim()
      const subClean = foldAlnum(subCleanStr)
      if (headClean.length >= 10 && subClean.length >= 12 && subCleanStr.split(/\s+/).filter(Boolean).length >= 2 &&
          !relAllFolds514.some((rf) => rf.includes(subClean)) && !rivalKeys514.some((rk) => rk.includes(subClean)) &&
          relFold514.includes(headClean) && relFold514.includes(subClean)) {
        titleOk = true
        break
      }
    }
  }
  // R514-3: 1-ep `ONA`/`SPECIAL` titled `<Nth> Anniversary Short Animation: <FranchiseHead> ...` whose `PARENT`
  // relations share `<FranchiseHead>` (`>=10` alnum, `>=2` words), matching `<FranchiseHead> <Nth> Anniversary Short Anim(e|ation)`
  // (`[ShomenToppa] Battle Spirits 15th Anniversary Short Anime`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1) {
    const relNorm514 = String(release || '').replace(/[._]/g, ' ')
    const relFold514 = foldAlnum(relNorm514)
    if (/\bshort\s+anim(?:e|ation)\b/i.test(relNorm514)) {
      const parents514 = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)))
      const parentHeads514 = [...new Set(parents514.flatMap((r) => titlesOf(r))
        .map((t) => /^([^:：]+?)\s*[:：]/.exec(String(t || '').trim())?.[1] || '')
        .filter((h) => h.split(/\s+/).filter(Boolean).length >= 2 && foldAlnum(h).length >= 10)
        .map(foldAlnum))]
      for (const lt of ownTitleList(target)) {
        const am514 = /^(\d{1,2}(?:st|nd|rd|th))\s+anniversary\s+short\s+anim(?:ation|e)\s*[:：]\s*(.+)$/i.exec(String(lt || '').trim())
        if (!am514) continue
        const ord514 = am514[1].toLowerCase()
        const tailFold514 = foldAlnum(am514[2])
        if (new RegExp(`\\b${ord514}\\s+anniversary\\b`, 'i').test(relNorm514) &&
            parentHeads514.some((ph) => tailFold514.startsWith(ph) && relFold514.includes(ph))) {
          titleOk = true
          break
        }
      }
    }
  }
  // R517-1: Multi-ep `ONA`/`OVA`/`SPECIAL` (`episodes >= 2`) with a direct `SEQUEL` multi-ep `TV` series
  // (`episodes >= 12`) sharing a `>=10`-alnum colon/title head (`Inazuma Eleven`), bundled as extras inside a
  // non-video batch pack of that direct `SEQUEL` TV (`[Rose02] Inazuma Eleven Ares no Tenbin 01-26 ...`): leave
  // strict `Extra/` subfolder exact `1..target.episodes` own-title run proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
      !isVideoFilePath(release)) {
    const relFold517 = foldAlnum(String(release || ''))
    const ownHeads517 = [...new Set(ownTitleList(target)
      .map((t) => /^([^:：]+?)\s*[:：]/.exec(String(t || '').trim())?.[1] || '')
      .map(foldAlnum).filter((h) => h.length >= 10))]
    if (ownHeads517.length) {
      const seqTvs517 = relatedOf(target).filter((r) =>
        r?.relationType === 'SEQUEL' && formatOf(r) === 'TV' && Number(r?.episodes) >= 12)
      const matchedSeq517 = seqTvs517.some((seq) => {
        const sc = Number(seq.episodes)
        const hasSpan = new RegExp(`(?:^|[^0-9])0*1\\s*[-–—~]\\s*0*${sc}(?=$|[^0-9])`).test(String(release || '')) ||
          /\b(?:batch|complete|bdrip|bd|box|s0*1)\b/i.test(String(release || ''))
        if (!hasSpan) return false
        return titlesOf(seq).some((st) => {
          const sf = foldAlnum(st)
          return sf.length >= 14 && ownHeads517.some((oh) => sf.startsWith(oh)) && relFold517.includes(sf)
        })
      })
      if (matchedSeq517) titleOk = true
    }
  }
  // R517-3: 1-ep `MOVIE` with a multi-ep `PARENT` TV series (`episodes >= 12`) inside a non-video pack whose
  // stripped base title (`>=12` alnum, e.g. `Kinnikuman II Sei`) is a word-boundary leading prefix of the target's
  // own literal title (`Kinnikuman II Sei Muscle: ...`) AND shares a `>=10`-alnum leading prefix with a `PARENT`
  // title (`Kinnikuman II`): leave exact full-title proof inside a `Movies` subfolder to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && !isVideoFilePath(release)) {
    const parents517 = relatedOf(target).filter((r) => r?.relationType === 'PARENT' &&
      ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 12)
    if (parents517.length) {
      const base517 = String(release || '').replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
      const baseNorm517 = base517.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      const baseFold517 = foldAlnum(base517)
      if (baseFold517.length >= 12 && baseNorm517.split(/\s+/).filter(Boolean).length >= 2) {
        const parentFolds517 = parents517.flatMap((p) => titlesOf(p)).map(foldAlnum).filter((f) => f.length >= 10)
        const sharesParent517 = parentFolds517.some((pf) => baseFold517.startsWith(pf) || pf.startsWith(baseFold517))
        const isOwnPrefix517 = ownTitleList(target).some((lt) => {
          const ln = String(lt || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
          return ln.startsWith(`${baseNorm517} `) && foldAlnum(lt).length >= baseFold517.length + 10
        })
        if (sharesParent517 && isOwnPrefix517) titleOk = true
      }
    }
  }
  // R518-1: 1-ep `SPECIAL` titled `<BaseTitle> Pilot Film` (`>=10`-alnum base) with a related multi-ep `TV` series
  // (`ALTERNATIVE`/`PARENT`/`PREQUEL`, `episodes >= 12`, `year >= 1950`, `year < target.year`, zero rival Pilot extras)
  // matching `<BaseTitle>`, inside a non-video pack naming `<BaseTitle> (<related.year>)` (`Glass no Kamen (1984)`):
  // leave exact `<BaseTitle> - Pilot Film` file proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 && !isVideoFilePath(release)) {
    const tYear518 = Number(target?.year) || 0
    const pilotBases518 = [...new Set(ownTitleList(target)
      .map((t) => /^(.+?)(?:\s*[:：\-–—]\s*|\s+)pilot\s+film$/i.exec(String(t || '').trim())?.[1] || '')
      .map(foldAlnum).filter((f) => f.length >= 10))]
    if (pilotBases518.length && tYear518 >= 1950) {
      const relFold518 = foldAlnum(String(release || ''))
      const matchedTv518 = relatedOf(target).some((r) => {
        const ry = Number(r?.year) || 0
        if (!['ALTERNATIVE', 'PARENT', 'PREQUEL'].includes(r?.relationType) || formatOf(r) !== 'TV' || !(Number(r?.episodes) >= 12)) return false
        if (!(ry >= 1950 && ry < tYear518)) return false
        if (!new RegExp(`(?:^|[^0-9])${ry}(?=$|[^0-9])`).test(String(release || ''))) return false
        return titlesOf(r).some((rt) => { const rf = foldAlnum(rt); return rf.length >= 10 && pilotBases518.includes(rf) && relFold518.includes(rf) })
      })
      if (matchedTv518) titleOk = true
    }
  }
  // R672-1: 1-ep `SPECIAL` titled `<FullBase> Pilot Film` / `<FullBase> Pilot` with a direct `ALTERNATIVE` `OVA`/`MOVIE`
  // (`episodes === 1`, `year < target.year`, zero rival Pilot extras) whose long title matches `<FullBase>` and whose
  // `>=10`-alnum short title `<ShortTitle>` prefixes `<FullBase>`, inside a non-video pack starting with `<ShortTitle>`
  // (`Legend of Lemnear (R2j)[OnDeed]` for `Legend of Lemnear: Kyokuguro no Tsubasa Valkisas Pilot Film`, #114746).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 && !isVideoFilePath(release)) {
    const tYear672 = Number(target?.year) || 0
    const pilotBases672 = [...new Set(ownTitleList(target)
      .map((t) => /^(.+?)(?:\s*[:：\-–—]\s*|\s+)pilot(?:\s+film)?$/i.exec(String(t || '').trim())?.[1] || '')
      .map(foldAlnum).filter((f) => f.length >= 10))]
    if (pilotBases672.length && tYear672 >= 1950) {
      const relFold672 = foldAlnum(String(release || '').replace(/^(?:\[[^\]]+\]\s*|\([^)]+\)\s*)+/, ''))
      const matchedAltOva672 = relatedOf(target).some((r) => {
        const ry = Number(r?.year) || 0
        if (r?.relationType !== 'ALTERNATIVE' || !['OVA', 'MOVIE'].includes(formatOf(r)) || Number(r?.episodes) !== 1) return false
        if (!(ry >= 1950 && ry < tYear672)) return false
        const rFolds = titlesOf(r).map(foldAlnum).filter((f) => f.length >= 10)
        if (!rFolds.some((rf) => pilotBases672.includes(rf))) return false
        return rFolds.some((rf) => pilotBases672.some((pb) => pb.startsWith(rf)) && relFold672.startsWith(rf))
      })
      if (matchedAltOva672) titleOk = true
    }
  }
  // R518-3: 1-ep `ONA`/`OVA`/`SPECIAL` with a `PARENT`/`PREQUEL` multi-ep serial (`episodes >= 12`) whose own literal
  // colon title `<Head>: <Subtitle>` (`foldAlnum(Head) >= 8`, `foldAlnum(Subtitle) >= 12`) shares `<Head>` as a prefix
  // of a `PARENT`/`PREQUEL` title (`Qin's Moon` -> `Qin's Moon 4: The Great Wall`), inside a non-video multi-season
  // franchise pack naming `<Head> S1 to S5` / `<Head> S01-S05` / `<Head> Season 1-5`: leave exact `Specials/` full-title
  // proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && !isVideoFilePath(release)) {
    const relStr518 = String(release || '')
    if (/(?:^|[^A-Za-z0-9])(?:S0*1|Season\s*0*1)\s*(?:to|[-–—~])\s*(?:S|Season\s*)?0*[2-9]\d*(?=$|[^0-9])/i.test(relStr518)) {
      const relFold518 = foldAlnum(relStr518)
      const parentFolds518 = relatedOf(target)
        .filter((r) => ['PARENT', 'PREQUEL'].includes(r?.relationType) && ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 12)
        .flatMap((r) => titlesOf(r)).map(foldAlnum).filter((f) => f.length >= 8)
      if (parentFolds518.length) {
        const matchedMulti518 = ownTitleList(target).some((lt) => {
          const m = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
          if (!m) return false
          const hf = foldAlnum(m[1])
          const sf = foldAlnum(m[2])
          return hf.length >= 8 && sf.length >= 12 &&
            parentFolds518.some((pf) => pf.startsWith(hf)) &&
            relFold518.includes(hf)
        })
        if (matchedMulti518) titleOk = true
      }
    }
  }
  // R519-1: 1-ep `SPECIAL`/`OVA` with a sole multi-ep `PARENT` `TV` series (`episodes >= 6`, zero rival extras on
  // `parent.extras` and zero other related `SPECIAL`/`OVA`) inside a non-video pack whose folded title contains an
  // exact `>=18`-alnum folded `PARENT` title (bridging spacing variants like `Dai Shashin` <-> `Daishashin`): leave
  // exact `1..parent.episodes` + sole own-synonym special proof to manifest verification.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && !isVideoFilePath(release)) {
    const tid519 = Number(target?.anilistId)
    const rels519 = relatedOf(target)
    const parents519 = rels519.filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'TV' && Number(r?.episodes) >= 6)
    const hasRivalExtra519 = parents519.some((p) => (p.extras || []).some((e) => Number(e?.id) !== tid519)) ||
      rels519.some((r) => !parents519.includes(r) && ['SPECIAL', 'OVA'].includes(formatOf(r)))
    if (parents519.length === 1 && !hasRivalExtra519) {
      const relFold519 = foldAlnum(String(release || ''))
      const matchedPar519 = titlesOf(parents519[0]).some((pt) => {
        const pf = foldAlnum(pt)
        return pf.length >= 18 && relFold519.includes(pf)
      })
      if (matchedPar519) titleOk = true
    }
  }
  // R527-2: 1-ep `ONA`/`OVA`/`SPECIAL` (`chainEpisodes >= 8`) with a direct `PREQUEL` serial sharing a
  // `>=12`-alnum franchise prefix (`Ling Long: Incarnation` / `Spirit Cage: Incarnation`) leaving a `>=10`-alnum
  // trailing own subtitle (`Special Chapter`): admit non-video pack carrying that shared prefix for manifest proof.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
      Number(target?.chainEpisodes) >= 8 && !isVideoFilePath(release)) {
    const preqs527 = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(r)))
    if (preqs527.length >= 1) {
      const relFold527 = foldAlnum(String(release || ''))
      const preqFolds527 = preqs527.flatMap((r) => titlesOf(r).map(foldAlnum).filter((f) => f.length >= 12))
      const ownFolds527 = ownTitleList(target).map(foldAlnum).filter((f) => f.length >= 22)
      let matchedPrefix527 = false
      for (const of527 of ownFolds527) {
        for (const pf527 of preqFolds527) {
          let lcp = 0
          while (lcp < of527.length && lcp < pf527.length && of527[lcp] === pf527[lcp]) lcp++
          if (lcp >= 12 && of527.length - lcp >= 10 && relFold527.includes(of527.slice(0, lcp))) {
            matchedPrefix527 = true
            break
          }
        }
        if (matchedPrefix527) break
      }
      if (matchedPrefix527) titleOk = true
    }
  }
  // R527-3: Standalone 1-ep work (zero anime relations, zero competing `aliasOwners`) in a release carrying a
  // parenthesized `(<Prefix>: <ExactOwnTitle>)` gloss whose text after `:` literally equals a `>=16`-alnum,
  // `>=3`-word own literal title (`[TardS] Eievui to Colorful Friends (Pokemon: Eevee and Colorful Friends)`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) && Number(target?.episodes) === 1 &&
      !relatedOf(target).some((r) => ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r)))) {
    const tid527 = Number(target?.anilistId)
    const rivalKeys527 = new Set((target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid527).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean))
    const ownLong527 = new Set(ownTitleList(target)
      .filter((t) => String(t || '').trim().split(/\s+/).filter(Boolean).length >= 3)
      .map(foldAlnum)
      .filter((f) => f.length >= 16 && !rivalKeys527.has(f)))
    if (ownLong527.size) {
      const parenRe527 = /\(([^()]{18,120})\)/g
      let pm527
      while ((pm527 = parenRe527.exec(String(release || ''))) !== null) {
        const inner = pm527[1]
        const colonIdx = inner.indexOf(':')
        if (colonIdx > 0 && ownLong527.has(foldAlnum(inner.slice(colonIdx + 1)))) {
          titleOk = true
          break
        }
      }
    }
  }
  // R528-3: Sole 1-ep `MOVIE` of a direct `PREQUEL`/`PARENT` TV serial (zero rival `MOVIE` relations or `parent.films`),
  // having a `>=28`-alnum `>=6`-word own literal title (`Hana no Ko Lunlun: Konnichiwa Sakura no Sono`), in a release
  // whose cleaned headline has the EXACT same word count matching the full parent prefix plus at least `ownWords.length - 1`
  // words in order (`>=28` matching alnum chars, differing by at most 1 subtitle word: `Konnichiwa Sakura no Kuni`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1) {
    const tid528 = Number(target?.anilistId)
    const rels528 = relatedOf(target)
    const parents528 = rels528.filter((r) => ['PREQUEL', 'PARENT'].includes(r?.relationType) && ['TV', 'TV_SHORT'].includes(formatOf(r)))
    const hasRivalMovie528 = rels528.some((r) => Number(r?.id) !== tid528 && formatOf(r) === 'MOVIE') ||
      parents528.some((p) => (p.films || []).some((f) => Number(f?.id) !== tid528))
    if (parents528.length === 1 && !hasRivalMovie528) {
      const toWords528 = (s) => String(s || '').normalize('NFKC').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(]/)[0].toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
      const relWords528 = toWords528(release)
      const parWordLists528 = titlesOf(parents528[0]).map(toWords528).filter((w) => w.length >= 2)
      if (relWords528.length >= 6 && !/\b(?:S0?\d+E\d+|ep\.?\s*\d+|episode\s*\d+|ova|oad|specials?|sp\d+|pv\d*|cm\d*|trailer|ncop|nced)\b/i.test(String(release || ''))) {
        const matched528 = ownTitleList(target).some((lt) => {
          const ow = toWords528(lt)
          if (ow.length !== relWords528.length || ow.length < 6) return false
          const pMatch = parWordLists528.find((pw) => pw.length >= 2 && pw.length <= ow.length - 3 && pw.every((w, idx) => ow[idx] === w))
          if (!pMatch) return false
          let diffs = 0
          let matchedAlnum = 0
          for (let i = 0; i < ow.length; i++) {
            if (ow[i] === relWords528[i]) {
              matchedAlnum += ow[i].length
            } else {
              if (i < pMatch.length) return false
              diffs++
            }
          }
          return diffs === 1 && matchedAlnum >= 26
        })
        if (matched528) titleOk = true
      }
    }
  }
  // R529-3: 1-ep `SPECIAL` with a sole direct `PARENT` TV serial (zero rival `parent.extras`), whose colon-subtitle
  // carries a distinctive `>=6`-letter word (`Akechi`, absent from `parent`), inside a non-video pack carrying exact
  // `target.year`, `\bspecials?\b`, that distinctive subtitle word, AND `>=3` content words of `parent` including a
  // `>=8`-letter distinctive word (`Kindaichi`) — bridging minor article/word additions (`The File of` <-> `The Case File of`).
  let parentSpecialDistinctiveSubPack529 = false
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 && !isVideoFilePath(release)) {
    const tid529 = Number(target?.anilistId)
    const tYear529 = Number(target?.year) || 0
    const rels529 = relatedOf(target)
    const parents529 = rels529.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
    const hasRival529 = parents529.some((p) => (p.extras || []).some((e) => Number(e?.id) !== tid529)) ||
      rels529.some((r) => !parents529.includes(r) && ['SPECIAL', 'OVA'].includes(formatOf(r)))
    if (parents529.length === 1 && !hasRival529 && tYear529 >= 1960) {
      const relStr529 = String(release || '')
      if (/\bspecials?\b/i.test(relStr529) && relStr529.includes(String(tYear529))) {
        const stop529 = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'special', 'specials', 'episode', 'movie', 'anime', 'series', 'season', 'returns', 'part', 'story', 'chronicle', 'volume', 'chapter', 'edition', 'complete'])
        const wordsOf529 = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter((w) => w.length >= 3 && !stop529.has(w))
        const relWords529 = new Set(wordsOf529(relStr529))
        const parAllWords529 = new Set(titlesOf(parents529[0]).flatMap(wordsOf529))
        const parMatched529 = titlesOf(parents529[0]).some((pt) => {
          const pw = [...new Set(wordsOf529(pt))]
          const hits = pw.filter((w) => relWords529.has(w))
          return hits.length >= 3 && hits.some((w) => w.length >= 8)
        })
        const subWordMatched529 = ownTitleList(target).some((lt) => {
          const ci = String(lt || '').indexOf(':')
          if (ci < 0) return false
          return wordsOf529(String(lt).slice(ci + 1)).some((w) => w.length >= 6 && !parAllWords529.has(w) && relWords529.has(w))
        })
        if (parMatched529 && subWordMatched529) {
          titleOk = true
          parentSpecialDistinctiveSubPack529 = true
        }
      }
    }
  }
  // R530-3: Comma-listed franchise movie anthology (`Heidi movies - ..., Heidi to Clara-hen`) literally naming target's unique colon-subtitle.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      commaListedMoviePackOwnSubtitleCandidate(release, target)) {
    titleOk = true
  }
  // R531-1: Standalone 1-ep work with glued `<Kind>v2` (`[CMS] Yumekuri OVAv2 [DVD].mkv`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      standaloneSingleVideoGluedKindVersionCandidate(release, target)) {
    titleOk = true
  }
  // R531-2: Single-video bilingual slash `<OwnTitle> (<Kind>) / <TranslatedAlias>` (`Kaze no Matasaburou (OVA) / Matasaburou of the Wind`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      singleVideoSlashBilingualKindAnnotatedOwnTitleTranslatedLeafCandidate(release, target)) {
    titleOk = true
  }
  // R532-1: Single-video 1-ep crossover `<PartA> x <PartB>` released as `<PartA/B> - <PartB/A> SP` (`Nights with a Cat - Gamera Rebirth SP`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      crossoverDashNormalizedSingleVideoCandidate(release, target)) {
    titleOk = true
  }
  // R533-2: Multi-special parent bundle (`Please Save My Earth - From Alice to Rin & Music Image Video`) for 1-ep extra with unique colon-subtitle.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      parentBundledSpecialsExactColonSubtitleCandidate(release, target)) {
    titleOk = true
  }
  // R534-1: Sole-parent TV pack matching parent's exact title (`[DmonHiro] Maze TV (LD, 480p)`) for 1-ep special with zero rival specials.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      parentTvPackSoleSpecialMatchingParentHeadCandidate(release, target)) {
    titleOk = true
  }
  // R534-2: Prequel/parent serial batch pack (`[DeadFish] Kiss Dum: Engage Planet - Batch`) for 1-ep extra with unique own literal title.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      prequelPackExactOwnTitleExtraCandidate(release, target)) {
    titleOk = true
  }
  // R534-3: Related series pack (`[polished] Hanamaru Youchien`) for 1-ep Preview special with zero rival Preview entries.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      relatedSeriesPackSpecialsSubfolderSolePreviewCandidate(release, target)) {
    titleOk = true
  }
  // R537-1: Parent serial pack (`[Oranges] Lupin Shanshei [1080p]`) for 1-ep Pilot special with zero rival Pilot entries.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      parentPackExactMainRunPlusZeroPilotSpecialCandidate(release, target)) {
    titleOk = true
  }
  // R537-3: Single-video `<FranchiseHead> Movie <ExactYear>` (`[tribute]_mcdull_movie_2009_...`) for unique-year 1-ep movie.
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      franchiseHeadMovieExactYearUniqueSingleVideoCandidate(release, target)) {
    titleOk = true
  }
  // R657-2: Single-video `<Head> no Bouken <Subtitle>` omitting Japanese `Dai-` prefix (`Kero Kero Keroppi no Daibouken: Pink no Kinoko`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      jpDaiPrefixBoukenSingleVideoCandidate(release, target)) {
    titleOk = true
  }
  // R657-3: Single-video exact-year franchise movie matching own subtitle up to 1 translated word (`Soreike! Anpanman: Let's Defeat the Haunted/Ghost Ship!! (1995)`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      parentExactYearMovieExactSubtitleOneWordDiffCandidate(release, target)) {
    titleOk = true
  }
  // R658-2: Crossover `A VS B` 1-ep special inside partner A's Complete pack (`Queen's Blade Complete Series v2`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      crossoverFranchisePackOtherAnimeSpecialZeroCandidate(release, target)) {
    titleOk = true
  }
  // R658-3: Single-video compiled `<Head> <rLo> & <rHi> <Tail> (yLo-yHi)` paired Roman prequel+sequel (`Daicon III & IV Opening Animation (1981-1983)`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      pairedRomanPrequelSequelExactYearSpanCompiledSingleVideoCandidate(release, target)) {
    titleOk = true
  }
  // R659-1: 2-video `<ParentMovieHead> Movie` pack holding parent movie + sole distinctive-word 1-ep short (`[anon] Mahoutsukai Precure! Movie [1080p]`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      parentMoviePackTwoVideoDistinctiveWordsShortCandidate(release, target)) {
    titleOk = true
  }
  // R659-3: Sequel TV `<SharedCore> Series N Episodes lo-hi` span pack (`Kaiketsu Zorori Series 3 Episodes 1-10`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      sequelTvSeriesNumberSpanPackOwnArcSubtitleCandidate(release, target)) {
    titleOk = true
  }
  // R660-1 / R660-2: Festival `<Franchise> Shorts` multi-video pack for 1-ep MOVIE (`[RyRo] CG Toei Animation Festival - Digimon Shorts`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      (festivalShortsPackExactSubtitleMovieCandidate(release, target) || cgFestivalShortsPackParentTitle3dMovieCandidate(release, target))) {
    titleOk = true
  }
  // R660-3: Single-video brand CM/Commercial release with fuzzy location words (`Taisei Construction Commercial #1 (Bosperus Tunnel)`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      brandCmCommercialSingleVideoFuzzyLocationCandidate(release, target)) {
    titleOk = true
  }
  // R661-1: Season 2 sole 1-ep OVA matched by single-video `<DedupParentTitle> OVA2` (`Puchimas! Petit Idolmaster OVA2`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      seasonTwoSoleOneEpOvaNumberedOva2SingleVideoCandidate(release, target, opts?.publishedAt)) {
    titleOk = true
  }
  // R662-3: `CHARACTER` TV `+ Specials and Bonus` pack holding unique own-titled 1-ep ONA/SPECIAL (`A Ripple in Time`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      characterTvSpecialsBonusPackExactOwnTitleShortCandidate(release, target)) {
    titleOk = true
  }
  // R710-1: 1-ep ONA/SPECIAL CM/PV whose native title carries `CM`/`PV` and has an `OTHER`/`PARENT` related work,
  // matched by `<OwnLiteralTitle> - <RelatedWorkStem> cm/pv` (`[TardSubs] Kyoto Animation: Meiji-hen - Nijuuseiki Denki Mokuroku cm`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'SPECIAL'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      (target?.nativeTitles || []).some((nt) => /(?:CM|PV|ＣＭ|ＰＶ)/i.test(String(nt || '')))) {
    const rels710 = relatedOf(target).filter((r) => ['OTHER', 'PARENT'].includes(r?.relationType))
    if (rels710.length) {
      const stripLead710 = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*$/g, '').trim()
      const cleanBody710 = stripLead710.replace(/\s*(?:\[[^\]]*\]|\([^)]*\))+\s*$/g, '').trim()
      const dashM710 = /^(.+?)\s+[-–—]\s+(.+?)\s+(?:cm|pv|commercial)\s*$/i.exec(cleanBody710)
      if (dashM710) {
        const leftFold = foldAlnum(dashM710[1])
        const rightWords = (dashM710[2].toLowerCase().match(/[a-z]{5,}/g) || [])
        const relAllFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean)
        const ownMatch = ownTitleList(target).some((t) => {
          const k = foldAlnum(t)
          return k.length >= 10 && leftFold === k && !relAllFolds.some((rf) => rf === k || rf.includes(k))
        })
        const hepFold = (w) => w.replace(/([a-z])\1+/g, '$1').replace(/ou/g, 'o').replace(/uu/g, 'u')
        const relWordMatch = rightWords.length >= 2 && rels710.some((r) => titlesOf(r).some((rt) => {
          const rws = (String(rt || '').toLowerCase().match(/[a-z]{5,}/g) || []).map(hepFold)
          return rightWords.filter((w) => rws.includes(hepFold(w))).length >= 2
        }))
        if (ownMatch && relWordMatch) titleOk = true
      }
    }
  }
  // R710-3: Standalone 1-ep ONA/OVA/SPECIAL/MOVIE (`episodes === 1`, zero related works) matched by
  // `<OwnLiteralTitle> (Original|Full|Complete|Web|TV)-ban` (`[TardS] Nenga no Kizuna Original-ban (WEB 360p)`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(formatOf(target)) &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      !relatedOf(target).length) {
    const clean710b = String(release || '').normalize('NFKC')
      .replace(/\.[^./\\]{2,4}$/, '')
      .replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
      .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '')
      .trim()
    const banM710 = /^(.+?)\s+(?:original|full|complete|web|tv)[\s-]?ban\s*$/i.exec(clean710b)
    if (banM710) {
      const bf = foldAlnum(banM710[1])
      if (bf.length >= 8 && ownTitleList(target).some((t) => foldAlnum(t) === bf)) titleOk = true
    }
  }
  // R712-1: Multi-ep ONA/TV/TV_SHORT sequel (`seasonHint >= 2`, `episodes >= 2`, `year >= 1980`) whose romaji/own title
  // carries `<Brand>: <Subtitle> <S>` and native title carries `<NativeBrand>[·・:：]<NativeSubtitle> 第<S>季`, matched by
  // a bracketed release dropping the franchise prefix while stating `[<NativeSubtitle> 第<S>季]`, `[<Subtitle> <Roman/Digit S>]`,
  // and exact `[<target.year>]` (`[GM-Team][国漫][侠肝义胆沈剑心 第2季][Xia Gan Yi Dan Shen Jianxin Ⅱ][2019][01-12 Fin]`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.year) >= 1980) {
    const wantS712 = Number(target?.seasonHint || 0) || Number(/第\s*([2-9]|1\d)\s*[季期部]/.exec(String(target?.nativeTitles?.[0] || ''))?.[1] || 0) ||
      Number(/\s([2-9]|1\d)\s*$/.exec(String(target?.title || ''))?.[1] || 0)
    const yr712 = Number(target.year)
    const relRaw712 = String(release || '')
    if (wantS712 >= 2 && new RegExp(`\\[\\s*${yr712}\\s*\\]`).test(relRaw712)) {
      const brackets712 = [...relRaw712.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim())
      const romMap712 = { 'Ⅰ': 1, 'Ⅱ': 2, 'Ⅲ': 3, 'Ⅳ': 4, 'Ⅴ': 5, 'Ⅵ': 6, 'Ⅶ': 7, 'Ⅷ': 8, 'Ⅸ': 9, 'Ⅹ': 10, i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 }
      const cjkDig712 = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 }
      const parseS712 = (tok) => romMap712[String(tok || '').toLowerCase()] || romMap712[tok] || cjkDig712[tok] || Number(tok) || 0
      const latSubs712 = [...new Set(ownTitleList(target).flatMap((t) => {
        const cm = /^[^:：]+[:：]\s*(.+)$/.exec(String(t || '').trim())
        if (!cm) return []
        const sm = /^(.+?)\s+(?:season\s*)?(0*[2-9]|1\d|[IVX]+)\s*$/i.exec(cm[1].trim())
        if (!sm || parseS712(sm[2]) !== wantS712) return []
        const k = foldAlnum(sm[1])
        return k.length >= 12 ? [k] : []
      }))]
      const natSubs712 = [...new Set((target?.nativeTitles || []).flatMap((nt) => {
        const cm = /^[^·・:：]+[·・:：]\s*(.+)$/.exec(String(nt || '').trim())
        if (!cm) return []
        const sm = /^(.+?)\s*第\s*([0-9一二三四五六七八九十]+)\s*[季期部]\s*$/u.exec(cm[1].trim())
        if (!sm || parseS712(sm[2]) !== wantS712) return []
        const s = sm[1].trim()
        return s.length >= 4 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s) ? [s] : []
      }))]
      if (latSubs712.length && natSubs712.length) {
        const latHit = brackets712.some((b) => {
          const bm = /^(.+?)\s+(0*[2-9]|1\d|Ⅰ|Ⅱ|Ⅲ|Ⅳ|Ⅴ|Ⅵ|Ⅶ|Ⅷ|Ⅸ|Ⅹ|VIII|VII|III|IV|IX|VI|II|V|X)\s*$/iu.exec(b)
          return bm && parseS712(bm[2]) === wantS712 && latSubs712.includes(foldAlnum(bm[1]))
        })
        const natHit = brackets712.some((b) => {
          const bm = /^(.+?)\s*第\s*([0-9一二三四五六七八九十]+)\s*[季期部]\s*$/u.exec(b)
          return bm && parseS712(bm[2]) === wantS712 && natSubs712.includes(bm[1].trim())
        })
        if (latHit && natHit) titleOk = true
      }
    }
  }
  // R713-2: Multi-season franchise batch (`S01-S03` / `Season 1-3` + `Batch`/`Complete`) named after the
  // season/ZERO-stripped base title of an ONA/SPECIAL/OVA's `PARENT` (`[VoidSapphire] A Day Before Us (Yeonae Haru Jeon)
  // (S01-S03 KR Batch)` for `Yeonae Haru Jeon ZERO: Merry Christmas!`): admit for strict manifest proof (`extraFileProof`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) &&
      !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(fileName || release || ''))) {
    const raw713b = String(fileName || release || '').normalize('NFKC')
    const hasMultiSeasonBatch713 = /\b(?:s0*1\s*[-–—~]\s*s?0*[2-9]|seasons?\s*0*1\s*[-–—~]\s*0*[2-9])\b/i.test(raw713b) &&
      /\b(?:batch|complete|collection)\b/i.test(raw713b)
    if (hasMultiSeasonBatch713) {
      const parentBases713 = [...new Set(relatedOf(target)
        .filter((r) => String(r?.relationType || '').toUpperCase() === 'PARENT')
        .flatMap((r) => r?.titles || [])
        .map((t) => String(t || '').normalize('NFKC').trim()
          .replace(/\s+(?:zero|0|s0*[2-9]|season\s*[2-9]|[2-9](?:nd|rd|th)\s+season|ii|iii|iv|[2-9])\s*$/i, '').trim())
        .filter((b) => b.split(/\s+/).filter(Boolean).length >= 2 && foldAlnum(b).length >= 8)
        .map(foldAlnum))]
      const rawFold713b = foldAlnum(raw713b.replace(/^(?:\s*\[[^\]]*\])+\s*/, ''))
      if (parentBases713.some((b) => rawFold713b.includes(b))) titleOk = true
    }
  }
  // R713-3: Parent-prefixed `<ParentTitle> - <OwnLiteralTitle>` release for a parent-linked ONA/SPECIAL/OVA
  // whose own distinctive literal title (`>= 8` folded chars, distinct from all related titles) does not start
  // with the parent title (`[Bird] Tougen Anki - Onimomomomo (1080p) [Batch]`).
  if (!titleOk && !seadex && inspectionEra().extraFileProof &&
      isParentPrefixedDistinctiveOwnTitle(fileName || release, target)) {
    titleOk = true
  }
  // R714-1: Multi-ep sequel (`episodes >= 2`, `year >= 1980`) whose `PREQUEL` explicitly ends in season `S-1`
  // (`S >= 3`, e.g. `Jiaonang Jihua 2` -> `S = 3`) and shares a `>= 8`-alnum base prefix + `>= 3`-CJK native prefix
  // with target (`Jiaonang Jihua Yingxiong` / `胶囊计划 英雄`), matched by a non-video multi-season batch pack naming
  // both prefixes and explicitly listing season `S` (`S01 & S03` / `S01-S03`).
  if (!titleOk && !seadex && !titleVetoed && inspectionEra().extraFileProof &&
      ['ONA', 'TV', 'TV_SHORT'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 && Number(target?.year) >= 1980 &&
      !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(fileName || release || ''))) {
    const raw714a = String(fileName || release || '').normalize('NFKC')
    if (/\b(?:batch|complete|collection)\b/i.test(raw714a)) {
      const preqs714a = relatedOf(target).filter((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL')
      for (const pq of preqs714a) {
        let inferredS = 0
        const baseFolds = new Set()
        for (const pt of (pq?.titles || [])) {
          const sm = /^(.+?)\s+(?:season\s*)?0*([2-9]|1\d)\s*$/i.exec(String(pt || '').normalize('NFKC').trim())
          if (!sm) continue
          const bf = foldAlnum(sm[1])
          if (bf.length >= 8 && ownTitleList(target).some((ot) => foldAlnum(ot).startsWith(bf))) {
            inferredS = Number(sm[2]) + 1
            baseFolds.add(bf)
          }
        }
        if (inferredS >= 3 && baseFolds.size) {
          const sPad = String(inferredS).padStart(2, '0')
          const listsSeason = new RegExp(`\\b(?:s0*${inferredS}\\b|s0*1\\s*[-–—~]\\s*s?0*[${inferredS}-9]|s0*1\\s*&\\s*s?0*${inferredS}\\b|season\\s*0*${inferredS}\\b)`, 'i').test(raw714a) ||
            raw714a.toUpperCase().includes(`S${sPad}`)
          const rawFold714a = foldAlnum(raw714a)
          const latHit = [...baseFolds].some((bf) => rawFold714a.includes(bf))
          const natPrefixes = (target?.nativeTitles || []).map((nt) => String(nt || '').normalize('NFKC').trim().split(/[\s:：·・]+/)[0]).filter((p) => p.length >= 3 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(p))
          const natHit = !natPrefixes.length || natPrefixes.some((np) => raw714a.includes(np))
          if (listsSeason && latHit && natHit) { titleOk = true; break }
        }
      }
    }
  }
  // R714-2: Multi-ep `ONA`/`OVA`/`SPECIAL` (`episodes >= 2`) bridging a `PREQUEL` (`episodes >= 6`) whose title is
  // target's `>= 8`-alnum colon-head (`Xue Ying Lingzhu` -> `Xue Ying Lingzhu: Qiyu Pian`), matched by a non-video
  // `<PrequelTitle> SP` pack (`[Hall_of_C] Xue Ying Ling Zhu SP`): admit for exact double-locked own + `(preq+ep)` proof.
  if (!titleOk && !seadex && inspectionEra().extraFileProof &&
      ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) &&
      Number(target?.episodes) >= 2 &&
      !/\.(?:mkv|mp4|m4v|avi|webm|ogm|ts)$/i.test(String(fileName || release || ''))) {
    const clean714b = String(fileName || release || '').normalize('NFKC')
      .replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
      .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '')
      .trim()
    const spM714b = /^(.+?)\s+(?:sp|special|specials)\s*$/i.exec(clean714b)
    if (spM714b) {
      const spHead = foldAlnum(spM714b[1])
      if (spHead.length >= 8) {
        const ownColonHeads = ownTitleList(target).flatMap((t) => {
          const cm = /^([^:：]+)[:：]\s*.+$/.exec(String(t || '').normalize('NFKC').trim())
          return cm ? [foldAlnum(cm[1])] : []
        })
        const preqHit = relatedOf(target).some((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' &&
          Number(r?.episodes) >= 6 && (r?.titles || []).some((pt) => foldAlnum(pt) === spHead))
        if (preqHit && ownColonHeads.includes(spHead)) titleOk = true
      }
    }
  }
  // A fan re-dub of this show (`TFS Dragon Ball Z Abridged Collection`) fails the title test on the re-dubber's own words, yet it is a
  // real release of a real thing: refused as the re-dub it is, so the list keeps it as "Fan re-dub" and it is never taken by itself
  // (registry 8.65, owner R265; `namesTargetDerivative`). Before, it was `no_match` and listed nowhere.
  if (!titleOk && !seadex && (namesTargetDerivative(rawTitle, titles) || (!!fileName && namesTargetDerivative(fileName, titles)))) {
    return { ok: false, reason: 'derivative_work' }
  }
  // SeaDex rows are keyed by AniList id directly — allow a missing/weak title parse.
  if (!titleOk && !seadex) return { ok: false, reason: 'no_match' }

  // SeaDex rows are curated by AniList id, so the title-only derivative check does not apply to them.
  if (!seadex) {
    // A fan re-dub is a different work wearing the show's whole name, and its marker can sit anywhere on the row: inside the parsed
    // title (`Hellsing Ultimate Abridged`) or in a bracket anitomy strips before the title gate ever sees it (`[TaruCha Productions]
    // Minami-Ke 01 [FANDUB]`). `releaseMatchesTargetTitles` is asked about one spelling at a time and accepts on either, so a marker
    // only the *other* spelling carries survives it — the veto has to be put to the whole line as well.
    //
    // Its own reason code rather than `no_match`, because the two want opposite treatment downstream: a title that simply did not match
    // is noise, while this one is a real release of a real thing that is merely not the tracked entry — AutoGrab must not commit to it
    // unattended, but the modal still shows it, since someone choosing by hand may well want exactly that (or a bundle that carries the
    // re-dub alongside the genuine episodes).
    if (unaccountedDerivativeMarker(fileName || '', titles) || unaccountedDerivativeMarker(rawTitle, titles)) return { ok: false, reason: 'derivative_work' }
  }

  // An extras pack of the parent series is the release. Accept before the season/episode gates invent a conflict out of the parent's
  // franchise number (`Mob Psycho 100` → ep 100) or a pack season tag that does not apply to the OVA entry.
  //
  // Do not require `allowsSoftPackFallback`: dedicated "Specials" / "mini" packs fail `looksLikeWholeSeriesRelease` because "Specials"
  // is itself an extras veto word, and they rarely say "batch"/"01-06". The kind + parent match already identifies them.
  //
  // …but only while the release does not say *which* extra it is. AniList numbers extras one entry per installment, and accepting on
  // kind alone let each of them take all the others: `HELLSING OVA` (wanting the first) took `Hellsing Ultimate OVA III`, `OVA II` and
  // `OVA X`, and `Shingeki no Kyojin Gaiden: Kuinaki` took `OAD - 06` and `OAD - 07`. 213 rows across 20 entries on the mal-top head.
  //
  // A stated index that is not the wanted one drops the shortcut rather than refusing outright — the ordinary gates below still get
  // their say, so this can only ever be as strict as they are. An unnumbered extras pack (`Kandagawa JET GIRLS OVA`) is untouched,
  // which is the case the shortcut was written for.
  //
  // …and the same for a stated *season*, which is the other half of the same fact. AniList files one extras entry per season, so `Yuru
  // Camp△ SEASON 2 OVA` and `SEASON 3 OVA` are different entries, and a pack that names a season is naming which of them it carries.
  // Without this the season 2 entry took `Season S1 + Movie + OVAs` and `Season S3 + OVAs`, the season 3 entry took both the others,
  // and `Hyakushou Kizoku 2nd Season OVA` took the 3rd season's pack.
  //
  // Only when the entry declares a season of its own. Most extras entries do not — their name is the parent's name plus a marker — and
  // for those the season a pack states is not evidence about this entry either way. Reading a silent name as "season 1" would be a
  // guess, and a wrong one often enough to matter: `Kaguya-sama … Zunousen OVA` spells the season 1 title but hangs off season 2, where
  // all eleven of its recorded releases say S2.
  //
  // When the entry does declare one, this rule never disagreed with the parent AniList
  // records for it — 9 of 9 rows across the audited corpora.
  //
  // When the release declares a season, it must match the target (default S1). Prevents "Dr. Stone S4 - 01" from satisfying season-1
  // Dr. STONE. Explicit matching Part/Cour on cour-2+ targets is more specific than S# drift.
  const parsedSeason = Number(parsed.animeSeason || parsed.raw?.anime_season)
  // Anitomy keeps a bare scene-style `S3` in the title (e.g. `Bakuman_S3_-_01`) rather than lifting it to `animeSeason`, and the
  // heuristic reader deliberately does not read that form. It is nevertheless an explicit claim, so make the token reader the final
  // fallback for the season gate itself, not merely for its exemptions below.
  const sxeOnTheLine = Number(/(?:^|[^A-Za-z0-9])S(\d{1,2})E\d{1,3}(?![0-9])/i.exec(String(release))?.[1]) || null
  let releaseSeason = parsedSeason > 0 ? parsedSeason : releaseSeasonFromTitle(release)
  if (!(releaseSeason > 0) && statedSeasonToken > 0) releaseSeason = statedSeasonToken
  // Anitomy rewrites a headline `SxxEyy` to the parenthetical's "Nth Season" when both are present. `Classroom of the Elite S04E01
  // Assassin From the White Room … (… 2nd Season)` parses as season 2, and `Re ZERO … S03E01 Theatrical Malice … (… 2nd Season Part 2)`
  // the same way. Those episode titles are season 4 and season 3; the tail is a stale alias. Only `SxxEyy` is trusted here — a worded
  // "Season 2" in `(Includes season 2)` must not outrank a headline `S01` on a box that still holds season 1.
  if (sxeOnTheLine > 0 && releaseSeason > 0 && sxeOnTheLine > releaseSeason) releaseSeason = sxeOnTheLine
  // A multi-season pack ("S1 + S2 + OVA + Movie") declares several seasons at once and holds the wanted episode inside one of them, so
  // a single-season comparison throws away a release that genuinely contains it.
  const span = releaseSeasonSpan(release)
  //
  // A pack that spans several seasons is not naming one of them, and it plausibly carries every extras entry the franchise has, so this
  // abstains rather than testing containment: ani.zip numbers extras among the seasons and hands them numbers no pack could span —
  // `High School DxD OAD` arrives with `seasonHint` 15 on a four-season franchise, and `High School DxD S1 - S4 + OVAs + Specials`
  // genuinely holds it.
  const packNamesAnotherSeason = !span && effectiveExtrasSeason > 0 && releaseSeason > 0 && releaseSeason !== effectiveExtrasSeason
  const statedExtra = extraInstallmentNumber(release)
  if (preqSeasonOvaShort || annualFranMovPack || ovaAnimationArcSeasonPack ||
      parentSeasonOrdSubExtra || combinedPrequelAndOwnSubPack || dualOwnTitleHyphenJoin ||
      franchiseMultiSeasonMoviePack || standaloneColonHeadOwnKindExtra || creatorCommaAnthologyYearRange ||
      prequelStemSeasonTwoOnaPack || parentPlusOmake420 || seasonListCommaPack || seasonListPlusAndPack || franchiseTightSeasonRangePack || romanListMultiSeasonPack || prequelContinuousE001SpanPack || ovaChainCollectionYearSpanPack || omittedMiddleWordsOwnTitleTvSpanPack || nativeTitleExactYearFormatPack || standaloneColonHeadMultiEpPack || singleVideoSeasonOneAllEpisodesShort || parentBareTitleZeroRivalPack || standaloneColonHeadBilingualSlashEp || franchiseColonHeadMovieExactYear || prequelContinuousBracketFinMultiSeasonPack || ovaYearRangeHeadPack || parentFranchise3dMovie || anthologyCommaListOwnColonHeadShort || ownTitleCollectionPack || parentFilmPlaceNumberedMovie || featureLengthSoleParentExtraMovie || soleMultiEpColonHeadPack || tvFormatOmittedOwnSeasonExactSpanPack || standaloneCoreTitleAnimeTagExactSpanPack || pairedRelatedBundle || movedColonSeasonPack || insertedFormatInstallmentOrdinal || relatedHeadDistinctiveExclamSubtitle || rlIyFirstWord695) return accept()
  if (extrasMatched && !(statedExtra != null && statedExtra !== (seasonEp || 1)) && !packNamesAnotherSeason) return accept()

  // TVDB season-zero (S00E##) numbers the franchise extras slot. Once the release title already identified this single-entry
  // OVA/Special, that slot is not AniList episode N of the entry — uba ships "S00E02 - OVA 2: The Rikka Wars" for the Ren OVA.
  //
  // A complete TV pack can list a bonus S00E01 alongside its real S01E01-E12 files. That is not a season-zero release; it still belongs
  // to the normal TV target. The exclusion below is only for a line whose sole stated season/episode form is S00E##.
  const seasonZero = (Number(parsed.animeSeason || parsed.raw?.anime_season) === 0 || /\bS00E\d{1,3}\b/i.test(bothLines)) &&
    !/\bS(?:0?[1-9]|[1-9]\d)\s*(?:E|[-–—:]\s*(?:E(?:P(?:ISODE)?)?\.?\s*)?)\d{1,3}\b/i.test(bothLines)
  if (seasonZero && targetAllowsExtrasParent && Number(target.latestAired) <= 1) return accept()

  const wantSeason = targetAllowsExtrasParent ? effectiveExtrasSeason : Number(target.seasonHint)
  const want = wantSeason > 0 ? wantSeason : 1
  const partAligned = wantPart > 1 && releasePartEarly === wantPart
  // AniList often labels a cour as "Part 2" with no seasonHint, while groups ship it as `S02` / `2nd Season` (Liang Bu Yi Part 2 → "No
  // Doubt in Us S02"). When the target has no separate season number of its own, that S{n} *is* the Part index — treating it as a
  // foreign season refused the only releases of the cour. Leave alone when seasonHint is a real competing fact (Dr. Stone Season 3 Part
  // 2 must not accept bare S2).
  const seasonStandsInForPart = wantPart > 1 && releaseSeason === wantPart && !(wantSeason > 1 && wantSeason !== wantPart)
  // R180-1: A multi-season pack (`Season 1 / 2`) whose span covers a sequel's own catalog season (`catalogOwnSeason`, e.g. `2`)
  // when TVDB's `seasonHint` counts from an earlier franchise series (`seasonHint = 6`): leave to file proof.
  const spanCoversCatalogSeason = !!span && inspectionEra().extraFileProof && serialFormat(target) &&
    Number(target.seasonHint) > 0 && span.lo < span.hi &&
    Array.from({ length: span.hi - span.lo + 1 }, (_, k) => span.lo + k).some((s) => s > 1 && catalogOwnSeason(target, s, seasonEp))
  const spanCoversTarget = (!!span && want >= span.lo && want <= span.hi) || spanCoversCatalogSeason
  // `episodeIdMatched` exists to tolerate *numbering* drift on id-addressed rows — an AniDB eid pins the episode, so a release counting
  // differently is still the right file. It must not extend to the wrong season. An explicit `S01`/`S02` token that the parser lifted
  // into `animeSeason` is unambiguous, and a season-1 pack cannot contain a season-2 episode however the episodes are numbered.
  // Observed on KonoSuba: AnimeTosho offered "KonoSuba … S01 … (Season 1 + OVA)" for the season 2 target and it was taken. The
  // heuristic reading of a season out of the title text keeps the escape hatch, since that one does misfire on odd titles.
  const seasonIsExplicit = parsedSeason > 0
  // `partAligned` waives the season check because some groups label what AniList calls a season as "Part N" — there the season reading
  // is really a part number and overriding it is right. But when the release *declares* its season in words, the two are separate facts
  // and both must hold: "Season 1 Part 2" is not "Season 2 Part 2". Without this, matching part numbers let a season 1 pack satisfy the
  // Mushoku Tensei S2 Part 2 target.
  //
  // …and the same in the form the scene actually writes, which is the token rather than the word. `[Reaktor] Attack on Titan - S03 Part
  // 2` states its season as plainly as any sentence does, and reading only the word let a season-3 part-2 pack satisfy the Final Season
  // Part 2 target — the exact shape the paragraph above says must be refused.
  const releaseStatesSeason = explicitSeasonFromTitle(release) > 0 || statedSeasonToken > 0
  // `Combattler V` / similar: the Roman numeral is the show's name, not season 5. When the target title carries the same Roman, a
  // season reading drawn only from it is noise. Same for Arabic title-identity digits: `Macross 7` / `Wild 7` are not Season 7.
  const romanIsName = romanSeasonIsTitleIdentity(release, titles)
  const arabicIsName = arabicSeasonIsTitleIdentity(release, titles, releaseSeason)
  const brandDigitIsName = compoundBrandDigitIsTitleIdentity(release, titles, releaseSeason)
  // The same waiver the *episode* side of this mistake already applies (see `numberBelongsToTitle` above), asked about the digit the
  // season reader lifted. `Teekyuu 4 Specials` is an AniList entry whose own name carries the 4; reading that as "season 4" made a
  // season-1 default refuse the entry's only release — the show's own name used as evidence against it. The two identity helpers below
  // decide from the digit's *position* (trailing, short head), so a franchise number sitting mid-title is invisible to them; this one
  // decides from the evidence instead — some target title owns the number as a word, and the release spells that whole title out,
  // number included. A release naming a *different* installment fails it and stays rejected.
  const seasonDigitIsName = numberBelongsToTitle(release, titles, releaseSeason) || numberedNameOpensOwnTitle(release, target, releaseSeason, published)
  // Numbered installment films / single-entry ONA parts: ani.zip stamps `absoluteEpisode` with the installment index, and donghua
  // groups name that same index as `第N部` / `Season N` / `Ⅱ`. The season reader lifts it correctly; comparing it against the defaulted
  // want=1 then rejects the only release of the entry (Lie Yang Tiandao II — `[GM-Team][国漫][烈阳天道 第2部][The Rule of Burning Sun
  // Ⅱ][Movie]`). The release's "season" *is* the installment index.
  const seasonNamesInstallment = releaseSeason > 1 && abs === releaseSeason
  // A standalone film / OVA / special has no season, so `want` here is the default 1 rather than a fact about the target — and the
  // release states the *franchise's* season, which is a fact about something else. Two different questions; comparing them rejects the
  // only release there is.
  //
  // …but "this target has no season of its own" does not license "accept any season". The waiver fires for every MOVIE / SPECIAL / OVA
  // / ONA with one episode, which is the shape of every side entry in a franchise — and those are exactly the entries whose queries
  // flood with the parent's TV run. Measured as the largest single source of wrong-season accepts: 754 rows across 49 entries on the
  // mal-top head, 1,927 across 99 on the non-TV tail. `Dragon Ball Z: Ora no Gohan wo Kaese!!` took 258 bad rows of 403 accepted.
  //
  // A release that states a season *and* a numbered episode inside it is a series episode, not this film — whatever numbering the film
  // lacks. `S13E00` keeps the waiver, which is the case it was written for (`Star Blazers … S13E00 … Chronicle 2202` is a standalone
  // film filed beside its parent series); `S03 - 45` does not. …and the digit has to actually be an episode. `[Hudie] Digimon Adventure
  // 02 THE BEGINNING (BD)` states `02` as a word of the film's own name, and reading it as an episode withdrew the waiver from the one
  // release that *is* the entry. Same shape as `Tenioha! 2`. `numberBelongsToTitle` is the question already asked of the season digit
  // two branches down; asked here of the episode digit it separates the two cleanly.
  const ownEpisode = field.single != null ? field.single : field.lo
  const releaseStatesItsOwnEpisode = ownEpisode != null && ownEpisode >= 1 && !numberBelongsToTitle(release, titles, ownEpisode)
  const noOwnNumbering = targetHasNoNumberingOfItsOwn(target)
  // Narrowed **for the season gate only**. `noOwnNumbering` is also the last-resort episode waiver at the end of this function, where
  // it answers a different question — "this entry has one thing in it, so a number on the release belongs to the franchise's
  // numbering". Narrowing the shared variable withdrew that too and refused `[Hudie] Digimon Adventure 02 THE BEGINNING (BD)`, whose
  // `02` anitomy reads as an episode and whose title carries no season at all, so the season gate was never the branch refusing it.
  //
  // …and a release that *spells out* a season is naming a TV season, which a standalone film is not. This was the last large source of
  // bad accepts on the head: 360 rows across 38 entries. `Kimetsu no Yaiba: Mugen Ressha-hen` — one episode, no season of its own —
  // took every season pack of the parent run: `(Season 2 Part 01)`, `(Season 4)`, `S3 - Entertainment District`, `S5 - Hashira Training
  // Arc`. None carries an episode number, so the episode guard above never engaged.
  //
  // Keyed on what the release *states*, not on the heuristic season reading: a digit inferred from a trailing numeral or from a Roman
  // numeral in the name is exactly the noise this waiver exists to absorb, while a stated season is a deliberate act by the group.
  //
  // The first cut read only the word — `Season 2`, `S02E04` — and so missed how the scene actually writes it. `Kimetsu no Yaiba S02`,
  // `Sailor Moon Crystal S03`, `Cardcaptor Sakura S02` and `Gundam IBO - 2nd Season` all left the waiver standing, and the standalone
  // films went on taking their parents' season packs: 752 rows across ~101 entries on the three audited corpora, four times the next
  // population. `seasonTokenFromReleaseTitle` is the middle rung between the word and the guess, and it is what this reads now.
  //
  // Donghua whose season *is* the installment index keep `seasonNamesInstallment`, and a number that is part of the name keeps
  // `romanIsName` / `arabicIsName` / `brandDigitIsName` — separate terms of the same conjunction, so `Armitage III` and `Gundam 00` are
  // still waived by the term that actually knows about them.
  //
  // Episode zero is the exception, and it is the waiver's own motivating case: `Star Blazers Space Battleship Yamato S13E00 … Chronicle
  // 2202` spells out season 13, but the `E00` says this is a bonus filed *beside* the thirteenth season rather than an episode of it —
  // which is exactly how a standalone film gets numbered next to its parent. A season pack naming no episode at all (`Kimetsu no Yaiba
  // (Season 4)`) makes the opposite claim.
  const releaseStatesEpisodeZero = single === 0
  // Unless the rest of the headline is this entry's name and nothing else, in which case the season is saying where the entry sits
  // rather than which entry it is. `[Erai-raws] High Card 2nd Season - The Flowers Bloom` is the release of `HIGH CARD: THE FLOWERS
  // BLOOM`, an ONA that shipped with the second season, and refusing it cost that entry every row it has.
  const seasonSitsBesideOwnName = releaseStatesSeason && releaseHeadlineNamesTarget(release, titles)
  const noOwnNumberingForSeason = noOwnNumbering && !releaseStatesItsOwnEpisode && !(releaseStatesSeason && !releaseStatesEpisodeZero && !seasonSitsBesideOwnName)
  // Groups that file a whole franchise under one season and number straight through — `[Gecko] Muzik Tiger In the Forest - S01E14`,
  // ToonsHub and geckyzz the same way — are stating a container, not a season. The release's own numbers say so: `absoluteEpisode` is
  // every prior part's length plus the wanted episode, so an episode index equal to it necessarily runs past the end of season 1.
  // "Season 1 episode 14" of a season 1 that ended at 13 does not exist, and the only self-consistent reading left is the one where the
  // number is franchise-absolute and names exactly the episode wanted. Measured across the four corpora: 87 season-2+ entries accept
  // the same release once `S01` is dropped from the title and refuse it while it is there.
  //
  // Narrow on purpose. Only `S01` — a release claiming `S02` for a season-4 target is making a real, wrong claim and stays refused.
  // Only for season-2+ targets, and only when the episode field pins `absoluteEpisode` exactly or a batch range contains it; a
  // neighbouring episode number is not evidence of anything.
  const seasonOneNumbersContinuously = releaseSeason === 1 && want > 1 && abs > 1 && abs !== seasonEp && fieldCovers(field, abs)
  // `To Be Hero X S01E01`: season 1 of one of the target's own unshared titles (`ownTitleSeasonOne`).
  // `BLEACH Thousand-Year Blood War S01E37`: season 1 of a name numbered on through its installments to the key (`nameSeasonOneCountsOn`).
  // The name is read from the line too, as the listing verifier reads it: the parser cuts a number closing the name off as an episode
  // (`The Prince Of Tennis II OVA vs Genius 10 S01`, parsed `... vs Genius` episode 10).
  const ownTitleSeasonOneWaived = releaseSeason === 1 && want > 1 && (ownTitleSeasonOne(target, rawTitle) || ownTitleSeasonOne(target, release) ||
    nameSeasonOneCountsOn(target, release, single))
  // `Monogatari Series Second Season - 01` (TVDB's season 3): the season words are the spelled own name's.
  const otherSeason = releaseSeason > 0 && releaseSeason !== want
  const seasonWordsAreName = otherSeason && seasonWordsOnlyInOwnName(release, maskLiteralTargetTitles(String(release).replace(/_/g, ' '), target))
  // `Fairy Tail S2 - 05` (TVDB's season 5): a season the target's own catalog names declare, with one of its keys (`catalogOwnSeason`),
  // where the target's own season is known (a name's `S3` beside a target of no known season names no key of it), or the installment
  // the catalog name alone gives it (`targetInstallment`: `GANTZ Season 2` of `GANTZ 2`, its one serial prequel `GANTZ`).
  const catalogSeason = otherSeason && (Number(target.seasonHint) > 0
    ? catalogOwnSeason(target, releaseSeason, single) : releaseSeason > 1 && releaseSeason === targetInstallment(target))
  // `Gintama Season 8 | Gintama.` for `Gintama.` (AniList's fourth season, TVDB's eighth): the season the target's own TVDB mapping gives
  // it stands for its own only where the line names the target by an own title of its, punctuation and all, that no related work bears,
  // and names no related work (`namesExactOwnTitle`). TVDB counts specials and side series as seasons and splits cours its own way, so its
  // number alone proves nothing. A number the line states must fit the target's run under that season; no related work may answer to a
  // name of that season nor own a name keyed to it. A season mapping of 1 (TVDB numbering on) is the continuous-numbering waivers' above.
  // The files still prove the episode.
  //
  // A row SeaDex lists under the target's own id (`seadexPinned`) is this entry whatever season its name states: groups number seasons
  // their own way (`[Sylvar] Gintama S10 E01-E12` for AniList's `Gintama.: Shirogane no Tamashii-hen`, `Monogatari (Season 10)` for `Zoku
  // Owarimonogatari`). The pin settles the work, not the file: the walk proves the episode from the torrent's files, and the verifier's
  // own season and sibling doubts stand unless SeaDex's listing names that very file (`seadexProvenFileIndex`).
  const mappedSeason = Number(target.mappedSeason)
  const mappedFrom = Number(target.mappedEpisode) || 1
  const statesInMappedRun = (n) => n == null || (n >= 1 && n <= Number(target.episodes)) || (n >= mappedFrom && n < mappedFrom + Number(target.episodes))
  const mappedSeasonOwn = otherSeason && mappedSeason > 1 && releaseSeason === mappedSeason && releaseStatesSeason && !span &&
    namesExactOwnTitle(release, target) && Number(target.episodes) > 0 &&
    statesInMappedRun(field.single) && statesInMappedRun(field.lo) && statesInMappedRun(field.hi) &&
    !relatedOf(target).some((relation) => titlesOf(relation).some((title) => [explicitSeasonFromTitle(title), seasonTokenFromReleaseTitle(title)].includes(mappedSeason))) &&
    !(target.aliasOwners || []).some((owner) => Number(owner?.id) !== Number(target.anilistId) && Number(String(owner?.key || '').split('|')[1]) === mappedSeason)
  // R221-4: Streaming release filing a standalone 1-ep MOVIE (zero competing aliasOwners) under a franchise
  // `S<N>E00 <ExactUniqueOwnMovieTitle>` slot (`Star Blazers Space Battleship Yamato S13E00 Star Blazers Chronicle 2202`).
  const sxeZeroUniqueMovie = formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) &&
    /(?:^|[^A-Za-z0-9])S\d{1,2}E00(?=$|[^0-9])/i.test(release) && (() => {
      const m = /(?:^|[^A-Za-z0-9])S\d{1,2}E00\b([\s\S]*)$/i.exec(String(release || '').replace(/[._]/g, ' '))
      if (!m) return false
      const afterFold = foldAlnum(m[1])
      const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean)
      const ownTitles = Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : (target?.titles || [])
      return ownTitles.some((lt) => {
        const lk = foldAlnum(lt)
        const words = String(lt || '').trim().split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 2)
        return lk.length >= 18 && words.length >= 4 && afterFold.includes(lk) && !relFolds.some((rf) => rf.includes(lk))
      })
    })()
  if (otherSeason && !noOwnNumberingForSeason && (!partAligned || releaseStatesSeason) && !spanCoversTarget && (!episodeIdMatched || seasonIsExplicit) &&
      !romanIsName && !arabicIsName && !brandDigitIsName && !seasonDigitIsName && !seasonNamesInstallment && !seasonStandsInForPart &&
      !seasonOneNumbersContinuously && !aliasOwnsSeason && !ownTitleSeasonOneWaived && !seasonWordsAreName && !catalogSeason && !mappedSeasonOwn && !seadexPinned && !sxeZeroUniqueMovie &&
      // The season the catalogue files the key in, for an entry read as a first season throughout (benchmarkVerifier.js `keyCatalogSeason`:
      // `One Piece Season 17 (Dress Rosa) - Vol.03` for key 639, TVDB's S17). The files still prove the episode.
      !keyCatalogSeason(target, releaseSeason) &&
      // A season label over the key counted on, in the key's own week, for an entry the catalogue maps no row of (benchmarkVerifier.js
      // `seasonLabelCountsOn`: `PetitCure ~Precure Fairies~ - S01E27` for the fourth season's key 5). The files still prove the episode.
      !(single != null && seasonLabelCountsOn(target, releaseSeason, single, published)) &&
      // R340-1: Bridge-special TV/TV_SHORT/ONA (`PREQUEL` is a SPECIAL/OVA bridge, no direct same-format prequel)
      // in a multi-video Season 2 / S02 pack not naming `<OwnTitle> 2nd Season` leaves verification to manifest proof.
      !(inspectionEra().extraFileProof && !isVideoFilePath(release) && releaseSeason === 2 &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
        !relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target)) &&
        relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && ['SPECIAL', 'OVA'].includes(formatOf(r)) && Number(r?.episodes) >= 1 && Number(r?.episodes) <= 2) &&
        !titles.some((tt) => {
          const fk = foldAlnum(tt)
          return fk.length >= 8 && foldAlnum(release).includes(`${fk}2ndseason`)
        })) &&
      // R343-1: Symbol-suffixed direct 2nd-season TV/TV_SHORT/ONA sequel (`Kamisama Hajimemashita◎` / `Kamisama Kiss◎`
      // after sole direct same-format PREQUEL `Kamisama Hajimemashita` with identical `foldAlnum` and strictly shorter raw title)
      // in a multi-video Season 2 / S02 pack leaves verification to manifest proof.
      !(inspectionEra().extraFileProof && !isVideoFilePath(release) && releaseSeason === 2 &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
        !(Number(target?.seasonHint) > 1) && (() => {
          const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target) && Number(r?.episodes) >= 6)
          if (preqs.length !== 1) return false
          const preqRaws = titlesOf(preqs[0]).map((t) => String(t || '').trim()).filter(Boolean)
          const ownRaws = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].map((t) => String(t || '').trim()).filter(Boolean)
          return ownRaws.some((o) => {
            const ofk = foldAlnum(o)
            return ofk.length >= 8 && /[^A-Za-z0-9\s]$/.test(o) && preqRaws.some((p) => foldAlnum(p) === ofk && o.length > p.length)
          })
        })()) &&
      // R340-3 + R341-1: Split-cour `S01P1-P2` or plain `S01 [BATCH]` combined continuous Season 1 pack for direct same-format sequel.
      !(inspectionEra().extraFileProof && !isVideoFilePath(release) && (releaseSeason == null || releaseSeason === 1) &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
        (/\bS0*1\s*(?:P1\s*[-–—+&]\s*P2|Part\s*1\s*[-–—+&]\s*(?:Part\s*|P)?2)\b/i.test(String(release || '')) ||
         (/\bS0*1\b/i.test(String(release || '')) && !/\bS0*1E\d/i.test(String(release || '')) && /\b(?:batch|complete)\b/i.test(String(release || '')))) &&
        relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target) && Number(r?.episodes) >= 2).length === 1) &&
      // R348-4: Unsuffixed sequel serial (`TV`/`TV_SHORT`/`ONA`, has serial PREQUEL) whose non-video batch carries a
      // unique own literal title (`>= 14` alnum, absent from serial siblings) alongside an explicit `[Season K]` (`K >= 2`).
      !(inspectionEra().extraFileProof && !isVideoFilePath(release) && releaseSeason >= 2 &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 2 &&
        !(Number(target?.seasonHint) > 1) &&
        relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r))) && (() => {
          const serialRels = relatedOf(target).filter((r) => ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r))).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
          const tid = Number(target?.anilistId)
          const serialOwners = new Set((target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(o))).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean))
          const relFk = foldAlnum(release)
          return titles.some((tt) => {
            const fk = foldAlnum(tt)
            return fk.length >= 14 && relFk.includes(fk) && !serialRels.some((rf) => rf.includes(fk)) && !serialOwners.has(fk)
          })
        })()) &&
      // R462-1: Non-video continuous S01 absolute long-span pack (`S01E001-S01E182`) whose upper bound covers
      // prequel + own episodes (`hi >= priorEps + count`): leave season/episode mapping to manifest file proof.
      !(inspectionEra().extraFileProof && !isVideoFilePath(release) && releaseSeason === 1 &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) >= 6 &&
        (() => {
          const s01m = /(?:^|[^A-Za-z0-9])S0*1E0*1\s*[-–—~]\s*(?:S0*1)?E0*(\d{2,4})(?=$|[^0-9])/i.exec(String(release || ''))
          if (!s01m) return false
          const hi = Number(s01m[1])
          const preq = relatedOf(target).find((r) => String(r?.relationType || '').toUpperCase() === 'PREQUEL' && formatOf(r) === formatOf(target) && Number(r?.episodes) >= 4)
          if (!preq) return false
          const prior = Number(target?.subSeriesEpisodes) >= Number(preq.episodes) ? Number(target.subSeriesEpisodes) : Number(preq.episodes)
          return hi >= prior + Number(target.episodes) && hi <= 2000
        })()) &&
      // R483-2: Continuous `S01E<abs>` single-episode release (`S01E95`) whose listing explicitly declares
      // target's season (`wantSeason >= 2`, e.g. `Chibi Godzilla no Gyakushuu 3rd Season`) with no conflicting
      // season >= 2, where `<abs> === target.absoluteEpisode` (`chainEpisodes >= 2`).
      !(inspectionEra().extraFileProof && releaseSeason === 1 && want >= 2 &&
        ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) &&
        Number(target?.chainEpisodes) >= 2 && Number(target?.absoluteEpisode) > seasonEp && Number(target?.absoluteEpisode) > Number(target?.chainEpisodes) &&
        (() => {
          const absEp = Number(target.absoluteEpisode)
          const candNorm = String(release || '').normalize('NFKC')
          if (!new RegExp(`(?:^|[^A-Za-z0-9])S0?1E0*${absEp}(?![0-9])`, 'i').test(candNorm)) return false
          const declaredSeasons = new Set()
          for (const m of candNorm.matchAll(/\b(?:seasons?|saison|stagione|temporada|staffel)\s*0*(\d{1,2})\b/gi)) declaredSeasons.add(Number(m[1]))
          for (const m of candNorm.matchAll(/\b0*(\d{1,2})(?:st|nd|rd|th)\s*season\b/gi)) declaredSeasons.add(Number(m[1]))
          for (const m of candNorm.matchAll(/第\s*0*(\d{1,2})\s*[期季部]/gu)) declaredSeasons.add(Number(m[1]))
          if (!declaredSeasons.has(want) || [...declaredSeasons].some((n) => n >= 2 && n !== want)) return false
          const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
          const heads = new Set(ownAll.map((t) => foldAlnum(stripSeasonWords(String(t)).body)).filter((k) => k.length >= 6))
          const candFold = foldAlnum(candNorm)
          return [...heads].some((h) => candFold.includes(h))
        })()) &&
      !sharedColonHeadSequelSeason414 &&
      !bareDigitSeasonPrequelConfirmed &&
      !altEarlierSeriesOwnTitleSeasonTwo &&
      !prequelSeasonArcContinuationPack &&
      !sideStoryCompletePlusSpPack &&
      !parentSpecialDistinctiveSubPack529 &&
      !slashDeclaredAbsChainPack625 &&
      !directSequelPreqSeriesTwoPack625 &&
      !anthologyPlusBundle626 &&
      !parentBdExtraSub628 &&
      !parentQuotedSubSpan628 &&
      !parentMoviePlusOwn628 &&
      !charPrefixOwnShort629 &&
      !franParenInstBundle629 &&
      !romanInstPair629 &&
      !firstSeasonAmpersandS12Pack632 &&
      !articleRemasteredEditionSpanPack635 &&
      !multiSeasonWithSpecialsParentSubPack635 &&
      !cjkMultiSeasonPlusMovieBox636 &&
      !cjkBoxBonusCompiled637 &&
      !singleVideoNativeBracketOva637 &&
      !headKindMidSub639 &&
      !parentPrefixSwapUniqueSuffix639 &&
      !franchiseHeadUniqueOvaSuffix639 &&
      !franchiseSeasonRangeHead640 &&
      !franchiseCompleteYearSpan641 &&
      !parentOvaPlusOne641 &&
      !ownTitleMultiSeasonSpanS01Pack642 &&
      !exactAmpDashSubtitleExactYearMovie642 &&
      !exactFullNativeTitleExactYearMovie642 &&
      !parentCompletePackSideMovie643 &&
      !prequelTvPlusMovieSpBundle645 &&
      !anthologyPlusNumberedAlias645 &&
      !pairedRomanOvaBundle647 &&
      !movieInsertedBeforeColonHeadOrdinal649 &&
      !relatedTvFirstMovieNumberedOne649 &&
      !standaloneTimecodeTitle650 &&
      !leadingStoryPrefixDropped650 &&
      !movieChainYearSpanPack650 &&
      !multiFilmAnimationAnthology651 &&
      !relatedMovieBdPack653 &&
      !parentPlusSpecialPack653 &&
      !parentPlusSequelPack698 &&
      !parentShortTvBdPack653 &&
      !prequelColonHeadBdPack654 &&
      !franchiseYearSpanOvaPack654 &&
      // R708-3: TV/ONA sequel carrying a distinctive symbol-suffixed native title (`妖怪ウォッチ♪`) verbatim in
      // a TVDB-season-numbered pack listing (`Show.S05... (… / 妖怪ウォッチ♪)`) whose native title does not appear
      // in any related serial TV/ONA sibling: let the pack reach manifest verification (`symbolSuffixedNativeTitleTvdbSeasonPackFile`).
      !(packsAreAcceptable(target) && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) &&
        Number(target?.episodes) >= 12 && Number(releaseSeason) >= 2 && field.single == null &&
        (target?.relatedTitles || []).some((r) => ['PREQUEL', 'PARENT'].includes(r?.relationType) && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r))) &&
        (() => {
          const relSerialTitles = (target?.relatedTitles || [])
            .filter((r) => ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
            .flatMap((r) => r?.titles || [])
            .map((t) => String(t || '').trim())
          const candRaw = String(release || '')
          return (target?.nativeTitles || []).some((nt) => {
            const s = String(nt || '').trim()
            if (s.length < 4 || !/[♪☆★♡♥♫♩!！?？]$/.test(s)) return false
            if (!candRaw.includes(s)) return false
            return !relSerialTitles.some((rt) => rt.includes(s))
          })
        })())) {
    // The season gate finally says so. Until now `SkipReason` had no season word at all, so a season mismatch was reported as
    // `wrong_episode` and the defect was invisible from inside the resolver — the reason every measurement of it had to come from a
    // checker re-deriving season independently.
    return { ok: false, reason: 'wrong_season' }
  }

  const allowed = allowedSearchEpisodes(target)
  let epField = field
  // Anitomy reads a run (`Show - 01 ~ 04`, `Show - Episodes 13 - 15`) as its first episode: the run the title states is the field. Not
  // a count before a padded episode (`Show - 2 - 03`).
  const titleRun = epField.single != null && titleSpan
  if (titleRun && titleRun.lo === epField.single && titleRun.hi > titleRun.lo &&
    !new RegExp(String.raw`(?<!\d)${titleRun.lo}\s*[-–—~]\s*0\d`).test(release)) epField = { single: null, lo: titleRun.lo, hi: titleRun.hi }
  // A run stated in TVDB's syntax at both ends (`Against.The.Sky.Supreme.(Ni.Tian.ZhiZun).S01E001-S01E253`), the parser's one number lying
  // outside it (it read `0`): the stated run is the field.
  else if (titleRun && titleRun.hi > titleRun.lo && !(epField.single >= titleRun.lo && epField.single <= titleRun.hi) &&
    new RegExp(String.raw`(?:^|[^A-Za-z0-9])S\d{1,2}E0*${titleRun.lo}\s*[-–—~]\s*(?:S\d{1,2})?E0*${titleRun.hi}(?![0-9])`, 'i').test(release)) {
    epField = { single: null, lo: titleRun.lo, hi: titleRun.hi }
  }
  // R267-1: Dual-numbered seasonal(absolute) range (`Episodes 01(22) - 04(25)`): anitomy reads only the trailing
  // `- 04` as `epField.single === titleRun.hi`; restore the full `{ lo, hi }` range.
  else if (titleRun && titleRun.hi === epField.single && titleRun.hi > titleRun.lo &&
    new RegExp(String.raw`(?<!\d)0*${titleRun.lo}\s*\(\s*0*\d{1,4}\s*\)\s*[-–—~]\s*0*${titleRun.hi}\s*\(\s*0*\d{1,4}\s*\)`).test(release)) {
    epField = { single: null, lo: titleRun.lo, hi: titleRun.hi }
  }
  // R272-1: Zero-padded unseparated span (`Gudetama 001 - 100 [720p] [Batch]`, `Show 01 - 24 [Batch]`): anitomy
  // reads the leading zero-padded `001` as a season and `- 100` as `epField.single === titleRun.hi`; a zero-padded
  // lower bound (`0+lo - hi`) is an episode span, never `<Season> - <Episode>` (`Show 2 - 03` has no leading zero).
  else if (inspectionEra().extraFileProof && titleRun && titleRun.hi === epField.single && titleRun.hi > titleRun.lo &&
    new RegExp(String.raw`(?<!\d)0+${titleRun.lo}\s*[-–—~]\s*0*${titleRun.hi}(?!\d)`).test(release)) {
    epField = { single: null, lo: titleRun.lo, hi: titleRun.hi }
  }
  // R711-1: Romance-language episode span (`01 a 06 Sub Español`, `01 à 12 VOSTFR`, `01 al 13 Completo`):
  // anitomy reads `01 a` into the title and `06` as `epField.single`; restore the full `{ lo, hi }` range on non-video packs.
  if (inspectionEra().extraFileProof && epField.single != null && !titleSpan && !isVideoFilePath(release) && Number(target?.episodes) >= 2) {
    const romSpan = new RegExp(String.raw`(?<!\d)0*(\d{1,3})\s+(?:a|à|al)\s+0*${epField.single}(?!\d)`, 'i').exec(String(release || ''))
    if (romSpan) {
      const lo = Number(romSpan[1])
      const hi = Number(epField.single)
      if (lo >= 1 && hi > lo && hi <= 2000 &&
          (/\b(?:sub\s*español|sub\s*espanol|español|espanol|castellano|latino|vostfr|portugu[eê]s|pt[- ]?br|sub\s*ita|italiano|completo|completa)\b/i.test(String(release || '')) ||
            (lo === 1 && hi === Number(target.episodes)))) {
        epField = { single: null, lo, hi }
      }
    }
  }
  // R711-2: 1-ep numbered `MOVIE` carrying `<Head> Movie <N>` (`N >= 2`) as an own literal title/synonym
  // (`Meitantei Holmes Movie 02`), released with a dash before the movie ordinal (`[R-Raws] Meitantei Holmes Movie - 02`):
  // anitomy lifts `- 02` as `epField.single === 2`; recognize `<Head> Movie - <N>` as the movie's own ordinal (episode 1).
  if (inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' &&
      Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
      epField.single != null && epField.single >= 2 && epField.single <= 30) {
    const num711 = Number(epField.single)
    const relNorm711 = String(release || '').normalize('NFKC').replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
    const movDashM = new RegExp(String.raw`^(.+?)\s+(?:movie|film)\s*[-–—]\s*0*${num711}(?!\d)(?!\s*[-~&+,]\s*\d)`, 'i').exec(relNorm711)
    if (movDashM) {
      const headFold = foldAlnum(movDashM[1])
      if (headFold.length >= 6 && ownTitleList(target).some((t) => {
        const tm = new RegExp(String.raw`^(.+?)\s+(?:movie|film)\s+0*${num711}\s*$`, 'i').exec(String(t || '').normalize('NFKC').trim())
        return tm && foldAlnum(tm[1]) === headFold
      })) {
        return { ok: true, episode: 1 }
      }
    }
  }
  // A pack's plural episode count (`Doraemon (1979) - 280 episodes - English subtitles [v2][BATCH]`): anitomy lifts the count as a single
  // episode number (`ep: 280`). On a non-video pack line with no span, clear it so the torrent's files decide the episode.
  if (epField.single != null && epField.single >= 2 && !titleSpan &&
      !/\.(?:mkv|mp4|m4v|avi|m2ts|ts|webm|ogm|wmv|flv|mov|rmvb)$/i.test(release) &&
      new RegExp(String.raw`(?<!\d)0*${epField.single}\s+(?:episodes|eps)\b`, 'i').test(release) &&
      !new RegExp(String.raw`(?:S\d{1,2}E|\b(?:ep|episode)\.?\s*)0*${epField.single}(?!\d)`, 'i').test(release)) {
    epField = { single: null, lo: null, hi: null }
  }
  // `Show - 00` names a first key TVDB files as a special before its S01E01: the prologue a group numbers 0.
  // R271-1: Also when a 1-ep Prologue extra (`GOD EATER Prologue`) is released as `<Series> - 00 (Prologue...)`
  // with both the target title and release line explicitly stating `Prologue` and no rival Prologue extra relation.
  const declaredPrologueZero = inspectionEra().extraFileProof &&
    ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) && Number(target?.episodes) === 1 && Number(target?.nextEpisode) === 1 &&
    ownTitleList(target).some((t) => /\bprologue\b/i.test(String(t || ''))) &&
    /\bprologue\b/i.test(String(release || '')) &&
    !relatedOf(target).some((r) => Number(r?.id) !== Number(target?.anilistId) && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)) &&
      titlesOf(r).some((t) => /\bprologue\b/i.test(String(t || ''))))
  if (epField.single === 0 && (prologueFirstKey(target) || sxeZeroUniqueMovie || declaredPrologueZero)) return { ok: true, episode: 1 }

  // The "episode" is the show's own name. Numbered film series ("Break Blade 5") end in a digit that anitomy reports as the episode, so
  // the correct release resolves to episode 5 for a target whose only episode is 1 and is thrown out. Measured on Break Blade 5: this
  // rejected both copies of the right film — including the only seeded one — and left a dead 0-seeder row that happened to omit the
  // number.
  //
  // Once the digit is understood as title text the release states no episode at all. A single-entry work is fully identified by its
  // title, so that is enough to resolve it; anything longer keeps the ordinary pack rules, because an unnumbered file from a 12-episode
  // show really is ambiguous.
  //
  // Donghua season packs are the multi-ep cousin of the same mistake: anitomy reads the trailing season digit of `Wo Shi Da Shenxian 2`
  // as episode 2, `numberBelongsToTitle` clears it, and the release then dies as an unnumbered 16-episode show. When that digit is also
  // the season the target wants, the release has named the season — accept it. …unless the release *also* states that number as its own
  // episode. `numberBelongsToTitle` answers "is this digit a word of the title", and its own comment names the assumption that makes it
  // safe: "there the parsed episode is 5, which is not a word of the title at all." That holds only while the two numbers differ. When
  // they coincide — `Boku no Hero Academia 2 - 02`, `No. 6 - 06` — the digit is doing both jobs, the waiver below wiped the episode,
  // and the row was then handed over as *whatever episode was asked for*: want 1 returned episode 1, want 3 returned episode 3, from
  // the same episode-2 file. 279 entries in the MAL-top corpus have a bare trailing number ≤ their episode count, several in the top
  // 100.
  //
  // The discriminator is a **dash-delimited** episode token equal to that number — the fansub
  // convention, and the only position where a standalone number unambiguously means "episode".
  //
  // Narrow on purpose, in both directions it could have gone wrong. Asking `explicitEpisodeFromTitle` reads `3x3 Eyes` as season 3
  // episode 3 (an SxxExx shape) and refused the only rip of `3x3 EYES Seima Densetsu`. Counting delimited occurrences of the digit
  // instead double-counts a bilingual release, because `… Wo Shi Da Shenxian 2 … (I Am a Great God 2)` states the season number once
  // per language and neither is an episode. Requiring the dash form leaves both alone, along with every other case this branch exists
  // for: the `[01-16]` pack (a range, not a dash-episode), `Break Blade 5`, `Towa no Quon 3`, `Digimon Adventure tri. 3`, and `Teekyuu
  // 8 Specials - 01` (episode 1, not the 8 asked about). A missed detection just leaves the old behaviour; a false one refuses a
  // legitimate release, so erring narrow is the safe direction.
  //
  // Deliberately not folded into `numberBelongsToTitle`: the other callers ask about the
  // *season* digit, where `2` in `Boku no Hero Academia 2 - 02` really is the show's name and
  // must keep passing. This is only true of the episode question.
  //
  // One thing the dash form alone cannot tell apart: a release that names the work by a subtitle *starting* with that number.
  // `[AnimeBassMe] Detective Conan OVA 02 - 16 Suspects!?` puts `- 16` where an episode goes, but the 16 opens the title of the entry
  // being asked for (`Meitantei Conan: 16 Nin no Yougisha` / `16 Suspects!?`) — the episode is the `02` before it. So the word after
  // the number decides: a real episode token is followed by a tag, a bracket or the end of the line, never by a word the entry's own
  // title carries next to that same number.
  //
  // Letters only in the captured word — punctuation the release decorates it with (`16 Suspects!?`) is not in the AniList spelling
  // (`Case Closed: 16 Suspects`), and carrying it into the comparison below made the phrase never match.
  const dashEpisode = epField.single == null ? null : new RegExp(`[\\s_.]-\\s*0*${epField.single}(?![\\dA-Za-z\\-~])(\\s+[A-Za-z]+)?`).exec(String(release))
  const wordAfterDashEpisode = dashEpisode?.[1]?.trim()
  const numberOpensATitlePhrase = !!wordAfterDashEpisode && titles.some((t) => new RegExp(
    `(?:^|[^\\dA-Za-z])0*${epField.single}\\s+${wordAfterDashEpisode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(String(t || '')))
  // The episode written in the letter form, `S01E03`. Read once, for both halves of the question below.
  const sxeDigits = /(?:^|[^A-Za-z0-9])S\d{1,2}E(\d{1,3})(?![0-9])/i.exec(String(release))?.[1]
  const sxeEpisode = sxeDigits == null ? null : Number(sxeDigits)
  // `SxxEyy` is the second position where a standalone number unambiguously means "episode", and the round that wrote the dash form
  // said so in as many words — it just had no reader for this one on the episode side.
  //
  // It matters when the entry's own name *ends* in the digit the release is numbering. `Thunder 3 S01E03`: the release carries the
  // whole form `Thunder 3`, and the parsed episode 3 is also a word of that title, so `numberBelongsToTitle`'s stated assumption —
  // "there the parsed episode is 5, which is not a word of the title at all" — does not hold, and the waiver below wiped the episode
  // and handed the file over as episode 1. Ten rows of `Thunder 3` on one corpus, all of them `E03`; `E05` and `E09` were refused
  // correctly, which is what shows the digit rather than the episode count is the cause.
  //
  // Keyed on the letter form only, for the reason the season half already records: reading the `NxN` shape as well takes `3x3 Eyes` for
  // season 3 episode 3 and refuses the only rip of `3x3 EYES Seima Densetsu`. `3x3` carries no `S`/`E`, so it never matches here.
  const cjkEpisode = epField.single > 0 && new RegExp(String.raw`第\s*0*${epField.single}\s*[話话集回]`, 'u').test(String(release).normalize('NFKC'))
  const digitIsAlsoAStatedEpisode = (!!dashEpisode && !numberOpensATitlePhrase) || (epField.single > 0 && sxeEpisode === epField.single) || cjkEpisode

  // The other half of the same question, for the last-resort waiver at the end of this function. `digitIsAlsoAStatedEpisode` only
  // recognises the fansub `- 05` form, so the whole `SxxExx` convention walked straight past it: after round 6 this single path was
  // still 949 of the 1,454 bad accepts left across three corpora — 63%, more than every other gate combined — on 80 entries.
  //
  // `[Kirika] Shinseiki Evangelion (1995) - S01E16` was handed over for `Evangelion Movie: Air / Magokoro wo, Kimi ni`; `[SCY] Violet
  // Evergarden (2018) - S01E13` for the Gaiden film; `[Judas] Youjo Senki - S02E06` for `Youjo Senki Movie`. A release that spells out
  // `S01E16` is naming the sixteenth episode of a numbered run, and an entry with a single instalment has no sixteenth episode — the
  // same sentence the season half already turned on, with one word changed.
  //
  // Keyed on the **letter form only**. `explicitEpisodeFromTitle` would also read the `NxN` shape, and that is the trap the round-6
  // comment records: it takes `3x3 Eyes` for season 3 episode 3 and refuses the only rip of `3x3 EYES Seima Densetsu`. The dashed form
  // is already `digitIsAlsoAStatedEpisode`'s job.
  //
  // Episode zero keeps the waiver, and that carve-out is not a guess — it is the shape the waiver was written for. Crunchyroll files a
  // standalone film as episode zero beside its parent season, and VARYG rips carry it through verbatim: `given S17E00 given The Movie
  // To the Sea` really is `Given: Umi e`, `One Piece S36E00 ONE PIECE FAN LETTER` really is that special, and `Star Blazers … S13E00 …
  // Chronicle 2202` is the motivating case itself. Ten such rows sit in the audit; the precision oracle counts them as season
  // violations because 17 != 1, but every one is a correct accept.
  //
  // Only the single-episode branch reaches here — a `S01E01-E12` batch parses as a range
  // and is adjudicated above — so this cannot refuse a pack.
  const releaseNumbersItselfIntoASeason = sxeEpisode != null && sxeEpisode > 0
  // A parsed number standing nowhere an episode goes (`Show 06 - 20min Walk, 2 Bedrooms`: a word of the episode's title) gives way
  // to the key's number the listing verifier reads closing the name.
  const named = epField.single != null && !digitIsAlsoAStatedEpisode && sxeEpisode == null ? statedEpisode(release, target) : null
  if (named != null && named !== epField.single && (named === seasonEp || allowed.includes(named))) epField = parseEpisodeField(String(named))

  if (epField.single != null && epField.single !== seasonEp && !allowed.includes(epField.single) && !digitIsAlsoAStatedEpisode &&
      numberBelongsToTitle(release, target.titles, epField.single)) {
    if (Number(target.latestAired) <= 1) return { ok: true, episode: seasonEp }
    if (epField.single === releaseSeason && releaseSeason === want) return { ok: true, episode: seasonEp }
    epField = parseEpisodeField(undefined)
  }
  // R342-2: A numeric range literally embedded inside the target's own title (`Tatsuki Fujimoto 17-26` -> anitomy
  // `episode_number: ['17', '26']`): strip that title range from a copy of the release and re-read any actual
  // episode range (`- 01 ~ 08`) or explicit single (`- 02` / `S01E02`), else clear `epField` so pack files decide.
  if (inspectionEra().extraFileProof && epField.single == null && epField.lo != null && epField.hi != null &&
      !episodeFieldCoversTarget(seasonEp, allowed, epField)) {
    const lo = epField.lo
    const hi = epField.hi
    const titleRangeRe = new RegExp(String.raw`(?:^|\D)0*${lo}[\s._\-–—~]+0*${hi}(?!\d)`)
    const inOwnTitle = (target.titles || []).some((t) => titleRangeRe.test(String(t || '')))
    if (inOwnTitle) {
      const stripped = String(release || '').replace(new RegExp(String.raw`(?<!\d)0*${lo}[\s._\-–—~]+0*${hi}(?!\d)`, 'g'), ' ')
      const realSpan = /(?:[-–—]\s*|\bS\d{1,2}E)0*(\d{1,3})\s*[-~–—]\s*(?:E)?0*(\d{1,3})(?!\d)/i.exec(stripped)
      const realSxe = /\bS\d{1,2}E0*(\d{1,3})(?!\d)/i.exec(stripped)
      const realDash = /(?:\s[-–—]\s*|\b(?:ep|episode)\.?\s*)0*(\d{1,3})(?:v\d+)?(?=\s*(?:[\[(|.]|$))/i.exec(stripped)
      if (realSpan && Number(realSpan[2]) >= Number(realSpan[1])) {
        epField = { single: null, lo: Number(realSpan[1]), hi: Number(realSpan[2]) }
      } else if (realSxe) {
        epField = parseEpisodeField(realSxe[1])
      } else if (realDash) {
        epField = parseEpisodeField(realDash[1])
      } else {
        epField = parseEpisodeField(undefined)
      }
    }
  }
  // R343-3: Anitomy reads `(Arcs 01-10)` as `episodeNumber: ['01', '10']`; an explicit `Arcs? lo-hi` label
  // counts story arcs, never episodes, so clear `epField` and let manifest arc subfolders decide.
  if (inspectionEra().extraFileProof && epField.single == null && epField.lo != null && epField.hi != null &&
      !episodeFieldCoversTarget(seasonEp, allowed, epField) &&
      new RegExp(String.raw`\barcs?\s*0*${epField.lo}\s*[-–—~]\s*0*${epField.hi}(?!\d)`, 'i').test(String(release || ''))) {
    epField = parseEpisodeField(undefined)
  }
  // R173-1: A double-zero brand token inside a target's own literal title (`Mobile Suit Gundam 00 Special Edition`)
  // is parsed by anitomy as `episodeNumber: "00"` (`epField.single === 0`), which `numberBelongsToTitle` skips (`n <= 0`).
  // When `00` sits inside a literal target title spelled verbatim in the release (and no explicit SxxE00 / Ep 00 / `- 00`
  // episode 0 is stated), clear that spurious `0` and read any Roman/Arabic installment numeral (`I`/`II`/`III` or `1..N`)
  // immediately following that literal title on a multi-episode OVA/SPECIAL/ONA.
  if (inspectionEra().extraFileProof && epField.single === 0 && epField.single !== seasonEp && !allowed.includes(0) &&
      !digitIsAlsoAStatedEpisode && String(parsed.episodeNumber || '').trim() === '00' &&
      explicitEpisodeFromTitle(release)?.episode !== 0 && !/(?:^|[^\p{L}\d])(?:ep(?:isode)?\.?\s*|[-–—]\s*)00(?![\d])/iu.test(release)) {
    const hayZero = foldAlnum(release)
    const zeroTitleMatch = (target.titles || []).some((t) => {
      const s = String(t || '').trim()
      return /(?:^|\D)00(?:\D|$)/.test(s) && foldAlnum(s).length >= 8 && hayZero.includes(foldAlnum(s))
    })
    if (zeroTitleMatch) {
      epField = parseEpisodeField(undefined)
      const count = Number(target.episodes)
      if (['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) && count >= 2 && count <= 12) {
        const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 }
        const rawList = [...new Set([...(target.rawSearchTitles || []), ...(target.titles || [])])].map((t) => String(t || '').trim()).filter((t) => t.length >= 8 && /(?:^|\D)00(?:\D|$)/.test(t)).sort((a, b) => b.length - a.length)
        const spacedRel = String(release).replace(/[._]/g, ' ')
        for (const lt of rawList) {
          const esc = lt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
          const rm = new RegExp(`${esc}\\s+(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I|0*[1-9]\\d?)(?=[\\s\\-–—([\\]|]|$)`, 'i').exec(spacedRel)
          if (!rm) continue
          const tok = rm[1]
          const val = /^\d+$/.test(tok) ? Number(tok) : (tok === tok.toUpperCase() ? ROMAN[tok] : null)
          if (val && val >= 1 && val <= count) {
            epField = parseEpisodeField(String(val))
            break
          }
        }
      }
    }
  }
  // R137-5: Non-video batch of a numbered sequel extra (`... Nandemo Shitsumonbako! 2 (BD 720p)` for `...: Naze Nani Shana 2`)
  // where anitomy lifts the sequel digit (`2`) closing a >=20-char >=4-word own literal title/synonym (with JP `to` <-> `&`/`and`
  // equivalence) as a single episode number: clear `epField` so the batch's files decide the episode.
  if (epField.single != null && epField.single >= 2 && epField.single !== seasonEp && !allowed.includes(epField.single) &&
      !digitIsAlsoAStatedEpisode && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) && Number(target.episodes) >= 2 &&
      !/\.(?:mkv|mp4|m4v|avi|m2ts|ts|webm|ogm|wmv|flv|mov|rmvb)$/i.test(release) &&
      !new RegExp(String.raw`(?:S\d{1,2}E|\b(?:ep|episode)\.?\s*|[-–—]\s*)0*${epField.single}(?!\d)`, 'i').test(release)) {
    const seq = epField.single
    const rawTitles = Array.isArray(target.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : (target.titles || [])
    const hasTrailingSeq = rawTitles.some((t) => new RegExp(String.raw`\s${seq}\s*$`).test(String(t || '').trim()))
    if (hasTrailingSeq) {
      const normConj = (s) => foldAlnum(String(s || '').replace(/\s+(?:to|and)\s+|\s*&\s*/gi, ' to '))
      const beforeSeqMatch = new RegExp(String.raw`^(.*?)\s+${seq}(?=\s*(?:[\[(|]|$))`).exec(String(release).replace(/[._]/g, ' '))
      if (beforeSeqMatch) {
        const headNorm = normConj(beforeSeqMatch[1])
        const longOwnMatch = rawTitles.some((t) => {
          const clean = String(t || '').trim()
          const words = clean.toLowerCase().match(/[a-z]{2,}/g) || []
          const nk = normConj(clean)
          return words.length >= 4 && nk.length >= 20 && headNorm.includes(nk)
        })
        if (longOwnMatch) epField = parseEpisodeField(undefined)
      }
    }
  }

  // Same shape when anitomy returns the CJK season counter as the episode field (`"2部"`). `parseEpisodeField` already clears it to "no
  // episode", but a bare Arabic digit that equals the lifted season — and that season is this installment — is the same claim without
  // the counter glyph. Consult the season reading before trusting the episode.
  if (seasonNamesInstallment && epField.single === releaseSeason) {
    if (Number(target.latestAired) <= 1) return { ok: true, episode: seasonEp }
    epField = parseEpisodeField(undefined)
  }

  // "season 1 & 2" / "S01-S04": anitomy lifts one of the span digits as `episodeNumber` (Kaiju → ep 2, season 1). That digit names a
  // season the pack covers, not an episode inside it. Clear it so the soft-pack path can accept for the wanted seasonal ep. A real
  // episode range on the title (`01-24`) keeps its own meaning via `releaseEpisodeSpan` and is left alone.
  if (epField.single != null && span && epField.single >= span.lo && epField.single <= span.hi && !titleSpan) epField = parseEpisodeField(undefined)
  // R450-1: Bracketed `[A of B]` / `(A of B)` batch count (`[50 of 50]`, `[12 of 24]`): anitomy lifts `A` as single episode `A`,
  // while `releaseEpisodeSpan` proved it is a `1..A` batch span. Promote `epField` to that span so `1..A` accepts and `> A` rejects.
  if (epField.single != null && titleSpan && titleSpan.lo === 1 && epField.single === titleSpan.hi && !isVideoFilePath(release) &&
      new RegExp(`[\\[(]\\s*0*${titleSpan.hi}\\s+of\\s+0*\\d{1,4}\\s*[\\])]`, 'i').test(String(release || ''))) {
    epField = { single: null, lo: titleSpan.lo, hi: titleSpan.hi }
  }
  // R460-2: Korean season marker `시즌 <N>` (`Turning Mecard W Season 1 / 터닝메카드 W 시즌 1 (KOR)`): anitomy lifts
  // the Korean season digit `N` as single episode `N`. Clear `epField` when no explicit episode marker is stated.
  if (inspectionEra().extraFileProof && epField.single != null && !titleSpan && !isVideoFilePath(release) &&
      new RegExp(`시즌\\s*0*${epField.single}(?!\\d)`).test(String(release || '')) &&
      !/(?:\d+\s*화|\b(?:Episode|Ep\.?|E)\s*0*\d)/i.test(String(release || ''))) {
    epField = parseEpisodeField(undefined)
  }
  // The whole span lifted as a run (`[Seasons 06-09]`, `Seasons 1+2`, `Season 1-4+OVAs` read as episodes 6-9 / 1-2 / 1-4), a span holding
  // the target's season: the seasons the pack covers, no episodes of them. Its files prove the episode. Not for a single-entry work with
  // no season of its own, whose film-index reading of the run stands (`Detective Conan Seasons 1-5 + Movies` for a Conan film).
  // Nor for a name stating an episode of its own besides the span (`Sailor Moon Crystal (... Seasons 1-2) II - 03`: one episode of the
  // second season, which the span reading had hidden; batch-5 gate r13_rom): only a name with no episode is the seasons' pack.
  if (epField.single == null && epField.lo != null && spanCoversTarget && epField.lo === span.lo && epField.hi === span.hi && span.lo < span.hi &&
      !titleSpan && (wantSeason > 0 || !(Number(target.latestAired) <= 1)) && explicitEpisodeFromTitle(release)?.episode == null) {
    epField = parseEpisodeField(undefined)
  }
  // R233-1 + R300-1 + R416-3: Non-video cross-season episode span (`S01E001-S02E093`, `S01E01-S03E24`, `S01E001-S11E145`)
  // covering `effWantSeason` (including unsuffixed first-season serials with a same-format SEQUEL) and `seasonEp`:
  // anitomy lifts only one endpoint episode, causing `wrong_episode`. Clear `epField` AND mark `crossSeasonEpSpanPack`
  // so the bare-episode fallback below does not re-read `S01E001` as ep 1.
  const firstSeasonWithSequel416 = ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 6 &&
    !relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target)) &&
    relatedOf(target).some((r) => r?.relationType === 'SEQUEL' && formatOf(r) === formatOf(target))
  const effWantSeason416 = wantSeason >= 1 ? wantSeason : (firstSeasonWithSequel416 ? 1 : 0)
  // R416-2 + R461-2 + R463-1 + R707-2: Non-video season pair (`Infinity Nado 1&2 (战斗王之飓风战魂Ⅰ&Ⅱ)`, `Nyuru Nyuru!! Kakusen-kun 1+2 (complete)`,
  // `Growing Up (天天成长记) 1&2 (CHN)`, `Nippon-ichi no Otoko no Tamashii [日本一の男の魂] 1-2`): anitomy lifts `1&2`/`1+2`/`1-2` as episode range `[1, 2]`, causing `wrong_episode`; clear `epField` so manifest subfolders/parts decide.
  if (!isVideoFilePath(release) && epField.single == null && epField.lo === 1 && epField.hi === 2 &&
      (!titleSpan || (titleSpan.lo === 1 && titleSpan.hi === 2)) &&
      (effWantSeason416 === 1 || effWantSeason416 === 2) &&
      /(?:^|[\s._\-\]])0*1\s*[&+\-–~]\s*0*2(?=\s*(?:[\[(]|$))/.test(String(release || '')) &&
      (/(?:Ⅰ|I)\s*[&+]\s*(?:Ⅱ|II)/u.test(String(release || '')) ||
        (Number(target?.episodes) >= 12 && (/\b(?:complete|batch)\b/i.test(String(release || '')) ||
          [...(target?.nativeTitles || []), ...relatedOf(target).filter((r) => ['PREQUEL', 'SEQUEL'].includes(r?.relationType) && formatOf(r) === formatOf(target)).flatMap((r) => [...(r?.nativeTitles || []), ...(r?.titles || [])])].some((nt) => {
            const k = String(nt || '').replace(/\s*(?:2|II|２|第[2二][季期部])\s*$/i, '').replace(/[\s\p{P}\p{S}]+/gu, '')
            return k.length >= 3 && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(k) && String(release || '').replace(/[\s\p{P}\p{S}]+/gu, '').includes(k)
          }))))) {
    epField = parseEpisodeField(undefined)
  }
  let crossSeasonEpSpanPack = false
  if (!isVideoFilePath(release) && effWantSeason416 >= 1 && Number.isFinite(seasonEp) && seasonEp >= 1) {
    const csM = /(?:^|[^A-Za-z0-9])S0*(\d{1,2})E0*(\d{1,4})\s*[-~–]\s*S0*(\d{1,2})E0*(\d{1,4})(?=$|[^0-9])/i.exec(String(release || ''))
    if (csM) {
      const s1 = Number(csM[1]), e1 = Number(csM[2]), s2 = Number(csM[3]), e2 = Number(csM[4])
      if (s1 >= 1 && s2 > s1 && effWantSeason416 >= s1 && effWantSeason416 <= s2 &&
          (effWantSeason416 > s1 || seasonEp >= e1) && (effWantSeason416 < s2 || seasonEp <= e2)) {
        epField = parseEpisodeField(undefined)
        crossSeasonEpSpanPack = true
      }
    }
  }
  // R544-2: Long-running TV/TV_SHORT (`>=50` eps) `N Memories/Episodes/Best/Selected/Classic Collections` non-video pack
  // where Anitomy falsely lifts the item-count `N` before `Memories Collections` as `episode_number`; when `filesPending`
  // is true, clear `epField` so manifest proof can select the exact file (`[NanakoRaws] Doraemon 30 Memories Collections`).
  if (!isVideoFilePath(release) && epField.single != null &&
      ['TV', 'TV_SHORT'].includes(formatOf(target)) && Number(target?.episodes) >= 50 &&
      new RegExp(`(?:^|\\s)0*${epField.single}\\s+(?:memories|episodes?|best|selected|classic|ep)\\s+collections?\\b`, 'i').test(String(release || ''))) {
    epField = parseEpisodeField(undefined)
  }

  // R115-6 / R116-2 / R116-5 / R117-3 / R118-3 / R119: Collection packs, theatrical shorts, compiled extras/2-part movies,
  // anthology main-title releases, unaired next-ep own-titled extras, and parent OVA `+ SP` / `Series + Movie` packs leave
  // episode selection to files / verifier.
  if (mkCollectionPack || tvOrdPack || movieShortOwn || multiParentMovieSpec || cjkFullCountCompiled ||
      colonHeadUniqueSub || anthologyProjectMain || compiledTwoPartMovie || unairedNextEpOwnExtra ||
      parentOvaSpPack || seriesPlusMoviePack || yearTitledAnthology || dualScriptAnthology ||
      colonShortStory || akaParenPack || numMovUniqueSub || solePreqTvOva ||
      franchiseColS1 || seqTvEp0Ova || preqPlusSubOva || parentOwnExtraSeq || parentMovSubSpec || altTvMoviePack ||
      parentExtraWordPack || partMoviePack || parentSubSpecPack || franMovVerbSub || parentQualExtraPack ||
      parentMovOwnSingle || numFranMovSubSingle || ovaChainSeasonPack || parentPlusBonusPack || shinNewExtraPack ||
      parentFranOwnSubPack || preqBareSubfolderPack || franMovYrSpecPack || flatContinuousOnaChainPack ||
      franAnthologyPackSpec || parentOnaS01OverflowPack || parentArcAnthologySpec || sameTitleSeqPrologue ||
      parentOverflowSingleEpSpec || preqFranCompleteSpec || annualFranMovPack || franPluralMovPack || parentOmakesRangePack || parentOmittedSubExtra || cjkSeriesOrdinalRemake || slashDeclaredAbsChainPack625 || directSequelPreqSeriesTwoPack625 || anthologyPlusBundle626 || parentBdExtraSub628 || parentQuotedSubSpan628 || parentMoviePlusOwn628 || charPrefixOwnShort629 || franParenInstBundle629 || romanInstPair629 || firstSeasonAmpersandS12Pack632 || articleRemasteredEditionSpanPack635 || multiSeasonWithSpecialsParentSubPack635 || cjkMultiSeasonPlusMovieBox636 || cjkBoxBonusCompiled637 || singleVideoNativeBracketOva637 || headKindMidSub639 || parentPrefixSwapUniqueSuffix639 || franchiseHeadUniqueOvaSuffix639 || franchiseSeasonRangeHead640 || franchiseCompleteYearSpan641 || parentOvaPlusOne641 || ownTitleMultiSeasonSpanS01Pack642 || exactAmpDashSubtitleExactYearMovie642 || exactFullNativeTitleExactYearMovie642 || parentCompletePackSideMovie643 || prequelTvPlusMovieSpBundle645 || anthologyPlusNumberedAlias645 || pairedRomanOvaBundle647 || movieInsertedBeforeColonHeadOrdinal649 || relatedTvFirstMovieNumberedOne649 || standaloneTimecodeTitle650 || leadingStoryPrefixDropped650 || movieChainYearSpanPack650 || multiFilmAnimationAnthology651 || relatedMovieBdPack653 || parentPlusSpecialPack653 || parentPlusSequelPack698 || parentShortTvBdPack653 || prequelColonHeadBdPack654 || franchiseYearSpanOvaPack654) return accept()
  // SeaDex / AnimeTosho batch rows often omit a single episode token.
  if (seadexAllowsMissingEpisode(epField, { seadex, host: opts.host, episodeAddressed: opts.episodeAddressed, seasonEp })) return { ok: true, episode: seasonEp }

  if (epField.single == null && epField.lo == null) {
    const packTitle = release
    // A single-entry work carries no episode number because there is only one thing to number — a film is identified by its title
    // alone, which this release has already had to match to get here. Without this the only acceptances came from the SeaDex /
    // AnimeTosho id-addressed tolerance above, so the *same* film offered by Nyaa was refused: on Break Blade 5 that left one dead
    // 0-seeder AnimeTosho row standing while the seeded Nyaa copy of the identical release was discarded.
    //
    // Numbered film series are the exception. `Towa no Quon 3` is its own AniList entry with latestAired=1, but the franchise head
    // matches every film — accepting any unnumbered / Movie-1 release for Movie 3 was the installment-head search's cost.
    // `absoluteEpisode` carries the installment index; `Movie N` / `Movie 1-6` on the release must agree with it.
    //
    // Only indexes **above 1** count. ani.zip stamps every single-entry film as absoluteEpisodeNumber=1 (Ojii-san no Lamp, Break Blade
    // 1, …). Treating that as an installment gate refused every unnumbered Nyaa rip of those films while AnimeTosho id-addressed rows
    // still passed — the exact Break Blade failure this branch was meant to fix, reintroduced for every non-franchise movie.
    // R228-1: A 1-ep MOVIE that has an ALTERNATIVE multi-ep serial (TV/ONA/TV_SHORT, >=6 eps) sharing the franchise
    // title (e.g. `Dead Dead Demon's Dededededestruction Zenshou` vs the 18-ep ONA series): never waste delivery
    // attempts on serial Season 1 / S01E01 / `- 01` releases carrying no movie/film/part/chapter marker.
    const spacedRel = String(release || '').replace(/[._]/g, ' ')
    const hasAltMultiSerial = inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 &&
      relatedOf(target).some((r) => r?.relationType === 'ALTERNATIVE' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 6)
    const releaseIsSerialOfAlt = hasAltMultiSerial &&
      !/\b(?:movies?|films?|gekijouban|theatrical|part\s*\d|chapter\s*\d|zenshou|koushou)\b|劇場版|前章|後章/i.test(spacedRel) &&
      (/\b(?:S0*\d{1,2}E\d{1,3}|Season\s*0*\d{1,2}|S0*\d{1,2})\b/i.test(spacedRel) ||
        /\s[-–—]\s*0*\d{1,3}(?:v\d+)?(?=\s*(?:[\[(]|$))/i.test(spacedRel))
    if (releaseIsSerialOfAlt) return { ok: false, reason: 'wrong_episode' }
    if (inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' && isVideoFilePath(release) &&
        relatedOf(target).some((r) => r?.relationType === 'PARENT' && formatOf(r) === 'MOVIE') &&
        !/\b(?:specials?|sp\d*|picture\s*drama|pd\d*|extras?|omake|bonus|ovas?|oads?|onas?)\b/i.test(spacedRel)) {
      return { ok: false, reason: 'movie_for_extra_target' }
    }
    if (Number(target.latestAired) <= 1 && seasonEp <= 1) {
      if (!installmentFilm) return accept()
      // `Part N` / `Cour N` labels an installment exactly as `Movie N` does — recap films and split theatrical releases are shipped
      // as "… - Recap Part 2", never as "Movie 2". Read only here, where `latestAired <= 1` and `abs > 1` have already established
      // that this target *is* installment N of a franchise; on a TV season pack the same token means a cour and must keep its own
      // meaning. Underscores stand for spaces (`One_Piece_Movie_08`).
      const partN = partSplitNumber(packTitle)
      const mov = movieInstallmentFromRelease(packTitle.replace(/_/g, ' '))
      const statedInstallment = partN > 0 ? partN === abs : mov.single != null ? mov.single === abs
        : mov.lo != null && mov.hi != null ? abs >= mov.lo && abs <= mov.hi : null
      if (statedInstallment != null) return statedInstallment ? accept() : { ok: false, reason: 'wrong_episode' }
      // Full-series / intégrale boxes cover every chapter film under the franchise head. A named chapter rip ("… Epilogue", "Kara no
      // Kyoukai 8: Shuushou") is not a bare head. CJK lines number the film inside the title itself (`…法米拉2`), so the installment
      // label and the name are the same string and neither check above can see it.
      //
      // `第N部` / `Season N` / `Ⅱ` name the installment the same way `Movie N` does — donghua groups put that marker inside a bracket
      // anitomy never exposes as `Movie N`, and `romanSeasonIsTitleIdentity` cannot see titles that live entirely inside brackets.
      // The season reader already lifted the right number.
      //
      // No Movie N: a franchise-head hit alone is every film. Refuse rather than accept Movie 1's unlabeled rip for the Movie 3 target,
      // unless the line carries the work's unique name (`uniquelyNamedFilm`).
      const namesVersionedInstallment = inspectionEra().extraFileProof && (() => {
        const pf = foldAlnum(packTitle)
        const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean)
        return (target.rawSearchTitles || []).some((lt) => {
          const vm = /\bver\.?\s*0*(\d{1,2})(?:\.0)?(?![\d.])/i.exec(String(lt || ''))
          if (!vm || Number(vm[1]) !== abs) return false
          const af = foldAlnum(lt)
          return af.length >= 14 && pf.includes(af) && !relFolds.some((rf) => rf.includes(af))
        })
      })()
      const namesMovieParentExtraPack = inspectionEra().extraFileProof && targetAllowsExtrasParent &&
        !isVideoFilePath(packTitle) && relatedOf(target).some((r) => r?.relationType === 'PARENT' && formatOf(r) === 'MOVIE') &&
        /\b(?:movies?|films?)\s*[+&]\s*(?:the\s+)?(?:SPs?|Specials?|OVAs?|OADs?|Extras?)\b/i.test(packTitle.replace(/[._]/g, ' '))
      // R524-3: Standalone 1-ep MOVIE (no non-CHARACTER anime relations) with a >=14-alnum multi-word non-numbered
      // own title (`Space Transformers`) matched by an unnumbered release differing only by trailing singular/plural `s`.
      const namesStandaloneSingPlurMovie = inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 &&
        !relatedOf(target).some((r) => r?.relationType !== 'CHARACTER' && ['TV', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MOVIE'].includes(formatOf(r))) &&
        (() => {
          const cleanStem = foldAlnum(String(packTitle || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' '))
          return cleanStem.length >= 13 && (target.titles || []).some((lt) => {
            const s = String(lt || '').trim()
            if (/\d\s*$/.test(s) || s.split(/\s+/).filter(Boolean).length < 2) return false
            const f = foldAlnum(s)
            if (f.length < 14) return false
            return cleanStem === (f.endsWith('s') ? f.slice(0, -1) : f) || cleanStem === (f.endsWith('s') ? f : `${f}s`)
          })
        })()
      return twoPartMoviePack || isFranchiseCompleteMoviePack(packTitle) || releaseNamesInstallmentFilm(packTitle, target.titles, abs) ||
        releaseCarriesNativeInstallmentTitle(packTitle, target.nativeTitles, abs) || releaseSeason === abs || uniquelyNamedFilm(packTitle, titles) ||
        namesVersionedInstallment || namesMovieParentExtraPack || namesStandaloneSingPlurMovie ||
        (inspectionEra().extraFileProof && standaloneMovieSingleVideoExactTitleOvaTaggedCandidate(packTitle, target))
        ? accept() : { ok: false, reason: 'wrong_episode' }
    }
    // A pack stating no episode is left to its files (the listing verifier and the manifest's), the whole extra's unlabeled disc
    // (`TWO ON THE ROAD`) included, unless packs are switched off. A Part N>1 box only covers that cour: the target's own part, or a
    // range the title still carries over the wanted episode (`Part 2 13-25` for ep 15). A bare number closing the name, the only
    // episode the listing verifier reads there (`Show 2 [Group]`, no dash or episode word), may as well be an installment's.
    // A decimal label (`- 01.1`) is a special between two episodes. One carrying a version (`Show 34v3`) counts no installment: it is
    // the key's when it is the key's number.
    const bare = statedEpisode(packTitle, target)
    if (!crossSeasonEpSpanPack && bare != null && statedEpisode(packTitle, target, false) == null) {
      return new RegExp(String.raw`\s0*${bare}v\d+(?![\p{L}\d])`, 'iu').test(spacedLeaf(packTitle)) && (bare === seasonEp || allowed.includes(bare))
        ? accept() : { ok: false, reason: 'wrong_episode' }
    }
    if (/\s[-–—]\s*\d{1,4}\.\d(?!\d)/.test(packTitle)) return { ok: false, reason: 'wrong_episode' }
    const releasePart = partSplitNumber(packTitle)
    const range = /\b(\d{1,3})\s*[~\-–]\s*(\d{1,3})\b/.exec(packTitle.replace(/\b(?:season|part|cour)\s*\d{1,2}\b/gi, ' '))
    // Multi-part theatrical anthology MOVIE (`format: 'MOVIE'`, `2 <= episodes <= 6`, e.g. GROTESQQQUE Part 2):
    // when no related work claims `Part N` and the release states `Part K` (not `Cour` / episode range), Part K IS episode K.
    if (inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' &&
        Number(target?.episodes) >= 2 && Number(target?.episodes) <= 6 &&
        !(wantPart > 1) && !range && !releaseStatesSeason &&
        releasePart >= 1 && !/\bcour\b/i.test(packTitle) &&
        !relatedOf(target).some((r) => titlesOf(r).some((t) => /\bpart\s*\d/i.test(String(t || '')))) &&
        !titles.some((t) => /\bpart\s*[2-9]/i.test(String(t || '')))) {
      return releasePart <= Number(target.episodes) && releasePart === seasonEp
        ? accept()
        : { ok: false, reason: 'wrong_episode' }
    }
    if (releasePart > 1 && releasePart !== wantPart && !(range && seasonEp >= Number(range[1]) && seasonEp <= Number(range[2]))) return { ok: false, reason: 'wrong_episode' }
    // A long-running single-entry series (e.g. One Piece) defaults `want` to 1 while TVDB maps late episodes into later seasons
    // (`mappedSeason > 1`): an unnumbered pack explicitly stating Season 1 / S01 (with no season span or episode range) covers the
    // show's first season, never episode > 100.
    if (releaseSeason === 1 && releaseStatesSeason && !span && !seadexPinned && !targetAllowsExtrasParent &&
        seasonEp > 100 && mappedSeason > 1) {
      return { ok: false, reason: 'wrong_season' }
    }
    return ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) || packsAreAcceptable(target) ? { ok: true, episode: seasonEp } : { ok: false, reason: 'wrong_episode' }
  }

  let ep = epField.single
  if (ep != null) {
    // A numbered extra (`Dragon Ball Z - SP1 - Bardock The Father Of Goku` for a DBZ film) says which special the file is, and a film
    // is none, unless its own name carries that extra or the number is a slot the catalog gives the film besides its key. v83's
    // (`inspectionEra().identityFixes`), as is the film index below.
    const extraToken = new RegExp(String.raw`(?:^|[^\p{L}\d])(?:SP|Specials?|OVA|OAD)[\s._-]*0*${ep}(?![\p{L}\d])`, 'iu')
    if (inspectionEra().identityFixes && formatOf(target) === 'MOVIE' && extraToken.test(String(release)) && !titles.some((t) => extraToken.test(String(t || ''))) &&
        !(allowed.includes(ep) && ep !== seasonEp)) return { ok: false, reason: 'wrong_episode' }
    // R239-2: Standalone 1-ep MOVIE filed under Crunchyroll/HorribleSubs `- 00` convention
    // (`[HorribleSubs] Yowamushi Pedal Re RIDE - 00 [1080p].mkv`), carrying a `>=12`-char full literal target title
    // absent from all related works and competing alias owners, with no extra/bonus/trailer word and no Episode 0 / Prologue sibling.
    const spacedSingleRel = String(release || '').replace(/[._]/g, ' ')
    const dashZeroOwnMovie = inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 &&
      ep === 0 && !releaseNumbersItselfIntoASeason && (() => {
        const relFolds = new Set(relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter(Boolean))
        const rivalKeys = new Set((target?.aliasOwners || []).filter((o) => Number(o?.id) !== Number(target?.anilistId)).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean))
        if (relatedOf(target).some((r) => ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)) && /(?:^|\b)(?:episode\s*0|ep\.?\s*0|prologue)(?:\b|$)/i.test(titlesOf(r).join(' ')))) return false
        const lf = foldAlnum(spacedSingleRel)
        const ownTitles = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(titles || [])].filter(Boolean))]
        const matchedTitle = ownTitles.find((t) => {
          const fk = foldAlnum(t)
          return fk.length >= 12 && lf.includes(fk) && !relFolds.has(fk) && !rivalKeys.has(fk)
        })
        if (!matchedTitle) return false
        const outside = spacedSingleRel.replace(new RegExp(String(matchedTitle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s:._-]+/g, '[\\s:._-]+'), 'gi'), ' ')
        return !/\b(?:ova|oad|oav|specials?|sp\d*|extras?|bonus|omake|pv\d*|cm\d*|trailer|teaser|preview|ncop|nced|prologue)\b/i.test(outside)
      })()
    // R228-1 (single-episode path): 1-ep MOVIE with ALTERNATIVE multi-ep serial rejects `- 01` / `S01E01` serial episodes
    // carrying no movie/film/part/chapter marker.
    if (inspectionEra().extraFileProof && formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 && !dashZeroOwnMovie &&
        relatedOf(target).some((r) => r?.relationType === 'ALTERNATIVE' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 6) &&
        !/\b(?:movies?|films?|gekijouban|theatrical|part\s*\d|chapter\s*\d|zenshou|koushou)\b|劇場版|前章|後章/i.test(spacedSingleRel) &&
        (/\b(?:S0*\d{1,2}E\d{1,3}|Season\s*0*\d{1,2}|S0*\d{1,2})\b/i.test(spacedSingleRel) ||
          /\s[-–—]\s*0*\d{1,3}(?:v\d+)?(?=\s*(?:[\[(]|$))/i.test(spacedSingleRel))) {
      return { ok: false, reason: 'wrong_episode' }
    }
    // Numbered film series: anitomy may report the movie index as the episode (`Towanoquon Movie 1-6` → range; some groups ship `Movie
    // 3` as ep 3). Prefer that over relations when the target is a single-entry installment.
    // R228-2b: A single video file (`.mkv`/`.mp4`/`.avi`) of a MOVIE parent carrying no extra-kind token
    // (`[Rhythm] Code Geass Boukoku no Akito [ 2 ].mkv`, `[MEDAMUX] Code Geass Boukoku no Akito - 03.mkv`)
    // is the movie itself, never its Picture Drama / Special extra.
    if (inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' && isVideoFilePath(release) &&
        relatedOf(target).some((r) => r?.relationType === 'PARENT' && formatOf(r) === 'MOVIE') &&
        !/\b(?:specials?|sp\d*|picture\s*drama|pd\d*|extras?|omake|bonus|ovas?|oads?|onas?)\b/i.test(spacedSingleRel)) {
      return { ok: false, reason: 'movie_for_extra_target' }
    }
    if (Number(target.latestAired) <= 1 && abs > 0) {
      if (inspectionEra().extraFileProof && (franchiseNumberedInstallmentListPackCandidate(release, target) || standaloneMovieSingleVideoExactTitleOvaTaggedCandidate(release, target))) return accept()
      const mov = movieInstallmentFromRelease(release)
      if (mov.single != null) return mov.single === abs ? accept() : { ok: false, reason: 'wrong_episode' }
      if (ep === abs) return accept(ep)
      // A numbered film's line that names no film of its own (`[Kametsu] Digimon Tri - 01` for tri. 3): the number is the film's
      // index, as in the unnumbered branch above, so another index is another film. A line naming this film keeps its own episode.
      // Only a work of one episode: an airing season one episode in (`Shiguang Dailiren Season 3 - 01`, index 31) is no film. A
      // slot the catalog gives the film besides its own key (`Bungou Stray Dogs - 13` for the OVA aired as episode 13) still counts.
      if (inspectionEra().identityFixes && installmentFilm && Number(target.episodes) === 1 && !(allowed.includes(ep) && ep !== seasonEp) && !(releaseNamesInstallmentFilm(release, target.titles, abs) ||
          releaseCarriesNativeInstallmentTitle(release, target.nativeTitles, abs) || releaseSeason === abs || uniquelyNamedFilm(release, titles))) {
        return { ok: false, reason: 'wrong_episode' }
      }
      if (allowed.includes(ep)) return accept(ep)
    }

    // Another count of the key (ani.zip's absolute counting the specials, AniList's chain count), out before any key numbered so
    // aired (`countedKeyNumber`: `Ai Tenchi Muyo! - 37` for key 30, `Swallowed Star - 135` for the fourth season's key 50): the key's.
    if (Number.isFinite(seasonEp) && ep !== seasonEp && countedKeyNumber(target, ep, published)) return { ok: true, episode: seasonEp }
    // The key's own number that only keys aired a month before count to as well (`weeklyRelease.earlier`: `Sengoku Youko -
    // Senma Konton-hen - 14`, key 14, and key 1 counted on from the first cour's 13), out in the key's week while nothing else of
    // the name aired (`weeklyAiringDoubt`): the week's release is the key's, ahead of anime-relations reading it as the earlier key.
    if (ep === seasonEp && (target.weeklyRelease?.earlier || []).includes(ep) &&
        !weeklyAiringDoubt(target, { lines: [release], episode: ep, season: lineSeason }, published)) return { ok: true, episode: seasonEp }
    // Forward map: continuous numbering on this id
    const mapped = await mapEpisode(target.anilistId, ep)
    if (mapped && mapped.anilistId === target.anilistId) ep = mapped.episode
    // Reverse: release ep might be absolute numbering that maps INTO this target
    const reverse = ep !== seasonEp ? await findSourceMappingTo(target.anilistId, seasonEp) : null
    if (reverse && Number(reverse.sourceEpisode) === ep) ep = seasonEp

    // SPECIAL/OVA with a TV-slot synonym: `nextEpisode` is a placeholder 1 and must not
    // accept parent-series ep 1. Only the slot number (or other allowed abs) counts.
    const tvSlot = Number(target.tvSlotEpisode)
    if (tvSlot > 1 && !isMultiEpisode(target)) {
      if (ep === tvSlot || allowed.includes(ep)) return accept()
    } else if (ep === seasonEp || allowed.includes(ep)) return accept(ep)
    // Donghua / continuous franchises: groups number from the first cour while AniList stamps `absoluteEpisode` as this arc's first
    // franchise index. Ep 18–21 of a 4-ep arc with abs=18 are seasonal 1–4 — not a different show.
    //
    // Only the exact landing counts. The landing is an index into *this entry's* episodes; `allowed` holds the numbers a release
    // may **write down** to mean the episode we want — the season number, the absolute, the TV slot. Testing one against the other
    // compares two numbering spaces, and the arithmetic makes the collision routine: `landing === abs` reduces to `ep === 2 *
    // abs - 1`, and `abs` is in `allowed` on every entry ani.zip gives a franchise absolute to. So every release numbered one short
    // of twice the offset walked in. That is the whole of it: `Cowboy Bebop - 07` with abs=4, `Guilty Crown - 03` and `Sankarea -
    // 03` and `Nanbaka - 03` with abs=2, `Terra Formars - 05` with abs=3, `Fate Grand Order … - 09` with abs=5, `Mushoku Tensei …
    // S01E23` with abs=12 — every one of the nineteen rows this gate produced across the audited corpora, fourteen of them TV, and
    // every one of them offered as episode 1.
    //
    // `allowed.includes(ep)` was dead besides: the branch above returns on exactly
    // that test, so nothing reaching here can satisfy it.
    // Never where the key's absolute is its own number: no count of the entry stands apart from it then (`Persona 4 - 07`
    // for key 4, absolute 4, once the title's 4 reads as no season).
    const latest = Number(target.latestAired)
    if (abs > 1 && latest > 0 && ep >= abs && ep < abs + latest && ep - abs + 1 === seasonEp && abs !== seasonEp) return { ok: true, episode: seasonEp }
    // AniList's whole chain count numbered on to the key past the entry's own count (`Durarara!! X2 - 29`, the second season's
    // key 5 after 24), where TVDB maps the key and ani.zip's absolute reads it no other way: the verifier settles whether it is
    // the key's (`chainCounted`).
    const chain = Number(countsOn(target))
    if (chain > 0 && Number.isFinite(seasonEp) && ep - chain === seasonEp && ep > Number(target.episodes) && Number(target.mappedEpisode) > 0 &&
        !(abs > 0 && abs !== ep)) return { ok: true, episode: seasonEp }
    // R487-1: Direct subseries Season-2 continuation (`Motto! Majimeni Fumajime Kaiketsu Zorori Episode 48` for S2 ep 23
    // after 25-ep direct prequel `Motto! Majime ni Fumajime Kaiketsu Zorori`, even when `chainEpisodes` walks back to an
    // older differently-titled franchise root): when `prequelNameNumbersOn` proves `ep === preq.episodes + seasonEp` past
    // own episode count and no season is stated, advance to single-video manifest verification.
    if (inspectionEra().extraFileProof && !releaseStatesSeason && Number.isFinite(seasonEp) &&
        Number(target.episodes) >= 2 && seasonEp >= 1 && seasonEp <= Number(target.episodes) && ep > Number(target.episodes) &&
        (Number(target?.seasonHint) === 2 || ownDeclaredSeason(target, 2)) &&
        prequelNameNumbersOn(rawTitle, target, ep, release, published)) {
      return { ok: true, episode: seasonEp }
    }
    // Continuous donghua ONA sequels (`[吞噬星空][第150集]` or `Tunshi Xingkong - 086` for S4 after chain 85):
    // groups number straight from episode 1 under the bare franchise title with no season marker.
    const rawChain = Number(target.chainEpisodes)
    const hasCertifiedOnaChain = !cjkEpisode && (target.aliasOwners || []).some((o) => formatOf(o) === 'ONA' &&
      Array.isArray(o.chain) && o.chain.includes(Number(target.anilistId)) &&
      Number(o.episodes) > 0 && ep > Number(o.episodes) && !(Number(o.reach) > 0 && ep > Number(o.reach)))
    if ((cjkEpisode || hasCertifiedOnaChain) && formatOf(target) === 'ONA' && rawChain > 0 && !releaseStatesSeason && Number.isFinite(seasonEp) &&
        ep - rawChain === seasonEp && !(abs > 0 && abs !== ep) &&
        !(Number(target.episodes) > 0 && seasonEp > Number(target.episodes))) {
      return { ok: true, episode: seasonEp }
    }
    // R241-1: Continuous sequel OVA/OAD episode numbering (`[FFF] Hoozuki no Reitetsu OAD - 05` for S2 OVA Ep 1 after a 4-ep S1 OVA):
    // when a sequel OVA (`seasonHint >= 2`, no `absoluteEpisode`/`episodeOffset`) has strictly earlier OVA `aliasOwners` on the exact
    // parent franchise base key — all with known episode counts and strictly ended before target premiered — and zero overlapping/later
    // OVA owners or unaccounted OVA relations, a post-premiere OVA/OAD release stating no season and exact continuous episode
    // `sum(priorOva.episodes) + seasonEp` unambiguously names this sequel OVA's episode.
    if (inspectionEra().extraFileProof && formatOf(target) === 'OVA' && Number(target?.seasonHint) >= 2 &&
        Number(target?.episodes) >= 1 && Number.isFinite(seasonEp) && seasonEp >= 1 && seasonEp <= Number(target.episodes) &&
        !(abs > 0) && !(Number(target?.episodeOffset) > 0) && !releaseStatesSeason &&
        /\b(?:ova|oad|oav)\b/i.test(spacedSingleRel) &&
        !/\b(?:specials?|movies?|films?|gekijou?ban|ncop|nced|pv|cm|trailer|recap)\b/i.test(spacedSingleRel)) {
      const startMs = Date.parse(String(target?.startAirDate || ''))
      if (Number.isFinite(startMs) && published != null && published > startMs) {
        const dJst = new Date(startMs + 9 * 3600000)
        const targetJstStamp = dJst.getUTCFullYear() * 10000 + (dJst.getUTCMonth() + 1) * 100 + dJst.getUTCDate()
        const targetId = Number(target?.anilistId)
        const parentBases = new Set(
          [target?.title, target?.english, ...(target?.titles || [])].filter(Boolean)
            .map((t) => canonicalTitle(String(t).replace(/\b(?:ovas?|oads?|oavs?)\b/gi, ' ')).base)
            .filter((b) => b && b.length >= 6)
        )
        if (parentBases.size) {
          const ovaOwners = new Map()
          for (const o of (target?.aliasOwners || [])) {
            const oid = Number(o?.id)
            if (!oid || oid === targetId || formatOf(o) !== 'OVA') continue
            const okBase = String(o?.key || '').split('|')[0]
            if (!parentBases.has(okBase)) continue
            if (!ovaOwners.has(oid)) ovaOwners.set(oid, o)
          }
          const priorOvas = [...ovaOwners.values()]
          const allStrictlyEarlier = priorOvas.length >= 1 && priorOvas.every((o) => {
            const eps = Number(o?.episodes)
            const stamp = Number(o?.ended || o?.premiered)
            return eps >= 1 && stamp > 0 && stamp < targetJstStamp
          })
          const unaccountedOvaRel = relatedOf(target).some((r) => {
            const rid = Number(r?.id)
            return rid !== targetId && formatOf(r) === 'OVA' && !ovaOwners.has(rid)
          })
          if (allStrictlyEarlier && !unaccountedOvaRel) {
            const priorOvaTotal = priorOvas.reduce((s, o) => s + Number(o.episodes), 0)
            if (ep === priorOvaTotal + seasonEp) return { ok: true, episode: seasonEp }
          }
        }
      }
    }
    // A later part's number within its season, the earlier part's count on (`seasonPartPriorEpisodes`: `Beastars Final Season - 13` for
    // Part 2's key 1 after Part 1's twelve): no key of the earlier part is numbered so.
    if (partPrior && Number.isFinite(seasonEp) && ep - partPrior === seasonEp) return { ok: true, episode: seasonEp }
    // Same argument as the season gate: a single-entry work has one thing in it, so `seasonEp` is a placeholder 1 and the number on the
    // release belongs to the franchise's numbering, not to this entry. `S13E00` is how a bonus film is filed next to its parent series,
    // not a claim to be episode 0 of something we wanted.
    //
    // …but "the number is not this entry's episode" is not the same as "any number will do", and read that way this was the single
    // largest source of bad accepts left in the tree: 885 rows across 50 entries on the mal-top head, reaching rank 19. `Goblin Slayer:
    // GOBLIN'S CROWN` — a film — took `[HorribleSubs] Goblin Slayer - 05`, and `Dragon Ball Z: Ora no Gohan wo Kaese!!` took 258 rows
    // of the TV run the same way.
    //
    // The discriminator is the one the season side already uses: a **dash-delimited** episode token is the fansub convention and the
    // only position where a standalone number unambiguously means "episode". `- 05` is a claim about which episode this file is, and a
    // film cannot satisfy it. `Digimon Adventure 02 THE BEGINNING` carries no dash and its 02 opens the work's own name, so the waiver
    // still covers exactly what it was written for — including the `S13E00` bonus-film shape, where the episode is zero.
    //
    // …and the same for the `SxxExx` form, which the dash rule above does not see. See `releaseNumbersItselfIntoASeason`: after round 6
    // this was 63% of every bad accept left, and `E00` — the way a standalone film is filed beside its parent season — is the one
    // spelling that still means what the waiver assumes. `SxxE00` means "a bonus beside this season", not "the first unrelated
    // single-entry work sharing the franchise head". It remains valid when the release spells the target itself (Given: To the Sea /
    // Yamato Chronicle 2202), but a generic DanMachi or Detective Conan bonus must not inherit the waiver merely because loose matching
    // found the parent.
    const zeroEpisodeIdentifiesTarget = !releaseStatesEpisodeZero || releaseCarriesFullTargetTitle(release, titles)
    if (noOwnNumbering && (!digitIsAlsoAStatedEpisode || dashZeroOwnMovie) && !releaseNumbersItselfIntoASeason && zeroEpisodeIdentifiesTarget) {
      return { ok: true, episode: seasonEp > 0 ? seasonEp : 1 }
    }
    // R330-3: Non-video batch torrent whose bracket/group-stripped headline literally equals an own target title ending in
    // `ep` (`[Exiled-Destiny] Super Dimension Century Orguss 02 [Dual Audio]`, `Choujikuu Seiki Orguss 02 [BDRip]`): that
    // trailing number belongs to the work's own title, not an episode number — pass to file-level manifest verification.
    if (inspectionEra().extraFileProof && !/\.(?:mkv|mp4|avi|webm|ogm|m4v|ts|m2ts)\s*$/i.test(String(release || '')) &&
        !digitIsAlsoAStatedEpisode && !releaseNumbersItselfIntoASeason &&
        (['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) || packsAreAcceptable(target))) {
      const head330 = String(release || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(|]/)[0].trim()
      const headFold = foldAlnum(head330)
      if (headFold.length >= 8 && ownTitleList(target).some((t) => {
        const tm = /\b0*(\d{1,3})\s*$/.exec(String(t || '').trim())
        return !!tm && Number(tm[1]) === ep && foldAlnum(t) === headFold
      })) {
        return { ok: true, episode: seasonEp > 0 ? seasonEp : 1 }
      }
      // R716-2: Bilingual Latin+CJK non-video batch headline `<LatinHead> <ep> <NativeTitle>` (`Rise to Immortality 2
      // 太乙仙魔录之灵飞纪Ⅱ (2017) (web)(CHN)`) where `<NativeTitle>` (`>=4` CJK chars) literally equals an own
      // `nativeTitles` entry AND `<LatinHead> <ep>` (`>=8` alnum chars, ending in `ep`) equals an own title or its
      // post-colon subtitle ending in `ep`: pass to strict file-level manifest verification.
      const biM = /^([A-Za-z0-9][^\u3000-\u9fff\uf900-\ufaff\u3040-\u30ff]+?)\s+([\u3040-\u30ff\u4e00-\u9fff][\s\S]*)$/.exec(head330)
      if (biM) {
        const normCjk716 = (x) => String(x || '').replace(/[\s・:：\-–—!！?？「」『』()（）\[\]【】~～,，.。]/g, '')
        const latinPart = biM[1].trim()
        const cjkNorm = normCjk716(biM[2])
        const lm = /\b0*(\d{1,3})\s*$/.exec(latinPart)
        const latinFold = foldAlnum(latinPart)
        const nativeSet = [
          ...(Array.isArray(target?.nativeTitles) ? target.nativeTitles : []),
          ...ownTitleList(target)
        ].map(normCjk716).filter((x) => /[\u3040-\u30ff\u4e00-\u9fff]{4,}/.test(x))
        if (lm && Number(lm[1]) === ep && latinFold.length >= 8 &&
            /[\u3040-\u30ff\u4e00-\u9fff]{4,}/.test(cjkNorm) && nativeSet.includes(cjkNorm) &&
            ownTitleList(target).some((t) => {
              const s = String(t || '').trim()
              const candidates = [s]
              const colonIdx = s.search(/[:：]/)
              if (colonIdx >= 0) candidates.push(s.slice(colonIdx + 1).trim())
              return candidates.some((c) => {
                const cm = /\b0*(\d{1,3})\s*$/.exec(c)
                return !!cm && Number(cm[1]) === ep && foldAlnum(c) === latinFold
              })
            })) {
          return { ok: true, episode: seasonEp > 0 ? seasonEp : 1 }
        }
      }
    }
    // R531-3: Multi-installment pack listing `<Base> 1 2 3 ...` where Anitomy parsed the trailing installment numeral as `ep`.
    if (inspectionEra().extraFileProof && franchiseNumberedInstallmentListPackCandidate(release, target)) {
      return { ok: true, episode: seasonEp > 0 ? seasonEp : 1 }
    }
    return { ok: false, reason: 'wrong_episode' }
  }

  // Episode range (batch): accept if target ep falls inside For installment films, also accept when the range covers absoluteEpisode
  // (`Movie 1-6` for Quon 3) even though nextEpisode is always 1.
  if (episodeFieldCoversTarget(seasonEp, allowed, epField)) return accept(epField.lo || 0)
  // A later part's run within its season (`Beastars Final Season - 13 ~ 24`, `seasonPartPriorEpisodes`).
  if (partPrior && Number.isFinite(seasonEp) && fieldCovers(epField, partPrior + seasonEp)) return accept(epField.lo || 0)
  // R459-1: Non-video series pack declaring `1-N + K Specials/OVAs/Extras` where `N + K === target.episodes`
  // and `seasonEp` is in `N+1..N+K` (`BeyWarriors Cyborg 1-26 + 2 Specials`, 28 eps): leave to manifest file proof.
  if (inspectionEra().extraFileProof && !isVideoFilePath(release) && epField.single == null &&
      epField.lo === 1 && epField.hi >= 4 && Number(target?.episodes) > epField.hi &&
      Number.isFinite(seasonEp) && seasonEp > epField.hi && seasonEp <= Number(target.episodes) &&
      ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(target))) {
    const spM = /(?:[+&]|plus)\s*(\d{1,2})\s*(?:specials?|sps?|ovas?|oads?|extras?)\b/i.exec(String(release || ''))
    if (spM && epField.hi + Number(spM[1]) === Number(target.episodes)) return accept(epField.lo || 0)
  }
  if (Number(target.latestAired) <= 1 && abs > 0 && fieldCovers(epField, abs)) return accept()
  // R487-2: Parent TV episode-range pack explicitly appending `+ Movies` / `Movies&OVAs` (`[Paradise] Hamtaro Episodes
  // 106-296 + Movies&OVAs`) for a 1-ep numbered `MOVIE` target: leave exact movie-ordinal proof to manifest files.
  if (inspectionEra().extraFileProof && !isVideoFilePath(release) && epField.single == null &&
      formatOf(target) === 'MOVIE' && Number(target?.episodes) === 1 &&
      /[+&]\s*(?:the\s+)?movies?\b|\bmovies?\s*[+&]\s*ovas?\b/i.test(String(release || '')) &&
      relatedOf(target).some((r) => r?.relationType === 'PARENT' && serialFormat(r)) &&
      (abs > 0 || ownTitleList(target).some((t) => /\b(?:movie|film)\s*0*\d{1,2}\b/i.test(String(t || ''))))) {
    return accept(epField.lo || 0)
  }
  // R533-3: Parent TV episode-range pack explicitly appending `+ OVAs` / `Movies&OVAs` for a 1-ep numbered `OVA` target: leave exact OVA-ordinal proof to manifest files.
  if (inspectionEra().extraFileProof && !isVideoFilePath(release) && epField.single == null &&
      formatOf(target) === 'OVA' && Number(target?.episodes) === 1 &&
      /[+&]\s*(?:the\s+)?ovas?\b|\bmovies?\s*[+&]\s*ovas?\b/i.test(String(release || '')) &&
      relatedOf(target).some((r) => r?.relationType === 'PARENT' && serialFormat(r)) &&
      ownTitleList(target).some((t) => /\b(?:ova|oad)\s*0*\d{1,2}\b/i.test(String(t || '')))) {
    return accept(epField.lo || 0)
  }
  return { ok: false, reason: 'wrong_episode' }
}

// Whether a parsed episode field covers `n`: its single episode, else its range.
const fieldCovers = (field, n) => field.single != null ? field.single === n : field.lo != null && field.hi != null && n >= field.lo && n <= field.hi

// Uniquely named single-entry work: ani.zip still stamps absoluteEpisode as the anthology / festival slot (Kaseki Dorobou… as
// film 4) even though the title is not a shared franchise head. A long distinctive name that already matched is the film; bare
// `Name N` / head-only hits stay refused.
//
// Short exact identities (`INTERIOR`) are the same shape when the release folds to the title itself — but only when that title
// is not a prefix of another title on the entry (`Towa no Quon` beside `Towa no Quon 3: …`).
function uniquelyNamedFilm (line, titles) {
  const heads = new Set(franchiseHeadTitles(titles).map((h) => foldAlnum(h)).filter(Boolean))
  const packFa = foldAlnum(latinMatchForm(line) || line)
  return titles.some((t) => {
    const raw = String(t || '').trim()
    const fa = foldAlnum(raw)
    // Bare installment index (`Break Blade 5`) is not distinctive identity.
    if (!raw || !fa || heads.has(fa) || (/\d{1,2}$/.test(raw) && !/[:：]/.test(raw)) ||
        titles.some((other) => { const of = foldAlnum(other); return !!of && of !== fa && of.startsWith(fa) && of.length > fa.length + 1 })) return false
    // Containment against a franchise head (`Robot Taekwon V` ⊂ Movie 2's full name) is exactly the installment collision this
    // gate exists to refuse. The release must carry the unique title, not merely loosely match it via the shared head. Short:
    // exact fold identity only (festival-slot INTERIOR, not "Show" crumbs).
    if (fa.length >= 14 ? packFa === fa || packFa.includes(fa) : fa.length >= 8 && packFa === fa) return true
    // The film's own title without its film word, its name after the colon however short (`ONE PIECE FILM: Z` written
    // `[SSCACT][One_Piece,_Z][Movie]`; trace of 2026-11-21, p8-8-31): the head and that name exactly, nothing else.
    const named = /^(.*?)\s*(?:film|movie|gekijouban)\s*[:：]\s*(\S.*)$/i.exec(raw)
    const bare = named && foldAlnum(`${named[1]} ${named[2]}`)
    return !!bare && bare.length >= 8 && !heads.has(bare) && packFa === bare
  })
}

// A kind word closing an extra's own title (`Saki Biyori Animation`, `Show OVA`), and the kind a line may state itself.
// A word that names an installment: a season, part, cour or sequel count, a number of any form, `final`.
const INSTALLMENT_WORD = /^(?:\d+(?:st|nd|rd|th)?|s\d{1,2}|seasons?|part|cour|chapter|final|ii|iii|iv|v|vi|second|third|fourth|fifth|zoku|shin|kan|dai|ni|san|shou|hen)$/i
const OWN_TITLE_KIND_WORD =/^(.*\S)\s+(?:the\s+)?(?:animation|ova|oad|oav|specials?)$/i
const LINE_STATES_KIND = /(?:^|[^A-Za-z0-9])(?:OVA|OAD|OAV|SP|Specials?)(?:[^A-Za-z0-9]|$)/i

/**
 * The line names an extra by an own title without the kind word that closes it, and states that kind itself: `Saki Biyori - OAD 01`
 * for `Saki Biyori Animation`. The shorter name must be two words or more and no related work's title, nor a title of the target's
 * other alias owners. @param {string} rawTitle @param {string} release @param {any} target @param {string[]} titles @param {string[]} relatedTitles
 */
function ownTitleWithoutKindWord (rawTitle, release, target, titles, relatedTitles) {
  if (!['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) || !LINE_STATES_KIND.test(String(release || '').replace(/_/g, ' '))) return false
  // The name as the parse gives it, and the line's name before its tags, each without a closing kind word and its count (`Saki
  // Biyori - OAD 01`).
  const lines = new Set([rawTitle, releaseTitlePrefix(String(release || '').replace(/_/g, ' '))]
    .map((s) => foldAlnum(String(s || '').replace(/[\s._-]*(?:OVA|OAD|OAV|SP|Specials?)(?:[\s._-]*\d{1,2})?\s*$/i, ''))).filter(Boolean))
  if (!lines.size) return false
  const others = new Set([...(relatedTitles || []), ...(target?.aliasOwners || []).filter((o) => Number(o?.id) !== Number(target?.anilistId))
    .flatMap((o) => [o?.alias, o?.title, ...(o?.titles || [])])].filter(Boolean).map(foldAlnum))
  return titles.some((t) => {
    const m = OWN_TITLE_KIND_WORD.exec(String(t || '').trim())
    if (!m || m[1].trim().split(/\s+/).length < 2) return false
    const rest = foldAlnum(m[1])
    return rest.length >= 6 && lines.has(rest) && !others.has(rest)
  })
}

/**
 * The line's name split at spaced dashes states an own title's words in order, from its first word to its last, with one inner run of
 * one or two words left out; any other part is an own title's part before its colon of three words or more. The parts read from that
 * title, joined, may not be a related work's whole title.
 * @param {string[]} names the line's name read two ways @param {string[]} titles @param {string[]} relatedTitles
 */
function ownTitleInParts (names, titles, relatedTitles) {
  const words = (s) => String(s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const related = new Set((relatedTitles || []).map(foldAlnum))
  const beforeColon = new Set(titles.map((t) => /^([^:：]+)[:：]/.exec(String(t || ''))?.[1]).filter((p) => p && words(p).length >= 3).map(foldAlnum))
  return names.some((name) => {
    const parts = String(name || '').split(/\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean)
    if (parts.length < 2) return false
    return titles.some((t) => {
      const W = words(t)
      // A title another own title runs on from (a search title cut short: `Hokuto no Ken Raoh Gaiden Ten no`) is no whole title.
      if (W.length < 4 || titles.some((o) => { const V = words(o); return V.length > W.length && W.every((w, i) => V[i] === w) })) return false
      let at = 0; let gaps = 0; let gap = 0; const from = []
      for (const part of parts) {
        const P = words(part)
        if (!P.length) return false
        let found = -1
        for (let i = at; i + P.length <= W.length; i++) if (P.every((w, k) => W[i + k] === w)) { found = i; break }
        if (found >= 0 && (from.length ? true : found === 0)) {
          // The words left out may name no installment: a season, part, cour, sequel number or `final` left out is another work's
          // name (`Attack on Titan - Part 2` is no line of `Attack on Titan Season 3 Part 2`; review-293).
          if (found > at && W.slice(at, found).some((w) => INSTALLMENT_WORD.test(w))) return false
          if (found > at) { gaps++; gap = found - at }
          from.push(part); at = found + P.length
        } else if (!beforeColon.has(foldAlnum(part))) return false
      }
      return from.length >= 2 && at === W.length && gaps === 1 && gap <= 2 && !related.has(foldAlnum(from.join(' ')))
    })
  })
}

/**
 * The line before its episode and tags splits at one spaced dash into two names, each a title of one related work as written (case and
 * marks aside), the first none of the target's own catalog names (`rawSearchTitles`, else `titles`): the line names that work.
 * @param {string} release @param {any} target
 */
function namesRelatedByTwoTitles (release, target) {
  const names = releaseTitlePrefix(String(release || '').replace(/_/g, ' ')).split(/\s+[-–—]\s+/).map(foldAlnum)
  if (names.length !== 2 || names.some((name) => name.length < 3)) return false
  const own = new Set((Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : target?.titles || []).map(foldAlnum))
  if (own.has(names[0])) return false
  // R220-3: A line stating the target's own release year alongside its year-qualified catalog title (`[ACR] Hashire Melos! -
  // Run Melos! (1992)` for `Hashire Melos (1992)` beside unyeared 1979 `Hashire Melos` / `Run Melos`) names the target.
  const targetYear = Number(target?.year)
  if (targetYear > 0 && new RegExp(String.raw`(?:^|[^0-9])${targetYear}(?=$|[^0-9])`).test(String(release || '')) &&
      names.some((name) => own.has(`${name}${targetYear}`))) return false
  // A line stating the target's own season names the target, whatever names it shares with the season before it (`[Muse] BOFURI - Itai
  // no wa Iya nano de Bougyoryoku ni Kyokufuri Shitai to Omoimasu S2 - 03` for the second season: both names are the first season's
  // titles too; server gate of 2026-11-12, four rows the round before accepted).
  const stated = Number(seasonTokenFromReleaseTitle(String(release || '').replace(/_/g, ' ')))
  if (stated > 1 && stated === Number(target?.seasonHint)) return false
  // An extra lives under its parent's name (`S00E01`, the season pack with the OVA in it): for an OVA / ONA / special target the two
  // names of its own parent series are no other work (parity run of 9ae80e0d, Mayonaka no Occult Koumuin OVA 110173: every row of the
  // OVA, `[CW] Mayonaka no Occult Koumuin - Midnight Occult Civil Servants S00E01 or S01E13` and the S01 packs, was refused here and
  // the delivered copy lost). The rules that read the parent route decide those lines, as before this guard.
  if (targetCanUseExtrasParent(target)) {
    const parents = new Set(extrasParentTitles(Array.isArray(target?.titles) ? target.titles : []).map(foldAlnum))
    if (names.every((name) => parents.has(name))) return false
  }
  return relatedOf(target).some((relation) => { const titles = new Set(titlesOf(relation).map(foldAlnum)); return names.every((name) => titles.has(name)) })
}

/**
 * The titles of an extra's one PARENT that open one of the extra's own catalog names and are shorter than it (`Triage X` for `Triage X:
 * RECOLLECTION XOXO`), four characters at least.
 * @param {any} target
 */
function parentHeadsOfOwnName (target) {
  const parents = relatedOf(target).filter((relation) => relation?.relationType === 'PARENT')
  if (parents.length !== 1) return []
  const own = (Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : target?.titles || []).map(foldAlnum)
  return titlesOf(parents[0]).filter((title) => { const key = foldAlnum(title); return key.length >= 4 && own.some((name) => name.length > key.length && name.startsWith(key)) })
}

const KIND_WORD_RE = /^(.*?\S)\s+(?:OVAs?|OADs?|ONAs?|Specials?)\b\s*[-–—:~]?\s*(.*)$/i
/**
 * A line naming an extra by its one parent's title (`parentHeadsOfOwnName`) and a kind word, nothing else but the closing words of one of
 * the extra's own catalog names (its subtitle, a leading article and a year aside).
 * @param {string} line @param {any} target
 */
function namesParentHeadAndKind (line, target) {
  const heads = parentHeadsOfOwnName(target).map(foldAlnum)
  if (!heads.length) return false
  const m = KIND_WORD_RE.exec(releaseTitlePrefix(String(line || '').replace(/[._]/g, ' ')).trim())
  if (!m) return false
  const before = foldAlnum(m[1])
  const after = foldAlnum(m[2].replace(/(?:^|\s)(?:19|20)\d{2}(?=\s*$)/, ''))
  const own = (Array.isArray(target?.rawSearchTitles) && target.rawSearchTitles.length ? target.rawSearchTitles : target?.titles || []).map(foldAlnum)
  if (heads.some((head) => {
    if (!before.startsWith(head)) return false
    const sub = (before.slice(head.length) + after).replace(/^the/, '')
    return sub === '' || (sub.length >= 6 && own.some((name) => name.length > sub.length && name.endsWith(sub)))
  })) return true
  // R174-1: When the sole serial PARENT already has one title opening the extra's own name (`heads.length >= 1`)
  // and has zero rival extras (`extras.length === 0`), another title of that same sole parent (e.g. its English title
  // `The Rolling Girls` when the extra only has a romaji title `Rolling☆Girls: Chibi...`) + the extra's own kind word
  // (`Specials`/`OVA`/`ONA`, nothing after it) names this extra.
  if (inspectionEra().extraFileProof && after === '') {
    const parents = relatedOf(target).filter((relation) => relation?.relationType === 'PARENT')
    const p = parents.length === 1 && serialFormat(parents[0]) && Array.isArray(parents[0].extras) && parents[0].extras.length === 0 ? parents[0] : null
    if (p) {
      const fmt = formatOf(target)
      const kindTok = String(m[0]).slice(m[1].length)
      const kindFits = (fmt === 'SPECIAL' && /\bSpecials?\b/i.test(kindTok)) ||
        (fmt === 'OVA' && /\b(?:OVAs?|OADs?)\b/i.test(kindTok)) ||
        (fmt === 'ONA' && /\bONAs?\b/i.test(kindTok))
      if (kindFits && titlesOf(p).some((t) => { const k = foldAlnum(t); return k.length >= 4 && before === k })) return true
    }
  }
  return false
}

const PARENT_EXTRA_PACK_CLAUSE = /[+&]\s*(?:the\s+)?(?:OVAs?(?:x\d+|×\d+)?|OADs?|OAVs?|ONAs?|Specials?|SPs?|Extras?)\b/i
const PARENT_ONA_PACK_CLAUSE = /[+&]\s*(?:the\s+)?(?:ONAs?|Specials?|SPs?|Extras?)\b/i
const PARENT_TV_COMMA_EXTRA_CLAUSE = /\bTV\s*,\s*(?:the\s+)?(?:OVAs?|OADs?|OAVs?|Specials?|SPs?|Extras?)\b/i
const PARENT_SPAN_PAREN_EXTRA_CLAUSE = /\(\s*0*1\s*[-~–]\s*\d{1,3}\s*\)\s*\(\s*(?:OVAs?|OADs?|OAVs?|ONAs?|Specials?|Extras?)\s*\)/i
const PARENT_SPAN_PAREN_ONA_CLAUSE = /\(\s*0*1\s*[-~–]\s*\d{1,3}\s*\)\s*\(\s*(?:ONAs?|Specials?|Extras?)\s*\)/i
/**
 * A parent+extra pack listing naming an extra's sole serial PARENT/PREQUEL (`Show (Season 1+Extra)`, `Show TV + OVA`,
 * `[group][Show][TV 01-12+OVA+SP]`, `Show S1 + S2 + OVAs`, `Show - (01-13) (Specials)`, `Show - TV, Special & Music`).
 * Never admits plain TV packs without an extra clause, and never admits bare `+OVA`/`+OAD` packs for an `ONA` target.
 * @param {string} line @param {any} target
 */
function namesParentExtraPack (line, target) {
  const spaced = String(line || '').replace(/[._]/g, ' ').trim()
  const isOna = formatOf(target) === 'ONA'
  const clause = isOna ? PARENT_ONA_PACK_CLAUSE : PARENT_EXTRA_PACK_CLAUSE
  const spanParenClause = isOna ? PARENT_SPAN_PAREN_ONA_CLAUSE : PARENT_SPAN_PAREN_EXTRA_CLAUSE
  const tvCommaClause = !isOna && PARENT_TV_COMMA_EXTRA_CLAUSE.test(spaced)
  const extrasOmakeClause = inspectionEra().extraFileProof && !isOna && /\bextras\s+(?:and|&|\+)\s+omake\b/i.test(spaced)
  // R187-1 / R187-2 / R233-3: Dedicated specials/extras-only bundle (`Rurouni Kenshin rare specials and recap`,
  // `Rurouni Kenshin VHS Specials and Recaps`, `Sonic X (Japanese version) 480i REMUX - Extras`) for a SPECIAL target.
  const dedicatedSpecialsClause = inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' &&
    (/\b(?:(?:rare|vhs|dvd|bd|tv|bonus)\s+)?specials?\s+(?:and|&|\+)\s+(?:recaps?|extras?|omake|ovas?)\b/i.test(spaced) ||
      /\s[-–—]\s*(?:Extras?|Specials?)\s*$/i.test(spaced))
  const completeParentMultiOva = inspectionEra().extraFileProof && formatOf(target) === 'OVA' && Number(target?.episodes) >= 2 &&
    /\(\s*complete\s*\)/i.test(spaced) &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId)) &&
    relatedOf(target).length === 1 && relatedOf(target)[0]?.relationType === 'PARENT' && formatOf(relatedOf(target)[0]) === 'TV'
  // R268-2: A 1-ep declared-decimal SPECIAL (`Episode 3.5`) may be bundled directly inside its PARENT or
  // ALTERNATIVE serial's BD/BDRip pack (`Osomatsu-san S1 BDrip ... (USBD)`) without a `+ OVA` tag;
  // lines below still require matching season + parent title, and delivery demands the exact decimal file.
  const declaredDecimalBdPack = inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 &&
    ownTitleList(target).some((t) => /\b(?:episode|ep\.?)\s*0*\d{1,2}\.[1-9]\b/i.test(String(t || ''))) &&
    /\b(?:BD(?:Rip|Remux)?|Blu-?Ray|USBD|JPBD)\b/i.test(spaced) &&
    relatedOf(target).some((r) => ['PARENT', 'ALTERNATIVE'].includes(r?.relationType) && serialFormat(r) && Number(r?.episodes) >= 6)
  if (!spaced || (!clause.test(spaced) && !spanParenClause.test(spaced) && !tvCommaClause && !extrasOmakeClause && !dedicatedSpecialsClause && !completeParentMultiOva && !declaredDecimalBdPack)) return false
  // R153-2a: Cross-era franchise multi-movie + specials/extras mega-pack (`Movies 10-23 + Specials`,
  // `Movies 1-5, 20-22 + Specials`, spanning >=9 movies or disjoint movie eras): admit for SPECIAL/OVA/ONA
  // targets whose own or related title opens with the pack's leading franchise stem; delivery verification still proves the exact file.
  const movSpanM = /\bmovies?\s+(\d{1,2})\s*[-~–]\s*(\d{1,2})(?:\s*,\s*(\d{1,2})\s*[-~–]\s*(\d{1,2}))?.*[+&]\s*(?:the\s+)?(?:specials?|extras?|shorts?|bonus)\b/i.exec(spaced)
  if (movSpanM && ((Number(movSpanM[2]) - Number(movSpanM[1]) >= 8) || Boolean(movSpanM[3])) &&
      ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target))) {
    const foldAscii = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
    const leadSeg = spaced.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/\s+[-–—]\s+/)[0].trim()
    const leadKeys = new Set()
    const bareLead = leadSeg.replace(/\s*\([^()]{2,30}\)\s*/g, ' ').trim()
    if (foldAscii(bareLead).length >= 6) leadKeys.add(foldAscii(bareLead))
    for (const pm of leadSeg.matchAll(/\(([^()]{4,30})\)/g)) {
      const pk = foldAscii(pm[1])
      if (pk.length >= 6) leadKeys.add(pk)
    }
    if (leadKeys.size) {
      const targetAndRelTitles = [
        ...ownTitleList(target),
        ...relatedOf(target).filter((r) => ['PARENT', 'ALTERNATIVE', 'SEQUEL', 'OTHER'].includes(r?.relationType)).flatMap((r) => titlesOf(r))
      ]
      if (targetAndRelTitles.some((t) => { const tk = foldAscii(t); return [...leadKeys].some((lk) => tk.startsWith(lk)) })) return true
    }
  }
  const serialParents = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL'].includes(r?.relationType) && serialFormat(r))
  const movieParents = !serialParents.length ? relatedOf(target).filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'MOVIE') : []
  const ovaSpecialParents = !serialParents.length && !movieParents.length && ['SPECIAL', 'OVA'].includes(formatOf(target))
    ? relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['OVA', 'SPECIAL'].includes(formatOf(r)))
    : []
  if (ovaSpecialParents.length === 1) {
    const pTitles = titlesOf(ovaSpecialParents[0])
    const isCompleteFranchiseBundle = /\bcomplete\s+collection\b/i.test(spaced) ||
      (/\+\s*(?:OVAs?(?:x\d+|×\d+)?|Specials?)\b/i.test(spaced) && /\+\s*Movies?\b/i.test(spaced))
    if (isCompleteFranchiseBundle) {
      const spacedFold = foldAlnum(spaced)
      const spacedWords = new Set(String(spaced).toLowerCase().match(/[a-z0-9]+/g) || [])
      const headMatch = pTitles.some((pt) => {
        const preColon = String(pt || '').split(/\s*[:：]\s*/)[0].trim()
        const preDash = String(pt || '').split(/\s+[-–—]\s+/)[0].trim()
        const pcFold = foldAlnum(preColon)
        if (pcFold.length >= 10 && spacedFold.includes(pcFold)) return true
        if (pcFold.length >= 8 && spacedFold.includes(pcFold)) {
          const extraWords = (preDash.toLowerCase().match(/[a-z]{6,}/g) || []).filter((w) => !pcFold.includes(w))
          if (extraWords.some((w) => spacedWords.has(w))) return true
        }
        return false
      })
      if (headMatch) return true
    }
    // R230-2 / R235-2: SPECIAL whose sole PARENT is an OVA (`Tennis no Ouji-sama: Zenkoku Taikai-hen Final`,
    // `Tennis no Ouji-sama OVA ANOTHER STORY: Kako to Mirai no Message`) admits a non-video `<ParentTitle> ... - OVA + SP`
    // pack (also matching `<Head> OVA <Subseries>: ...` with inline `OVA` stripped when `<Subseries>` is >= 8 alnum).
    if (inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' && formatOf(ovaSpecialParents[0]) === 'OVA' &&
        /\bOVAs?\s*[+&]\s*(?:the\s+)?(?:SPs?|Specials?|Extras?|Bonus)\b/i.test(spaced)) {
      const spacedFold = foldAlnum(spaced)
      if (pTitles.some((pt) => {
        const pf = foldAlnum(pt)
        if (pf.length >= 10 && spacedFold.includes(pf)) return true
        const preColon = String(pt || '').split(/\s*[:：]\s*/)[0].trim()
        const om = /^(.+?)\s+OVA\s+(.+)$/i.exec(preColon)
        if (!om) return false
        const subFk = foldAlnum(om[2])
        const joinedFk = foldAlnum(`${om[1]} ${om[2]}`)
        return subFk.length >= 8 && joinedFk.length >= 14 && spacedFold.includes(joinedFk)
      })) return true
    }
  }
  const isDeclaredDecimalSpecial = inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 &&
    ownTitleList(target).some((t) => /\b(?:episode|ep\.?)\s*0*\d{1,2}\.[1-9]\b/i.test(String(t || '')))
  const isDedicatedDashExtras = inspectionEra().extraFileProof && formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 &&
    /\s[-–—]\s*(?:Extras?|Specials?)\s*$/i.test(spaced)
  // R268-2: A 1-ep declared-decimal SPECIAL (`Episode 3.5`) may be bundled directly inside its sole
  // ALTERNATIVE serial's Season-1 BD/BDRip pack (`Osomatsu-san S1 BDrip ... (USBD)`) without a `+ OVA` tag;
  // lines below still enforce matching season (`parentSeason`), and delivery demands the exact decimal file.
  const altExtraRe = isDeclaredDecimalSpecial ? /(?:[+&]\s*(?:the\s+)?(?:OVAs?|OADs?|Specials?|Extras?)|\b(?:BD(?:Rip|Remux)?|Blu-?Ray|USBD|JPBD))\b/i
    : isDedicatedDashExtras ? /\s[-–—]\s*(?:Extras?|Specials?)\s*$/i
      : /[+&]\s*(?:the\s+)?(?:Specials?|Extras?)\b/i
  const altParents = !serialParents.length && !movieParents.length && altExtraRe.test(spaced)
    ? relatedOf(target).filter((r) => r?.relationType === 'ALTERNATIVE' && serialFormat(r) &&
        titlesOf(r).some((rt) => {
          const rk = foldAlnum(rt)
          if (isDedicatedDashExtras) return rk.length >= 6 && ownTitleList(target).some((ot) => foldAlnum(ot).startsWith(rk) && foldAlnum(ot).length > rk.length)
          return rk.length >= (isDeclaredDecimalSpecial ? 8 : 10) && ownTitleList(target).some((ot) => foldAlnum(ot).slice(0, Math.min(10, rk.length)) === rk.slice(0, Math.min(10, rk.length)))
        }))
    : []
  const directTvParents = serialParents.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
  const parent = serialParents.length === 1 ? serialParents[0]
    : (inspectionEra().extraFileProof && directTvParents.length === 1 && serialParents.every((r) => r === directTvParents[0] || (r?.relationType === 'PREQUEL' && formatOf(r) === formatOf(target)))
        ? directTvParents[0]
        : (movieParents.length === 1 ? movieParents[0] : (altParents.length === 1 ? altParents[0] : null)))
  if (!parent) return false
  const isMovieParent = formatOf(parent) === 'MOVIE'
  const releaseYears = (spaced.match(/(?<!\d)(?:19|20)\d{2}(?!\d)/g) || []).map(Number)
  const parentTitles = titlesOf(parent).map((t) => {
    let s = String(t || '').replace(/\s*\((?:TV|ONA|OVA|OAD)\)\s*$/i, '').trim()
    // R175-3: A year-disambiguated parent title (`Ranma ½ (1989)`) also names its undated complete pack
    // (`[Refha] Ranma ½ TV + Movies + OVAs`) when the release states no conflicting year.
    const ym = inspectionEra().extraFileProof ? /\s*\(((?:19|20)\d{2})\)\s*$/.exec(s) : null
    if (ym && (!releaseYears.length || releaseYears.includes(Number(ym[1])))) s = s.slice(0, ym.index).trim()
    return s
  }).filter(Boolean)
  if (!parentTitles.length) return false
  const movieParentSubMatched = isMovieParent && parentTitles.some((t) => {
    const m = /^.+?\s*[:：]\s*(.+)$/.exec(t)
    const sub = m ? foldAlnum(m[1]) : ''
    return sub.length >= 6 && foldAlnum(spaced).includes(sub)
  })
  if (isMovieParent && !/\b(?:movies?|films?)\s*[+&]\s*(?:the\s+)?(?:OVAs?|OADs?|OAVs?|ONAs?|Specials?|SPs?|Extras?)\b/i.test(spaced) &&
      !(movieParentSubMatched && /\b(?:movies?|films?)\b/i.test(spaced) && /[+&]\s*(?:OVAs?|OADs?|Specials?|SPs?|Extras?)\b/i.test(spaced))) return false
  const parentSeason = parentTitles.map((t) => canonicalTitle(t).season).find((s) => s > 0) ?? 1
  const seasonSpan = releaseSeasonSpan(spaced)
  const statedSeason = seasonTokenFromReleaseTitle(spaced)
  if (!isMovieParent) {
    if (seasonSpan) {
      if (parentSeason < seasonSpan.lo || parentSeason > seasonSpan.hi) return false
    } else if (Number.isFinite(statedSeason) && statedSeason > 0 && statedSeason !== parentSeason) {
      return false
    }
  }
  const latinKey = (s) => (String(s || '').normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []).join('')
  const romajiWoKey = (s) => {
    const k = foldAlnum(String(s || '').replace(/\bwo\b/gi, 'o'))
    return k.length >= 8 ? k : ''
  }
  const cleanHead = (raw) => {
    const pre = releaseTitlePrefix(String(raw || '').replace(/(\S)\/(\S)/g, '$1 $2'))
      .replace(/\b(?:movies?|films?)\s*[+&]\s*(?:the\s+)?(?:OVAs?|OADs?|OAVs?|ONAs?|Specials?|SPs?|Extras?).*$/i, ' ')
      .replace(/[+&]\s*(?:the\s+)?(?:OVAs?|OADs?|OAVs?|ONAs?|Specials?|SPs?|Extras?|Movies?|Films?).*$/i, ' ')
      .replace(/\bextras\s+(?:and|&|\+)\s+omake\b.*$/i, ' ')
      .replace(/(?:\b(?:rare|vhs|dvd|bd|tv|bonus)\s+)?\bspecials?\s+(?:and|&|\+)\s+(?:recaps?|extras?|omake|ovas?)\b.*$/i, ' ')
      .replace(/\s[-–—]\s*(?:Extras?|Specials?)\s*$/i, ' ')
      .replace(/\b0*1\s*[-~–]\s*\d{1,3}\s*$/i, ' ')
      .replace(/\s*\([^()]{2,30}\)\s*/g, ' ')
      .replace(/\b(?:BD|DVD)-?BOX\b/gi, ' ')
      .replace(/\b(?:TV|Complete|Series|Batch|Collection|Full)\b/gi, ' ')
    return stripSeasonWords(pre).body || pre
  }
  const candidates = [cleanHead(spaced)]
  const glossStripped = spaced.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*\((?:Eps?\b|Episodes?\b|Seasons?\b|S\d|Complete\b|BD\b|DVD\b|1080p|720p|\d{4}).*$/i, '')
  if (glossStripped && glossStripped !== spaced) {
    candidates.push(cleanHead(glossStripped.replace(/\s*\([^()]{2,30}\)\s*/g, ' ')))
  }
  const allBr = /^\[[^\]]+\]\s*\[([^\]]+)\]/.exec(spaced)
  if (allBr) candidates.push(cleanHead(allBr[1]))
  const aka = /\(\s*(?:also\s+known\s+as|aka)\s*:\s*([^)]+)\)/i.exec(spaced)
  if (aka) {
    for (const seg of aka[1].split(/\s*(?:\/\/|\|)\s*/)) {
      if (seg.trim()) candidates.push(cleanHead(seg))
    }
  }
  const inlineAkaHead = spaced.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(]/)[0].trim()
  if (/\s+a[\s.]*k[\s.]*a\.?\s+/i.test(inlineAkaHead)) {
    for (const seg of inlineAkaHead.split(/\s+a[\s.]*k[\s.]*a\.?\s+/i)) {
      if (seg.trim()) candidates.push(cleanHead(seg))
    }
  }
  // R227-1: Bilingual pipe-separated parent+extra pack headers (`[DB] Romaji | English + ONA + Specials`,
  // `[Mysteria] Romaji | English+Specials+ONA`): evaluate each pipe-delimited alias independently.
  if (inspectionEra().extraFileProof && inlineAkaHead.includes('|')) {
    for (const seg of inlineAkaHead.split(/\s*\|\s*/)) {
      if (seg.trim()) candidates.push(cleanHead(seg))
    }
  }
  const candKeys = [...new Set(candidates.flatMap((c) => [foldAlnum(c), latinKey(c), romajiWoKey(c)]).filter((k) => k.length >= 5))]
  if (!candKeys.length) return false
  const completeSeriesPack = /\bcomplete\s+series\b/i.test(spaced)
  // R222-1: Multi-extra franchise collection bundle (`[OVA×3+Movie2D&3D+SP]`, `OVAs + Movies`, `OVA x3 + Specials`)
  // filed under the season-stripped franchise base of a season-2+ PARENT serial (`Ghost in the Shell: Stand Alone Complex`
  // for `... 2nd GIG`); delivery verification still requires full manifest file-proof.
  const multiExtraFranchiseBundle = inspectionEra().extraFileProof && !isMovieParent &&
    /\b(?:OVAs?\s*[×xX*]\s*[2-9]|Movies?\s*[×xX*]\s*[2-9]|OVAs\b)/i.test(spaced) &&
    (/[+&]\s*(?:Movies?|Films?|SPs?|Specials?|Extras?|OVAs?)\b/i.test(spaced) || /\b(?:Movies?|Films?)\s*[+&]\s*(?:OVAs?|Specials?)\b/i.test(spaced))
  const fullFranchiseBundle = completeSeriesPack || dedicatedSpecialsClause || (inspectionEra().extraFileProof && /\btv\s*[+&]\s*movies?\s*[+&]\s*(?:ovas?|specials?)\b/i.test(spaced))
  const ownFoldsForHead = fullFranchiseBundle ? ownTitleList(target).map(foldAlnum).filter(Boolean) : []
  const parentKeys = new Set(parentTitles.flatMap((t) => {
    const stripped = stripSeasonWords(t).body || t
    const bare = stripped.replace(/\s+(?:[2-9]|[1-9]\d|II|III|IV|V|VI)$/i, '').trim()
    const list = [foldAlnum(t), latinKey(t), romajiWoKey(t)]
    if (isMovieParent) {
      const noEd = t.replace(/\s+(?:Complete|Director'?s\s+Cut)\s*$/i, '').trim()
      list.push(foldAlnum(noEd), latinKey(noEd))
      if (movieParentSubMatched) {
        const preColon = t.split(/\s*[:：]\s*/)[0].trim()
        const preMovie = preColon.replace(/\s+(?:the\s+movie|movie(?:\s+\d+)?|gekijouban)\s*$/i, '').trim()
        if (preColon) list.push(foldAlnum(preColon), latinKey(preColon))
        if (preMovie && preMovie !== preColon) list.push(foldAlnum(preMovie), latinKey(preMovie))
      }
    }
    if (seasonSpan && seasonSpan.lo <= parentSeason && parentSeason <= seasonSpan.hi) {
      list.push(foldAlnum(stripped), latinKey(stripped), foldAlnum(bare), latinKey(bare))
    }
    if (multiExtraFranchiseBundle && foldAlnum(stripped).length >= 10) {
      list.push(foldAlnum(stripped), latinKey(stripped))
      if (foldAlnum(bare).length >= 10) list.push(foldAlnum(bare), latinKey(bare))
      const ordBare = stripped.replace(/\s+(?:2nd|3rd|4th|[2-9](?:nd|rd|th))\s+[A-Za-z]{2,12}\s*$/i, '').trim()
      if (ordBare && ordBare !== stripped && foldAlnum(ordBare).length >= 10) {
        list.push(foldAlnum(ordBare), latinKey(ordBare))
      }
    }
    if (completeSeriesPack) {
      const franBase = stripped.replace(/\s*(?:\+\s*plus|dai\s+(?:ni|san|yon)\s+ki)\s*$/i, '').trim()
      if (franBase && franBase !== t) list.push(foldAlnum(franBase), latinKey(franBase))
    }
    if (fullFranchiseBundle && !isMovieParent && /[:：]\s+/.test(t)) {
      const preColon = t.split(/\s*[:：]\s+/)[0].trim()
      const pcFold = foldAlnum(preColon)
      if (pcFold.length >= 6 && ownFoldsForHead.some((ok) => ok.startsWith(pcFold))) {
        list.push(pcFold, latinKey(preColon))
      }
    }
    return list
  }).filter((k) => k.length >= 5))
  return candKeys.some((ck) => parentKeys.has(ck))
}

/**
 * R153-2b: Full Blu-ray Remux release of a PARENT TV series (`Gundam Build Fighters S02 Try [BD Remux ...]`)
 * for a multi-ep ONA/OVA/SPECIAL whose own title shares a >=12-char franchise prefix with that PARENT TV;
 * delivery verification strictly requires the target's own dedicated subfolder inside the torrent.
 * @param {string} line @param {any} target
 */
function namesParentBdRemuxPack (line, target) {
  const fmt = formatOf(target)
  const eps = Number(target?.episodes)
  const spaced = String(line || '').replace(/[._]/g, ' ').trim()
  const isRemux = ['ONA', 'OVA', 'SPECIAL'].includes(fmt) && eps >= 2 && /\b(?:bd|blu-?ray)\s*remux\b/i.test(spaced)
  // R182-1: Under extraFileProof, also allow a compact sole-PARENT BD disc pack (`[Group] Parent (BD, 720p)`)
  // carrying no explicit season/OVA/batch tag into manifest inspection when the extra's own title opens with the
  // full parent title; delivery still demands strict file-level proof from inside the torrent.
  const isBdPack = !isRemux && inspectionEra().extraFileProof &&
    ['ONA', 'OVA', 'SPECIAL'].includes(fmt) && eps >= 2 &&
    /\(\s*bd(?:\s*,|\s+\d{3,4}p\s*\))/i.test(spaced) &&
    !/\b(?:season\s*\d+|s0?\d+|ova|ovas|batch)\b/i.test(spaced)
  // R183-1 / R184-2: Under extraFileProof, for a SPECIAL (`episodes >= 1`) with a sole serial or multi-ep OVA PARENT
  // (or a 1-ep OVA with a sole serial PARENT on a BDRip series/integration pack) whose own title opens with the
  // parent's full title, allow the parent's BD/BDRip release (or `S1+S2` pack) into manifest inspection so exact
  // own-titled bonus/OVA files inside the disc pack (`Picture Drama 01..N`, `27 OVA`, `Special/<Exact Own Title>`)
  // can be proven.
  const isSpecialParentBd = !isRemux && !isBdPack && inspectionEra().extraFileProof &&
    ((fmt === 'SPECIAL' && eps >= 1 && /(?:\[|\(|\b)(?:bd|bdrip|blu-?ray)(?:\]|\)|,|\b)/i.test(spaced)) ||
      (fmt === 'OVA' && eps === 1 && /\b(?:bdrip|blu-?ray)\s+series\b/i.test(spaced))) &&
    !/\+\s*ovas?\b/i.test(spaced)
  // R247-1: Under extraFileProof, for a 1-ep `Specials`-titled ONA with non-empty `episodeTitles.own` and a sole
  // PARENT ONA (`episodes >= 2`, `extras.length === 0`, zero rival relations), allow a flat parent-named pack
  // (without explicit season >= 2 or movie/OVA tags) whose head matches the sole parent ONA into manifest inspection
  // so a contiguous counted-on disc run `1..(P+K)` can prove `P+1`.
  const isOnaSpecialsParentPack = !isRemux && !isBdPack && !isSpecialParentBd && inspectionEra().extraFileProof &&
    fmt === 'ONA' && eps === 1 && Number(target?.nextEpisode) === 1 &&
    Array.isArray(target?.episodeTitles?.own) && target.episodeTitles.own.length > 0 &&
    ownTitleList(target).some((t) => /\bSpecials?\b/i.test(String(t || ''))) &&
    relatedOf(target).length === 1 &&
    relatedOf(target)[0]?.relationType === 'PARENT' && formatOf(relatedOf(target)[0]) === 'ONA' &&
    Number(relatedOf(target)[0]?.episodes) >= 2 &&
    Array.isArray(relatedOf(target)[0]?.extras) && relatedOf(target)[0].extras.length === 0 &&
    !/\b(?:season\s*[2-9]|s0*[2-9]|movies?|films?|gekijou?ban|ova|ovas|oad|oads)\b/i.test(spaced)
  if (!isRemux && !isBdPack && !isSpecialParentBd && !isOnaSpecialsParentPack) return false
  const head = spaced.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(isSpecialParentBd ? /[[(/]/ : /[[(]/)[0].trim()
  if (!head) return false
  const noSeasonHead = (isSpecialParentBd
    ? head.replace(/\bS0?1\s*[+~-]\s*S?0?\d{1,2}\b/gi, ' ').replace(/\bS0?1\b/gi, ' ')
    : head.replace(/\bS0?\d{1,2}\b/gi, ' '))
    .replace(/\s+/g, ' ')
    .trim()
  const minKeyLen = (isSpecialParentBd || isOnaSpecialsParentPack) ? 8 : 12
  const candKeys = new Set([foldAlnum(head), foldAlnum(noSeasonHead)].filter((k) => k.length >= minKeyLen))
  if (!candKeys.size) return false
  const ownFolds = ownTitleList(target).map(foldAlnum).filter((k) => k.length >= minKeyLen)
  const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' &&
    (serialFormat(r) || (isSpecialParentBd && formatOf(r) === 'OVA' && Number(r?.episodes) >= 2)))
  // R255-1a: Under extraFileProof, a 1-ep SPECIAL whose sole relation is an ALTERNATIVE TV series within +-1 year
  // and whose own title opens with `<altTvTitle> <distinctive Edition/Version/Cut/Preview>` (e.g. `Macross Frontier
  // Deculture Edition`) may inspect the sole ALTERNATIVE TV's BD/BDRip release; delivery demands the unique alternate/
  // preview subfolder video matching that distinctive qualifier alongside the TV's 1..P run.
  const altTvParents = isSpecialParentBd && !parents.length && fmt === 'SPECIAL' && eps === 1 && Number(target?.nextEpisode) === 1 &&
    relatedOf(target).length === 1 && relatedOf(target)[0]?.relationType === 'ALTERNATIVE' &&
    formatOf(relatedOf(target)[0]) === 'TV' && Number(relatedOf(target)[0]?.episodes) >= 6 &&
    Number(target?.year) > 0 && Number(relatedOf(target)[0]?.year) > 0 &&
    Math.abs(Number(relatedOf(target)[0].year) - Number(target.year)) <= 1 &&
    ownTitleList(target).some((t) => /\b(?:edition|version|ver\.?|cut|preview)\b/i.test(String(t || '')))
    ? [relatedOf(target)[0]] : []
  const effectiveParents = parents.length ? parents : altTvParents
  if ((isBdPack || isSpecialParentBd || isOnaSpecialsParentPack) && effectiveParents.length !== 1) return false
  if (isOnaSpecialsParentPack) {
    const parentKeys = [...new Set(titlesOf(effectiveParents[0]).map(foldAlnum).filter((k) => k.length >= 8))]
    return parentKeys.some((pk) => candKeys.has(pk)) && ownFolds.some((ok) => parentKeys.some((pk) => ok.startsWith(pk)))
  }
  const isShortCompiledExtra = isBdPack && fmt === 'ONA' &&
    Number(target?.duration) > 0 && Number(target?.duration) <= 5 &&
    Number(target?.year) > 0 && Number(effectiveParents[0]?.year) > 0 &&
    Math.abs(Number(effectiveParents[0].year) - Number(target.year)) <= 1 &&
    ownTitleList(target).some((t) => {
      const s = String(t || '').trim()
      return s && !/\b(?:ova|oad|oav|ona|specials?|movies?)\s*$/i.test(s) &&
        foldAlnum(s).length >= 18 && (s.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 3
    })
  if (isSpecialParentBd || isShortCompiledExtra) {
    const yrs = [...spaced.matchAll(/\b((?:19|20)\d{2})\b/g)].map((m) => Number(m[1]))
    const pYr = Number(effectiveParents[0]?.year) || 0
    const tYr = Number(target?.year) || 0
    if (yrs.length && (pYr || tYr) && !yrs.some((y) => (pYr && Math.abs(y - pYr) <= 1) || (tYr && Math.abs(y - tYr) <= 1))) {
      return false
    }
  }
  return effectiveParents.some((p) => titlesOf(p).some((pt) => {
    const pk = foldAlnum(pt)
    if (candKeys.has(pk)) {
      if (isShortCompiledExtra) return true
      return (isBdPack || isSpecialParentBd)
        ? ownFolds.some((ok) => (altTvParents.length ? (ok.startsWith(pk) && ok.length >= pk.length + 10) : ok.startsWith(pk)) ||
            (isSpecialParentBd && eps >= 2 && pk.length >= 16 && ok.slice(0, 16) === pk.slice(0, 16)))
        : ownFolds.some((ok) => ok.slice(0, 12) === pk.slice(0, 12))
    }
    if (isShortCompiledExtra && /[:：]/.test(String(pt || ''))) {
      const colHead = String(pt || '').split(/\s*[:：]\s*/)[0].trim()
      const ck = foldAlnum(colHead)
      if (ck.length >= 14 && (colHead.toLowerCase().match(/[a-z]{2,}/g) || []).length >= 3 && candKeys.has(ck)) return true
    }
    return false
  }))
}

/**
 * R154-2a: DVD/BD batch of a sole serial PREQUEL (`[SHiN-gx] Candy Boy [DVD][480p h.264]`) for a 1-ep SPECIAL/OVA
 * whose own title explicitly carries a coded extra tag `<Prequel> EX0?N` (`Candy☆Boy EX02`): delivery verification
 * strictly requires the exact `EX 02`/`EX02` video file inside the torrent.
 * @param {string} line @param {any} target
 */
function namesPrequelDiscPackForCodedExtra (line, target) {
  if (!['SPECIAL', 'OVA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const spaced = String(line || '').replace(/[._]/g, ' ').trim()
  if (!/(?:\[|\b)(?:dvd|dvdrip|bd|bdrip|blu-?ray)(?:\]|\b)/i.test(spaced)) return false
  const prequels = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && serialFormat(r))
  if (prequels.length !== 1) return false
  const prequelKeys = new Set(titlesOf(prequels[0]).map(foldAlnum).filter((k) => k.length >= 6))
  if (!prequelKeys.size) return false
  const hasCodedEx = ownTitleList(target).some((t) => {
    const m = /^(.+?)\s+EX\s*0*(\d{1,2})(?:\b|\s|[-–—:])/i.exec(String(t || '').trim())
    return m && prequelKeys.has(foldAlnum(m[1]))
  })
  if (!hasCodedEx) return false
  const head = spaced.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(]/)[0].trim()
  return Boolean(head && prequelKeys.has(foldAlnum(head)))
}

/**
 * R105-1: A 1-ep SPECIAL/OVA/ONA linked to a related MOVIE whose title is a strict prefix of an own literal title
 * (leaving a >=8-char own subtitle absent from all related works), when an alias segment of `line` prefixes
 * `Gekijouban ` / `Eiga ` / `The Movie ` / `Movie ` onto that exact >=14-char literal own title.
 */
function namesMoviePrefixedExtra (line, target) {
  if (!['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  const movies = relatedOf(target).filter((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(r?.relationType) && formatOf(r) === 'MOVIE')
  if (!movies.length) return false
  const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter((k) => k.length >= 6)
  const ownLits = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean).map(foldAlnum).filter((k) => k.length >= 14))]
  const qualifiedLits = ownLits.filter((lk) => movies.some((m) => titlesOf(m).some((mt) => {
    const mk = foldAlnum(mt)
    if (mk.length < 8 || !lk.startsWith(mk)) return false
    const sub = lk.slice(mk.length)
    return sub.length >= 8 && !relFolds.some((rf) => rf.includes(sub))
  })))
  if (!qualifiedLits.length) return false
  const litSet = new Set(qualifiedLits)
  const rawSegs = [
    ...String(line || '').split(/\s*\|\s*/),
    ...[...String(line || '').matchAll(/\(([^()]+)\)/g)].map((m) => m[1])
  ]
  return rawSegs.some((seg) => {
    const stripped = String(seg || '').replace(/^\s*(?:gekijouban|eiga|the\s+movie|movie)\s+/i, '').trim()
    return stripped !== String(seg || '').trim() && litSet.has(foldAlnum(stripped))
  })
}

/**
 * R106-1: Multi-season franchise pack (`Show (Season 1+2+3)`) whose stated season span covers a serial sequel's
 * season (`seasonHint` or `mappedSeason` > 1), where the pack's >=2-word franchise head is a strict word-prefix
 * of both an own title of `target` and a title of a direct same-format `PREQUEL` (or equals the prequel's title).
 */
function franchiseSeasonSpanPack (line, target) {
  const isExtraChild = ['SPECIAL', 'OVA'].includes(formatOf(target)) && Number(target?.episodes) >= 2
  if (!serialFormat(target) && !isExtraChild) return false
  const want = Number(target?.seasonHint) > 1 ? Number(target.seasonHint) : (Number(target?.mappedSeason) > 1 ? Number(target.mappedSeason) : 0)
  const span = releaseSeasonSpan(line)
  if (!span) return false
  const altAnthology = !isExtraChild && !(want > 1) && span.lo === 1 && span.hi >= 3
  const namedSequelSpan = !isExtraChild && !(want > 1) && span.lo === 1 && span.hi >= 2
  const extraParentSpan = isExtraChild && span.lo === 1 && span.hi >= 2
  if (!altAnthology && !namedSequelSpan && !extraParentSpan && (want < span.lo || want > span.hi)) return false
  // R449-2: If the pack explicitly enumerates a comma-separated list of seasons (`saison 1, 2, 3, 5`),
  // strictly require `want` to be one of the listed seasons (reject omitted season 4!).
  const commaListMatch = /\b(?:Seasons?|Saisons?|Stagion[ei]|Temporadas?|Staffeln?)\s*(\d{1,2})((?:\s*,\s*\d{1,2})+)\b/i.exec(String(line || ''))
  if (commaListMatch && !altAnthology && !namedSequelSpan && !extraParentSpan) {
    const listed = [+commaListMatch[1], ...[...commaListMatch[2].matchAll(/\d{1,2}/g)].map((m) => Number(m[0]))].filter((n) => n > 0)
    if (listed.length >= 2 && !listed.includes(want)) return false
  }
  const relTypes = extraParentSpan
    ? ['PARENT']
    : (altAnthology ? ['PREQUEL', 'ALTERNATIVE'] : ['PREQUEL'])
  const prequels = relatedOf(target).filter((r) => relTypes.includes(r?.relationType) && (formatOf(r) === formatOf(target) || serialFormat(r)))
  if (!prequels.length) return false
  const wordsOf = (s) => (String(s || '').normalize('NFKD').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(' ')
  const ownWords = ownTitleList(target).map(wordsOf).filter(Boolean)
  const preqWords = prequels.flatMap((r) => titlesOf(r)).map(wordsOf).filter(Boolean)
  const stripSeasonListTail = (s) => String(s || '')
    .replace(/\b(?:Seasons?|Saisons?|Stagion[ei]|Temporadas?|Staffeln?)\s*\d{1,2}(?:\s*(?:,|&|and|et|\+|\/|-|–|\bto\b)\s*(?:(?:Seasons?|Saisons?|S)\s*)?\d{1,2})+\b.*$/i, '')
    .replace(/\bS\s*\d{1,2}\s*(?:[-–]|\bto\b)\s*S\s*\d{1,2}\b.*$/i, '')
    .trim()
  const rawHeadNoGroup = String(line || '').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[\(\[]/)[0]
  const prefixNoList = stripSeasonListTail(rawHeadNoGroup)
  const rawCands = [
    stripSeasonWords(releaseTitlePrefix(String(line || ''))).body,
    ...prefixNoList.split(/\s*\/\s*/).map((seg) => stripSeasonWords(seg).body),
    ...[...String(line || '').matchAll(/\(([^()]+)\)/g)].map((m) => stripSeasonWords(m[1]).body)
  ]
  const strictHead = !(want > 1)
  for (const raw of rawCands) {
    const head = wordsOf(raw)
    if (!head || head.split(' ').length < 2 || head.replace(/ /g, '').length < (strictHead ? 10 : 6)) continue
    const prefixesOwn = ownWords.some((ow) => ow.startsWith(`${head} `))
    const matchesPreq = preqWords.some((pw) => pw === head || (!strictHead && pw.startsWith(`${head} `)))
    if (prefixesOwn && matchesPreq) return true
  }
  return false
}

/**
 * R113-1: Release naming an exact >=8-char literal own title (absent from all related works) with a trailing
 * bonus-supplement clause (`+ Trailer`, `+ PV`, `+ Teaser`, `+ Preview`, `+ CM`).
 */
function namesOwnTitleWithBonusSupplement (rawTitle, release, target) {
  const BONUS_TAIL = /(?:\s*[+&]\s*(?:trailers?|pvs?|teasers?|previews?|cms?|promos?))+\s*$/i
  const relKeys = new Set(relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter((k) => k.length >= 4))
  const ownKeys = new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .filter(Boolean).map(foldAlnum).filter((k) => k.length >= 8 && !relKeys.has(k)))
  if (!ownKeys.size) return false
  for (const cand of [rawTitle, releaseTitlePrefix(String(release || '').replace(/_/g, ' '))]) {
    const s = String(cand || '').trim()
    if (!s || !BONUS_TAIL.test(s)) continue
    const stripped = s.replace(BONUS_TAIL, '').trim()
    const key = foldAlnum(stripped)
    if (key.length >= 8 && ownKeys.has(key)) return true
  }
  return false
}

/**
 * R227-2: 1-ep ultra-short promo/crossover ONA/SPECIAL (`1 <= duration <= 2`, zero rival extras/aliasOwners)
 * with a >=12-char own literal title absent from all related titles, released as `<OwnLiteralTitle> - Trailer|Teaser|PV|Promo`.
 */
function namesUltraShortPromoOwnTitle (release, target) {
  if (!['ONA', 'SPECIAL'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  if (!(Number(target?.duration) > 0 && Number(target.duration) <= 2)) return false
  const targetId = Number(target?.anilistId)
  if (relatedOf(target).some((r) => Number(r?.id) !== targetId && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)))) return false
  if ((target?.aliasOwners || []).some((w) => Number(w?.id) !== targetId)) return false
  const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
  const ownKeys = new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .filter(Boolean).map(foldAlnum).filter((k) => k.length >= 12 && !relFolds.some((rf) => rf === k || rf.includes(k))))
  if (!ownKeys.size) return false
  const s = String(release || '').replace(/\.(?:mkv|mp4|m4v|avi|webm|ogm)$/i, '').replace(/[._]/g, ' ')
  const clean = s.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').replace(/\s+/g, ' ').trim()
  const m = /^(.+?)(?:\s*[-–—:]\s*|\s+)(?:trailer|teaser|pv|promo)$/i.exec(clean)
  return !!(m && ownKeys.has(foldAlnum(m[1])))
}

/**
 * R113-4: Single-episode OVA/SPECIAL/ONA with a sole serial PARENT and own title `<head>: <sub>`, where `<head>` (>=6 chars)
 * prefixes a title of that parent and `<sub>` (>=6 chars, non-generic, absent from all related/rival titles), when the line
 * carries `<head>` (or parent title) followed by a format kind word (`OVA`/`OAD`/`Special`) and corner-quoted/delimited `<sub>`.
 */
function namesParentHeadKindAndQuotedSubtitle (line, target) {
  if (!['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && serialFormat(r))
  if (parents.length !== 1) return false
  const parentFolds = titlesOf(parents[0]).map(foldAlnum).filter((k) => k.length >= 6)
  if (!parentFolds.length) return false
  const targetId = Number(target?.anilistId)
  const otherKeys = [
    ...relatedOf(target).flatMap((r) => titlesOf(r)),
    ...(target?.aliasOwners || []).filter((o) => Number(o?.id) !== targetId).flatMap((o) => titlesOf(o))
  ].map(foldAlnum).filter((k) => k.length >= 4)
  const GENERIC_SUB = /^(?:specials?|ovas?|oads?|oavs?|onas?|extras?|bonus(?:es)?|shorts?|omake|recaps?|digests?|prologues?|epilogues?|pilots?|trailers?|pvs?)$/i
  const spaced = String(line || '').replace(/[._]/g, ' ').replace(/\.(?:mkv|mp4|m4v|avi|webm|ogm)$/i, '')
  const lineFold = foldAlnum(spaced)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  for (const lt of ownLits) {
    const m = /^(.+?)\s*(?:[:：]|[-–—])\s*(.+)$/.exec(String(lt).trim())
    if (!m) continue
    const headFk = foldAlnum(m[1])
    const subRaw = m[2].trim()
    const subFk = foldAlnum(subRaw)
    if (headFk.length < 6 || subFk.length < 6 || GENERIC_SUB.test(subRaw)) continue
    if (!parentFolds.some((pf) => pf === headFk || pf.startsWith(headFk))) continue
    if (otherKeys.some((ok) => ok.includes(subFk))) continue
    if (!lineFold.includes(headFk) && !parentFolds.some((pf) => lineFold.includes(pf))) continue
    const subEsc = subRaw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s._-]+')
    const pat = new RegExp(`(?:^|[^A-Za-z0-9])(?:OVA|OAD|OAV|ONA|Special)\\s*(?:[「『\\[]\\s*${subEsc}\\s*[」』\\]]|[-–—:]\\s*${subEsc}(?=$|[\\s([「『]))`, 'i')
    if (pat.test(spaced)) return true
  }
  return false
}

/**
 * R114-1: Single-episode release whose headline joins an exact >=8-char literal own title and a distinctive >=10-char
 * (>=2-word) post-colon own subtitle from another own title (absent from all related/rival titles), with optional trailing
 * format marker (`OVA`/`OAD`/`Special`), e.g. `[Group] Bleach Jump Festa 2005 - The Sealed Sword Frenzy OVA`.
 */
function namesOwnTitlePlusDistinctiveOwnSubtitle (line, target) {
  if (Number(target?.episodes) !== 1) return false
  const targetId = Number(target?.anilistId)
  const otherKeys = [
    ...relatedOf(target).flatMap((r) => titlesOf(r)),
    ...(target?.aliasOwners || []).filter((o) => Number(o?.id) !== targetId).flatMap((o) => titlesOf(o))
  ].map(foldAlnum).filter((k) => k.length >= 6)
  const ownLits = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean))]
  const ownFolds = new Set(ownLits.map(foldAlnum).filter((k) => k.length >= 8))
  const subFolds = new Set()
  for (const lt of ownLits) {
    const m = /^.+?\s*[:：]\s*(.+)$/.exec(String(lt).trim())
    if (!m) continue
    const sub = m[1].trim()
    const words = sub.match(/[A-Za-z0-9]+/g) || []
    const fk = foldAlnum(sub)
    if (words.length >= 2 && fk.length >= 10 && !otherKeys.some((ok) => ok.includes(fk))) subFolds.add(fk)
  }
  if (!ownFolds.size || !subFolds.size) return false
  const cleaned = String(line || '').replace(/\.(?:mkv|mp4|m4v|avi|webm|ogm)$/i, '')
    .replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').replace(/\s+/g, ' ').trim()
  const parts = cleaned.split(/\s*[-–—:]\s+/)
  if (parts.length < 2) return false
  const left = foldAlnum(parts[0])
  const right = foldAlnum(parts.slice(1).join(' ').replace(/\s+(?:OVA|OAD|OAV|ONA|Specials?)\s*$/i, '').trim())
  return ownFolds.has(left) && subFolds.has(right)
}

/**
 * R114-4: Unnumbered pack for a 2-part same-year theatrical movie pair (`Zenpen`/`Kouhen`, `Part 1`/`Part 2`) whose
 * shared >=10-char (>=2-word) base head appears with `Movie`/`Film` (`Bishoujo Senshi Sailor Moon Eternal - Movie`).
 */
function twoPartMoviePairPack (line, target) {
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1 || !(Number(target?.year) > 0)) return false
  const strippedPart = (t, re) => {
    const m = re.exec(String(t || '').trim())
    return m ? m[1].replace(/[\s:：\-–—]+$/, '').trim() : null
  }
  const PART1 = /^(.+?)(?:\s*[-–—:：]\s*zenpen|\s+(?:the\s+movie\s+)?part\s*1)\s*$/i
  const PART2 = /^(.+?)(?:\s*[-–—:：]\s*kouhen|\s+(?:the\s+movie\s+)?part\s*2)\s*$/i
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  const isP2 = ownLits.some((t) => PART2.test(String(t).trim()))
  const isP1 = !isP2 && ownLits.some((t) => PART1.test(String(t).trim()))
  if (!isP1 && !isP2) return false
  const partnerRel = relatedOf(target).find((r) => r?.relationType === (isP2 ? 'PREQUEL' : 'SEQUEL') &&
    formatOf(r) === 'MOVIE' && Number(r?.episodes) === 1 && Number(r?.year) === Number(target.year))
  if (!partnerRel) return false
  const ownHeads = new Set(ownLits.map((t) => strippedPart(t, isP2 ? PART2 : PART1)).filter(Boolean).map(foldAlnum).filter((k) => k.length >= 10))
  const sharedHeads = titlesOf(partnerRel).map((t) => strippedPart(t, isP2 ? PART1 : PART2)).filter(Boolean)
    .filter((h) => (h.match(/[A-Za-z0-9]+/g) || []).length >= 2 && ownHeads.has(foldAlnum(h))).map(foldAlnum)
  if (!sharedHeads.length) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!/\b(?:movies?|films?|gekijou?ban)\b/i.test(spaced)) return false
  const singlePart = /\bpart\s*([12])(?!\s*[-~–&+]\s*2)\b/i.exec(spaced)
  if (singlePart && Number(singlePart[1]) !== (isP2 ? 2 : 1)) return false
  const lf = foldAlnum(spaced)
  return sharedHeads.some((hk) => lf.includes(hk))
}

/**
 * R115-4: Dual-script franchise anthology pack (`[AI-Raws] Fatal Fury / 餓狼伝説 BDRip 1080p MKV`) carrying both a
 * >=6-char Latin colon-head of a 1-ep SPECIAL/OVA/MOVIE and a >=3-CJK native head present in `target.nativeTitles`.
 */
function franchiseDualScriptAnthologyPack (line, target) {
  if (!['SPECIAL', 'OVA', 'MOVIE'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const raw = String(line || '')
  if (!/[\/|／]/.test(raw) || /\b(?:the\s+motion\s+picture|movie\s*\d|part\s*[2-9])\b/i.test(raw)) return false
  const latinHeads = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])]
    .filter(Boolean).flatMap((t) => {
      const h = /^([^:：\-–—]+)\s*[:：\-–—]/.exec(String(t).trim())?.[1] || ''
      const stripped = h.replace(/\s+\d{1,2}\s*$/, '').trim()
      return [h, stripped]
    })
    .map(foldAlnum).filter((k) => k.length >= 6))]
  const natives = (target?.nativeTitles || []).map((t) => String(t || '').replace(/\s+/g, '')).filter((t) => (t.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length >= 6)
  if (!latinHeads.length || !natives.length) return false
  const lf = foldAlnum(raw)
  if (!latinHeads.some((h) => lf.includes(h))) return false
  const cjkRuns = [...raw.matchAll(/[\u3040-\u30ff\u4e00-\u9fff]{3,}/g)].map((m) => m[0])
  return cjkRuns.some((run) => natives.some((nt) => nt.includes(run)))
}

/**
 * R115-5: 1-ep short promo SPECIAL/ONA (`duration <= 5`) whose nativeTitles contain `漫画` (Manga) and literal titles
 * contain `<head> Special PV` or `<head> PV`, when the release inserts `Manga` before `(Special) PV`.
 */
function namesMangaSpecialPv (line, target) {
  if (!['SPECIAL', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  if (!(Number(target?.duration) > 0 && Number(target.duration) <= 5)) return false
  if (!(target?.nativeTitles || []).some((nt) => String(nt || '').includes('漫画'))) return false
  const cleaned = String(line || '').replace(/\.(?:mkv|mp4|m4v|avi|webm|ogm)$/i, '')
    .replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').replace(/\s+/g, ' ').trim()
  const m = /^(.+?)\s+manga\s+((?:special\s+)?pv)\s*$/i.exec(cleaned)
  if (!m) return false
  const withoutManga = foldAlnum(`${m[1]} ${m[2]}`)
  if (withoutManga.length < 10) return false
  const ownFolds = new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean).map(foldAlnum))
  return ownFolds.has(withoutManga)
}

/**
 * R115-6: Franchise collection pack carrying `<head>` + `MK <lo>-<hi>` covering a multi-ep OVA/SPECIAL's `Mk-II` / `Mk-III` ordinal.
 */
function mkOrdinalCollectionPack (line, target) {
  if (!['OVA', 'SPECIAL'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 }
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  let headKeys = []
  let ord = 0
  for (const lt of ownLits) {
    const m = /^(.+?)\s+mk\.?\s*[-–—]?\s*(vi|iv|iii|ii|i|v|[1-6])\s*$/i.exec(String(lt).trim())
    if (!m) continue
    const k = ROMAN[m[2].toLowerCase()] || Number(m[2])
    const hk = foldAlnum(m[1])
    if (hk.length >= 10 && k >= 1 && k <= 6) { headKeys.push(hk); ord = k }
  }
  if (!headKeys.length || !ord) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const span = /\bmk\.?\s*(\d)\s*[-~–]\s*(\d)\b/i.exec(spaced)
  if (!span) return false
  const lo = Number(span[1]); const hi = Number(span[2])
  if (ord < lo || ord > hi || hi <= lo) return false
  const lf = foldAlnum(spaced)
  return headKeys.some((hk) => lf.includes(hk))
}

/**
 * R116-3: 1-ep SPECIAL/OVA/ONA with a single same-year CHARACTER/PARENT/SIDE_STORY serial TV/ONA relation, zero rival
 * SPECIAL/OVA/ONA relations, and zero competing aliasOwners, released as `<Related Serial Title> Short Anime`.
 */
function namesRelatedSerialShortAnime (line, target) {
  if (!['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const targetId = Number(target?.anilistId)
  if ((target?.aliasOwners || []).some((w) => Number(w?.id) !== targetId)) return false
  const rels = relatedOf(target)
  if (rels.some((r) => Number(r?.id) !== targetId && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)))) return false
  const serials = rels.filter((r) => ['CHARACTER', 'PARENT', 'SIDE_STORY'].includes(r?.relationType) &&
    ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 4 &&
    (!Number(target?.year) || !Number(r?.year) || Number(r.year) === Number(target.year)))
  if (serials.length !== 1) return false
  if (Array.isArray(serials[0].extras) && serials[0].extras.some((e) => Number(e?.id) !== targetId)) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!/\bshort\s+anime\b/i.test(spaced)) return false
  const beforeShort = spaced.split(/\bshort\s+anime\b/i)[0] || ''
  const bf = foldAlnum(beforeShort)
  return titlesOf(serials[0]).some((t) => {
    const k = foldAlnum(t)
    return k.length >= 10 && String(t).trim().split(/\s+/).length >= 2 && bf.includes(k)
  })
}

/**
 * R116-4: 1-ep OVA/SPECIAL whose sole relation is a PREQUEL multi-ep OVA (zero other OVA/SPECIAL relations, zero rival
 * extras on the prequel), released as `<Prequel OVA> Extra - <Subtitle>`.
 */
function namesPrequelOvaExtra (line, target) {
  if (!['OVA', 'SPECIAL'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const targetId = Number(target?.anilistId)
  const rels = relatedOf(target)
  if (rels.length !== 1 || rels[0]?.relationType !== 'PREQUEL' || formatOf(rels[0]) !== 'OVA' || !(Number(rels[0]?.episodes) >= 2)) return false
  if (Array.isArray(rels[0].extras) && rels[0].extras.some((e) => Number(e?.id) !== targetId)) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!/\b(?:extra|special)\b/i.test(spaced)) return false
  if (/(?:[-–—]|\b(?:ep(?:isode)?|ova|sp)\b)\s*0*\d{1,2}\b/i.test(spaced)) return false
  const lf = foldAlnum(spaced)
  const preqTitles = titlesOf(rels[0]).flatMap((t) => {
    const s = String(t || '').trim()
    const afterColon = /^.+?\s*[:：]\s*(.+)$/.exec(s)?.[1]?.trim()
    return afterColon ? [s, afterColon] : [s]
  })
  return preqTitles.some((pt) => {
    const pk = foldAlnum(pt)
    return pk.length >= 10 && lf.includes(pk)
  })
}

/**
 * R116-5: Multi-season franchise pack `<Head> TV<S>` (`Huyao Xiao Hongniang TV4`) for a chained ONA/TV whose native
 * titles include `<CJK><S>` and whose exact episode count is unique among related serials.
 */
function franchiseTvOrdinalPack (line, target) {
  const count = Number(target?.episodes)
  if (!['ONA', 'TV'].includes(formatOf(target)) || !(count >= 6) || !(Number(target?.chainEpisodes) > 0)) return false
  const rels = relatedOf(target)
  if (!rels.some((r) => r?.relationType === 'PREQUEL' && ['ONA', 'TV'].includes(formatOf(r)))) return false
  if (rels.some((r) => ['ONA', 'TV'].includes(formatOf(r)) && Number(r?.episodes) === count)) return false
  const cleaned = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').trim()
  const m = /^(.+?)\s+tv\s*([2-9])\s*$/i.exec(cleaned)
  if (!m) return false
  const ord = Number(m[2])
  const allOwnForCjk = [...(target?.nativeTitles || []), ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
  if (!allOwnForCjk.some((nt) => new RegExp(`[\\u3040-\\u30ff\\u4e00-\\u9fff]\\s*${ord}(?!\\d)`).test(String(nt || '')))) return false
  const headFold = foldAlnum(m[1])
  if (headFold.length < 12) return false
  const ownTitles = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  return ownTitles.some((t) => {
    const pre = /^([^:：\-–—]+)\s*[:：\-–—]/.exec(String(t).trim())?.[1]
    return pre && foldAlnum(pre) === headFold && String(pre).trim().split(/\s+/).length >= 3
  })
}

/**
 * R116-2: 1-ep theatrical short SPECIAL/OVA released as `<Franchise> Movie [N] Short - <Exact >=14-char Own Title>`.
 */
function namesMovieShortOwnTitle (line, target) {
  if (!['SPECIAL', 'OVA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const m = /\b(?:movie|film)\s*(?:\d{1,2}\s*)?short\b([\s\S]*)$/i.exec(spaced) ||
    (inspectionEra().extraFileProof ? /\b(?:movie|film|gekijou?ban)\b[\s\S]*?\bshort\b([\s\S]*)$/i.exec(spaced) : null)
  if (!m) return false
  const tailFold = foldAlnum(m[1])
  const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
  const targetId = Number(target?.anilistId)
  const rivalKeys = new Set((target?.aliasOwners || []).filter((w) => Number(w?.id) !== targetId).map((w) => String(w?.key || '').split('|')[0]).filter(Boolean))
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const fk = foldAlnum(lt)
    return fk.length >= 14 && String(lt).trim().split(/\s+/).length >= 3 && tailFold.includes(fk) &&
      !relFolds.some((rf) => rf.includes(fk)) && !rivalKeys.has(fk)
  })
}

/**
 * R117-3: Movie-series `+ Specials` pack (`Koukaku Kidoutai Arise: Ghost in the Shell + Specials (Border 1 - 4)`)
 * for a SPECIAL/ONA/OVA whose PARENT relation(s) are MOVIE(s) sharing a >=10-char franchise head.
 */
function multiParentMovieSpecialsPack (line, target) {
  if (!['SPECIAL', 'ONA', 'OVA'].includes(formatOf(target))) return false
  const count = Number(target?.episodes)
  if (!(count >= 1)) return false
  const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'MOVIE')
  if (count >= 2 ? parents.length < count : parents.length !== 1) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!/[+&]\s*(?:the\s+)?(?:specials?|ovas?|extras?)\b/i.test(spaced)) return false
  const lf = foldAlnum(spaced)
  const heads = new Set()
  for (const p of parents) {
    for (const t of titlesOf(p)) {
      const m = /^(.+?)\s*[-–—]\s*(?:border|part|chapter|vol|movie|film|\d)/i.exec(String(t || '').trim())
      if (m) {
        const hk = foldAlnum(m[1])
        if (hk.length >= 10) heads.add(hk)
        const preColon = /^([^:：]+)\s*[:：]/.exec(m[1])?.[1]
        if (preColon && foldAlnum(preColon).length >= 10) heads.add(foldAlnum(preColon))
      }
    }
  }
  return [...heads].some((hk) => lf.includes(hk))
}

/**
 * R117-5: Standalone 1-ep OVA (`Head: Subtitle THE ANIMATION`) released as `<Head> THE ANIMATION` alongside its >=3-CJK native prefix.
 */
function namesStandaloneOvaPreColonTheAnimationWithNative (line, target) {
  if (formatOf(target) !== 'OVA' || Number(target?.episodes) !== 1) return false
  if (relatedOf(target).length) return false
  const targetId = Number(target?.anilistId)
  if ((target?.aliasOwners || []).some((w) => Number(w?.id) !== targetId)) return false
  const nativeHeads = (target?.nativeTitles || []).flatMap((nt) => {
    const m = /^([\u3040-\u30ff\u4e00-\u9fff]{3,})/.exec(String(nt || '').trim())
    return m ? [m[1]] : []
  })
  if (!nativeHeads.length) return false
  const raw = String(line || '')
  if (!nativeHeads.some((nh) => raw.includes(nh))) return false
  const lf = foldAlnum(raw)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const m = /^([^:：]+)\s*[:：]\s*.+\s+the\s+animation\s*$/i.exec(String(lt).trim())
    if (!m) return false
    const hk = foldAlnum(m[1])
    return hk.length >= 8 && m[1].trim().split(/\s+/).length >= 2 && lf.includes(`${hk}theanimation`)
  })
}

/**
 * R118-3: Multi-ep compiled OVA/ONA/SPECIAL (`count >= 2`, unique count among related extras) carrying its >=6-char Latin
 * colon-head, >=3-CJK native prefix, and explicit `全<count>話` total-episode marker (`Ane Log ... 姉ログ ... 全6話`).
 */
function namesCjkFullCountCompiledExtra (line, target) {
  const count = Number(target?.episodes)
  if (!['OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) || !(count >= 2) || Number(target?.nextEpisode) !== 1) return false
  const targetId = Number(target?.anilistId)
  if (relatedOf(target).some((r) => Number(r?.id) !== targetId && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(r)) && Number(r?.episodes) === count)) return false
  const raw = String(line || '')
  if (!new RegExp(`全\\s*${count}\\s*話`).test(raw)) return false
  const nativeHeads = (target?.nativeTitles || []).flatMap((nt) => {
    const m = /^([\u3040-\u30ff\u4e00-\u9fff]{3,})/.exec(String(nt || '').trim())
    return m ? [m[1]] : []
  })
  if (!nativeHeads.length || !nativeHeads.some((nh) => raw.includes(nh))) return false
  const lf = foldAlnum(raw)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const m = /^([^:：]+)\s*[:：]/.exec(String(lt).trim())
    const hk = m ? foldAlnum(m[1]) : ''
    return hk.length >= 6 && lf.includes(hk)
  })
}

/**
 * R426-4: Numbered TV remake (`format === 'TV'`, `episodes >= 12`, `year > 0`, trailing ordinal `2..9` and
 * `ALTERNATIVE` TV remake with a different year & episode count) delivered as a Japanese complete pack carrying
 * the base franchise title (`>= 10` alnum), exact `第<N>作目?` (NFKC), exact `target.year`, and exact `全<count>話`.
 */
function namesCjkSeriesOrdinalRemakePack (line, target) {
  if (formatOf(target) !== 'TV') return false
  const count = Number(target?.episodes)
  const yr = Number(target?.year)
  if (!(count >= 12) || !(yr > 0)) return false
  const altTvs = relatedOf(target).filter((r) => r?.relationType === 'ALTERNATIVE' && formatOf(r) === 'TV')
  if (!altTvs.length || altTvs.some((r) => Number(r?.year) === yr || Number(r?.episodes) === count)) return false
  const ordM = /\s([2-9])\s*$/.exec(String(target?.title || '').trim())
  const ord = ordM ? Number(ordM[1]) : (Number(target?.seasonHint) >= 2 && Number(target?.seasonHint) <= 9 ? Number(target.seasonHint) : 0)
  if (!(ord >= 2 && ord <= 9)) return false
  const norm = String(line || '').normalize('NFKC')
  if (!new RegExp(`第\\s*0*${ord}\\s*作目?`).test(norm)) return false
  if (!new RegExp(`全\\s*0*${count}\\s*[話话]`).test(norm)) return false
  if (!new RegExp(`(?:^|[^0-9])${yr}(?=$|[^0-9])`).test(norm)) return false
  const baseKeys = [...new Set([
    target?.title,
    target?.english,
    ...(target?.rawSearchTitles || []),
    ...altTvs.flatMap((r) => titlesOf(r))
  ].map((t) => foldAlnum(String(t || '').replace(/\s+[2-9]\s*$/, '').trim())).filter((k) => k.length >= 10))]
  const lf = foldAlnum(norm)
  return baseKeys.some((k) => lf.includes(k))
}

/**
 * R119-1: 1-ep SPECIAL/OVA/ONA with `<Head>: <Unique >=15-char >=3-word Sub>` where both `<Head>` and `<Sub>`
 * appear in order inside the release (allowing an intermediate subseries/movie-short/ANA tag between them).
 */
function namesColonHeadAndUniqueSubExtra (line, target) {
  if (!['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (/\b0?1\s*[-~]\s*0?[2-9]\b/.test(spaced)) return false
  const lf = foldAlnum(spaced)
  const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
  const targetId = Number(target?.anilistId)
  const rivalKeys = new Set((target?.aliasOwners || []).filter((w) => Number(w?.id) !== targetId).map((w) => String(w?.key || '').split('|')[0]).filter(Boolean))
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const m = /^([^:：]+)\s*[:：]\s*(.+)$/.exec(String(lt).trim())
    if (!m) return false
    const hk = foldAlnum(m[1])
    const sub = m[2].trim()
    const sk = foldAlnum(sub)
    if (hk.length < 8 || sk.length < 15 || sub.split(/\s+/).length < 3) return false
    if (relFolds.some((rf) => rf.includes(sk)) || rivalKeys.has(sk)) return false
    const hi = lf.indexOf(hk)
    const si = lf.indexOf(sk)
    return hi >= 0 && si > hi
  })
}

/**
 * R119-3: 1-ep anthology movie/extra (`>=2` same-year `OTHER` 1-ep relations) released as
 * `<Anthology Project Synonym (word-bag, year/year-1)> - <Main Title>` (`Young Animator Training Project 2011 - Buta`).
 */
function namesAnthologyProjectMainTitle (line, target) {
  if (!['MOVIE', 'OVA', 'ONA', 'SPECIAL'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const tYear = Number(target?.year)
  if (!(tYear > 0)) return false
  const sameYearOthers = relatedOf(target).filter((r) => r?.relationType === 'OTHER' &&
    ['MOVIE', 'OVA', 'ONA', 'SPECIAL'].includes(formatOf(r)) && Number(r?.episodes) === 1 && Number(r?.year) === tYear)
  if (sameYearOthers.length < 2) return false
  const mainTitle = String(target?.title || '').trim()
  const mainKey = foldAlnum(mainTitle)
  if (mainKey.length < 3) return false
  if (sameYearOthers.some((r) => titlesOf(r).some((t) => foldAlnum(t) === mainKey))) return false
  const cleaned = String(line || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^(?:\s*[[(][^\])]*[\])])+/, '').replace(/[._]/g, ' ').trim()
  const parts = cleaned.split(/\s+[-–—:]\s+/)
  if (parts.length < 2) return false
  const head = parts[0]
  const tail = parts.slice(1).join(' ').replace(/[[(][^\])]*[\])]/g, ' ').trim()
  if (foldAlnum(tail) !== mainKey) return false
  const wordsOf = (s) => [...new Set(String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter((w) => w.length >= 3 && !/^\d{4}$/.test(w)))]
  const headWords = new Set(wordsOf(head))
  const headYears = [...head.matchAll(/\b(19\d\d|20\d\d)\b/g)].map((m) => Number(m[1]))
  if (headYears.some((y) => y < tYear - 1 || y > tYear)) return false
  const ownLits = [target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const synWords = wordsOf(lt)
    if (synWords.length < 3 || foldAlnum(lt).length < 15) return false
    return synWords.every((w) => headWords.has(w))
  })
}

/**
 * R119-4: 2-part theatrical double-bill MOVIE (`episodes === 2`) released as a single compiled movie carrying its unique
 * >=30-char (>=5-word) literal subtitle (`Digimon Hurricane Touchdown!! Supreme Evolution!! The Golden Digimentals (Movie 3)`).
 */
function namesCompiledTwoPartMovieUniqueSubtitle (line, target) {
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 2) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (/\b0?1\s*[-~]\s*0?[2-9]\b/.test(spaced)) return false
  const lf = foldAlnum(spaced)
  const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
  const targetId = Number(target?.anilistId)
  const rivalKeys = new Set((target?.aliasOwners || []).filter((w) => Number(w?.id) !== targetId).map((w) => String(w?.key || '').split('|')[0]).filter(Boolean))
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const subs = [String(lt).trim()]
    const m = /^.+?\s*(?:[:：]|\s[-–—]\s)\s*(.+)$/.exec(String(lt).trim())
    if (m) subs.push(m[1].trim())
    return subs.some((s) => {
      const sk = foldAlnum(s)
      return sk.length >= 30 && s.split(/\s+/).length >= 5 && lf.includes(sk) &&
        !relFolds.some((rf) => rf.includes(sk)) && !rivalKeys.has(sk)
    })
  })
}

/**
 * R119-5: 1-ep extra carrying its unique >=12-char (>=3-word) literal own title + explicit extra kind word +
 * `Episode <rel.episodes + 1>` (unaired post-finale bonus episode: `Hand Shakers: Go ago Go OVA | Episode 13`).
 */
function namesUnairedNextEpOwnTitledExtra (line, target) {
  if (!['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!/\b(?:ova|oad|oav|specials?|ona)\b/i.test(spaced)) return false
  const epM = /\b(?:episode|ep\.?)\s*0*(\d{1,3})\b/i.exec(spaced)
  if (!epM) return false
  const epNum = Number(epM[1])
  const relMatch = relatedOf(target).some((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(r?.relationType) &&
    ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 6 && Number(r.episodes) + 1 === epNum)
  if (!relMatch) return false
  const lf = foldAlnum(spaced)
  const relFolds = relatedOf(target).flatMap((r) => titlesOf(r)).map(foldAlnum).filter(Boolean)
  const targetId = Number(target?.anilistId)
  const rivalKeys = new Set((target?.aliasOwners || []).filter((w) => Number(w?.id) !== targetId).map((w) => String(w?.key || '').split('|')[0]).filter(Boolean))
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const lk = foldAlnum(lt)
    return lk.length >= 12 && String(lt).trim().split(/\s+/).length >= 3 && lf.includes(lk) &&
      !relFolds.some((rf) => rf.includes(lk)) && !rivalKeys.has(lk)
  })
}

/**
 * R119-6: Multi-ep SPECIAL (`episodes >= 2`) whose PARENT is a multi-ep OVA (`parent.episodes >= 2`),
 * inside `<Parent> 01-<parent.episodes> + SP` pack (`I''s Pure (アイズ) - 01-06 + SP + OVA`).
 */
function parentOvaPlusSpPack (line, target) {
  const count = Number(target?.episodes)
  if (formatOf(target) !== 'SPECIAL' || !(count >= 2)) return false
  const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'OVA' && Number(r?.episodes) >= 2)
  if (parents.length !== 1) return false
  const pEps = Number(parents[0].episodes)
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const lf = foldAlnum(spaced)
  if (new RegExp(`\\b0?1\\s*[-~]\\s*0?${pEps}\\b`).test(spaced) && /[+&]\s*(?:sp|specials?|bonus|extras?)\b/i.test(spaced)) {
    return titlesOf(parents[0]).some((pt) => { const pk = foldAlnum(pt); return pk.length >= 6 && lf.includes(pk) })
  }
  // R167-1: Multi-ep SPECIAL (`count >= 2`) whose sole relation is a same-count PARENT OVA (`pEps === count`, zero rival extras),
  // inside a parent OVA release pack (`Seto no Hanayome | My Bride is a Mermaid OVA Jin+Gi`): file proof requires paired SP files.
  if (inspectionEra().extraFileProof && pEps === count && relatedOf(target).length === 1 &&
      (!Array.isArray(parents[0].extras) || !parents[0].extras.some((e) => Number(e?.id) !== Number(target?.anilistId))) &&
      /\b(?:ova|oad|oav)s?\b/i.test(spaced)) {
    return titlesOf(parents[0]).some((pt) => {
      const pk = foldAlnum(pt)
      const base = foldAlnum(String(pt || '').replace(/\s+(?:ova|oad|oav)s?\s*$/i, ''))
      return (pk.length >= 6 && lf.includes(pk)) || (base.length >= 8 && lf.includes(base))
    })
  }
  return false
}

/**
 * R119-7: Multi-ep TV series (`episodes >= 10`) inside `<Title> Series + Movie` pack where a >=14-char literal synonym
 * matches the release headline within 1 vowel insertion/deletion and the inserted/deleted word literally appears in another own title
 * (`Violinist of Hamelin Series + Movie` vs synonym `Violinist of Hameln (1997)` + romaji `Hamelin no Violin Hiki`).
 */
function seriesPlusMovieOwnVowelVariantPack (line, target) {
  if (formatOf(target) !== 'TV' || !(Number(target?.episodes) >= 10)) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const m = /\bseries\s*\+\s*(?:the\s+)?movies?\b/i.exec(spaced)
  if (!m) return false
  const head = spaced.slice(0, m.index).replace(/^(?:\s*[[(][^\])]*[\])])+/, '').trim()
  const hWords = head.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (hWords.length < 2 || foldAlnum(head).length < 14) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const allOwnWords = new Set(ownLits.flatMap((t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)))
  const oneVowelDiff = (a, b) => {
    if (a === b) return true
    if (Math.abs(a.length - b.length) !== 1) return false
    const [sh, lo] = a.length < b.length ? [a, b] : [b, a]
    for (let i = 0; i < lo.length; i++) {
      if (/[aeiou]/.test(lo[i]) && lo.slice(0, i) + lo.slice(i + 1) === sh) return true
    }
    return false
  }
  return ownLits.some((lt) => {
    const cleanLt = String(lt).replace(/\(\s*(?:19\d\d|20\d\d)\s*\)/g, ' ').trim()
    const lWords = cleanLt.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
    if (lWords.length !== hWords.length || foldAlnum(cleanLt).length < 14) return false
    let diffs = 0
    for (let i = 0; i < hWords.length; i++) {
      if (hWords[i] === lWords[i]) continue
      if (hWords[i].length >= 5 && oneVowelDiff(hWords[i], lWords[i]) && allOwnWords.has(hWords[i])) diffs++
      else return false
    }
    return diffs === 1
  })
}

/**
 * R122-4: 1-ep OVA/SPECIAL/ONA (`episodes === 1`) with a PREQUEL/PARENT serial (`pEps >= 2`, `pYear` within 2 years)
 * whose `>=5`-char title prefixes an own literal title leaving a unique `>=6`-char non-generic own subtitle,
 * inside a year-tagged prequel pack naming `<prequel> <pYear> 1-<pEps> & <ownSubtitle>` (`Kanon_2002_1-13&Kazahana`).
 */
function prequelYearPackOwnSubtitle (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const tYear = Number(target?.year) || 0
  if (!tYear) return false
  const targetId = Number(target?.anilistId)
  const rivalFolds = [
    ...relatedOf(target).flatMap((r) => titlesOf(r)),
    ...(target?.aliasOwners || []).filter((w) => Number(w?.id) !== targetId).map((w) => String(w?.key || '').split('|')[0])
  ].map(foldAlnum).filter((k) => k.length >= 4)
  const GENERIC_SUB = /^(?:specials?|ova|oav|oad|ona|extras?|movies?|films?|bonus|omake|recap|summary|prologue|epilogue|episode\d+|part\d+)$/i
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const lf = foldAlnum(spaced)
  const candYears = explicitTitleYears(spaced)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const rels = relatedOf(target).filter((r) => ['PREQUEL', 'PARENT'].includes(r?.relationType) &&
    serialFormat(r) && Number(r?.episodes) >= 2 && Number(r?.year) > 0 && Math.abs(tYear - Number(r.year)) <= 2)
  for (const rel of rels) {
    const pEps = Number(rel.episodes)
    const pYear = Number(rel.year)
    const allowedYears = new Set([pYear, tYear])
    if (!candYears.includes(pYear) || candYears.some((y) => !allowedYears.has(y))) continue
    if (!new RegExp(`(?:^|[^\\d])0?1\\s*[-~]\\s*0?${pEps}(?!\\d)`).test(spaced)) continue
    const pKeys = [...new Set(titlesOf(rel).map(foldAlnum).filter((k) => k.length >= 5))]
    for (const lt of ownLits) {
      const lfk = foldAlnum(lt)
      for (const pk of pKeys) {
        if (lfk.startsWith(pk) && lfk.length >= pk.length + 6) {
          const sub = lfk.slice(pk.length).replace(/^(?:specials?|ova|oav|oad|ona|extras?)+/i, '')
          if (sub.length >= 6 && !GENERIC_SUB.test(sub) && !rivalFolds.some((rk) => rk.includes(sub)) &&
              lf.includes(pk) && lf.includes(sub)) return true
        }
      }
    }
  }
  return false
}

/**
 * R122-5: 1-ep `OVA` in a 1-ep OVA prequel/sequel chain sharing a `>=8`-char colon-head (`Violence Jack`),
 * packed under that shared franchise head (`Violence Jack [Uncensored] (BDRip ...)`); manifest files decide.
 */
function ovaChainSharedColonHeadPack (line, rawTitle, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'OVA' || Number(target?.episodes) !== 1) return false
  const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === 'OVA' && Number(r?.episodes) === 1)
  const seqs = relatedOf(target).filter((r) => r?.relationType === 'SEQUEL' && formatOf(r) === 'OVA' && Number(r?.episodes) === 1)
  if (preqs.length > 1 || seqs.length > 1 || (preqs.length + seqs.length) < 1) return false
  const peers = [...preqs, ...seqs]
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const heads = new Set()
  for (const lt of ownLits) {
    const m = /^([^:：]+)\s*[:：]\s+(.+)$/.exec(String(lt).trim())
    if (!m) continue
    const hk = foldAlnum(m[1])
    const sk = foldAlnum(m[2])
    if ((hk.length >= 8 || (hk.length >= 6 && sk.length >= 10)) && peers.every((r) => titlesOf(r).some((t) => foldAlnum(t).startsWith(hk)))) heads.add(hk)
  }
  if (!heads.size) return false
  const allowedYears = new Set([target?.year, ...peers.map((r) => r?.year)].map(Number).filter((y) => y > 0))
  const lineYears = explicitTitleYears(String(line || ''))
  if (allowedYears.size && lineYears.some((y) => !allowedYears.has(y))) return false
  const rawKey = foldAlnum(stripReleaseNoise(rawTitle || '')) || foldAlnum(rawTitle || '')
  return [...heads].some((hk) => rawKey === hk || rawKey === `${hk}ova` || rawKey === `${hk}ovas`)
}

/**
 * R122-6: First installment of a multi-ep OVA/ONA/SPECIAL/TV (`count >= 2`, zero `PREQUEL`, single same-format `SEQUEL`
 * extending `>=6`-char own stem with `2`) in a combined bundle listing both `1-<count>` and `<stem> 2`.
 */
function listedSequelBundlePack (line, target) {
  const count = Number(target?.episodes)
  const fmt = formatOf(target)
  if (!['OVA', 'ONA', 'SPECIAL', 'TV', 'TV_SHORT'].includes(fmt) || !(count >= 2)) return false
  if (relatedOf(target).some((r) => r?.relationType === 'PREQUEL')) return false
  const seqs = relatedOf(target).filter((r) => r?.relationType === 'SEQUEL' && formatOf(r) === fmt && Number(r?.episodes) >= 2)
  if (seqs.length !== 1) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!new RegExp(`(?:^|[^\\d])0?1\\s*[-~]\\s*0?${count}(?!\\d)`).test(spaced)) return false
  const stripAnim = (s) => String(s || '').replace(/\bthe\s+animation\b/gi, ' ').trim()
  const seqFolds = titlesOf(seqs[0]).map(foldAlnum).filter((k) => k.length >= 7)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const ownStems = [...new Set(ownLits.flatMap((t) => [foldAlnum(t), foldAlnum(stripAnim(t))])
    .filter((k) => k.length >= 6 && seqFolds.some((sf) => sf.startsWith(`${k}2`))))]
  if (!ownStems.length) return false
  const lf = foldAlnum(spaced)
  return ownStems.some((k) => lf.includes(k) && lf.includes(`${k}2`))
}

/**
 * R123-4: 1-ep OVA/SPECIAL/ONA whose literal title follows `<FranchiseHead> <SubseriesName> <N>[: ...]`
 * (`Detective Conan Magic File 3`) in an unnumbered `<FranchiseHead> <SubseriesName>` collection pack.
 */
function numberedExtraSubseriesCollectionPack (line, rawTitle, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const rawKey = foldAlnum(stripReleaseNoise(rawTitle || '')) || foldAlnum(rawTitle || '')
  if (rawKey.length < 16) return false
  return ownLits.some((lt) => {
    const preColon = String(lt || '').split(/[:：]/)[0].trim()
    const m = /^(.+?)\s+([A-Za-z]{3,}\s+[A-Za-z]{3,})\s+0*(\d{1,2})\s*$/.exec(preColon)
    if (!m) return false
    const hk = foldAlnum(m[1])
    const sk = foldAlnum(m[2])
    const num = Number(m[3])
    return hk.length >= 8 && sk.length >= 8 && num >= 1 && num <= 20 && rawKey === `${hk}${sk}`
  })
}

/**
 * R123-2: Multi-ep OVA/SPECIAL/ONA (`count >= 2`) whose literal own title ends in a 4-digit year `YYYY` within 1 year
 * of `target.year` (`Pikachu no Fuyuyasumi 2000`, `year=1999`), inside a multi-year anthology listing `YYYY` plus >=1 adjacent year.
 */
function yearTitledAnthologyPack (line, target) {
  if (!['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const tYear = Number(target?.year) || 0
  if (!tYear) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const yrs = [...spaced.matchAll(/\b((?:19|20)\d{2})\b/g)].map((m) => Number(m[1]))
  if (yrs.length < 2) return false
  const lf = foldAlnum(spaced)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const m = /^(.+?)\s+((?:19|20)\d{2})\s*$/.exec(String(lt || '').trim())
    if (!m) return false
    const yr = Number(m[2])
    const baseKey = foldAlnum(m[1])
    return baseKey.length >= 10 && Math.abs(yr - tYear) <= 1 && lf.includes(baseKey) &&
      yrs.includes(yr) && yrs.some((y) => y !== yr && Math.abs(y - yr) <= 2)
  })
}

/**
 * R124-1: Standalone work (zero relations & zero rival aliasOwners) whose release appends `Anime` right after
 * an exact >=8-char literal own title (`[OTR] SoulWorker Anime - Episode 1.mkv`).
 */
function standaloneTitlePlusAnimeSuffix (line, rawTitle, target) {
  if (!inspectionEra().extraFileProof) return false
  if (relatedOf(target).length > 0 || (target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const ownKeys = new Set(ownLits.map(foldAlnum).filter((k) => k.length >= 8))
  if (!ownKeys.size) return false
  const check = (s) => {
    const cleaned = String(s || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
      .split(/\s+[-–—]\s+(?:(?:ep(?:isode)?\.?\s*)?\d|\d)|\s*[[(]/i)[0].trim()
    const m = /^(.+?)\s+anime\s*$/i.exec(cleaned)
    return !!m && ownKeys.has(foldAlnum(m[1]))
  }
  return check(rawTitle) || check(line)
}

/**
 * R124-2: Standalone 1-ep ONA/OVA/SPECIAL (zero relations & zero rival aliasOwners) whose listing appends
 * `: Short (Short) Story` right after an exact >=14-char literal own title.
 */
function standaloneColonShortStoryTitle (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['ONA', 'OVA', 'SPECIAL'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  if (relatedOf(target).length > 0 || (target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const ownKeys = new Set(ownLits.map(foldAlnum).filter((k) => k.length >= 14))
  if (!ownKeys.size) return false
  const cleaned = String(line || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
    .replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ').trim()
  const m = /^(.+?)\s*[:：\-–—]\s*short(?:\s+short)?\s+stor(?:y|ies)\s*$/i.exec(cleaned)
  return !!m && ownKeys.has(foldAlnum(m[1]))
}

/**
 * R124-3: Standalone multi-ep work (zero relations & zero rival aliasOwners) whose listing carries
 * `<Subtitle>` + `(aka <Head>)1-N` for a literal own `<Head>: <Subtitle>` title (`head >= 8`, `sub >= 8`).
 */
function standaloneAkaParentheticalPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const count = Number(target?.episodes)
  if (!(count >= 2) || relatedOf(target).length > 0 || (target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  const akaM = /\(\s*aka\s+([^()]{6,})\)\s*0*1\s*[-~–]\s*0*(\d{1,3})(?!\d)/i.exec(spaced)
  if (!akaM || Number(akaM[2]) !== count) return false
  const akaKey = foldAlnum(akaM[1])
  const lf = foldAlnum(spaced)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  return ownLits.some((lt) => {
    const m = /^([^:：]+)\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
    if (!m) return false
    const hk = foldAlnum(m[1])
    const sk = foldAlnum(m[2])
    return hk.length >= 8 && sk.length >= 8 && hk === akaKey && lf.includes(sk)
  })
}

/**
 * R124-5: 1-ep MOVIE whose literal title follows `<Head>( Movie)?: <UniqueSubtitle>` (`head >= 5`, `sub >= 14`,
 * `>= 3` words, absent from related works), listed as `<Head> - Movie <N> <UniqueSubtitle>`.
 */
function numberedMovieUniqueSubtitle (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1) return false
  const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter((k) => k.length >= 4)
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const clean = foldAlnum(String(line || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^(?:\s*\[[^\]]*\])+\s*/, ''))
  return ownLits.some((lt) => {
    const m = /^([^:：]+)\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
    if (!m) return false
    const headRaw = m[1].replace(/\s+(?:the\s+)?(?:movie|film|gekijou?ban)\s*$/i, '').trim()
    const subRaw = m[2].trim()
    const hk = foldAlnum(headRaw)
    const sk = foldAlnum(subRaw)
    const words = subRaw.toLowerCase().match(/[a-z0-9]+/g) || []
    return hk.length >= 5 && sk.length >= 14 && words.length >= 3 && !relFolds.some((rf) => rf.includes(sk)) &&
      new RegExp(`${hk}(?:movie|film)0?\\d{1,2}${sk}`).test(clean)
  })
}

/**
 * R124-6: Multi-ep OVA (`count >= 2`) whose sole TV/TV_SHORT PREQUEL/PARENT has no rival OVA/SPECIAL/ONA
 * relations (and no rival OVA aliasOwners), listed as `<PrequelTitle> OVA`.
 */
function solePrequelTvOvaPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'OVA' || !(Number(target?.episodes) >= 2)) return false
  const rels = relatedOf(target)
  const tvPreqs = rels.filter((r) => ['PREQUEL', 'PARENT'].includes(r?.relationType) && ['TV', 'TV_SHORT'].includes(formatOf(r)))
  if (tvPreqs.length !== 1 || rels.some((r) => ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(r)))) return false
  if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId) && formatOf(o) === 'OVA')) return false
  const lw = (s) => String(s || '').toLowerCase().match(/[a-z]{4,}/g) || []
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const ownWords = new Set(ownLits.flatMap(lw))
  const preqKeys = [...new Set(titlesOf(tvPreqs[0]).filter((t) => lw(t).some((w) => ownWords.has(w))).map(foldAlnum).filter((k) => k.length >= 8))]
  const head = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(|]/)[0].trim()
  const m = /^(.+?)\s+ova\s*$/i.exec(head)
  return !!m && preqKeys.includes(foldAlnum(m[1]))
}

/**
 * R125-2: First-season serial (`TV`/`TV_SHORT`/`ONA`, `count >= 2`, no `PREQUEL`, has `SEQUEL`)
 * listed as `<OwnTitle> Collection [vN]`.
 */
function franchiseCollectionSeasonOnePack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  if (Number(target?.seasonHint) > 1 || relatedOf(target).some((r) => r?.relationType === 'PREQUEL')) return false
  if (!relatedOf(target).some((r) => r?.relationType === 'SEQUEL')) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const ownKeys = [...new Set(ownLits.map(foldAlnum).filter((k) => k.length >= 8))]
  if (!ownKeys.length) return false
  const head = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(|]/)[0].trim()
  const m = /^(.+?)\s+collection(?:\s+v\d+)?\s*$/i.exec(head)
  return !!m && ownKeys.includes(foldAlnum(m[1]))
}

/**
 * R125-3: 1-ep OVA whose own titles/synonyms name `Episode 0` with a sole same-year SEQUEL TV series,
 * inside a TV series pack explicitly advertising `+ Episode 0 OVA`.
 */
function sequelTvPlusEpisode0OvaPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'OVA' || Number(target?.episodes) !== 1) return false
  const tYear = Number(target?.year) || 0
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  if (!ownLits.some((t) => /\b(?:episode|ep\.?)\s*0+\b/i.test(String(t || '')))) return false
  const rels = relatedOf(target)
  const seqTvs = rels.filter((r) => r?.relationType === 'SEQUEL' && formatOf(r) === 'TV' &&
    (!tYear || !Number(r?.year) || Math.abs(tYear - Number(r.year)) <= 1))
  if (seqTvs.length !== 1 || rels.some((r) => ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(r)))) return false
  const spaced = String(line || '').replace(/[._]/g, ' ')
  if (!/\+\s*(?:episode|ep\.?)\s*0+\s*ova\b/i.test(spaced)) return false
  const years = explicitTitleYears(spaced)
  if (tYear > 0 && years.length && !years.includes(tYear)) return false
  const cleaned = spaced.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
  const cf = foldAlnum(cleaned)
  const seqStems = [...new Set(titlesOf(seqTvs[0]).map((t) => String(t || '').replace(/\s*\(\s*tv\s*\)\s*$/i, '').replace(/\s*\/\s*tv\s*$/i, '').replace(/\s+tv\s*$/i, '').trim()).filter(Boolean))]
  return seqStems.some((st) => {
    const sf = foldAlnum(st)
    if (!sf) return false
    if (sf.length >= 4) return cf.includes(sf)
    return new RegExp(`^${sf.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\b|/|\\s|\\()`, 'i').test(cleaned) && (tYear > 0 && years.includes(tYear))
  })
}

/**
 * R125-4: Multi-ep OVA/SPECIAL/ONA (`count >= 2`) with a PREQUEL MOVIE sharing a >=6-char core word
 * and an own colon-subtitle (`>=8` folded chars after leading article), listed as `<SharedWord> + <OwnSubtitle>`.
 */
function prequelPlusOwnSubtitleOvaPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const preqs = relatedOf(target).filter((r) => r?.relationType === 'PREQUEL' && formatOf(r) === 'MOVIE')
  if (preqs.length !== 1) return false
  const parts = String(line || '').replace(/[._]/g, ' ').split(/\s*\+\s*/)
  if (parts.length !== 2) return false
  const lw = (s) => String(s || '').toLowerCase().match(/[a-z]{6,}/g) || []
  const preqWords = new Set(titlesOf(preqs[0]).flatMap(lw))
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const shared = ownLits.flatMap(lw).filter((w) => preqWords.has(w))
  if (!shared.length) return false
  const relFolds = relatedOf(target).flatMap(titlesOf).map(foldAlnum).filter((k) => k.length >= 4)
  const subs = ownLits.flatMap((t) => {
    const m = /^[^:：]+\s*[:：]\s*(.+)$/.exec(String(t || '').trim())
    if (!m) return []
    const c = foldAlnum(m[1].replace(/^(?:the|an?)\s+/i, '').trim())
    return c.length >= 8 && !relFolds.some((rf) => rf.includes(c)) ? [c] : []
  })
  return subs.length > 0 && shared.some((w) => foldAlnum(parts[0]).includes(w)) && subs.some((s) => foldAlnum(parts[1]).includes(s))
}

/**
 * R125-5: Multi-ep extra (`ONA`/`SPECIAL`/`OVA`, `count >= 2`) with sole PARENT TV/TV_SHORT and a SEQUEL extra,
 * listed under a parent pack mentioning `SP`/`Specials`/`Extras` (`Talentless Nana | S01, SP`).
 */
function parentPackOwnExtraSubfolderWithSequelPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
  const seqExtras = rels.filter((r) => r?.relationType === 'SEQUEL' && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 1)
  if (parents.length !== 1 || seqExtras.length !== 1) return false
  const lf = foldAlnum(String(line || ''))
  const ownFolds = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean).map(foldAlnum)
  const seqOnlyFolds = titlesOf(seqExtras[0]).map(foldAlnum).filter((k) => k.length >= 8 && !ownFolds.some((ok) => ok.includes(k)))
  if (seqOnlyFolds.some((sk) => lf.includes(sk))) return false
  return titlesOf(parents[0]).map(foldAlnum).some((k) => k.length >= 8 && lf.includes(k)) &&
    /\b(?:sp|specials?|ovas?|onas?|extras?)\b/i.test(String(line || '').replace(/[._|｜]/g, ' '))
}

/**
 * R125-6: 1-ep SPECIAL whose sole same-year PARENT is a MOVIE (with no rival extra),
 * carrying a distinctive `>=12`-char `>=3`-word colon-subtitle, listed under that parent MOVIE's title.
 */
function parentMoviePackRootSubtitleSpecialPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || Number(target?.episodes) !== 1) return false
  if (!/\b(?:movie|gekijou?ban)\b/i.test(String(line || ''))) return false
  const tYear = Number(target?.year) || 0
  const rels = relatedOf(target)
  const pms = rels.filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'MOVIE' &&
    (!tYear || !Number(r?.year) || Math.abs(tYear - Number(r.year)) <= 1))
  if (pms.length !== 1 || rels.some((r) => ['SPECIAL', 'OVA'].includes(formatOf(r)))) return false
  if ((pms[0].extras || []).some((e) => Number(e?.id) !== Number(target?.anilistId))) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const hasSub = ownLits.some((lt) => {
    const m = /^[^:：]+\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
    return !!m && (String(m[1]).toLowerCase().match(/[a-z]{2,}/g) || []).length >= 3 && foldAlnum(m[1]).length >= 12
  })
  if (!hasSub) return false
  if (tYear > 0 && explicitTitleYears(String(line || '')).some((y) => Math.abs(y - tYear) > 1)) return false
  const headFold = foldAlnum(String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(|]/)[0].trim())
  return titlesOf(pms[0]).map(foldAlnum).some((k) => k.length >= 10 && headFold === k)
}

/**
 * R125-7: 1-ep MOVIE with a sole ALTERNATIVE/PARENT TV series (`episodes >= 6`) and no other MOVIE relations,
 * listed as a franchise pack sharing a `>=10`-char prefix with that TV series' title.
 */
function franchisePackAlternativeTvTitleSoleMoviePack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1) return false
  const rels = relatedOf(target)
  if (rels.some((r) => formatOf(r) === 'MOVIE')) return false
  const alts = rels.filter((r) => ['ALTERNATIVE', 'PARENT'].includes(r?.relationType) && formatOf(r) === 'TV' && Number(r?.episodes) >= 6)
  if (alts.length !== 1) return false
  const altLongKeys = [...new Set(titlesOf(alts[0]).map(foldAlnum).filter((k) => k.length >= 16))]
  const head = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/^\s*\([^)]*\)\s*/, '').split(/[[(|]/)[0].trim()
  const hf = foldAlnum(head)
  if (hf.length < 10 || !altLongKeys.some((ak) => ak.startsWith(hf))) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])].filter(Boolean)
  const ownFolds = ownLits.map(foldAlnum).filter((k) => k.length >= 10)
  const altWords = [...new Set(titlesOf(alts[0]).flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{5,}/g) || []))]
  return altLongKeys.some((ak) => ownFolds.some((ok) => {
    let shared = 0
    for (const w of altWords) if (ok.includes(w) && ak.includes(w)) shared += w.length
    return shared >= 10
  }))
}

/**
 * R126-2: Multi-ep extra (`ONA`/`SPECIAL`/`OVA`, `count >= 2`) with sole `PARENT` serial (`TV`/`ONA`/`TV_SHORT`)
 * and a distinctive `>=6`-char own word, listed in a parent pack advertising OVAs/Specials/Extras.
 */
function parentPackExtraWordSubfolderPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)))
  if (parents.length !== 1) return false
  const lf = foldAlnum(String(line || ''))
  if (!titlesOf(parents[0]).map(foldAlnum).some((k) => k.length >= 8 && lf.includes(k))) return false
  const spaced = String(line || '').replace(/[._|｜]/g, ' ')
  const multiSeason = /\b(?:s0?1|season\s*0?1)\b[^/+&]*[+\-~–&]\s*(?:s0?[2-9]|season\s*0?[2-9]|[2-9])\b/i.test(spaced) ||
    /\bseasons?\s*0?1\s*[-–~+]\s*0?[2-9]\b/i.test(spaced)
  if (!multiSeason || !/[+&]\s*(?:ovas?|specials?|extras?)\b/i.test(spaced)) return false
  const relWords = new Set(rels.flatMap(titlesOf).flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{4,}/g) || []))
  const generic = /^(?:extras?|specials?|seasons?|series|movies?|films?|picture|dramas?|shorts?|animes?|animations?|originals?|videos?|collections?|completes?|episodes?|editions?|versions?|theatrical|recaps?|summary|summaries|prologue|epilogue|omakes?|bonus(?:es)?|minis?)$/
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || []), ...(target?.synonyms || [])].filter(Boolean)
  return ownLits.flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{6,}/g) || [])
    .some((w) => !relWords.has(w) && !generic.test(w))
}

/**
 * R126-3: 1-ep `MOVIE` titled `<SeriesPrefix> Part <N> - <Subtitle>` (`prefix >= 12`, `subtitle >= 5`)
 * with a `PREQUEL`/`SEQUEL` `MOVIE` sharing `<SeriesPrefix>`, listed as a plural `<SeriesPrefix> [Movies]` pack.
 */
function partNumberedMovieSeriesPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1) return false
  const clean = String(line || '').replace(/[._]/g, ' ')
  const rels = relatedOf(target)
  const mTitle = /^(.+?)\s+Part\s+0*(\d{1,2})\s*[-–—:]\s*(.+)$/i.exec(String(target?.title || '').trim())
  if (mTitle) {
    const prefixKey = foldAlnum(mTitle[1].trim())
    const subKey = foldAlnum(mTitle[3].trim())
    if (prefixKey.length >= 12 && subKey.length >= 5 &&
      rels.some((r) => formatOf(r) === 'MOVIE' && ['PREQUEL', 'SEQUEL'].includes(r?.relationType) &&
        titlesOf(r).some((t) => foldAlnum(t).startsWith(prefixKey))) &&
      !rels.some((r) => ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) &&
        titlesOf(r).some((t) => { const k = foldAlnum(t); return k.startsWith(prefixKey) || (k.length >= 12 && prefixKey.startsWith(k)) })) &&
      foldAlnum(clean).includes(prefixKey) && /\b(?:movies|films|complete|collection|trilogy|quadrilogy|tetralogy)\b/i.test(clean)) {
      return true
    }
  }
  // R177-2: 1-ep MOVIE in a PREQUEL/SEQUEL MOVIE chain sharing an exact colon franchise head (`Ajin: Shoudou` /
  // `Ajin: Shoutotsu` / `Ajin: Shougeki`), listed in a plural `<Head> Movies`/`Trilogy`/`Films` pack; delivery
  // verification still strictly requires exact file proof of this movie inside the pack.
  const ownColonHeads = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])]
    .map((t) => /^([^:：]+)[:：]\s+.+$/.exec(String(t || '').trim())?.[1]?.trim())
    .filter((h) => h && foldAlnum(h).length >= 4))]
  if (!ownColonHeads.length) return false
  const chainMovies = rels.filter((r) => formatOf(r) === 'MOVIE' && ['PREQUEL', 'SEQUEL'].includes(r?.relationType))
  if (!chainMovies.length) return false
  const sharedHead = ownColonHeads.find((h) => {
    const hk = foldAlnum(h)
    return chainMovies.some((m) => titlesOf(m).some((t) => foldAlnum(String(t || '').split(/[:：]/)[0]) === hk))
  })
  if (!sharedHead) return false
  const lead = clean.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(|]/)[0].trim()
  const esc = sharedHead.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^${esc}\\s+(?:the\\s+)?(?:movies|films|trilogy|quadrilogy|tetralogy)\\b`, 'i').test(lead)
}

/**
 * R127-1: Multi-ep extra (`ONA`/`SPECIAL`/`OVA`, `count >= 2`) with sole `PARENT` serial (`parentEps >= 2`)
 * and distinctive `>=8`-char (`>=2`-word) colon-subtitle, listed in `<Parent> (01-<parentEps>) (OVA/Specials/Extras)`.
 */
function parentPackSubtitleSpecialsSubfolderPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['ONA', 'SPECIAL', 'OVA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
  if (parents.length !== 1) return false
  const parentEps = Number(parents[0].episodes)
  const lf = foldAlnum(String(line || ''))
  if (!titlesOf(parents[0]).map(foldAlnum).some((k) => k.length >= 8 && lf.includes(k))) return false
  const spaced = String(line || '').replace(/[._|｜]/g, ' ')
  if (!new RegExp(String.raw`(?:^|[\s([（\-–—])0*1\s*[-–~]\s*0*${parentEps}(?!\d)`).test(spaced)) return false
  if (!/(?:[([（]|[+&]\s*)(?:ovas?|oads?|specials?|extras?)\b/i.test(spaced)) return false
  const normWord = (w) => (w.length >= 4 && w.endsWith('s') && !w.endsWith('ss')) ? w.slice(0, -1) : w
  const relNorm = new Set(rels.flatMap(titlesOf).flatMap((t) => (String(t || '').toLowerCase().match(/[a-z]{3,}/g) || []).map(normWord)))
  const generic = /^(?:extras?|specials?|seasons?|series|movies?|films?|picture|dramas?|shorts?|animes?|animations?|originals?|videos?|collections?|completes?|episodes?|editions?|versions?|theatrical|recaps?|summary|summaries|prologue|epilogue|omakes?|bonus(?:es)?|minis?)$/
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  return lits.some((t) => {
    const m = /^.+?\s*[:：]\s*(.+)$/.exec(String(t || '').trim())
    if (!m) return false
    const ws = (m[1].toLowerCase().match(/[a-z]{3,}/g) || []).map(normWord)
    return ws.length >= 2 && foldAlnum(m[1]).length >= 8 && ws.some((w) => !relNorm.has(w) && !generic.test(w))
  })
}

/**
 * R128-2: 1-ep `MOVIE` with a `PARENT` serial sharing a `>=6`-char franchise head word and a verbatim
 * `>=20`-char (`>=4`-word) semicolon/colon-delimited own subtitle absent from all related titles & rival `aliasOwners`.
 */
function franchiseMovieVerbatimSubtitleMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)))
  if (!parents.length) return false
  const generic = /^(?:extras?|specials?|seasons?|series|movies?|films?|picture|dramas?|shorts?|animes?|animations?|originals?|videos?|collections?|completes?|episodes?|editions?|versions?|theatrical|recaps?|summary|summaries|prologue|epilogue|omakes?|bonus(?:es)?|minis?)$/
  const parentWords = new Set(parents.flatMap(titlesOf).flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{6,}/g) || []))
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  const sharedHeads = [...new Set(lits.flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{6,}/g) || [])
    .filter((w) => parentWords.has(w) && !generic.test(w)))]
  if (!sharedHeads.length) return false
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const rivalKeys = (target?.aliasOwners || []).filter((o) => Number(o?.id) !== Number(target?.anilistId)).map((o) => String(o?.key || '').split('|')[0]).filter(Boolean)
  const subs = []
  for (const t of lits) {
    for (const seg of String(t || '').split(/[;：:]/).slice(1)) {
      const s = seg.trim()
      const fk = foldAlnum(s)
      const ws = s.toLowerCase().match(/[a-z]{2,}/g) || []
      if (fk.length >= 20 && ws.length >= 4 && !relFolds.some((rf) => rf.includes(fk)) && !rivalKeys.some((rk) => rk.includes(fk))) subs.push(fk)
    }
  }
  if (!subs.length) return false
  const clean = String(line || '').replace(/[._]/g, ' ')
  if (!/\b(?:movies?|films?|gekijou?ban)\b/i.test(clean)) return false
  const lf = foldAlnum(clean)
  return sharedHeads.some((w) => lf.includes(w)) && subs.some((sk) => lf.includes(sk))
}

/**
 * R128-3: Extra (`SPECIAL`/`OVA`/`ONA`) with sole `PARENT` serial (`parentEps >= 2`) and `PREQUEL` extra,
 * titled `<ParentTitle> <>=12-char >=3-word OwnQualifier>: <Prequel>`, inside a `<Parent> [Batch/BD]` pack.
 */
function parentPackOwnQualifierPreColonExtraPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['SPECIAL', 'OVA', 'ONA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 1)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
  const preqs = rels.filter((r) => r?.relationType === 'PREQUEL' && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)))
  if (parents.length !== 1 || !preqs.length) return false
  const parent = parents[0]
  const clean = String(line || '').replace(/[._]/g, ' ')
  if (!/\b(?:batch|complete|bd(?:rip|remux)?|blu-?ray|dvd(?:rip)?)\b/i.test(clean)) return false
  const lf = foldAlnum(clean)
  if (!titlesOf(parent).map(foldAlnum).some((pf) => pf.length >= 8 && lf.includes(pf))) return false
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  return lits.some((lt) => {
    const m = /^(.+?)\s*[:：]\s*(.+)$/.exec(String(lt || '').trim())
    if (!m) return false
    const head = m[1].trim()
    return titlesOf(parent).some((pt) => {
      if (foldAlnum(pt).length < 8) return false
      const qm = new RegExp(`^${String(pt).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+(.+)$`, 'i').exec(head)
      if (!qm) return false
      const q = qm[1].trim()
      const qf = foldAlnum(q)
      const ws = q.toLowerCase().match(/[a-z]{2,}/g) || []
      return qf.length >= 12 && ws.length >= 3 && !relFolds.some((rf) => rf.includes(qf))
    })
  })
}

/**
 * R129-1: 1-ep `MOVIE` with sole `PARENT` serial (`parentEps >= 2`) and no competing `MOVIE` relations,
 * listed with `>=10`-char parent title + explicit movie marker + `>=10`-char literal own title.
 */
function parentTitledMovieListingOwnTitleMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1) return false
  const rels = relatedOf(target)
  if (rels.some((r) => formatOf(r) === 'MOVIE')) return false
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
  if (parents.length !== 1) return false
  const parentFolds = [...new Set(titlesOf(parents[0]).map(foldAlnum).filter((k) => k.length >= 10))]
  if (!parentFolds.length) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  const ownFolds = [...new Set(ownLits.map(foldAlnum).filter((k) => k.length >= 10 && !parentFolds.includes(k)))]
  if (!ownFolds.length) return false
  const clean = String(line || '').replace(/[._]/g, ' ')
  if (!/\b(?:movies?|films?|gekijou?ban)\b/i.test(clean)) return false
  const tYear = Number(target?.year) || 0
  if (tYear > 0 && explicitTitleYears(clean).some((y) => y !== tYear)) return false
  const lf = foldAlnum(clean)
  if (!parentFolds.some((pf) => lf.includes(pf))) return false
  if (ownFolds.some((of) => lf.includes(of))) return true
  // R239-3: Sole-parent-TV 1-ep MOVIE single-video release carrying a `>=12`-char parent TV title + explicit Movie marker
  // when the target's own title strictly extends that parent title, with zero competing MOVIE relations/aliasOwners,
  // zero installment ordinal, and zero extra/bonus/trailer token (`[Doremi].Go!.Princess.Precure!.Go!.Go!!.Luxurious.Triple.Feature!!!.Movie.[1920x1080].mkv`).
  return isVideoFilePath(line) &&
    Number(parents[0]?.episodes) >= 6 &&
    !(target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId) && formatOf(o) === 'MOVIE') &&
    parentFolds.some((pf) => pf.length >= 12 && lf.includes(pf) && ownFolds.some((of) => of.length > pf.length && of.startsWith(pf))) &&
    !/\b(?:movie|film|part|vol(?:ume)?|chapter)\s*(?:0?[2-9]|[1-9]\d|ii|iii|iv|v)\b|\b(?:2nd|3rd|4th)\s+(?:movie|film)\b/i.test(clean) &&
    !/\b(?:ova|oad|oav|specials?|sp\d*|extras?|bonus|omake|pv\d*|cm\d*|trailer|teaser|preview|ncop|nced|recap|short)\b/i.test(clean)
}

/**
 * R129-2: 1-ep `MOVIE` with a `PARENT` serial whose own titles/synonyms contain both `<Head> Movie <N>`
 * (`head >= 8`) and a distinctive `>=14`-char (`>=3`-word) own subtitle absent from related titles.
 */
function numberedFranchiseMovieSubtitleMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1) return false
  const rels = relatedOf(target)
  if (!rels.some((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)))) return false
  const allOwn = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.synonyms || [])].filter(Boolean))]
  const movieHeads = []
  for (const t of allOwn) {
    const m = /^(.+?)\s+(?:movie|film)\s*0*([1-9]\d?)\s*$/i.exec(String(t).trim())
    if (!m) continue
    const hk = foldAlnum(m[1])
    if (hk.length >= 8) movieHeads.push({ hk, num: Number(m[2]) })
  }
  if (!movieHeads.length) return false
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const subs = []
  for (const t of allOwn) {
    for (const seg of String(t).split(/[:：!;]|(?:\s+[-–—]\s+)/).slice(1)) {
      const s = seg.trim()
      const fk = foldAlnum(s)
      const ws = s.toLowerCase().match(/[a-z]{2,}/g) || []
      if (fk.length >= 14 && ws.length >= 3 && !relFolds.some((rf) => rf.includes(fk))) subs.push(fk)
    }
  }
  if (!subs.length) return false
  const clean = String(line || '').replace(/[._]/g, ' ')
  const tYear = Number(target?.year) || 0
  if (tYear > 0 && explicitTitleYears(clean).some((y) => y !== tYear)) return false
  const lf = foldAlnum(clean)
  return subs.some((sk) => lf.includes(sk)) &&
    movieHeads.some(({ hk, num }) => new RegExp(`${hk}(?:movie|film)0?${num}(?!\\d)`).test(lf))
}

/**
 * R131-1 / R176-3 / R280-1: Multi-ep `OVA` (`count >= 2`, `seasonHint >= 2`, has `PREQUEL` `OVA`) listed as
 * `<BaseHead> OVA <seasonHint>`, OR 1-ep `<PrequelTitle> Plus 1` OVA whose sole relation is a `PREQUEL` OVA
 * (`episodes >= 2`, season `S >= 2`) listed as `<BaseHead> OVA <S>`, OR 1-ep `SPECIAL` with sole `PREQUEL` OVA
 * listed as `<BaseHead> OVA <S>` or as an OVA-tagged season batch (`<BaseHead> <S>nd/rd/th Season ... (OVA) ... [Batch]`).
 */
function ovaChainSeasonPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['OVA', 'SPECIAL'].includes(formatOf(target))) return false
  const stripSeasonTail = (t) => String(t || '')
    .replace(/\s*(?:Season\s*\d+|Dai\s*\d+-?ki|Daisanki|\d+(?:st|nd|rd|th)\s+Season|OVA\s*\d+|\b[2-9]\b)\s*$/i, '').trim()
  const rawLine = String(line || '')
  const head = rawLine.replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[{[(|]/)[0].trim()
  const m = /^(.+?)\s+ova\s*0*(\d{1,2})(?:\s+v\d+)?\s*$/i.exec(head)
  const mSeason = !m && formatOf(target) === 'SPECIAL' && Number(target?.episodes) === 1 &&
    /\bova\b/i.test(rawLine) && /\b(?:batch|complete|pack)\b/i.test(rawLine)
    ? /^(.+?)\s+(?:0*([2-9])(?:nd|rd|th)\s+season|season\s*0*([2-9])|dai\s*0*([2-9])-?ki)\s*$/i.exec(head)
    : null
  const mSpan = !m && !mSeason && Number(target?.episodes) === 1
    ? /^(.+?)\s+s0*(\d{1,2})\s*[-–—~]\s*s?0*(\d{1,2})\s*$/i.exec(head)
    : null
  if (!m && !mSeason && !mSpan) return false
  const headFold = foldAlnum(m ? m[1] : (mSeason ? mSeason[1] : mSpan[1]))
  const listedSeason = m ? Number(m[2]) : (mSeason ? Number(mSeason[2] || mSeason[3] || mSeason[4]) : NaN)
  const spanLo = mSpan ? Number(mSpan[2]) : NaN
  const spanHi = mSpan ? Number(mSpan[3]) : NaN
  if (mSpan && !(spanLo >= 1 && spanHi > spanLo)) return false
  if (formatOf(target) === 'OVA' && Number(target?.episodes) >= 2) {
    if (mSpan) return false
    const seasonNo = Number(target?.seasonHint)
    if (!(seasonNo >= 2) || listedSeason !== seasonNo) return false
    if (!relatedOf(target).some((r) => r?.relationType === 'PREQUEL' && formatOf(r) === 'OVA')) return false
    const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
    const baseFolds = [...new Set(lits.map((t) => foldAlnum(stripSeasonTail(t))).filter((k) => k.length >= 10))]
    return baseFolds.includes(headFold)
  }
  if (Number(target?.episodes) === 1) {
    const rels = relatedOf(target)
    if (rels.length !== 1 || rels[0]?.relationType !== 'PREQUEL' || formatOf(rels[0]) !== 'OVA' || !(Number(rels[0]?.episodes) >= 2)) return false
    const preqTitles = titlesOf(rels[0])
    const preqFolds = [...new Set(preqTitles.map(foldAlnum).filter((k) => k.length >= 10))]
    if (formatOf(target) === 'OVA') {
      const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
      const isPlusOne = lits.some((lt) => {
        const pm = /^(.+?)\s+plus\s+0*1\s*$/i.exec(String(lt || '').trim())
        return !!pm && preqFolds.includes(foldAlnum(pm[1]))
      })
      if (!isPlusOne) return false
    }
    const seasonNums = [...new Set(preqTitles.flatMap((t) => {
      const sm = /\b(?:Season\s*0*([2-9])|Dai\s*0*([2-9])-?ki|([2-9])(?:nd|rd|th)\s+Season|OVA\s*0*([2-9]))\b|\s+([2-9])\s*$/i.exec(String(t || ''))
      return sm ? [Number(sm[1] || sm[2] || sm[3] || sm[4] || sm[5])] : []
    }))]
    if (mSpan) {
      if (!seasonNums.some((s) => s >= spanLo && s <= spanHi)) return false
    } else if (!seasonNums.includes(listedSeason)) {
      return false
    }
    const baseFolds = [...new Set(preqTitles.map((t) => foldAlnum(stripSeasonTail(t))).filter((k) => k.length >= 10))]
    return baseFolds.includes(headFold)
  }
  return false
}

/**
 * R179-2: Multi-ep `OVA`/`SPECIAL` (`count >= 2`) whose native title opens with `新`, whose `PARENT` `TV` series
 * pairs a `Shin <Romaji>` title with an English `[The ]<Base> II` title, listed under the literal `New` gloss
 * (`[The] New <Base> (?:Specials?|OVAs?)` with an exact `1..count` episode span and no extra sequel subtitle).
 */
function shinNewEnglishExtraPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const count = Number(target?.episodes)
  if (!['OVA', 'SPECIAL'].includes(formatOf(target)) || !(count >= 2)) return false
  if (!(target?.nativeTitles || []).some((n) => /^新/.test(String(n || '').trim()))) return false
  const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'TV')
  if (parents.length !== 1) return false
  const parent = parents[0]
  const pTitles = titlesOf(parent)
  if (!pTitles.some((t) => /^shin\s+/i.test(String(t || '').trim()))) return false
  const baseFolds = []
  for (const t of pTitles) {
    const m = /^(?:the\s+)?(.+?)\s+II\s*$/i.exec(String(t || '').trim())
    if (m && !/\bnew\b/i.test(m[1]) && foldAlnum(m[1]).length >= 6) baseFolds.push(foldAlnum(m[1]))
  }
  if (!baseFolds.length) return false
  const tYear = Number(target?.year) || 0
  if (tYear > 0 && (parent.extras || []).some((e) => Number(e?.id) !== Number(target?.anilistId) && Number(e?.year) > 0 && Number(e.year) <= tYear)) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').trim()
  if (tYear > 0 && explicitTitleYears(clean).some((y) => y !== tYear)) return false
  const hm = /^(?:the\s+)?new\s+(.+?)\s+(?:specials?|ovas?)\s*(?:[-–—]\s*)?[([\s]*0*1\s*[-–—~]\s*0*(\d{1,2})\b/i.exec(clean)
  if (!hm || Number(hm[2]) !== count) return false
  const headFold = foldAlnum(hm[1])
  return baseFolds.includes(headFold)
}

/**
 * R131-2: Multi-ep extra (`SPECIAL`/`OVA`/`ONA`, `count >= 2`) with sole `PARENT` serial (`parentEps >= 2`),
 * inside a `<ParentTitle> ... + ... Bonus/Extras/Specials` pack.
 */
function parentPackPlusBonusOwnLiteralExtraPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || !(Number(target?.episodes) >= 2)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
  if (parents.length !== 1) return false
  const parentFolds = [...new Set(titlesOf(parents[0]).map(foldAlnum).filter((k) => k.length >= 8))]
  const clean = String(line || '').replace(/[._]/g, ' ')
  if (!parentFolds.some((pf) => foldAlnum(clean).includes(pf))) return false
  // R277-1: Also accept an explicit `+SP1-<count>` / `+Specials 1-<count>` range whose count equals
  // `target.episodes` when no competing SPECIAL sibling exists (`[KRT]_Hakushaku_to_Yousei_TV_[01-12_of_12+SP1-6]`, #7083).
  const spRange = /[+&]\s*(?:sp(?:ecials?)?)\s*0*1\s*[-–~]\s*0*(\d{1,2})\b/i.exec(clean)
  const spRangeExact = !!spRange && Number(spRange[1]) === Number(target?.episodes) && !rels.some((r) => formatOf(r) === 'SPECIAL')
  if (!/[+&]\s*(?:\[[^\]]*\]\s*)*bonus\b/i.test(clean) && !spRangeExact) return false
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  return lits.some((t) => { const fk = foldAlnum(t); return fk.length >= 16 && !relFolds.some((rf) => rf.includes(fk)) })
}

/**
 * R132-1: 1-ep extra (`OVA`/`SPECIAL`/`ONA`) with `PARENT`, `>=8`-char franchise head, and distinctive `>=14`-char
 * (`>=2`-word) post-colon/post-dash own subtitle, inside a collection/extra pack naming the franchise head.
 */
function parentPackFranchiseHeadOwnSubPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['OVA', 'SPECIAL', 'ONA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['MOVIE', 'OVA', 'TV', 'ONA', 'TV_SHORT'].includes(formatOf(r)))
  if (!parents.length) return false
  const parentTitleFolds = parents.flatMap((p) => titlesOf(p).map(foldAlnum)).filter(Boolean)
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  const heads = [...new Set(lits.flatMap((t) => {
    const m = /^([^:：]+)[:：]/.exec(String(t || '').trim())
    if (!m) return []
    const hk = foldAlnum(m[1])
    return hk.length >= 8 && parentTitleFolds.some((pf) => pf.startsWith(hk)) ? [hk] : []
  }))]
  if (!heads.length) return false
  const hasOwnSub = lits.some((t) =>
    String(t || '').split(/[:：]|(?:\s+[-–—]\s+)/).slice(1).some((seg) => {
      const s = seg.trim()
      const sk = foldAlnum(s)
      const ws = s.toLowerCase().match(/[a-z]{2,}/g) || []
      return sk.length >= 14 && ws.length >= 2 && !relFolds.some((rf) => rf.includes(sk))
    })
  )
  if (!hasOwnSub) return false
  const clean = String(line || '').replace(/[._]/g, ' ')
  const targetHasVs = lits.some((t) => /\bvs\.?\b/i.test(String(t || '')))
  if (!targetHasVs && /\bvs\.?\b/i.test(clean)) return false
  return heads.some((hk) => foldAlnum(clean).includes(hk)) &&
    /\b(?:collection|ovas|specials|extras|bonus)\b/i.test(clean)
}

/**
 * R132-2: Multi-ep serial (`TV`/`TV_SHORT`/`ONA`) with `PREQUEL` serial (`>=2` eps) whose `>=16`-char literal own
 * title strictly extends a `>=10`-char `PREQUEL` title, inside a bare-prequel listing with no episode/season tag.
 */
function prequelBarePackOwnSubfolderPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['TV', 'TV_SHORT', 'ONA'].includes(formatOf(target)) || !(Number(target?.episodes) >= 2)) return false
  const rels = relatedOf(target)
  const preqs = rels.filter((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 2)
  if (!preqs.length) return false
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  const clean = String(line || '').replace(/[._]/g, ' ')
  const head = clean.replace(/^(?:\s*\[[^\]]*\])+\s*/, '').split(/[[(|]/)[0].trim()
  const headFold = foldAlnum(head)
  if (!headFold) return false
  return preqs.some((preq) => {
    const pf = titlesOf(preq).map(foldAlnum).find((k) => k.length >= 10 && headFold === k)
    if (!pf) return false
    return lits.map(foldAlnum).some((of) => of.length >= 16 && of.startsWith(pf) && of.length >= pf.length + 4 && !relFolds.some((rf) => rf.includes(of)))
  })
}

/**
 * R132-3: 1-ep `SPECIAL` (`year > 0`) with `PARENT` serial & `>=14`-char own literal title starting with a `>=6`-char
 * `PARENT` title, inside a franchise `Movie Pack` (`Movie Pack` / `\d{2,} Movies`) carrying the parent (Roman↔ordinal).
 */
function franchiseMoviePackOwnSpecialPack (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || Number(target?.episodes) !== 1 || !(Number(target?.year) > 0)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)))
  if (!parents.length) return false
  const normOrd = (s) => foldAlnum(String(s || '')
    .replace(/\bthe\s+third\b/gi, 'iii').replace(/\bthe\s+second\b/gi, 'ii').replace(/\bthe\s+fourth\b/gi, 'iv'))
  const parentFolds = [...new Set(parents.flatMap((p) => titlesOf(p).map(normOrd)).filter((k) => k.length >= 6))]
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const lits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || [])].filter(Boolean)
  if (!lits.map(foldAlnum).some((k) => k.length >= 14 && parentFolds.some((pf) => normOrd(k).startsWith(pf)) && !relFolds.some((rf) => rf.includes(k)))) return false
  const clean = String(line || '').replace(/[._]/g, ' ')
  return /\b(?:movies?\s*pack|\d{2,}\s*movies?)\b/i.test(clean) && parentFolds.some((pf) => normOrd(clean).includes(pf))
}

/**
 * R188-2a: Short-film / duanpian ONA (`episodes == null || <= 6`) whose sole relation is a season-2+ serial PREQUEL
 * (`TV`/`ONA`/`TV_SHORT`, `episodes >= 2`), released as a single video under `<PrequelTitleWithSeason> OVA` / `EPOVA<N>`.
 */
function prequelSeasonOvaShortFilmOnaMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'ONA' || Number(target?.episodes) > 6) return false
  const wanted = Number(target?.nextEpisode)
  const tYear = Number(target?.year)
  if (!Number.isInteger(wanted) || wanted < 1 || !(tYear > 1950)) return false
  if ((target?.aliasOwners || []).some((o) => Number(o?.id) !== Number(target?.anilistId))) return false
  const ownAll = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || []), ...(target?.nativeTitles || [])].filter(Boolean)
  if (!ownAll.some((t) => /(?:\bshort\s+films?\b|\bduanpian\b|短片)/i.test(String(t)))) return false
  const rels = relatedOf(target)
  if (rels.length !== 1) return false
  const preq = rels[0]
  if (preq?.relationType !== 'PREQUEL' || !['TV', 'ONA', 'TV_SHORT'].includes(formatOf(preq)) || !(Number(preq?.episodes) >= 2)) return false
  const clean = String(line || '').replace(/['’`]/g, '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (releaseEpisodeSpan(clean, target?.titles || []) || /\b(?:batch|complete)\b/i.test(clean)) return false
  if (/\bS0*\d{1,2}\s*E0*\d{1,3}\b|\bEpisode\s*0*\d/i.test(clean)) return false
  if (explicitTitleYears(clean).some((y) => y !== tYear)) return false
  for (const pt of titlesOf(preq)) {
    const pClean = String(pt || '').replace(/['’`]/g, '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
    if (foldAlnum(pClean).length < 10) continue
    if (!/\b(?:season\s*0*[2-9]|[2-9](?:nd|rd|th)\s+season|s0*[2-9])\b|\s[2-9]\s*$/i.test(pClean)) continue
    const esc = pClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
    const m = new RegExp(`(?:^|[\\s\\]|(/\\-])${esc}\\s*(?:[-–—]\\s*)?(?:EP)?OVA(?:\\s*0*(\\d{1,2}))?(?=$|[^0-9A-Za-z])`, 'i').exec(clean)
    if (!m) continue
    const ord = m[1] ? Number(m[1]) : 1
    if (ord === wanted) return true
  }
  return false
}

/**
 * R190-2a: 1-ep SPECIAL/OVA with a shared-franchise PARENT carrying either a coded installment (`episode EX`)
 * or a `Soushuuhen`/`Recap` marker, inside a multi-series franchise anthology `Pack <N>` naming both the
 * shared franchise word and the installment code (`GUNDAM Series (Pack 5): Mobile Suit 00 ..., Unicorn (UC,...)`).
 */
function franchiseAnthologyPackSpecialMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['SPECIAL', 'OVA'].includes(formatOf(target)) || Number(target?.episodes) !== 1) return false
  if (Number(target?.nextEpisode) !== 1) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/\bPack\s*\d+\b/i.test(clean)) return false
  const parents = relatedOf(target).filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'MOVIE'].includes(formatOf(r)))
  if (!parents.length) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  const hasCodedInst = ownLits.some((t) => /[:：]\s*(?:episode|ep\.?)\s+(?:EX|0+|SP\d*)\b/i.test(t))
  const hasRecap = formatOf(target) === 'SPECIAL' && parents.length === 1 &&
    ['TV', 'TV_SHORT'].includes(formatOf(parents[0])) && Number(parents[0]?.episodes) >= 10 &&
    ownLits.some((t) => /\b(?:soushuuhen|recap)\b/i.test(t))
  if (!hasCodedInst && !hasRecap) return false
  const GENERIC = new Set(['series', 'anime', 'movie', 'movies', 'special', 'specials', 'season', 'mobile', 'kidou', 'senshi', 'gekijouban', 'super', 'ultra', 'hyper', 'chronicle', 'chronicles', 'story', 'stories', 'world', 'project', 'complete', 'collection'])
  const wordsOf = (s) => (String(s || '').toLowerCase().match(/[a-z]{5,}/g) || []).filter((w) => !GENERIC.has(w))
  const ownWords = new Set(ownLits.flatMap(wordsOf))
  const sharedWords = [...ownWords].filter((w) => parents.every((p) => titlesOf(p).some((pt) => wordsOf(pt).includes(w))))
  if (!sharedWords.length) return false
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  for (const fw of sharedWords) {
    if (!new RegExp(`\\b${escRe(fw)}\\b`, 'i').test(clean)) continue
    for (const lt of ownLits) {
      const cm = new RegExp(`\\b${escRe(fw)}\\s+([A-Z]{2,4}|\\d{2,4})(?=\\s*[:：\\-–—]|\\s+(?:soushuuhen|recap)\\b|\\s*$)`, 'i').exec(lt)
      if (!cm) continue
      const rawCode = lt.slice(cm.index + cm[0].length - cm[1].length, cm.index + cm[0].length)
      if (/[a-z]/.test(rawCode)) continue
      if (hasRecap && !titlesOf(parents[0]).some((pt) => new RegExp(`\\b${escRe(fw)}\\s+${escRe(rawCode)}(?=$|[^A-Za-z0-9])`, 'i').test(String(pt || '')))) continue
      if (new RegExp(`(?:^|[^A-Za-z0-9])${escRe(rawCode)}(?=$|[^A-Za-z0-9])`).test(clean)) return true
    }
  }
  return false
}

/**
 * R191-1b: Multi-ep extras ONA (`episodes >= 2`, title carries `Extras`/`Specials`/`Fanwai`/`Omake`) whose sole
 * PARENT is an ONA (`>= 6` eps, zero rival ONA/SPECIAL/OVA relations), inside a parent `S01` / `S01-S0N` season pack.
 */
function parentOnaS01OverflowPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const count = Number(target?.episodes)
  const wanted = Number(target?.nextEpisode)
  if (formatOf(target) !== 'ONA' || !(count >= 2) || !(wanted >= 1 && wanted <= count)) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  if (!ownLits.some((t) => /\b(?:extras?|specials?|fanwai|omake)\b/i.test(t))) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'ONA' && Number(r?.episodes) >= 6)
  if (parents.length !== 1) return false
  const parent = parents[0]
  if (rels.some((r) => r !== parent && ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(r)))) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (/\bS0*1E0*\d/i.test(clean)) return false
  if (!/\bS0*1(?:\b|[-–~])|\bSeason\s*0*1\b/i.test(clean)) return false
  const cleanFold = foldAlnum(clean)
  return titlesOf(parent).some((pt) => {
    const pk = foldAlnum(pt)
    return pk.length >= 6 && cleanFold.includes(pk)
  })
}

/**
 * R192-1a: Multi-ep SPECIAL (`episodes >= 2`, title carries `Specials`/`Omake`) whose sole PARENT is a
 * colon-subtitled OVA/TV (`<Head>: <Arc>`, zero rival SPECIAL relations), inside a multi-arc parent anthology
 * (`Tales of Symphonia The Animation (Sylvarant-hen, Tethe'alla-hen, Sekai Tougou-hen)`).
 */
function parentArcAnthologySpecialsPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const count = Number(target?.episodes)
  const wanted = Number(target?.nextEpisode)
  if (formatOf(target) !== 'SPECIAL' || !(count >= 2) || !(wanted >= 1 && wanted <= count)) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  if (!ownLits.some((t) => /\b(?:specials?|omake)\b/i.test(t))) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['OVA', 'TV'].includes(formatOf(r)))
  if (parents.length !== 1) return false
  const parent = parents[0]
  if (rels.some((r) => r !== parent && formatOf(r) === 'SPECIAL')) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (/\bS0*\d+E0*\d/i.test(clean)) return false
  const parens = [...clean.matchAll(/\(([^()]*,[^()]*)\)/g)].map((m) => foldAlnum(m[1]))
  if (!parens.length) return false
  const cleanFold = foldAlnum(clean)
  for (const pt of titlesOf(parent)) {
    const m = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(String(pt || '').trim())
    if (!m) continue
    const headFold = foldAlnum(m[1])
    const arcFold = foldAlnum(m[2])
    if (headFold.length >= 8 && arcFold.length >= 6 && cleanFold.includes(headFold) && parens.some((pf) => pf.includes(arcFold))) {
      return true
    }
  }
  return false
}

/**
 * R192-2a: 1-ep SPECIAL whose SEQUEL (MOVIE/TV/OVA) shares an identical normalized literal title
 * (`ONE PIECE: Episode of Alabasta - Sabaku no Oujo to Kaizoku-tachi`), released as `<SharedBase> - Prologue`.
 */
function sameTitleSequelPrologueSpecialMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  if (ownLits.some((t) => /\bprologue\b/i.test(t))) return false
  const sequels = relatedOf(target).filter((r) => r?.relationType === 'SEQUEL' && ['MOVIE', 'TV', 'OVA'].includes(formatOf(r)))
  if (!sequels.length) return false
  const seqFolds = new Set(sequels.flatMap(titlesOf).map(foldAlnum).filter((k) => k.length >= 16))
  const sharedLits = ownLits.filter((lt) => seqFolds.has(foldAlnum(lt)))
  if (!sharedLits.length) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/\bprologue\b/i.test(clean)) return false
  if (/\b(?:epilogue|recap|trailer|pv\d*|preview|cm\d*|ncop|nced|movie\s*0*\d+|S0*\d+E0*\d+)\b/i.test(clean)) return false
  if (releaseEpisodeSpan(clean, titlesOf(target))) return false
  const parentWords = new Set(relatedOf(target)
    .filter((r) => r?.relationType === 'PARENT')
    .flatMap(titlesOf)
    .flatMap((t) => String(t || '').toLowerCase().match(/[a-z]{5,}/g) || []))
  const bases = []
  for (const sl of sharedLits) {
    bases.push(sl)
    const dm = /^([^:：]+[:：]\s*[^\-–—]+?)\s+[-–—]\s+.+$/.exec(sl)
    if (dm) bases.push(dm[1].trim())
  }
  const cleanFold = foldAlnum(clean)
  return bases.some((b) => {
    const bf = foldAlnum(b)
    if (bf.length < 12 || !cleanFold.includes(bf)) return false
    if (parentWords.size) {
      const bw = String(b).toLowerCase().match(/[a-z]{5,}/g) || []
      if (!bw.some((w) => !parentWords.has(w) && !/^(?:episode|special|movie|anime|series|animation)$/.test(w))) return false
    }
    return true
  })
}

/**
 * R193-1a: Full-length 1-ep SPECIAL (`duration >= 18`, `extrasParentSeasonHint = S >= 2`, verified `parentSpecialSlot`)
 * whose sole same-year PARENT ONA/TV (`episodes = P >= 6`, zero rival SPECIAL/OVA/ONA relations and zero
 * same-or-later-year rival entries in `parent.extras`) is released as `<ParentStem> S<S> - <P+1>`.
 */
function parentOverflowSingleEpisodeSpecialMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  if (!(Number(target?.duration) >= 18)) return false
  const sHint = Number(target?.extrasParentSeasonHint)
  if (!(sHint >= 2) || !(Number(target?.parentSpecialSlot?.slot) >= 1)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['ONA', 'TV'].includes(formatOf(r)) && Number(r?.episodes) >= 6)
  if (parents.length !== 1) return false
  const parent = parents[0]
  const pYear = Number(parent?.year)
  if (!(pYear >= 1970) || pYear !== Number(target?.year)) return false
  if (rels.some((r) => r !== parent && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)))) return false
  if ((parent?.extras || []).some((e) => Number(e?.id) !== Number(target?.anilistId) && Number(e?.year) >= pYear)) return false
  const overflowEp = Number(parent.episodes) + 1
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (releaseEpisodeSpan(clean, titlesOf(parent))) return false
  const ordSfx = sHint === 2 ? 'nd' : sHint === 3 ? 'rd' : 'th'
  const seasonRe = new RegExp(`(?:\\bS0*${sHint}(?:\\b|E0*${overflowEp}\\b)|\\bSeason\\s*0*${sHint}\\b|\\b${sHint}${ordSfx}\\s+Season\\b)`, 'i')
  if (!seasonRe.test(clean)) return false
  const epRe = new RegExp(`(?:\\bS0*${sHint}E0*${overflowEp}(?![0-9])|(?:^|\\s)[-–—]\\s*0*${overflowEp}(?:\\s*(?:v\\d+|END))?(?=\\s*(?:\\[|\\(|\\.[a-z0-9]{2,4}$|$)))`, 'i')
  if (!epRe.test(clean)) return false
  if (new RegExp(`\\b0*1\\s*[-–~]\\s*0*${overflowEp}\\b|\\b0*${overflowEp}\\s*[-–~]\\s*0*\\d+\\b`).test(clean)) return false
  const cleanFold = foldAlnum(clean)
  const stems = new Set()
  for (const pt of titlesOf(parent)) {
    const s = String(pt || '').trim()
    const fk = foldAlnum(s)
    if (fk.length >= 8) stems.add(fk)
    const stripped = s.replace(/\s+(?:\d+|II|III|IV|S\d+|Season\s*\d+|Dash|Next|Final|Plus|EX|Reload)\s*$/i, '').trim()
    const sfk = foldAlnum(stripped)
    if (sfk.length >= 10 && (stripped.match(/[a-z]{3,}/gi) || []).length >= 2) stems.add(sfk)
  }
  return [...stems].some((st) => cleanFold.includes(st))
}

/**
 * R195-1a: 1-ep SPECIAL (`Special` in own title) whose sole same-year PREQUEL is a TV/TV_SHORT/ONA (`>= 6` eps,
 * zero rival SPECIAL/OVA/ONA relations), inside a franchise complete pack `<FranchiseHead> complete` where
 * `<FranchiseHead>` is a strict multi-word prefix of the prequel's title.
 */
function prequelFranchiseCompleteSpecialPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  if (!ownLits.some((t) => /\bspecial\b/i.test(t))) return false
  const rels = relatedOf(target)
  const preqs = rels.filter((r) => r?.relationType === 'PREQUEL' && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 6)
  if (preqs.length !== 1) return false
  const preq = preqs[0]
  if (Number(preq?.year) >= 1970 && Number(target?.year) >= 1970 && Number(preq.year) !== Number(target.year)) return false
  if (rels.some((r) => r !== preq && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(r)))) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
  if (releaseEpisodeSpan(clean, titlesOf(preq))) return false
  const cm = /^(.+?)\s+complete(?:\s+series)?(?=\s*(?:[\[(|]|$))/i.exec(clean)
  if (!cm) return false
  const head = cm[1].replace(/\s*[-–—:]\s*$/, '').trim()
  const headWords = head.toLowerCase().match(/[a-z0-9]+/g) || []
  const headFold = foldAlnum(head)
  if (headWords.length < 2 || headFold.length < 10) return false
  return titlesOf(preq).some((pt) => {
    const pWords = String(pt || '').toLowerCase().match(/[a-z0-9]+/g) || []
    if (pWords.length <= headWords.length) return false
    return headWords.every((w, i) => pWords[i] === w)
  })
}

/**
 * R195-2b: Main-line colon-subtitled feature MOVIE (`episodes === 1`, `duration >= 75`, sole long-running PARENT TV
 * with `episodes == null || episodes >= 50`, zero rival same-year MOVIE relations), inside an annual 1-to-1
 * numbered movie anthology `<Franchise> Movies <A>-<B> (<Y1>-<Y2>)` where `B - A === Y2 - Y1 >= 4` and
 * `Y1 <= target.year <= Y2`.
 */
function annualFranchiseMovieCollectionPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  if (!(Number(target?.duration) >= 75)) return false
  const tYear = Number(target?.year)
  if (!(tYear >= 1970 && tYear <= 2100)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'TV' && (r?.episodes == null || Number(r.episodes) >= 50))
  if (parents.length !== 1) return false
  if (rels.some((r) => formatOf(r) === 'MOVIE' && Number(r?.year) === tYear)) return false
  const ownTitle = String(target?.title || target?.displayTitle || '').trim()
  const cm = /^([^:：]+?)\s*[:：]\s*.+$/.exec(ownTitle)
  if (!cm) return false
  const franFold = foldAlnum(cm[1])
  if (franFold.length < 6) return false
  if (!titlesOf(parents[0]).some((pt) => foldAlnum(pt).startsWith(franFold))) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
  const mm = /^(.+?)(?:\s*[-–—]\s*|\s+)Movies?\s+0*(\d{1,3})\s*[-–—~]\s*0*(\d{1,3})(?:\s*\(\s*(\d{4})\s*[-–—~]\s*(\d{4})\s*\))?/i.exec(clean)
  if (!mm) return false
  if (foldAlnum(mm[1]) !== franFold) return false
  const a = Number(mm[2]), b = Number(mm[3])
  if (!(a >= 1 && b - a >= 4)) return false
  if (mm[4] && mm[5]) {
    const y1 = Number(mm[4]), y2 = Number(mm[5])
    return (b - a) === (y2 - y1) && tYear >= y1 && tYear <= y2
  }
  const pYear = Number(parents[0]?.year)
  return pYear >= 1970 && tYear >= pYear
}

/**
 * R342-6: Plural `<FranchiseHead> Movies` / `Films` collection pack for a 1-ep MOVIE whose own title and a related
 * franchise entry both start with `<FranchiseHead>` (`>= 4` alnum, word-bounded; `[DD] Touch Movies (WEB-DL 1080p)`).
 * Manifest inspection verifies the exact target movie file inside the pack.
 */
function franchisePluralMoviesPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'MOVIE' || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  const primary = String(line || '').split('|')[0]
  const clean = primary.replace(/[._]/g, ' ')
    .replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
    .replace(/(?:\s*(?:\[[^\]]*\]|\([^)]*\)))+\s*$/g, '')
    .replace(/\s+/g, ' ').trim()
  const mm = /^(.+?)\s+(?:movies|films)(?:\s+(?:collection|pack|batch|complete|box))?$/i.exec(clean)
  // R343-2: Also allow `<FranchiseHead> S01+S02+Specials+Movie` multi-season complete franchise packs explicitly bundling `+Movie(s)`.
  const sm = !mm ? /^(.+?)\s+(?:S0*1|Season\s*0*1)\s*[+&].*?\+\s*(?:movies?|films?)\b/i.exec(clean) : null
  if (!mm && !sm) return false
  const head = (mm ? mm[1] : sm[1]).trim()
  const headFk = foldAlnum(head)
  if (headFk.length < (sm ? 6 : 4) || /\d/.test(head)) return false
  const headWords = head.normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || []
  if (!headWords.length) return false
  const headRe = new RegExp(`^${headWords.join('[^a-z0-9]+')}(?:$|[^a-z0-9])`, 'i')
  const matchesHead = (t) => {
    const s = String(t || '').normalize('NFKC').trim()
    return headRe.test(s) || (sm && headFk.length >= 6 && foldAlnum(s).startsWith(headFk))
  }
  const ownHits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .some(matchesHead)
  if (!ownHits) return false
  return relatedOf(target).some((r) => ['PREQUEL', 'SEQUEL', 'ALTERNATIVE', 'PARENT'].includes(r?.relationType) &&
    titlesOf(r).some(matchesHead))
}

/**
 * R196-3b: Multi-ep `Omake` SPECIAL (`episodes >= 2`, sole PARENT TV/TV_SHORT/OVA, zero rival SPECIAL relations),
 * inside a standalone exact-count `<ParentFullTitle> Omakes 1-<episodes>` pack where `<ParentFullTitle>` folds
 * identically to a `>= 12`-char parent title (`Nadia-The Secret Of Blue Water Omakes 1-10`).
 */
function parentFullTitleOmakesRangePackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const epCount = Number(target?.episodes)
  if (formatOf(target) !== 'SPECIAL' || !(epCount >= 2)) return false
  if (!(Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= epCount)) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  if (!ownLits.some((t) => /\bomake\b/i.test(t))) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT', 'OVA'].includes(formatOf(r)))
  if (parents.length !== 1) return false
  if (rels.some((r) => r !== parents[0] && formatOf(r) === 'SPECIAL')) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
  const om = /^(.+?)\s+omakes?\s+0*1\s*[-–—~]\s*0*(\d{1,3})(?=\s*(?:[\[(|]|$))/i.exec(clean)
  if (!om || Number(om[2]) !== epCount) return false
  const pf = foldAlnum(om[1])
  return pf.length >= 12 && titlesOf(parents[0]).some((pt) => foldAlnum(pt) === pf)
}

/**
 * R202-1b: Multi-ep ONA (`episodes >= 2`, zero OVA/SPECIAL/MOVIE relations) released as an exact-count
 * `<OwnTitle> [ - <AltTitle>] OVA 1-<episodes>` batch (`Ano Hi no Kanojo-tachi - The Diary of Our Days OVA 1-8`).
 */
function onaExactCountOvaRangePackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const epCount = Number(target?.episodes)
  if (formatOf(target) !== 'ONA' || !(epCount >= 2)) return false
  if (!(Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= epCount)) return false
  const rels = relatedOf(target)
  if (rels.some((r) => formatOf(r) === 'OVA' || (['SPECIAL', 'MOVIE'].includes(formatOf(r)) && (r?.episodes == null || Number(r.episodes) >= epCount)))) return false
  const relFolds = new Set(rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean))
  const ownFolds = [...new Set([target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map(foldAlnum).filter((f) => f.length >= 12 && !relFolds.has(f)))]
  if (!ownFolds.length) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/^(?:\s*\[[^\]]*\])+\s*/, '').replace(/\s+/g, ' ').trim()
  const om = /^(.+?)\s+OVA\s+0*1\s*[-–—~]\s*0*(\d{1,3})(?=\s|$|[\[(|])/i.exec(clean)
  if (!om || Number(om[2]) !== epCount) return false
  const pre = om[1].trim()
  const head = pre.split(/\s+[-–—]\s+/)[0].trim()
  const preFold = foldAlnum(pre)
  const headFold = foldAlnum(head)
  return ownFolds.some((of) => preFold === of || headFold === of)
}

/**
 * R197-2b: 1-ep SPECIAL/OVA with a sole PARENT TV/TV_SHORT whose own title/synonym carries a distinctive >=3-word
 * >=18-char post-colon subtitle (`Rozen Maiden: S1 Detective Kunkun - Duell Walzer`), released as a standalone
 * extra file spelling that subtitle verbatim + OVA/OAD/Special/Omake without repeating the parent title.
 */
function parentOmittedDistinctSubtitleSingleExtraMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (!['SPECIAL', 'OVA'].includes(formatOf(target)) || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && ['TV', 'TV_SHORT'].includes(formatOf(r)))
  if (parents.length !== 1) return false
  const parFolds = new Set(titlesOf(parents[0]).map(foldAlnum).filter((f) => f.length >= 6))
  if (!parFolds.size) return false
  const parWords = new Set(titlesOf(parents[0]).flatMap((pt) => String(pt || '').toLowerCase().match(/[a-z]{4,}/g) || []))
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const STOP = new Set(['special', 'specials', 'ova', 'ovas', 'oad', 'oav', 'omake', 'episode', 'movie', 'film', 'anime', 'series', 'season', 'the', 'and', 'for', 'with'])
  const subs = []
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
  for (const raw of ownLits) {
    const s = String(raw || '').trim()
    const cm = /^([^:：]+?)\s*[:：]\s*(?:S0*\d+\s+)?(.+)$/i.exec(s)
    if (!cm || !parFolds.has(foldAlnum(cm[1]))) continue
    const sf = foldAlnum(cm[2])
    const ws = (cm[2].toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !STOP.has(w) && !parWords.has(w))
    if (ws.length >= 3 && sf.length >= 18 && !relFolds.some((rf) => rf.includes(sf))) subs.push(sf)
  }
  if (!subs.length) return false
  const spaced = String(line || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/\b(?:ova|oad|oav|specials?|sp|omake)\b/i.test(spaced)) return false
  if (/\bS0*\d+E0*[2-9]\d*\b/i.test(spaced) || /\b0*1\s*[-–—~]\s*0*[2-9]\d*\b/.test(spaced)) return false
  const lf = foldAlnum(spaced)
  return subs.some((sf) => lf.includes(sf))
}

/**
 * R203-1: 1-ep Prologue SPECIAL (`<SequelTitle> - prologue`, zero rival SPECIAL relations, SEQUEL serial >= 6 eps)
 * inside a multi-season or BD/DVD/batch pack whose title literally names `<SequelTitle>`
 * (e.g., `ef: a tale of melodies. - prologue` in `[SubsMix] Ef - A Fairy Tale of the Two (Season 1 + 2) ... (Ef - a Tale of Melodies/...)`).
 */
function sequelTitlePrologueMultiSeasonPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  if (formatOf(target) !== 'SPECIAL' || Number(target?.episodes) !== 1 || Number(target?.nextEpisode) !== 1) return false
  const rels = relatedOf(target)
  if (rels.some((r) => formatOf(r) === 'SPECIAL')) return false
  const sequels = rels.filter((r) => r?.relationType === 'SEQUEL' && ['TV', 'TV_SHORT', 'OVA', 'ONA'].includes(formatOf(r)) && Number(r?.episodes) >= 6)
  if (!sequels.length) return false
  const seqFolds = new Set(sequels.flatMap(titlesOf).map(foldAlnum).filter((f) => f.length >= 10))
  if (!seqFolds.size) return false
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  const stems = []
  for (const lt of ownLits) {
    const pm = /^(.+?)\s*[-–—~:]\s*prologue\s*$/i.exec(lt)
    if (!pm) continue
    const sf = foldAlnum(pm[1])
    if (sf.length >= 10 && seqFolds.has(sf)) stems.push(sf)
  }
  if (!stems.length) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (/\bS0*\d+E0*\d+\b/i.test(clean)) return false
  if (!releaseSeasonSpan(clean) && !/\b(?:bd|bdrip|blu[\s-]?ray|dvd|complete|batch)\b/i.test(clean)) return false
  const cf = foldAlnum(clean)
  return stems.some((sf) => cf.includes(sf))
}

/**
 * R203-2a: Multi-ep companion ONA (`episodes >= 2`, sole PARENT serial/ONA >= 6 eps, distinctive own post-colon
 * subtitle absent from all related works) inside a `<ParentTitle>` `(Specials|OVA|Extras)` pack
 * (e.g., `Inferno Cop: Fact Files` in `[BlueLobster] Inferno Cop - (01-13) (Specials) [1080p] (Batch)`).
 */
function parentSerialCompanionOnaSpecialsPackMatch (line, target) {
  if (!inspectionEra().extraFileProof) return false
  const epCount = Number(target?.episodes)
  if (formatOf(target) !== 'ONA' || !(epCount >= 2)) return false
  if (!(Number(target?.nextEpisode) >= 1 && Number(target?.nextEpisode) <= epCount)) return false
  const rels = relatedOf(target)
  const parents = rels.filter((r) => r?.relationType === 'PARENT' && formatOf(r) === 'ONA' && Number(r?.episodes) >= 6)
  if (parents.length !== 1) return false
  const parent = parents[0]
  if (rels.some((r) => r !== parent && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(r)) && (r?.episodes == null || Number(r.episodes) === epCount))) return false
  const parFolds = [...new Set(titlesOf(parent).map(foldAlnum).filter((f) => f.length >= 6))]
  if (!parFolds.length) return false
  const relFolds = rels.flatMap(titlesOf).map(foldAlnum).filter(Boolean)
  const GENERIC = /^(?:specials?|ovas?|oads?|oavs?|onas?|extras?|bonus(?:es)?|shorts?|mini|anime|omake|recaps?|digests?|episodes?|series|season|part)$/i
  const ownLits = [target?.title, target?.english, target?.displayTitle, ...(target?.rawSearchTitles || []), ...(target?.titles || [])]
    .map((t) => String(t || '').trim()).filter(Boolean)
  const hasDistinctSub = ownLits.some((lt) => {
    const cm = /^([^:：]+?)\s*[:：]\s*(.+)$/.exec(lt)
    if (!cm || !parFolds.includes(foldAlnum(cm[1]))) return false
    const sf = foldAlnum(cm[2])
    const ws = (cm[2].toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !GENERIC.test(w))
    return sf.length >= 6 && ws.length >= 1 && !relFolds.some((rf) => rf.includes(sf))
  })
  if (!hasDistinctSub) return false
  const clean = String(line || '').replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim()
  if (/\bS0*\d+E0*\d+\b/i.test(clean)) return false
  if (!/\b(?:specials?|sp|ovas?|oads?|oavs?|extras?|bonus(?:es)?)\b/i.test(clean)) return false
  const cf = foldAlnum(clean)
  return parFolds.some((pf) => cf.includes(pf))
}
