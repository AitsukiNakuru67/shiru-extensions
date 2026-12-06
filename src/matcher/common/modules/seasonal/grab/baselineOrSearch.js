/**
 * Nyaa query building: title hygiene, then one phrase-OR query per step.
 *
 * Two properties of Nyaa's parser drive the whole design (see `quoteOrTitle` and
 * `episodeTokens`): titles must be quoted phrases or short tokens flood the feed, and
 * a space between groups is AND, which lets one request cover every episode naming
 * style at once. Titles are therefore free — they cost query length, not requests.
 *
 * Contrast with cheap→expand serial stems in simpleSearchQueries.js.
 * Ranking/filtering of results stays outside this module (acceptCandidate).
 */
import {
  isLatinSearchable,
  isUltraShortBrand,
  isShortBrandTitle,
  stripCjkParentheticals,
  isMetaSearchStem,
  isRomanceLocaleStem,
  isTranslationExtensionStem,
  isSubtitleJunkStem,
  isCrypticSearchNick,
  isCompoundSuffixStem,
  foldAlnum,
  stripSeasonWords,
  withSearchReading,
  partSplitNumber,
  isNonSearchableLocaleTitle,
  latinMatchForm,
  releaseMatchesTargetTitles,
  hasYearSearchTag,
  stripYearSearchTag
} from './titleNormalize.js'

/**
 * Titles too generic to isolate a show on their own. Purely structural: a single
 * very short token, or a two-token phrase whose head is a stub. No name lists —
 * a title that is genuinely a common word is demoted, never dropped, so it still
 * reaches Nyaa when nothing more specific exists.
 * @param {string} q
 */
function isFloodProneOrTitle (q) {
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  const k = foldAlnum(body)
  // Ultra-short OR terms (K/X/F) flood Nyaa; 3–8 letter scene brands (mono) do not.
  if (toks.length === 1) return isUltraShortBrand(body) || k.length <= 2
  // Brand + format (`X OVA`, `Ai OVA`) still floods under the letter alone.
  if (
    toks.length === 2 &&
    isUltraShortBrand(toks[0]) &&
    /^(?:ova|oad|movie|film|special|ona)$/i.test(toks[1])
  ) {
    return true
  }
  if (toks.length !== 2) return false
  if (k.length < 6 || k.length > 12) return false
  return toks[0].replace(/\./g, '').length <= 3
}

/**
 * Single-token / brand+format titles that need a premiere year to survive Nyaa's
 * 75-row cap (`Memory`, `Ai`, `X OVA`). Year is additive — bare forms still match.
 * @param {string} q
 */
export function needsYearDisambiguation (q) {
  if (hasYearSearchTag(q)) return false
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  const k = foldAlnum(body)
  if (!toks.length || !k) return false
  if (toks.length === 1 && k.length >= 2 && k.length <= 8) return true
  if (
    toks.length === 2 &&
    isUltraShortBrand(toks[0]) &&
    /^(?:ova|oad|movie|film|special|ona)$/i.test(toks[1])
  ) {
    return true
  }
  return false
}

/**
 * Prefer year-tagged forms for short/flood titles when the premiere year is known.
 * @param {string[]} titles
 * @param {number | null | undefined} year
 * @returns {string[]}
 */
export function withYearAnchoredTitles (titles, year) {
  const y = Number(year)
  if (!(Number.isFinite(y) && y >= 1960 && y <= 2030)) return [...(titles || [])]
  /** @type {string[]} */
  const extras = []
  const seen = new Set()
  for (const t of titles || []) {
    const s = String(t || '').trim()
    if (!s || hasYearSearchTag(s) || !needsYearDisambiguation(s)) continue
    for (const form of [`${s} ${y}`, `${s} (${y})`]) {
      const key = form.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      extras.push(form)
    }
  }
  return extras.length ? [...extras, ...(titles || [])] : [...(titles || [])]
}

/**
 * The token sequence Nyaa would index for a title. Only whitespace separates tokens —
 * `Ex-Arm` and `Kokkuri-san` index as one token each, so the phrase `"ex arm"` does not
 * match `Ex-Arm` at all. Two spellings that differ anywhere but in whitespace are
 * therefore different phrases and both have to survive into the query.
 * @param {string} s
 */
