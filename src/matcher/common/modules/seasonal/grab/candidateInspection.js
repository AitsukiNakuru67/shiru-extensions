import { deliveryFileIndexHintsForCandidate, parentSpecialPlaceSettles, seasonalManifestDeliverySelection } from './deliveryPlan.js'
import { filmPlaceDropped, groupListing, ownSubtitleNamed, verifyBenchmarkCandidate, verifyBenchmarkTorrentManifest } from './benchmarkVerifier.js'
import { standaloneCatalogReferenceEligible, needsCatalogReference, fetchCatalogReference, enrichBaseSeriesMapping } from './catalogReference.js'
import { isVideoFilePath } from '../../anime/videoFiles.js'
import { episodesFromFileName, isJunkExtraTitle } from '../../anime/episodeFromName.js'
import { sizeToBytes } from './rankCandidates.js'
import { foldAlnum } from './titleNormalize.js'
import { applyDurationVeto, fetchDurationReference, measuredPerFile, needsDurationReference, needsPerFileLengths, perFileMeasuredTarget } from './durationVeto.js'
import { inspectionEra } from './inspectionEra.js'

/**
 * The release a recorded selection describes: its summary over the exact picker input it was
 * chosen from (`strictCandidateInput`). The benchmark probe inspects this object and the strict
 * report replays the inspection with it, so both read the same publication date, file hints
 * and listing fields.
 */
export function inspectedCandidate (selected) {
  return { ...(selected?.strictCandidateInput || {}), ...selected }
}

/**
 * The candidate with its own group's rows of the search listing the pick ranked (`titles`, the pool's titles): how that group
 * numbers the work (`groupListing`). AutoGrab, the benchmark probe and the strict report's replay all attach it here, so the
 * inspection each of them runs reads the same rows.
 */
export function listedCandidate (item, titles) {
  const listing = groupListing(item?.title, titles)
  return listing.length ? { ...item, groupListing: listing } : item
}

/**
 * The file selection and its proof for one manifest, with the catalog receipt when there is
 * one. Synchronous and network-free: the inspection below and the strict report's replay of
 * it both call this, so the replay cannot drift from what production decided.
 */
export function manifestInspection (item, target, manifest, { matchedEpisode = item?.matchedEpisode, catalogReference = null, durationReference = null } = {}) {
  // Files that hold several keys each by the copy's own measured lengths (`measuredPerFile`) are read as that: key n is in file ceil(n / k).
  const measured = durationReference ? measuredPerFile(durationReference, item, target, manifest) : null
  const read = perFileMeasuredTarget(target, measured)
  const inspection = fileInspection(item, read, manifest, { matchedEpisode, catalogReference })
  // The selected file's own length, where its exact-hash record states it (durationVeto.js): a veto after every proof.
  if (!durationReference) return inspection
  const verification = applyDurationVeto(inspection.verification, durationReference, item, read, manifest, inspection.delivery.selectedFileIndexes)
  return { ...inspection, verification, ...(measured ? { perFileMeasured: measured } : {}) }
}

function fileInspection (item, target, manifest, { matchedEpisode, catalogReference }) {
  const options = {
    candidateGuid: item?.guid,
    resolvedEpisode: matchedEpisode,
    fileIndexHints: deliveryFileIndexHintsForCandidate(item),
    pubDate: item?.pubDate ?? item?.date ?? null,
    ...(Array.isArray(item?.groupListing) ? { groupListing: item.groupListing } : {}),
    // SeaDex's listing of the target's id, which names the key's file (`seadexProvenFileIndex`).
    ...(item?.seadex && Array.isArray(item?.sourceFiles) && item.sourceFiles.length ? { listingRow: item } : {})
  }
  const ordinary = seasonalManifestDeliverySelection(target, item?.title || '', manifest, options)
  const standalone = standaloneCatalogReferenceEligible(item, target, manifest)
  const ordinaryProof = verifyBenchmarkTorrentManifest(item, target, manifest,
    standalone
      ? { selectedFileIndexes: (manifest?.files || []).flatMap((file, index) =>
          isVideoFilePath(file.path || file.name || '') ? [index] : []) }
      : ordinary)
  const delivery = catalogReference
    ? seasonalManifestDeliverySelection(target, item?.title || '', manifest, { ...options, catalogReference })
    : ordinary
  // Without additional catalog evidence, ordinary TV delivery has already passed
  // this exact check. Standalone films use a hypothetical all-video proof above,
  // so they still need verification of the actual final selection.
  const verification = !catalogReference && !standalone
    ? ordinaryProof
    : verifyBenchmarkTorrentManifest(item, target, manifest, { ...delivery, catalogReference })
  // v80's extra file proof, where the row's era has it (inspectionEra.js).
  const lone = loneNamedFile(item, target, manifest, delivery, verification, catalogReference) ||
    (inspectionEra().extraFileProof ? episodeTitledFile(item, target, manifest, delivery, verification, catalogReference) : null)
  // A one-episode extra's file read by its place among the parent's specials (`parentSpecialPlaceFile`): the place settles which work
  // the parent's name before its kind and number means. Where a file named as the target itself reads otherwise, neither decides.
  if (delivery.parentSpecialPlace && verification.verdict !== 'verified') {
    const same = !lone || (lone.delivery.selectedFileIndexes.length === 1 && lone.delivery.selectedFileIndexes[0] === delivery.selectedFileIndexes[0])
    if (!same) return { ordinary, ordinaryProof, delivery, verification }
    if (parentSpecialPlaceSettles(verification)) {
      return { ordinary, ordinaryProof, delivery, verification: { ...verification, verdict: 'verified', uncertainties: [], parentSpecialPlace: true,
        settledUncertainties: verification.uncertainties } }
    }
  }
  return lone ? { ordinary, ordinaryProof, delivery: lone.delivery, verification: lone.verification } : { ordinary, ordinaryProof, delivery, verification }
}

