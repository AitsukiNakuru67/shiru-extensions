const targetMaskCache = new WeakMap()
const signaturePatternsCache = new Map()

/** A kept copy of a title list equals the list a target holds now, element by element (a field that is no array is kept as null). */
function sameTitleList (kept, now) {
  if (!Array.isArray(now)) return kept === null
  if (kept === null || kept.length !== now.length) return false
  for (let i = 0; i < now.length; i++) if (kept[i] !== now[i]) return false
  return true
}

function maskPatternsFor (target) {
  const prior = target && typeof target === 'object' ? targetMaskCache.get(target) : null
  // The patterns stand while the target's names are the ones they were built from. Compared one by one, building nothing: this runs once
  // per file name per copy, and listing, sorting and JSON-encoding the names on every call to reach the same answer cost 2.4 s of a
  // 24.7 s list on a long show (profile 2026-11-11, AniList 527 episode 102: 412 rows, packs of hundreds of files).
  const from = prior?.from
  if (from && from.displayTitle === target.displayTitle && from.title === target.title && from.english === target.english &&
    sameTitleList(from.rawSearchTitles, target.rawSearchTitles) && sameTitleList(from.nativeTitles, target.nativeTitles)) return prior
  const rawSearchTitles = Array.isArray(target?.rawSearchTitles) ? target.rawSearchTitles : null
  const nativeTitles = Array.isArray(target?.nativeTitles) ? target.nativeTitles : null
  const names = [...new Set([
    ...(rawSearchTitles || []),
    target?.displayTitle, target?.title, target?.english,
    ...(nativeTitles || [])
  ].filter(name => typeof name === 'string' && name.trim()))]
    .sort((a, b) => b.length - a.length)
  const signature = JSON.stringify(names)
  const kept = target && typeof target === 'object'
    ? { rawSearchTitles: rawSearchTitles ? rawSearchTitles.slice() : null, displayTitle: target.displayTitle, title: target.title, english: target.english,
        nativeTitles: nativeTitles ? nativeTitles.slice() : null }
    : null
  // Other fields, the same names (an empty or non-text entry came or went): the patterns and their results stand.
  if (prior?.signature === signature) {
    prior.from = kept
    return prior
  }
  let patterns = signaturePatternsCache.get(signature)
  if (!patterns) {
    patterns = []
    const seenLit = new Set()
    for (const name of names) {
      const words = name.match(/[\p{L}\p{N}]+/gu)
      if (!words?.length) continue
      const literalName = words.join('[^\\p{L}\\p{N}]+')
      const litKey = literalName.toLowerCase()
      if (seenLit.has(litKey)) continue
      seenLit.add(litKey)
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${literalName}(?=$|[^\\p{L}\\p{N}])`, 'giu')
      const firstWord = !/[İıßſ]/.test(words[0]) ? words[0].toLowerCase() : null
      patterns.push({ re, firstWord })
    }
    if (signaturePatternsCache.size >= 256) signaturePatternsCache.clear()
    signaturePatternsCache.set(signature, patterns)
  }
  // `masked`: results by source, valid as long as the names (the signature) are. `from`: the fields the names were read from.
  const entry = { signature, patterns, masked: new Map(), from: kept }
  if (target && typeof target === 'object') targetMaskCache.set(target, entry)
  return entry
}

/**
 * Mask complete literal catalog names while retaining separate release suffixes.
 * This is token ownership, not work or episode verification. Expanded search
 * fragments in target.titles are deliberately excluded.
 */
export function maskLiteralTargetTitles (source, target) {
  const { patterns, masked } = maskPatternsFor(target)
  const text = String(source || '')
  const known = masked.get(text)
  if (known !== undefined) return known
  let remaining = text
  let remainingLow = null
  for (const { re, firstWord } of patterns) {
    if (firstWord !== null) {
      if (remainingLow === null) remainingLow = remaining.toLowerCase()
      if (!remainingLow.includes(firstWord)) continue
    }
    // String#replace with a global RegExp normally resets lastIndex, but doing it
    // explicitly keeps the cached pattern safe across runtimes and repeated rows.
    re.lastIndex = 0
    const next = remaining.replace(re, '$1 ')
    if (next !== remaining) {
      remaining = next
      remainingLow = null
    }
  }
  if (masked.size >= 20000) masked.clear()
  masked.set(text, remaining)
  return remaining
}
