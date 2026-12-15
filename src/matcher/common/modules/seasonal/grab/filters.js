/**
 * AutoGrab / modal accept-reject rules.
 *
 * **Not a pure module.** `lastGroupFor` reads `localStorage`, so `configuredGroup` — and
 * through it `acceptCandidate` and `groupLadder` — transitively depends on browser storage.
 * That is deliberate, and was weighed against the alternative: the group-resolution rule
 * used to be restated at six call sites, and they drifted from one another, which is the
 * bug `configuredGroup` exists to prevent. One impure function beats six copies of a rule.
 *
 * The consequence is that anything importing this file needs storage to exist. Node probes
 * and the selftest get it from `scripts/shiru-node-hooks.mjs`, which polyfills `window` and
 * `localStorage` before the first import — without it, importing this module throws rather
 * than quietly returning no preference.
 */
import { allowedSearchEpisodes } from './episodeMapping.js'
import { matchesPreferredResolution } from './releaseQuality.js'
import { lastGroupFor, foldGroup, foldGroupFamily } from './groupAffinity.js'
import { maskLiteralTargetTitles } from '../../anime/titleOwnedTokens.js'
import { foldAlnum } from './titleNormalize.js'
import { isTrusted, trustedGroupsOf } from './listedTrust.js'
import { DECISION_DELAY_MS } from './pendingDecisions.js'

/**
 * A movie with its own subtitle must not spend a metadata/delivery attempt on an episode
 * of the bare parent series. AniList movie aliases often share the franchise head with TV
 * releases; the resolver may accept that head as a search match, especially for E01 or an
 * AniDB mapped episode. This check only acts on an explicit episodic/season release and
 * leaves a named film or a pack advertising movies eligible for file-level verification.
 */
function qualifiedMovieAliases (target) {
  const aliases = [target?.title, target?.english, target?.displayTitle,
    ...(target?.titles || []), ...(target?.rawSearchTitles || [])]
  return aliases.map(value => String(value || '').trim()).filter(Boolean).map(alias => {
    const split = alias.match(/^(.+?)(?:\s*[:：]\s*|\s+[-–—]\s+|\s+(?:the\s+)?(?:movie|film)\b)/i)
    return split && foldAlnum(split[1]).length >= 8 ? {
      alias, head: foldAlnum(split[1]), subtitle: foldAlnum(alias.slice(split[0].length))
    } : null
  }).filter(Boolean)
}

/** A title that states the film identity can still use episode-shaped installment numbers. */
function movieTitleNamesTarget (releaseTitle, target) {
  if (String(target?.format || '').toUpperCase() !== 'MOVIE') return false
  const line = String(releaseTitle || '')
  const key = foldAlnum(line)
  if (qualifiedMovieAliases(target).some(({ alias, head, subtitle }) =>
    key.includes(foldAlnum(alias)) ||
    (subtitle.length >= 6 && /\b(?:movies?|films?|gekijou(?:ban)?)\b|劇場版/i.test(line) &&
      key.includes(head) && key.includes(subtitle)))) return true
  // R238-2c: A `DAY K` MOVIE (`<Head>: <Sub> DAY K`, ALTERNATIVE `DAY K2` MOVIE) named by `<Head> - <Sub> - 0K`
  // literally states the film's own `>= 12`-alnum subtitle (not the bare parent series).
  const targetId = Number(target?.anilistId)
  const rels = Array.isArray(target?.relatedTitles) ? target.relatedTitles : []
  const altMovies = rels.filter((r) => Number(r?.id) !== targetId && r?.relationType === 'ALTERNATIVE' && String(r?.format || '').toUpperCase() === 'MOVIE' && Number(r?.episodes) === 1)
  if (altMovies.length) {
    const aliases = [target?.title, target?.english, target?.displayTitle, ...(target?.titles || []), ...(target?.rawSearchTitles || [])]
    for (const lt of aliases) {
      const dm = /^([^:：]+?)\s*[:：]\s*(.+?)\s+day\s*0*([1-9])\s*$/i.exec(String(lt || '').trim())
      if (!dm) continue
      const hFk = foldAlnum(dm[1]), sFk = foldAlnum(dm[2])
      if (hFk.length >= 6 && sFk.length >= 12 && key.includes(hFk) && key.includes(sFk)) return true
    }
  }
  return false
}