// The doubts the pack's own name, folder or listing leaves that the one file named as the target settles (`loneNamedFile`): whose name the
// torrent bears and which work it means. Never a numbering, season-run, catalog, safety or selection doubt of the files themselves, nor a
// year or a qualifier the name states (another version's, an episode's: `Saimin Seishidou - 01 (OVA催眠性指導 ＃1 小幡優衣の場合)`), nor
// whose a bare head is (`Kateikyoushi Hitman Reborn! - 01` in the parent's pack reads alone as the special the head also names).
const LONE_FILE_NAME_DOUBTS = ['extra_identity', 'work_context_identity', 'path_context_identity', 'season_for_unsuffixed_target']
// A video its name marks as the credits or a bonus clip (`dragon_ball_gt_-_65_-_textless_ending`, where the special's TVDB number is 65).
const LONE_FILE_CREDITS = /(?:^|[\s[(.-])(?:nc|non[\s-]*credit(?:ed)?|clean|creditless|textless)[\s-]*(?:op|ed|opening|ending)s?(?=$|[\s\])\d.-])|(?:^|[\s[(.-])credit[\s-]*scroll/i
const scoped = (doubts) => doubts.flatMap((doubt) => ['candidate_', 'manifest_', 'selected_file_'].map((scope) => `${scope}unproven_${doubt}`))
const LONE_FILE_SETTLES = new Set([...scoped(LONE_FILE_NAME_DOUBTS), 'selected_file_identity_or_episode_unproven', 'delivery_selected_no_files', 'catalog_reference_unavailable'])

/**
 * A package whose proof doubts only which work its own name means, holding exactly one video whose own file name proves the target read
 * alone (`[Flaming] Promare - Side Galo` in `[Flaming] Promare (BD)` for `Promare: SIDE Galo`), the target one work (a film, a single
 * episode): that file is the target's, selected alone. The package proved again with
 * it selected must keep no conflict and no doubt but the name's (`LONE_FILE_SETTLES`): another season's numbering (`Gintama S04E01` in a
 * Gintama° pack for `Gintama.`), a stated year or qualifier, a catalog row, an unsafe file or a whole-pack fallback stays. Never when
 * two videos read as the target. Returns `{ delivery, verification }`, else null.
 *
 * Anime Tosho's row naming another work is no reason to skip the search: it stands against a package before any file is selected, and
 * a package of several videos filed under one work names none of its files (`multi_video_catalog_mismatch`), so the package proved
 * again with the named file selected says whether the row still stands (`[Anime Time] Dragon Ball Z Complete Series (...+Movies...)`,
 * filed under the TV series, for `Movies/... Movie 11 - Bio Broly.mkv`). A torrent of one video keeps its row.
 */
function loneNamedFile (item, target, manifest, delivery, verification, catalogReference) {
  // v82, where the row's era has it (inspectionEra.js).
  const catalogOnly = inspectionEra().catalogPackSearch && verification?.verdict === 'contradicted' && verification.conflicts?.length > 0 &&
    verification.conflicts.every((conflict) => conflict === 'catalog_reference_wrong_work')
  if (!(verification?.verdict === 'ambiguous' && !verification.conflicts?.length) && !catalogOnly) return null
  if (verification.torrentSafety?.verdict === 'rejected') return null
  // Only a one-work target (a film, a single episode): the one video named as it among all of them is its file. In a package of an
  // episode run one file always reads as the wanted episode (`Mob Psycho 100 2/Mob Psycho 100 - 03` for the first season's 3), and
  // which extra a work of several means is the package name's to say (`Maidragon S Mini Dra OVA` for the Mini Dra shorts).
  if (!(String(target?.format || '').toUpperCase() === 'MOVIE' || Number(target?.episodes) === 1)) return null
  const files = Array.isArray(manifest?.files) ? manifest.files : []
  // The file names the target by one of its catalog titles whole, which no related work bears: a head cut from one is the franchise's
  // (`Kateikyoushi Hitman Reborn! - 01` in the parent's pack, for `Kateikyoushi Hitman REBORN!: Mr. Rebokku no Ciao Ciao Interview`).
  const fold = (title) => String(title || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
  const relatedNames = new Set((Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).flatMap((related) => related?.titles || []).map(fold).filter(Boolean))
  const ownNames = new Set([target?.title, target?.english, target?.displayTitle, ...(target?.titles || []), ...(target?.rawSearchTitles || [])]
    .map(fold).filter((name) => name && !relatedNames.has(name)))
  const named = files.flatMap((file, index) => {
    const path = String(file?.path || file?.name || '')
    const leaf = path.split('/').at(-1)
    if (!isVideoFilePath(path) || isJunkExtraTitle(leaf) || LONE_FILE_CREDITS.test(leaf.replace(/_/g, ' '))) return []
    const reading = verifyBenchmarkCandidate({ title: leaf, isPack: false, pubDate: item?.pubDate ?? item?.date }, target)
    return reading.verdict === 'verified' && ownNames.has(fold(reading.matchedAlias)) ? [index] : []
  })
  if (named.length > 1) return null
  if (!named.length) return subtitleNamedFile(item, target, manifest, delivery, catalogReference)
  const selection = { ...delivery, selectedFileIndexes: named, wholePackFallback: false, usedFileIndexHint: false, fileIndexHintStatus: null }
  const proof = verifyBenchmarkTorrentManifest(item, target, manifest, { ...selection, ...(catalogReference ? { catalogReference } : {}) })
  if (proof.verdict === 'verified') return { delivery: { ...selection, loneNamedFile: true }, verification: proof }
  if (proof.verdict !== 'ambiguous' || proof.conflicts?.length || proof.torrentSafety?.verdict === 'rejected' ||
    !(proof.uncertainties || []).every((doubt) => LONE_FILE_SETTLES.has(doubt))) return null
  return { delivery: { ...selection, loneNamedFile: true },
    verification: { ...proof, verdict: 'verified', uncertainties: [], loneNamedFile: true, settledUncertainties: proof.uncertainties } }
}

// The doubts of a year the package's name states, settled for its subtitle-named file only where that name states the target's own year
// among them (`Mushoku Tensei: Jobless Reincarnation (2021-2022)` for the 2022 special).
const SUBTITLE_YEAR_DOUBTS = new Set(scoped(['title_year']))
// A film's place number after its kind word (`Movie 01 - Guren no Yumiya`, `FILM_PLACE`), and the films' folder of a series box
// (`Attack On Titan Movies/`): the doubts of how the number and the folder read, settled for a film's subtitle-named file only.
const SUBTITLE_FILM_PLACE_DOUBTS = new Set(scoped(['stated_numbering', 'path_season_context']))

/**
 * A one-work target's package (`[EMBER] Mushoku Tensei: Jobless Reincarnation (2021-2022) (Season 1 Part 02 + Special)`) whose one video
 * states the target's own subtitle whole, its head left to the folders or the torrent's name (`ownSubtitleNamed` with `context`:
 * `.../S01E24 [OVA]-Eris the Goblin Slayer` of `Mushoku Tensei: Jobless Reincarnation Cour 2 - Eris the Goblin Slayer`), where no video
 * proves the target by its name alone. The number it states, if any, is 1 or the extra's own slot past every number the package's other
 * videos state (`S01E24` after `S01E12`..`S01E23`): that number's wrong-episode reading is the one conflict it settles. The package proved
 * again with that file selected keeps no other conflict and no doubt but the name's (`LONE_FILE_SETTLES`) and a year its name states
 * beside the target's own; credits videos and two videos so named settle nothing. Returns `{ delivery, verification }`, else null.
 */
function subtitleNamedFile (item, target, manifest, delivery, catalogReference) {
  const files = Array.isArray(manifest?.files) ? manifest.files : []
  const videos = files.map((file, index) => ({ index, path: String(file?.path || file?.name || '') })).filter(({ path }) => isVideoFilePath(path))
  // Each name apart (`ownSubtitleNamed` reads each with the subtitle taken out once).
  const context = (path) => [manifest?.name, item?.title, ...path.split('/').slice(0, -1)].filter(Boolean)
  const numbers = (file) => episodesFromFileName(file.split('/').at(-1), { allowContentExtras: true })
  const targetFmt = String(target?.format || '').toUpperCase()
  const isExtraFmt = ['OVA', 'SPECIAL', 'ONA'].includes(targetFmt)
  const dropTrailingNonYearParen = (file) => file.replace(/\s*\((?!\s*(?:19|20)\d{2}\s*\))[^()]{4,}\)(?=(?:\s*(?:\[[^\]]*\]|\([^)]*\)))*\s*\.[a-z0-9]{2,4}$)/i, '')
  let subtitled = videos.filter(({ path }) => {
    const leaf = path.split('/').at(-1)
    return !isJunkExtraTitle(leaf) && !LONE_FILE_CREDITS.test(leaf.replace(/_/g, ' ')) &&
      ownSubtitleNamed(path, target, { anyNumber: true, context: context(path) })
  })
  let parenRelaxed = false
  if (!subtitled.length && isExtraFmt && Number(target?.episodes) === 1 && videos.length >= 2) {
    subtitled = videos.filter(({ index, path }) => {
      const leaf = path.split('/').at(-1)
      if (isJunkExtraTitle(leaf) || LONE_FILE_CREDITS.test(leaf.replace(/_/g, ' '))) return false
      const stripped = dropTrailingNonYearParen(path)
      if (stripped === path || !ownSubtitleNamed(stripped, target, { anyNumber: true, context: context(path) })) return false
      const st = numbers(path)
      const oth = videos.filter((v) => v.index !== index).flatMap((v) => numbers(v.path))
      return st.length === 1 && st[0] !== 1 && oth.length > 0 && st[0] > Math.max(...oth)
    })
    if (subtitled.length === 1) parenRelaxed = true
  }
  // A dedicated plural-movies franchise pack (`Kabaneri Of The Iron Fortress - The Movies` holding `01 - The Gathering Light.mkv`,
  // `02 - Burning Life.mkv`, `03 - The Battle Of Unato.mkv`): match a 1-ep MOVIE at its exact movie-chain ordinal when its subtitle's
  // distinctive stems (`light` + `gather`, `life` + `burn`) appear in that file alone.
  let movieChainMatch = false
  if (!subtitled.length && targetFmt === 'MOVIE' && Number(target?.episodes) === 1 && videos.length >= 2) {
    const packLabel = [item?.title, manifest?.name].filter(Boolean).join(' ')
    const isMoviesPack = /\b(?:movies|films)\b/i.test(packLabel)
    const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
    const moviePrequels = rels.filter((r) => r?.relationType === 'PREQUEL' && String(r?.format || '').toUpperCase() === 'MOVIE')
    const movieSequels = rels.filter((r) => r?.relationType === 'SEQUEL' && String(r?.format || '').toUpperCase() === 'MOVIE')
    const chainOrd = !moviePrequels.length && movieSequels.length ? 1 : (moviePrequels.length === 1 ? 2 : 0)
    const franchiseHeads = rels.filter((r) => ['PARENT', 'PREQUEL', 'SEQUEL'].includes(r?.relationType)).flatMap((r) => r?.titles || [])
      .map((t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')).filter((k) => k.length >= 6)
    const packFold = packLabel.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
    if (isMoviesPack && chainOrd > 0 && franchiseHeads.some((k) => packFold.includes(k))) {
      const stop = new Set(['the', 'and', 'for', 'that', 'with', 'from', 'into', 'movie', 'film', 'part', 'zenpen', 'kouhen', 'soushuuhen'])
      const ownSubs = [target?.title, target?.english, ...(target?.titles || [])].filter(Boolean)
        .map((t) => /^(.*?\p{L}.*?)\s*[:：]\s+(?=\S)/u.exec(String(t)))
        .filter(Boolean).map((m) => String(m.input).slice(m[0].length).toLowerCase().match(/[a-z]{4,}/g)?.filter((w) => !stop.has(w)) || [])
        .filter((ws) => ws.length >= 2 && ws.join('').length >= 8)
      const stemMatch = (subWord, fileWords) => fileWords.some((fw) => fw === subWord || fw.startsWith(subWord.slice(0, 4)) && subWord.startsWith(fw.slice(0, 4)))
      if (ownSubs.length) {
        const hits = videos.filter(({ path }) => {
          const leaf = path.split('/').at(-1).replace(/\.[a-z0-9]{2,4}$/i, '')
          const m = /^0*(\d{1,2})\s*[-–—]\s*(.+)$/.exec(leaf.trim())
          if (!m || Number(m[1]) !== chainOrd) return false
          const fw = m[2].toLowerCase().match(/[a-z]{4,}/g) || []
          return ownSubs.some((ws) => ws.every((sw) => stemMatch(sw, fw)))
        })
        if (hits.length === 1) { subtitled = hits; movieChainMatch = true }
      }
    }
  }
  if (subtitled.length !== 1) return null
  const [{ index, path }] = subtitled
  // A film's place among its franchise's films (`FILM_PLACE`) states no episode of the film's.
  const placeless = inspectionEra().extraFileProof ? filmPlaceDropped(path, target) : path
  const filmPlace = placeless !== path || movieChainMatch
  const stated = movieChainMatch ? [] : numbers(placeless)
  const others = videos.filter((video) => video.index !== index).flatMap((video) => numbers(video.path))
  const slot = stated.length === 1 && stated[0] !== 1 && others.length > 0 && stated[0] > Math.max(...others)
  const halfExtra = !movieChainMatch && isExtraFmt && Number(target?.episodes) === 1 &&
    /(?:^|[\s_.(-])(?:s0*\d{1,2}e|ep?\.?\s*)?0*\d{1,3}\.5(?=$|[\s_.)\]v-])/i.test(path.split('/').at(-1))
  if (stated.length > 1 || (stated.length === 1 && stated[0] !== 1 && !slot && !halfExtra)) return null
  const years = [item?.title, manifest?.name].join(' ').match(/(?<!\d)(?:19|20)\d{2}(?!\d)/g) || []
  const ownYear = years.includes(String(Number(target?.year)))
  const selection = { ...delivery, selectedFileIndexes: [index], wholePackFallback: false, usedFileIndexHint: false, fileIndexHintStatus: null }
  const proof = verifyBenchmarkTorrentManifest(item, target, manifest, { ...selection, ...(catalogReference ? { catalogReference } : {}) })
  if (proof.verdict === 'verified') return { delivery: { ...selection, loneNamedFile: true }, verification: proof }
  const shortFilmSpecial = ['SPECIAL', 'OVA', 'ONA'].includes(targetFmt) && /\bshort\s+film\b/i.test(path.replace(/_/g, ' '))
  const theatricalSpecial = targetFmt === 'SPECIAL' && Number(target?.episodes) === 1 &&
    Array.isArray(target?.relatedTitles) && target.relatedTitles.some((r) => String(r?.format || '').toUpperCase() === 'MOVIE') &&
    (/\b(?:the\s+)?(?:movie|film)\b/i.test(path.replace(/_/g, ' ')) || /(?:^|\/)movies?\//i.test(path))
  const subtitleNameDoubts = new Set(scoped(['alias_ownership', 'unqualified_head']))
  if (proof.torrentSafety?.verdict === 'rejected' || !(proof.conflicts || []).every((conflict) => ((slot || halfExtra || movieChainMatch) && conflict === 'selected_file_wrong_episode') || (movieChainMatch && conflict === 'selected_file_movie_component_only') || (theatricalSpecial && conflict === 'selected_file_work_kind_in_path')) ||
    !(proof.uncertainties || []).every((doubt) => LONE_FILE_SETTLES.has(doubt) || subtitleNameDoubts.has(doubt) || (ownYear && SUBTITLE_YEAR_DOUBTS.has(doubt)) ||
      ((filmPlace || halfExtra) && SUBTITLE_FILM_PLACE_DOUBTS.has(doubt)) || (shortFilmSpecial && doubt === 'selected_file_unproven_extra_marker') ||
      (theatricalSpecial && ['selected_file_unproven_extra_marker', 'candidate_unproven_work_kind', 'manifest_unproven_work_kind'].includes(doubt)))) return null
  return { delivery: { ...selection, loneNamedFile: true },
    verification: { ...proof, verdict: 'verified', conflicts: [], uncertainties: [], loneNamedFile: true, ownSubtitle: true,
      settledConflicts: proof.conflicts, settledUncertainties: proof.uncertainties } }
}

// The doubts an extra's own episode title settles for the one file that states it (`episodeTitledFile`): whose name the package bears and
// which extra of the franchise the file is (its kind mark among them: `ONA6.5`). Never a conflict, nor a numbering, season-run, year,
// catalog, safety or selection doubt.
const EPISODE_TITLE_SETTLES = new Set([...LONE_FILE_SETTLES, ...scoped(['alias_ownership', 'unqualified_head', 'extra_marker'])])
// A title AniDB or TVDB gives a key that names no one episode: its kind or place (`Complete Movie`, `OVA`, `Special 2`, `Episode 1`,
// `Pre-Air Special`, `Picture Drama 10`).
const PLACEHOLDER_EPISODE_TITLE = /^(?:(?:the)?complete(?:movie|film)|(?:the)?(?:movie|film)|(?:pre|post)?(?:air|broadcast)?(?:episode|ep|ova|oad|ona|special|sp|recap|prologue|epilogue|preview|part|volume|vol|bonus|extra|omake|picturedrama|short|shorts|music(?:video|clip)|pv|cm|trailer|opening|ending)s?\d*)$/
// A file's name that marks it as an extra: its kind, season zero, a half number (`ONA6.5`).
const EXTRA_MARK = /(?:^|[^a-z])(?:ova|oad|ona|sp|specials?|extras?|bonus|omake|movies?|films?|picture[\s._-]*drama|s0{1,2}e\d|season[\s._-]*0{1,2}(?!\d))(?![a-z])|\d\.5(?!\d)/i

/**
 * An extra's file inside its franchise's package (`[Cerberus] Angel Beats! + Special/Angel Beats! Special 1 Stairway to Heaven.mkv` for
 * `Angel Beats! Tokubetsu-hen` episode 1, `[kmplx] Angel Beats!/OVA/OVA 01 - Stairway to Heaven.mkv`) whose own name states the wanted
 * key's own episode title from its AniDB or TVDB listing (`episodeTitles.own`, ani.zip), where no file proves the target by a name of
 * the work: that title says which extra the file is, where the package's name only says the franchise. The title is a name of that one
 * episode: ten letters or more, no placeholder (`Complete Movie`, `Special 2`), no part of a related work's name (`Arslan Senki` of the
 * TV series) and no part of another key's title (`Chimi Chara Theater` inside `Chimi Chara Theater 2`). Exactly one video states it, and it
 * states no other key's title; a number it states is the wanted key's, or it is marked as an extra (`OVA`, `S00E01`, `6.5`): the parent's
 * regular episode of the same title is not the extra. The package proved again with that file selected keeps no conflict and no doubt
 * but whose name it bears and which extra it is (`EPISODE_TITLE_SETTLES`). Returns `{ delivery, verification }`, else null.
 */
function episodeTitledFile (item, target, manifest, delivery, verification, catalogReference) {
  if (verification?.verdict !== 'ambiguous' || verification.conflicts?.length || verification.torrentSafety?.verdict === 'rejected') return null
  // An extra's own: a series' episode title in its own run proves nothing its number does not (none of the final run's failing series
  // gained by it, 2026-11-02).
  if (!['OVA', 'SPECIAL', 'ONA', 'MOVIE', 'TV_SHORT'].includes(String(target?.format || '').toUpperCase())) return null
  const titles = target?.episodeTitles
  const others = (Array.isArray(titles?.other) ? titles.other : []).map(String).filter(Boolean)
  const works = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).flatMap((related) => related?.titles || []).map(foldAlnum).filter(Boolean)
  const own = (Array.isArray(titles?.own) ? titles.own : []).map(String).filter((title) => title.length >= 10 && !PLACEHOLDER_EPISODE_TITLE.test(title) &&
    !works.some((work) => work.includes(title)) && !others.some((other) => other.includes(title) || title.includes(other)))
  if (!own.length) return null
  const wanted = Number(target?.nextEpisode) || 1
  const files = Array.isArray(manifest?.files) ? manifest.files : []
  // Every video stating the title, before any number or bonus mark is read: a title another key's title opens with (`Mission: Impossible
  // Baka`, the preview `EX02 - Mission Impossible Baka - Baka Preview`, inside `EX03 - Mission Impossible Baka 01`) or a copy beside it
  // leaves which file it is open.
  const named = files.flatMap((file, index) => {
    const path = String(file?.path || file?.name || '')
    return isVideoFilePath(path) && own.some((title) => foldAlnum(path.split('/').at(-1)).includes(title)) ? [index] : []
  })
  if (named.length !== 1) return null
  const path = String(files[named[0]]?.path || files[named[0]]?.name || '')
  const leaf = path.split('/').at(-1)
  if (isJunkExtraTitle(leaf) || LONE_FILE_CREDITS.test(leaf.replace(/_/g, ' ')) ||
    others.some((other) => other.length >= 8 && foldAlnum(leaf).includes(other))) return null
  const stated = episodesFromFileName(leaf, { allowContentExtras: true })
  if (stated.some((episode) => episode !== wanted) && !EXTRA_MARK.test(path.replace(/_/g, ' '))) return null
  // The package names the franchise apart from the title: a title of the target's or of a related work, or its head before a colon, six
  // letters or more, in the torrent's name, its folders or the file's name with the title cut out (`Other Worlds` inside `Isekai Office
  // Worker The Other Worlds Books...` names no `Tooi Sekai`).
  const heads = [target?.title, target?.english, ...(target?.titles || []),
    ...(Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).flatMap((related) => related?.titles || [])]
    .flatMap((title) => [title, /^(.*?\p{L}.*?)\s*[:：]\s+(?=\S)/u.exec(String(title || ''))?.[1]])
    .map(foldAlnum).filter((name) => name && name.length >= 6 && !own.some((title) => title.includes(name) || name.includes(title)))
  const rest = own.reduce((text, title) => text.split(title).join(' '), foldAlnum([manifest?.name, item?.title, path].filter(Boolean).join(' ')))
  if (!heads.some((name) => rest.includes(name))) return null
  // Another version of the story bears the same episode titles (`Die Neue These - S01E01 - In the Eternal Night`, the 2018 remake's, for
  // the 1988 Ginga Eiyuu Densetsu OVA's `In the Eternal Night`): a file whose path states two words of an alternative version's name
  // the target's own names lack is that version's.
  const words = (text) => String(text || '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []
  const ownWords = new Set([target?.title, target?.english, ...(target?.titles || [])].flatMap(words))
  const pathWords = new Set(words(path))
  const alternatives = (Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).filter((related) => related?.relationType === 'ALTERNATIVE')
  if (alternatives.some((related) => (related?.titles || []).some((title) =>
    [...new Set(words(title))].filter((word) => !ownWords.has(word) && pathWords.has(word)).length >= 2))) return null
  const selection = { ...delivery, selectedFileIndexes: named, wholePackFallback: false, usedFileIndexHint: false, fileIndexHintStatus: null }
  const proof = verifyBenchmarkTorrentManifest(item, target, manifest, { ...selection, ...(catalogReference ? { catalogReference } : {}) })
  if (proof.verdict === 'verified') return { delivery: { ...selection, episodeTitledFile: true }, verification: proof }
  if (proof.verdict !== 'ambiguous' || proof.conflicts?.length || proof.torrentSafety?.verdict === 'rejected' ||
    !(proof.uncertainties || []).every((doubt) => EPISODE_TITLE_SETTLES.has(doubt))) return null
  return { delivery: { ...selection, episodeTitledFile: true },
    verification: { ...proof, verdict: 'verified', uncertainties: [], episodeTitledFile: true, settledUncertainties: proof.uncertainties } }
}

/** Inspectors provide the actual manifest oracle result, never a title-only verdict. */
export function classifyDeliveryInspection (inspection) {
  const proof = inspection?.verification
  if (proof?.verdict === 'contradicted' || proof?.torrentSafety?.verdict === 'rejected') return 'rejected'
  const files = inspection?.manifest?.files
  const indexes = inspection?.deliverySelectedFileIndexes
  const hasSubset = Array.isArray(files) && Array.isArray(indexes) && indexes.length > 0 &&
    new Set(indexes).size === indexes.length && indexes.every(index => Number.isSafeInteger(index) && index >= 0 && index < files.length)
  return proof?.verdict === 'verified' && hasSubset && inspection.deliveryWholePackFallback !== true
    ? 'accepted' : 'unproven'
}

/**
 * The delivery check of a row whose files nothing downloads before delivery (an NZB), over the file list Anime Tosho catalogues for
 * the torrent the row posts (`item.listedFiles`: `{ infoHash, name, files: [{ path, length }] }`, bound to the row's own hash): the
 * torrent walk's own inspection of those files (`manifestInspection`), classified as the walk classifies an inspected torrent
 * (`classifyDeliveryInspection`). null when the row carries no such list, or when the row's size is not that list's (an NZB an indexer
 * matched to the hash by itself, `rematchDeadHashes`, posts other bytes: the list proves nothing of it).
 */
export function listedFilesVerdict (item, target, matchedEpisode = item?.matchedEpisode) {
  const manifest = listedFilesManifest(item)
  return manifest ? nzbFilesInspection(item, target, manifest, matchedEpisode).verdict : null
}

/**
 * The manifest Anime Tosho's file list states for the torrent a row posts (`item.listedFiles`, bound to the row's hash and size; see
 * `listedFilesVerdict`), in the walk's shape, or null.
 */
export function listedFilesManifest (item) {
  const listed = item?.listedFiles
  const hash = String(item?.infoHash || '').toLowerCase()
  if (!/^[a-f\d]{40}$/.test(hash) || String(listed?.infoHash || '').toLowerCase() !== hash || !listed.files?.length) return null
  const bytes = sizeToBytes(item.size) / listed.files.reduce((sum, file) => sum + Number(file.length || 0), 0)
  if (!(bytes >= 0.9 && bytes <= 1.25)) return null
  return { infoHash: hash, ...animetoshoManifestFiles(String(listed.name || item.title || ''), listed.files) }
}

/**
 * The torrent walk's inspection of a Usenet post's files (`manifest`: Anime Tosho's file list of the torrent it posts,
 * `listedFilesManifest`, or the NZB's own, nzbManifest.js), classified as the walk classifies an inspected torrent. Returns the
 * verdict with the inspection the delivery selects and sizes by (`deliverySelectedFileIndexes` into `inspection.manifest.files`).
 * A dangerous file is never left out of a Usenet delivery as the torrent worker leaves it ('deselected'): such a post is refused.
 */
export function nzbFilesInspection (item, target, manifest, matchedEpisode = item?.matchedEpisode) {
  const torrentHash = String(item?.infoHash || '').toLowerCase()
  // A post no torrent stands behind (an indexer's own, ameNZB) is read from its NZB itself: the row and the manifest are the same post,
  // bound by the post's own identity (`nzbPostIdentity`) as a torrent and its metadata are bound by their hash. Only a post whose
  // manifest is its own NZB (`manifest.nzbIndex` on its files) gets one; Anime Tosho's file list of a torrent keeps that torrent's hash.
  const ownPost = !/^[a-f\d]{40}$/.test(torrentHash) && manifest.files.some((file) => Number.isInteger(file?.nzbIndex))
  const hash = ownPost ? nzbPostIdentity(item) : torrentHash
  const view = { ...(/^[a-f\d]{40}$/.test(hash) ? { infoHash: hash } : {}), name: manifest.name,
    files: manifest.files.map((file) => ({ path: file.path, length: file.length })) }
  const { delivery, verification } = manifestInspection(ownPost ? { ...item, infoHash: hash } : item, target, view, { matchedEpisode })
  const inspection = { manifest: view, verification, deliveryPlan: delivery.deliveryPlan, deliverySelectedFileIndexes: delivery.selectedFileIndexes,
    deliveryWholePackFallback: delivery.wholePackFallback }
  return { verdict: verification.torrentSafety?.verdict === 'deselected' ? 'rejected' : classifyDeliveryInspection(inspection), inspection }
}

/**
 * A stable 40-hex identity of one Usenet post (its guid, else its NZB link, else its title), standing where a torrent's info hash
 * binds a row to its manifest. Never a torrent hash: it names no swarm and matches none.
 * @param {any} item
 */
export function nzbPostIdentity (item) {
  const text = `nzb-post:${String(item?.guid || item?.nzbUrl || item?.link || item?.title || '')}`
  let out = ''
  for (let round = 0; round < 5; round++) {
    let h = 0x811c9dc5 ^ (round * 0x9e3779b1)
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i)
      h = Math.imul(h, 0x01000193)
    }
    out += (h >>> 0).toString(16).padStart(8, '0')
  }
  return out
}

