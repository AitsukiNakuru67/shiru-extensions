/**
 * Who released a row, as a standing: known group, named group, or no name at all.
 *
 * The owner's rule (2026-10-30): a no-name release is never put first because it is smaller.
 * Standing beats size — last played > SeaDex > preferred group > known groups > no-name — and
 * the score's size points must never cross a step of it. Default weights let `sizeEfficiency`
 * (+42 at 0.5 GiB/ep) carry a 280 MiB unattributed row above Erai-raws and SubsPlease, which
 * is the exact promotion the rule forbids.
 *
 * Kept in its own module so the modal and AutoGrab's prelude read one definition: the modal
 * applies it above the score today, and `compareSortPrelude` is meant to call the same
 * function rather than restate it.
 *
 * "Known" is the named simulcast rippers, the owner's list, and every group whose record makes it
 * known (`knownGroupEvidence.js`: SeaDex, Nyaa-trusted, a track record, a Blu-ray encoder; re-encode
 * groups included). A fansub (`isFansubGroup`, refreshed at startup) is not "known": owner
 * 2026-11-03, "treat fansubs as not known groups but just that fansubs they have their own category
 * anyway". Its category is Fansub (the Fansub label, section slots and score row), whatever list
 * also names it, and it stands level with known. A group outside all of them is still a *name* — a
 * person or crew who stands behind the upload — and ranks above a release with none.
 *
 * Plain-Node loadable: `fansubTier.js` and this file import nothing that touches the app.
 */
import { isFansubGroup } from './fansubTier.js'
import { isEvidenceKnownGroup } from './knownGroupEvidence.js'

/**
 * Named simulcast rippers, folded as `foldGroupName` folds: known for the standing. They once
 * held named slots in the modal's ripper section; that section now picks by role from the pool
 * (`arrangeLadder`, variety.js, owner 2026-11-02), so these names decide only the standing.
 */
export const GUARANTEED_RIPPERS = Object.freeze(['erairaws'])

/** The rippers' successor pairs (SubsPlease after HorribleSubs, ASW beside EMBER), known like the above. */
export const RIPPER_ALTERNATES = Object.freeze([
  Object.freeze(['subsplease', 'horriblesubs']),
  Object.freeze(['asw', 'ember'])
])

const NAMED_RIPPERS = new Set([...GUARANTEED_RIPPERS, ...RIPPER_ALTERNATES.flat()])

/**
 * Groups the owner named as known (2026-11-02, from the archive review in .local/ranking-explained-2026-11-02.md): rippers,
 * encoders and Blu-ray remuxers with a strong record. Known for standing only: they are not fansubs, so they get no Fansub
 * label or Fansub section slot. An explicit owner list, so it overrides the no-group-names rule for these names.
 */
export const OWNER_KNOWN_GROUPS = Object.freeze([
  'VARYG', 'DKB', 'Yameii', 'SubsPlus+', 'Kametsu', 'TTGA', 'Arid', 'KH', 'Orphan', 'Moxie', 'CRUCiBLE', 'Headpatter',
  'Judas', 'Anime Time', 'Trix', 'ToonsHub', 'NanDesuKa', 'Exiled-Destiny', 'DragsterPS', 'Beatrice-Raws', 'New-raws'
])
const OWNER_KNOWN = new Set(OWNER_KNOWN_GROUPS.map((g) => String(g).toLowerCase().replace(/[^a-z0-9]/g, '')))

/**
 * Labels that say nobody: what the parser falls back to, and what an uploader types to stay
 * anonymous. The fansub archive lists some of these because somebody once released under them.
 */
const NO_NAME = new Set(['', 'nogroup', 'nogrp', 'unknown', 'anonymous', 'anon', 'none', 'na'])