function isEpisodicMovieParentOnly (releaseTitle, parsed, target) {
  if (String(target?.format || '').toUpperCase() !== 'MOVIE') return false
  const line = String(releaseTitle || '')
  if (/\b(?:movies?|films?|gekijou(?:ban)?)\b|劇場版/i.test(line)) return false
  if (!/(?:\bS\d{1,2}E\d{1,3}\b|\bE(?:P(?:ISODE)?)?\.?\s*0*\d{1,3}\b|\s[-–—]\s*0*\d{1,3}(?:v\d+)?\b|\b0*\d{1,3}\s*[-–~]\s*0*\d{1,3}\b|\b(?:seasons?|cours?)\s*0*\d{1,2}\b|\bS\d{1,2}\s*[+&]\s*S\d{1,2}\b)/i.test(line)) return false
  const parsedHead = foldAlnum(parsed?.animeTitle || '')
  if (parsedHead.length < 8) return false
  const qualified = qualifiedMovieAliases(target)
  // If the row states the film's own qualified title, its episode-shaped numbering could be
  // a movie installment or an indexer's encoding. Let the file verifier adjudicate it.
  if (movieTitleNamesTarget(line, target)) return false
  return qualified.some(({ head }) => head === parsedHead)
}

/**
 * OVA/ONA/OAD / Bonus Stage lines must not satisfy a TV episode grab.
 * Anitomy often parses "OVA1" / "OVA 01" as episodeNumber 1.
 *
 * Resolution tags like "(ONA 1280x720)" are format+height, not "ONA episode 1280".
 * @param {string} title
 */
function isOvaOrSpecialReleaseTitle (title) {
  // Underscore-era names (`[G]_Show_OVA_-_01_[DVD]`) spell every space as `_`, which is a
  // word character to `\b` — read as written, no marker below could ever match them.
  const t = String(title || '').replace(/_/g, ' ')
  if (/\bBonus\s+Stage\b/i.test(t)) return true
  if (/\b(?:OVA|ONA|OAD)\s*-?\s*\d{1,2}\b/i.test(t)) return true
  if (/\b(?:OVA|ONA|OAD)\d{1,2}\b/i.test(t)) return true
  if (/\bS\d{1,2}\s*-\s*OVA\d*/i.test(t)) return true
  if (/\bSpecials?\s*-?\s*\d{1,2}\b/i.test(t)) return true
  return false
}

/**
 * Formats for which the guard above is backwards.
 *
 * It is written for a *TV episode grab*, where an `OVA1` line is a bonus disc pretending to
 * be episode 1. An OVA / ONA / OAD / SPECIAL entry is the opposite case: the marker on the
 * line is the entry's own product class, and for a fair number of them the marked line is
 * the only release that exists. `Toki-iro Kaima OVA 01-04 END` against the four-episode
 * `Toki-iro Kaima` OVA cleared `resolveReleaseToTarget` and then died here — as did
 * `Yumemakura Baku Twilight Gekijou OVA 01-04` and `Private eye dol OVA 01-03`, confirmed
 * live by `--probe-ids`.
 *
 * Narrowing is additive by construction: TV, TV_SHORT, MOVIE and a target with no format at
 * all keep the guard exactly as it was, so nothing that passes today can start failing.
 * What stops a non-TV entry taking some other work's OVA is the title gate, upstream.
 */
const MARKER_IS_TARGET_IDENTITY_RE = /^(?:OVA|ONA|OAD|OAV|SPECIAL)$/i

/**
 * The release group this target should prefer, resolved in three steps.
 *
 * 1. **A group already on the target** — a run-level lock, e.g. a multi-episode download
 *    holding to whatever its first episode settled on. More specific than anything stored.
 * 2. **The mission's own configured group.** These stay separate: `preferredGroup` is what
 *    the user browses with in the modal (including anything typed into "Fix the search"),
 *    `autoGrabGroup` is what they pinned for unattended runs. A group chosen for one job
 *    should not silently redefine the other.
 * 3. **The shared last-used group.** Deliberately *not* per mission. Whichever way a release
 *    was actually taken — clicked in the modal or grabbed overnight — that is the group this
 *    show is now being watched in, and both should follow it. Splitting this was the wrong
 *    cut: it let the two halves drift onto different groups for the same season, which is
 *    exactly the mismatch the preference exists to prevent.
 *
 * The scope has to be stated rather than inferred: `acceptCandidate` and `groupLadder` are
 * both reached from the unattended path *and* the modal, so neither the call site nor the
 * settings object can say which configured preference applies — only the target knows.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {string}
 */
