/**
 * What a release card in the modal says about its row: the group name, the ladder section, the size per episode, the seeder badge,
 * and the labels in their fixed order. TorrentCard.svelte (the app) and the web search's card (`web/`) both render this, so the
 * two cannot label a row differently (owner 2026-11-02: "shared code that the shiru app can use and the website can use").
 */
import { ladderSectionLabel, packEpisodeSize, releasePageUrl } from './modalView.js'
import { isFansubGroup } from './fansubTier.js'
import { seederTier } from './rankCandidates.js'
import { isWeakReleaseGroup } from '@/modules/anime/anitomyGroup.js'

/**
 * @param {any} result a modal row
 * @param {{ media?: any, episode?: number, type?: string, preferredHit?: boolean }} [ctx] `type`: the card type ('best',
 *   'default', 'error'); `preferredHit`: the row's group is the one pinned or last used (the card says so beside the name).
 */
export function releaseCardFacts (result, { media, episode, type = 'default', preferredHit = false } = {}) {
  const error = type === 'error'
  // The ladder section that placed this row (owner C10: "badges per section with colours").
  const sectionLabel = error ? '' : ladderSectionLabel(result?.ladderSection)
  const groupName = isWeakReleaseGroup(result?.parseObject?.release_group, result?.title || result?.parseObject?.file_name) ? '' : result?.parseObject?.release_group
  const seeds = result?.seeders == null ? null : (Number(result.seeders) || 0)
  return {
    sectionLabel,
    // Shown unless another chip already says it: the SeaDex chip, or Last used / Pinned.
    showSection: !!sectionLabel && result?.ladderSection !== 'seadex' && !(result?.ladderSection === 'recent' && preferredHit),
    groupName,
    // A group on the fansub list gets a "Fansub" chip (owner C10). Every other row says nothing: owner 2026-11-01 "do not display
    // not a fansub, display only fansub labels when present".
    isFansub: !error && !!groupName && isFansubGroup(groupName),
    // The release's own page (nyaa, Anime Tosho): what LINKS opens even when no mirror was found (owner C12).
    pageUrl: error ? '' : releasePageUrl(result),
    // A pack downloads only the wanted episode's files, so its size per episode is what it costs.
    packSize: error ? null : packEpisodeSize(result, { episode, format: media?.format, mediaEpisodes: media?.episodes }),
    seeds,
    seedInfo: seederTier(seeds),
    // An NZB has no swarm, so no seeder badge at all (owner 2026-11-01: "NZB wont have seeders so we do not need to display that").
    showSeeders: !error && result?.kind !== 'nzb' && !result?.usenetUnconfigured && (!result?.source?.managed || !result?.source?.name?.match(/completed/i)),
    // The term the section already says ("Blu-ray" in the disc section), left out of the terms.
    dropTerm: result?.ladderSection === 'disc' ? 'Blu-ray' : ''
  }
}

/**
 * The card's labels before its terms, in one fixed order (owner 2026-11-01: "places of badges predictable"): why the row is unsure,
 * Best, why it is placed here, Curated, Fansub, then warnings. A label that would repeat another is left out: the Curated chip says
 * what the ladder's "SeaDex" would, the "Fansub" section what the Fansub chip would. `judgeModalResults` never crowns a curated row
 * and `crownBestRelease` re-asserts it, so Best and the Curated chip never meet on one card.
 * `cls`: the chip's class (TorrentCard.svelte's palette).
 * @param {any} result @param {ReturnType<typeof releaseCardFacts>} facts
 * @param {{ type?: string, reason?: { badge: string, why?: string, cls?: string } | null, preferredHit?: boolean,
 *   groupPref?: { source?: string, episode?: number | null } | null }} [ctx] `preferredHit` / `groupPref`: the row's group is the
 *   one pinned in Fix the search (`source` 'override') or the one last used for the show (`effectivePreferredGroup`).
 * @returns {Array<{ text: string, cls: string, title?: string }>}
 */
export function releaseCardLabels (result, facts, { type = 'default', reason = null, preferredHit = false, groupPref = null, overSize = false } = {}) {
  const out = []
  if (reason?.badge) out.push({ text: reason.badge, cls: reason.cls || 'chip-warn', title: reason.why || undefined })
  if (type === 'best') out.push({ text: 'Best', cls: 'chip-good' })
  // The group taken last time for this show, or pinned in Fix the search: a quiet chip in the section's place (owner
  // 2026-11-03: the green "LAST USED" badge beside the group sat off centre and "looks kinda ugly").
  if (preferredHit) {
    out.push(groupPref?.source === 'override'
      ? { text: 'Pinned', cls: 'chip-neutral' }
      : { text: 'Last used', cls: 'chip-neutral', title: groupPref?.episode != null ? `Used for episode ${groupPref.episode}` : undefined })
  }
  if (facts.showSection) out.push({ text: facts.sectionLabel, cls: `section-${result.ladderSection}` })
  if (result?.seadex) out.push({ text: result.seadexBest ? 'Curated Best' : 'Curated Alt', cls: result.seadexBest ? 'seadex-badge seadex-badge-best' : 'seadex-badge', title: result.seadexBest ? 'SeaDex best' : 'SeaDex alt' })
  // A curated copy the automatic download skips for its size while a copy that fits exists (`overSize`: the caller reads sortEngine.js
  // `curatedOverSize`; owner R279 "Taken automatically when nothing else exists", R456: words a chat proposes and accepts, 17 Nov).
  if (result?.seadex && overSize) out.push({ text: 'Too big to auto-download', cls: 'chip-warn', title: 'Curated, but bigger than your download size setting: automatic downloads take a copy that fits.' })
  if (facts.isFansub && result?.ladderSection !== 'fansub') out.push({ text: 'Fansub', cls: 'kind-fansub' })
  // "Remake" is Nyaa's word for its uploader-declared flag: someone's re-encode of another group's release, never a remake of the
  // show. The field stays `remake`; every surface says re-encode.
  if (result?.remake) out.push({ text: 're-encode', cls: 'chip-warn' })
  // A BDMV / ISO / BD50 dump, archive, or legacy container: downloadable, but only playable in an external player.
  if (result?.externalPlayerOnly || result?.rawDisc) {
    const reason = result?.externalPlayerReason || (result?.rawDisc ? 'raw_disc' : null)
    const text = reason === 'archive' ? 'External player (archive)'
      : reason === 'legacy_container' ? 'External player only'
        : 'External player (raw disc)'
    out.push({
      text,
      cls: 'chip-warn',
      title: 'Downloadable, but requires an external player (e.g. MPV/VLC) to play'
    })
  }
  return out
}
