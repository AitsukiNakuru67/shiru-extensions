/**
 * NSFW mode classification + host eligibility for Hayase-style cascade.
 */

/**
 * @typedef {'sfw' | 'adult' | 'hentai'} NsfwMode
 */

/**
 * @typedef {'seadex' | 'animetosho' | 'nyaa' | 'sukebei' | 'dmhy' | 'mikan' | 'amenzb' | 'aninzb' | 'newznab'} HostId
 */

/**
 * @param {{ isAdult?: boolean, genres?: string[] } | null | undefined} media
 * @param {{ adult?: 'none' | 'adult' | 'hentai' }} settings
 * @returns {NsfwMode | null} null = drop from AutoGrab (adult blocked)
 */
export function classifyNsfwMode (media, settings) {
  const adultPref = settings?.adult || 'none'
  const isAdult = !!(media?.isAdult)
  const genres = (media?.genres || []).map((g) => String(g || '').toLowerCase())
  const isHentai = genres.includes('hentai')

  if (!isAdult && !isHentai) return 'sfw'
  if (adultPref === 'none') return null
  if (isHentai) {
    if (adultPref !== 'hentai') return null
    return 'hentai'
  }
  // Adult (non-hentai) media — allowed when adult or hentai pref
  return 'adult'
}

/**
 * @param {{
 *   nsfwMode: NsfwMode,
 *   anilistId?: number | null,
 *   anidbAid?: number | null,
 *   anidbEid?: number | null,
 *   usenetOn?: boolean,
 *   amenzbKey?: string,
 *   aninzbOn?: boolean,
 *   newznabIndexers?: number,
 *   dmhyOn?: boolean,
 *   mikanOn?: boolean
 * }} opts
 * @returns {{ hosts: HostId[], skipped: Array<{ host: HostId, reason: string }> }}
 */
export function hostsFor (opts) {
  const {
    nsfwMode,
    anilistId,
    anidbAid,
    anidbEid,
    usenetOn = false,
    amenzbKey = '',
    aninzbOn = true,
    newznabIndexers = 0,
    dmhyOn = false,
    mikanOn = false
  } = opts

  /** @type {HostId[]} */
  const hosts = []
  /** @type {Array<{ host: HostId, reason: string }>} */
  const skipped = []

  const skip = (/** @type {HostId} */ host, reason) => { skipped.push({ host, reason }) }
  const add = (/** @type {HostId} */ host) => { hosts.push(host) }

  const sfw = nsfwMode === 'sfw'
  const hentai = nsfwMode === 'hentai'
  // `adult` (AniList isAdult, no Hentai genre — Redo of Healer / citrus-adjacent) lives on
  // Nyaa and the SFW ID hosts. Only genre-Hentai (`hentai`) is sukebei-scoped. Collapsing
  // both to sukebei left adult TV with zero Nyaa hits while euphoria-class OVAs still
  // needed sukebei — the classification already knew the difference; the matrix did not.
  const sukebeiOnly = hentai

  // SeaDex — SFW curated only; needs alID
  if (sukebeiOnly) skip('seadex', 'nsfw_skip')
  else if (!anilistId) skip('seadex', 'missing_alid')
  else add('seadex')

  // AT.xyz — SFW. Three addressing modes, any one of which is enough: the episode id for
  // per-episode releases, the anime id for batches (and for movies and specials, which
  // have no episode links at all), and a title search when the mapping has neither. The
  // reason key stays `missing_eid` because the cascade and client both branch on it.
  if (sukebeiOnly) skip('animetosho', 'nsfw_skip')
  else if (!anidbEid && !anidbAid && !anilistId) skip('animetosho', 'missing_eid')
  else add('animetosho')

  // The extended sources (Tokyo Toshokan, TsukiHime, Torrentio) are not asked: the owner dropped
  // them (2026-10-10). Anime Tosho NEW, SeaDex and nyaa cover what they carried.

  // Nyaa / Sukebei — tracker wave. Hentai → sukebei only; adult-non-hentai → nyaa
  // (same as SFW trackers). Optional: adult could escalate to sukebei on empty later.
  if (sukebeiOnly) {
    add('sukebei')
    skip('nyaa', 'nsfw_skip')
  } else {
    add('nyaa')
    skip('sukebei', sfw ? 'sfw_skip' : 'adult_nyaa_primary')
  }

  // dmhy (dmhyHost.js): a tracker beside Nyaa for the releases Nyaa never listed (owner 2026-11-11), asked where the client can
  // (`dmhyOn`: the release index's transport); not for genre-Hentai, whose copies live on Sukebei. A client without it records nothing,
  // so the app's runs list exactly the hosts they always did (as the Newznab host above).
  if (dmhyOn) {
    if (sukebeiOnly) skip('dmhy', 'nsfw_skip')
    else add('dmhy')
  }
  // Mikan (dmhyHost.js), the same way (`mikanOn`).
  if (mikanOn) {
    if (sukebeiOnly) skip('mikan', 'nsfw_skip')
    else add('mikan')
  }

  // Newznab. aniNZB is retired (it no longer answers, owner 2026-10-31; usenetIndexers.js): never scheduled, whatever the
  // saved `aninzb` toggle says.
  if (!usenetOn) {
    skip('amenzb', 'usenet_off')
    skip('aninzb', 'usenet_off')
  } else {
    if (amenzbKey) add('amenzb')
    else skip('amenzb', 'missing_api_key')
    skip('aninzb', aninzbOn ? 'retired' : 'disabled')
  }
  // The user's own Newznab indexers (usenetIndexers.js `userIndexers`): one host, asked only with Usenet on and one set up. Nothing is
  // recorded without one, so a run with none lists exactly the hosts it always did.
  if (usenetOn && newznabIndexers > 0) add('newznab')

  return { hosts, skipped }
}


/**
 * Display names for host ids. The ids are internal routing keys — showing `amenzb`
 * or `aninzb` in the UI leaks an implementation detail and reads like a typo. Anything
 * unlisted falls back to its id rather than being hidden, so a newly added host is
 * visibly unlabelled instead of silently invisible.
 * @type {Record<string, string>}
 */
export const HOST_LABELS = {
  seadex: 'SeaDex',
  animetosho: 'AnimeTosho',
  nyaa: 'Nyaa',
  sukebei: 'Sukebei',
  dmhy: 'dmhy',
  mikan: 'Mikan',
  amenzb: 'ameNZB',
  aninzb: 'aniNZB',
  newznab: 'Usenet indexers',
  // Not a searched host: the release index's rows join after the waves (cascadeSearch's `withReleaseIndexRows`); named in outages.
  releaseindex: 'Release index'
}

/** @param {string} host */
export function hostLabel (host) {
  return HOST_LABELS[String(host)] || String(host)
}

/**
 * @param {HostId[]} hosts
 * @param {'A' | 'C'} wave
 */
export function hostsInWave (hosts, wave) {
  /** @type {Record<'A' | 'C', HostId[]>} */
  const map = {
    // Primary ID hosts.
    A: ['seadex', 'animetosho', 'amenzb', 'aninzb', 'newznab'],
    C: ['nyaa', 'sukebei', 'dmhy', 'mikan']
  }
  const allow = new Set(map[wave])
  return hosts.filter((h) => allow.has(h))
}