/**
 * The two group signals, kept apart so ranking can order them.
 *
 * `configuredGroup` below collapses them into one answer, which is right when the question
 * is "may this be downloaded?" but wrong when ranking: a group the user *took* and a group
 * they *pinned once* are different strengths of evidence, and the comparator now places
 * SeaDex between them.
 *
 * - `lastPlayedGroup` — what this show is actually being watched in. The run-level lock wins
 *   over the stored value: a multi-episode download that settled on a group is the most
 *   current statement of what this season is.
 * - `preferredGroup` — the pinned per-mission setting, which may be years stale.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {{ lastPlayedGroup: string, preferredGroup: string, lastPlayedLine?: import('./releaseLine.js').ReleaseLine }}
 */
export function groupPreferencesFor (target, settings) {
  const per = settings?.perShow?.[target?.anilistId]
  const scoped = String((target?.groupScope === 'autograb' ? per?.autoGrabGroup : per?.preferredGroup) || '').trim()
  // `workQueue` hands the pinned per-show group down as `target.preferredGroup` when no run lock is set
  // (`opts.preferredGroup || perShow.autoGrabGroup`). That value is the pin, a standing wish ranked below SeaDex, never the
  // last-played group: only a run lock naming another group is one.
  const onTarget = String(target?.preferredGroup || '').trim()
  const runLock = onTarget && foldGroupFamily(onTarget) !== foldGroupFamily(scoped) ? onTarget : ''
  const record = lastGroupFor(target?.anilistId)
  const learned = String(record?.group || '').trim()
  const lastPlayedGroup = runLock || learned
  // The rest of the line that group was last taken in (`releaseLine.js`), when the record is of that group: a run lock naming
  // another group has no line of its own yet.
  const lastPlayedLine = record && lastPlayedGroup && foldGroupFamily(learned) === foldGroupFamily(lastPlayedGroup) &&
    (record.resolution || Number(record.bytesPerEpisode) > 0)
    ? { resolution: record.resolution || null, bytesPerEpisode: Number(record.bytesPerEpisode) || null }
    : null
  return {
    lastPlayedGroup,
    preferredGroup: scoped,
    ...(lastPlayedLine ? { lastPlayedLine } : {})
  }
}

export function configuredGroup (target, settings) {
  const onTarget = String(target?.preferredGroup || '').trim()
  if (onTarget) return onTarget
  const per = settings?.perShow?.[target?.anilistId]
  const scoped = target?.groupScope === 'autograb' ? per?.autoGrabGroup : per?.preferredGroup
  const pinned = String(scoped || '').trim()
  if (pinned) return pinned
  return String(lastGroupFor(target?.anilistId)?.group || '').trim()
}

/**
 * Whether this grab may accept untrusted torrents.
 *
 * Trust is a rule about every *automatic* download, airing or finished (owner 2026-11-05:
 * "apply that to every auto-downloaded show even that ended airing / the trust setting"):
 * nobody is watching the pick, so the user's "Untrusted Downloads" setting decides. A
 * finished show follows it as an airing one does — by default ('last') an untrusted release
 * is still taken, only after every trusted one.
 *
 * - Context-menu / library "download" actions are user-initiated (`userInitiated`): the
 *   person asked for one episode, so untrusted rows are allowed — finished catalogues
 *   rarely still carry Nyaa badges, and even an airing show may only have an untrusted
 *   encode worth taking. Size preference (`autoGrabSize`) still steers those picks.
 *
 * Per-show `allowUntrusted` and global `allowUntrustedDownloads` override for AutoGrab.
 * What counts as trusted is `listedTrust.js`.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {boolean}
 */
export function allowsUntrustedDownloads (target, settings) {
  return untrustedPolicy(target, settings) === 'allow'
}

/**
 * How AutoGrab treats an untrusted release for this target: `'allow'` ranks it with the rest, `'last'` (the default for
 * every automatic download, airing or finished) takes it only after every trusted release, as the oversized tier is taken after the
 * in-band one, and `'never'` refuses it (`untrustedDownloads: 'never'`, or a show's own `allowUntrusted: false`).
 * Untrusted only changes the order: every identity, safety, existence and private-tracker check applies as to any row.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {'allow' | 'last' | 'never'}
 */
