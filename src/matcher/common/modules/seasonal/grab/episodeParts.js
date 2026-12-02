/**
 * One episode split over several files (owner R129, 2026-11-11, and R464, 2026-11-14: "An episode that comes only in several parts is
 * listed as "download manually, not supported""; its check: Manga Sekai Mukashibanashi's halves and Alfred J. Kwak are listed so, none
 * served as the episode). The app plays one file as an episode, so a delivery made of an episode's parts is no delivery of it.
 *
 * The two part marks are the nightly scoreboard's (src/live/scoreboard.mjs `partMarkOf`, coordinator #407, 2026-11-11), read the same way:
 * - a part word, "Part 1" / "Pt. 2": its other part is the same name with another part number, every other number equal (so a two-part
 *   story told over two episodes, "033 ... (Part 1)" beside "034 ... (Part 2)", is two episodes, not one);
 * - a letter right after a number, "- 09a" or "(009a)": its other part is the same number with another letter, the rest of the name
 *   equal but for other numbers ("- 017 (009a)" and "- 018 (009b)" pair).
 */
/** A walk ended with an episode that comes only in parts: listed as "download manually, not supported" (reasons.js `part_only_episode`). */
export const PART_ONLY_EPISODE_REASON = 'part_only_episode'
const VIDEO = /\.(mkv|mp4|avi|m2ts|ts|wmv|webm|ogm|m4v|rmvb|flv)$/i
const PART_WORD = /(^|[^a-z0-9])(part|pt\.?)[\s._-]*([1-4])(?![0-9])/i
const PART_LETTER = /(^|[\s_(\-[])(\d{1,4})([ab])(?=v\d|[\s_)\].-]|$)/i
const bare = (/** @type {string} */ name) => String(name || '').replace(/\\/g, '/').split('/').pop().replace(/[[(][0-9A-Fa-f]{8}[\])]/g, ' ').replace(VIDEO, '').toLowerCase()

/**
 * A file name's part mark: { key, part } (`key`: the name with the mark taken out, what its other parts share), or null.
 * @param {string} name
 * @returns {{ key: string, part: string, number?: number } | null} (`number`: a letter mark's own number, the episode it halves)
 */
export function partMarkOf (name) {
  const b = bare(name)
  let m = PART_WORD.exec(b)
  if (m) return { key: `w|${b.slice(0, m.index)}${m[1]}#${b.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim(), part: m[3] }
  m = PART_LETTER.exec(b)
  if (m) {
    const rest = `${b.slice(0, m.index)}${m[1]}#${b.slice(m.index + m[0].length)}`.replace(/\d+/g, '').replace(/\s+/g, ' ').trim()
    return { key: `l|${Number(m[2])}|${rest}`, part: m[3].toLowerCase(), number: Number(m[2]) }
  }
  return null
}

/**
 * Whether a part-word file is itself an episode: the work has more than one episode and the file names no episode number but its part
 * number (Overlord: Ple Ple Pleiades - Clementine Toubou-hen, 3 episodes released as "... Clementine The Fugitive Part 1", "Part 2",
 * "Part 3"). Then "Part 2" beside "Part 1" is the next episode, not the other half of this one. A file naming its episode as well
 * ("Episode 28 ... Part 1"), a one-episode work (a film's "Part 1") and a work of unknown length stay read as parts.
 * @param {string} name
 * @param {{ episodes?: number|null, episodesOf?: (name: string) => number[] }} [work] the work's episode count and the file reader
 */
export function partIsEpisode (name, { episodes = null, episodesOf } = {}) {
  const mark = partMarkOf(name)
  if (!mark || !mark.key.startsWith('w|') || !(Number(episodes) > 1) || typeof episodesOf !== 'function') return false
  const part = Number(mark.part)
  return part <= Number(episodes) && episodesOf(String(name || '')).every((episode) => episode === part)
}

/**
 * Whether the selected videos are parts of one split episode: a selected video's name marks a part and the torrent holds another part
 * of it (selected or not). One part alone is not the episode; all its parts together are still not one file the app can play.
 * @param {string[]} selectedPaths the delivery's selected video paths
 * @param {string[]} paths every path in the torrent
 * @param {{ episodes?: number|null, episodesOf?: (name: string) => number[] }} [work] see `partIsEpisode`
 */
export function selectsEpisodeParts (selectedPaths, paths, work = {}) {
  const videos = (Array.isArray(paths) ? paths : []).filter((path) => VIDEO.test(String(path || '')))
  return (Array.isArray(selectedPaths) ? selectedPaths : []).some((file) => {
    if (partIsEpisode(file, work)) return false
    const mark = partMarkOf(file)
    return !!mark && videos.some((other) => { const o = partMarkOf(other); return !!o && o.key === mark.key && o.part !== mark.part })
  })
}

/**
 * Whether a release is one part of the asked episode whose other part is another release of the pool (Detective Conan 219, L0550:
 * "[interNed] Detective Conan Episode 219 remastered (PART1) EN subtitles" beside its "(PART2)" upload). Only a part word ("Part 1",
 * "PART2"), only a title naming the asked episode's number, and only when another pool title is the same name with another part
 * number: a two-part story told over two episodes ("033 (Part 1)" beside "034 (Part 2)") differs in its numbers, so it is no pair.
 * @param {string} title the release's title
 * @param {string[]} poolTitles every title of the discovery pool
 * @param {number} episode the asked episode's number in the release
 * @param {(name: string) => number[]} episodesOf the file reader (`episodesFromFileName`)
 * @param {number|null} [episodes] the work's episode count (`partIsEpisode`)
 */
export function titleIsPartOfPoolEpisode (title, poolTitles, episode, episodesOf, episodes = null) {
  const mark = partMarkOf(title)
  if (!mark || partIsEpisode(title, { episodes, episodesOf }) || !mark.key.startsWith('w|') || !episodesOf(String(title || '')).includes(Number(episode))) return false
  return (Array.isArray(poolTitles) ? poolTitles : []).some((other) => {
    const o = partMarkOf(other)
    return !!o && o.key === mark.key && o.part !== mark.part
  })
}

/**
 * Whether a copy holds the asked episode only in parts: its videos naming the episode (by the file reader's number) are each one part of
 * it, its other part beside it. The delivery plan selects none of them (a part is never proven as the episode); this says why.
 * @param {string[]} paths every path in the torrent
 * @param {number} episode the asked episode's number in the copy
 * @param {(name: string) => number[]} episodesOf the file reader (`episodesFromFileName`)
 */
export function holdsEpisodeOnlyInParts (paths, episode, episodesOf, episodes = null) {
  const all = Array.isArray(paths) ? paths : []
  // A letter mark's own number names the episode it halves (`- 017 (009a)`: episode 9, its running number 17).
  const named = all.filter((path) => VIDEO.test(String(path || '')) && (episodesOf(String(path)).includes(Number(episode)) || partMarkOf(path)?.number === Number(episode)))
  return named.length > 1 && named.every((path) => selectsEpisodeParts([path], all, { episodes, episodesOf }))
}
