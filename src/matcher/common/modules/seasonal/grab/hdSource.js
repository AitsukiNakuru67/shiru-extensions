// What a release name states of its picture, and the upscale reading for one episode (owner R117-R119, 2026-11-11: "depends on
// whetever the 1080p was upsaclaed or not (like in case of naruto it was upscaled)"). No imports: the picker and seadex.js both read it.
// The show's own reading is seadex.js `seadexHdSource`.

/**
 * A copy's own name saying, in words, that it was upscaled or AI-processed (pick.js documents it and exports it as before). Here so the
 * release window reads it without the picker.
 */
export const NAMED_UPSCALE = /up-?scal|(?:^|[^A-Za-z])AI[ ._-]?(?:enhanc|remaster|restor)|waifu2x|\bTopaz (?:AI|Video|Gigapixel)|ESRGAN|anime4k/i

/**
 * What a name states of the picture: 'hd' (1080p or more), 'mid' (720p), 'sd' (below 720p, or a DVD, SD-BD, LaserDisc or VHS source).
 * Every statement in the name counts (`[DVD-BD Dual Audio 576p-1080p]` states both).
 * @param {string} name
 * @returns {Set<'hd' | 'mid' | 'sd'>}
 */
export function statedPicture (name) {
  const text = String(name || '')
  const out = new Set()
  for (const m of text.matchAll(/(?<![0-9])(2160|1080|720|576|540|480)[pi]\b|\b\d{3,4}\s*[x×]\s*(2160|1080|720|576|540|480)\b/gi)) {
    const lines = Number(m[1] || m[2])
    out.add(lines >= 1080 ? 'hd' : lines >= 720 ? 'mid' : 'sd')
  }
  if (/\bDVD|\bSDBD|\bLD\b|Laserdisc|\bVHS/i.test(text)) out.add('sd')
  return out
}

/**
 * The reading for ONE episode: where the curated copies of that episode (their names as the pool holds them: a listing title, or the
 * episode's own file) state the picture, that decides (`[A&C] One Piece - 0005 [DVDrip]` an upscale, `One Piece S10E01 (WEB HEVC
 * 1080p)` real); a show the notes call an upscale stays one; else the show's own reading.
 * @param {'upscale' | 'real' | 'upscale-part' | null} show `seadexHdSource` of the show
 * @param {string[]} curatedNames names of the curated copies accepted for this episode
 * @returns {'upscale' | 'real' | 'upscale-part' | null}
 */
export function episodeHdSource (show, curatedNames) {
  if (show === 'upscale') return 'upscale'
  const stated = new Set((Array.isArray(curatedNames) ? curatedNames : []).flatMap((name) => [...statedPicture(name)]))
  if (stated.has('hd') && !stated.has('sd')) return 'real'
  if (stated.has('sd') && !stated.has('hd')) return 'upscale'
  return show || null
}

// The reading the curated copies gave for one answer, kept by its target: the walk picks again without the copies it already tried (the
// curated one first), and those later picks must read the episode as the first one did.
const episodeReadings = new WeakMap()
/** @param {any} target @param {'upscale' | 'real' | 'upscale-part' | null} reading */
export function rememberEpisodeHdSource (target, reading) {
  if (target && typeof target === 'object' && reading) episodeReadings.set(target, reading)
}
/** @param {any} target @returns {'upscale' | 'real' | 'upscale-part' | null} */
export function recalledEpisodeHdSource (target) {
  return (target && typeof target === 'object' && episodeReadings.get(target)) || null
}

/**
 * The upscale reading of one episode for the release window (owner R117, R118, R135), from the rows it lists: what SeaDex says of the
 * show (any row's `hdSource`), read per episode where its curated copies state the picture (`episodeHdSource`), as the picker reads it
 * (pick.js `poolHdSource`, without the curated copies of other episodes the picker also sees).
 * @param {any[]} rows
 * @param {any} [target]
 * @returns {'upscale' | 'real' | 'upscale-part' | null}
 */
export function windowHdSource (rows, target = null) {
  const list = Array.isArray(rows) ? rows : []
  const says = (/** @type {string} */ source) => list.some((r) => r?.hdSource === source)
  const show = says('upscale') ? 'upscale' : (says('real') ? 'real' : (says('upscale-part') ? 'upscale-part' : null))
  const best = list.filter((r) => r?.seadexBest === true)
  const curated = best.length ? best : list.filter((r) => r?.seadex === true)
  if (curated.length) return episodeHdSource(show, curated.map((r) => String(r?.title || '')))
  return show === 'upscale' ? 'upscale' : (recalledEpisodeHdSource(target) || show)
}