export function untrustedPolicy (target, settings) {
  const per = settings.perShow?.[target.anilistId]
  if (per && typeof per.allowUntrusted === 'boolean') return per.allowUntrusted ? 'allow' : 'never'
  if (!!settings.allowUntrustedDownloads || settings.untrustedDownloads === 'allow') return 'allow'
  // User asked for this download by hand (poster menu, library click, Grab next).
  if (target.userInitiated) return 'allow'
  // Every automatic download follows the setting, a finished show (`airing === false`) included (owner 2026-11-05).
  return settings.untrustedDownloads === 'never' ? 'never' : 'last'
}

/**
 * Pure AutoGrab accept/reject filters.
 * @param {import('./types.js').NyaaItem} item
 * @param {{ animeTitle?: string, episodeNumber?: string|number, releaseGroup?: string, videoResolution?: string }} parsed
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{ seenHash?: boolean, claimedEpisode?: boolean, episodeResolved?: boolean }} [ledgerFlags]
 *   `episodeResolved` states that `parsed.episodeNumber` came out of
 *   `resolveReleaseToTarget` — see the note on the episode gate below.
 * @returns {{ ok: true } | { ok: false, reason: import('./types.js').SkipReason }}
 */
export function acceptCandidate (item, parsed, target, settings, ledgerFlags = {}) {
  if (target.enabled === false) return { ok: false, reason: 'disabled' }

  const releaseTitle = item?.title || item?.name || ''
  if (isEpisodicMovieParentOnly(releaseTitle, parsed, target)) {
    return { ok: false, reason: 'wrong_episode' }
  }
  // Same marker words whether the row spells its spaces as spaces or as underscores — but
  // the film-word exception is read in the spelling the OVA marker was found in. A spaced
  // `OVA` row is answered by a spaced `Movie`/`Film`, never by an underscore-glued tag
  // (`[BD Film_Grain]`, `[Movie_Subs]`), so reading `_` as a space never lets a row past
  // this veto that the raw spelling refused.
  const extraMarkerTitle = /\b(?:OAV|OVA|OAD)\b/i.test(releaseTitle)
    ? releaseTitle
    : String(releaseTitle).replace(/_/g, ' ')
  // R238-1d: Comma-enumerated `(Complete)` franchise collection `(OVA, ..., <Arc>)` naming a multi-part MOVIE's own
  // `>= 10`-alnum arc (`Tamayura: Sotsugyou Shashin Part 4`) is not a bare OVA release; let file verification decide.
  const completeArcCollection = String(target?.format || '').toUpperCase() === 'MOVIE' &&
    /\bcomplete\b/i.test(extraMarkerTitle) && /\([^()]*,[^()]*\)/.test(extraMarkerTitle) && (() => {
      const parenItems = [...extraMarkerTitle.matchAll(/\(([^()]*,[^()]*)\)/g)]
        .flatMap((pm) => pm[1].split(',').map((seg) => foldAlnum(seg.trim())).filter(Boolean))
      if (parenItems.length < 2) return false
      const fullFold = foldAlnum(extraMarkerTitle)
      const aliases = [target?.title, target?.english, target?.displayTitle, ...(target?.titles || []), ...(target?.rawSearchTitles || [])]
      return aliases.some((lt) => {
        const m = /^(.+?)\s*[:：]\s*(.+?)\s+(?:Part\s+)?([1-9])(?:\s*[-–—:]\s*.*|$)/i.exec(String(lt || '').trim())
        if (!m) return false
        const hFk = foldAlnum(m[1]), aFk = foldAlnum(m[2])
        return hFk.length >= 6 && aFk.length >= 10 && fullFold.includes(hFk) && parenItems.includes(aFk)
      })
    })()
  // R535-2: Standalone 1-ep MOVIE with zero OVA relations casually tagged `OVA` (`Genbanojou OVA sub [MovingLines][Ceyda] [720p] v2.mkv`)
  // whose cleaned stem literally equals its unique `>=8`-alnum own title (disjoint from all related works and competing aliasOwners).
  const exactTitleMovieOvaTag = String(target?.format || '').toUpperCase() === 'MOVIE' &&
    Number(target?.episodes) === 1 &&
    !(Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).some((r) => String(r?.format || '').toUpperCase() === 'OVA') &&
    /\b(?:OAV|OVA|OAD)\b/i.test(extraMarkerTitle) && (() => {
      const tid = Number(target?.anilistId)
      const cf = foldAlnum(
        String(releaseTitle || '').normalize('NFKC')
          .replace(/\.[^.\s/\\]{2,4}$/, '')
          .replace(/_/g, ' ')
          .replace(/^(?:\s*\[[^\]]*\])+\s*/, '')
          .replace(/\s*(?:\[[^\]]*\]|\([^)]*\))\s*/g, ' ')
          .replace(/\bv\d+\b/gi, ' ')
          .replace(/\b(?:ova|oad|oav|sub|dub|raw|softsub|hardsub|eng|jpn|bd|dvd|web|hd)\b/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
      if (cf.length < 8) return false
      const rivalFolds = [
        ...(Array.isArray(target?.relatedTitles) ? target.relatedTitles : []).flatMap((r) => (r?.titles || []).map(foldAlnum)),
        ...(target?.aliasOwners || []).filter((o) => Number(o?.id) !== tid).flatMap((o) => [o?.title, ...(o?.titles || [])].map(foldAlnum))
      ].filter((f) => f && f.length >= 6)
      const aliases = [target?.title, target?.english, target?.displayTitle, ...(target?.titles || []), ...(target?.rawSearchTitles || [])]
      return aliases.some((t) => {
        const f = foldAlnum(t)
        return f.length >= 8 && f === cf && !rivalFolds.some((rf) => rf === f)
      })
    })()
  if (String(target?.format || '').toUpperCase() === 'MOVIE' &&
      !completeArcCollection &&
      !exactTitleMovieOvaTag &&
      /\b(?:OAV|OVA|OAD)\b/i.test(extraMarkerTitle) &&
      !/\b(?:movies?|films?)\b/i.test(extraMarkerTitle) &&
      ![...(target?.titles || []), ...(target?.rawSearchTitles || []), target?.title]
        .some(alias => /\b(?:OAV|OVA|OAD)\b/i.test(String(alias || '')))) {
    // A bare extra-work label cannot satisfy a film target. Reject it before
    // torrent metadata fetches consume the bounded delivery-attempt budget.
    return { ok: false, reason: 'wrong_episode' }
  }

  // R696-1: 1-ep MOVIE with a related OVA (`ovaEps >= 1`) released inside a bundled
  // `<OwnTitle> OVA 01-<ovaEps> + Movie` pack is not a bare OVA release; let manifest proof select the Movie file.
  const movieWithRelatedOvaSpanPlusMovie = String(target?.format || '').toUpperCase() === 'MOVIE' &&
    Number(target?.episodes) === 1 &&
    /\bOVA\s*0*1\s*[-–—~]\s*0*(\d{1,3})\s*(?:\+|＋|&)\s*(?:movie|film|劇場版)\b/i.test(extraMarkerTitle) && (() => {
      const om = /\bOVA\s*0*1\s*[-–—~]\s*0*(\d{1,3})\s*(?:\+|＋|&)\s*(?:movie|film|劇場版)\b/i.exec(extraMarkerTitle)
      const ovaEps = om ? Number(om[1]) : 0
      return ovaEps >= 1 && (Array.isArray(target?.relatedTitles) ? target.relatedTitles : [])
        .some((r) => String(r?.format || '').toUpperCase() === 'OVA' && Number(r?.episodes) === ovaEps)
    })()
  // TV episode grabs: OVA1 / Bonus Stage must not count as ep 01 — but only when the target
  // is something an OVA line could be lying about. See MARKER_IS_TARGET_IDENTITY_RE.
  if (
    !exactTitleMovieOvaTag &&
    !movieWithRelatedOvaSpanPlusMovie &&
    !MARKER_IS_TARGET_IDENTITY_RE.test(String(target?.format || '')) &&
    isOvaOrSpecialReleaseTitle(target?.format === 'TV'
      ? maskLiteralTargetTitles(item?.title || item?.name || '', target)
      : item?.title || item?.name || '')
  ) {
    return { ok: false, reason: 'wrong_episode' }
  }

  // The shape check applies either way: a resolver branch can hand back 0 for a target with
  // no usable episode number, and nothing downstream would catch it.
  const ep = Number(parsed?.episodeNumber)
  if (!Number.isFinite(ep) || ep < 1) return { ok: false, reason: 'wrong_episode' }

  // Membership is only asked of callers that have not already resolved the episode.
  //
  // `resolveReleaseToTarget` decides which episode a release is and rewrites
  // `episodeNumber` to the target's *seasonal* number. Re-testing that against
  // `allowedSearchEpisodes` is not a second opinion, it is a contradiction: under the
  // per-show `absolute` and `offset` numbering overrides the allowed set holds the
  // converted number alone — `nextEpisode: 3, absoluteEpisode: 27, numbering: 'absolute'`
  // yields `[27]`, and `offset: 12` yields `[15]` — so seasonal 3 is not in it. Every
  // release the resolver accepted was then thrown out here with `wrong_episode`, which
  // meant those two settings could download nothing at all.
  if (!ledgerFlags.episodeResolved && !allowedSearchEpisodes(target).includes(ep)) {
    return { ok: false, reason: 'wrong_episode' }
  }

  // Preferred groups are soft (ranked via preferenceRank); blacklist stays hard.
  // Per-show preferredGroup overrides blacklist for that show.
  const group = String(parsed?.releaseGroup || '').trim()
  const preferred = configuredGroup(target, settings)
  const blacklisted = (settings.blacklistGroups || []).map((g) => String(g || '').trim().toLowerCase()).filter(Boolean)
  const preferredLc = preferred ? String(preferred).toLowerCase() : ''
  if (group && blacklisted.includes(group.toLowerCase()) && group.toLowerCase() !== preferredLc) {
    return { ok: false, reason: 'blacklisted_group' }
  }

  if (!settings.allowRemake && item.remake) return { ok: false, reason: 'remake' }

  // NZB / Usenet hits are not Nyaa-trusted flags — skip this gate for them. Trusted: the tracker's flag on the uploader, or a
  // group the user trusts by its name (listedTrust.js); the safety checks run either way.
  // An untrusted row under the 'last' policy passes, marked so the picker ranks it after every trusted one.
  const untrusted = item.kind !== 'nzb' && !isTrusted(item, parsed, trustedGroupsOf(settings))
  const trustPolicy = untrusted ? untrustedPolicy(target, settings) : 'allow'
  if (trustPolicy === 'never') {
    return { ok: false, reason: 'not_trusted' }
  }

  const wantRes = target.resolution || settings.resolution
  if (wantRes && !matchesPreferredResolution(item.title, parsed, wantRes)) {
    return { ok: false, reason: 'wrong_resolution' }
  }

  if (ledgerFlags.seenHash || ledgerFlags.claimedEpisode) {
    return { ok: false, reason: 'duplicate' }
  }

  return trustPolicy === 'last' ? { ok: true, untrustedLast: true } : { ok: true }
}

