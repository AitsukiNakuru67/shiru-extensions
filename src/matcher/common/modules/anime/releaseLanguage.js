/**
 * Language of a release, read off its name. Pure — no parser, no network.
 *
 * Only used to label fallback results. The app searches Nyaa's English-translated
 * category, so anything reached outside it is shown with an explicit badge rather than
 * silently mixed in: a Polish dub and an untranslated raw are both better than an empty
 * list, but only if the user can see what they are before downloading 8 GB.
 */

/**
 * Ordered: the first match wins, so specific tags beat generic ones.
 *
 * `/` counts as a tag boundary because scene names pair languages with it — "ITA/FRA",
 * "ENG/JAP", "CHS/JPN". Without it a dual-language release reads as untagged, which is
 * indistinguishable from English and silently loses the badge.
 */
const LANGUAGE_TAGS = [
  // No hyphen in the boundary: half the scene is named "…-Raws" (Erai-raws ships
  // multi-sub, Lilith-Raws ships Chinese), so a group name is not a language signal.
  ['raw', /(?:^|[\s[(_./])(?:RAW|RAWS|未削除|無修正)(?:$|[\s\])_./])/i],
  // Subtitle evidence only. `JAP` / `JPN` / `JP` name the *audio* track — every anime release
  // has Japanese audio, and "[JPN]" / "ENG/JAP" / "Dual-Audio.Ita.Jap" say nothing about
  // whether English subtitles are there (owner C4: fold on evidence of no English sub, not
  // on a non-English tag). "Japanese only" and "NoSub" do say it.
  ['ja', /(?:^|[\s[(_./-])(?:Japanese\s*only|NoSub|Non[\s-]?Sub)(?:$|[\s\])_./-])/i],
  ['it', /(?:^|[\s[(_./-])(?:ITA|Italian|Sub\s*ITA|iTALiAN)(?:$|[\s\])_./-])/i],
  // VF's own variants name the same French version: VFF (France), VFQ (Québec), VFi (international), TRUEFRENCH. Audit MX21 (dead-swarm-
  // usenet v84, 2026-11-03): `… DUAL.VFi 1080p` and `… VFF 1080p` read as English, so the English-first pass could take them.
  ['fr', /(?:^|[\s[(_./-])(?:VOSTFR|VF|VFF|VFQ|VFi|TRUEFRENCH|FRENCH|FRE|Fran[cç]ais)(?:$|[\s\])_./-])/i],
  ['es', /(?:^|[\s[(_./-])(?:CASTELLANO|ESP|SPA|Espa[nñ]ol|Sub\s*Esp)(?:$|[\s\])_./-])/i],
  ['pt', /(?:^|[\s[(_./-])(?:PT-?BR|POR|Legendado|Dublado|Portugu[eê]s)(?:$|[\s\])_./-])/i],
  ['de', /(?:^|[\s[(_./-])(?:GER|GERMAN|Deutsch|DUB\s*GER)(?:$|[\s\])_./-])/i],
  ['pl', /(?:^|[\s[(_./-])(?:PL|POL|Napisy|Lektor|Dubbing\s*PL)(?:$|[\s\])_./-])/i],
  ['ru', /(?:^|[\s[(_./-])(?:RUS|RU|Russian)(?:$|[\s\])_./-])|[Ѐ-ӿ]/],
  // Chinese tags and the Chinese fansub scene's own subtitle vocabulary (字幕组, 简体, 简日,
  // 内嵌, 内挂, 外挂, 中日英字幕, 双语, 中字, 新番). A bare ideograph is not a tag: it is read
  // as script, in this slot, by `hanScriptLanguage`.
  ['zh', /(?:^|[\s[(_./-])(?:CHS|CHT|GB|BIG5|简|繁|中文|简繁)(?:$|[\s\])_./-])|字幕[组組社]|[简繁][体體中日]|[内內外][嵌封挂掛]|[中简繁][日英]+(?:双语|雙語|字幕)|双语|雙語|中字|新番(?!組)/],
  ['ko', /(?:^|[\s[(_./-])(?:KOR|Korean)(?:$|[\s\])_./-])|[가-힯]/],
  ['ar', /(?:^|[\s[(_./-])(?:ARA|Arabic|مترجم)(?:$|[\s\])_./-])/i]
]

/** CJK ideographs (Han): shared by Chinese and Japanese writing, so script alone is ambiguous. */
const HAN_RX = /[一-鿿]/
/**
 * Kana letters: Japanese only. The katakana middle dot `・` (U+30FB) and the prolonged sound
 * mark `ー` (U+30FC), with their half-width forms, are left out: Chinese titles use the dot as
 * well (`真・進化果實`), so neither says which language the Han beside it is.
 */
