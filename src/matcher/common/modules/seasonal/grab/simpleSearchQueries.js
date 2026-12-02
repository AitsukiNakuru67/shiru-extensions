/**
 * Wide-coverage Nyaa query waves at low rule cost (baseline createTitles shape).
 *
 * Cheap wave: 2–3 queries from the leading title(s).
 * Expand wave: more AL synonyms × episode forms — only when cheap finds nothing acceptable.
 */
import {
  isLatinSearchable,
  isUltraShortBrand,
  stripCjkParentheticals,
  stripSeasonWords,
  foldAlnum,
  isCrypticSearchNick,
  isMetaSearchStem,
  isSubtitleJunkStem,
  isRomanceLocaleStem,
  isTranslationExtensionStem,
  INT_TO_ROMAN,
  seasonOrdinalLabel,
  hasYearSearchTag
} from './titleNormalize.js'
import { allowedSearchEpisodes, preferredSearchEpisode } from './episodeMapping.js'
import { groupLadder } from './filters.js'

/**
 * @typedef {{ q: string, role: string, label?: string, episode?: number, groupHint?: string, wave?: 'cheap'|'expand' }} SimpleQuerySpec
 */

function isFloodProneStem (q) {
  const body = String(stripSeasonWords(String(q || '').trim()).body || q || '').trim()
  const toks = body.split(/\s+/).filter(Boolean)
  const k = foldAlnum(body)
  if (toks.length === 1) {
    return /^(?:another|angel|devil|hell|eden|ghost|chaos|destiny|freedom|legend|miracle|phantom|shadow|spirit|storm|wonder|blood|future|forever)$/i.test(k)
  }
  if (toks.length !== 2) return false
  if (k.length < 6 || k.length > 12) return false
  return toks[0].replace(/\./g, '').length <= 3
}

/** Fold after dropping JP particles — catches sorawoto vs "Sora no Woto". */
function particleFold (s) {
  return foldAlnum(
    String(s || '').replace(/\b(?:no|wo|wa|ga|ni|to|mo|o|de|kara|made|yori|na|ya|e)\b/gi, ' ')
  )
}

/**
 * Dead ani.zip prefix-nicks (kokoroco ⊂ kokoro connect) and particle-compressed
 * nicks (sorawoto ⊂ Sora no Woto). Keep scene brands (jigokuraku / eiyuuou) and
 * season-tagged short stems (Foo S2) — those index on Nyaa.
 * @param {string} q
 * @param {string[]} pool
 */
function isUselessNick (q, pool) {
  if (!isCrypticSearchNick(q)) return false
  // Official ultra-short brands (K / X / F) are match keys, not prefix-nicks.
  if (isUltraShortBrand(q)) return false
  // Season-tagged forms are intentional search stems, not nicks.
  if (
    /\bS\d{1,2}\b/i.test(q) ||
    /\bSeason\s+\d+\b/i.test(q) ||
    /\b\d+(?:st|nd|rd|th)\s+Season\b/i.test(q)
  ) {
    return false
  }
  const k = foldAlnum(stripSeasonWords(q).body || q)
  if (k.length < 6) {
    // Short AL brands ("mono", "nana") are real Nyaa titles. Only drop when they
    // truncate another single-token brand (machi ⊂ machikado) — not multi-word alts.
    return pool.some((other) => {
      if (other === q) return false
      const ot = String(stripSeasonWords(other).body || other)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      if (ot.length !== 1) return false
      const ok = foldAlnum(other)
      return ok.startsWith(k) && ok.length > k.length + 3
    })
  }
  return pool.some((other) => {
    if (other === q || isCrypticSearchNick(other)) return false
    const ok = foldAlnum(stripSeasonWords(other).body || other)
    const pk = particleFold(other)
    // Particle-compressed nicks (sorawoto ⊂ Sora no Woto).
    if (pk.length >= 6 && pk === k) return true
    if (!(ok.startsWith(k) && ok.length > k.length + 3)) return false
    const headFold = foldAlnum(String(other).trim().split(/\s+/).filter(Boolean)[0] || '')
    // Exact first-token brand (eiyuuou / uzumaki) — keep; Nyaa indexes the nick.
    if (headFold === k) return false
    // Truncation of the first token (machima ⊂ machikado) or mid-glue nick (kokoroco).
    return true
  })
}