/**
 * Relax group and resolution from hard filters into ranking inputs.
 *
 * `acceptCandidate` treats a configured group or resolution as a hard slot, which is right
 * when it is asked "may this be downloaded?" but wrong when the caller is going to *rank*
 * everything acceptable and let the comparator weigh preference against quality. Both the
 * picker and the modal judge therefore hand it a relaxed pair. Blacklist, remake, trust and
 * episode stay hard in both.
 *
 * One helper because there were four literals — twice in `pick.js`, once in `modalJudge.js`
 * under the *opposite* name (`hardSettings`, zeroing exactly the same two fields), and each
 * free to drift from the others.
 *
 * Note the relaxation is not total: `configuredGroup` still falls through to the stored and
 * last-used group, so the blacklist exemption resolves even here. That is deliberate — a
 * group the user pinned should keep its exemption regardless of how the caller is asking.
 *
 * @template {object} S
 * @param {S} settings
 * @returns {S}
 */
export function rankingSettings (settings) {
  return { ...settings, groups: [], resolution: '' }
}

/**
 * @template {object} T
 * @param {T} target
 * @returns {T}
 */
export function rankingTarget (target) {
  return { ...target, preferredGroup: undefined, resolution: '' }
}

/**
 * Preferred fansub set — membership only (order does not affect ranking).
 * Per-show preferredGroup is included when set. Empty → `[null]` (any group equal).
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {(string | null)[]}
 */