/**
 * Release tags the title parser returns as the group when a name carries none (measured 2026-11-03 over 11,982 release-index
 * names with no leading [Group]: `Dual-Audio`, `Multi-Subs`, `Multiple Subtitles`, `EngSub`, `Multi-Audio`, `High Quality`,
 * `WEB-DL`, `HDrip`, `BDMV`, `MP4`, `AV1`, and the services `CR`, `AMZN`, `DSNP`, `HiDive`, `Hulu`, `YT`, `Amazon`). A tag
 * names nobody: `Digimon Adventure tri. 1 Saikai (2015) [BDRip][1080p 10bit][Eng-Sub][Dual-Audio] FLAC` read as group
 * `Eng-Sub` stood level with Judas (pick-change replay of c3f419c5). Matched against the whole folded name.
 */
const RELEASE_TAG = new RegExp('^(?:' + [
  '(?:eng(?:lish)?|multi(?:ple)?|dual|jap|jpn)?(?:sub(?:s|bed|title|titles)?|dub(?:s|bed)?|audio|lang(?:uage)?s?)',
  'eng(?:lish)?', 'dual', 'multi(?:ple)?', 'highquality', 'hq', 'uncensored', 'uncut', 'complete', 'batch',
  'web', 'webdl', 'webrip', 'hdrip', 'hdtv', 'bdrip', 'bluray', 'bdmv', 'bdremux', 'remux', 'dvdrip', 'dvdremux',
  'mp4', 'mkv', 'avi', 'av1', 'hevc', 'x264', 'x265', 'h264', 'h265', '10bit', '\\d{3,4}p',
  'cr', 'crunchyroll', 'amzn', 'amazon', 'dsnp', 'netflix', 'hidive', 'hulu', 'yt', 'youtube', 'funidl', 'funimation',
  'bglobal', 'bilibili', 'iqiyi'
].join('|') + ')$')