/**
 * The torrent's own name and paths from Anime Tosho's file list: a list of several files is relative to the torrent's root, its name
 * (a `/` in it stands as `_`), even where every path sits in one subfolder (`OVA/`, `Season 1/`), unless its paths already open with
 * that name; a single file is the torrent, or the one file of the folder its path names.
 */
function animetoshoManifestFiles (name, files) {
  const paths = files.map((file) => String(file.path).replace(/\\/g, '/'))
  const root = paths.length === 1 ? paths[0].split('/')[0] : name.replace(/[\\/]/g, '_')
  return { name: paths.length === 1 ? root : name, files: paths.map((path, i) => ({ path: path.startsWith(`${root}/`) || path === root ? path : `${root}/${path}`, length: files[i].length })) }
}

/** Shared eligibility check after transport has supplied hash-bound torrent metadata.
 * Listing rank determines inspection order; only a verified episode can finish selection.
 * Metadata transport and durable benchmark receipts remain the caller's responsibility.
 */
export async function inspectCandidateManifest (item, target, manifest, {
  matchedEpisode = item?.matchedEpisode,
  catalogReference = null,
  fetchImpl = globalThis.fetch,
  signal,
  // Strict benchmark only (answer-driven transport): the catalog-reference GETs keep no wall-clock window.
  untimed = false
} = {}) {
  let inspection = manifestInspection(item, target, manifest, { matchedEpisode })
  if (!catalogReference && needsCatalogReference(item, target, manifest, inspection.ordinaryProof)) {
    catalogReference = await fetchCatalogReference(item, { target, fetchImpl, signal, untimed })
  }
  catalogReference = await enrichBaseSeriesMapping(catalogReference, item, target, manifest, { fetchImpl, signal, untimed })
  if (catalogReference) inspection = manifestInspection(item, target, manifest, { matchedEpisode, catalogReference })
  let durationReference = null
  if (needsDurationReference(item, target, manifest, inspection.verification, inspection.delivery.selectedFileIndexes) ||
      needsPerFileLengths(item, target, manifest)) {
    durationReference = await fetchDurationReference(item, catalogReference, { fetchImpl, signal, untimed })
  }
  if (durationReference) inspection = manifestInspection(item, target, manifest, { matchedEpisode, catalogReference, durationReference })
  const { delivery } = inspection
  return {
    manifest,
    catalogReference,
    ...(durationReference ? { durationReference } : {}),
    deliveryPlan: delivery.deliveryPlan,
    deliverySelectedFileIndexes: delivery.selectedFileIndexes,
    deliveryWholePackFallback: delivery.wholePackFallback,
    deliveryUsedFileIndexHint: !!delivery.usedFileIndexHint,
    deliveryFileIndexHintStatus: delivery.fileIndexHintStatus || null,
    verification: inspection.verification
  }
}