export function groupLadder (target, settings) {
  const preferred = configuredGroup(target, settings)
  const blocked = new Set((settings.blacklistGroups || []).map((g) => String(g || '').trim().toLowerCase()).filter(Boolean))
  const fromSettings = (settings.groups || [])
    .map((g) => String(g || '').trim())
    .filter(Boolean)
    .filter((g) => !blocked.has(g.toLowerCase()))
  if (preferred) {
    const pref = String(preferred).trim()
    const rest = fromSettings.filter((g) => g.toLowerCase() !== pref.toLowerCase())
    // Per-show preferred listed first for search hints only — ranking treats all as equal
    return [pref, ...rest]
  }
  if (!fromSettings.length) return [null]
  return fromSettings
}


/**
 * The ladder as an ordered list of rungs, most-wanted first.
 *
 * Two sources, in this order:
 *
 * 1. **The group this show is actually being watched in** — `configuredGroup`, i.e. a
 *    run-level lock, else the pinned per-mission group, else the last one taken. It leads
 *    regardless of where it sits in the configured list, and even when it is not in the list
 *    at all: a user who took `Erai-raws` for episode 6 has said something more specific about
 *    *this show* than the global list says about all shows.
 * 2. **The configured list**, in the order the user wrote it.
 *
 * Blacklisted groups are dropped — a rung the blacklist would refuse anyway is a rung that
 * can only stall the ladder. `configuredGroup` is exempt from that, matching
 * `acceptCandidate`: a group pinned for this show keeps its exemption here too.
 *
 * Comparison is on the folded form throughout, so `Erai-raws` written in the settings list
 * and `erai-raws` parsed off a release are one rung, not two.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @returns {string[]}
 */