/** @param {any} name */
export function foldGroupName (name) {
  return String(name ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * The release group a row states, from whichever shape it arrives in (modal row, rank
 * candidate, benchmark ledger row).
 * @param {any} row
 * @returns {string}
 */
export function rowReleaseGroup (row) {
  return statedGroup(String(
    row?.parseObject?.release_group ??
    row?.parsed?.releaseGroup ??
    row?.releaseGroup ??
    row?.group ??
    ''
  ), row?.title || row?.item?.title)
}

/** Words that make a bracketed token a release tag, not a name: resolutions, codecs, sources, audio. */
const TAG_WORD = /^(?:\d{3,4}[pi]|\d{3,4}x\d{3,4}|x26[45]|h\.?26[45]|hevc|avc|av1|xvid|hi10p?|\d+bit|aac\d*|ac3|e?ac-?3|eac3|flac|opus|dts|truehd|ddp?\d*|bd|bdrip|bluray|web|webrip|webdl|dvd|dvdrip|remux|raw|mkv|mp4|avi|ddl|cc|hd|sd|us|uk|r\dj?|r\dus|vostfr|vf|french|fixed|incomplete|scrcap|dub|dubbed|sub|subbed|subs)$/i

/**
 * The group a row states, when the title parser took a release tag for it (`isNoNameGroup`'s tag words): the bracketed token
 * right after that tag, when it is a name and not another tag (`Texhnolyze - 01-22 [480p Hi10p AAC AC3 R2JRip][dual-audio]
 * [kuchikirukia]` is kuchikirukia's). Only a square bracket: a parenthesis after a tag is mostly the show's alias
 * (`(DSNP) (Tengoku Daimakyou)`, `(Multi-Subs) (Umamusume: Cinderella Gray)`). Not a list (`[EN, ES]`, `[S1 & S2]`), a number
 * or range (`[01-10]`, `[5.1]`), a CRC, a colon, more than three words, or the words of the name outside its brackets. Measured
 * 2026-11-03 on a fifth of the release index: 583 names with a tag as group. Otherwise the parser's group as it is (a tag
 * still reads as no name).
 * @param {string} group the parser's group
 * @param {string} [title]
 */
export function statedGroup (group, title) {
  const key = foldGroupName(group)
  if (!key || !RELEASE_TAG.test(key) || !title) return group
  const tokens = [...String(title).matchAll(/\[([^[\]]+)\]|\(([^()]+)\)|\{([^{}]+)\}/g)].map((m) => ({ text: (m[1] ?? m[2] ?? m[3]).trim(), square: m[1] != null }))
  const at = tokens.findIndex((t) => foldGroupName(t.text) === key)
  const after = at >= 0 ? tokens[at + 1] : undefined
  if (!after?.square) return group
  const next = after.text
  if (!next || next.length > 30 || /[:,&]/.test(next) || /^[\d\s.~+-]+$/.test(next) || /^[0-9a-f]{8}$/i.test(next)) return group
  const words = next.split(/[\s,._+/-]+/).filter(Boolean)
  if (!words.length || words.length > 3 || isNoNameGroup(next) || words.some((w) => TAG_WORD.test(w) || RELEASE_TAG.test(foldGroupName(w)))) return group
  const outside = foldGroupName(String(title).replace(/\[[^[\]]*\]|\([^()]*\)|\{[^{}]*\}/g, ' '))
  if (outside.includes(foldGroupName(next))) return group
  return next
}

/**
 * Whether the title states this group the way release groups are stated: a square-bracketed `[Group]` anywhere, a `(Group)`
 * opening the name, or a scene-style `-Group` ending it (before trailing brackets and the extension). The parser also reads a
 * phrase in round brackets as the group (`Fullmetal Alchemist + OVA ... Blu-Ray Rip (Debanded Version)`, `... (No extras)`,
 * `... plus 3 Movies (Z: Battle of Gods, ...)`); such a phrase names nobody, so the release has no name. Measured in the
 * pick-change replay of the pack rule (2026-11-03): four such uploads stood as named groups.
 * @param {string} group
 * @param {string} [title]
 */
export function groupStatedInTitle (group, title) {
  const key = foldGroupName(group)
  if (!key || !title) return true
  const t = String(title)
  for (const m of t.matchAll(/\[([^[\]]+)\]/g)) if (foldGroupName(m[1]) === key) return true
  const lead = t.match(/^\s*\(([^()]+)\)/)
  if (lead && foldGroupName(lead[1]) === key) return true
  const tail = t.replace(/\.(?:mkv|mp4|avi)\s*$/i, '').replace(/(?:\s*[[(][^\])]*[\])])+\s*$/, '')
  // `-VARYG`, ` -NanDesuKa`, `_-_THORA`.
  const scene = tail.match(/-[_\s]*([A-Za-z0-9][\w.&+@]*)\s*$/)
  return !!scene && foldGroupName(scene[1]) === key
}

/**
 * The name in the title's last square bracket (a CRC skipped), when the parser's group is a phrase the title does not state as
 * a group (`groupStatedInTitle`): `Death Note [2006] Omega Edition COMPLETE (Series+Movies+...) ... Kira [SEV]` is SEV's though
 * the parser read the parenthesis. `''` when that bracket is a release tag, a list, a number or longer than three words.
 * @param {string} [title]
 */
export function trailingBracketGroup (title) {
  const tokens = [...String(title || '').matchAll(/\[([^[\]]+)\]/g)].map((m) => m[1].trim()).filter((t) => !/^[0-9a-f]{8}$/i.test(t))
  const last = tokens[tokens.length - 1]
  if (!last || last.length > 30 || /[:,&]/.test(last) || /^[\d\s.~+-]+$/.test(last)) return ''
  const words = last.split(/[\s,._+/-]+/).filter(Boolean)
  if (!words.length || words.length > 3 || isNoNameGroup(last) || words.some((w) => TAG_WORD.test(w) || RELEASE_TAG.test(foldGroupName(w)))) return ''
  return last
}

/** @param {any} group */
export function isNoNameGroup (group) {
  const key = foldGroupName(group)
  return NO_NAME.has(key) || RELEASE_TAG.test(key)
}