/** Prefer readable spacing when two titles fold to the same key. */
function titleReadabilityScore (t) {
  const raw = String(t || '').trim()
  const toks = raw.split(/\s+/).filter(Boolean)
  if (!toks.length) return -1
  const avg = toks.reduce((n, x) => n + x.length, 0) / toks.length
  // Prefer glued scene brands (Hyouka) over hyphen/space splits (Hyou-ka / Hyou ka).
  if (toks.length === 1 && toks[0].length >= 5) {
    return 30 + avg - (toks[0].includes('-') ? 12 : 0)
  }
  // Prefer ~2–4 spaced tokens (Shomin Sample) over glued fold-twins and syllable spam.
  const tokBand = toks.length >= 2 && toks.length <= 4 ? 4 : toks.length === 1 ? 1 : 1
  // Hyphenated tokens (5-byou) lose to spaced (5 byou) — Erai uses spaces.
  const hyphenPenalty = /-/u.test(raw) ? 8 : 0
  return tokBand * 10 + avg - hyphenPenalty
}

/**
 * Drop locale glosses / subtitle junk / meta remake tags from the live bag.
 * @param {string} q
 * @param {string[]} pool
 */
function isNoiseStem (q, pool) {
  if (isMetaSearchStem(q) || isSubtitleJunkStem(q) || isRomanceLocaleStem(q)) return true
  if (isUselessNick(q, pool)) return true
  if (isTranslationExtensionStem(q, pool)) return true
  // Fully glued dumps of a spaced title ("oshinoko2ndseason") — Nyaa needs spaces.
  if (!/\s/.test(q)) {
    const k = foldAlnum(q)
    if (
      k.length >= 12 &&
      pool.some((other) => /\s/.test(other) && foldAlnum(other) === k)
    ) {
      return true
    }
  }
  return false
}

/**
 * Baseline-style title bag: AL/mapping strings + light punctuation + Season↔S{n}.
 * @param {string[]} rawTitles
 * @returns {string[]}
 */