function tokenSignature (s) {
  return String(s || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
}

/**
 * Prefer readable spaced forms when collapsing fold-duplicates.
 * @param {string} a
 * @param {string} b
 */
function preferSpacedOrReadable (a, b) {
  const sa = /\s/.test(a)
  const sb = /\s/.test(b)
  if (sa !== sb) return sa ? a : b
  const ta = String(a).trim().split(/\s+/).filter(Boolean).length
  const tb = String(b).trim().split(/\s+/).filter(Boolean).length
  // Prefer 2–4 token Hepburn ("Sora no Woto") over mora spam ("So Ra No Wo To").
  const band = (n) => (n >= 2 && n <= 4 ? 0 : n === 1 ? 1 : 2)
  if (band(ta) !== band(tb)) return band(ta) < band(tb) ? a : b
  return a.length <= b.length ? a : b
}

/**
 * Demote locale glosses / flood stems when building the OR title list.
 * @param {string} t
 * @param {string[]} pool
 * @param {number} index
 */
function orTitleNoiseScore (t, pool, index) {
  let score = index
  if (isRomanceLocaleStem(t)) score += 1000
  if (isTranslationExtensionStem(t, pool)) score += 800
  if (isSubtitleJunkStem(t)) score += 700
  if (isFloodProneOrTitle(t)) score += 500
  // Bare short stem when a year-anchored twin is in the pool — prefer the year form.
  if (
    needsYearDisambiguation(t) &&
    pool.some((o) => o !== t && hasYearSearchTag(o) && foldAlnum(stripYearSearchTag(o)) === foldAlnum(t))
  ) {
    score += 450
  }
  // French/Spanish/German article glosses when a romaji/english alternative exists
  if (
    /\b(?:le|la|les|des|du|un|une|el|los|las|der|die|das|von|het)\b/i.test(t) &&
    /[àâäéèêëïîôùûüçñœáíóú]/i.test(t) &&
    pool.some((o) => o !== t && !/[àâäéèêëïîôùûüçñœáíóú]/i.test(o) && foldAlnum(o).length >= 8)
  ) {
    score += 900
  }
  // Cryptic ani.zip nicks (bokurema) lose to full titles
  if (isCrypticSearchNick(t) && pool.some((o) => o !== t && !isCrypticSearchNick(o) && foldAlnum(o).length > foldAlnum(t).length + 3)) {
    score += 400
  }
  // English idiom glosses with no shared stem vs a distinctive pooled title
  // ("Once Upon A Time" flooding Windaria). Demote hard so romaji wins the OR slot.
  {
    const toks = String(t || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    const functionish = toks.filter((w) =>
      /^(?:once|upon|a|an|the|of|and|or|in|to|for|with|from|time|tale|story|legends?)$/i.test(w)
    )
    if (
      toks.length >= 3 &&
      functionish.length >= 2 &&
      pool.some((o) => {
        if (o === t) return false
        const ot = String(o || '')
          .trim()
          .split(/\s+/)
          .filter(Boolean)
        if (ot.length !== 1 || foldAlnum(o).length < 6) return false
        const a = foldAlnum(t)
        const b = foldAlnum(o)
        return !a.includes(b) && !b.includes(a.slice(0, Math.min(6, a.length)))
      })
    ) {
      score += 950
    }
  }
  // Franchise-head floods: a one-token stem that a longer pooled title contains.
  if (isCompoundSuffixStem(t, pool)) score += 900
  // English 2-token gloss ("Monster Tale") when a long JP compound exists
  {
    const toks = String(t || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    if (
      toks.length === 2 &&
      /^(?:tale|story|chronicle|histoires?)$/i.test(toks[1]) &&
      pool.some((o) => {
        if (o === t) return false
        const ot = String(o || '')
          .trim()
          .split(/\s+/)
          .filter(Boolean)
        return ot.length === 1 && foldAlnum(o).length >= 12
      })
    ) {
      score += 700
    }
  }
  // Colon subtitles ("mono: Weekend Animation") rarely index; prefer bare "Mono"
  if (
    /:/.test(t) &&
    pool.some((o) => o !== t && !/:/.test(o) && foldAlnum(o).length >= 3 && foldAlnum(o).length <= 12)
  ) {
    score += 350
  }
  // Fully glued dumps lose to spaced fold-twins (shominsample ⊂ Shomin Sample)
  if (
    !/\s/.test(t) &&
    pool.some((o) => o !== t && /\s/.test(o) && foldAlnum(o) === foldAlnum(t))
  ) {
    score += 450
  }
  const toks = String(t || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (toks.length === 1) score += 120
  if (toks.length > 8) score += 80
  return score
}

/**
 * Port of upstream Shiru createTitles (extensions/handler.js) with light cleanup
 * that does not invent ranking rules.
 * @param {string[]} rawTitles
 * @returns {string[]}
 */
export function createBaselineTitles (rawTitles) {
  const grouped = [
    ...new Set(
      (rawTitles || [])
        .map((t) => String(t || '').trim())
        .map((t) => {
          const stripped = stripCjkParentheticals(t)
          return stripped || t
        })
        // Translations never reach a query. The match set keeps them (see
        // `collectTitleSources`) — this is the query funnel, and a Spanish or Polish
        // spelling cannot appear in the English-translated category being searched, so
        // every slot it takes is one a real spelling does not get.
        .filter((name) => !isNonSearchableLocaleTitle(name))
        .filter((name) => isShortBrandTitle(name) || (name.length > 3 && isLatinSearchable(name)))
    )
  ]
  /** @type {string[]} */
  const titles = []
  /**
   * Upstream stems sometimes already carry a season marker, and rewriting one onto
   * another produces phrases no release ever uses ("… season S2"). Those cost query
   * length and match nothing.
   * @param {string} title
   */
  const seasonMarkerCount = (title) =>
    (String(title).match(
      // Composite forms first so "3rd Season" counts once, not twice.
      /\b\d(?:st|nd|rd|th)\s+seasons?\b|\bseasons?\s*\d+\b|\bS\d{1,2}\b|\bseasons?\b/gi
    ) || []).length

  /** @param {string} title */
  const appendTitle = (title) => {
    if (seasonMarkerCount(title) > 1) return
    titles.push(title)
    // `\d(?!\w)` so "Season 2nd Season" is not read as "Season 2" → "S2nd Season".
    const ordinal = title.match(/\b(\d)(?:st|nd|rd|th) Season\b/i)
    const numbered = title.match(/\bSeason (\d)(?!\w)/i)
    const rewritten = numbered
      ? title.replace(/\bSeason \d(?!\w)/i, `S${numbered[1]}`)
      : ordinal
        ? title.replace(/\b\d(?:st|nd|rd|th) Season\b/i, `S${ordinal[1]}`)
        : ''
    if (rewritten && seasonMarkerCount(rewritten) <= 1) titles.push(rewritten)
  }
  for (const title of grouped) {
    const base = String(title)
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      // Curly / backtick / acute apostrophes are the same character to a release namer.
      // Left alone they triple every possessive title ("Hell's Paradise") into near
      // duplicate phrases that crowd the real alternates out of the query budget.
      .replace(/[\u2018\u2019\u02BC\u00B4`]/g, "'")
      .replace(/\(\s*(?:TV|OVA|ONA)\s*\)/gi, ' ')
      .replace(/#\W*[0-9A-Fa-f]{3,8}\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    // Nyaa matches every phrase term but the last one exactly, so `Gugure!` and
    // `Gugure` are different terms and the stripped spelling cannot stand in for the
    // punctuated one. Keep both rather than picking a winner.
    const cleaned = base.replace(/[!?]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (!cleaned) continue
    if (isShortBrandTitle(cleaned)) {
      appendTitle(cleaned)
      continue
    }
    if (cleaned.length <= 3) continue
    if (isMetaSearchStem(cleaned)) continue
    // Releases also swap the separator inside a title freely (`Ranma 1/2` ships as
    // `Ranma 1-2`, `Ex-Arm` as `Ex Arm`). Each spelling is a distinct phrase in the
    // index, so emit them all and let query length decide how many survive.
    const swapSlash = (s) => s.replace(/(?<=[A-Za-z0-9])[/](?=[A-Za-z0-9])/g, '-')
    // A standalone " - " is its own token, so it breaks phrase adjacency: releases
    // titled "Magi - The Labyrinth of Magic" are not matched by the colon spelling's
    // phrase at all. Emit the dashed form of any "Title: Subtitle" too.
    const swapColon = (s) => s.replace(/(?<=[A-Za-z0-9])\s*:\s+(?=[A-Za-z0-9])/g, ' - ')
    // A colon with *no* space after it is a different case, and the dashed form above
    // never reaches it. Nyaa keeps an intra-word hyphen inside the token — verified
    // live: `"Tamashii-hen"` matches, `"Tamashii hen"` and `"Tamashiihen"` both return
    // nothing — so `Re-Stage!` is unreachable from `Re:Stage!` by any spacing. The
    // substitution is the one release namers make anyway, because `:` is illegal in a
    // filename.
    const swapTightColon = (s) => s.replace(/(?<=[A-Za-z0-9]):(?=[A-Za-z0-9])/g, '-')
    // A numbered installment is written `Name N: Subtitle` in metadata, but releases
    // put the number somewhere else entirely (`Towa no Quon 3: Mugen no Renza` ships
    // as `Towa No Quon - Movie 3`, or as one `Towanoquon Movie 1-6` batch), so the
    // metadata spelling matches nothing while the bare franchise head matches 42 rows.
    // Only a standalone one/two-digit number goes — `Mob Psycho 100` and `Ranma 1/2`
    // keep theirs.
    // The number is also what proves the head is a franchise name rather than a stray
    // generic phrase, so the head alone is safe to emit here in a way that stripping a
    // subtitle off an unnumbered title would not be.
    //
    // End-of-string `$` used to fire for bare `Macross 7` / `Wild 7` / `009-1`-style
    // title-identity numbers (the digit IS the name). Those flooded every Macross row
    // under the head alone and audited as query_flood. Only emit the head when a real
    // subtitle follows the number.
    const installmentHead = (s) => {
      const m = String(s).match(/^(.*[A-Za-z])(?:\s+Part)?\s+\d{1,2}(?:\s*[:~]\s+|\s+[-–—]\s+)/i)
      if (!m) return ''
      const head = m[1].trim()
      // "Wild 7: Biker Knights" must not emit bare "Wild" (fills the feed with
      // "A Wild Last Boss…" noise). Franchise heads need ≥2 tokens
      // ("Towa no Quon 3: …", "Break Blade 5: …", "Tamayura: Sotsugyou Shashin Part 4 - …").
      if (head.split(/\s+/).filter(Boolean).length < 2) return ''
      return head
    }
    // Release namers shorten a long official title to its first two segments:
    // `NARUTO: Soyokazeden - Naruto to Mashin to Mitsu no Onegai Dattebayo!!` ships as
    // `Naruto Soyokazeden Movie: …`. Phrases match by adjacency, so the full spelling
    // hits nothing at all and the two-segment prefix is the longest form that can.
    const twoSegmentHead = (s) => {
      const parts = String(s).split(/\s*[:~]\s+|\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean)
      return parts.length >= 3 ? parts.slice(0, 2).join(' ') : ''
    }
    const stripDecorative = (s) => String(s).replace(/[☆★♪♫♥♡†∽↑↓]+/g, ' ').replace(/\s+/g, ' ').trim()
    const closeTildeSymbol = (s) => /∽/.test(s) ? String(s).replace(/([A-Za-z])∽([A-Za-z])/g, '$1$2') : ''
    const splitAlphaLeadingZero = (s) => /\b[A-Za-z]{4,}0\d{2,}\b/.test(s) ? String(s).replace(/\b([A-Za-z]{4,})(0\d{2,})\b/g, '$1 $2') : ''
    const splitReduplicatedWord = (s) => String(s).split(/\s+/).length >= 3 && /\b([A-Za-z]{3,5})\1\b/i.test(s)
      ? String(s).replace(/\b([A-Za-z]{3,5})\1\b/gi, '$1 $1')
      : ''
    const dashSpecialEdition = (s) => /(?<=[A-Za-z0-9])\s+(Special\s+Edition)\s*$/i.test(s)
      ? String(s).replace(/(?<=[A-Za-z0-9])\s+(Special\s+Edition)\s*$/i, ' - $1')
      : ''
    const variants = new Set([
      base,
      cleaned,
      stripDecorative(base),
      stripDecorative(cleaned),
      closeTildeSymbol(cleaned),
      splitAlphaLeadingZero(cleaned),
      splitReduplicatedWord(cleaned),
      dashSpecialEdition(cleaned),
      swapSlash(base),
      swapSlash(cleaned),
      swapColon(base),
      swapColon(cleaned),
      swapTightColon(base),
      swapTightColon(cleaned),
      installmentHead(cleaned),
      twoSegmentHead(base),
      twoSegmentHead(cleaned),
      cleaned.replaceAll('-', ' '),
      cleaned.replaceAll("'", ''),
      cleaned.replaceAll('"', ''),
      cleaned.replaceAll('-', ' ').replaceAll("'", '').replaceAll('"', '')
    ])
    for (const v of variants) {
      const t = String(v).replace(/\s+/g, ' ').trim()
      if (t.length > 3 && !isMetaSearchStem(t)) appendTitle(t)
    }
  }
  const seen = new Set()
  /** @type {string[]} */
  const out = []
  const byFold = new Map()
  for (const t of titles) {
    // Dedupe on the token sequence Nyaa would index, not on the flattened fold:
    // "Dan Da Dan" and "Dandadan" are different phrases in the index, and collapsing
    // them to one costs every release that uses the other spelling.
    const k = tokenSignature(t)
    if (!k) continue
    const prev = byFold.get(k)
    if (!prev) byFold.set(k, t)
    else byFold.set(k, preferSpacedOrReadable(t, prev))
  }
  for (const t of byFold.values()) {
    const lc = t.toLowerCase()
    if (seen.has(lc)) continue
    seen.add(lc)
    out.push(t)
  }
  return out
}

/**
 * Nyaa tokenises on non-alphanumerics and prefix-matches every bare term, so an
 * unquoted `(Dan Da Dan)` degrades into `dan* OR da* OR dan*` and floods the feed
 * with Danchi/Dancing/Danko. Quoting turns each title into a phrase, which is both
 * precise and punctuation-insensitive (`"fate stay night"` matches `Fate/stay night`).
 * @param {string} title
 * @returns {string}
 */
function quoteOrTitle (title) {
  const body = String(title || '')
    // `"`/`(`/`)`/`|` are query operators — inside a term they break the parse.
    .replace(/["()|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return body ? `"${body}"` : ''
}

/**
 * Episode tokens for one Nyaa query. Nyaa indexes `S02E01` as a single token and
 * drops separators elsewhere, so a padded bare number covers every separator style
 * (`- 01`, `_01_`, `[01]`, ` 01 `, `01~12`) while `SxxExx` covers the dual-audio /
 * scene naming that the dashed form can never reach.
 * @param {number[]} episodes
 * @param {number} [season]
 * @returns {string[]}
 */
function episodeTokens (episodes, season) {
  const sPad = String(Math.max(1, Number(season) || 1)).padStart(2, '0')
  const out = new Set()
  for (const value of episodes || []) {
    const n = Number(value)
    if (!Number.isFinite(n) || n <= 0) continue
    const pad = String(n).padStart(2, '0')
    out.add(pad)
    out.add(`S${sPad}E${pad}`)
  }
  return [...out]
}

/** Does this title carry a season marker of any form (S2 / Season 2 / 2nd Season / II)? */
function hasSeasonMarker (title) {
  return !!stripSeasonWords(String(title || '')).season
}

/** Does this title carry a Part/Cour 2+ marker? */
function hasPartMarker (title) {
  const n = partSplitNumber(String(title || ''))
  return Number.isFinite(n) && n > 1
}

/**
 * For a sequel target, a phrase that names only the franchise matches every season.
 * Nyaa caps a feed at 75 newest rows, so on a franchise with a newer season airing
 * that one phrase can fill the entire response and bury the season being searched.
 * Drop those heads when a season-marked spelling of the same title already exists —
 * a genuinely different alternate title, marked or not, is untouched.
 * @param {string} title
 * @param {string[]} pool
 */
function isUnmarkedSequelHead (title, pool) {
  if (hasSeasonMarker(title)) return false
  const k = foldAlnum(title)
  if (!k) return false
  return pool.some((other) => {
    if (other === title || !hasSeasonMarker(other)) return false
    const ok = foldAlnum(other)
    return ok.length > k.length && ok.startsWith(k)
  })
}

/**
 * Cour/Part 2+ twin of `isUnmarkedSequelHead`: bare "5 oku nen button" / "oshiri tantei 7"
 * fill the feed with prior-cour rows that the Part gate rejects. Drop them when a
 * Part/Cour-tagged spelling of the same body is already in the pool.
 * @param {string} title
 * @param {string[]} pool
 */
function isUnmarkedPartHead (title, pool) {
  if (hasPartMarker(title)) return false
  const k = foldAlnum(stripSeasonWords(title).body || title)
  if (!k) return false
  return pool.some((other) => {
    if (other === title || !hasPartMarker(other)) return false
    const otherBody = foldAlnum(stripSeasonWords(other).body || other)
    return otherBody === k || (foldAlnum(other).startsWith(k) && foldAlnum(other).length > k.length)
  })
}

/**
 * A single word lifted out of the middle or end of a longer pooled title — "princess"
 * from "Fena: Pirate Princess". As a phrase it matches every unrelated show carrying
 * that word and can fill the whole 75-row feed, burying the real title.
 *
 * Position is what separates a fragment from a brand: a leading word is the show's own
 * name ("mono" in "mono: Weekend Animation", "Yuusha" in "Yuusha Yamemasu") and stays.
 * @param {string} title
 * @param {string[]} pool
 */
function isTitleWordFragment (title, pool) {
  const tokens = tokenSignature(title).split(' ').filter(Boolean)
  if (tokens.length !== 1) return false
  const word = tokens[0]
  // A whole `Franchise: Entry` segment is not a word carved out of a title, it *is* the
  // title — metadata writes franchise members that way ("Mazinger: Mazinkaiser") and the
  // entry's own name is the only spelling releases use. "princess" is still a fragment of
  // "Fena: Pirate Princess": one word of the segment, not the segment. Asked of the whole
  // pool, since the separator-folded spelling ("Mazinger Mazinkaiser") is in there too and
  // would go on vetoing on its own.
  const isFranchiseEntryName = pool.some((other) => {
    const segments = String(other).split(/\s*[:~]\s*|\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean)
    return segments.length > 1 && tokenSignature(segments[segments.length - 1]) === word
  })
  if (isFranchiseEntryName) return false
  return pool.some((other) => {
    if (other === title) return false
    let otherTokens = tokenSignature(other).split(' ').filter(Boolean)
    // A leading article does not carve a word out of anything: "The Slayers" is the
    // same name as "Slayers", so counting the article as a position made the synonym
    // disqualify the real title and the query went out without it entirely.
    if (otherTokens.length > 1 && /^(?:the|a|an)$/.test(otherTokens[0])) {
      otherTokens = otherTokens.slice(1)
    }
    return otherTokens.length > 1 && otherTokens.indexOf(word) > 0
  })
}

/**
 * Prefer high-signal titles for Nyaa OR (hygiene + length band).
 * @param {string[]} titles
 * @param {number} [max=10]
 * @param {{ seasonHint?: number, partHint?: number }} [opts]
 */
export function pickTitlesForOr (titles, max = 10, opts = {}) {
  const all = [...(titles || [])].filter(Boolean)
  const sequel = Number(opts.seasonHint) > 1
  const partSplit = Number(opts.partHint) > 1 || all.some((t) => hasPartMarker(t))
  let list = sequel ? all.filter((t) => !isUnmarkedSequelHead(t, all)) : all
  if (partSplit) list = list.filter((t) => !isUnmarkedPartHead(t, all))
  if (!list.length) return []

  const hasLongerAlt = (t) => {
    const k = foldAlnum(t)
    return list.some((o) => {
      if (o === t) return false
      if (isUltraShortBrand(o) || isSubtitleJunkStem(o) || isRomanceLocaleStem(o)) return false
      const ok = foldAlnum(o)
      if (isUltraShortBrand(t) || k.length <= 2) return ok.length >= 3
      if (k.length <= 3) return ok.length >= k.length + 4
      return false
    })
  }

  // Only one thing earns a hard drop: a phrase so generic it matches unrelated shows
  // and fills the 75-row feed. Everything else (locale glosses, translation variants,
  // spelling twins) is merely lower value - orTitleNoiseScore ranks those down, and
  // since a show averages 4 titles against a 14 budget they almost always fit anyway.
  const usable = list.filter((t) => {
    // Bare K/X/F/NO.6 when a real alt exists (X/1999, Number Six).
    if ((isUltraShortBrand(t) || foldAlnum(t).length <= 3) && hasLongerAlt(t)) return false
    // A single word carved out of a longer title: "monogatari" from "Bakemonogatari",
    // "princess" from "Fena: Pirate Princess". A leading word is the show's own brand
    // ("mono", "Yuusha") and survives.
    if (isCompoundSuffixStem(t, list)) {
      // Keep distinctive single-token brands that longer titles only qualify
      // ("Windaria" inside "Tales of Windaria" / "Legend of Fabulous…").
      const toks = String(t || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      const k = foldAlnum(t)
      const qualifiedBrand = toks.length === 1 && k.length >= 6 && list.some((o) => {
        if (o === t) return false
        return (
          /^(?:tales|legend|story|chronicles?)\s+of\s+/i.test(String(o)) &&
          foldAlnum(o).endsWith(k)
        )
      })
      if (!qualifiedBrand) return false
    }
    if (isTitleWordFragment(t, list)) return false
    // English idiom gloss with zero shared stem vs a single-token romaji ("Once Upon A
    // Time" flooding Windaria). Hard-drop when a distinctive alt exists — demotion alone
    // still spends an OR slot and saturates the feed.
    {
      const toks = String(t || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      const functionish = toks.filter((w) =>
        /^(?:once|upon|a|an|the|of|and|or|in|to|for|with|from|time|tale|story|legends?)$/i.test(w)
      )
      if (
        toks.length >= 3 &&
        functionish.length >= 2 &&
        list.some((o) => {
          if (o === t) return false
          const ot = String(o || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
          if (ot.length !== 1 || foldAlnum(o).length < 6) return false
          const a = foldAlnum(t)
          const b = foldAlnum(o)
          return !a.includes(b) && !b.includes(a.slice(0, Math.min(6, a.length)))
        })
      ) {
        return false
      }
    }
    return true
  })
  const pool = usable.length ? usable : list

  // Penalty only — `orTitleNoiseScore` folds the pool index into its score, which makes
  // every title's score unique and leaves generation order deciding everything. Scoring
  // at index 0 isolates the demotions so titles of equal standing can be compared.
  const ranked = pool
    .map((t, i) => ({ t, i, noise: orTitleNoiseScore(t, pool, 0) }))
    .sort((a, b) => a.noise - b.noise || a.i - b.i)

  // Spend the budget on distinct *titles* before spellings of one title.
  //
  // A flat ranking gives near-identical variants near-identical scores, so a show with
  // one heavily-permuted name eats the whole budget with it: Mushoku Tensei II Part 2
  // generates 96 titles and the 14 picked were seven "Jobless Reincarnation" spellings
  // (Season 2 / S2 / (2024) / Cour 2) plus a Spanish one — the romaji Erai-raws actually
  // uses never made the cut. Grouping by the name underneath the season/part/year
  // markers and taking one per family per round fixes that without ranking changes.
  const familyKey = (t) => foldAlnum(
    String(t)
      .replace(/\b(?:season|part|cour)\s*\d{1,2}\b/gi, ' ')
      .replace(/\b\d(?:st|nd|rd|th)\s+seasons?\b/gi, ' ')
      .replace(/\bS\d{1,2}\b/g, ' ')
      .replace(/\(?\b(?:19|20)\d{2}\b\)?/g, ' ')
  )
  // Two kinds of penalty live in that score and they must not be treated alike. The
  // explicit demotions (locale gloss, flood-prone, glued dump — 350 and up) mean "this
  // title is worse". The incidental ones (+120 single token, +80 over eight tokens) mean
  // "slightly awkward shape" — and an 80 for one extra word was enough to bury the
  // romaji under ten permutations of the English name. Only real demotions outrank
  // covering another title; below that, family diversity wins.
  const DEMOTED = 300
  /** @type {Map<string, number>} */
  const familySeen = new Map()
  const spread = ranked.map((r) => {
    const key = familyKey(r.t) || r.t.toLowerCase()
    const repeat = familySeen.get(key) || 0
    familySeen.set(key, repeat + 1)
    return { ...r, repeat, tier: r.noise >= DEMOTED ? 1 : 0 }
  })
  spread.sort((a, b) =>
    a.tier - b.tier || a.repeat - b.repeat || a.noise - b.noise || a.i - b.i
  )

  const out = []
  const seen = new Set()
  for (const { t } of spread) {
    const k = t.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(t)
    if (out.length >= max) break
  }
  if (!out.length) {
    for (const t of list) {
      const k = t.toLowerCase()
      if (seen.has(k)) continue
      seen.add(k)
      out.push(t)
      if (out.length >= max) break
    }
  }
  return out
}

/**
 * Nyaa's real ceiling, measured rather than assumed.
 *
 * This constant used to be 1 800 on the belief that Nyaa answered to ~1 900 encoded
 * characters and only refused past ~2 500. It does not. Probing `?page=rss` directly with
 * realistically shaped queries — quoted multi-word phrases OR'd together — the same query
 * returns 200 six times out of six at a request URL of 1 067 characters and 400 six times
 * out of six at 1 153. Nothing about it is intermittent, and no `Retry-After` or 429 is
 * involved; it is a hard refusal.
 *
 * The old value let queries through at a request URL of ~1 838, well past that cliff, and a
 * refused query contributes nothing at all. In a 2 345-entry sweep, 171 queries came back
 * 400 across 155 distinct entries — 168 of them at a URL of 1 000 characters or more, with
 * a median of 1 789, which is exactly the old cap doing what it was told. Those entries
 * searched with one of their query roles silently contributing zero rows.
 *
 * 820 encoded keeps the request URL near 860 — inside the range that answered on every
 * shape tried, including CJK titles, whose characters cost nine encoded bytes each.
 *
 * Length is only one bound. The binding one is still the feed itself: a response is capped
 * at 75 newest rows, which every OR'd phrase competes for. Extra titles cost no request,
 * but past roughly a dozen they start evicting the rows that actually matched.
 */
const MAX_ENCODED_QUERY = 820
const MAX_OR_TITLES = 14

/** Anchoring multiplies each title by three forms, so far fewer titles fit a query. */
const MAX_ANCHORED_TITLES = 6

/** Release-format words every pack carries, used to narrow a saturated bare query. */
const PACK_TOKENS = ['batch', 'complete', 'BD', 'DVD']

/** How a release names an extra, whether it ships alone or inside the series pack. */
const EXTRAS_TOKENS = ['OVA', 'OVAs', 'OAD', 'ONA', 'ONAs', 'Special', 'Specials']
/** Trailing marker that makes an entry an extra of some parent series. */
const EXTRAS_SUFFIX_RE =
  /[\s:_-]+(?:OVAs?|OADs?|OAVs?|Specials?|SPs?|Tokubetsu[- ]?hen|特別編|ONA|Picture Drama|Recap|Mini(?:\s+Anime)?|minis?|ミニ(?:アニメ)?)\s*$/iu
/**
 * Explicit title evidence that an untyped target is an extra of its parent series.
 *
 * `GrabTarget.format` is normally authoritative, but older/synthetic callers can omit it.
 * A trailing OVA/Special-style marker is enough fallback evidence; `Gaiden`, `Interlude`, and
 * `Kansoukyoku` are deliberately excluded because they also name ordinary TV spin-offs.
 */
const EXPLICIT_EXTRAS_TARGET_TAIL_RE = EXTRAS_SUFFIX_RE
/**
 * Mid-title specials: `Dr. STONE Special Episode – RYUSUI`. Trailing-only suffix
 * matching misses these, so extras-parent Nyaa queries never fire.
 */
const EXTRAS_INLINE_RE = /[\s:_-]+Special(?:\s+Episode)?(?:\s*[-–:].*)?$/i
/** Side-story / gaiden entries published under the parent franchise name. */
const EXTRAS_GAIDEN_RE = /\s*[:：]?\s*Gaiden(?:\s*[:：].*)?$/i
/** Interlude / Kansoukyoku mid-arc OVAs (`RahXephon Kansoukyoku: …`). */
const EXTRAS_INTERLUDE_RE =
  /\s*[:：]?\s*(?:Interlude|Kansoukyoku|間奏曲)(?:\s*[:：/\-].*)?$/iu

/**
 * Whether the target's own title explicitly identifies it as an extra when its AniList
 * format is unavailable.
 *
 * @param {string[]} titles
 * @returns {boolean}
 */
export function targetExplicitlyNamesExtra (titles) {
  return (titles || []).some((title) => {
    const s = String(title || '').trim()
    return EXPLICIT_EXTRAS_TARGET_TAIL_RE.test(s) || EXTRAS_INLINE_RE.test(s)
  })
}

/**
 * Whether it is valid to search/match an entry under its parent series plus an extras marker.
 *
 * This must be shared by query construction and resolution: producing a parent-OVA query for
 * a TV Gaiden target spends one of Nyaa's capped result slots on candidates the resolver must
 * reject, while a missing format on a clearly named `… OVA` entry is still legitimate.
 *
 * @param {{ format?: string | null, titles?: string[] | null }} target
 * @returns {boolean}
 */
export function targetCanUseExtrasParent (target) {
  const format = String(target?.format || '').toUpperCase()
  if (['OVA', 'ONA', 'SPECIAL'].includes(format)) return true
  return !format && targetExplicitlyNamesExtra(target?.titles || [])
}

/**
 * Which kind of extra the AniList entry is, from its own title suffix.
 *
 * Databases split these cleanly — Mob Psycho mini (SPECIAL, 6×7min) is not the
 * REIGEN OVA (OVA, 1×60min) — but parent-pack search collapses both onto
 * "Mob Psycho + OVA|Special". The kind decides which pack marker is allowed.
 *
 * @param {string[]} titles
 * @returns {'mini' | 'ova' | 'oad' | 'ona' | 'special' | 'picture_drama' | 'recap' | null}
 */
export function extrasKindFromTitles (titles) {
  for (const title of titles || []) {
    const s = String(title || '')
    // `Mini Anime` is AniList's usual spelling; bare `mini` is the short scene form.
    // Match the longer form first so the suffix is not left as leftover "Anime".
    if (
      /[\s:_-]+mini(?:\s+anime)?\s*$/i.test(s) ||
      /ミニアニメ\s*$/u.test(s) ||
      /ミニ\s*$/u.test(s)
    ) {
      return 'mini'
    }
    if (/[\s:_-]+picture\s*dramas?\s*$/i.test(s)) return 'picture_drama'
    if (/[\s:_-]+recaps?\s*$/i.test(s)) return 'recap'
    if (/[\s:_-]+OADs?\s*$/i.test(s)) return 'oad'
    if (/[\s:_-]+ONAs?\s*$/i.test(s)) return 'ona'
    if (/[\s:_-]+OVAs?\s*$/i.test(s)) return 'ova'
    if (EXTRAS_GAIDEN_RE.test(s) || /\bGaiden\b/i.test(s)) return 'ova'
    if (EXTRAS_INTERLUDE_RE.test(s) || /\bInterlude\b/i.test(s) || /\bKansoukyoku\b/i.test(s)) {
      return 'ova'
    }
    if (/[\s:_-]+(?:Specials?|SPs?|Tokubetsu[- ]?hen|特別編)\s*$/iu.test(s)) return 'special'
    if (/[\s:_-]+Pilots?\s*$/i.test(s)) return 'pilot'
    if (EXTRAS_INLINE_RE.test(s)) return 'special'
  }
  return null
}

/**
 * Whether a release line declares the extras kind the target needs.
 *
 * Mini shorts ship as "… mini" or inside "Specials" packs. A pack that only
 * advertises OVA is almost always a different work (REIGEN for Mob Psycho).
 *
 * @param {string} line
 * @param {'mini' | 'ova' | 'oad' | 'ona' | 'special' | 'picture_drama' | 'recap' | null} kind
 * @returns {boolean}
 */
export function releaseMatchesExtrasKind (line, kind) {
  const s = String(line || '')
  if (!kind) {
    return /\b(?:OVAs?|OADs?|ONAs?|Specials?|SPs?\b|S00E\d{1,3}|Extras?|minis?)\b/i.test(s)
  }
  if (kind === 'mini') {
    if (/\bminis?\b/i.test(s) || /ミニ/.test(s)) return true
    // BD "Specials" compilations hold the short mini episodes; bare OVA does not.
    if (/\bSpecials?\b/i.test(s)) return true
    return false
  }
  if (kind === 'ova' || kind === 'oad') {
    return /\b(?:OVAs?|OADs?|S00E\d{1,3})\b/i.test(s)
  }
  if (kind === 'ona') {
    return /\b(?:ONAs?|S00E\d{1,3}|Specials?|Extras?)\b/i.test(s)
  }
  if (kind === 'special') {
    // Series packs often label extras as "+ OVA" even when AniList calls the entry
    // Specials (Wandering Son Season 1 + OVA ↔ Hourou Musuko Specials).
    return /\b(?:Specials?|SPs?\b|S00E\d{1,3}|Extras?|minis?|OVAs?|OADs?|ONAs?)\b/i.test(s)
  }
  if (kind === 'picture_drama') {
    return /\bpicture\s*dramas?\b/i.test(s) || /\bSpecials?\b/i.test(s) || /\bS00E\d{1,3}\b/i.test(s)
  }
  if (kind === 'pilot') {
    return /\b(?:Pilots?|Specials?|Extras?)\b/i.test(s)
  }
  if (kind === 'recap') {
    return /\brecaps?\b/i.test(s) || /\bSpecials?\b/i.test(s)
  }
  return false
}

/**
 * Parent-series pack title check for an extras target.
 *
 * Stripping "mini" / "OVA" from the AniList title often drops a franchise number the
 * release still carries (`Mob Psycho mini` → parent `Mob Psycho`, release
 * `Mob Psycho 100 Specials`). Exact fold equality then fails the short-title gate;
 * a prefix match recovers those packs without accepting unrelated shows.
 *
 * @param {string} line
 * @param {string[]} parents
 * @returns {boolean}
 */
export function releaseMatchesExtrasParent (line, parents) {
  if (releaseMatchesTargetTitles(line, parents, {})) return true
  const rf = foldAlnum(latinMatchForm(line) || line)
  if (!rf) return false
  for (const parent of parents || []) {
    const pf = foldAlnum(parent)
    // DearS (5) and similar short parents still head "DearS Anime Complete (Special…)".
    // Digit franchise heads (`2.43`) are shorter still but appear mid-line after the group.
    if (pf.length >= 5 && rf.startsWith(pf)) return true
    if (/^\d{2,4}$/.test(pf) && rf.includes(pf)) return true
  }
  return false
}

/**
 * The parent series name of an OVA / Special / ONA entry.
 *
 * AniList gives extras their own entry, but releases almost never do: the OVA ships
 * inside the season pack ("Net-juu no Susume S01 + OVA", "Laid-Back Camp [Season 1-3 +
 * Movie + Specials]") or under TVDB season-zero numbering ("… S00E01"). Searching the
 * extra's own title finds nothing — every one of these returns zero rows on its own
 * name. The parent's name plus an extras marker finds all of them.
 *
 * @param {string[]} titles
 * @returns {string[]}
 */
export function extrasParentTitles (titles) {
  /** @type {string[]} */
  const out = []
  const seen = new Set()
  for (const title of titles || []) {
    const s = String(title || '')
    let parent = ''
    if (EXTRAS_SUFFIX_RE.test(s)) {
      parent = s.replace(EXTRAS_SUFFIX_RE, '').trim()
    } else if (EXTRAS_INLINE_RE.test(s)) {
      parent = s.replace(EXTRAS_INLINE_RE, '').trim()
    } else if (EXTRAS_GAIDEN_RE.test(s) || /\bGaiden\b/i.test(s)) {
      parent = s.replace(EXTRAS_GAIDEN_RE, '').replace(/\s+Gaiden\b.*$/i, '').trim()
    } else if (EXTRAS_INTERLUDE_RE.test(s)) {
      parent = s.replace(EXTRAS_INTERLUDE_RE, '').trim()
    } else if (/\bInterlude\b/i.test(s)) {
      parent = s.replace(/\s*[:：]?\s*Interlude\b.*$/i, '').trim()
    } else if (/\bKansoukyoku\b/i.test(s)) {
      parent = s.replace(/\s*[:：]?\s*Kansoukyoku\b.*$/i, '').trim()
    } else if (/[\s:_-]+Pilots?\s*$/i.test(s)) {
      parent = s.replace(/[\s:_-]+Pilots?\s*$/i, '').trim()
    } else {
      continue
    }
    const key = foldAlnum(parent)
    // Digit franchise heads (`2.43 Mini Anime`) fold to 3 chars; still distinctive.
    if (!key || seen.has(key)) continue
    if (key.length < 4 && !/^\d{2,4}$/.test(key)) continue
    seen.add(key)
    out.push(parent)
  }
  // Once any marker produced a parent, peel colon-heads from sibling titles too
  // (`Attack on Titan: No Regrets` beside `Shingeki no Kyojin Gaiden: …`).
  if (out.length) {
    for (const title of titles || []) {
      const s = String(title || '').trim()
      const m = s.match(/^([^:]{6,}?)\s*[:：]\s+\S/)
      if (!m) continue
      const parent = m[1].trim()
      // Skip heads that still look like the extra (`RahXephon Interlude`).
      if (EXTRAS_INTERLUDE_RE.test(parent) || /\b(?:Gaiden|Interlude|Kansoukyoku)\b/i.test(parent)) {
        continue
      }
      const key = foldAlnum(parent)
      if (!key || seen.has(key)) continue
      if (key.length < 4 && !/^\d{2,4}$/.test(key)) continue
      seen.add(key)
      out.push(parent)
    }
  }
  return out
}

/**
 * Names for the *parent season* of a cour-split entry.
 *
 * AniList gives a split-cour its own entry that restarts at episode 1, but most scene
 * groups never split the cour: the same episode ships as `Mushoku Tensei S2 - 13` and
 * `Mahoutsukai no Yome S2 - 24`, counting straight through the season. None of the
 * Part-2 spellings match those, so whole release groups were invisible on exactly the
 * shows AniList splits.
 *
 * Two shapes are emitted per title, because groups shorten differently: the full body
 * with the season marker, and the franchise head before the subtitle with it. Both are
 * season-marked, so neither is the unmarked head that `isUnmarkedSequelHead` drops.
 *
 * @param {string[]} titles
 * @param {number} season
 * @returns {string[]}
 */
export function parentSeasonTitles (titles, season) {
  const n = Number(season)
  if (!Number.isFinite(n) || n < 2) return []
  /** @type {string[]} */
  const out = []
  const seen = new Set()
  const add = (stem) => {
    const body = String(stem || '')
      .replace(/\s+/g, ' ')
      .replace(/[\s:,-]+$/, '')
      .trim()
    if (body.length <= 3) return
    for (const form of [`${body} S${n}`, `${body} Season ${n}`]) {
      const key = foldAlnum(form)
      if (!key || seen.has(key)) continue
      seen.add(key)
      out.push(form)
    }
  }
  for (const title of titles || []) {
    // Strip the cour marker and any season wording — what is left names the season.
    const body = String(title)
      .replace(/\b(?:part|cour)\s*\d{1,2}\b/gi, ' ')
      .replace(/\b\d(?:st|nd|rd|th)\s+seasons?\b/gi, ' ')
      .replace(/\bseasons?\s*\d{1,2}\b/gi, ' ')
      .replace(/\bS\d{1,2}\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!body) continue
    add(body)
    // Franchise head — "Mushoku Tensei" out of "Mushoku Tensei: Jobless Reincarnation".
    const head = body.split(/\s*[:：]\s*|\s+[-–]\s+/)[0]
    if (head && head !== body) add(head)
  }
  return out
}

/**
 * Phrases that pin a title directly against its episode number.
 *
 * Two different things flood the 75-row feed, and one phrase shape fixes both.
 *
 * A *title* floods when it is one word: Nyaa prefix-matches the last term of a phrase,
 * and a one-word phrase is all last-term, so `"magi"` returns Magic / Magister /
 * Magilumiere. An *episode* floods when the bare number is the only thing narrowing a
 * franchise that has newer seasons: `("Dr. STONE") (01|S01E01)` returns 75 rows of S3
 * and S4 batches, because the feed is newest-first and `01` matches `(01-24)`.
 *
 * Writing the number into the phrase fixes both — it restores the anchor for the short
 * title and forces episode adjacency for the long one. `"Another - 01"` returns 18
 * on-target rows against 75 of "…in Another World"; `"Dr. STONE - 01"` returns 11
 * against zero usable.
 *
 * One-word titles sort first because they are the ones that cannot work unanchored.
 *
 * @param {string[]} titles already-picked titles
 * @param {number[]} episodes
 * @param {number} [season]
 * @returns {string[]} quoted phrases
 */
export function anchoredEpisodePhrases (titles, episodes, season) {
  const sPad = String(Math.max(1, Number(season) || 1)).padStart(2, '0')
  const isOneWord = (t) => tokenSignature(t).split(' ').filter(Boolean).length === 1
  // Trailing punctuation sits between the title and the number and breaks the very
  // adjacency the phrase exists to assert ("Akuyaku Reijou. - 01" matches nothing).
  const anchorBase = (t) => String(t || '').replace(/[\s.:;,!?·・-]+$/u, '').trim()

  // Anchoring triples the cost of a title, so alternate spellings that fold to the
  // same key ("I'm in Love…" / "Im in Love…" / "i m in love…") are pure waste here —
  // three slots for one title, crowding out the spelling that actually matches.
  /** @type {string[]} */
  const distinct = []
  const keys = new Set()
  for (const t of titles || []) {
    const base = anchorBase(t)
    const key = foldAlnum(base)
    if (!key || keys.has(key)) continue
    keys.add(key)
    distinct.push(base)
  }
  const ranked = [
    ...distinct.filter(isOneWord),
    ...distinct.filter((t) => !isOneWord(t))
  ].slice(0, MAX_ANCHORED_TITLES)

  /** @type {string[]} */
  const out = []
  const seen = new Set()
  for (const title of ranked) {
    for (const value of episodes || []) {
      const n = Number(value)
      if (!Number.isFinite(n) || n <= 0) continue
      const pad = String(n).padStart(2, '0')
      for (const form of [`${title} - ${pad}`, `${title} ${pad}`, `${title} S${sPad}E${pad}`]) {
        const phrase = quoteOrTitle(form)
        if (!phrase || seen.has(phrase)) continue
        seen.add(phrase)
        out.push(phrase)
      }
    }
  }
  return out
}

/**
 * Group phrases into as many queries as it takes to ask all of them.
 *
 * This used to be a truncation: phrases were appended until the next one would breach the
 * length budget and the rest were dropped on the floor. That silently discarded the tail of
 * the list — and because one-word titles are deliberately sorted first, the discarded tail
 * was the multi-word alternates, which are the spellings a release is most likely to use.
 *
 * Splitting instead costs one extra request per overflowing entry and asks every phrase that
 * was worth generating. `MAX_ANCHORED_TITLES` already bounds the input, so this is two or
 * three queries in the worst case, not an unbounded fan-out.
 *
 * A single phrase longer than the whole budget is still emitted alone rather than dropped:
 * it may well be refused, but silently never asking is the worse failure, and the caller
 * logs a refusal.
 *
 * @param {string[]} phrases quoted, `|`-joinable
 * @returns {string[]} each a complete query within the length budget
 */
export function chunkPhraseQueries (phrases) {
  /** @type {string[]} */
  const queries = []
  /** @type {string[]} */
  let current = []
  for (const phrase of phrases || []) {
    if (!phrase) continue
    if (!current.length) {
      current.push(phrase)
      continue
    }
    if (encodeURIComponent([...current, phrase].join('|')).length > MAX_ENCODED_QUERY) {
      queries.push(current.join('|'))
      current = [phrase]
      continue
    }
    current.push(phrase)
  }
  if (current.length) queries.push(current.join('|'))
  return queries
}

/**
 * Build one Nyaa query: phrase-OR over titles, AND'd with an OR of episode tokens.
 *
 * `("Title A"|"Title B") (01|S02E01)` — a space between the two groups is AND, so
 * every returned row is on-title, and every episode naming style the target could
 * carry is covered by the same request.
 *
 * @param {string[]} titles
 * @param {{ episodes?: number[], maxTitles?: number, seasonHint?: number }} [opts]
 * @returns {{ q: string, titles: string[], httpEstimate: number }}
 */
export function buildBaselineOrQuery (titles, opts = {}) {
  const maxTitles = Math.max(1, Math.min(Number(opts.maxTitles) || MAX_OR_TITLES, MAX_OR_TITLES))
  const ranked = pickTitlesForOr(titles, maxTitles, {
    seasonHint: opts.seasonHint,
    partHint: opts.partHint
  })
  const tokens = episodeTokens(opts.episodes || [], opts.seasonHint)
  // A group holding nothing but phrases matches zero rows on Nyaa; the parentheses
  // are only valid when a second AND'd group follows them.
  const assemble = (quoted) => (tokens.length
    ? `(${quoted.join('|')}) (${tokens.join('|')})`
    : quoted.join('|'))

  /** @type {string[]} */
  const quoted = []
  const seenPhrases = new Set()
  /** @type {string[]} */
  const picked = []
  // Least noisy titles first, so a length cutoff drops the weakest alternatives.
  for (const title of ranked) {
    const phrase = quoteOrTitle(title)
    if (!phrase || seenPhrases.has(phrase.toLowerCase())) continue
    seenPhrases.add(phrase.toLowerCase())
    if (quoted.length && encodeURIComponent(assemble([...quoted, phrase])).length > MAX_ENCODED_QUERY) {
      break
    }
    quoted.push(phrase)
    picked.push(title)
  }
  if (!quoted.length) return { q: '', titles: [], httpEstimate: 0 }

  return { q: assemble(quoted), titles: picked, httpEstimate: 1 }
}

/**
 * Release names from the years when spaces were written as underscores
 * (`[Coalgirls]_Mai_Otome_(960x720_Blu-Ray_FLAC)`). Nyaa indexes the underscore-joined run
 * as one token, so the phrase `"mai otome"` never reaches it (verified 2026-10-09: 13 rows,
 * none of them underscored) while the phrase `"Mai_Otome"` does (2 rows, both of them). It
 * is a shape of the release name, not of any group or show, and it belongs to an era: the
 * year bound keeps the request off shows too new to have been released that way.
 */
const UNDERSCORE_ERA_MAX_YEAR = 2012
const MAX_UNDERSCORE_PHRASES = 3
const MAX_OWN_HEAD_PHRASES = 3

/**
 * The underscore-joined spelling of a multi-word latin title, or '' when it has none.
 * `Mai-Otome` and `mai otome` both give a `Mai_Otome`-style run; Nyaa matches it
 * case-insensitively. Single words and year-tagged spellings have no distinct form.
 * @param {string} title
 * @returns {string}
 */
export function underscoreJoinedTitle (title) {
  const s = String(title || '').trim()
  if (!s || hasYearSearchTag(s) || !isLatinSearchable(s)) return ''
  const words = s
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/['’`]+/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
  return words.length >= 2 ? words.join('_') : ''
}

/**
 * The token run Nyaa reads from a quoted phrase: punctuation drops out, except a hyphen or
 * underscore inside a word, which stays part of that word (see nyaa-query-semantics).
 * @param {string} title
 */
function nyaaPhraseKey (title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, ' ')
    .replace(/(^|\s)[-_]+|[-_]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * The entry's own catalogue names (AniList title, English, display and mapping titles),
 * through the same hygiene as every other query title — never the generated spellings.
 * @param {import('./types.js').GrabTarget} target
 * @returns {string[]}
 */
function ownCatalogTitles (target) {
  return createBaselineTitles([
    target?.title,
    target?.english,
    target?.displayTitle,
    ...(target?.searchPriority || []),
    ...(target?.mappingTitles || [])
  ].filter(Boolean))
}

/**
 * Lowercase latin words of a title, apostrophes folded away ("King's" -> "kings").
 * @param {string} title
 * @returns {string[]}
 */
function headWords (title) {
  return String(title || '')
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/['’`]+/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/** Words that name an extra work of a title rather than a different one. */
const EXTRA_WORK_WORDS = new Set(['ova', 'ovas', 'oav', 'oad', 'ona', 'special', 'specials', 'sp', 'movie', 'film'])
const ROMAN_NUMERAL = /^(?:i{1,3}|iv|v|vi{1,3}|ix|x)$/

/**
 * A word that only numbers or labels an installment: `2`, `II`, `OVA`, `Season`.
 * @param {string} word
 */
function isInstallmentWord (word) {
  return /^\d+(?:st|nd|rd|th)?$/.test(word) || ROMAN_NUMERAL.test(word) ||
    EXTRA_WORK_WORDS.has(word) || /^(?:season|seasons|part|cour|chapter|final|zoku|tv)$/.test(word)
}

/**
 * `longer` is `shorter` plus at least one more word.
 * @param {string[]} longer
 * @param {string[]} shorter
 */
function extendsWords (longer, shorter) {
  return shorter.length > 0 && longer.length > shorter.length && shorter.every((w, i) => longer[i] === w)
}

/**
 * The entry's own name, for a finished sequel whose own name carries no season marker.
 *
 * `pickTitlesForOr` drops an unmarked head whenever a season-marked spelling of it exists,
 * because a franchise head matches every season. But the marked spelling can be one the
 * target builder synthesised: "Comic Party Revolution" is the second Comic Party series and
 * is searched as `comic party revolution S2` / `… 2nd Season`, names nobody released it
 * under — so its only English release (`[Exiled-Destiny] Comic Party Revolution v2`) was
 * never asked for.
 *
 * Only a name the entry's relations prove distinct qualifies. A related entry's title must
 * be a strict word prefix of it ("Comic Party" -> "Comic Party Revolution"), so the related
 * list provably holds a shorter franchise name and this one adds its own words. Without
 * that proof an unmarked own name may be the franchise head itself: the English name of
 * Captain Tsubasa: Road to 2002 is "Captain Tsubasa", and its related list never names the
 * 1983 root. So:
 *  - no related list (the manual-search target carries none), no head;
 *  - a live or unclassified show, no head — its own episodes fill the feed already;
 *  - the added words must not merely number or label an installment (`Senran Kagura 2`,
 *    `Yami Shibai 8`, `… OVA`): a bare trailing number is no season marker to
 *    `hasSeasonMarker` but is one to every release name;
 *  - a related title that extends the name with a work of its own (`… Season 2`, a sequel
 *    subtitle) makes it a head again; only an extra-work label (`… OVA`) is let through,
 *    because the identity checks already part OVA from TV;
 *  - the phrase must be two Nyaa tokens or more, since a one-token phrase prefix-matches
 *    (nyaa-query-semantics).
 * @param {import('./types.js').GrabTarget} target
 * @param {string[]} titles
 * @returns {string[]}
 */
export function ownNameSequelHeads (target, titles) {
  if (!(Number(target?.seasonHint) > 1)) return []
  if (target?.airing !== false) return []
  if (!Array.isArray(target?.relatedTitles) || !target.relatedTitles.length) return []
  const relatedNames = target.relatedTitles
    .flatMap((r) => r?.titles || [])
    .map((t) => String(t || ''))
    .filter(Boolean)
  const related = new Set(relatedNames.map((t) => foldAlnum(t)).filter(Boolean))
  const relatedWords = relatedNames.map(headWords).filter((w) => w.length)
  const own = ownCatalogTitles(target)
  const pool = [...new Set([...(titles || []), ...own])]
  const seen = new Set()
  const heads = own.filter((t) => {
    if (hasSeasonMarker(t) || hasPartMarker(t) || hasYearSearchTag(t)) return false
    if (!isLatinSearchable(t)) return false
    const k = foldAlnum(t)
    if (!k || related.has(k)) return false
    if (!isUnmarkedSequelHead(t, pool)) return false
    const words = headWords(t)
    // A one- or two-letter tail (`… Revenge R`) may not survive Nyaa's tokenizer, which would
    // leave the related name itself as the phrase — so a three-letter word must carry it.
    const proven = relatedWords.some((rw) => {
      if (!extendsWords(words, rw)) return false
      const tail = words.slice(rw.length)
      return !tail.some(isInstallmentWord) && tail.some((w) => w.length >= 3)
    })
    if (!proven) return false
    const headOfRelated = relatedWords.some((rw) =>
      extendsWords(rw, words) && !rw.slice(words.length).every((w) => EXTRA_WORK_WORDS.has(w)))
    if (headOfRelated) return false
    // "Welcome home, Minami-ke!" and "Welcome home, Minami-ke" are one phrase to Nyaa.
    const key = nyaaPhraseKey(t)
    if (!key || key.split(' ').length < 2 || seen.has(key)) return false
    seen.add(key)
    return true
  })
  return heads.length ? pickTitlesForOr(heads, MAX_OWN_HEAD_PHRASES, { seasonHint: 1 }) : []
}

/**
 * A phrase-OR of the spellings `or_bare` does not carry: the own-name heads of a finished
 * sequel (`ownNameSequelHeads`) and, for a show from the underscore era, the
 * underscore-joined spellings of its own names. The caller asks it as its own request or,
 * when it holds underscore spellings only, folds it into `or_bare`. Unparenthesised on
 * purpose — a parenthesised group of phrases with nothing AND'd after it returns zero rows.
 *
 * A live show is left out: its feed is newest-first and its own episodes already fill it
 * through the episode queries. Every row this returns still goes through the usual
 * identity checks; this only decides what is asked.
 * @param {import('./types.js').GrabTarget} target
 * @param {string[]} titles
 * @param {{ titles?: string[] }} bare the `or_bare` build; its unmarked titles back up the own names
 * @returns {{ q: string, titles: string[], heads: number }} `heads` counts the own-name heads in front
 */
export function buildBareAltSpellingQuery (target, titles, bare) {
  if (target?.airing === true) return { q: '', titles: [], heads: 0 }
  const heads = ownNameSequelHeads(target, titles)
  /** @type {string[]} */
  const phrases = [...heads]
  const y = Number(target?.year)
  if (Number.isFinite(y) && y >= 1960 && y <= UNDERSCORE_ERA_MAX_YEAR) {
    // Own names first. A sequel's `or_bare` titles are mostly generated season spellings
    // ("… 2nd Season"), which no underscore-era release was ever named after.
    //
    // A sequel's own unmarked names are its franchise head as often as not ("K-ON!!" is
    // `K_ON` to Nyaa, and `[Chihiro]_K-ON!_` is the first season), so for a sequel only a
    // name the spaced queries already ask is joined: a proven own-name head, or a title
    // `or_bare` itself carries. The underscore spelling never asks for a name nobody did.
    const bareTitles = (bare?.titles || []).filter((t) => !hasSeasonMarker(t))
    const bareKeys = new Set(bareTitles.map((t) => foldAlnum(t)).filter(Boolean))
    const sequel = Number(target?.seasonHint) > 1
    const sources = [
      ...heads,
      ...ownCatalogTitles(target).filter((t) => !sequel || bareKeys.has(foldAlnum(t))),
      ...bareTitles
    ]
    const seen = new Set()
    for (const t of sources) {
      if (seen.size >= MAX_UNDERSCORE_PHRASES) break
      const joined = underscoreJoinedTitle(t)
      if (!joined || seen.has(joined.toLowerCase())) continue
      seen.add(joined.toLowerCase())
      phrases.push(joined)
    }
  }
  // R202-1: Japanese Romaji compound-suffix hyphenation alt-spellings (`Kanojotachi` <-> `Kanojo-tachi`,
  // `Oji-san` -> `Ojisan`, `Onee-san` -> `Oneesan`). Nyaa keeps hyphens inside words as distinct tokens
  // (`nyaaPhraseKey`), so a release spelling `Ano Hi no Kanojo-tachi` is invisible to `"ano hi no kanojotachi"`.
  const bareKeysForHyphen = new Set((bare?.titles || []).map(nyaaPhraseKey).filter(Boolean))
  const sequelHyphen = Number(target?.seasonHint) > 1
  let hyphenAdded = 0
  for (const t of ownCatalogTitles(target)) {
    if (hyphenAdded >= 2) break
    if (sequelHyphen && hasSeasonMarker(t)) continue
    const variants = []
    if (/\b[a-z]{4,}tachi\b/i.test(t)) {
      variants.push(t.replace(/\b([a-z]{4,})(tachi)\b/gi, '$1-$2'))
    }
    if (/\b[a-z]{3,}-(?:tachi|san|chan|kun|sama)\b/i.test(t)) {
      variants.push(t.replace(/\b([a-z]{3,})-(tachi|san|chan|kun|sama)\b/gi, '$1$2'))
    }
    // R419-2: Japanese Romaji compound-kanji space-split alt-spellings (`Yoroi Shinden` <-> `Yoroi Shin Den`,
    // `Gaiden` <-> `Gai Den`, `Retsuden` <-> `Retsu Den`, `Seiden` <-> `Sei Den`).
    if (/\b(?:shin|gai|retsu|sei)den\b/i.test(t)) {
      variants.push(t.replace(/\b(shin|gai|retsu|sei)(den)\b/gi, '$1 $2'))
    }
    if (/\b(?:shin|gai|retsu|sei)\s+den\b/i.test(t)) {
      variants.push(t.replace(/\b(shin|gai|retsu|sei)\s+(den)\b/gi, '$1$2'))
    }
    for (const v of variants) {
      if (hyphenAdded >= 2) break
      const vk = nyaaPhraseKey(v)
      if (!vk || vk === nyaaPhraseKey(t) || bareKeysForHyphen.has(vk)) continue
      bareKeysForHyphen.add(vk)
      phrases.push(v)
      hyphenAdded++
    }
  }
  /** @type {string[]} */
  const quoted = []
  /** @type {string[]} */
  const picked = []
  const seenPhrase = new Set()
  for (const t of phrases) {
    const phrase = quoteOrTitle(t)
    const key = nyaaPhraseKey(t)
    if (!phrase || !key || seenPhrase.has(key)) continue
    if (quoted.length && encodeURIComponent([...quoted, phrase].join('|')).length > MAX_ENCODED_QUERY) break
    seenPhrase.add(key)
    quoted.push(phrase)
    picked.push(t)
  }
  return { q: quoted.join('|'), titles: picked, heads: picked.filter((t) => heads.includes(t)).length }
}

/** The pack words a franchise head is asked with: only those naming a multi-episode release (`BD` / `DVD` would match every season's rip). */
const FRANCHISE_PACK_TOKENS = ['batch', 'complete']

/**
 * The franchise heads of a finished sequel: the related works' names its own names carry, for the packs named after the franchise
 * ("[HorribleSubs] Gintama (317-353) (Batch)", "[DB] Vinland Saga (Season 1+2+ONA) (Batch)").
 *
 * `ownNameSequelHeads` drops an own head that equals a related work's name (that name matches every season), and the sequel's
 * `or_bare` / `or_pack` carry its season-marked spellings, so such a pack is never asked (index F26, 2026-11-04: of 50 finished shows,
 * 3 had own-work packs holding episode 1 that no query reached; a traced replay showed none of them fetched). AND'd with batch words
 * only, the franchise name narrows to its packs; every row it returns still goes through the identity, which must prove the target's
 * episode inside a multi-season pack (the wrong-season risk), so this only decides what is asked.
 *
 * A related name is a head when one of the sequel's own names IS that name, or that name plus installment words only ("Vinland Saga
 * Season 2", "Re:Zero … 2nd Season"; a spin-off's longer title is no head). Marked names (a season, a part, a year) are never heads.
 * @param {import('./types.js').GrabTarget} target
 * @param {string[]} titles
 * @returns {string[]}
 */
export function franchisePackHeads (target, titles) {
  if (!(Number(target?.seasonHint) > 1) || target?.airing !== false) return []
  if (!Array.isArray(target?.relatedTitles) || !target.relatedTitles.length) return []
  const own = [...new Set([...(titles || []), ...ownCatalogTitles(target)])].map(headWords).filter((w) => w.length)
  const seen = new Set()
  const heads = []
  for (const t of target.relatedTitles.flatMap((r) => r?.titles || []).map((x) => String(x || ''))) {
    if (!t || hasSeasonMarker(t) || hasPartMarker(t) || hasYearSearchTag(t) || !isLatinSearchable(t)) continue
    const words = headWords(t)
    if (!words.length) continue
    const carried = own.some((o) => (o.length === words.length && o.every((w, i) => w === words[i])) ||
      (extendsWords(o, words) && o.slice(words.length).every(isInstallmentWord)))
    if (!carried) continue
    const key = nyaaPhraseKey(t)
    if (!key || seen.has(key)) continue
    seen.add(key)
    heads.push(t)
  }
  return heads.slice(0, MAX_OWN_HEAD_PHRASES)
}

/**
 * Miss-fallback queries for a finished sequel whose continuous pack is named only by the first season's plain title
 * (`[HGS-Renc] Sonic X [BD480i][AV1]` for Sonic X Season 2, `[Ohys-Raws] Kiratto Pri-chan` for Kiratto Pri-chan 2 and 3).
 * Asked by `cascadeSearch.js` ONLY once the entry's own queries, hybrid stems, language fallback and parent stems all returned
 * nothing acceptable, so an entry that already has season-specific releases pays zero requests and never moves to whole-franchise packs.
 * @param {any} target
 * @param {Array<{ q?: string, role?: string }>} [existingSpecs]
 * @returns {Array<{ q: string, role: string }>}
 */
export function buildSequelRunFallbackQueries (target, existingSpecs = []) {
  return sequelRunFallbackQueriesOf(target, existingSpecs)
}

/** `buildSequelRunFallbackQueries`, inside the search reading. @param {any} target @param {any[]} existingSpecs */
function sequelRunFallbackQueriesOf (target, existingSpecs) {
  if (target?.airing !== false) return []
  const chainPrior = Number(target?.chainEpisodes)
  if (!(Number(target?.seasonHint) > 1 || chainPrior > 0)) return []
  const titles = rawTitlesFromTarget(target)
  const ownFolded = [...new Set([...titles, ...ownCatalogTitles(target)].map(foldAlnum).filter(Boolean))]
  const bareAsked = new Set(
    (existingSpecs || [])
      .filter((s) => s?.role === 'or_bare' || s?.role === 'or_bare_alt')
      .flatMap((s) => [...String(s.q || '').matchAll(/"([^"]+)"/g)].map((m) => foldAlnum(m[1])))
      .filter(Boolean)
  )
  const heads = []
  const seen = new Set()
  const addHead = (raw) => {
    const t = String(raw || '').trim()
    const key = foldAlnum(t)
    if (!t || !key || key.length < 4 || seen.has(key) || bareAsked.has(key) || !isLatinSearchable(t) || isFloodProneOrTitle(t)) return
    seen.add(key)
    heads.push(t)
  }
  for (const h of franchisePackHeads(target, titles)) addHead(h)
  // 3rd+ seasons (e.g. Kiratto Pri-chan 3rd Season) link only to Season 2 in `relatedTitles`, which carries a season marker and is
  // filtered out by `franchisePackHeads`; `target.runNames` still holds the first-season run stem stripped from the sequel's own title.
  if (chainPrior > 0 && Array.isArray(target?.runNames)) {
    for (const name of target.runNames) {
      const key = foldAlnum(name)
      if (!key) continue
      // Only stems strictly shorter than an own title (i.e. a season/part marker was actually stripped), never a spin-off subtitle.
      if (!ownFolded.some((own) => own.length > key.length && own.startsWith(key))) continue
      addHead(name)
    }
  }
  // R419-2: Also include Japanese Romaji compound-kanji space-split variants (`Yoroi Shinden` <-> `Yoroi Shin Den`)
  // in sequel-run fallback queries, deduped by `nyaaPhraseKey` so Nyaa token boundaries stay distinct.
  const expandedHeads = []
  const seenPhraseKey = new Set()
  for (const h of heads.slice(0, 2)) {
    const pk = nyaaPhraseKey(h)
    if (pk && !seenPhraseKey.has(pk)) { seenPhraseKey.add(pk); expandedHeads.push(h) }
    const variants = []
    if (/\b(?:shin|gai|retsu|sei)den\b/i.test(h)) variants.push(h.replace(/\b(shin|gai|retsu|sei)(den)\b/gi, '$1 $2'))
    if (/\b(?:shin|gai|retsu|sei)\s+den\b/i.test(h)) variants.push(h.replace(/\b(shin|gai|retsu|sei)\s+(den)\b/gi, '$1$2'))
    for (const v of variants) {
      const vpk = nyaaPhraseKey(v)
      if (vpk && !seenPhraseKey.has(vpk)) { seenPhraseKey.add(vpk); expandedHeads.push(v) }
    }
  }
  const quoted = expandedHeads.slice(0, 3).map(quoteOrTitle).filter(Boolean)
  if (!quoted.length) return []
  /** @type {Array<{ q: string, role: string }>} */
  const out = []
  const seenQ = new Set((existingSpecs || []).map((s) => s?.q).filter(Boolean))
  const packQ = `(${quoted.join('|')}) (${PACK_TOKENS.join('|')})`
  if (encodeURIComponent(packQ).length <= MAX_ENCODED_QUERY && !seenQ.has(packQ)) {
    out.push({ q: packQ, role: 'or_sequel_run_pack' })
  }
  const bareQ = quoted.join('|')
  if (encodeURIComponent(bareQ).length <= MAX_ENCODED_QUERY && !seenQ.has(bareQ)) {
    out.push({ q: bareQ, role: 'or_sequel_run_bare' })
  }
  return out
}

/**
 * Collect raw title strings from a grab target / audit entry shape.
 * @param {Record<string, any>} target
 * @returns {string[]}
 */
export function rawTitlesFromTarget (target) {
  return [
    ...(target.searchPriority || []),
    ...(target.mappingTitles || []),
    ...(target.titles || []),
    ...(target.searchQueries || []),
    target.title,
    target.english,
    target.displayTitle
  ].filter(Boolean)
}

/**
 * Production Nyaa query specs.
 *
 * Two steps, both one HTTP:
 *  1. `or_episode` — phrase-OR titles AND'd with every episode token the target can
 *     legitimately carry (preferred + mapped + absolute numbering, dashed + SxxExx
 *     styles). One request now covers what used to be up to four escalating ones.
 *  2. `or_bare` — titles only, for batches/packs that carry no episode number.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {{ maxTitles?: number, includeAbsolute?: boolean }} [opts]
 * @returns {Array<{ q: string, role: string, label?: string, episode?: number, wave: 'or' }>}
 */
export function buildBaselineOrSearchSpecs (target, opts = {}) {
  const raw = rawTitlesFromTarget(target)
  const titles = withYearAnchoredTitles(createBaselineTitles(raw), target.year)
  const maxTitles = Number(opts.maxTitles) || undefined
  const preferred = Number(target.nextEpisode) || Number(target.episode) || null
  const ep = Number.isFinite(preferred) && preferred > 0 ? preferred : null
  const alternates = opts.includeAbsolute === false
    ? []
    : [Number(target.mappedEpisode), Number(target.absoluteEpisode), Number(target.tvSlotEpisode)]
  const episodes = [...new Set([ep, ...alternates].filter((n) => Number.isFinite(n) && n > 0))]

  /** @type {Array<{ q: string, role: string, label?: string, episode?: number, wave: 'or' }>} */
  const specs = []
  const push = (built, role, label, episode) => {
    if (!built?.q || specs.some((s) => s.q === built.q)) return
    specs.push({ q: built.q, role, label, episode: episode ?? undefined, wave: 'or' })
  }

  const seasonHint = Number(target.seasonHint) || 1
  const partHint = partSplitNumber(rawTitlesFromTarget(target).join(' '))
  const partHintOpt = Number.isFinite(partHint) && partHint > 1 ? partHint : undefined
  const orPickOpts = { seasonHint, partHint: partHintOpt }
  push(
    buildBaselineOrQuery(titles, { episodes, maxTitles, ...orPickOpts }),
    'or_episode',
    'Baseline OR + episode tokens',
    ep
  )
  // For a sequel the season-marked spellings go first, because an unmarked franchise
  // head matches every season and can fill the feed with the wrong one. But sometimes
  // the head is the only spelling that works — "Toaru Kagaku no Railgun S" is titled,
  // not seasoned — so it escalates as its own query rather than being dropped outright.
  if (seasonHint > 1) {
    push(
      buildBaselineOrQuery(titles, { episodes, maxTitles, seasonHint: 1, partHint: partHintOpt }),
      'or_episode_head',
      'Baseline OR + episode tokens, unmarked title heads',
      ep
    )
  }
  // Cour-split entry: the groups that never split the cour name it by the parent season
  // and keep counting through it. `mappedEpisode` already carries that season-continuous
  // number — this supplies the matching name.
  if (partHintOpt) {
    push(
      buildBaselineOrQuery(parentSeasonTitles(titles, seasonHint), {
        episodes,
        maxTitles,
        seasonHint,
        partHint: partHintOpt
      }),
      'or_episode_parent',
      'Parent-season titles + season-continuous episode',
      ep
    )
  }
  // Retry with the episode written into the phrase. Rescues both flood shapes: a
  // one-word title that prefix-matches ("Another", "mono"), and a franchise whose
  // newer seasons own the feed so the bare number never reaches season 1 ("Dr. STONE").
  const anchored = anchoredEpisodePhrases(
    pickTitlesForOr(titles, Number(maxTitles) || MAX_OR_TITLES, orPickOpts),
    episodes,
    seasonHint
  )
  // One query per chunk. Joining the whole list produced a request URL past Nyaa's refusal
  // point for any target with several title variants, and a refused query returns nothing —
  // so the role that exists to rescue one-word and franchise-flooded titles contributed
  // exactly zero for the entries most likely to need it.
  for (const q of chunkPhraseQueries(anchored)) {
    push({ q }, 'or_episode_anchored', 'Titles pinned to the episode number', ep)
  }
  // An OVA/Special entry: ask under the parent series' name with an extras marker,
  // because that is the only place these are published.
  // R149-3: 1-ep OVAs titled `<Parent> OVA <N>` (e.g. `Detective Conan OVA 9`) also need the parent+OVA query
  // so franchise packs (`Parent ... + OVAs 1-11`) surface even when `<N>` is absent from the pack's headline.
  const numberedOvaParents = String(target?.format || '').toUpperCase() === 'OVA' && Number(target?.episodes) === 1
    ? [...new Set((titles || []).map((t) => {
        const m = /^(.+?)[\s:_-]+(?:OVAs?|OADs?|OAVs?)\s*\d{1,2}\s*$/i.exec(String(t || '').trim())
        return m ? m[1].trim() : ''
      }).filter((p) => foldAlnum(p).length >= 6))]
    : []
  const extrasParents = targetCanUseExtrasParent(target)
    ? [...new Set([...extrasParentTitles(titles), ...numberedOvaParents])]
    : []
  if (extrasParents.length) {
    const quoted = pickTitlesForOr(extrasParents, Number(maxTitles) || MAX_OR_TITLES, { seasonHint: 1 })
      .map(quoteOrTitle)
      .filter(Boolean)
    const pad = String(Math.max(1, ep || 1)).padStart(2, '0')
    const kind = extrasKindFromTitles(titles) || (numberedOvaParents.length ? 'ova' : null)
    // Mini shorts are indexed as "Specials" / "mini", never as the franchise OVA.
    // Prefer those markers so "… + OVA" REIGEN packs do not crowd out the real hit.
    // Do not OR bare `mini` into the parent query: Nyaa substring-matches release
    // groups like `[MiniMTBB]` and floods the feed with S1/S2 season packs. True
    // "… mini" titles still surface via `or_bare` on the AniList name itself.
    const kindTokens =
      kind === 'mini' ? ['Specials', 'Special']
        : kind === 'special' ? ['Specials', 'Special', 'OVA', 'OVAs']
          : kind === 'ova' || kind === 'oad' ? ['OVA', 'OVAs', 'OAD']
            : EXTRAS_TOKENS
    if (quoted.length) {
      push(
        { q: `(${quoted.join('|')}) (${[...kindTokens, `S00E${pad}`].join('|')})` },
        'or_episode_extras',
        'Parent series + extras markers',
        ep
      )
    }
  }
  const bare = buildBaselineOrQuery(titles, { maxTitles, seasonHint, partHint: partHintOpt })
  // Short one-word titles (`Memory`, `Ai`, `Windaria`) must AND year / classic-pack
  // markers *before* bare OR — otherwise `"memory"` fills the 75-row cap with False
  // Memory and the ladder never reaches the Tezuka / year queries that hold the real rip.
  {
    const y = Number(target.year)
    if (Number.isFinite(y) && y >= 1960 && y <= 2030 && bare.q) {
      const shortish = (bare.titles || [])
        .map((t) => stripYearSearchTag(t))
        .filter((t, i, arr) => {
          if (!t || arr.indexOf(t) !== i) return false
          return needsYearDisambiguation(t)
        })
      const quoted = shortish.map(quoteOrTitle).filter(Boolean).slice(0, MAX_OR_TITLES)
      if (quoted.length) {
        push(
          { q: `(${quoted.join('|')}) (${y})` },
          'or_year',
          'Baseline OR titles + premiere year',
          ep
        )
        if (y < 1990) {
          push(
            { q: `(${quoted.join('|')}) (Tezuka|Experimental|Sakuhin|Collection)` },
            'or_classic_pack',
            'Baseline OR short titles + classic anthology markers',
            ep
          )
        }
      }
    }
  }
  // Two spellings the bare query cannot reach. Underscore spellings on their own ride along
  // in `or_bare` whenever they fit — they match few, old rows, so they cost the feed almost
  // nothing, and folding them in keeps an extra request off most underscore-era shows (629
  // of 728 in a 1,743-target sample). An own-name head is a full title phrase that can fill
  // a feed by itself, so it always gets a request of its own.
  const alt = buildBareAltSpellingQuery(target, titles, bare)
  const withUnderscores = bare.q && alt.q && !alt.heads ? `${bare.q}|${alt.q}` : ''
  const foldIntoBare = !!withUnderscores && encodeURIComponent(withUnderscores).length <= MAX_ENCODED_QUERY
  push(foldIntoBare ? { ...bare, q: withUnderscores } : bare, 'or_bare', 'Baseline OR titles only', ep)
  // Its own request only for a show classified as finished: the manual-search target carries
  // no `airing`, and an unclassified long-runner is no reason to spend a request.
  if (!foldIntoBare && target.airing === false) {
    push(alt, 'or_bare_alt', 'Own-name heads of a finished sequel + underscore-joined spellings', ep)
  }
  // Last resort: titles AND'd with pack vocabulary.
  //
  // A title with no distinctive spelling has nothing left to narrow on. "Black Cat" is
  // its own romaji, english and userPreferred, has no synonyms, and a 2025 show carries
  // it inside an English title — so the bare query returns 75 rows of that show and the
  // 2005 series is unreachable behind the cap, at any page (`&p=` is ignored by the RSS
  // endpoint). AND'ing a second group is the only thing that shrinks the result set.
  //
  // These are release-format words, the same universal vocabulary as the `S01E01`
  // tokens the episode queries already emit — not franchise, show or group names. Bare
  // terms prefix-match, so BD reaches BDRip/BDMV and DVD reaches DVDRip.
  // A finished sequel's franchise-wide packs, by the franchise head (franchisePackHeads): before `or_pack`, which stays the last resort.
  // The modal's list only (`opts.modal`): asked by AutoGrab too, the pick moved from season packs to whole-franchise packs on 16 parity
  // rows (frozen-pack A/B 2026-11-04, data/gate-port/f26-buckets.txt), which no measurement shows better; the modal lists them to choose.
  if (opts.modal === true) {
    const heads = franchisePackHeads(target, titles).map(quoteOrTitle).filter(Boolean)
    const q = heads.length ? `(${heads.join('|')}) (${FRANCHISE_PACK_TOKENS.join('|')})` : ''
    if (q && encodeURIComponent(q).length <= MAX_ENCODED_QUERY) push({ q }, 'or_pack_franchise', 'Franchise head of a finished sequel + batch markers', ep)
  }
  if (bare.q) {
    push(
      { q: `(${bare.titles.map(quoteOrTitle).filter(Boolean).join('|')}) (${PACK_TOKENS.join('|')})` },
      'or_pack',
      'Baseline OR titles + pack markers',
      ep
    )
  }
  return specs
}

/**
 * Queries to try against Nyaa `c=1_0` when English-translated (`c=1_2`) found nothing.
 *
 * Shared by cascade AutoGrab and the library-search audit so the ladder cannot drift:
 * episode OR → bare titles → display title. Season-overtagged stems (Shinkalion Z →
 * `S2`, Duel Masters King! → `S5`) often empty the first two; the display title still
 * reaches RAW dumps like Murder Mystery of the Dead.
 *
 * @param {{ displayTitle?: string, english?: string, titles?: string[] }} target
 * @param {Array<{ q?: string, role?: string }>} [specs]
 * @returns {Array<{ q: string, role: string }>}
 */
export function buildLanguageFallbackQueries (target, specs = []) {
  // As `buildSearchQueries`: the texts keep the title reading they were recorded with (titleNormalize.js `withSearchReading`).
  return withSearchReading(() => languageFallbackQueriesOf(target, specs))
}

/** `buildLanguageFallbackQueries`, inside the search reading. @param {any} target @param {any[]} specs */
function languageFallbackQueriesOf (target, specs) {
  /** @type {Array<{ q: string, role: string }>} */
  const out = []
  const push = (q, role) => {
    const s = String(q || '').trim()
    if (!s || out.some((x) => x.q === s)) return
    out.push({ q: s, role })
  }
  // Prefer plain titles first: complex episode ORs often miss RAW packs that a bare
  // "Hulaing Babies☆Petit" / symbol-stripped stem finds on c=1_0 (and c=0_0).
  const plainTitles = [
    target?.displayTitle,
    target?.english,
    ...(target?.titles || []),
    ...(target?.searchPriority || []),
    ...(target?.mappingTitles || [])
  ]
  for (const t of plainTitles) {
    const s = String(t || '').trim()
    if (!s) continue
    push(s, 'or_language_fallback_title')
    // Decorative symbols (☆ ★ · etc.) often vanish from release names.
    const stripped = s.replace(/[\u2600-\u27BF\uFE0F★☆♥♡♪♫·•]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (stripped && stripped !== s) push(stripped, 'or_language_fallback_title_plain')
  }
  push(specs[0]?.q, 'or_language_fallback')
  const bare = (specs || []).find((s) => s.role === 'or_bare' || s.role === 'bare_stem')
  push(bare?.q, 'or_language_fallback_bare')
  return out
}