export function groupLadderRungs (target, settings) {
  const preferred = configuredGroup(target, settings)
  const blocked = new Set(
    (settings?.blacklistGroups || []).map((g) => foldGroup(g)).filter(Boolean)
  )
  /** @type {string[]} */
  const rungs = []
  const seen = new Set()
  const push = (name, exempt = false) => {
    const value = String(name || '').trim()
    const folded = foldGroup(value)
    if (!folded) return
    // Collapse HorribleSubs into SubsPlease so ladder mode does not open a second rung for
    // the same simulcast niche when both names appear in settings.
    const family = foldGroupFamily(value)
    if (seen.has(family)) return
    if (!exempt && blocked.has(folded)) return
    seen.add(family)
    rungs.push(value)
  }
  push(preferred, true)
  for (const g of settings?.groups || []) push(g)
  return rungs
}

/**
 * Which groups an unattended grab may commit to right now, and when that widens.
 *
 * The ladder opens one rung per `groupLadderStepMins` **after the episode aired**, so the
 * first rung has the episode to itself for a while and later rungs join only once the group
 * ahead of them has visibly failed to deliver. Anchoring on broadcast rather than on the
 * sweep is what makes the delay mean what it says: a sweep-relative clock would restart the
 * ladder every poll, and a user opening the app a day late would get every rung at once.
 *
 * `gated` means the ladder is restricting at all, and it stays true once every rung is open:
 * a fully-open ladder still admits only the groups *on* it. That is the difference between
 * the two modes — `equivalent` demotes an unlisted group, `ladder` refuses it — and it is
 * what "wait for it indefinitely" has to mean, since a ladder that eventually admitted
 * everyone would just be a delay before falling back.
 *
 * Outside `ladder` mode the configured list keeps its historical meaning as an unordered
 * membership set and preference stays a ranking matter — but the group this show was last
 * played in (`groupPreferencesFor`: a run-level lock, else the learned group) is still a gate,
 * a one-rung ladder of its own. The owner's rule is "last played group first; if it is absent,
 * wait and ask", never a silent fall back to whichever group happens to be there. A pinned
 * per-show group is admitted beside it, but without a play behind it stays a ranking preference.
 *
 * The gate does not apply at all when there is nothing to wait for: no last-played group in
 * `equivalent` mode, or an empty ladder in `ladder` mode (no configured groups and nothing
 * learned). Refusing everything there would be a lock the user never asked for.
 *
 * A third case opens every rung at once but keeps the restriction: `airedAt` unknown.
 * AniList carries schedule nodes only for releasing shows and prunes old ones, so a missing
 * timestamp is common and says nothing about age. Reading it as "aired just now" would pin
 * such a show to rung 1 *forever* — the escalation could never run — so with no clock to
 * escalate against, the whole ladder is available immediately.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {number} [now]
 * @returns {{ gated: boolean, groups: string[], rungs: string[], openRungs: number, nextStepAt: number | null }}
 */