/** @param {any} group */
export function isNamedRipper (group) {
  return NAMED_RIPPERS.has(foldGroupName(group))
}

/**
 * The group's category: `'noName'`, `'fansub'` (on the fansub list, whatever other list names it), `'known'` (a named ripper, a
 * group the owner named, or a group known by its record), or `'named'`.
 * @param {any} group
 * @param {{ withoutKnownEvidence?: boolean }} [opts] `withoutKnownEvidence`: the record-based groups are not known (a replay of a
 *   profile before `knownByEvidence`, v94)
 * @returns {'noName' | 'fansub' | 'known' | 'named'}
 */
export function groupCategory (group, opts = {}) {
  if (isNoNameGroup(group)) return 'noName'
  if (isFansubGroup(String(group))) return 'fansub'
  if (isNamedRipper(group) || OWNER_KNOWN.has(foldGroupName(group))) return 'known'
  if (opts.withoutKnownEvidence !== true && isEvidenceKnownGroup(group)) return 'known'
  return 'named'
}

/**
 * One of the named rippers, a group the owner named, or a group known by its record (`knownGroupEvidence.js`: SeaDex,
 * Nyaa-trusted, track record, Blu-ray encoder). Never a fansub: that is its own category (`groupCategory`).
 * @param {any} group
 */
export function isKnownGroup (group) {
  return groupCategory(group) === 'known'
}

/**
 * Standing per category. A fansub stands level with a known group (as it did when the fansub list counted as known) without
 * being one.
 * @type {Readonly<{ known: 2, fansub: 2, named: 1, noName: 0 }>}
 */
export const GROUP_STANDING = Object.freeze({ known: 2, fansub: 2, named: 1, noName: 0 })

/**
 * 2 known group or fansub, 1 any other named group, 0 no name. Per row, so a comparator that sorts by it stays transitive.
 * A row of a v94 replay (`withoutKnownEvidence`, pick.js) stands as v94 ranked it, without the record-based groups.
 * @param {any} row
 * @returns {0 | 1 | 2}
 */
export function groupStandingRank (row) {
  if (row?.legacyStanding === true) return legacyGroupStandingRank(row)
  let group = rowReleaseGroup(row)
  // A phrase the parser took for the group names nobody (`groupStatedInTitle`): the title's last bracketed name stands in, or no
  // name. Not in a replay of v94 or v96 (`spanBySize`).
  const title = row?.title || row?.item?.title
  if (row?.spanBySize !== true && !groupStatedInTitle(group, title)) {
    group = trailingBracketGroup(title)
    if (!group) return GROUP_STANDING.noName
  }
  return GROUP_STANDING[groupCategory(group, { withoutKnownEvidence: row?.withoutKnownEvidence === true })]
}

/** The no-name labels before benchmark profile v94. */
const LEGACY_NO_NAME = new Set(['', 'nogroup', 'unknown', 'anonymous', 'anon', 'none', 'na'])

/**
 * Group standing as profiles before v94 read it (a row a pre-v94 replay marks `legacyStanding`, pick.js): the parser's group as
 * it is, no release tags as no name, no owner-named groups; the fansub list and the named rippers as they stood. The one entry
 * the fansub list has dropped since (a malformed 200-character name) matches no release.
 * @param {any} row
 * @returns {0 | 1 | 2}
 */
function legacyGroupStandingRank (row) {
  const group = String(row?.parseObject?.release_group ?? row?.parsed?.releaseGroup ?? row?.releaseGroup ?? row?.group ?? '')
  if (LEGACY_NO_NAME.has(foldGroupName(group))) return GROUP_STANDING.noName
  return isNamedRipper(group) || isFansubGroup(String(group)) ? GROUP_STANDING.known : GROUP_STANDING.named
}

/**
 * Higher standing first; 0 when the two stand level, so the score decides.
 * @param {any} a
 * @param {any} b
 */
export function compareGroupStanding (a, b) {
  return groupStandingRank(b) - groupStandingRank(a)
}