const KANA_RX = /[ぁ-ゖゝ-ゟァ-ヺヽ-ヿㇰ-ㇿｦ-ｯｱ-ﾝ]/

/**
 * The language a title's Han script is written in, or `null` when it carries none.
 *
 * Ideographs are shared by Chinese and Japanese, so reading every one as Chinese labelled
 * `[izu] Gin\`yuu Mokushiroku Meine Liebe Wieder … | 吟遊黙示録 マイネリーベ wieder(ウィーダ)` a
 * Chinese release. Kana beside the Han is Japanese: Chinese never writes it. The leading
 * bracket is left out because it names the group, and a Chinese group may carry a Japanese
 * name (`[神楽坂 まひろ] 真・進化果實～不知不覺踏上勝利的人生～`). A Chinese release that also
 * carries the show's Japanese title is still read Chinese, by its subtitle vocabulary in the
 * `zh` tag, which is checked first.
 *
 * @param {string} t
 * @returns {'ja' | 'zh' | null}
 */
function hanScriptLanguage (t) {
  if (!HAN_RX.test(t)) return null
  return KANA_RX.test(t.replace(LEADING_GROUP_RX, ' ')) ? 'ja' : 'zh'
}

/**
 * Language codes that may be read from a **group name**, and nothing else.
 *
 * A group name is different evidence from a title tag. `[Diogo4D-PT-Fansub]` carries no
 * language tag anywhere in its title — it was AutoGrab's pick on Steins;Gate — and the only
 * thing that gives it away is that the group says what it subs in. A group named for a
 * language subs in that language; that is a statement about what the release *contains*,
 * where the same token in a title is just a tag.
 *
 * The list is deliberately short, and short in one direction: every code left out simply
 * means "not folded", which is the safe failure. Bare two-letter tokens collide badly in
 * release names — `PT` is also **Part**, and `IT`, `NO`, `IN`, `IS`, `AM`, `AS` are ordinary
 * English words — so only two-letter codes that are neither English words nor common
 * abbreviations are here, and everything else must say itself in three letters.
 */
const GROUP_LANGUAGE_CODES = [
  ['pt', ['pt', 'ptbr', 'por', 'bra']],
  ['es', ['es', 'esp', 'spa', 'cast', 'lat']],
  ['fr', ['fr', 'fre', 'fra', 'vf', 'vostfr']],
  ['it', ['ita']],
  ['de', ['de', 'ger', 'deu']],
  ['pl', ['pl', 'pol']],
  ['ru', ['ru', 'rus']],
  ['ar', ['ar', 'ara']],
  ['zh', ['zh', 'chs', 'cht']],
  ['ko', ['kor']],
  ['tr', ['tur']],
  ['vi', ['vie']],
  ['th', ['tha']],
  ['id', ['ind']]
]

/**
 * The group, if the title names one in the leading bracket.
 *
 * Read off the string rather than a parse object on purpose — this module states it is pure
 * and parserless, and it is called from the cascade before anything has been parsed.
 */
const LEADING_GROUP_RX = /^\s*[[(]([^\])]{1,40})[\])]/

/**
 * Language a *group name* declares, or `null`.
 *
 * Tokens must be delimited (`-PT-`, `PT-BR`, `[ES]`), never a bare substring, or `Portugues`
 * would match `PT` and every group with `it` inside its name would read as Italian.
 *
 * @param {string} title
 * @returns {string | null}
 */
export function detectGroupLanguage (title) {
  const group = String(title || '').match(LEADING_GROUP_RX)?.[1]
  if (!group) return null
  // Split on the delimiters a group name actually uses, so only whole tokens are compared.
  const tokens = group.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  if (!tokens.length) return null
  for (const [code, names] of GROUP_LANGUAGE_CODES) {
    if (tokens.some((t) => names.includes(t))) return code
  }
  return null
}

/** Names shown on the badge. */
export const LANGUAGE_LABELS = {
  raw: 'RAW',
  ja: 'Japanese',
  it: 'Italian',
  fr: 'French',
  es: 'Spanish',
  pt: 'Portuguese',
  de: 'German',
  pl: 'Polish',
  ru: 'Russian',
  zh: 'Chinese',
  ko: 'Korean',
  ar: 'Arabic',
  other: 'Non-English'
}

/**
 * Best-guess language code for a release name, or `null` when it looks English.
 *
 * The order is the safety property, and it only works in this order: **evidence that the
 * release has no English subtitles**, never "carries a non-English tag". Most English
 * releases say nothing about their subtitles at all, so absence of evidence must never fold
 * — which is why an explicit English marker returns outright, and why falling off the end
 * returns `null` rather than guessing.
 *
 * Checked against the probe corpus: `[Trix] … [Eng subs - VOSTFR]` stays because it says
 * English outright, `[Valenciano] Kimi no Na wa … [Multi-Sub]` stays for the same reason,
 * and `[Diogo4D-PT-Fansub]` folds on its group name — the last of these being the row that
 * had no title evidence whatsoever.
 *
 * @param {string} title
 * @returns {string | null}
 */