export function groupLadderAt (target, settings, now = Date.now()) {
  const rungs = groupLadderRungs(target, settings)
  const unrestricted = { gated: false, groups: rungs, rungs, openRungs: rungs.length, nextStepAt: null }
  // The modal is someone choosing by hand; the lock is about what runs without them.
  if (target?.groupScope !== 'autograb') return unrestricted
  if (settings?.groupPriority !== 'ladder') {
    const { lastPlayedGroup, preferredGroup } = groupPreferencesFor(target, settings)
    if (!lastPlayedGroup) return unrestricted
    // A group pinned for this show is admitted beside it: the pin is how a user moves a show to
    // another group, and a gate on the learned group alone would make that pin unreachable.
    const groups = [lastPlayedGroup]
    if (preferredGroup && foldGroupFamily(preferredGroup) !== foldGroupFamily(lastPlayedGroup)) groups.push(preferredGroup)
    return { gated: true, groups, rungs: groups, openRungs: groups.length, nextStepAt: null }
  }
  if (!rungs.length) return unrestricted

  const airedAt = Number(target?.airedAt)
  const hasClock = Number.isFinite(airedAt) && airedAt > 0
  const stepMs = Math.max(1, Number(settings?.groupLadderStepMins) || 0) * 60 * 1000
  const openRungs = hasClock
    ? Math.min(rungs.length, Math.floor(Math.max(0, now - airedAt) / stepMs) + 1)
    : rungs.length
  return {
    gated: true,
    groups: rungs.slice(0, openRungs),
    rungs,
    openRungs,
    nextStepAt: openRungs < rungs.length ? airedAt + openRungs * stepMs : null
  }
}

/**
 * @param {string} group
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {number} [now]
 * @returns {boolean}
 */
export function groupAdmissibleNow (group, target, settings, now = Date.now()) {
  const state = groupLadderAt(target, settings, now)
  if (!state.gated) return true
  const folded = foldGroup(group)
  // A release whose group did not parse cannot be shown to be on an open rung. While the
  // ladder is still closing off later rungs that is a refusal, not a pass — the whole point
  // of the gate is that an unidentified release is not the one being waited for.
  if (!folded) return false
  return state.groups.some((g) => foldGroupFamily(g) === foldGroupFamily(folded))
}

/**
 * Why an episode is being held, in the shape `GrabEvent.detail` carries.
 *
 * The hold has to be legible or it is indistinguishable from a broken search: waiting
 * indefinitely for one group means a show can sit still for days, and "nothing happened"
 * with no stated cause is the failure mode the user was warned about when they chose to
 * wait rather than fall back.
 *
 * `heldUntil` is when the hold stops being "the group is late" and becomes a decision for the
 * pending-decisions banner: 24 hours after the episode aired (`DECISION_DELAY_MS`), or the
 * next ladder step if that is later — the app is still widening the search until then. A fully
 * open ladder used to state no end at all, and the banner read that as held forever, so an
 * episode whose group never came was never put to the user. With no airing clock there is no
 * stated end, and the banner's own clock (the first attempt) decides.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {number} [now]
 * @returns {{ message: string, waitingFor: string, heldUntil?: number }}
 */
export function heldForGroupDetail (target, settings, now = Date.now()) {
  const state = groupLadderAt(target, settings, now)
  const waitingFor = state.groups.join(', ')
  const next = state.rungs[state.openRungs]
  const message = next
    ? `Waiting for ${waitingFor} — ${next} joins the search if nothing has arrived by then.`
    : settings?.groupPriority === 'ladder'
      ? `Waiting for ${waitingFor}.`
      : `Waiting for ${waitingFor}, the group this show was last played in.`
  const airedAt = Number(target?.airedAt)
  const decisionAt = Number.isFinite(airedAt) && airedAt > 0 ? airedAt + DECISION_DELAY_MS : 0
  const heldUntil = Math.max(Number(state.nextStepAt) || 0, decisionAt)
  return heldUntil ? { message, waitingFor, heldUntil } : { message, waitingFor }
}

/**
 * @param {Date | number} [now]
 * @param {{ start: string, end: string } | null | undefined} quietHours
 * @returns {boolean}
 */
export function inQuietHours (now = Date.now(), quietHours) {
  if (!quietHours?.start || !quietHours?.end) return false
  const d = new Date(now)
  const cur = d.getHours() * 60 + d.getMinutes()
  const [sh, sm] = quietHours.start.split(':').map(Number)
  const [eh, em] = quietHours.end.split(':').map(Number)
  if (![sh, sm, eh, em].every(Number.isFinite)) return false
  const start = sh * 60 + sm
  const end = eh * 60 + em
  if (start === end) return false
  if (start < end) return cur >= start && cur < end
  // overnight e.g. 22:00–06:00 wraps
  return cur >= start || cur < end
}