export function createSimpleTitles (rawTitles) {
  const grouped = [
    ...new Set(
      (rawTitles || [])
        .map((t) => String(t || '').trim())
        .map((t) => {
          const stripped = stripCjkParentheticals(t)
          return stripped || t
        })
        .filter((name) => isUltraShortBrand(name) || (name.length > 3 && isLatinSearchable(name)))
    )
  ]
  /** @type {string[]} */
  const titles = []
  /** @param {string} title */
  const appendTitle = (title) => {
    titles.push(title)
    const match1 = title.match(/(\d)(?:nd|rd|th) Season/i)
    const match2 = title.match(/Season (\d)/i)
    if (match2) titles.push(title.replace(/Season \d/i, `S${match2[1]}`))
    else if (match1) titles.push(title.replace(/(\d)(?:nd|rd|th) Season/i, `S${match1[1]}`))
  }
  for (const title of grouped) {
    const base = String(title)
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\(\s*(?:TV|OVA|ONA|New\s+Anime|Shinsaku\s+Anime)\s*\)/gi, ' ')
      .replace(/\b(?:shinsaku\s+anime|new\s+anime)\b/gi, ' ')
      .replace(/#\W*[0-9A-Fa-f]{3,8}\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!base) continue
    if (isUltraShortBrand(base)) {
      appendTitle(base)
      continue
    }
    const variants = new Set([
      base,
      base.replaceAll('-', ' '),
      base.replace(/\bwo\b/gi, 'o'),
      base.replaceAll('-', ' ').replace(/\bwo\b/gi, 'o'),
      base.replaceAll("'", ''),
      base.replaceAll('"', ''),
      base.replaceAll('-', ' ').replaceAll("'", '').replaceAll('"', '')
    ])
    // AL "English: Romaji" brands — search each side (Hell's Paradise / Jigokuraku).
    const colon = String(base).match(/^(.+?)[:：]\s*(.+)$/)
    if (colon && colon[1].trim().length >= 4 && colon[2].trim().length >= 4) {
      const left = colon[1].trim()
      const right = colon[2].trim()
      variants.add(left)
      const leftToks = left.split(/\s+/).filter(Boolean)
      // Skip English tails and JP subtitle tails when left is already a franchise head.
      const leftIsFranchise =
        leftToks.length <= 4 && /\b(?:no|wo|wa|ga|ni|mo|to)\b/i.test(left)
      if (
        !leftIsFranchise &&
        leftToks.length < 4 &&
        !isEnglishColonTail(right)
      ) {
        variants.add(right)
      }
    }
    for (const v of variants) {
      // AL punctuation must not reach Nyaa (Re:Zero, Assassin's, [Oshi no Ko], Tsukamaete!).
      const cleaned = String(v)
        .replace(/[''`´''']/g, '')
        .replace(/[!?]+/g, ' ')
        .replaceAll(',', ' ')
        .replace(/[:：]/g, ' ')
        .replace(/[\[\]【】]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (cleaned) appendTitle(cleaned)
      // Short franchise head (Saijo no Osewa) when AL dumps the full plot synopsis.
      const toks = cleaned.split(/\s+/).filter(Boolean)
      if (toks.length >= 6 && /\b(?:no|wo|wa|ga|ni|mo|to)\b/i.test(cleaned)) {
        const head = toks.slice(0, 3).join(' ')
        if (head.length >= 8) appendTitle(head)
      }
    }
  }
  /** @type {string[]} */
  const out = []
  const byFold = new Map()
  for (const t of titles) {
    const k = foldAlnum(t)
    if (!k) continue
    const prev = byFold.get(k)
    if (!prev) {
      byFold.set(k, t)
      continue
    }
    // Spaced scene form beats fully glued dump of the same fold key.
    if (/\s/.test(t) && !/\s/.test(prev)) {
      byFold.set(k, t)
      continue
    }
    if (!/\s/.test(t) && /\s/.test(prev)) continue
    if (titleReadabilityScore(t) > titleReadabilityScore(prev)) byFold.set(k, t)
  }
  for (const t of byFold.values()) out.push(t)
  const cleaned = out.filter((t) => !isNoiseStem(t, out))
  return cleaned.length ? cleaned : out.slice(0, 3)
}

/**
 * Prefer readable multi-word / solid stems; demote cryptic nicks for leading slots.
 * @param {string[]} titles
 * @returns {string[]}
 */
function orderTitlesForSearch (titles) {
  return [...titles].sort((a, b) => {
    // Premiere-year tags are remake disambiguators — prefer year-free scene stems first.
    const ya = hasYearSearchTag(a) ? 1 : 0
    const yb = hasYearSearchTag(b) ? 1 : 0
    if (ya !== yb) return ya - yb
    // English article / "Saga of…" glosses lose to romaji / scene brands in the pool.
    const ga = isEnglishGlossLead(a, titles) ? 1 : 0
    const gb = isEnglishGlossLead(b, titles) ? 1 : 0
    if (ga !== gb) return ga - gb
    // "Hell's Paradise Jigokuraku" loses to bare scene brand "jigokuraku".
    const ca = isCompositeOverSceneBrand(a, titles) ? 1 : 0
    const cb = isCompositeOverSceneBrand(b, titles) ? 1 : 0
    if (ca !== cb) return ca - cb
    // "re zero" / "rezero" lose to the full romaji dump that extends them.
    const truncA = isTruncatedHeadStem(a, titles) ? 1 : 0
    const truncB = isTruncatedHeadStem(b, titles) ? 1 : 0
    if (truncA !== truncB) return truncA - truncB
    // Scene brands (uzumaki / jigokuraku / eiyuuou) beat translated English.
    const brandA = isLongSceneBrand(a, titles) ? 0 : 1
    const brandB = isLongSceneBrand(b, titles) ? 0 : 1
    if (brandA !== brandB) {
      const other = brandA === 0 ? b : a
      if (!isCrypticSearchNick(other) && String(other).trim().split(/\s+/).filter(Boolean).length >= 2) {
        return brandA - brandB
      }
    }
    // Compact JP heads (Saijo no Osewa) beat long plot-synopsis extensions.
    const headScore = (s) => {
      const toks = String(s).trim().split(/\s+/).filter(Boolean)
      if (toks.length >= 2 && toks.length <= 4 && /\b(?:no|wa|wo|ga|ni|mo|to)\b/i.test(s)) return 0
      if (toks.length >= 5 && /\b(?:no|wa|wo|ga|ni|mo|to)\b/i.test(s)) return 1
      return 2
    }
    const ha = headScore(a)
    const hb = headScore(b)
    if (ha !== hb) return ha - hb
    // Ultra-long AL dumps lose to compact scene nicks / short romaji heads (madome).
    const dump = (s) => (String(s).trim().split(/\s+/).filter(Boolean).length >= 8 ? 1 : 0)
    const da = dump(a)
    const db = dump(b)
    if (da !== db) return da - db
    // Spelled English numbers (KAIJU No. EIGHT) lose to digit romaji (kaijuu 8 gou).
    const spelled = (s) => (/\b(?:eight|seven|nine|zero|three|four|five|six)\b/i.test(s) ? 1 : 0)
    const spa = spelled(a)
    const spb = spelled(b)
    if (spa !== spb) return spa - spb
    // "Kaiju No. 8" loses to scene romaji "kaijuu 8 gou".
    const noDigit = (s) => (/\bno\.?\s*\d/i.test(s) ? 1 : 0)
    const naNo = noDigit(a)
    const nbNo = noDigit(b)
    if (naNo !== nbNo && (/\bgou\b/i.test(a) || /\bgou\b/i.test(b))) {
      return naNo - nbNo
    }
    const na = isCrypticSearchNick(a) ? 1 : 0
    const nb = isCrypticSearchNick(b) ? 1 : 0
    if (na !== nb) return na - nb
    const jp = (s) => (/\b(?:no|wa|wo|ga|ni|mo|to)\b/i.test(s) ? 0 : 1)
    const ja = jp(a)
    const jb = jp(b)
    if (ja !== jb) return ja - jb
    // Erai indexes "Bu o Kiwameru" more than AL "Bu wo Kiwameru".
    const wo = (s) => (/\bwo\b/i.test(s) ? 1 : 0)
    const wa = wo(a)
    const wb = wo(b)
    if (wa !== wb) return wa - wb
    // Prefer S{n} bare stems for modal; Roman next (Erai); ordinals last.
    const seasonForm = (s) =>
      /\bS\d{1,2}\b/i.test(s) ? 0 : /\b(?:II|III|IV|V|VI|VII)\b/.test(s) ? 1 : /\b(?:\d+(?:st|nd|rd|th)\s+Season|Season\s+\d+)\b/i.test(s) ? 2 : 3
    const sa = seasonForm(a)
    const sb = seasonForm(b)
    if (sa !== sb) return sa - sb
    const ta = String(a).trim().split(/\s+/).filter(Boolean).length
    const tb = String(b).trim().split(/\s+/).filter(Boolean).length
    const band = (n) => (n >= 2 && n <= 6 ? 0 : n === 1 ? 1 : 2)
    return band(ta) - band(tb) || foldAlnum(b).length - foldAlnum(a).length
  })
}

/**
 * English marketing glosses ("The Spiral", "Street Corner Demon", "Saga of Tanya…")
 * when the pool also has a scene romaji / JP-particle title.
 */
function isEnglishGlossLead (q, pool) {
  const body = String(stripSeasonWords(q).body || q).trim()
  const toks = body.split(/\s+/).filter(Boolean)
  const articleOrSaga =
    /^(?:the|a|an)\s+/i.test(body) || /^(?:saga|story|tale|diary|legend)\s+of\b/i.test(body)
  // Compact English gloss of a JP compound ("Monster Tale" ↔ Bakemonogatari).
  const shortTale =
    toks.length === 2 &&
    /^(?:tale|story|chronicle|histoires?)$/i.test(toks[1]) &&
    pool.some((other) => {
      if (other === q) return false
      const ot = String(stripSeasonWords(other).body || other)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      return ot.length === 1 && foldAlnum(other).length >= 12
    })
  // Distinctive marketing vocabulary — not bare "and"/"the" (Adachi and Shimamura).
  const marketing =
    /\b(?:next\s+door|girl|boy|corner|street|demon|spiral|blade|squire|evil|academy|reincarnation|leveling|dilemma|bride|coffin|princess|after\s+meeting|seconds?\s+after|another\s+world|skeleton\s+knight|hit\s+kill|cheer\s+for|battle\s+game)\b/i.test(
      body
    ) && toks.length >= 3
  if (!articleOrSaga && !marketing && !shortTale) return false
  if (shortTale) return true
  return pool.some((other) => {
    if (other === q) return false
    if (isCrypticSearchNick(other) && !isUselessNick(other, pool)) return true
    if (/\b(?:no|wa|wo|ga|ni|mo|to)\b/i.test(other)) return true
    const ob = String(stripSeasonWords(other).body || other).trim()
    if (/^(?:the|a|an)\s+/i.test(ob)) return false
    const ot = ob.split(/\s+/).filter(Boolean)
    return (
      ot.length >= 2 &&
      ot.length <= 6 &&
      !/\b(?:of|and|the|girl|boy|world|life|love|how|from|next|door|corner|street)\b/i.test(ob)
    )
  })
}

/** AL colon subtitle tails that almost never appear as Nyaa stems. */
function isEnglishColonTail (s) {
  return /^(?:how\s+to|from\s+.+\s+to\s+|a\s+(?:tale|story)|the\s+story|what\s+happens)\b/i.test(
    String(s || '').trim()
  )
}

/** Short heads that are proper prefixes of a longer pool title (rezero ⊂ full Re:Zero…). */
function isTruncatedHeadStem (q, pool) {
  const k = foldAlnum(stripSeasonWords(q).body || q)
  if (k.length < 4 || k.length > 14) return false
  return pool.some((other) => {
    if (other === q) return false
    const ok = foldAlnum(stripSeasonWords(other).body || other)
    return ok.startsWith(k) && ok.length > k.length + 8
  })
}

/** Long single-token scene brands (jigokuraku / eiyuuou) over English glosses. */
function isLongSceneBrand (q, pool) {
  if (!isCrypticSearchNick(q) || isUselessNick(q, pool)) return false
  const body = String(stripSeasonWords(q).body || q).trim()
  // Two-token nicks (ichigeki ane) stay demoted — only solid single brands.
  if (body.split(/\s+/).filter(Boolean).length !== 1) return false
  return foldAlnum(body).length >= 10
}

/** Long English+romaji dumps that already contain a cryptic scene nick in the pool. */
function isCompositeOverSceneBrand (q, pool) {
  const k = foldAlnum(stripSeasonWords(q).body || q)
  if (k.length < 12) return false
  return pool.some((other) => {
    if (other === q || !isCrypticSearchNick(other)) return false
    const ok = foldAlnum(stripSeasonWords(other).body || other)
    if (!(ok.length >= 6 && k.includes(ok) && k.length > ok.length + 5)) return false
    // rezerokara… extending rezero is the good form — not a composite dump
    if (k.startsWith(ok)) return false
    return true
  })
}

/**
 * @param {import('./types.js').GrabTarget} target
 * @returns {string[]}
 */
function titlePool (target) {
  const raw = [
    ...(target.searchQueries || []),
    ...(target.titles || []),
    target.title,
    target.english,
    target.displayTitle
  ].filter(Boolean)
  const titles = orderTitlesForSearch(createSimpleTitles(raw))
  // Prefer short AL brand already ranked first in searchQueries (mono > colon subtitle).
  const lead = String(target.searchQueries?.[0] || '').trim()
  if (lead && foldAlnum(lead).length >= 3 && foldAlnum(lead).length <= 12) {
    const leadToks = lead.split(/\s+/).filter(Boolean)
    if (leadToks.length === 1) {
      const hit = titles.find((t) => foldAlnum(t) === foldAlnum(lead))
      if (hit) return [hit, ...titles.filter((t) => t !== hit)]
    }
  }
  return titles
}

/**
 * @param {string} stem
 * @param {number} seasonNum
 * @param {boolean} seasonKnown
 */
function seasonStem (stem, seasonNum, seasonKnown) {
  const body = String(stripSeasonWords(stem).body || stem).trim()
  if (!body) return ''
  if (!seasonKnown) return body
  if (
    /\bS\d{1,2}\b/i.test(stem) ||
    /\b(?:II|III|IV|V)\b/.test(stem) ||
    /\b\d+(?:st|nd|rd|th)\s+Season\b/i.test(stem) ||
    /\bSeason\s+\d+\b/i.test(stem)
  ) {
    return String(stem).trim()
  }
  return `${body} S${seasonNum}`
}

/**
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{ maxQueries?: number }} [opts]
 * @returns {SimpleQuerySpec[]}
 */
export function buildCheapSearchQueries (target, settings, opts = {}) {
  const seasonNumEarly = Number(target.seasonHint)
  const seasonKnownEarly = Number.isFinite(seasonNumEarly) && seasonNumEarly > 1
  // Sequels need extra slots for Roman/ordinal + season-free arc forms.
  const defaultMax = seasonKnownEarly ? 5 : 3
  const maxQueries = Math.max(1, Math.min(Number(opts.maxQueries) || defaultMax, 5))
  const titles = titlePool(target)
  if (!titles.length) return []

  const preferredEp = preferredSearchEpisode(target)
  const seasonNum = Number(target.seasonHint)
  const seasonKnown = Number.isFinite(seasonNum) && seasonNum > 1
  const sxxSeason = Number.isFinite(seasonNum) && seasonNum > 0 ? seasonNum : 1
  const pad = preferredEp != null ? String(preferredEp).padStart(2, '0') : '01'
  const seasonPad = String(sxxSeason).padStart(2, '0')
  const roman = seasonKnown ? INT_TO_ROMAN[seasonNum] : ''
  const ladder = groupLadder(target, settings).filter(Boolean)
  /** @type {SimpleQuerySpec[]} */
  const out = []
  const seen = new Set()
  /** @param {string} q @param {Omit<SimpleQuerySpec, 'q'|'wave'>} meta */
  const push = (q, meta) => {
    const s = String(q || '').trim()
    if (!s || isUltraShortBrand(s) || foldAlnum(s).length < 3) return
    const k = s.toLowerCase()
    if (seen.has(k)) return
    seen.add(k)
    out.push({ q: s, wave: 'cheap', ...meta })
  }

  // Never bare-query K/X/F — prefer X/1999, K-Project, Motori…
  // Also skip tiny codes (NO.6 / no6) when a real alt exists (Number Six).
  const searchable = titles.filter((t) => !isUltraShortBrand(t) && foldAlnum(t).length >= 3)
  let primary = searchable[0] || titles.find((t) => foldAlnum(t).length >= 3) || titles[0]
  if (primary && foldAlnum(primary).length <= 3) {
    const better = searchable.find(
      (t) =>
        foldAlnum(t).length >= foldAlnum(primary).length + 4 &&
        !isSubtitleJunkStem(t) &&
        !isRomanceLocaleStem(t)
    )
    if (better) primary = better
  }
  const alt =
    searchable.find((t) => {
      if (foldAlnum(t) === foldAlnum(primary)) return false
      if (isUselessNick(t, titles) || isCrypticSearchNick(t)) return false
      if (isEnglishGlossLead(t, titles)) return false
      const toks = String(stripSeasonWords(t).body || t)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      // "princess" / "spiral" one-token crumbs lose to multi-word romaji alts.
      if (toks.length === 1 && foldAlnum(t).length <= 10) {
        const hasBetter = searchable.some(
          (o) =>
            o !== t &&
            o !== primary &&
            foldAlnum(o) !== foldAlnum(primary) &&
            !isCrypticSearchNick(o) &&
            !isUselessNick(o, titles) &&
            String(o).trim().split(/\s+/).filter(Boolean).length >= 2
        )
        if (hasBetter) return false
      }
      return true
    }) || null
  const stem0 = seasonStem(primary, seasonNum, seasonKnown)
  const stem1 = alt ? seasonStem(alt, seasonNum, seasonKnown) : ''

  const flood = isFloodProneStem(stem0)
  const eraiGroup = ladder.find((g) => /erai/i.test(String(g))) || 'Erai-raws'
  if (flood && preferredEp != null) {
    const floodGroup = eraiGroup || ladder[0]
    if (floodGroup) {
      push(`${stem0} - ${pad} ${floodGroup}`, {
        role: 'group_hint',
        label: 'Cheap flood-prone group hint',
        episode: preferredEp,
        groupHint: floodGroup
      })
    }
    push(`${stem0} - ${pad}`, {
      role: 'preferred_episode',
      label: 'Cheap dashed episode',
      episode: preferredEp
    })
  } else {
    push(stem0, { role: 'bare_stem', label: 'Cheap bare stem' })
    if (preferredEp != null) {
      push(`${stem0} - ${pad}`, {
        role: 'preferred_episode',
        label: 'Cheap dashed episode',
        episode: preferredEp
      })
    }
  }

  // When primary is an English gloss, pin Erai onto the romaji/scene alt early.
  if (
    preferredEp != null &&
    stem1 &&
    isEnglishGlossLead(primary, titles) &&
    out.length < maxQueries
  ) {
    push(`${stem1} - ${pad} ${eraiGroup}`, {
      role: 'group_hint',
      label: 'Cheap romaji Erai hint',
      episode: preferredEp,
      groupHint: eraiGroup
    })
  }

  if (preferredEp != null && out.length < maxQueries) {
    if (seasonKnown) {
      const body = String(stripSeasonWords(primary).body || primary).trim()
      // Erai often indexes Roman (IV / II) ahead of "4th Season" / "Season 4".
      if (body && roman && out.length < maxQueries) {
        const alreadyRoman = out.some((row) => /\b(?:II|III|IV|V|VI|VII)\b/.test(row.q))
        if (!alreadyRoman) {
          push(`${body} ${roman} - ${pad}`, {
            role: 'alt_title',
            label: 'Cheap Roman dashed',
            episode: preferredEp
          })
        }
      }
      const ord = seasonOrdinalLabel(seasonNum)
      if (body && ord && out.length < maxQueries) {
        const alreadyOrd = out.some((row) =>
          new RegExp(`${ord}\\s+Season`, 'i').test(row.q)
        )
        if (!alreadyOrd) {
          push(`${body} ${ord} Season - ${pad}`, {
            role: 'alt_title',
            label: 'Cheap ordinal Season dashed',
            episode: preferredEp
          })
        }
      }
      // Arc titles Erai indexes without S{n} (Science Future / Perish in Frost).
      if (
        body &&
        out.length < maxQueries &&
        foldAlnum(body) !== foldAlnum(stem0) &&
        body.split(/\s+/).filter(Boolean).length >= 2
      ) {
        push(`${body} - ${pad}`, {
          role: 'alt_title',
          label: 'Cheap season-free arc dashed',
          episode: preferredEp
        })
      }
    }
    if (out.length < maxQueries && stem1) {
      push(`${stem1} - ${pad}`, {
        role: 'alt_title',
        label: 'Cheap alt dashed',
        episode: preferredEp
      })
    } else if (out.length < maxQueries) {
      push(`${stem0} S${seasonPad}E${pad}`, {
        role: 'season_episode',
        label: 'Cheap SxxExx',
        episode: preferredEp
      })
    }
  }

  // Fansubs title K/W'z/C3 as bare brand + ep; keep match-only brand out of OR but still query it.
  if (preferredEp != null) {
    const short = titles.find((t) => isUltraShortBrand(t))
    if (short) {
      const q = `${short} - ${pad}`
      const key = q.toLowerCase()
      if (!seen.has(key) && foldAlnum(q).length >= 3) {
        if (out.length >= maxQueries) {
          const dropped = out.pop()
          if (dropped) seen.delete(String(dropped.q).toLowerCase())
        }
        seen.add(key)
        out.push({
          q,
          wave: 'cheap',
          role: 'ultrashort_episode',
          label: 'Cheap ultra-short dashed',
          episode: preferredEp
        })
      }
    }
  }

  return out.slice(0, maxQueries)
}

/**
 * Broader synonym × form fan-out. Call only after cheap wave fails acceptance.
 * @param {import('./types.js').GrabTarget} target
 * @param {import('../types.js').SeasonalSettings} settings
 * @param {{ maxQueries?: number, excludeQs?: string[] }} [opts]
 * @returns {SimpleQuerySpec[]}
 */
export function buildExpandSearchQueries (target, settings, opts = {}) {
  const maxQueries = Math.max(1, Math.min(Number(opts.maxQueries) || 10, 14))
  const exclude = new Set((opts.excludeQs || []).map((q) => String(q).trim().toLowerCase()))
  const titles = titlePool(target)
  if (!titles.length) return []

  const preferredEp = preferredSearchEpisode(target)
  const allowed = allowedSearchEpisodes(target)
  const altEp = allowed.find((n) => n !== preferredEp)
  const seasonNum = Number(target.seasonHint)
  const seasonKnown = Number.isFinite(seasonNum) && seasonNum > 1
  const sxxSeason = Number.isFinite(seasonNum) && seasonNum > 0 ? seasonNum : 1
  const pad = preferredEp != null ? String(preferredEp).padStart(2, '0') : '01'
  const seasonPad = String(sxxSeason).padStart(2, '0')
  const roman = seasonKnown ? INT_TO_ROMAN[seasonNum] : ''
  const ord = seasonKnown ? seasonOrdinalLabel(seasonNum) : ''
  const ladder = groupLadder(target, settings).filter(Boolean)

  /** @type {SimpleQuerySpec[]} */
  const out = []
  const seen = new Set(exclude)
  /** @param {string} q @param {Omit<SimpleQuerySpec, 'q'|'wave'>} meta */
  const push = (q, meta) => {
    const s = String(q || '').trim()
    if (!s) return
    const k = s.toLowerCase()
    if (seen.has(k)) return
    seen.add(k)
    out.push({ q: s, wave: 'expand', ...meta })
  }

  const bodies = titles.slice(0, 8)

  // Absolute ep before synonym fan-out — continuous-series indexes need this slot
  // (Urusei / Ishura) and must not be truncated by Season/Roman/ordinal expansion.
  if (preferredEp != null && altEp != null && bodies[0]) {
    const body = String(stripSeasonWords(bodies[0]).body || bodies[0]).trim()
    const absPad = String(altEp).padStart(2, '0')
    push(`${body} - ${absPad}`, {
      role: 'alt_episode',
      label: 'Expand absolute dashed',
      episode: altEp
    })
  }

  // Season-free arc dashed early — Erai often drops S{n} for named cours
  // (Science Future / Perish in Frost / Code White).
  if (seasonKnown && preferredEp != null && bodies[0]) {
    const body = String(stripSeasonWords(bodies[0]).body || bodies[0]).trim()
    if (body && body.split(/\s+/).filter(Boolean).length >= 2) {
      push(`${body} - ${pad}`, {
        role: 'alt_title',
        label: 'Expand season-free arc dashed',
        episode: preferredEp
      })
    }
  }

  for (const raw of bodies) {
    if (out.length >= maxQueries) break
    const body = String(stripSeasonWords(raw).body || raw).trim()
    if (!body || foldAlnum(body).length < 4) continue
    const tagged = seasonStem(raw, seasonNum, seasonKnown)

    if (preferredEp != null) {
      push(`${tagged} - ${pad}`, {
        role: 'preferred_episode',
        label: 'Expand dashed',
        episode: preferredEp
      })
      push(`${body} S${seasonPad}E${pad}`, {
        role: 'season_episode',
        label: 'Expand SxxExx',
        episode: preferredEp
      })
      if (seasonKnown) {
        push(`${body} Season ${seasonNum} - ${pad}`, {
          role: 'alt_title',
          label: 'Expand Season N dashed',
          episode: preferredEp
        })
        if (roman) {
          push(`${body} ${roman} - ${pad}`, {
            role: 'alt_title',
            label: 'Expand Roman dashed',
            episode: preferredEp
          })
        }
        if (ord) {
          push(`${body} ${ord} Season - ${pad}`, {
            role: 'alt_title',
            label: 'Expand ordinal dashed',
            episode: preferredEp
          })
        }
      }
    }
  }

  if (bodies[0] && preferredEp != null) {
    const stem0 = seasonStem(bodies[0], seasonNum, seasonKnown)
    if (isFloodProneStem(stem0)) {
      const floodGroups = [...new Set([...ladder, 'Erai-raws', 'HorribleSubs', 'SubsPlease'])].filter(Boolean)
      for (const g of floodGroups.slice(0, 4)) {
        push(`${stem0} - ${pad} ${g}`, {
          role: 'group_hint',
          label: 'Expand flood group hint',
          episode: preferredEp,
          groupHint: g
        })
      }
    }
  }

  return out.slice(0, maxQueries)
}