export function detectReleaseLanguage (title) {
  const t = String(title || '')
  if (!t) return null
  // An explicit English marker wins outright — "Multi-Sub" releases carry every tag.
  if (/(?:^|[\s[(_.,+|/-]|\bsubs?:)(?:ENG|English|Multi[\s-]?Sub|MultiSub|Multiple[\s_.-]Subtitles?|Dual[\s-]?Audio)(?:$|[\s\])_.,+|/-])/i.test(t)) {
    return null
  }
  // English named as a country or locale code in a track list: Erai-raws' `[Multiple Subtitle]
  // [US][BR][MX][ES]…[RU]`, `[EN-US][ES-LA][PT-BR]`, `[EN]`. Without this the list's other codes
  // (`[RU]`, `[PL]`, `PT-BR`) folded releases that carry English subtitles (owner C4: fold only on
  // evidence of no English sub). Found reading the bracket-code titles of the 91afc4db replay.
  if (namesEnglishCode(t)) return null
  for (const [code, re] of LANGUAGE_TAGS) {
    if (re.test(t)) return code
    // Script sits where the bare-ideograph rule did: after every Chinese tag, before Korean.
    if (code === 'zh') {
      const script = hanScriptLanguage(t)
      if (script) return script
    }
  }
  // A track list names the subtitle language beside the audio one: `[jap rus]`, `[JPN+GER]`,
  // `(Dual Audio - Jpn,Ger)`. JPN is the audio track and no longer folds a row by itself (owner
  // C4), so the code paired with it is the evidence — in any case, since such lists are written
  // lower case as often as not. Found in the affected-ids replay of bacc5a12: `[jap rus]` was
  // folded only because of `jap` before, and read as English once that stopped.
  for (const [code, forms] of BARE_CODE_CLAIMS) {
    if (forms[2].test(t)) return code
  }
  // A bracket holding nothing but a language code: `[PT]`, `(ES)`, `[FR]`. Owner (C4): "PT Is
  // lang code for Portugeese" — a code standing alone is a statement about the release, where
  // the same letters in a name (`Pt 2`, `Es`) are not.
  const code = bracketLanguageCode(t)
  if (code) return code
  // A subtitle language named as such: `[Spanish Sub]`, `German Subs`, `Portuguese Subbed`, `Sub PT`, `Vietsub`, `Türkçe
  // Altyazılı` (`SUBTITLE_CLAIM_TAGS`, the claims the source-bucket reading already folds on; a claim never names a show).
  // Only with nothing English beside it, read the harder way (`namesEnglish`: `English, Español`, `ENG,PT-BR`, `VOSTFR+EN`,
  // `ENSUB+PLSUB`) and no multi-sub pack, and never on a dub claim: `[Chinese Dub]` names the audio, and HiSubs' English
  // subtitles sit under it (owner C4: fold on evidence of no English sub). Found in the trustall A/B (row 2175, Kino no Tabi:
  // Byouki no Kuni): `[KnF] … For You [DVD] [Spanish Sub]` read as English and was served ahead of the English `Kino's
  // Journey … Land of Illness -For You-` once loosely named rows went last.
  const claimed = !namesEnglish(t) && !ENGLISH_JOINED_RX.test(t) && !(MULTI_SUB_RX.test(t) && !FRENCH_SERVICE_RX.test(t))
    ? subtitleClaimTag(t, true)
    : null
  if (claimed) return claimed
  // Last, because a tag in the title is more specific than the group's usual language: a
  // Portuguese group's English-tagged release has already returned above.
  return detectGroupLanguage(t)
}

/** English as a code: `[US]`, `[UK]`, `[EN]` alone in a bracket, or `EN-US` / `EN-GB` as a list item. */
const ENGLISH_CODE_RX = /[[(]\s*(?:US|UK|EN)\s*[\])]|(?:^|[\s[(,|/+&_.-])EN-(?:US|GB)(?=$|[\s\]),|/+&_.-])/i
/**
 * `EN` among other codes in a bracket holding nothing but codes: geckyzz's `DUAL-AUD (JA EN)`
 * and `DUAL (EN FR/VOSTFR)`. Upper case only, and every other item must be a code too, so
 * `[EN ROUTE]` or the French "en" of a title never reads as English. Found in the replay of
 * 418f4216: the 18-seeder `DUAL (EN FR/VOSTFR)` episode still read French, so a 1-seeder
 * `DUBBED (EN)` copy went first.
 */
