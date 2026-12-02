/**
 * Infer release groups Anitomy often misses when they appear unbracketed
 * (e.g. "… WEB-DL VARYG (…)", "… H.264-VARYG").
 */

/** Tokens that look like groups but are release-source / codec / language tags. */
const NOT_RELEASE_GROUP = new Set([
  'web', 'webdl', 'web-dl', 'webrip', 'bdrip', 'bluray', 'blu-ray', 'hdtv', 'dvdrip', 'bd', 'remux',
  'nf', 'amzn', 'cr', 'hidive', 'funi', 'funimation', 'adn', 'baha', 'bilibili', 'disney', 'hulu',
  // Streaming / platform source tags Anitomy often misreads as groups
  'dsnp', 'dsn+', 'd+', 'atvp', 'atv+', 'hmax', 'hulu', 'nf', 'amzn', 'pcok', 'iq', 'iqiyi',
  'avc', 'hevc', 'x264', 'x265', 'h264', 'h265', 'av1', 'aac', 'flac', 'opus', 'ac3', 'eac3', 'dts',
  'dual', 'multisub', 'multi', 'sub', 'dub', 'uncensored', 'censored', 'v0', 'v1', 'v2', 'v3',
  'eng', 'jpn', 'chi', 'raw', 'softsub', 'hardsub', 'mkv', 'mp4', 'batch', 'no group',
  // Audio/track descriptors that live in a trailing bracket, which is exactly where
  // Anitomy looks when a release has no leading group tag. "Death Note [BDRip 1080p]
  // [HEVC x265 10bit][Dual-Audio]" was credited to a group called "Dual-Audio".
  'dual-audio', 'dualaudio', 'dual audio', 'multi-audio', 'multiaudio', 'multi audio',
  'dual-sub', 'dualsub', 'multi-sub', 'multi sub', 'multiple subtitle', 'multiple subtitles',
  'eng sub', 'eng-sub', 'engsub', 'eng dub', 'eng-dub', 'engdub', 'subbed', 'dubbed',
  '10bit', '10-bit', '10 bit', '8bit', '8-bit', 'hi10', 'hi10p', 'hdr', 'sdr', 'complete', 'repack',
  'ita', 'ita-eng', 'jpn-eng', 'eng-jpn', 'vostfr', 'multi-subs', 'multi subs'
])

/** Known unbracketed groups — if the title contains the string, use it. */
const KNOWN_UNBRACKETED_GROUPS = ['NanDesuKa', 'VARYG']

/**
 * Is this string too unreliable to show as the release group?
 *
 * @param {unknown} group
 * @param {string} [sourceTitle] the full release name, when the caller has it
 * @returns {boolean}
 */
export function isWeakReleaseGroup (group, sourceTitle = '') {
  const s = String(group || '').trim()
  if (!s) return true
  if (s.length > 24) return true
  if (NOT_RELEASE_GROUP.has(s.toLowerCase())) return true
  if (/^\d{3,4}p$/i.test(s)) return true
  // A space usually means Anitomy grabbed a parenthetical alias ("Yani Neko") rather than
  // a group — but plenty of real groups have spaces in them, and "Anime Time" was being
  // shown as "No Group" on every one of its releases.
  //
  // The leading `[...]` is the canonical place a group signs its work, so a multi-word
  // name found there is a group. Anywhere else it is still a guess, and the old rule
  // holds. Falls back to rejecting spaces when the caller cannot supply the title, which
  // keeps every existing caller's behaviour unless it opts in by passing one.
  if (/\s/.test(s)) return !leadsWithGroupTag(sourceTitle, s)
  return false
}

/**
 * Does the release name open with exactly `[group]`?
 * @param {string} sourceTitle
 * @param {string} group
 */
function leadsWithGroupTag (sourceTitle, group) {
  const m = /^\s*[[(]([^\])]+)[\])]/.exec(String(sourceTitle || ''))
  if (!m) return false
  return m[1].trim().toLowerCase() === String(group).trim().toLowerCase()
}

/**
 * @param {string} fileName
 * @returns {string | null}
 */
export function inferUnbracketedReleaseGroup (fileName) {
  const raw = String(fileName || '')
  if (!raw) return null
  for (const group of KNOWN_UNBRACKETED_GROUPS) {
    if (raw.toUpperCase().includes(group.toUpperCase())) return group
  }
  return null
}

/**
 * @param {{ release_group?: string, file_name?: string } | null | undefined} obj
 * @param {string} [sourceTitle]
 * @returns {string | null} inferred group when applied
 */
export function applyInferredReleaseGroup (obj, sourceTitle = '') {
  if (!obj) return null
  const inferred = inferUnbracketedReleaseGroup(sourceTitle || obj.file_name || '')
  if (!inferred) return null
  // Known unbracketed groups always win over false-positive platform tags (DSNP, etc.).
  if (isWeakReleaseGroup(obj.release_group) || String(obj.release_group || '').toUpperCase() !== inferred.toUpperCase()) {
    obj.release_group = inferred
    return inferred
  }
  return null
}
