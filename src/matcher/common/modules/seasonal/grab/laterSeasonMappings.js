/**
 * A later season AniDB keeps in its first season's anime (open work 8.76 / 9.5, 2026-11-17): ani.zip has no record of its own
 * for it (`PriPara 2nd Season`, `PriPara 3rd Season`: AniDB's `PriPara` holds all 140 episodes), so its target carried no AniDB
 * episode and no air date, and the lookups that find the first season's downloads (`[Doki] PriPara - 59`) were never
 * made for it. Here the entry walks back through its serial prequels to the first record that holds more regular episodes than its
 * own AniList count, and reads its own key n at that record's key (the prequels' AniList counts + n): `PriPara 2nd Season` 21 is
 * `PriPara` 59 (38 + 21), `PriPara 3rd Season` 49 is `PriPara` 138 (38 + 51 + 49).
 *
 * Read only when the entry has no ani.zip record at all. Refused (null) where the walk is not one serial line (two serial prequels,
 * a prequel with no AniList count), where the record found is another entry's (its `anilist_id`), where it holds no more than its
 * own entry, and where it does not hold every episode AniList counts for this entry (the two counts disagree).
 */

/** How many PREQUEL links are walked back (the catalogue's own walk: src/catalog/later-entries.mjs PREQUEL_LINKS). */
export const LATER_SEASON_LINKS = 6

const SERIAL = new Set(['TV', 'TV_SHORT', 'ONA'])

/** The entry's one serial prequel ({ id, episodes }), or null (none, or more than one). */
export function serialPrequelOf (media) {
  const edges = (media?.relations?.edges || []).filter((edge) => edge?.relationType === 'PREQUEL' && edge?.node?.type !== 'MANGA' && SERIAL.has(edge?.node?.format))
  const node = edges.length === 1 ? edges[0].node : null
  return node?.id ? { id: Number(node.id), episodes: Number(node.episodes) } : null
}

/**
 * TVDB's season and slot are left out of a borrowed row (8.76: "season numbers stay out at first"): TVDB's seasons need not be the
 * AniList entries' (Dou Po Cangqiong: Nian Fan 4, Kiratto Pri Chan Season 2), so only AniDB's episode, its air date, its running number
 * and its titles are read.
 */
const TVDB_FIELDS = ['seasonNumber', 'episodeNumber', 'tvdbId', 'tvdbShowId']
const withoutSeasonSlot = (row) => Object.fromEntries(Object.entries(row).filter(([field]) => !TVDB_FIELDS.includes(field)))

const regularKeys = (episodes) => Object.keys(episodes || {}).filter((key) => /^\d+$/.test(key)).map(Number)

/** True when an entry's own ani.zip record holds a regular episode; an empty stub or a specials-only record holds none. */
export const hasOwnEpisodes = (mappings) => regularKeys(mappings?.episodes).length > 0

/**
 * The walk, reader-agnostic: yields each serial prequel's id and is sent back that prequel's ani.zip record (or a thrown read as
 * `undefined` with `failed`), so the async readers (the app's queue and modal) and the server's synchronous one share it.
 * @param {any} media @param {((id: number) => any) | undefined} resolveMedia
 */
function * laterSeasonWalk (media, resolveMedia) {
  // Only a serial entry continues its prequel's count: a SPECIAL, OVA or MOVIE behind a TV season is not its next episodes
  // (To LOVE-Ru Darkness 2nd Specials 1 would read the TV season's episode after the last; review-362).
  if (media?.format && !SERIAL.has(media.format)) return null
  let cur = media
  let offset = 0
  const seen = new Set([Number(media?.id)])
  for (let link = 0; link < LATER_SEASON_LINKS && cur; link++) {
    const pre = serialPrequelOf(cur)
    if (!pre || seen.has(pre.id) || !(pre.episodes > 0)) return null
    seen.add(pre.id)
    const { record, failed } = yield pre.id
    if (failed) return null
    if (record?.episodes && regularKeys(record.episodes).length) {
      const linked = record.mappings?.anilist_id
      if (linked != null && Number(linked) !== pre.id) return null
      const keys = regularKeys(record.episodes)
      const held = Math.max(...keys)
      if (!(held > pre.episodes)) return null
      offset += pre.episodes
      const own = Number(media?.episodes) > 0 ? Number(media.episodes) : held - offset
      if (!(own >= 1) || offset + own > held) return null
      /** @type {Record<string, any>} */
      const episodes = {}
      for (let n = 1; n <= own; n++) {
        const row = record.episodes[offset + n] || record.episodes[String(offset + n)]
        if (row) episodes[n] = withoutSeasonSlot(row)
      }
      if (!Object.keys(episodes).length) return null
      return { ...record, episodes, episodeCount: own, specialCount: 0, mappings: { ...record.mappings, anilist_id: Number(media.id), thetvdb_id: null }, laterSeasonOf: { anilistId: pre.id, offset } }
    }
    // No record of its own either (a second season behind a third): walk on through it.
    offset += pre.episodes
    cur = resolveMedia?.(pre.id) || null
  }
  return null
}

/**
 * The first season's ani.zip record renumbered to the later entry's own keys, or null.
 * @param {any} media the later entry (AniList media with `relations.edges`)
 * @param {{ aniMappings: (id: number) => Promise<any>, resolveMedia?: (id: number) => any }} readers
 * @returns {Promise<any | null>} `{ ...record, episodes: { 1..n }, episodeCount, specialCount: 0, mappings: { ...record.mappings, anilist_id: media.id }, laterSeasonOf: { anilistId, offset } }`
 */
export async function laterSeasonMappings (media, { aniMappings, resolveMedia }) {
  const walk = laterSeasonWalk(media, resolveMedia)
  let step = walk.next()
  while (!step.done) {
    let sent
    try {
      sent = { record: await aniMappings(step.value) }
    } catch {
      sent = { failed: true }
    }
    step = walk.next(sent)
  }
  return step.value ?? null
}

/** `laterSeasonMappings` with a synchronous reader (the server's offline identity, src/shiru/scripts/identity-offline.mjs). */
export function laterSeasonMappingsSync (media, { aniMappingsSync, resolveMedia }) {
  const walk = laterSeasonWalk(media, resolveMedia)
  let step = walk.next()
  while (!step.done) {
    let sent
    try {
      sent = { record: aniMappingsSync(step.value) }
    } catch {
      sent = { failed: true }
    }
    step = walk.next(sent)
  }
  return step.value ?? null
}