const EN_CODE_LIST_RX = /[[(]\s*(?:(?:[A-Z]{2,3}(?:-[A-Z]{2})?|VOSTFR|VOSTA)[\s,/+&|;]+)*EN(?:-(?:US|GB))?(?:[\s,/+&|;]+(?:[A-Z]{2,3}(?:-[A-Z]{2})?|VOSTFR|VOSTA))*\s*[\])]/
/**
 * English joined to another track by `+` (`VOSTFR+EN`, `EN+PT`), or the French scene's `VOSTA` (VO sous-titrée anglais:
 * English subtitles). Upper-case `EN` only. Read only before a subtitle claim folds a row (`detectReleaseLanguage`).
 */
const ENGLISH_JOINED_RX = /\+EN(?=$|[\s\])_.,+&|/-])|(?:^|[\s[(_.,+&|/-])EN\+|(?:^|[\s[(_.,+&|/-])VOSTA(?=$|[\s\])_.,+&|/-])/
/** @param {string} t */
const namesEnglishCode = (t) => ENGLISH_CODE_RX.test(t) || EN_CODE_LIST_RX.test(t)

/**
 * Two-letter codes that stand for a subtitle language when they fill a bracket alone. Not JP
 * (the audio track, owner C4) and not EN (English, which `namesEnglish` reads).
 */
const BRACKET_ONLY_CODES = new Map([
  ['pt', 'pt'], ['es', 'es'], ['fr', 'fr'], ['de', 'de'], ['it', 'it'],
  ['ru', 'ru'], ['pl', 'pl'], ['ar', 'ar'], ['tr', 'tr'], ['vi', 'vi'], ['kr', 'ko'], ['cn', 'zh']
])

/**
 * The language a bracket names by its two-letter code and nothing else, or `null`. The leading
 * bracket is the group's name and is read by `detectGroupLanguage` instead.
 * @param {string} t
 * @returns {string | null}
 */
function bracketLanguageCode (t) {
  const body = t.replace(LEADING_GROUP_RX, ' ')
  for (const [, inner] of body.matchAll(/[[(]\s*([A-Za-z]{2})\s*[\])]/g)) {
    const code = BRACKET_ONLY_CODES.get(inner.toLowerCase())
    if (code) return code
  }
  return null
}

/**
 * Label for a fallback row. `known` is the language the *source* implies when the name
 * itself carries no tag — a row pulled from the all-anime category is non-English by
 * construction even when it says nothing.
 * @param {string} title
 * @param {string} [known]
 * @returns {string}
 */
export function releaseLanguageLabel (title, known) {
  const code = detectReleaseLanguage(title) || known || 'other'
  return LANGUAGE_LABELS[code] || LANGUAGE_LABELS.other
}

/*
 * ---------------------------------------------------------------------------------------
 * Source-bucket evidence. Everything below judges rows that reached the pool through a
 * non-English *search scope*, and is deliberately kept out of `detectReleaseLanguage`: that
 * function labels every row from every host, and widening its English vocabulary would
 * promote rows that were never in question.
 * ---------------------------------------------------------------------------------------
 */

/**
 * Explicit English: the title says English subtitles or English audio in so many words.
 *
 * List separators count as boundaries next to the usual ones because sub lists are written
 * "JPN+ENG", "Eng, Spa", "sub:eng,fre", "PL&ENG subs", "+eng&rus softsub". `EN` is only read
 * in a bracket of its own or glued to "sub" here — as a bare token it is too short to mean
 * anything; `EN_LISTED_RX` reads it inside a list.
 */
const EXPLICIT_ENGLISH_RX = /(?:^|[\s[(_./+,:;|&-])(?:ENG|English|Eng(?:lish)?[\s_.-]?(?:Subs?|Subbed|Subtitles?|Dub(?:bed)?)|EN(?:[-/+&][A-Z]{2,3})*[\s_.-]?Subs?|Subs?[\s_.-]?(?:EN|ENG))(?:$|[\s\])_./+,:;|&-])|[[(]EN[\])]/i
/**
 * `EN` as one item of a language list — `Sub(GB,BIG5,JP,EN)`, `[JP, PT-BR, EN, SP, FR]`,
 * `(EN|VOSTFR)`, `[EN&Chinese-Sub]`, `[EN-US]`. Upper case only and delimited by list
 * punctuation on both sides, so the French "en" of a title never reads as English.
 */
const EN_LISTED_RX = /(?<=[[(,|&+/:;]\s*)EN(?:-US)?(?=\s*[\]),|&+/;])/
/** @param {string} t */
const namesEnglish = (t) => EXPLICIT_ENGLISH_RX.test(t) || EN_LISTED_RX.test(t) || namesEnglishCode(t)
/** "Multi-Sub" releases carry every common track, English first among them. */
const MULTI_SUB_RX = /(?:^|[\s[(_./+,-])(?:Multi[\s_.-]?Subs?|MultiSubs?|Multiple[\s_.-]Subtitles?)(?:$|[\s\])_./+,-])/i
/** Japanese plus an English dub, in the English scene's own vocabulary. */
const DUAL_AUDIO_RX = /(?:^|[\s[(_./+,-])Dual[\s_.-]?Audio(?:$|[\s\])_./+,-])/i

/** Latin-American Spanish packs: `[Dual Audio Latino]`. */
const LATINO_RX = /(?:^|[\s[(_./-])Latino(?:$|[\s\])_./-])/i
/** Chinese subtitle *tokens* — not bare CJK glyphs, which are as often a Japanese title. */
const CJK_SUB_TOKEN_RX = /(?:^|[\s[(_./-])(?:CHS|CHT|BIG5|简体|繁体|简繁|中文)(?:$|[\s\])_./-])/i
/** Cyrillic, CJK ideographs, Hangul: script, not a language claim, once tokens are read. */
const BARE_SCRIPT_RX = /[\u0400-\u04FF\u4E00-\u9FFF\uAC00-\uD7AF]/g

const CLAIM_OPEN = String.raw`(?:^|[\s[(_./+,|&;-])`
const CLAIM_CLOSE = String.raw`(?:$|[\s\])_./+,|&;-])`
const SUB = String.raw`[\s_.-]?(?:Subs?|Subbed|Subtitles?|Dub(?:bed)?)`
/** @param {string} body */
const claim = (body) => new RegExp(CLAIM_OPEN + '(?:' + body + ')' + CLAIM_CLOSE, 'i')

/**
 * Subtitle / dub *claims*: tokens that only ever mean "this release is in language X", never
 * a word of a show's name. `Russian` alone is "Alya Sometimes Hides Her Feelings in Russian",
 * `ESP` is "Tokyo ESP", `GB` is a size — those are left to the bracket reading below. A
 * language word paired with "Sub"/"Dub", a scene tag (`VOSTFR`, `PT-BR`, `Legendado`), or a
 * language's own word for subtitles (`Napisy`, `Felirat`, `Altyazı`) is a claim.
 *
 * The last five languages have no badge of their own and read as "Non-English"; they are
 * here because "Dual Audio [Sub Indo]" is an Indonesian release, not an English one.
 */
const SUBTITLE_CLAIM_TAGS = [
  ['fr', claim(String.raw`VOSTFR|VOSTA|VFF|VFQ|VF(?!-\d)|TRUEFRENCH|Sub[\s_.-]?FR|Fran[cç]ais|(?:French|FR)` + SUB)],
  ['pt', claim(String.raw`PT[\s_.-]?BR|Legendado|Dublado|Portugu[eê]s|Sub[\s_.-]?PT|(?:Portuguese|PT)` + SUB)],
  ['it', claim(String.raw`SubITA|Sub[\s_.-]?ITA|Italian` + SUB)],
  ['es', claim(String.raw`SubEsp|Sub[\s_.-]?(?:Esp|Spa)|Castellano|Espa[nñ]ol|Latino|(?:Spanish|Esp|Spa)` + SUB)],
  ['de', claim(String.raw`Deutsch|GerSub|DUB[\s_.-]?GER|(?:German|Ger)` + SUB)],
  ['pl', claim(String.raw`Napisy|Lektor|Dubbing[\s_.-]?PL|Sub[\s_.-]?PL|(?:Polish|PL)` + SUB)],
  ['ru', claim(String.raw`Субтитры|Озвучка|(?:Russian|Rus)` + SUB)],
  ['zh', claim(String.raw`CHS|CHT|BIG5|简体|繁体|简繁|中文|Chinese` + SUB)],
  ['ko', claim(String.raw`KOR|Korean` + SUB)],
  ['ar', claim(String.raw`Arabic|مترجم`)],
  ['id', claim(String.raw`SubIndo|Sub[\s_.-]?Indo|Indonesian?|Bahasa|Indo` + SUB)],
  ['vi', claim(String.raw`Vietsub|Vietnamese|Viet` + SUB)],
  ['tr', claim(String.raw`T[üu]rk[cç]e|Altyaz[ıi]l?[ıi]?|(?:Turkish|TR)` + SUB)],
  ['hu', claim(String.raw`Magyar|Felirat(?:os)?|Hungarian`)],
  ['th', claim(String.raw`ซับไทย|Thai` + SUB)]
]

/**
 * Bare three-letter codes are claims only in the case the scene writes them: `ITA`, `RUS`,
 * `GER`. In mixed case they are words — "Yuusha Party ni Kawaii Ko ga **Ita** node" is
 * Japanese for "there was". The mixed-case code still counts standing alone in a bracket
 * (`(Rus)`, `[Ger]`, see `BRACKET_LANGUAGE_WORDS`), as the title's last word
 * ("Kaitou Joker [S02] / Mysterious Joker 720 Rus"), or paired with another track code
 * ("Dual-Audio.Ita.Jap", "Jpn,Ger").
 */
const TRACK_CODE = String.raw`(?:JAP|JPN|JP|ENG|SPA|ESP|GER|DEU|ITA|RUS|FRE|FRA|POR|KOR|CHI)`
const TRACK_JOIN = String.raw`[\s./+,&|-]+`
const BARE_CODE_CLAIMS = [
  ['it', 'ITA'],
  ['ru', 'RUS'],
  ['de', 'GER']
].map(([code, word]) => /** @type {[string, RegExp[]]} */ ([code, [
  new RegExp(CLAIM_OPEN + word + CLAIM_CLOSE),
  new RegExp(String.raw`(?:^|[\s_.-])` + word + String.raw`(?:\.[a-z0-9]{2,4})?\s*$`, 'i'),
  new RegExp(CLAIM_OPEN + '(?:' + word + TRACK_JOIN + TRACK_CODE + '|' + TRACK_CODE + TRACK_JOIN + word + ')' + CLAIM_CLOSE, 'i')
]]))

/**
 * A language word standing alone as one element of a bracket — `[Russian]`, `(ESP)`, `[GB]`,
 * `(VF, FRENCH, …)` — is a tag; the same word inside a show's name is not.
 */
// Two-letter codes count too (owner C4: "PT Is lang code for Portugeese"): only as a whole
// element of a bracket, where they cannot be a word of the show's name.
const BRACKET_LANGUAGE_WORDS = [
  ['it', /^(?:ITA|IT|Italian)$/i],
  ['de', /^(?:GER|DE|German)$/i],
  ['ru', /^(?:RUS|RU|Russian)$/i],
  ['fr', /^(?:FRENCH|FRE|FRA|FR)$/i],
  ['es', /^(?:ESP|SPA|ES|Spanish)$/i],
  ['pt', /^(?:POR|PT|Portuguese)$/i],
  ['pl', /^(?:PL|POL|Polish)$/i],
  ['zh', /^(?:GB|CN|Chinese)$/i],
  ['ko', /^(?:KR|Korean)$/i],
  ['ar', /^(?:ARA|AR)$/i],
  ['tr', /^(?:TUR|TR|Turkish)$/i],
  ['vi', /^(?:VIE|VI)$/i],
  ['th', /^(?:THA|Thai)$/i]
]

/** The claims again, global, so every match of one can be read. */
const SUBTITLE_CLAIM_TAGS_ALL = SUBTITLE_CLAIM_TAGS.map(([code, re]) => /** @type {[string, RegExp]} */ ([code, new RegExp(re.source, 'gi')]))
/** A claim that names the audio track, not the subtitles. */
const DUB_CLAIM_RX = /dub|lektor|озвучк/i

/**
 * The language of a subtitle / dub claim token anywhere in the title (`SUBTITLE_CLAIM_TAGS`), or `null`.
 * @param {string} t
 * @param {boolean} [subtitlesOnly] skip a claim that names a dub (`Chinese Dub`, `Dublado`, `Lektor`)
 * @returns {string | null}
 */
function subtitleClaimTag (t, subtitlesOnly = false) {
  if (!subtitlesOnly) {
    for (const [code, re] of SUBTITLE_CLAIM_TAGS) {
      if (re.test(t)) return code
    }
    return null
  }
  for (const [code, re] of SUBTITLE_CLAIM_TAGS_ALL) {
    for (const m of t.matchAll(re)) {
      const core = m[0].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
      if (DUB_CLAIM_RX.test(core)) continue
      // A bare three-letter code (`KOR`, `CHS`) is a track list's item: `BARE_CODE_CLAIMS` and `LANGUAGE_TAGS` read those.
      if (/^[A-Za-z]{3}$/.test(core)) continue
      // An added track: `(with Spanish subs)`, `w/ Spanish subs`, `Romaji + Spanish Sub` say nothing of the English one.
      if (/(?:\bwith|\bw\/|\band|[+&])\s*$/i.test(t.slice(0, (m.index || 0) + m[0].indexOf(core)))) continue
      return code
    }
  }
  return null
}

/**
 * A claim token anywhere, or a language word standing alone in a bracket.
 * @param {string} t
 * @param {boolean} skipGroup leave the leading bracket out: it names the group
 * @returns {string | null}
 */
function claimedLanguage (t, skipGroup) {
  const claimed = subtitleClaimTag(t)
  if (claimed) return claimed
  for (const [code, forms] of BARE_CODE_CLAIMS) {
    if (forms.some((re) => re.test(t))) return code
  }
  const body = skipGroup ? t.replace(LEADING_GROUP_RX, ' ') : t
  for (const [, inner] of body.matchAll(/[[(]([^\])[(]*)[\])]/g)) {
    for (const piece of inner.split(/[,+|&;/]/)) {
      const word = piece.trim()
      for (const [code, re] of BRACKET_LANGUAGE_WORDS) {
        if (re.test(word)) return code
      }
    }
  }
  return null
}

/**
 * A subtitle or dub language the title *claims*, or `null`: a claim token anywhere, a
 * language word standing alone in a bracket, or a group named for its language.
 *
 * Words that are as often part of a show's name — "Russian", "ESP", "GB" outside a bracket
 * of their own, a mixed-case "Ita" — are not claims. Japanese and RAW are not read at all:
 * they name the original track.
 *
 * @param {string} title
 * @returns {string | null}
 */
export function subtitleLanguageClaim (title) {
  const t = String(title || '')
  if (!t) return null
  return claimedLanguage(t, false) || detectGroupLanguage(t)
}

/**
 * A streaming service that only carries French and German tracks: its "Multi-Subs" names no
 * English (`Sailor Moon S04 -Tsundere-Raws (ADN) (VF, FRENCH, VOSTFR, Multi-Subs)`).
 */
const FRENCH_SERVICE_RX = /(?:^|[\s[(_.-])ADN(?:$|[\s\])_.-])/

/**
 * The language a row Nyaa files `1_2` (English-translated) states *instead of* English, or
 * `null` when the classification stands.
 *
 * The category is English evidence already, so the title folds the row only when it names
 * another subtitle or dub language and nothing that says English:
 *
 *  - English named anywhere, list items included (`sub:eng,fre`, `Sub(GB,BIG5,JP,EN)`,
 *    `[PL&ENG subs]`), or a "Multi-Sub" pack (Crunchyroll, Netflix and Disney+ rips carry
 *    English among their tracks) keeps it English. A French-only service's multi-sub does not.
 *  - Only outright claims fold it (`claimedLanguage`). The group name is not read — `[De.us]`
 *    is an English group, and language-named groups collide with ordinary names — and
 *    neither is the leading bracket as a language word (`[GB] Dominion Tank Police`).
 *  - "Dual Audio" says nothing either way: the second track is as often Korean, Russian,
 *    German or Italian (`[Dual Audio KOR+JPN]`, `[DualAudio JAP-RUS]`,
 *    `(Dual Audio - Jpn,Ger)`, `(ITA BD 1080p - 5.1ch Dual Audio)`), so a claim beside it
 *    still folds the row and its absence leaves the row English.
 *
 * @param {string} t
 * @returns {string | null}
 */
function englishTranslatedClaim (t) {
  if (!t || namesEnglish(t)) return null
  if (MULTI_SUB_RX.test(t) && !FRENCH_SERVICE_RX.test(t)) return null
  return claimedLanguage(t, true)
}

/**
 * A language the title *names* other than English, read harder than `detectReleaseLanguage`
 * reads it, or `null`.
 *
 * Two differences, both in the direction of keeping a row foreign:
 *
 *  - Lists separated by `,` `+` `|` `&` `;` count: `(VF, FRENCH, VOSTFR, Multi-Subs)` names
 *    French three times, and `detectReleaseLanguage` sees none of them because a comma is not
 *    one of its tag boundaries.
 *  - "Multi-Sub" and "Dual Audio" do not short-circuit. Neither says *which* languages:
 *    `-Tsundere-Raws (ADN) (VF, FRENCH, VOSTFR, Multi-Subs)` is a French service's French and
 *    German tracks, `[Dual Audio][Sub Esp]` a Japanese and a Spanish one.
 *
 * Japanese and RAW tags are ignored next to "Dual Audio" / "Multi-Sub" — there `JPN` names
 * the original track, not the subtitles. Bare Cyrillic/CJK/Hangul glyphs are ignored
 * throughout: they are the native title of an English release as often as a subtitle claim.
 *
 * @param {string} t
 * @returns {string | null}
 */
function namedForeignLanguage (t) {
  const spaced = t.replace(/[,+|&;]/g, ' ')
  const letters = spaced.replace(BARE_SCRIPT_RX, ' ')
  const multiTrack = DUAL_AUDIO_RX.test(t) || MULTI_SUB_RX.test(t)
  for (const [code, re] of LANGUAGE_TAGS) {
    if (multiTrack && (code === 'ja' || code === 'raw')) continue
    if (re.test(letters)) return code
  }
  if (LATINO_RX.test(spaced)) return 'es'
  if (CJK_SUB_TOKEN_RX.test(spaced)) return 'zh'
  return subtitleLanguageClaim(t)
}

/**
 * Explicit in-title evidence that the release is usable in English.
 *
 * Stronger than "no foreign tag": the title must *say* English subs or an English dub, or
 * say "Multi-Sub" / "Dual Audio" while naming no other language. `[Multi Subs] VOSTFR` and
 * `[Dual Audio][Sub Esp]` are not English evidence; `[Dual Audio][Eng/Spa Subs]` is.
 *
 * @param {string} title
 * @returns {boolean}
 */
export function hasEnglishReleaseMarker (title) {
  const t = String(title || '')
  if (!t) return false
  if (namesEnglish(t)) return true
  return (MULTI_SUB_RX.test(t) || DUAL_AUDIO_RX.test(t)) && !namedForeignLanguage(t)
}

/**
 * Language a title *states* for a row whose English-ness is in question, or `null`.
 *
 * With no classification: `detectReleaseLanguage`, then — unless the title names English
 * outright — the harder reading of `namedForeignLanguage`, which catches comma-listed tags,
 * the claims `detectReleaseLanguage` has no vocabulary for (`Sub Indo`, `Vietsub`, `Türkçe`),
 * and the foreign "Multi-Sub" / "Dual Audio" packs it waves through as English. Its errors
 * keep a row foreign, the safe side.
 *
 * For a row Nyaa files `1_2` (`opts.category`) the classification is English evidence
 * already: only a title that names another language and nothing English folds it (see
 * `englishTranslatedClaim`), so "Tokyo ESP (Dual Audio)" or "… Hides Her Feelings in Russian"
 * never folds on a word of the show's name, and `[Trix] … [Multi Subs] (VOSTFR)` stays English.
 *
 * @param {string} title
 * @param {{ category?: string }} [opts]
 * @returns {string | null}
 */
export function statedReleaseLanguage (title, opts = {}) {
  const t = String(title || '')
  if (String(opts.category || '') === '1_2') return englishTranslatedClaim(t)
  const code = detectReleaseLanguage(t)
  if (code) return code
  if (namesEnglish(t)) return null
  return namedForeignLanguage(t)
}

/**
 * Group names too generic to say who subbed anything. They sit in the fansub archive
 * because someone once released under them, and so does every uploader who wants no name.
 */
const GENERIC_GROUP_NAMES = new Set(['anon', 'anonymous', 'unknown', 'nogroup', 'none'])

/**
 * Language label for a row that only reached the pool through a *non-English source bucket*
 * — Nyaa's all-anime `1_0` fallback — or `null` when the row is English after all.
 *
 * The bucket is not the release. A `1_0` search returns English-translated rows the narrower
 * `1_2` ladder simply missed (`[Exiled-Destiny] Comic Party: Revolution Complete (Dual
 * Audio)` is filed `1_2` on Nyaa and was folded as "Non-English" all the same), so the row
 * is judged on its own evidence, strongest first:
 *
 *  1. A title that names a foreign language keeps it — `VOSTFR`, `Sub ITA`, `PT-BR`, `[RUS]`
 *     — whatever its category says. In `1_2` only an outright claim with nothing English
 *     beside it counts, not a word that may be the show's name (see `statedReleaseLanguage`).
 *  2. The row's own classification wins when the source states one. Nyaa `1_2`
 *     (English-translated) is English; `1_3` (non-English), `1_4` (raw) and any other Nyaa
 *     category stay non-English even when the title carries an English marker — uploaders
 *     file `[Eng Sub]` packs under raw, and the classification is the better-curated of the two.
 *  3. Only with no classification at all: an explicit English marker in the title (English
 *     subs, Dual Audio, Multi-Sub), then a known English fansub group (fansubdb lists only
 *     groups that sub in English), makes the row English.
 *
 * Everything else keeps the bucket's label: absence of evidence never unfolds.
 *
 * @param {string} title
 * @param {{ category?: string, isEnglishGroup?: (group: string) => boolean }} [opts]
 * @returns {string | null}
 */
export function sourceBucketLanguageLabel (title, opts = {}) {
  const category = String(opts.category || '')
  const code = statedReleaseLanguage(title, { category })
  if (code) return LANGUAGE_LABELS[code] || LANGUAGE_LABELS.other
  if (category === '1_2') return null
  if (category === '1_4') return LANGUAGE_LABELS.raw
  if (category) return LANGUAGE_LABELS.other
  if (hasEnglishReleaseMarker(title)) return null
  if (typeof opts.isEnglishGroup === 'function') {
    const group = String(title || '').match(LEADING_GROUP_RX)?.[1]?.trim() || ''
    const folded = group.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (folded && !GENERIC_GROUP_NAMES.has(folded) && opts.isEnglishGroup(group)) return null
  }
  return LANGUAGE_LABELS.other
}
