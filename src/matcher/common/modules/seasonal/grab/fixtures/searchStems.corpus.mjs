/**
 * Golden fixtures from Nyaa RSS vs Shiru stem analysis.
 * Assert expected search stems / query roles — not show-specific production branches.
 *
 * Production-miss regressions (remake/year, season synonyms, absolute budget, SeaDex,
 * sort pin) live in regression.corpus.mjs.
 *
 * Each row:
 *   inputTitles — AL-style titles fed to expandTitleVariants / buildSearchQueries
 *   mustIncludeStem — regexes that must appear in searchQueries
 *   mustNotIncludeStem — regexes that must NOT appear (false promotions)
 *   mustMatchRelease — sample Nyaa titles that must match via releaseMatchesTargetTitles
 *   mustNotMatchRelease — false-positive releases that must NOT match
 *   budgetMust* — legacy fields ignored unless assertLiveQueries (see liveQuery.corpus.mjs)
 */
export const SEARCH_STEM_CORPUS = [
  {
    id: 'caramelise',
    inputTitles: ['Otome Kaijuu Caramelise'],
    mustIncludeStem: [/otome\s+kaijuu\s+caramelise/i, /carameliser/i],
    mustNotIncludeStem: [/^caramelise$/i, /^carameliser$/i],
    mustMatchRelease: ['[Erai-raws] Otome Kaijuu Carameliser - 03 [1080p]'],
    seasonHint: null,
    episode: 3
  },
  {
    id: 'dodge-danko',
    inputTitles: ['Honoo no Toukyuujo Dodge Danko'],
    mustIncludeStem: [/dodge\s+danko/i],
    mustNotIncludeStem: [],
    mustMatchRelease: ['[shincaps] Honoo no Toukyuujo Dodge Danko - 03 (ANIPLUS 1920x1080 H264 AAC).ts'],
    seasonHint: null,
    episode: 3
  },
  {
    id: '100-nin',
    inputTitles: ['Kimi no Koto ga Dai Dai Dai Dai Daisuki na 100-nin no Kanojo'],
    mustIncludeStem: [/100[-\s]?nin\s+no\s+kanojo/i],
    mustNotIncludeStem: [],
    mustMatchRelease: [],
    seasonHint: null,
    episode: 1
  },
  {
    id: 're-zero',
    inputTitles: ['Re:Zero kara Hajimeru Isekai Seikatsu'],
    mustIncludeStem: [/re\s*zero/i],
    mustNotIncludeStem: [/^isekai\s+seikatsu$/i],
    mustMatchRelease: [],
    seasonHint: null,
    episode: 1
  },
  {
    id: 'himawari',
    inputTitles: ['Grow Up Show: Himawari no Circus-dan'],
    mustIncludeStem: [/himawari/i],
    // Short subtitle head may remain as a secondary stem; primary must keep Himawari.
    mustNotIncludeStem: [],
    primaryMustInclude: [/himawari/i],
    mustMatchRelease: [],
    seasonHint: null,
    episode: 1
  },
  {
    id: 'yumemita',
    inputTitles: ['BanG Dream! Yumemita'],
    mustIncludeStem: [/yumemita/i],
    mustNotIncludeStem: [],
    mustMatchRelease: [],
    seasonHint: null,
    episode: 1
  },
  {
    id: 'gaikotsu-s2',
    inputTitles: [
      'Gaikotsu Kishi-sama, Tadaima Isekai e Odekakechuu II',
      'Skeleton Knight in Another World Season 2',
      'Gaikotsu Kishi-sama II'
    ],
    mustIncludeStem: [/gaikotsu.*(S2|2nd\s+season|season\s+2)|\bII\b.*gaikotsu|gaikotsu.*\bII\b/i],
    mustNotIncludeStem: [/tadaima/i],
    mustMatchRelease: [
      '[SubsPlease] Gaikotsu Kishi-sama, Tadaima Isekai e Odekakechuu S2 - 01 (1080p) [FEA68C8C].mkv',
      '[Erai-raws] Gaikotsu Kishi-sama Tadaima Isekai e Odekake-chuu II - 01 [1080p CR WEBRip HEVC AAC][MultiSub]'
    ],
    seasonHint: 2,
    episode: 1,
    budgetMustInclude: [
      /gaikotsu\s+kishi\s+sama\s+S2(\s+-\s+01)?/i,
      /gaikotsu\s+kishi\s+sama\s+II\s+-\s+01/i
    ],
    primaryMustInclude: [/gaikotsu.*(S2|\bII\b)/i]
  },
  {
    // ani.zip nick "kanokari s3" must not starve romaji/english season stems in the 4-slot budget
    id: 'kanokari-s3-nick-demote',
    inputTitles: [
      'kanokari s3',
      'Rent-a-Girlfriend (2023)',
      'Kanojo, Okarishimasu 3rd Season',
      'Rent-a-Girlfriend Season 3'
    ],
    mustIncludeStem: [
      /kanojo\s+okarishimasu\s+S3/i,
      /kanojo\s+okarishimasu\s+3rd\s+season/i,
      /rent\s+a\s+girlfriend/i
    ],
    mustNotIncludeStem: [/^kanokari(\s+\d+)?(\s+3rd\s+season)?$/i],
    primaryMustInclude: [/kanojo\s+okarishimasu|rent\s+a\s+girlfriend/i],
    mustMatchRelease: [
      '[Erai-raws] Rent-a-Girlfriend 3rd Season - 01 [1080p][Multiple Subtitle].mkv',
      '[SubsPlease] Kanojo, Okarishimasu 3rd Season - 01 (1080p) [ABCD1234].mkv'
    ],
    seasonHint: 3,
    episode: 1,
    // Absolute ep exists but divergent romaji/english must own the 4th slot for Erai;
    // continuous absolute is intentionally deferred when bases[1] is present.
    budgetMustInclude: [
      /(?:kanojo\s+okarishimasu|rent\s+a\s+girlfriend)(?:\s+20\d{2})?\s+S3(\s+-\s+01)?/i,
      /(?:kanojo\s+okarishimasu|rent\s+a\s+girlfriend)(?:\s+20\d{2})?\s+(?:3rd\s+season|Season\s+3)\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^kanokari\b/i]
  },
  {
    // ani.zip nick "kokoroco" is a fold-prefix of "kokoro connect" — must not erase the real title
    id: 'kokoroco-prefix-nick-demote',
    inputTitles: ['Kokoro Connect', 'kokoroco'],
    mustIncludeStem: [/^kokoro\s+connect$/i],
    mustNotIncludeStem: [],
    primaryMustInclude: [/^kokoro\s+connect$/i],
    mustMatchRelease: [
      '[Erai-raws] Kokoro Connect - 01 ~ 13 [1080p][Multiple Subtitle]',
      '[Oyatsu] Kokoro Connect - 01v2 (1280x720 10bit h264 AAC) [c20f841c].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/kokoro\s+connect\s+-\s+01/i],
    budgetMustNotInclude: [/^kokoroco\b/i]
  },
  {
    // "? of the Dead" arc sequels: emit bare arc body (not korezombie S2 / forced S2 tag)
    id: 'question-arc-of-the-dead-bare',
    inputTitles: [
      'korezombie s2',
      'Is This a Zombie? Of the Dead',
      'Kore wa Zombie desu ka? of the Dead',
      'Kore wa Zombie Desu ka? Jigoku-hen'
    ],
    mustIncludeStem: [/zombie.*of\s+the\s+dead|jigoku\s+hen/i],
    mustNotIncludeStem: [],
    primaryMustInclude: [/zombie|jigoku/i],
    mustMatchRelease: [
      '[Doki-AFFTW] Kore wa Zombie Desu ka of the Dead - 01 (1920x1080 Hi10P BD FLAC)',
      '[Serendipity] Kore wa Zombie desu ka of the Dead (Is This a Zombie of the Dead) - 01'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 15,
    budgetMustInclude: [/of\s+the\s+dead\s+-\s+01|jigoku\s+hen\s+-\s+01/i],
    budgetMustNotInclude: [/^korezombie\b/i]
  },
  {
    // Song/project synonyms must not beat the AL primary title
    id: 'mekakucity-actors-over-kagerou-days',
    inputTitles: [
      'Mekakucity Actors',
      'Mekakucity',
      'Kagerou Days',
      'Heat-Haze Days',
      'Kagerou Project'
    ],
    mustIncludeStem: [/mekakucity\s+actors/i],
    primaryMustInclude: [/mekakucity\s+actors/i],
    mustMatchRelease: [
      '[HorribleSubs] Mekakucity Actors - 01 [1080p].mkv',
      '[Commie] Mekakucity Actors - 01 [720p].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/mekakucity\s+actors\s+-\s+01/i],
    budgetMustNotInclude: [/^kagerou\s+days$/, /^heat\s+haze\s+days$/]
  },
  {
    // Trailing season digit + seasonHint must not double-tag ("psycho pass 2 S2")
    id: 'trailing-season-digit-no-double-tag',
    inputTitles: ['PSYCHO-PASS 2', 'Psycho-Pass 2'],
    mustIncludeStem: [/^psycho\s+pass\s+2$/i, /psycho\s+pass\s+S2/i],
    mustNotIncludeStem: [/psycho\s+pass\s+2\s+S2/i, /psycho\s+pass\s+2\s+2nd\s+season/i],
    primaryMustInclude: [/psycho\s+pass\s+2/i],
    mustMatchRelease: [
      '[Erai-raws] Psycho-Pass 2 - 01 ~ 11 [720p][Multiple Subtitle]',
      '[HorribleSubs] Psycho-Pass 2 - 01 [1080p].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 23,
    budgetMustInclude: [/psycho\s+pass\s+2\s+-\s+01/i],
    budgetMustNotInclude: [/psycho\s+pass\s+2\s+S2/i]
  },
  {
    // AL/mapping uses Roman II — Erai indexes "Date A Live II", not "Date A Live 2"
    id: 'date-a-live-ii-roman-over-digit',
    inputTitles: ['Date A Live II', 'Date A Live 2'],
    mustIncludeStem: [/date\s+a\s+live\s+II/i],
    primaryMustInclude: [/date\s+a\s+live\s+II/i],
    mustMatchRelease: [
      '[Erai-raws] Date A Live II - 01 ~ 10 [1080p CR WEB-DL AVC AAC][MultiSub] [BATCH]'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 14,
    budgetMustInclude: [/date\s+a\s+live\s+II\s+-\s+01/i],
    budgetMustNotInclude: [/^date\s+a\s+live\s+2\s+-\s+01/i, /date\s+a\s+live\s+2\s+II/i]
  },
  {
    // S1 must not accept sequel-tagged releases (Dr. Stone S4); short franchise
    // stem needs early group hints so Erai is not buried under S3/S4 Nyaa flood.
    id: 'dr-stone-s1-rejects-s4',
    inputTitles: ['Dr. Stone', 'Dr. STONE'],
    mustIncludeStem: [/^dr\s+stone$/i],
    mustMatchRelease: [
      '[Erai-raws] Dr. Stone - 01 [1080p][Multiple Subtitle]'
    ],
    mustNotMatchRelease: [
      '[ASW] Dr. Stone S4 - 01 [1080p HEVC x265 10Bit][AAC]',
      '[SubsPlease] Dr. Stone S4 - 01 (1080p) [06BD0A35].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [
      /dr\s+stone\s+-\s+01/i,
      /dr\s+stone\s+-\s+01\s+(?:Erai-raws|HorribleSubs|SubsPlease)/i
    ],
    budgetMustNotInclude: [/dr\s+stone\s+S01E01/i]
  },
  {
    // Movie synonym must not beat the TV franchise stem
    id: 'oshi-no-ko-over-mother-and-children',
    inputTitles: [
      'Oshi no Ko',
      'Favorite Girl',
      "My Idol's Child",
      '[Mein*Star]',
      'Anak Idola',
      '[Oshi no Ko] Mother and Children'
    ],
    mustIncludeStem: [/^oshi\s+no\s+ko$/i],
    mustNotIncludeStem: [/mother\s+and\s+children/i],
    primaryMustInclude: [/^oshi\s+no\s+ko$/i],
    mustMatchRelease: [
      '[Erai-raws] Oshi no Ko - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Oshi no Ko - 01 (1080p) [ABCD1234].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/oshi\s+no\s+ko\s+-\s+01/i],
    budgetMustNotInclude: [/mother\s+and\s+children/i]
  },
  {
    // Ultra-generic "Another" must promote group-scoped queries (Nyaa noise flood)
    id: 'another-ultrageneric-group-hints',
    inputTitles: ['Another'],
    mustIncludeStem: [/^another$/i],
    primaryMustInclude: [/^another$/i],
    mustMatchRelease: [
      '[HorribleSubs] Another - 01 [720p].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/another\s+-\s+01\s+(?:Erai-raws|HorribleSubs|SubsPlease)/i],
    budgetMustNotInclude: [/another\s+S01E01/i]
  },
  {
    // Colon-arc AL English (function words) before wrong ani.zip romanization
    id: 'arknights-perish-over-fuyuin',
    inputTitles: [
      'Arknights: PERISH IN FROST',
      'Arknights: Touin Kiro',
      'Arknights: Fuyuin Kiro',
      'Arknights: Perish in Frost',
      'Arknights Season 2'
    ],
    // Simulate collectTitleSources order via forSearch in selftest — use english first
    mustIncludeStem: [/arknights\s+perish\s+in\s+frost/i],
    primaryMustInclude: [/perish\s+in\s+frost/i],
    mustMatchRelease: [
      '[Erai-raws] Arknights - Perish in Frost - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 9,
    budgetMustInclude: [/arknights\s+perish\s+in\s+frost\s+-\s+01/i],
    budgetMustNotInclude: [/^arknights\s+fuyuin\b/i]
  },
  {
    // Erai hyphenates "Ame-iro"; AL writes "Ameiro" — search must emit the split form
    id: 'ameiro-hyphen-split',
    inputTitles: ['Bokura no Ameiro Protocol', 'Our Rainy Protocol', 'Protocol: Rain'],
    mustIncludeStem: [/ame-iro|ame\s+iro/i, /ameiro/i],
    mustNotIncludeStem: [],
    mustMatchRelease: [
      '[Erai-raws] Bokura no Ame-iro Protocol - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/ame-iro|ame\s+iro/i, /ameiro/i]
  },
  {
    // Movie/special subtitle must not starve the TV scene stem
    id: 'dandadan-drop-first-encounter',
    inputTitles: ['Dan Da Dan', 'DAN DA DAN: FIRST ENCOUNTER', 'Dandadan'],
    mustIncludeStem: [/^dan\s+da\s+dan$/i],
    mustNotIncludeStem: [/first\s+encounter/i],
    primaryMustInclude: [/^dan\s+da\s+dan$/i],
    mustMatchRelease: [],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/^dan\s+da\s+dan(\s+-\s+01)?$/i],
    budgetMustNotInclude: [/first\s+encounter/i]
  },
  {
    // Arc subtitle seasons (Science Future) need bare stem — Erai uses Part N not 4th Season
    id: 'dr-stone-science-future-bare-arc',
    inputTitles: ['Dr. Stone: Science Future', 'Dr.STONE Season 4'],
    mustIncludeStem: [/dr\s+stone\s+science\s+future(?!\s+(?:\d+(?:st|nd|rd|th)\s+season|s\d+))/i],
    mustNotIncludeStem: [],
    mustMatchRelease: [
      '[Erai-raws] Dr. Stone: Science Future Part 3 - 02 [1080p CR WEBRip HEVC AAC][MultiSub]'
    ],
    seasonHint: 4,
    episode: 2,
    budgetMustInclude: [
      /dr\s+stone\s+science\s+future\s+-\s+02/i,
      /dr\s+stone\s+(?:S4|IV|4th\s+Season)\s+-\s+02/i
    ],
    primaryMustInclude: [/science\s+future/i]
  },
  {
    // Long English dump (≥5 tokens): promote glued scene nick (eiyuu ou → eiyuuou)
    // into bases[1] so SubsPlease "eiyuuou - 01" fits the 4-query budget.
    id: 'eiyuuou-scene-nick-promote',
    inputTitles: [
      'Reborn to Master the Blade: From Hero-King to Prodigy Smith',
      'Eiyuuou, Bu wo Kiwameru Tame Tenseisu',
      'Eiyuu Ou, Bu wo Kiwameru Tame Tenseisu'
    ],
    mustIncludeStem: [/eiyuuou/i],
    mustNotIncludeStem: [],
    mustMatchRelease: [
      '[SubsPlease] Eiyuuou, Bu wo Kiwameru Tame Tenseisu - 01 (1080p) [ABCD1234].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/eiyuuou\s+-\s+01/i, /eiyuuou\s+bu\s+[wo]o?\s+kiwameru\s+-\s+01|eiyuu\s+ou\s+bu\s+[wo]o?\s+kiwameru\s+-\s+01/i],
    primaryMustInclude: [/reborn\s+to\s+master\s+the\s+blade|eiyuu/i]
  },
  {
    // Long Erai romaji (≥8 toks) must beat useless short nick (jukishi)
    id: 'long-romaji-over-short-nick',
    inputTitles: [
      'The Exiled Heavy Knight Knows How to Game the System',
      'Tsuihou sareta Tensei Juukishi wa Game Chishiki de Musou suru',
      'jukishi'
    ],
    mustIncludeStem: [/tsuihou\s+sareta\s+tensei\s+juukishi/i],
    mustMatchRelease: [
      '[Erai-raws] Tsuihou sareta Tensei Juukishi wa Game Chishiki de Musou suru - 03 [1080p CR WEBRip HEVC AAC][MultiSub]',
      '[SubsPlease] Tsuihou sareta Tensei Juukishi wa Game Chishiki de Musou suru - 03 (1080p) [D0EE360D].mkv'
    ],
    seasonHint: null,
    episode: 3,
    budgetMustInclude: [/tsuihou\s+sareta\s+tensei\s+juukishi.*-\s+03/i],
    budgetMustNotInclude: [/^jukishi\s+-\s+03$/i]
  },
  {
    // Short English (3–4 toks) + long romaji + 6-char scene nick (Madome / Erai)
    id: 'short-english-scene-nick-madome',
    inputTitles: [
      "An Archdemon's Dilemma",
      'Maou no Ore ga Dorei Elf wo Yome ni Shitanda ga, Dou Medereba Ii?',
      'Madome'
    ],
    mustIncludeStem: [/madome/i, /archdemon/i],
    mustMatchRelease: [
      '[Erai-raws] Madome - 02 [1080p][HEVC][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 2,
    budgetMustInclude: [/madome\s+-\s+02/i],
    primaryMustInclude: [/archdemon/i]
  },
  {
    // Romaji primary + English WEB alt: SxxExx on alt (ToonsHub Narenare S01E03)
    id: 'divergent-alt-sxxexx-web',
    inputTitles: [
      'Na-Nare Hana-Nare',
      'Narenare: Cheer for You!',
      'Nanare Hananare',
      'narenare'
    ],
    mustIncludeStem: [/na\s*nare\s*hana\s*nare|nanare\s+hananare/i],
    mustMatchRelease: [
      '[ToonsHub] Narenare -Cheer for you!- S01E03 1080p CR WEB-DL AAC2.0 H.264 (Multi-Subs)'
    ],
    seasonHint: null,
    episode: 3,
    budgetMustInclude: [/narenare\s+cheer\s+for\s+you\s+S01E03/i],
    budgetMustNotInclude: [/nanare\s+hananare\s+S01E03/i]
  },
  {
    // Spelling twin (caramelise/carameliser) must not starve romaji Erai alt
    id: 'spelling-twin-skip-for-romaji-alt',
    inputTitles: [
      'Kaiju Girl Caramelise',
      'Kaiju Girl Carameliser',
      'Otome Kaijuu Caramelise',
      'Otome Kaijuu Carameliser'
    ],
    mustIncludeStem: [/kaiju\s+girl\s+caramelise/i, /otome\s+kaijuu/i],
    mustMatchRelease: [
      '[Erai-raws] Otome Kaijuu Carameliser - 02 [1080p CR WEBRip HEVC AAC][MultiSub]'
    ],
    seasonHint: null,
    episode: 2,
    budgetMustInclude: [/otome\s+kaijuu\s+caramelis\w*\s+-\s+02/i],
    budgetMustNotInclude: [/kaiju\s+girl\s+carameliser\s+-\s+02/i]
  },
  {
    // Colon-arc S2: Erai/ASW use franchise head - ep without S2
    id: 'colon-arc-franchise-bare-dashed',
    inputTitles: [
      'Saihate no Paladin: Tetsusabi no Yama no Ou',
      'The Faraway Paladin: The Lord of Rust Mountains',
      'The Faraway Paladin Season 2',
      'Saihate no Paladin 2nd Season'
    ],
    mustIncludeStem: [/saihate\s+no\s+paladin|faraway\s+paladin/i],
    mustMatchRelease: [
      '[Erai-raws] Saihate no Paladin - Tetsusabi no Yama no Ou - 01 [1080p][Multiple Subtitle]',
      '[ASW] Saihate no Paladin - 01 [1080p HEVC x265 10Bit][AAC] (The Faraway Paladin)'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 13,
    budgetMustInclude: [/saihate\s+no\s+paladin\s+-\s+01/i]
  },
  {
    // KanColle S2: Erai uses romaji colon-arc; ASW uses franchise S2.
    // Don't demote "… Umi de" as a Romance gloss of "KanColle"; don't truncate
    // "Let's Meet at" mid-preposition.
    id: 'kancolle-itsuka-arc-over-english',
    inputTitles: [
      'KanColle: Itsuka Ano Umi de',
      "KanColle Season 2: Let's Meet at Sea",
      'KanColle: See You Again on Another Quiet Blue Sea',
      'KanKore 2',
      'Kantai Collection: KanColle 2'
    ],
    mustIncludeStem: [/kancolle\s+itsuka\s+ano\s+umi\s+de/i],
    mustNotIncludeStem: [/let\s+s\s+meet\s+at\s+S2$/i],
    mustMatchRelease: [
      '[Erai-raws] KanColle - Itsuka Ano Umi de - 01 [1080p][Multiple Subtitle]',
      '[ASW] KanColle S2 - 01 [1080p HEVC x265 10Bit][AAC]'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 13,
    budgetMustInclude: [
      /kancolle\s+itsuka\s+ano\s+umi\s+de\s+-\s+01/i,
      /kancolle\s+S2\s+-\s+01/i
    ],
    primaryMustInclude: [/itsuka\s+ano\s+umi\s+de/i]
  },
  {
    // Continuous colon-arc S2: English AL gloss leads ("Golden City"); Erai indexes
    // the JP-particle romaji twin ("Retsujitsu no Ougonkyou"). Franchise S2 dual
    // still covers SubsPlease/ASW.
    id: 'made-in-abyss-retsujitsu-over-golden-city',
    inputTitles: [
      'Made in Abyss: The Golden City of the Scorching Sun',
      'Made in Abyss: Retsujitsu no Ougonkyou',
      'Made in Abyss Season 2'
    ],
    mustIncludeStem: [/made\s+in\s+abyss\s+retsujitsu\s+no\s+ougonkyou/i],
    mustMatchRelease: [
      '[Erai-raws] Made in Abyss - Retsujitsu no Ougonkyou - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Made in Abyss S2 - 01 (1080p) [ABCD1234].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 15,
    // Continuous English + JP romaji skips bare so both arc-bare and franchise S2 fit.
    allowSkipBareStem: true,
    budgetMustInclude: [
      /made\s+in\s+abyss\s+retsujitsu\s+no\s+ougonkyou\s+-\s+01/i,
      /made\s+in\s+abyss\s+S2\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^made\s+in\s+abyss\s+-\s+01$/i]
  },
  {
    // Arc subtitle + continuous abs: Erai uses arc body; SubsPlease uses franchise S{n}.
    // Bare franchise "Dr. STONE - 01" must not burn the preferred slot (hits S1).
    id: 'dr-stone-stone-wars-arc-and-s2',
    inputTitles: [
      'Dr. STONE: STONE WARS',
      'Dr. STONE 2',
      'Dr. Stone: Stone Wars'
    ],
    mustIncludeStem: [/dr\s+stone\s+stone\s+wars/i],
    mustMatchRelease: [
      '[Erai-raws] Dr. Stone - Stone Wars - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Dr. Stone S2 - 01 (1080p) [ABCD1234].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 25,
    budgetMustInclude: [
      /dr\s+stone\s+stone\s+wars\s+-\s+01/i,
      /dr\.?\s*stone\s+S2\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^dr\.?\s*stone\s+-\s+01$/i]
  },
  {
    // Abbreviation "NP Angler" must not count as shared-tail twin of "NegaPosi Angler"
    // (that skipped S01E01 and starved EMBER/ToonsHub/VARYG WEB titles).
    id: 'negaposi-s01e01-over-np-abbrev',
    inputTitles: ['NegaPosi Angler', 'Negative Positive Angler', 'NP Angler'],
    mustIncludeStem: [/negaposi\s+angler/i],
    mustMatchRelease: [
      '[Erai-raws] NegaPosi Angler - 01 [1080p][Multiple Subtitle]',
      '[EMBER] NegaPosi Angler S01E01 [1080p] [HEVC WEBRip DDP] (Negative Positive Angler)',
      '[ToonsHub] Negative Positive Angler S01E01 1080p AMZN WEB-DL DDP2.0 H.264 (NegaPosi Angler, Multi-Subs)'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [
      /negaposi\s+angler\s+-\s+01/i,
      /negaposi\s+angler\s+S01E01/i
    ],
    budgetMustNotInclude: [/^np\s+angler\s+-\s+01$/i]
  },
  {
    // English AL gloss leads; Erai/SubsPlease index romaji twin sharing the tail
    id: 'edomae-over-otaku-elf',
    inputTitles: ['Otaku Elf', 'Edomae Elf'],
    mustIncludeStem: [/otaku\s+elf/i, /edomae\s+elf/i],
    mustMatchRelease: [
      '[Erai-raws] Edomae Elf - 01 [1080p] [ENG]',
      '[SubsPlease] Edomae Elf - 01 (1080p) [30667386].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [
      /otaku\s+elf\s+-\s+01/i,
      /edomae\s+elf\s+-\s+01/i
    ],
    budgetMustNotInclude: [/otaku\s+elf\s+S01E01/i]
  },
  {
    // Glued AL compound must beat "Elfen/Elfic Song" translation glosses
    id: 'elfenlied-over-elfen-song',
    inputTitles: ['Elfen Lied', 'elfenlied', 'Elfen Song', 'Elfic Song'],
    mustIncludeStem: [/^elfenlied$/i],
    primaryMustInclude: [/^elfenlied$/i],
    mustMatchRelease: [
      '[HorribleSubs] Elfen Lied - 01 [720p].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/^elfenlied(\s+-\s+01)?$/i],
    budgetMustNotInclude: [/elfen\s+song/i, /elfic\s+song/i]
  },
  {
    // Season-coded arc (2wei Herz): Erai uses bare title without S3
    id: 'prisma-illya-2wei-herz-bare-arc',
    inputTitles: [
      'Fate/kaleid liner Prisma☆Illya 2wei Herz!',
      'Fate/Kaleid Liner Prisma Illya 2wei Herz!',
      'Fate/kaleid liner Prisma☆Illya Zwei Herz!'
    ],
    mustIncludeStem: [/prisma\s+illya\s+2wei\s+herz/i],
    mustNotIncludeStem: [/2wei\s+herz\s+S3/i],
    mustMatchRelease: [
      '[Erai-raws] Fate - kaleid Liner Prisma Illya 2Wei Herz! - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 3,
    episode: 1,
    absoluteEpisode: 23,
    budgetMustInclude: [
      /prisma\s+illya\s+2wei\s+herz\s+-\s+01/i
    ],
    budgetMustNotInclude: [/2wei\s+herz\s+S3\s+-\s+01/i],
    primaryMustInclude: [/2wei\s+herz/i]
  },
  {
    // ALLCAPS / two-token named arc (Noragami Aragoto): scene uses bare without S2.
    id: 'noragami-aragoto-allcaps-bare-arc',
    inputTitles: ['Noragami Aragoto', 'noragami s2', 'Noragami ARAGOTO'],
    mustIncludeStem: [/^noragami\s+aragoto$/i],
    mustMatchRelease: [
      '[HorribleSubs] Noragami Aragoto - 01 [1080p].mkv',
      '[AMN] Noragami Aragoto - 01 [Dual Audio][720p][SoftSub]'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 13,
    budgetMustInclude: [/noragami\s+aragoto\s+-\s+01/i],
    budgetMustNotInclude: [/^noragami\s+aragoto\s+S2\s+-\s+01$/i],
    primaryMustInclude: [/aragoto/i]
  },
  {
    // Named dash-arc sequel (Sotsu): Erai uses bare romaji without S2
    id: 'higurashi-sotsu-bare-arc',
    inputTitles: [
      'Higurashi no Naku Koro ni Sotsu',
      'Higurashi: When They Cry - SOTSU',
      'Higurashi: When They Cry Sotsu',
      'higu s4'
    ],
    mustIncludeStem: [/higurashi\s+no\s+naku\s+koro\s+ni\s+sotsu$/i],
    mustMatchRelease: [
      '[Erai-raws] Higurashi no Naku Koro ni Sotsu - 01 [1080p][Multiple Subtitle].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 25,
    budgetMustInclude: [/higurashi\s+no\s+naku\s+koro\s+ni\s+sotsu\s+-\s+01/i],
    budgetMustNotInclude: [/higurashi\s+no\s+naku\s+koro\s+ni\s+sotsu\s+S2\s+-\s+01/i],
    primaryMustInclude: [/sotsu$/i]
  },
  {
    // Hepburn -ou romaji (Daimaou) over AL Daimao / spaced Dai Mao for Nyaa singles
    id: 'daimaou-ou-over-english-daimao',
    inputTitles: [
      'Demon King Daimao',
      'Daimao',
      'Ichiban Ushiro no Daimaou',
      'Ichiban Ushiro no Dai Mao',
      'Rei Demônio Daimao',
      'El Gran Rey Demonio'
    ],
    mustIncludeStem: [/ichiban\s+ushiro\s+no\s+daimaou/i],
    mustMatchRelease: [
      '[HorribleSubs] Ichiban Ushiro no Daimaou - 01 [720p].mkv',
      '[SubDesu]Ichiban Ushiro no Dai Mao - 01 (1280x720).mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/ichiban\s+ushiro\s+no\s+daimaou\s+-\s+01/i],
    budgetMustNotInclude: [/demon\s+king\s+daimao\s+-\s+01/i]
  },
  {
    // CamelCase scene nick must not false-split on trailing "iro" (HigeHiro ≠ higeh|iro)
    id: 'higehiro-no-iro-false-split',
    inputTitles: [
      'HigeHiro',
      'Higehiro: After Being Rejected, I Shaved and Took in a High School Runaway',
      'Hige wo Soru. Soshite Joshikousei wo Hirou.'
    ],
    mustIncludeStem: [/^higehiro$/i],
    mustNotIncludeStem: [/^higeh\s+iro$/i, /higeh-iro/i],
    primaryMustInclude: [/^higehiro$/i],
    mustMatchRelease: [
      '[SubsPlease] Hige wo Soru. Soshite Joshikousei wo Hirou. - 01 (1080p) [ABCD1234].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [
      /^higehiro(\s+-\s+01)?$/i,
      /hige\s+wo\s+soru.*-\s+01/i
    ],
    budgetMustNotInclude: [/higeh\s+iro/i]
  },
  {
    // PT/ES Konosuba glosses must not burn S2 budget; lead English/romaji season forms.
    id: 'konosuba-s2-over-romance-gloss',
    inputTitles: [
      "Konosuba: God`s Blessing on This Wonderful World! 2",
      'konosuba 2',
      'Kono Subarashii Sekai ni Shukufuku wo! 2',
      'Konosuba! - As Bençãos de Deus Neste Mundo Maravilhoso 2!',
      'Konosuba! Un mundo maravilloso 2'
    ],
    mustIncludeStem: [/konosuba.*(?:S2|2nd\s+Season)/i],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 12,
    budgetMustInclude: [/konosuba\s+S2\s+-\s+01/i],
    budgetMustNotInclude: [/bencaos|mundo\s+maravill/i]
  },
  {
    // Long English gloss must not starve short romaji (pack-only old shows).
    id: 'kuuchuu-buranko-over-irabu-english',
    inputTitles: [
      "Welcome to Irabu's Office",
      'buranko',
      'Kuuchuu Buranko',
      'Kuchu Buranko',
      'Trapeze'
    ],
    mustIncludeStem: [/kuuchuu\s+buranko/i],
    seasonHint: null,
    episode: 1,
    allowSkipBareStem: true,
    budgetMustInclude: [/^kuuchuu\s+buranko(\s+-\s+01)?$/i]
  },
  {
    // Dash-arc S2 with trailing "!": Erai uses bare "… Bear Punch - 01", not franchise S2.
    id: 'kuma-bear-punch-dash-arc',
    inputTitles: [
      'Kuma Kuma Kuma Bear Punch!',
      'kumabear s2',
      'Kuma Kuma Kuma Bear 2nd Season',
      'Kuma Kuma Kuma Bear - Punch!'
    ],
    mustIncludeStem: [/kuma\s+kuma\s+kuma\s+bear\s+punch$/i],
    mustNotIncludeStem: [/^kuma\s+kuma\s+kuma\s+bear$/i],
    primaryMustInclude: [/punch/i],
    mustMatchRelease: [
      '[Erai-raws] Kuma Kuma Kuma Bear Punch - 01 [1080p][HEVC][Multiple Subtitle]',
      '[SubsPlease] Kuma Kuma Kuma Bear S2 - 01 (1080p) [7C631318].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 13,
    budgetMustInclude: [
      /kuma\s+kuma\s+kuma\s+bear\s+punch\s+-\s+01/i,
      /kuma\s+kuma\s+kuma\s+bear\s+S2\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^kuma\s+kuma\s+kuma\s+bear\s+-\s+01$/i]
  },
  {
    // Dead ani.zip nick "maogaku" must not burn the Nyaa budget; Erai indexes the
    // JP-particle franchise. Long English gloss yields to mid romaji.
    id: 'maogaku-nick-yield-to-jp-particle',
    inputTitles: [
      'maogaku',
      'The Misfit of Demon King Academy',
      'Maou Gakuin no Futekigousha',
      'The Misfit of Demon King Academy: History`s Strongest Demon King Reincarnates and Goes to School with His Descendants'
    ],
    mustIncludeStem: [/maou\s+gakuin\s+no\s+futekigousha/i],
    mustMatchRelease: [
      '[Erai-raws] Maou Gakuin no Futekigousha - 01 [1080p][Multiple Subtitle]',
      '[HorribleSubs] Maou Gakuin no Futekigousha - 01 [1080p].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [
      /maou\s+gakuin\s+no\s+futekigousha(\s+-\s+01)?/i
    ],
    budgetMustNotInclude: [/^maogaku$/i]
  },
  {
    // Spin-off brand "konosuba bakuen" is not a locale gloss of bare "konosuba".
    // Erai indexes particle "o" (not AL "wo") — must land in the Nyaa budget.
    id: 'konosuba-bakuen-over-franchise-nick',
    inputTitles: [
      'konosuba bakuen',
      'Konosuba: An Explosion on this Wonderful World!',
      'Kono Subarashii Sekai ni Bakuen wo!',
      'KONOSUBA -An Explosion on This Wonderful World!'
    ],
    mustIncludeStem: [/konosuba\s+bakuen/i, /bakuen\s+o/i],
    primaryMustInclude: [/konosuba\s+bakuen/i],
    mustMatchRelease: [
      '[Erai-raws] Kono Subarashii Sekai ni Bakuen o! - 01 [1080p][HEVC][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [
      /konosuba\s+bakuen(\s+-\s+01)?/i,
      /bakuen\s+o\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^konosuba\s+-\s+01$/i]
  },
  {
    // "Sasayaku You ni" must stay spaced + wo→o (Erai); do not glue You as JP_TAIL
    id: 'sasakoi-you-spaced-particle-o',
    inputTitles: [
      'Sasayaku You ni Koi wo Utau',
      'Whisper Me a Love Song',
      'Sasakoi'
    ],
    mustIncludeStem: [/sasayaku\s+you\s+ni\s+koi\s+o\s+utau/i],
    mustNotIncludeStem: [/sasayakuyou/i],
    mustMatchRelease: [
      '[Erai-raws] Sasayaku You ni Koi o Utau - 01 ~ 05 [1080p][HEVC][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [
      /sasayaku\s+you\s+ni\s+koi\s+[wo]o?\s+utau\s+-\s+01/i
    ],
    budgetMustNotInclude: [/sasayakuyou/i, /^sasakoi\s+-\s+01$/i]
  },
  {
    // Sci-fi brand year (2099) is not a premiere tag — keep in stems/dashed queries.
    // Erai/SubsPlease index "Maou 2099 - 01"; stripping to bare "maou"/"demon lord" misses.
    id: 'maou-2099-brand-year-keep',
    inputTitles: [
      'Maou 2099',
      'Demon Lord 2099',
      'Maou 2099:THE LORD OF IMMORTALS BLOOMING IN THE ABYSS E.E. 2099'
    ],
    mustIncludeStem: [/^maou\s+2099$/i],
    mustNotIncludeStem: [/^maou$/i, /^demon\s+lord$/i],
    primaryMustInclude: [/^maou\s+2099$/i],
    mustMatchRelease: [
      '[Erai-raws] Maou 2099 - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Maou 2099 - 01 (1080p) [EDFF4411].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/^maou\s+2099$/i, /maou\s+2099\s+-\s+01/i],
    budgetMustNotInclude: [/^demon\s+lord\s+-\s+01$/i, /^maou\s+-\s+01$/i]
  },
  {
    // Year + glued *iro must survive dropSuperset; scene uses "Sorairo Utility (2025)"
    id: 'iro-glue-and-year-keep',
    inputTitles: [
      'Sorairo Utility (2025)',
      'Sora-iro Utility (TV)',
      'Sky Blue Utility'
    ],
    mustIncludeStem: [/sorairo\s+utility\s+2025/i, /sora\s+iro\s+utility/i],
    mustMatchRelease: [
      '[SubsPlease] Sorairo Utility - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [
      /sorairo\s+utility\s+2025$/i,
      /sorairo\s+utility\s+-\s+01/i
    ],
    budgetMustNotInclude: [/sorairo\s+utility\s+2025\s+-\s+01/i]
  },
  {
    // Short bare title must beat localized "Spirala" / "Animated TV Series" junk
    id: 'uzumaki-bare-over-translation',
    inputTitles: [
      'Uzumaki',
      'The Spiral',
      'Uzumaki. Spirala',
      'UZUMAKI: Animated TV Series'
    ],
    mustIncludeStem: [/^uzumaki$/i],
    mustNotIncludeStem: [/animated\s+tv\s+series/i],
    primaryMustInclude: [/^uzumaki$/i],
    mustMatchRelease: [
      '[Erai-raws] Uzumaki - 01 [1080p][HEVC][Multiple Subtitle][ENG][POR-BR][SPA-LA]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/uzumaki\s+-\s+01/i],
    budgetMustNotInclude: [/spirala/i, /animated\s+tv/i]
  },
  {
    // English "sailor" must pick "akebi chan no sailor fuku" over glued serafuku
    id: 'shared-token-alt-over-serafuku',
    inputTitles: [
      "Akebi's Sailor Uniform",
      'Akebi-chan no Serafuku',
      "Akebi's School Uniform",
      'Akebi-chan no Sailor Fuku'
    ],
    mustIncludeStem: [/akebi.*sailor\s+fuku|akebi.*sailor\s+uniform/i],
    mustMatchRelease: [
      '[Erai-raws] Akebi-chan no Sailor Fuku - 01 [1080p][Multiple Subtitle]',
      '[ASW] Akebi-chan no Sailor-fuku - 01 [1080p HEVC x265 10Bit][AAC]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/akebi\s+chan\s+no\s+sailor\s+fuku\s+-\s+01/i],
    budgetMustNotInclude: [/serafuku\s+-\s+01/i]
  },
  {
    // English primary must pair Erai romaji, not alternate English "I'd like to…"
    // (false shared-alt via English "to" ≈ JP particle).
    id: 'kanokari-romaji-over-borrow-english',
    inputTitles: [
      'Rent-a-Girlfriend',
      'KanoKari',
      'Kanojo, Okarishimasu',
      "I'd like to Borrow a Girlfriend",
      'Pacar Sewaan'
    ],
    mustIncludeStem: [/rent\s+a\s+girlfriend/i, /kanojo\s+okarishimasu/i],
    mustMatchRelease: [
      '[Erai-raws] Kanojo Okarishimasu - 01 [1080p][Multiple Subtitle].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [
      /rent\s+a\s+girlfriend(\s+-\s+01)?/i,
      /kanojo\s+okarishimasu\s+-\s+01/i
    ],
    budgetMustNotInclude: [/borrow\s+a\s+girlfriend/i]
  },
  {
    // Punctuation brand "Keijo!!!!!!!!" → keijo (5 chars); must not starve under
    // English gloss "Hip Whip Girl" (scene indexes Keijo!!!!!!!!).
    id: 'keijo-brand-over-hip-whip-girl',
    inputTitles: ['Keijo!!!!!!!!', 'keijo', 'Hip Whip Girl'],
    mustIncludeStem: [/^keijo$/i],
    mustMatchRelease: [
      '[NEGU] Keijo!!!!!!!! - 01 [BD 720p Hi444pp AAC] [9D705C51].mkv',
      '[HorribleSubs] Keijo!!!!!!!! - 01 [720p].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/^keijo(\s+-\s+01)?$/i],
    primaryMustInclude: [/^keijo$/i]
  },
  {
    // "la kill" must not match Romance article gloss (la …); scene indexes Kill la Kill
    id: 'kill-la-kill-over-kiru-ra-kiru',
    inputTitles: ['Kill la Kill', 'Kiru Ra Kiru'],
    mustIncludeStem: [/kill\s+la\s+kill/i],
    mustMatchRelease: [
      '[SushiKushi] Kill la Kill - 01 [720p] [AE70B61D].mp4',
      '[HorribleSubs] Kill la Kill - 01 [720p].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/kill\s+la\s+kill(\s+-\s+01)?/i],
    primaryMustInclude: [/kill\s+la\s+kill/i]
  },
  {
    // English "Demon Slayer" must alt Erai "Kimetsu no Yaiba", not the glued
    // "Demon Slayer Kimetsu no Yaiba" dump (false shared-alt via "slayer"+"no").
    id: 'kimetsu-romaji-over-english-dump',
    inputTitles: [
      'Demon Slayer',
      'Kimetsu no Yaiba',
      'Demon Slayer: Kimetsu no Yaiba',
      'Miecz zabójcy demonów – Kimetsu no Yaiba'
    ],
    mustIncludeStem: [/demon\s+slayer/i, /kimetsu\s+no\s+yaiba/i],
    mustMatchRelease: [
      '[Erai-raws] Kimetsu no Yaiba - 01 [1080p][Multiple Subtitle].mkv'
    ],
    seasonHint: null,
    episode: 1,
    allowSkipBareStem: true,
    budgetMustInclude: [
      /demon\s+slayer(\s+-\s+01)?/i,
      /kimetsu\s+no\s+yaiba\s+-\s+01/i,
      /kimetsu\s+no\s+yaiba\s+-\s+01\s+Erai-raws/i
    ],
    budgetMustNotInclude: [/demon\s+slayer\s+kimetsu\s+no\s+yaiba\s+-\s+01/i]
  },
  {
    // Spaced romaji must stay spaced — false syllable-join of "gimai seikatsu" starved Erai.
    id: 'gimai-seikatsu-spaced',
    inputTitles: ['Gimai Seikatsu', 'Days with My Stepsister'],
    mustIncludeStem: [/gimai\s+seikatsu/i],
    mustNotIncludeStem: [/^gimaiseikatsu$/i],
    mustMatchRelease: [
      '[Erai-raws] Gimai Seikatsu - 07 [1080p][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 7,
    budgetMustInclude: [/gimai\s+seikatsu(\s+-\s+07)?/i],
    budgetMustNotInclude: [/^gimaiseikatsu/i]
  },
  {
    // Short ani.zip nick must not starve Erai romaji; non-latin mapping tails stay out.
    id: 'ichigeki-ane-nick-demote',
    inputTitles: [
      'ichigeki ane',
      'Isekai One Turn Kill Nee-san',
      'My One-Hit Kill Sister',
      'one turn kill พี่สาวจ้าวต่างโลก'
    ],
    mustIncludeStem: [/isekai\s+one\s+turn\s+kill\s+nee\s+san/i],
    mustNotIncludeStem: [/พี่สาว/],
    mustMatchRelease: [
      '[Erai-raws] Isekai One Turn Kill Nee-san - 02 [1080p][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 2,
    budgetMustInclude: [/isekai\s+one\s+turn\s+kill\s+nee\s+san(\s+-\s+02)?/i],
    budgetMustNotInclude: [/^ichigeki\s+ane/i, /พี่สาว/],
    primaryMustInclude: [/isekai\s+one\s+turn|one\s+hit\s+kill/i]
  },
  {
    // Descriptive "how to fight" extension must not starve compact "viral hit" / romaji
    id: 'kenka-dokugaku-compact-scene',
    inputTitles: ['Viral Hit: How to Fight', 'Viral Hit', 'Kenka Dokugaku'],
    mustIncludeStem: [/^viral\s+hit$/i, /kenka\s+dokugaku/i],
    mustNotIncludeStem: [/how\s+to\s+fight/i],
    mustMatchRelease: [
      '[Erai-raws] Kenka Dokugaku - 01 [1080p][Multiple Subtitle]',
      '[ASW] Kenka Dokugaku - 01 [1080p HEVC x265 10Bit][AAC]',
      '[Yameii] Viral Hit - S01E01 [English Dub] [CR WEB-DL 1080p]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/viral\s+hit(\s+-\s+01| S01E01)?/i, /kenka\s+dokugaku\s+-\s+01/i],
    budgetMustNotInclude: [/how\s+to\s+fight/i],
    primaryMustInclude: [/^viral\s+hit$/i]
  },
  {
    // Long English isekai dump + scene nick: Erai indexes "Iseleve - 01", not PT gloss
    id: 'iseleve-scene-nick-over-pt-gloss',
    inputTitles: [
      'I Got a Cheat Skill in Another World and Became Unrivaled in The Real World, Too',
      'Isekai de Cheat Skill wo Te ni Shita Ore wa, Genjitsu Sekai wo mo Musou Suru: Level Up wa Jinsei wo Kaeta',
      'iseleve',
      'Ganhei um poder apelão em outro mundo e agora sou imbatível no mundo real'
    ],
    mustIncludeStem: [/iseleve/i],
    mustMatchRelease: [
      '[Erai-raws] Iseleve - 01 [1080p][Multiple Subtitle] [ENG]'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/iseleve\s+-\s+01/i],
    budgetMustNotInclude: [/ganhei|imbativel/i]
  },
  {
    // "paradise" must not false-expand to "paradiser" (ise→iser); Erai uses jigokuraku
    id: 'jigokuraku-over-paradise-iser',
    inputTitles: ['Hell’s Paradise', "Hell's Paradise", 'Jigokuraku'],
    mustIncludeStem: [/jigokuraku/i, /hell\s*s?\s*paradise/i],
    mustNotIncludeStem: [/paradiser/i],
    mustMatchRelease: [
      '[Erai-raws] Jigokuraku - 01 [1080p][HEVC][Multiple Subtitle]',
      '[SubsPlease] Jigokuraku - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/jigokuraku\s+-\s+01/i],
    budgetMustNotInclude: [/paradiser/i]
  },
  {
    // Kakegurui ×× / Compulsive Gambler 2: Erai uses franchise "Kakegurui 2nd Season"
    id: 'kakegurui-xx-franchise-2nd-season',
    inputTitles: [
      'Kakegurui ××',
      'Kakegurui xx',
      'Kakegurui XX',
      'Kakegurui S2',
      'Kakegurui - Compulsive Gambler 2',
      'Kakegurui: Compulsive Gambler 2',
      'Kakegurui 2nd Season'
    ],
    mustIncludeStem: [/kakegurui\s+2nd\s+season/i, /kakegurui\s+xx/i],
    mustMatchRelease: [
      '[Erai-raws] Kakegurui 2nd Season - 01 ~ 12 [1080p][Multiple Subtitle]',
      '[Lv1 Translations] Kakegurui 2nd Season - 01 [1080p].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    // ani.zip maps S2 ep1 → abs 13; still must keep Erai "2nd Season - 01"
    absoluteEpisode: 13,
    budgetMustInclude: [
      /kakegurui\s+2nd\s+season\s+-\s+01/i,
      /kakegurui\s+xx\s+-\s+01/i
    ],
    budgetMustNotInclude: [
      /compulsive\s+gambler\s+2\s+-\s+01/i,
      /kakegurui\s+S02E01/i,
      /kakegurui\s+-\s+13/i
    ],
    primaryMustInclude: [/kakegurui/i]
  },
  {
    // Truncated arc ("return of the") must not beat franchise "tower of god S2"
    id: 'tower-of-god-s2-franchise',
    inputTitles: [
      'Tower of God: Return of the Prince',
      'Tower of God Season 2',
      'Kami no Tou: Tower of God 2nd Season'
    ],
    mustIncludeStem: [/tower\s+of\s+god\s+S2|kami\s+no\s+tou/i],
    mustNotIncludeStem: [/return\s+of\s+the\s+S2/i],
    mustMatchRelease: [
      '[SubsPlease] Tower of God S2 - 02 (1080p) [74D61DE1].mkv'
    ],
    seasonHint: 2,
    episode: 2,
    absoluteEpisode: 15,
    budgetMustInclude: [/(?:tower\s+of\s+god|kami\s+no\s+tou)\s+S2(\s+-\s+02)?/i],
    budgetMustNotInclude: [/return\s+of\s+the/i]
  },
  {
    // Part-split continuous: "(Season 2) - 01" scene groups need spelled Season N;
    // Roman II dashed for Yameii-style; absolute yields (≠ Urusei non-Part).
    id: 'part-split-season-n-and-roman',
    inputTitles: [
      'Maou Gakuin no Futekigousha: Long Dump II Part 2',
      'The Misfit of Demon King Academy Season 2 Part 2',
      'Maou Gakuin no Futekigousha II',
      'maogaku 2nd Season'
    ],
    mustIncludeStem: [/misfit|maou\s+gakuin/i],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 26,
    budgetMustInclude: [
      /season\s+2\s+-\s+01/i,
      /maou\s+gakuin\s+no\s+futekigousha\s+II\s+-\s+01/i
    ],
    budgetMustNotInclude: [/S2\s+-\s+01/i]
  },
  {
    // Season N Part 2 (no colon arc): Erai uses "… Season 2 Cour/Part 2 - 01" with
    // spaced agent compound (mahou tsukai); glued AL form + bare Season 2 miss.
    id: 'mahoyome-s2-part2-cour-tsukai-space',
    inputTitles: [
      "The Ancient Magus' Bride Season 2 Part 2",
      'Mahoutsukai no Yome SEASON 2 Part 2',
      'mahoyome s2.5',
      "The Ancient Magus` Bride Season 2 (2023)"
    ],
    mustIncludeStem: [/mahou\s+tsukai\s+no\s+yome/i],
    mustMatchRelease: [
      '[Erai-raws] Mahou Tsukai no Yome Season 2 Cour 2 - 01 [1080p][Multiple Subtitle]',
      '[Erai-raws] Mahou Tsukai no Yome Season 2 Part 2 - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    partHint: 2,
    episode: 1,
    absoluteEpisode: 43,
    allowSkipBareStem: true,
    budgetMustInclude: [
      /mahou\s+tsukai\s+no\s+yome\s+Season\s+2\s+Cour\s+2\s+-\s+01/i,
      /mahou\s+tsukai\s+no\s+yome\s+Season\s+2\s+Part\s+2\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^the\s+ancient\s+magus\s+bride\s+Season\s+2\s+-\s+01$/i]
  },
  {
    // Colon-arc Part 2: Erai uses Part/Cour 2 restart, not Season 3 - 01 (prior cour)
    id: 'dr-stone-new-world-part2-cour',
    inputTitles: [
      'Dr. STONE: NEW WORLD Part 2',
      'Dr. STONE New World Part 2',
      'Dr. Stone Season 3 Part 2',
      'Dr. Stone: New World (2023)'
    ],
    mustIncludeStem: [/dr\s+stone\s+new\s+world/i],
    mustMatchRelease: [
      '[Erai-raws] Dr. Stone - New World Cour 2 - 01 [1080p][Multiple Subtitle]',
      '[Erai-raws] Dr. Stone - New World Part 2 - 01 [1080p][Multiple Subtitle]'
    ],
    mustNotMatchRelease: [
      '[Erai-raws] Dr. Stone - New World - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 3,
    partHint: 2,
    episode: 1,
    absoluteEpisode: 48,
    budgetMustInclude: [
      /dr\s+stone\s+new\s+world\s+Part\s+2\s+-\s+01/i,
      /dr\s+stone\s+new\s+world\s+Cour\s+2\s+-\s+01/i
    ],
    budgetMustNotInclude: [/new\s+world\s+2023\s+-\s+48/i, /^dr\s+stone\s+Cour\s+2$/i],
    primaryMustInclude: [/new\s+world(?!\s+2023)/i]
  },
  {
    // Non-year continuous: Erai "Title II - 12" must beat absolute in the Nyaa budget
    id: 'continuous-roman-ii-over-absolute',
    inputTitles: [
      'Mushoku Tensei II: Isekai Ittara Honki Dasu',
      'Mushoku Tensei: Jobless Reincarnation Season 2',
      'Mushoku Tensei 2nd Season'
    ],
    mustIncludeStem: [/mushoku\s+tensei\s+S2/i],
    seasonHint: 2,
    episode: 12,
    absoluteEpisode: 37,
    budgetMustInclude: [/mushoku\s+tensei\s+II\s+-\s+12/i],
    budgetMustNotInclude: [/mushoku\s+tensei\s+-\s+37/i]
  },
  {
    // Continuous abs + AL "Season 2" spelling: Erai uses Season N not II
    id: 'continuous-spelled-season-n',
    inputTitles: [
      'VINLAND SAGA SEASON 2',
      'Vinland Saga 2nd Season',
      'Vinland Saga II'
    ],
    mustIncludeStem: [/vinland\s+saga\s+S2/i],
    mustMatchRelease: [
      '[Erai-raws] Vinland Saga Season 2 - 15 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    episode: 15,
    absoluteEpisode: 39,
    budgetMustInclude: [/vinland\s+saga\s+Season\s+2\s+-\s+15/i],
    budgetMustNotInclude: [/vinland\s+saga\s+II\s+-\s+15/i]
  },
  {
    // Franchise crumb "monogatari" must not starve Bakemonogatari or false-accept siblings
    id: 'compound-suffix-drop-monogatari',
    inputTitles: [
      'Bakemonogatari',
      'Monster Tale',
      'Monogatari'
    ],
    mustIncludeStem: [/^bakemonogatari$/i],
    mustNotIncludeStem: [/^monogatari$/i],
    mustMatchRelease: [
      '[SushiKushi] Bakemonogatari - 01 [1080p] [3594910B].mp4',
      '[Erai-raws] Bakemonogatari - 01 [1080p][Multiple Subtitle]'
    ],
    mustNotMatchRelease: [
      '[Erai-raws] Ore Monogatari!! - 01 ~ 24 [1080p CR WEB-DL AVC AAC][MultiSub] [BATCH]',
      '[Erai-raws] Monogatari Series - Off and Monster Season - 01 [1080p][HEVC][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/bakemonogatari\s+-\s+01/i],
    budgetMustNotInclude: [/^monogatari\b/i]
  },
  {
    // PT synonym "O Lobo Bom" must not starve bare Beastars Nyaa queries
    id: 'beastars-bare-over-lobo-bom',
    inputTitles: [
      'Beastars',
      'BEASTARS - O Lobo Bom'
    ],
    mustIncludeStem: [/^beastars$/i],
    mustNotIncludeStem: [],
    primaryMustInclude: [/^beastars$/i],
    mustMatchRelease: [
      '[Erai-raws] Beastars - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] BEASTARS - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/^beastars$/i, /beastars\s+-\s+01/i],
    budgetMustNotInclude: [/lobo/i]
  },
  {
    // Erai uses "Enen"; ani.zip "Enn Enn" must not starve the romaji dashed query
    id: 'enen-over-enn-enn-shouboutai',
    inputTitles: [
      'Fire Force',
      'Enn Enn no Shouboutai',
      'Enen no Shouboutai'
    ],
    mustIncludeStem: [/enen\s+no\s+shouboutai/i, /fire\s+force/i],
    mustNotIncludeStem: [/enn\s+enn/i, /^shouboutai$/i],
    mustMatchRelease: [
      '[Erai-raws] Enen no Shouboutai - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Fire Force - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: null,
    episode: 1,
    allowSkipBareStem: true,
    budgetMustInclude: [/fire\s+force\s+-\s+01/i, /enen\s+no\s+shouboutai\s+-\s+01/i],
    budgetMustNotInclude: [/enn\s+enn/i]
  },
  {
    // Hyphenated brand: Nyaa uses "Ex-Arm"; glued ani.zip "exarm" must not win
    id: 'ex-arm-hyphen-over-glued',
    inputTitles: [
      'exarm',
      'EX-ARM'
    ],
    mustIncludeStem: [/ex[\s-]arm/i],
    mustNotIncludeStem: [/^exarm$/i],
    mustMatchRelease: [
      '[SubsPlease] Ex-Arm - 01 (1080p) [AABBCCDD].mkv',
      '[Erai-raws] Ex-Arm - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/ex[\s-]arm\s+-\s+01/i],
    budgetMustNotInclude: [/^exarm\b/i]
  },
  {
    // English S2 primary must still budget Erai romaji "Fumetsu… Season 2"
    id: 'fumetsu-s2-romaji-season-n-alt',
    inputTitles: [
      'To Your Eternity Season 2',
      'fumetsu s2',
      'Fumetsu no Anata e Season 2',
      'Uma vida imortal 2'
    ],
    mustIncludeStem: [/fumetsu\s+no\s+anata\s+e\s+S2/i, /to\s+your\s+eternity\s+S2/i],
    mustNotIncludeStem: [],
    mustMatchRelease: [
      '[Erai-raws] Fumetsu no Anata e Season 2 - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Fumetsu no Anata e S2 - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 21,
    allowSkipBareStem: true,
    budgetMustInclude: [
      /to\s+your\s+eternity\s+S2\s+-\s+01/i,
      /fumetsu\s+no\s+anata\s+e\s+Season\s+2\s+-\s+01/i,
      /fumetsu\s+no\s+anata\s+e\s+S2\s+-\s+01/i
    ],
    budgetMustNotInclude: [/uma\s+vida/i]
  },
  {
    // Remake qualifier + weak year crumb must not starve Brotherhood
    id: 'fma-brotherhood-over-alchemist-2009',
    inputTitles: [
      'Fullmetal Alchemist: Brotherhood',
      'Hagane no Renkinjutsushi Fullmetal Alchemist (2009)',
      'Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST',
      'FMAB',
      'Hagaren'
    ],
    mustIncludeStem: [/fullmetal\s+alchemist\s+brotherhood/i],
    mustNotIncludeStem: [/^alchemist\s+2009$/i],
    primaryMustInclude: [/brotherhood/i],
    mustMatchRelease: [
      '[ANIX] Fullmetal Alchemist Brotherhood - Ep01 [BD 1080p H264 FLAC][Multiple Subtitle]',
      '[Erai-raws] Fullmetal Alchemist: Brotherhood - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/fullmetal\s+alchemist\s+brotherhood\s+-\s+01/i],
    budgetMustNotInclude: [/^alchemist\s+-\s+01/i, /^alchemist\s+2009/i]
  },
  {
    // Hepburn "Hyou-ka" must glue to Nyaa "hyouka"; not spaced subtitle dumps
    id: 'hyouka-glue-over-hyphen-subtitle',
    inputTitles: [
      "Hyou-ka: You Can't Escape!",
      'Hyouka',
      'Hyouka: Forbidden Secrets'
    ],
    mustIncludeStem: [/^hyouka$/i],
    mustNotIncludeStem: [/you\s+can/i, /forbidden\s+secrets/i],
    primaryMustInclude: [/^hyouka$/i],
    mustMatchRelease: [
      '[HorribleSubs] Hyouka - 01 [1080p].mkv',
      '[Erai-raws] Hyouka - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/^hyouka$/i, /hyouka\s+-\s+01/i],
    budgetMustNotInclude: [/you\s+can/i, /forbidden/i]
  },
  {
    // English scene title must beat Italian/Polish glosses for Parasyte
    id: 'parasyte-english-over-locale-gloss',
    inputTitles: [
      'Parasyte: The Maxim',
      'Kiseijuu',
      'Kiseijuu: Sei no Kakuritsu',
      "Kiseiju - L'ospite indesiderato",
      'Parasite : La Maxime',
      'Pasożyt'
    ],
    mustIncludeStem: [/parasyte/i, /kiseijuu/i],
    // Locale glosses may remain demoted in the stem pool as bare-promotion signal;
    // Nyaa budget must not burn them (see budgetMustNotInclude).
    mustNotIncludeStem: [/ospite\s+indesiderato/i, /la\s+maxime/i],
    primaryMustInclude: [/parasyte/i],
    mustMatchRelease: [
      '[MK-Pn8] Parasyte -the maxim- 01 [DUB-Dual][BD 1080p][Hi10].mkv',
      '[HorribleSubs] Parasyte - the maxim - 01 [1080p].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/parasyte.*-\s+01/i],
    budgetMustNotInclude: [/ospite/i, /pasozyt/i]
  },
  {
    // Erai spaces 海 compounds AL glues: Ooyuki Umi no Kaina (not Ooyukiumi).
    id: 'ooyuki-umi-space-split',
    inputTitles: [
      'Ooyukiumi no Kaina',
      'Kaina of the Great Snow Sea',
      'Kaina'
    ],
    mustIncludeStem: [/ooyuki\s+umi\s+no\s+kaina/i, /ooyukiumi\s+no\s+kaina/i],
    primaryMustInclude: [/ooyuki\s+umi\s+no\s+kaina|ooyukiumi\s+no\s+kaina/i],
    mustMatchRelease: [
      '[Erai-raws] Ooyuki Umi no Kaina - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Ooyukiumi no Kaina - 01 (1080p) [E083BA50].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [
      /ooyuki\s+umi\s+no\s+kaina\s+-\s+01/i,
      /ooyukiumi\s+no\s+kaina\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^kaina\s+-\s+01$/i]
  },
  {
    // Mid JP phrase primary + long dump: promote scene nick (OreShura) for HS/Erai.
    id: 'oreshura-nick-over-mid-phrase',
    inputTitles: [
      'Ore no Kanojo to Osananajimi ga Shuraba Sugiru',
      'My Girlfriend and Childhood Friend Fight Too Much',
      'OreShura',
      'Shuraba Sugiru'
    ],
    mustIncludeStem: [/oreshura/i, /shuraba\s+sugiru/i],
    primaryMustInclude: [/shuraba\s+sugiru|oreshura/i],
    mustMatchRelease: [
      '[HorribleSubs] OreShura - 01 [1080p].mkv',
      '[DeadFish] Ore no Kanojo to Osananajimi ga Shuraba Sugiru - 01 [720p][AAC].mp4'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/oreshura\s+-\s+01/i]
  },
  {
    // Alt "Over Lord" must not displace glued Overlord for Nyaa (S2 / II).
    id: 'overlord-glued-over-space-split',
    inputTitles: ['Overlord II', 'overlord s2', 'Over Lord 2'],
    mustIncludeStem: [/^overlord\s+S2$/i, /overlord\s+II/i],
    // Spaced alt may remain demoted in the pool; budget must not use it.
    primaryMustInclude: [/overlord/i],
    mustMatchRelease: [
      '[HorribleSubs] Overlord II - 01 [1080p].mkv',
      '[Erai-raws] Overlord II - 01 [1080p][Multiple Subtitle]'
    ],
    mustNotMatchRelease: [
      '[LostYears] Overlord III - 01 (WEB 720p x264 10-bit AAC)',
      '[Erai-raws] Overlord IV - 01 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 14,
    budgetMustInclude: [/overlord\s+(?:II|S2)\s+-\s+01/i],
    budgetMustNotInclude: [/^over\s+lord/i]
  },
  {
    // Brand colon "Re:Zero" is not a colon-arc — Erai wants JP + "2nd Season Part 2".
    id: 'rezero-s2-part2-ordinal-jp',
    inputTitles: [
      'Re:Zero kara Hajimeru Isekai Seikatsu 2nd Season Part 2',
      'Re:ZERO -Starting Life in Another World- Season 2 Part 2',
      'Re:Zero - Starting Life in Another World (2021)',
      'rezero s2p2',
      'Re:Zero kara Hajimeru Isekai Seikatsu (2021)'
    ],
    mustIncludeStem: [/re\s+zero\s+kara\s+hajimeru\s+isekai\s+seikatsu/i],
    mustMatchRelease: [
      '[Erai-raws] Re.Zero kara Hajimeru Isekai Seikatsu 2nd Season Part 2 - 01 [1080p][Multiple Subtitle].mkv',
      '[SubsPlease] Re Zero kara Hajimeru Isekai Seikatsu 2nd Season Part 2 - 01 (1080p)'
    ],
    seasonHint: 2,
    episode: 1,
    absoluteEpisode: 26,
    budgetMustInclude: [
      /re\s+zero\s+kara\s+hajimeru\s+isekai\s+seikatsu\s+2nd\s+Season\s+Part\s+2\s+-\s+01/i
    ],
    budgetMustNotInclude: [
      /^re\s+zero\s+starting\s+life\s+in\s+another\s+Part\s+2\s+-\s+01$/i
    ]
  },
  {
    // AL romaji "3rd Season": Erai indexes ordinal dashed, not S3 (GestaltSubs uses S3).
    id: 'rezero-s3-ordinal-dashed',
    inputTitles: [
      'Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season',
      'Re:ZERO -Starting Life in Another World- Season 3',
      'Re:Zero - Starting Life in Another World (2024)',
      'rezero s3'
    ],
    mustIncludeStem: [/re\s+zero\s+kara\s+hajimeru\s+isekai\s+seikatsu/i],
    mustMatchRelease: [
      '[Erai-raws] Re Zero kara Hajimeru Isekai Seikatsu 3rd Season - 01 [1080p][Multiple Subtitle]',
      '[GestaltSubs] Re Zero kara Hajimeru Isekai Seikatsu S3 - 01 [ENG] (1080p)'
    ],
    seasonHint: 3,
    episode: 1,
    absoluteEpisode: 51,
    budgetMustInclude: [
      /re\s+zero\s+kara\s+hajimeru\s+isekai\s+seikatsu\s+3rd\s+Season\s+-\s+01/i,
      /re\s+zero\s+kara\s+hajimeru\s+isekai\s+seikatsu\s+S3\s+-\s+01/i
    ]
  },
  {
    // AL mora spacing "So Ra No Wo To" → Hepburn "Sora no Woto" (Nyaa); not dead nick sorawoto
    id: 'sora-no-woto-mora-join',
    inputTitles: [
      'Sound of the Sky',
      'sorawoto',
      'So Ra No Wo To',
      'Sora no Oto'
    ],
    mustIncludeStem: [/sora\s+no\s+woto/i],
    mustNotIncludeStem: [/^so\s+ra\s+no\s+wo\s+to$/i],
    mustMatchRelease: [
      '[Commie] Sora no Woto - 01 [B761BE81].mkv',
      '[GarSubs]_Sora_no_Woto_-_01_[Blu-ray][3B75C35D].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/sora\s+no\s+woto\s+-\s+01/i],
    budgetMustNotInclude: [/^sorawoto(\s+-\s+01)?$/i]
  },
  {
    // English primary + AL romaji with loanword: prefer Bisque Doll over Kisekae synonym
    id: 'sono-bisque-doll-over-kisekae',
    inputTitles: [
      'My Dress-Up Darling',
      'kisekoi',
      'Sono Bisque Doll wa Koi wo Suru',
      'Sono Kisekae Ningyou wa Koi wo Suru'
    ],
    mustIncludeStem: [/sono\s+bisque\s+doll\s+wa\s+koi\s+wo\s+suru/i],
    mustMatchRelease: [
      '[SubsPlease] Sono Bisque Doll wa Koi wo Suru - 01 (1080p) [AABBCCDD].mkv',
      '[ASW] Sono Bisque Doll wa Koi wo Suru - 01 [1080p HEVC x265 10Bit][AAC]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/sono\s+bisque\s+doll\s+wa\s+koi\s+wo\s+suru\s+-\s+01/i],
    budgetMustNotInclude: [/kisekae\s+ningyou/i, /^kisekoi(\s+-\s+01)?$/i]
  },
  {
    // Long English gloss + "X-kun to …" romaji: lead with JP (particle "to" ≠ English)
    id: 'yamada-lv999-romaji-over-english',
    inputTitles: [
      'My Love Story with Yamada-kun at Lv999',
      'Yamada-kun to Lv999 no Koi wo Suru',
      'Loving Yamada at Lv999',
      'Minha Historia de Amor com Yamada-kun Nivel 999'
    ],
    mustIncludeStem: [/yamada\s+kun\s+to\s+lv999\s+no\s+koi\s+wo\s+suru/i],
    mustMatchRelease: [
      '[SubsPlease] Yamada-kun to Lv999 no Koi wo Suru - 01 (1080p) [546D5B2B].mkv',
      '[ASW] Yamada-kun to Lv999 no Koi wo Suru - 01 [1080p HEVC x265 10Bit][AAC]'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/yamada\s+kun\s+to\s+lv999\s+no\s+koi\s+wo\s+suru\s+-\s+01/i],
    budgetMustNotInclude: [/minha\s+historia/i]
  },
  {
    // Dead nick youjitsu must not unshift over long JP dump (HorribleSubs/FreakCrSuBuS)
    id: 'classroom-elite-romaji-over-youjitsu',
    inputTitles: [
      'Classroom of the Elite',
      'Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e',
      'you zitsu',
      'youjitsu'
    ],
    mustIncludeStem: [/youkoso\s+jitsuryoku\s+shijou\s+shugi\s+no\s+kyoushitsu\s+e/i],
    mustMatchRelease: [
      '[FreakCrSuBuS] Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e - 01 [1080].mkv',
      '[HorribleSubs] Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e - 01 [1080p].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [
      /youkoso\s+jitsuryoku\s+shijou\s+shugi\s+no\s+kyoushitsu\s+e\s+-\s+01/i
    ],
    budgetMustNotInclude: [/^youjitsu(\s+-\s+01)?$/i]
  },
  {
    // Comma-arc "Yuusha, Yamemasu" must not promote bare yuusha over scene "yuusha yamemasu"
    id: 'yuusha-yamemasu-over-bare-yuusha',
    inputTitles: [
      "I'm Quitting Heroing",
      'Yuusha, Yamemasu',
      'yuusha yamemasu',
      'yumasu',
      'yuusha'
    ],
    mustIncludeStem: [/yuusha\s+yamemasu/i],
    mustMatchRelease: [
      '[Erai-raws] Yuusha Yamemasu - 01 [1080p][Multiple Subtitle]',
      '[SubsPlease] Yuusha, Yamemasu - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/yuusha\s+yamemasu\s+-\s+01/i],
    budgetMustNotInclude: [/^yuusha(\s+-\s+01)?$/i, /^yumasu(\s+-\s+01)?$/i]
  },
  {
    // English "and" gloss + JP "to" particle: Erai indexes Adachi to Shimamura
    id: 'adachi-to-shimamura-over-adashima',
    inputTitles: [
      'Adachi and Shimamura',
      'adashima',
      'Adachi to Shimamura'
    ],
    mustIncludeStem: [/adachi\s+to\s+shimamura/i],
    mustMatchRelease: [
      '[Erai-raws] Adachi to Shimamura - 01 [1080p].mkv',
      '[SubsPlease] Adachi to Shimamura - 01 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: null,
    episode: 1,
    budgetMustInclude: [/adachi\s+to\s+shimamura\s+-\s+01/i],
    budgetMustNotInclude: [/^adashima(\s+-\s+01)?$/i]
  },
  {
    // Synthetic twin: prove English "X and Y" ↔ JP "X to Y" is pattern-general (not Adachi-only)
    id: 'english-and-to-jp-particle-twin',
    inputTitles: ['Foo and Bar', 'foobarb', 'Foo to Bar'],
    mustIncludeStem: [/foo\s+to\s+bar/i, /foo\s+and\s+bar/i],
    mustMatchRelease: ['[Erai-raws] Foo to Bar - 01 [1080p].mkv'],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/foo\s+to\s+bar\s+-\s+01/i],
    budgetMustNotInclude: [/^foobarb(\s+-\s+01)?$/i]
  },
  {
    // Reduplicated English primary + JP "mo" particle: Erai "… Season N - ep" must beat abs
    id: 'kanojo-mo-kanojo-s2-divergent-season-n',
    inputTitles: [
      'Girlfriend, Girlfriend Season 2',
      'girlfriend girlfriend S2',
      'kanojo mo kanojo S2',
      'girlfriend girlfriend 2nd Season',
      'kanojo mo kanojo 2nd Season',
      'girlfriend girlfriend II',
      'kanokano s2'
    ],
    mustIncludeStem: [/kanojo\s+mo\s+kanojo/i, /girlfriend\s+girlfriend\s+S2/i],
    mustMatchRelease: [
      '[Erai-raws] Kanojo mo Kanojo Season 2 - 04 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    episode: 4,
    absoluteEpisode: 16,
    allowSkipBareStem: true,
    budgetMustInclude: [/kanojo\s+mo\s+kanojo\s+Season\s+2\s+-\s+04/i],
    budgetMustNotInclude: [/^kanokano\b/i]
  },
  {
    // Solid 2-token romaji alt must stay in budget over cryptic nick (machima)
    id: 'solid-short-romaji-alt-over-nick',
    inputTitles: [
      'The Demon Girl Next Door',
      'Machikado Mazoku',
      'Street Corner Demon',
      'machima'
    ],
    mustIncludeStem: [/machikado\s+mazoku/i],
    mustMatchRelease: [
      '[SubsPlease] Machikado Mazoku - 07 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: 1,
    episode: 7,
    budgetMustInclude: [/machikado\s+mazoku\s+-\s+07/i],
    budgetMustNotInclude: [/^machima(\s+-\s+07)?$/i]
  },
  {
    // Ultra-short English tail crumb ("princess") must not burn Nyaa budget
    id: 'two-token-romaji-over-generic-tail',
    inputTitles: ['Kaizoku Oujo', 'Fena: Pirate Princess', 'princess'],
    mustIncludeStem: [/kaizoku\s+oujo/i],
    mustMatchRelease: [
      '[SubsPlease] Kaizoku Oujo - 04 (1080p) [AABBCCDD].mkv'
    ],
    seasonHint: 1,
    episode: 4,
    budgetMustInclude: [/kaizoku\s+oujo\s+-\s+04/i],
    budgetMustNotInclude: [/^princess(\s+-\s+04)?$/i]
  },
  {
    // Continuous S2: prefer jigokuraku dual forms; do not emit paradiser in budget
    id: 'jigokuraku-s2-dual-erai-ordinal',
    inputTitles: [
      'Jigokuraku 2nd Season',
      'jigokuraku S2',
      "Hell's Paradise Season 2",
      'hell s paradise S2'
    ],
    mustIncludeStem: [/jigokuraku\s+S2/i, /jigokuraku\s+2nd\s+Season/i],
    mustMatchRelease: [
      '[Erai-raws] Jigokuraku 2nd Season - 08 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    episode: 8,
    absoluteEpisode: 21,
    allowSkipBareStem: true,
    budgetMustInclude: [
      /jigokuraku\s+S2\s+-\s+08/i,
      /jigokuraku\s+Season\s+2\s+-\s+08/i
    ],
    budgetMustNotInclude: [/paradiser/i]
  },
]

