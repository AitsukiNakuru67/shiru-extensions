/**
 * Season / episode adjudication fixtures, distilled from the probe corpora.
 *
 * The evidence base is ~125,000 release titles across gitignored corpora; this gate has to
 * run anywhere, so one representative case is kept per *shape* of (release, target) rather
 * than per show — the fixture asserts behaviours and cannot decay into a blocklist. Shape is
 * (target format, wanted season, season the release declares, single vs multi-episode
 * target, verdict).
 *
 * Every case records a decision the tree already makes correctly, verified against the
 * precision oracle at mining time. Rows still decided wrongly are deliberately absent: they
 * are the open work, not the contract.
 *
 * Regenerate with `.local/scripts/mine-season-fixture.mjs` after a deliberate behaviour
 * change, never to make a failing test pass.
 *
 * @typedef {{
 *   id: string,
 *   why: string,
 *   releaseTitle: string,
 *   target: any,
 *   expect: 'accept' | 'refuse',
 *   expectReason: string | null
 * }} SeasonAdjudicationCase
 */

/** @type {SeasonAdjudicationCase[]} */
export const SEASON_ADJUDICATION_CASES = [
  {
    "id": "16498-0",
    "why": "TV|wantS1|relS1|multi|accept",
    "releaseTitle": "[Salieri] Attack on Titan - Shingeki No Kyojin S1 BD (1080p) (HDR) [Dual Audio]",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "16498-1",
    "why": "TV|wantS1|relNone|multi|accept",
    "releaseTitle": "Attack on Titan/Shingeki no Kyojin ALL SEASONS 1080p WEBRip 10bits x265-Rapta",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "16498-2",
    "why": "TV|wantS1|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Shingeki no Kyojin - 01 ~ 25 [1080p][BATCH][Multiple Subtitle] [ENG][POR-BR][SPA-LA][ARA][FRE][RUS]",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "16498-3",
    "why": "TV|wantS1|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[The Scorpion] Shingeki no Kyojin S3 - 01v2 (Attack on Titan - 38) [WEB][720p][Multi-Sub][Dual Audio].mkv",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "16498-4",
    "why": "TV|wantS1|relS4|multi|refuse:wrong_season",
    "releaseTitle": "[ZeroBuild] Attack on Titan Season 4 (BD 1080p HEVC 10-bit Opus) [Dual Audio] (Shingeki no Kyojin) (Eotena Onslaught) (The Final Season) (The Final Chapters)",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "16498-5",
    "why": "TV|wantS1|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[ZeroBuild] Attack on Titan Season 3 (BD 1080p HEVC 10-bit Opus) [Dual Audio] (Shingeki no Kyojin) (Eotena Onslaught)",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "16498-6",
    "why": "TV|wantS1|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[ZeroBuild] Attack on Titan Season 2 (BD 1080p HEVC 10-bit Opus) [Dual Audio] (Shingeki no Kyojin) (Eotena Onslaught)",
    "target": {
      "titles": [
        "Attack on Titan",
        "attack on titan",
        "Shingeki no Kyojin",
        "shingeki no kyojin",
        "Ataque a los Titanes",
        "ataque a los titanes",
        "L'Attacco dei Giganti",
        "l attacco dei giganti"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "1535-7",
    "why": "TV|wantS1|relS1|multi|accept",
    "releaseTitle": "[Ryuuga] - Death Note (2006) S01 - [1080p-AAC LC-x264]-[WEB-DL]",
    "target": {
      "titles": [
        "Death Note",
        "death note",
        "Carnet de la Mort",
        "carnet de la mort",
        "DEATH NOTE",
        "Notatnik śmierci",
        "notatnik smierci"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 37,
      "year": 2006
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101922-8",
    "why": "TV|wantS1|relS5|multi|refuse:wrong_season",
    "releaseTitle": "[Judas] Kimetsu no Yaiba (Demon Slayer) (Season 05) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Demon Slayer",
        "demon slayer",
        "KnY s1",
        "KnY",
        "kny s1",
        "Kimetsu no Yaiba",
        "kimetsu no yaiba",
        "Demon Slayer Kimetsu no Yaiba"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 26,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21459-9",
    "why": "TV|wantS1|relS6|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia",
        "my hero academia",
        "Boku no Hero Academia",
        "boku no hero academia",
        "bnha",
        "BNHA",
        "MHA",
        "Akademia bohaterów"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21459-10",
    "why": "TV|wantS1|relS10|multi|refuse:wrong_season",
    "releaseTitle": "My Hero Academia S10E01 My Hero Academia I am a hero too 1080p CR WEB-DL DUAL AAC2.0 H.264-VARYG (Boku no Hero Academia, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "My Hero Academia",
        "my hero academia",
        "Boku no Hero Academia",
        "boku no hero academia",
        "bnha",
        "BNHA",
        "MHA",
        "Akademia bohaterów"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21459-11",
    "why": "TV|wantS1|relS8|multi|refuse:wrong_season",
    "releaseTitle": "[Judas] Boku no Hero Academia (My Hero Academia) (Season 08) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs]v2 (Batch)",
    "target": {
      "titles": [
        "My Hero Academia",
        "my hero academia",
        "Boku no Hero Academia",
        "boku no hero academia",
        "bnha",
        "BNHA",
        "MHA",
        "Akademia bohaterów"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21459-12",
    "why": "TV|wantS1|relS8|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] My Hero Academia S08E01 1080p NF WEB-DL AAC2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "My Hero Academia",
        "my hero academia",
        "Boku no Hero Academia",
        "boku no hero academia",
        "bnha",
        "BNHA",
        "MHA",
        "Akademia bohaterów"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21459-13",
    "why": "TV|wantS1|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Judas] Boku no Hero Academia (My Hero Academia) (Season 7) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "My Hero Academia",
        "my hero academia",
        "Boku no Hero Academia",
        "boku no hero academia",
        "bnha",
        "BNHA",
        "MHA",
        "Akademia bohaterów"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21459-14",
    "why": "TV|wantS1|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Yameii] My Hero Academia - S07E01 [English Dub] [CR WEB-DL 1080p] [BD6710C7] (Boku no Hero Academia Season 7 | S7)",
    "target": {
      "titles": [
        "My Hero Academia",
        "my hero academia",
        "Boku no Hero Academia",
        "boku no hero academia",
        "bnha",
        "BNHA",
        "MHA",
        "Akademia bohaterów"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "11757-15",
    "why": "TV|wantS1|relS4|multi|accept",
    "releaseTitle": "[Tenrai-Sensei] Sword Art Online S1+S2+S3+S4+Movies+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]",
    "target": {
      "titles": [
        "Sword Art Online",
        "sword art online",
        "S.A.O",
        "s a o",
        "SAO"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20605-16",
    "why": "TV|wantS1|relS3|multi|accept",
    "releaseTitle": "[Breeze] Tokyo Ghoul S1-S3+OVA [1080p BD AV1][Dual Audio]",
    "target": {
      "titles": [
        "Tokyo Ghoul",
        "tokyo ghoul",
        "Tokyo Kushu",
        "tokyo kushu"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 12,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21519-17",
    "why": "MOVIE|wantNone|relNone|single|accept",
    "releaseTitle": "[Beatrice-Raws] Kimi no Na wa / Your Name [BDRip 3840x2160 HEVC HDR DTSHD]",
    "target": {
      "titles": [
        "Your Name.",
        "your name",
        "Kimi no Na wa",
        "kimi no na wa",
        "Mi a Neved?",
        "mi a neved",
        "Tu nombre",
        "tu nombre"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21519-18",
    "why": "MOVIE|wantNone|relS7|single|refuse:wrong_season",
    "releaseTitle": "Natsumes Book of Friends S07E11 Tell Me Your Name 1080p CR WEB-DL AAC2.0 H 264 DUAL-VARYG (Natsume Yuujinchou, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Your Name.",
        "your name",
        "Kimi no Na wa",
        "kimi no na wa",
        "Mi a Neved?",
        "mi a neved",
        "Tu nombre",
        "tu nombre"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20958-19",
    "why": "TV|wantS2|relS2|multi|refuse:no_match",
    "releaseTitle": "[Salieri] Attack on Titan - Shingeki No Kyojin S2 BD (1080p) (HDR) [Dual Audio]",
    "target": {
      "titles": [
        "Attack on Titan Season 2",
        "Attack on Titan",
        "attack on titan season 2",
        "attack on titan",
        "attack on titan 2nd Season",
        "attack on titan Season 2",
        "attack on titan S2",
        "attack on titan II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20958-20",
    "why": "TV|wantS2|relNone|multi|refuse:no_match",
    "releaseTitle": "Attack on Titan/Shingeki no Kyojin ALL SEASONS 1080p WEBRip 10bits x265-Rapta",
    "target": {
      "titles": [
        "Attack on Titan Season 2",
        "Attack on Titan",
        "attack on titan season 2",
        "attack on titan",
        "attack on titan 2nd Season",
        "attack on titan Season 2",
        "attack on titan S2",
        "attack on titan II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20958-21",
    "why": "TV|wantS2|relS2|multi|accept",
    "releaseTitle": "[Maximus] Attack on Titan S02 (2017) [BluRay 1080p x265 10bit Dual Audio Eng AC3 5.1 + Jap AAC]",
    "target": {
      "titles": [
        "Attack on Titan Season 2",
        "Attack on Titan",
        "attack on titan season 2",
        "attack on titan",
        "attack on titan 2nd Season",
        "attack on titan Season 2",
        "attack on titan S2",
        "attack on titan II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20958-22",
    "why": "TV|wantS2|relS1|multi|accept",
    "releaseTitle": "[EMBER] Shingeki no Kyojin (2013-2021) (Season 1+2+3+4 {Part 1}) [BDRip] [1080p Dual Audio HEVC 10 bits] (Attack on Titan)",
    "target": {
      "titles": [
        "Attack on Titan Season 2",
        "Attack on Titan",
        "attack on titan season 2",
        "attack on titan",
        "attack on titan 2nd Season",
        "attack on titan Season 2",
        "attack on titan S2",
        "attack on titan II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21856-23",
    "why": "TV|wantS2|relNone|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia",
    "target": {
      "titles": [
        "My Hero Academia Season 2",
        "My Hero Academia",
        "my hero academia season 2",
        "my hero academia",
        "my hero academia 2nd Season",
        "my hero academia Season 2",
        "my hero academia S2",
        "my hero academia II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 25,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21856-24",
    "why": "TV|wantS2|relS6|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia Season 2",
        "My Hero Academia",
        "my hero academia season 2",
        "my hero academia",
        "my hero academia 2nd Season",
        "my hero academia Season 2",
        "my hero academia S2",
        "my hero academia II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 25,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21856-25",
    "why": "TV|wantS2|relS3|multi|accept",
    "releaseTitle": "[Tenrai-Sensei] My Hero Academia (Boku no Hero Academia) S1+S2+S3+Movies+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]V2",
    "target": {
      "titles": [
        "My Hero Academia Season 2",
        "My Hero Academia",
        "my hero academia season 2",
        "my hero academia",
        "my hero academia 2nd Season",
        "my hero academia Season 2",
        "my hero academia S2",
        "my hero academia II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 25,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21856-26",
    "why": "TV|wantS2|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Yameii] My Hero Academia - S07E14 [English Dub] [CR WEB-DL 1080p] [E80E34B4] (Boku no Hero Academia Season 7 | S7)",
    "target": {
      "titles": [
        "My Hero Academia Season 2",
        "My Hero Academia",
        "my hero academia season 2",
        "my hero academia",
        "my hero academia 2nd Season",
        "my hero academia Season 2",
        "my hero academia S2",
        "my hero academia II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 25,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21-27",
    "why": "TV|wantS1|relNone|single|accept",
    "releaseTitle": "[Anime Time] One Piece (0001-1071+Movies+Specials) [BD+CR] [Dual Audio] [1080p][HEVC 10bit x265][AAC][Multi Sub] [Batch]",
    "target": {
      "titles": [
        "OP TV",
        "op tv",
        "OP",
        "op",
        "One Piece",
        "one piece",
        "Budak Getah",
        "budak getah"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 1,
      "year": 1999
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "99147-28",
    "why": "TV|wantS3|relS3|multi|refuse:no_match",
    "releaseTitle": "[Salieri] Attack on Titan - Shingeki No Kyojin S3 + P2 BD (1080p) (HDR) [Dual Audio]",
    "target": {
      "titles": [
        "Attack on Titan Season 3",
        "Attack on Titan",
        "attack on titan season 3",
        "attack on titan",
        "attack on titan 3rd Season",
        "attack on titan Season 3",
        "attack on titan S3",
        "attack on titan III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99147-29",
    "why": "TV|wantS3|relNone|multi|refuse:no_match",
    "releaseTitle": "Attack on Titan/Shingeki no Kyojin ALL SEASONS 1080p WEBRip 10bits x265-Rapta",
    "target": {
      "titles": [
        "Attack on Titan Season 3",
        "Attack on Titan",
        "attack on titan season 3",
        "attack on titan",
        "attack on titan 3rd Season",
        "attack on titan Season 3",
        "attack on titan S3",
        "attack on titan III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99147-30",
    "why": "TV|wantS3|relS3|multi|accept",
    "releaseTitle": "[Maximus] Attack on Titan S03 (2018/2019) [BluRay 1080p x265 10bit Dual Audio Eng AC3 5.1 + Jap AAC]",
    "target": {
      "titles": [
        "Attack on Titan Season 3",
        "Attack on Titan",
        "attack on titan season 3",
        "attack on titan",
        "attack on titan 3rd Season",
        "attack on titan Season 3",
        "attack on titan S3",
        "attack on titan III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "99147-31",
    "why": "TV|wantS3|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[EMBER] Shingeki no Kyojin (2013-2021) (Season 1+2+3+4 {Part 1}) [BDRip] [1080p Dual Audio HEVC 10 bits] (Attack on Titan)",
    "target": {
      "titles": [
        "Attack on Titan Season 3",
        "Attack on Titan",
        "attack on titan season 3",
        "attack on titan",
        "attack on titan 3rd Season",
        "attack on titan Season 3",
        "attack on titan S3",
        "attack on titan III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "99147-32",
    "why": "TV|wantS3|relS3|multi|accept",
    "releaseTitle": "[LostYears] Attack on Titan S03E01 (38) (WEB 1080p Hi10 AAC) [Dual Audio] (Shingeki no Kyojin)",
    "target": {
      "titles": [
        "Attack on Titan Season 3",
        "Attack on Titan",
        "attack on titan season 3",
        "attack on titan",
        "attack on titan 3rd Season",
        "attack on titan Season 3",
        "attack on titan S3",
        "attack on titan III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20954-33",
    "why": "MOVIE|wantNone|relNone|single|accept",
    "releaseTitle": "[ToonsHub] A Silent Voice (2016) 1080p CR WEB-DL MULTi AAC2.0 H.264 (Multi-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "A Silent Voice",
        "a silent voice",
        "Eiga Koe no Katachi",
        "eiga koe no katachi",
        "Koe no Katachi",
        "koe no katachi",
        "The Shape of Voice",
        "the shape of voice"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20954-34",
    "why": "MOVIE|wantNone|relNone|single|refuse:wrong_episode",
    "releaseTitle": "[HorribleSubs] Koe no Katachi - 00 [1080p].mkv",
    "target": {
      "titles": [
        "A Silent Voice",
        "a silent voice",
        "Eiga Koe no Katachi",
        "eiga koe no katachi",
        "Koe no Katachi",
        "koe no katachi",
        "The Shape of Voice",
        "the shape of voice"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "104578-35",
    "why": "TV|wantS3|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "[LostYears] Attack on Titan S03E13 (50) (WEB 1080p Hi10 AAC) [Dual Audio] (Shingeki no Kyojin)",
    "target": {
      "titles": [
        "Attack on Titan Season 3 (2019)",
        "Attack on Titan (2019)",
        "attack on titan season 3 2019",
        "attack on titan 2019",
        "attack on titan 2019 3rd Season",
        "attack on titan 2019 Season 3",
        "attack on titan 2019 S3",
        "attack on titan 2019 III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 50,
      "format": "TV",
      "latestAired": 10,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "104578-36",
    "why": "TV|wantS3|relS4|multi|refuse:no_match",
    "releaseTitle": "[NewbSubs] Attack on Titan～Shingeki no Kyojin Series S1-S4 01-75 + OVA + Soundtracks + Extras (1080p Blu-ray x265 Dual Audio)",
    "target": {
      "titles": [
        "Attack on Titan Season 3 (2019)",
        "Attack on Titan (2019)",
        "attack on titan season 3 2019",
        "attack on titan 2019",
        "attack on titan 2019 3rd Season",
        "attack on titan 2019 Season 3",
        "attack on titan 2019 S3",
        "attack on titan 2019 III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 50,
      "format": "TV",
      "latestAired": 10,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21355-37",
    "why": "TV|wantS1|relS4|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Re ZERO - Starting Life in Another World S04 P01 v2 [1080p AV1][Dual Audio] | Re:ZERO | ReZero | Re Zero Season 04",
    "target": {
      "titles": [
        "Re Zero kara Hajimeru Isekai Seikatsu",
        "re zero kara hajimeru isekai seikatsu",
        "Re:Zero Starting Life in Another",
        "re zero starting life in another",
        "Re:Zero - Starting Life in Another World",
        "re zero starting life in another world",
        "Re: Life in a different world from zero",
        "re life in a different world from zero"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 25,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100166-38",
    "why": "TV|wantS3|relNone|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia",
    "target": {
      "titles": [
        "My Hero Academia Season 3",
        "My Hero Academia",
        "my hero academia season 3",
        "my hero academia",
        "my hero academia 3rd Season",
        "my hero academia Season 3",
        "my hero academia S3",
        "my hero academia III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 39,
      "format": "TV",
      "latestAired": 25,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "100166-39",
    "why": "TV|wantS3|relS1|multi|accept",
    "releaseTitle": "Boku No Hero Academia (My Hero Academia) (S01 S02 S03 S04 S05 S06 S07 Movies OVAs) [BD] [Dual Audio][1080p][HEVC 10bit x265][AAC][Eng Sub] [Batch] - Anime Time",
    "target": {
      "titles": [
        "My Hero Academia Season 3",
        "My Hero Academia",
        "my hero academia season 3",
        "my hero academia",
        "my hero academia 3rd Season",
        "my hero academia Season 3",
        "my hero academia S3",
        "my hero academia III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 39,
      "format": "TV",
      "latestAired": 25,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "100166-40",
    "why": "TV|wantS3|relS6|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia Season 3",
        "My Hero Academia",
        "my hero academia season 3",
        "my hero academia",
        "my hero academia 3rd Season",
        "my hero academia Season 3",
        "my hero academia S3",
        "my hero academia III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 39,
      "format": "TV",
      "latestAired": 25,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "110277-41",
    "why": "TV|wantS4|relNone|multi|refuse:no_match",
    "releaseTitle": "[ASW] Shingeki no Kyojin - The Final Season Part 3 - 01 [1080p HEVC x265 10Bit][AAC]",
    "target": {
      "titles": [
        "Attack on Titan The Final Season",
        "attack on titan the final season",
        "attack on titan the final season 4th Season",
        "attack on titan the final season Season 4",
        "attack on titan the final season S4",
        "attack on titan the final season IV",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 60,
      "format": "TV",
      "latestAired": 16,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "110277-42",
    "why": "TV|wantS4|relS1|multi|refuse:no_match",
    "releaseTitle": "[TatakaeSubs] Attack on Titan - S01E01 (BD 1080p HEVC OPUS) [21D9AE40].mkv | (Shingeki no Kyojin)",
    "target": {
      "titles": [
        "Attack on Titan The Final Season",
        "attack on titan the final season",
        "attack on titan the final season 4th Season",
        "attack on titan the final season Season 4",
        "attack on titan the final season S4",
        "attack on titan the final season IV",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 60,
      "format": "TV",
      "latestAired": 16,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "110277-43",
    "why": "TV|wantS4|relS3|multi|refuse:no_match",
    "releaseTitle": "[The Scorpion] Shingeki no Kyojin S3 - 01v2 (Attack on Titan - 38) [WEB][720p][Multi-Sub][Dual Audio].mkv",
    "target": {
      "titles": [
        "Attack on Titan The Final Season",
        "attack on titan the final season",
        "attack on titan the final season 4th Season",
        "attack on titan the final season Season 4",
        "attack on titan the final season S4",
        "attack on titan the final season IV",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 60,
      "format": "TV",
      "latestAired": 16,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "269-44",
    "why": "TV|wantS1|relS17|multi|refuse:wrong_season",
    "releaseTitle": "[LGH] Bleach (2004) - S17E01-E13 (BD 1080p x264 8-bit Opus 2.0) [Dual-Audio] | Bleach: Thousand-Year Blood War | Bleach: Sennen Kessen Hen | BLEACH 千年血戦篇",
    "target": {
      "titles": [
        "Bleach",
        "bleach",
        "BLEACH"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 366,
      "year": 2004
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21202-45",
    "why": "TV|wantS1|relS2|multi|accept",
    "releaseTitle": "[Cerberus] Kono Subarashii Sekai ni Shukufuku wo! (KonoSuba) S1 + S2 + OVA + Kurenai Densetsu Movie [BD 1080p HEVC 10-bit OPUS] [Dual-Audio]",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World!",
        "konosuba god s blessing on this wonderful world",
        "Kono Subarashii Sekai ni Shukufuku wo!",
        "kono subarashii sekai ni shukufuku wo",
        "kono subarashii sekai ni shukufuku o",
        "Kono Subarashii Sekai ni Syukufuku wo!"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 10,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20594-46",
    "why": "TV|wantS2|relS4|multi|accept",
    "releaseTitle": "[Tenrai-Sensei] Sword Art Online S1+S2+S3+S4+Movies+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]",
    "target": {
      "titles": [
        "Sword Art Online II",
        "Sword Art Online",
        "sword art online ii",
        "sword art onlineii",
        "sword art online",
        "sword art online 2nd Season",
        "sword art online Season 2",
        "sword art online S2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 24,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1-47",
    "why": "TV|wantS1|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[EG] Cowboy Bebop - 17 [BD 10-bit, Dual-Audio]",
    "target": {
      "titles": [
        "Cowboy Bebop",
        "cowboy bebop",
        "Kowboj Bebop",
        "kowboj bebop",
        "CowBe",
        "cowbe"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 4,
      "format": "TV",
      "latestAired": 26,
      "year": 1998
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "199-48",
    "why": "MOVIE|wantNone|relNone|single|refuse:no_match",
    "releaseTitle": "La.Città.Incantata.2001.4K.SDR.2160p.WEBDL Ita Eng Jap x265-NAHOM",
    "target": {
      "titles": [
        "Spirited Away",
        "spirited away",
        "Sen to Chihiro no Kamikakushi",
        "sen to chihiro no kamikakushi",
        "Le Voyage de Chihiro",
        "le voyage de chihiro",
        "El Viaje de Chihiro",
        "el viaje de chihiro"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2001
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "101291-49",
    "why": "TV|wantS1|relS2|multi|refuse:wrong_season",
    "releaseTitle": "Rascal Does Not Dream of Bunny Girl Senpai S02E01 1080p CR WEB-DL AAC2.0 H 264-VARYG (Seishun Buta Yarou wa Bunny Girl Senpai no Yume wo Minai, Multi-Subs)",
    "target": {
      "titles": [
        "Rascal Does Not Dream of Bunny Girl Senpai",
        "rascal does not dream of bunny girl senpai",
        "Seishun Buta Yarou wa Bunny Girl Senpai no Yume wo Minai",
        "seishun buta yarou wa bunny girl senpai no yume wo minai",
        "seishun buta yarou wa bunny girl senpai no yume o minai",
        "Seibuta",
        "seibuta",
        "AoButa"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "104276-50",
    "why": "TV|wantS4|relS1|multi|accept",
    "releaseTitle": "Boku No Hero Academia (My Hero Academia) (S01 S02 S03 S04 S05 S06 S07 Movies OVAs) [BD] [Dual Audio][1080p][HEVC 10bit x265][AAC][Eng Sub] [Batch] - Anime Time",
    "target": {
      "titles": [
        "My Hero Academia Season 4",
        "My Hero Academia",
        "my hero academia season 4",
        "my hero academia",
        "my hero academia 4th Season",
        "my hero academia Season 4",
        "my hero academia S4",
        "my hero academia IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 64,
      "format": "TV",
      "latestAired": 25,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "104276-51",
    "why": "TV|wantS4|relS4|multi|accept",
    "releaseTitle": "My Hero Academia S04 (2019) MULTi-FRENCH/VOSTFR 1080p 10bits BluRay x265 AAC -Punisher694 (Boku no Hero Academia)",
    "target": {
      "titles": [
        "My Hero Academia Season 4",
        "My Hero Academia",
        "my hero academia season 4",
        "my hero academia",
        "my hero academia 4th Season",
        "my hero academia Season 4",
        "my hero academia S4",
        "my hero academia IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 64,
      "format": "TV",
      "latestAired": 25,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "104276-52",
    "why": "TV|wantS4|relS6|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia Season 4",
        "My Hero Academia",
        "my hero academia season 4",
        "my hero academia",
        "my hero academia 4th Season",
        "my hero academia Season 4",
        "my hero academia S4",
        "my hero academia IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 64,
      "format": "TV",
      "latestAired": 25,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "104276-53",
    "why": "TV|wantS4|relS4|multi|refuse:no_match",
    "releaseTitle": "[Judas] Boku no Hero Academia (Season 4) [1080p][Multi-Subs]",
    "target": {
      "titles": [
        "My Hero Academia Season 4",
        "My Hero Academia",
        "my hero academia season 4",
        "my hero academia",
        "my hero academia 4th Season",
        "my hero academia Season 4",
        "my hero academia S4",
        "my hero academia IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 64,
      "format": "TV",
      "latestAired": 25,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "14719-54",
    "why": "TV|wantS1|relNone|multi|refuse:no_match",
    "releaseTitle": "[HaroHaro] JoJo no Kimyou na Bouken Steel Ball Run - 01 (WEB 1080p HEVC x265 AAC 2.0) [DD825E66] (Myanmar / Burmese)",
    "target": {
      "titles": [
        "JoJo 2012",
        "jojo 2012",
        "JoJo`s Bizarre Adventure (2012)",
        "jojo s bizarre adventure 2012",
        "JoJo no Kimyou na Bouken (TV)",
        "jojo no kimyou na bouken tv",
        "JoJo's Bizarre Adventure (TV)",
        "jojo s bizarre adventure tv"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 26,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112151-55",
    "why": "MOVIE|wantNone|relS1|single|accept",
    "releaseTitle": "Demon Slayer - Kimetsu no Yaiba (S01 S02 S03 S04 Mugen Train Arc Movie) [BD] [Dual Audio][1080p][HEVC 10bit x265][AAC][Eng Sub] [Batch] - Anime Time",
    "target": {
      "titles": [
        "KnY movie",
        "kny movie",
        "Demon Slayer the Movie Mugen Train",
        "demon slayer the movie mugen train",
        "Demon Slayer the Movie: Mugen Train",
        "ds movie 1",
        "Demon Slayer -Kimetsu no Yaiba- The Movie Mugen Train",
        "demon slayer kimetsu no yaiba the movie mugen train"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "112151-56",
    "why": "MOVIE|wantNone|relS5|single|refuse:wrong_season",
    "releaseTitle": "[Yugen] Demon Slayer Kimetsu no Yaiba S05 - 01 To Defeat Muzan Kibutsuji  [1080p x265]",
    "target": {
      "titles": [
        "KnY movie",
        "kny movie",
        "Demon Slayer the Movie Mugen Train",
        "demon slayer the movie mugen train",
        "Demon Slayer the Movie: Mugen Train",
        "ds movie 1",
        "Demon Slayer -Kimetsu no Yaiba- The Movie Mugen Train",
        "demon slayer kimetsu no yaiba the movie mugen train"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "112151-57",
    "why": "MOVIE|wantNone|relS2|single|refuse:no_match",
    "releaseTitle": "[EMBER] Kimetsu no Yaiba (2021) (Season 2 Part 01) [1080p] [Dual Audio HEVC WEBRip] (Kimetsu no Yaiba: Mugen Ressha Hen | Demon Slayer: Mugen Train Arc) (Batch)",
    "target": {
      "titles": [
        "KnY movie",
        "kny movie",
        "Demon Slayer the Movie Mugen Train",
        "demon slayer the movie mugen train",
        "Demon Slayer the Movie: Mugen Train",
        "ds movie 1",
        "Demon Slayer -Kimetsu no Yaiba- The Movie Mugen Train",
        "demon slayer kimetsu no yaiba the movie mugen train"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112151-58",
    "why": "MOVIE|wantNone|relS4|single|refuse:no_match",
    "releaseTitle": "[Trix] Kimetsu no Yaiba S04 [Dual Audio] [Multi Subs] (BD 720p AV1) - Demon Slayer VOSTFR",
    "target": {
      "titles": [
        "KnY movie",
        "kny movie",
        "Demon Slayer the Movie Mugen Train",
        "demon slayer the movie mugen train",
        "Demon Slayer the Movie: Mugen Train",
        "ds movie 1",
        "Demon Slayer -Kimetsu no Yaiba- The Movie Mugen Train",
        "demon slayer kimetsu no yaiba the movie mugen train"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112151-59",
    "why": "MOVIE|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "[Anime Time] Demon Slayer Kimetsu no Yaiba (Season 4) [1080p][HEVC 10bit x265][AAC][Multi Sub] [Batch] (Swordsmith Village Arc) (Katanakaji no Sato Hen)",
    "target": {
      "titles": [
        "KnY movie",
        "kny movie",
        "Demon Slayer the Movie Mugen Train",
        "demon slayer the movie mugen train",
        "Demon Slayer the Movie: Mugen Train",
        "ds movie 1",
        "Demon Slayer -Kimetsu no Yaiba- The Movie Mugen Train",
        "demon slayer kimetsu no yaiba the movie mugen train"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20923-60",
    "why": "TV|wantS1|relS2|multi|refuse:no_match",
    "releaseTitle": "[CRUCiBLE] Food Wars! The Second Plate Season 2 (S02) (BD Remux 1080p FLAC H.264) [Dual Audio] | Shokugeki no Souma: Ni no Sara | 食戟のソーマ 弍ノ皿",
    "target": {
      "titles": [
        "Shokugeki no Soma",
        "shokugeki no soma",
        "Food Wars! Shokugeki no Soma",
        "food wars shokugeki no soma",
        "Shokugeki no Souma",
        "shokugeki no souma",
        "Food Wars!",
        "food wars"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 2,
      "format": "TV",
      "latestAired": 24,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20920-61",
    "why": "TV|wantS1|relS3|multi|refuse:no_match",
    "releaseTitle": "[ASW] Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka III (DanMachi) (Season 3) [1080p HEVC x265 10Bit][AAC] (Batch) v2",
    "target": {
      "titles": [
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?",
        "is it wrong to try to pick up girls in a dungeon",
        "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka",
        "dungeon ni deai wo motomeru no wa machigatteiru darou ka",
        "dungeon ni deai o motomeru no wa machigatteiru darou ka",
        "Dungeon ni Deai o Motomeru no wa Machigatte Iru Darouka Familia Myth",
        "dungeon ni deai o motomeru no wa machigatte iru darouka familia myth",
        "Dungeon ni Deai o Motomeru no wa Machigatte Iru Darouka: Familia Myth"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "131681-62",
    "why": "TV|wantS4|relS4|multi|refuse:wrong_episode",
    "releaseTitle": "[Judas] Shingeki no Kyojin - S04E17 (Attack on Titan) (Ep.76) [1080p][HEVC x265 10bit][Multi-Subs] (Weekly)",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2022)",
        "attack on titan the final season 2022",
        "shingeki no kyojin the final season",
        "shingeki no kyojin the final season Part 2",
        "shingeki no kyojin the final season Cour 2",
        "shingeki no kyojin",
        "shingeki no kyojin Part 2",
        "shingeki no kyojin Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 76,
      "format": "TV",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "131681-63",
    "why": "TV|wantS4|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "[LostYears] Attack on Titan S03E17 (54) (WEB 1080p Hi10 AAC) [Dual Audio] (Shingeki no Kyojin)",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2022)",
        "attack on titan the final season 2022",
        "shingeki no kyojin the final season",
        "shingeki no kyojin the final season Part 2",
        "shingeki no kyojin the final season Cour 2",
        "shingeki no kyojin",
        "shingeki no kyojin Part 2",
        "shingeki no kyojin Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 76,
      "format": "TV",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "131681-64",
    "why": "TV|wantS4|relS3|multi|accept",
    "releaseTitle": "[Anime Time] Attack on Titan (Shingeki no Kyojin) S1 - S3+OVA [BD][Dual Audio][1080p][HEVC 10bit x265][AAC]",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2022)",
        "attack on titan the final season 2022",
        "shingeki no kyojin the final season",
        "shingeki no kyojin the final season Part 2",
        "shingeki no kyojin the final season Cour 2",
        "shingeki no kyojin",
        "shingeki no kyojin Part 2",
        "shingeki no kyojin Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 76,
      "format": "TV",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20992-65",
    "why": "TV|wantS2|relS2|multi|accept",
    "releaseTitle": "Haikyu S02E01 Lets Go To Tokyo 1080p CR WEB-DL DUAL DDP2 0 H 264-Kitsune",
    "target": {
      "titles": [
        "Haikyu!! 2nd Season",
        "Haikyu!!",
        "haikyu 2nd season",
        "haikyu",
        "haikyu 2nd Season",
        "haikyu Season 2",
        "haikyu S2",
        "haikyu II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 25,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20992-66",
    "why": "TV|wantS2|relS1|multi|accept",
    "releaseTitle": "Волейбол!! / Haikyuu!! [S01-S04 + OVA] (2014-2020) WEBRip 1080p от AniDub Studio | JAM",
    "target": {
      "titles": [
        "Haikyu!! 2nd Season",
        "Haikyu!!",
        "haikyu 2nd season",
        "haikyu",
        "haikyu 2nd Season",
        "haikyu Season 2",
        "haikyu S2",
        "haikyu II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 25,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20992-67",
    "why": "TV|wantS2|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "[shincaps] Haikyuu!! 2nd Season - 02 (ANIMAX Asia 1920x1080 H264 MP2).ts",
    "target": {
      "titles": [
        "Haikyu!! 2nd Season",
        "Haikyu!!",
        "haikyu 2nd season",
        "haikyu",
        "haikyu 2nd Season",
        "haikyu Season 2",
        "haikyu S2",
        "haikyu II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 25,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "20992-68",
    "why": "TV|wantS2|relS3|multi|refuse:no_match",
    "releaseTitle": "[BDMV] [USA] Haikyu!! (Haikyuu!!) - Season 3 - HYPER@TorrentDB",
    "target": {
      "titles": [
        "Haikyu!! 2nd Season",
        "Haikyu!!",
        "haikyu 2nd season",
        "haikyu",
        "haikyu 2nd Season",
        "haikyu Season 2",
        "haikyu S2",
        "haikyu II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 25,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20992-69",
    "why": "TV|wantS2|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[BDMV] [USA] \tHaikyu!! (Haikyuu!!) - Season 1 - HYPER@TorrentDB",
    "target": {
      "titles": [
        "Haikyu!! 2nd Season",
        "Haikyu!!",
        "haikyu 2nd season",
        "haikyu",
        "haikyu 2nd Season",
        "haikyu Season 2",
        "haikyu S2",
        "haikyu II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 25,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "112641-70",
    "why": "TV|wantS2|relS1|multi|refuse:no_match",
    "releaseTitle": "[EMBER] Kaguya-sama: Love is War (2019-2020) (Season 1+2) [BDRip] [1080p Dual Audio HEVC 10 bits] (Kaguya-sama wa Kokurasetai: Tensai-tachi no Renai Zunousen)",
    "target": {
      "titles": [
        "Kaguya-sama wa Kokurasetai 2",
        "kaguya sama wa kokurasetai 2",
        "kaguya sama wa kokurasetai 2nd Season",
        "kaguya sama wa kokurasetai Season 2",
        "kaguya sama wa kokurasetai S2",
        "kaguya sama wa kokurasetai II",
        "Kaguya-sama wa Kokurasetai Vol.2",
        "Kaguya-sama wa Kokurasetai Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "98659-71",
    "why": "TV|wantS1|relS4|multi|refuse:wrong_season",
    "releaseTitle": "Classroom of the Elite S04E01 Assassin From the White Room 1080p CR WEB-DL AAC2.0 H 264-VARYG (Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e, Multi-Subs)",
    "target": {
      "titles": [
        "Classroom of the Elite",
        "classroom of the elite",
        "CotE s1",
        "CotE",
        "cote s1",
        "cote",
        "Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e",
        "youkoso jitsuryoku shijou shugi no kyoushitsu e"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "117193-72",
    "why": "TV|wantS5|relS5|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Boku no Hero Academia 5th Season - 01 ~ 07 [1080p][Multiple Subtitle]",
    "target": {
      "titles": [
        "My Hero Academia Season 5",
        "My Hero Academia",
        "my hero academia season 5",
        "my hero academia",
        "my hero academia 5th Season",
        "my hero academia Season 5",
        "my hero academia S5",
        "my hero academia V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 89,
      "format": "TV",
      "latestAired": 25,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "117193-73",
    "why": "TV|wantS5|relS5|multi|accept",
    "releaseTitle": "[Anime Time] Boku no Hero Academia - S05E01 [1080p][HEVC 10bit x265][AAC][Multi Sub] (My Hero Academia Season 5).mkv",
    "target": {
      "titles": [
        "My Hero Academia Season 5",
        "My Hero Academia",
        "my hero academia season 5",
        "my hero academia",
        "my hero academia 5th Season",
        "my hero academia Season 5",
        "my hero academia S5",
        "my hero academia V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 89,
      "format": "TV",
      "latestAired": 25,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "117193-74",
    "why": "TV|wantS5|relNone|multi|refuse:no_match",
    "releaseTitle": "[SubsPlease] Vigilante - Boku no Hero Academia Illegals (01-13) (1080p) [Batch]",
    "target": {
      "titles": [
        "My Hero Academia Season 5",
        "My Hero Academia",
        "my hero academia season 5",
        "my hero academia",
        "my hero academia 5th Season",
        "my hero academia Season 5",
        "my hero academia S5",
        "my hero academia V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 89,
      "format": "TV",
      "latestAired": 25,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "117193-75",
    "why": "TV|wantS5|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] My Hero Academia S01E01 1080p NF WEB-DL DDP5.1 H.264 (Boku no Hero Academia, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "My Hero Academia Season 5",
        "My Hero Academia",
        "my hero academia season 5",
        "my hero academia",
        "my hero academia 5th Season",
        "my hero academia Season 5",
        "my hero academia S5",
        "my hero academia V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 89,
      "format": "TV",
      "latestAired": 25,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "117193-76",
    "why": "TV|wantS5|relS3|multi|refuse:no_match",
    "releaseTitle": "[SilVeR] My Hero Academia S3 - 01 (Boku no Hero Academia - 39) (WEB Dual Audio 1080p) [81519163].mkv",
    "target": {
      "titles": [
        "My Hero Academia Season 5",
        "My Hero Academia",
        "my hero academia season 5",
        "my hero academia",
        "my hero academia 5th Season",
        "my hero academia Season 5",
        "my hero academia S5",
        "my hero academia V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 89,
      "format": "TV",
      "latestAired": 25,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100240-77",
    "why": "TV|wantS3|relNone|multi|accept",
    "releaseTitle": "[RH] Tokyo Ghoul Re - 01 (WEB Dual Audio 1080p) [DEF8CE99].mkv",
    "target": {
      "titles": [
        "tokyoghoul s3",
        "tokyoghoul",
        "tokyoghoul 3rd Season",
        "tokyoghoul Season 3",
        "tokyoghoul S3",
        "tokyoghoul III",
        "Tokyo Ghoul:re",
        "tokyo ghoul re"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108632-78",
    "why": "TV|wantS2|relS4|multi|refuse:no_match",
    "releaseTitle": "Re ZERO Starting Life in Another World S04E01 A Reason to Bring You 1080p BILI WEB-DL AAC2.0 H 264-VARYG (Re:Zero kara Hajimeru Isekai Seikatsu, Multi-Subs)",
    "target": {
      "titles": [
        "rezero s2p1",
        "Re:Zero Starting Life in Another",
        "re zero starting life in another",
        "Re:Zero - Starting Life in Another World (2020)",
        "re zero starting life in another world 2020",
        "Re:ZERO -Starting Life in Another World- Season 2",
        "Re:ZERO -Starting Life in Another World-",
        "re zero starting life in another world season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 13,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "108632-79",
    "why": "TV|wantS2|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[FLE] Re ZERO Starting Life in Another World - S03 (WEB 1080p H.264 E-AC-3) [Dual Audio] | Re: Zero Kara Hajimeru Isekai Seikatsu Season 3 | Re:ZERO | ReZero",
    "target": {
      "titles": [
        "rezero s2p1",
        "Re:Zero Starting Life in Another",
        "re zero starting life in another",
        "Re:Zero - Starting Life in Another World (2020)",
        "re zero starting life in another world 2020",
        "Re:ZERO -Starting Life in Another World- Season 2",
        "Re:ZERO -Starting Life in Another World-",
        "re zero starting life in another world season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 13,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "98460-80",
    "why": "ONA|wantNone|relS1|multi|accept",
    "releaseTitle": "[DragsterPS] Devilman Crybaby S01 [BDRip 1080p] [Multi-Audio] [Multi-Subs] [+Extras] [v3]",
    "target": {
      "titles": [
        "Devilman Crybaby",
        "devilman crybaby",
        "Devilman: Crybaby",
        "DEVILMAN crybaby"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 10,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98460-81",
    "why": "ONA|wantNone|relNone|multi|accept",
    "releaseTitle": "[DB] Devilman: Crybaby [Dual Audio 10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Devilman Crybaby",
        "devilman crybaby",
        "Devilman: Crybaby",
        "DEVILMAN crybaby"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 10,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21450-82",
    "why": "TV|wantS3|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[hchcsen] JoJo's Bizarre Adventure Part 4 Diamond is Unbreakable (1080p) (BDRip) (Dual Audio)",
    "target": {
      "titles": [
        "jojo s4",
        "jojo",
        "JoJo no Kimyou na Bouken Diamond wa Kudakenai",
        "jojo no kimyou na bouken diamond wa kudakenai",
        "jojo no kimyou na bouken",
        "JoJo no Kimyou na Bouken: Diamond wa Kudakenai",
        "JoJo's Bizarre Adventure Diamond is Unbreakable",
        "jojo s bizarre adventure diamond is unbreakable"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 75,
      "format": "TV",
      "latestAired": 39,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "4898-83",
    "why": "TV|wantS1|relS5|multi|accept",
    "releaseTitle": "[Sokudo] Kuroshitsuji | Black Butler S1-S5+OVA+Movie BD/WEB v3 [1080p AV1][Dual Audio]",
    "target": {
      "titles": [
        "Black Butler",
        "black butler",
        "kuroshitsuji s1",
        "kuroshitsuji",
        "Su Matzurdomu Nieddu",
        "su matzurdomu nieddu",
        "Kuroshitsuji",
        "Kuroshitsuzi"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 24,
      "year": 2008
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "4898-84",
    "why": "TV|wantS1|relS5|multi|refuse:wrong_season",
    "releaseTitle": "Black Butler S05E01 His Butler Doing Fieldwork 1080p CR WEB-DL DUAL AAC2.0 H 264-VARYG (Kuroshitsuji, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Black Butler",
        "black butler",
        "kuroshitsuji s1",
        "kuroshitsuji",
        "Su Matzurdomu Nieddu",
        "su matzurdomu nieddu",
        "Kuroshitsuji",
        "Kuroshitsuzi"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 24,
      "year": 2008
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21804-85",
    "why": "TV_SHORT|wantNone|relNone|multi|accept",
    "releaseTitle": "[Cleo]The Disastrous Life of Saiki K - 01 (Dual Audio 10bit HDTV720p x265) [DB]",
    "target": {
      "titles": [
        "Saiki K 1",
        "saiki k 1",
        "The Disastrous Life of Saiki K.",
        "the disastrous life of saiki k",
        "Saiki Kusuo no Ψ-nan",
        "saiki kusuo no ψ nan"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 120,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21804-86",
    "why": "TV_SHORT|wantNone|relS1|multi|accept",
    "releaseTitle": "[Saiki] The Disastrous Life of Saiki K. S1 (BD 1080p Hi10 FLAC) [Dual-Audio]",
    "target": {
      "titles": [
        "Saiki K 1",
        "saiki k 1",
        "The Disastrous Life of Saiki K.",
        "the disastrous life of saiki k",
        "Saiki Kusuo no Ψ-nan",
        "saiki kusuo no ψ nan"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 120,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21804-87",
    "why": "TV_SHORT|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[RAI] Saiki Kusuo no Psi-nan - Kanketsu-hen (WEB 1080p x264 E-AC-3) | The Disastrous Life of Saiki K. | Season 3 | Final Arc",
    "target": {
      "titles": [
        "Saiki K 1",
        "saiki k 1",
        "The Disastrous Life of Saiki K.",
        "the disastrous life of saiki k",
        "Saiki Kusuo no Ψ-nan",
        "saiki kusuo no ψ nan"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 120,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20799-88",
    "why": "TV|wantS2|relNone|multi|refuse:no_match",
    "releaseTitle": "[hchcsen] JoJo's Bizarre Adventure Part 3 Stardust Crusaders (1080p) (BDRip) (Dual Audio)",
    "target": {
      "titles": [
        "JoJo's Bizarre Adventure Stardust Crusaders Battle",
        "jojo s bizarre adventure stardust crusaders battle",
        "jojo s bizarre adventure",
        "JoJo's Bizarre Adventure: Stardust Crusaders - Battle in Egypt",
        "jojo s bizarre adventure stardust crusaders battle in egypt",
        "JoJo no Kimyou na Bouken Stardust Crusaders Egypt-hen",
        "jojo no kimyou na bouken stardust crusaders egypt hen",
        "jojo no kimyou na bouken"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 51,
      "format": "TV",
      "latestAired": 24,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "113936-89",
    "why": "TV|wantS2|relS4|multi|refuse:wrong_season",
    "releaseTitle": "Dr STONE S04E25 1080p CR WEB-DL DUAL AAC2.0 H 264-VARYG (Dr. STONE, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Dr. STONE STONE WARS",
        "dr stone stone wars",
        "dr stone",
        "Dr. STONE: STONE WARS",
        "Dr. STONE 2",
        "dr stone 2",
        "Dr. Stone Stone Wars",
        "dr stone 2nd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 11,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "99539-90",
    "why": "TV|wantS2|relNone|multi|accept",
    "releaseTitle": "The.Seven.Deadly.Sins.COMPLETE.MULTi.1080p.NF.WEB.H265-THESYNDiCATE",
    "target": {
      "titles": [
        "The Seven Deadly Sins Revival of the Commandments",
        "the seven deadly sins revival of the commandments",
        "the seven deadly sins",
        "The Seven Deadly Sins: Revival of the Commandments",
        "Nanatsu no Taizai Imashime no Fukkatsu",
        "nanatsu no taizai imashime no fukkatsu",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Imashime no Fukkatsu"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 24,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "99539-91",
    "why": "TV|wantS2|relS5|multi|refuse:wrong_season",
    "releaseTitle": "[GST] Nanatsu no Taizai - Fundo no Shinpan Season 5 - (01-24) [720p][Multi-Subs] (The Seven Deadly Sins - Dragon's Judgment)",
    "target": {
      "titles": [
        "The Seven Deadly Sins Revival of the Commandments",
        "the seven deadly sins revival of the commandments",
        "the seven deadly sins",
        "The Seven Deadly Sins: Revival of the Commandments",
        "Nanatsu no Taizai Imashime no Fukkatsu",
        "nanatsu no taizai imashime no fukkatsu",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Imashime no Fukkatsu"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 24,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21518-92",
    "why": "TV|wantS2|relS5|multi|accept",
    "releaseTitle": "[Sokudo] Shokugeki no Souma | Food Wars S1-S5+OVA v2 [1080p BD AV1][dual audio]",
    "target": {
      "titles": [
        "Shokugeki no Soma S2",
        "Shokugeki no Soma",
        "shokugeki no soma s2",
        "shokugeki no soma",
        "shokugeki no soma 2nd Season",
        "shokugeki no soma Season 2",
        "shokugeki no soma S2",
        "shokugeki no soma II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "102883-93",
    "why": "TV|wantS4|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[hchcsen] JoJo's Bizarre Adventure Part 5 Golden Wind (1080p) (BDRip) (Dual Audio)",
    "target": {
      "titles": [
        "jojo s5",
        "jojo",
        "JoJo no Kimyou na Bouken Ougon no Kaze",
        "jojo no kimyou na bouken ougon no kaze",
        "jojo no kimyou na bouken",
        "JoJo no Kimyou na Bouken: Ougon no Kaze",
        "JoJo's Bizarre Adventure Golden Wind",
        "jojo s bizarre adventure golden wind"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 114,
      "format": "TV",
      "latestAired": 39,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "102883-94",
    "why": "TV|wantS4|relS4|multi|accept",
    "releaseTitle": "[Ryuuga] - JoJo's Bizarre Adventure: Golden Wind S04 - [1080p-AAC LC-x264]-[WEB-DL] - [Multi-Subs]",
    "target": {
      "titles": [
        "jojo s5",
        "jojo",
        "JoJo no Kimyou na Bouken Ougon no Kaze",
        "jojo no kimyou na bouken ougon no kaze",
        "jojo no kimyou na bouken",
        "JoJo no Kimyou na Bouken: Ougon no Kaze",
        "JoJo's Bizarre Adventure Golden Wind",
        "jojo s bizarre adventure golden wind"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 114,
      "format": "TV",
      "latestAired": 39,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19603-95",
    "why": "TV|wantNone|relNone|multi|accept",
    "releaseTitle": "[Salieri] Fate - Stay Night - Unlimited Blade Works - BD (1080p) (HDR) [Dual Audio]",
    "target": {
      "titles": [
        "[UBW] 2014",
        "ubw 2014",
        "Fate/stay night [Unlimited Blade Works]",
        "fate stay night unlimited blade works",
        "Fate/stay night Unlimited Blade Works",
        "Fate/stay night: Unlimited Blade Works",
        "Fate/UBW",
        "fate ubw"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 13,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19603-96",
    "why": "TV|wantNone|relS2|multi|accept",
    "releaseTitle": "[Tenrai-Sensei] Fate Stay Night Unlimited Blade Works S1+S2+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio] Prologue | Sunny Day",
    "target": {
      "titles": [
        "[UBW] 2014",
        "ubw 2014",
        "Fate/stay night [Unlimited Blade Works]",
        "fate stay night unlimited blade works",
        "Fate/stay night Unlimited Blade Works",
        "Fate/stay night: Unlimited Blade Works",
        "Fate/UBW",
        "fate ubw"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 13,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19603-97",
    "why": "TV|wantNone|relS1|multi|accept",
    "releaseTitle": "Fate.Stay.Night.Unlimited.Blade.Works.S01.1080p.Blu-Ray.10-Bit.Dual-Audio.LPCM.x265-iAHD",
    "target": {
      "titles": [
        "[UBW] 2014",
        "ubw 2014",
        "Fate/stay night [Unlimited Blade Works]",
        "fate stay night unlimited blade works",
        "Fate/stay night Unlimited Blade Works",
        "Fate/stay night: Unlimited Blade Works",
        "Fate/UBW",
        "fate ubw"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 13,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "523-98",
    "why": "MOVIE|wantNone|relS7|single|refuse:wrong_season",
    "releaseTitle": "Tonari no Totoro - 720p x264 ac3 ITA ENG FRA ESP JAP sub MULTI 7 [salvotnt]",
    "target": {
      "titles": [
        "My Neighbor Totoro",
        "my neighbor totoro",
        "Tonari no Totoro",
        "tonari no totoro",
        "My Neighbour Totoro",
        "my neighbour totoro",
        "Meu Amigo Totoro",
        "meu amigo totoro"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1988
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21049-99",
    "why": "ONA|wantNone|relS1|multi|accept",
    "releaseTitle": "ReLife.S01.1080p.FUNI.WEBRip.AAC.x264-BTN[rartv]",
    "target": {
      "titles": [
        "Relife",
        "relife",
        "ReLIFE"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "127720-100",
    "why": "TV|wantS1|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "[Anime Time] Mushoku Tensei - Jobless Reincarnation II - 02 [1080p][HEVC 10bit x265][AAC][Multi Sub] [Weekly] (Mushoku Tensei: Isekai Ittara Honki Dasu Part 2)",
    "target": {
      "titles": [
        "mushokutensei s1p2",
        "mushoku tensei isekai ittara honki Part 2",
        "mushoku tensei isekai ittara honki Cour 2",
        "mushoku tensei Part 2",
        "mushoku tensei Cour 2",
        "Mushoku Tensei: Isekai Ittara Honki Dasu Part 2",
        "mushoku tensei isekai ittara honki dasu part 2",
        "mushoku tensei isekai ittara honki dasu Part 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 12,
      "format": "TV",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "145139-101",
    "why": "TV|wantS4|relS1|multi|refuse:wrong_season",
    "releaseTitle": "Demon Slayer Kimetsu no Yaiba S01E01 VOSTFR 1080p WEB H.264 AAC -Tsundere-Raws (CR) (Multi-Subs, Kimetsu no Yaiba, Demon Slayer)",
    "target": {
      "titles": [
        "KnY s4",
        "KnY",
        "kny s4",
        "Kimetsu no Yaiba Katanakaji no Sato-hen",
        "kimetsu no yaiba katanakaji no sato hen",
        "kimetsu no yaiba",
        "Kimetsu no Yaiba: Katanakaji no Sato-hen",
        "Demon Slayer Kimetsu no Yaiba"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 45,
      "format": "TV",
      "latestAired": 11,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20626-102",
    "why": "TV|wantS5|relS2|multi|refuse:no_match",
    "releaseTitle": "[HEVC x265] Fairy Tail 2 - 01 [720p]",
    "target": {
      "titles": [
        "Fairy Tail (2014)",
        "fairy tail 2014",
        "fairy tail 2014 5th Season",
        "fairy tail 2014 Season 5",
        "fairy tail 2014 S5",
        "fairy tail 2014 V",
        "ft s2",
        "ft"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 176,
      "format": "TV",
      "latestAired": 102,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20626-103",
    "why": "TV|wantS5|relS2|multi|accept",
    "releaseTitle": "[Ranger] Fairy Tail (2014) | Fairy Tail S2 [Dual Audio 10bit BD720p][HEVC-x265]",
    "target": {
      "titles": [
        "Fairy Tail (2014)",
        "fairy tail 2014",
        "fairy tail 2014 5th Season",
        "fairy tail 2014 Season 5",
        "fairy tail 2014 S5",
        "fairy tail 2014 V",
        "ft s2",
        "ft"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 176,
      "format": "TV",
      "latestAired": 102,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "32-104",
    "why": "MOVIE|wantNone|relS1|single|refuse:no_match",
    "releaseTitle": "[Kirika] Shinseiki Evangelion (1995) - S01E16 (Zeruel84 Remaster) [BD 1080p AV1] [65CA3050] | Neon Genesis Evangelion",
    "target": {
      "titles": [
        "eva movie",
        "Neon Genesis Evangelion The End of Evangelion",
        "neon genesis evangelion the end of evangelion",
        "Neon Genesis Evangelion: The End of Evangelion",
        "Shin Seiki Evangelion Movie Air / Magokoro wo",
        "shin seiki evangelion movie air magokoro wo",
        "shin seiki evangelion movie air magokoro o",
        "Shin Seiki Evangelion Movie: Air / Magokoro wo, Kimi ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1997
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99255-105",
    "why": "TV|wantS3|relS5|multi|accept",
    "releaseTitle": "[Sokudo] Shokugeki no Souma | Food Wars S1-S5+OVA v2 [1080p BD AV1][dual audio]",
    "target": {
      "titles": [
        "Shokugeki no Soma S3",
        "Shokugeki no Soma",
        "shokugeki no soma s3",
        "shokugeki no soma",
        "shokugeki no soma 3rd Season",
        "shokugeki no soma Season 3",
        "shokugeki no soma S3",
        "shokugeki no soma III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "777-106",
    "why": "OVA|wantNone|relNone|multi|accept",
    "releaseTitle": "[SCY] Hellsing Ultimate (BD 1080p Hi10 FLAC) [Dual-Audio]",
    "target": {
      "titles": [
        "Hellsing Ultimate",
        "hellsing ultimate",
        "Hellsing OVA",
        "hellsing ova",
        "HELLSING OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2006
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "777-107",
    "why": "OVA|wantNone|relS1|multi|accept",
    "releaseTitle": "[Anime Time] Hellsing Ultimate (Season 01) [BD] [Dual Audio][1080p][HEVC 10bit x265][Opus][Eng Sub]",
    "target": {
      "titles": [
        "Hellsing Ultimate",
        "hellsing ultimate",
        "Hellsing OVA",
        "hellsing ova",
        "HELLSING OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2006
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "777-108",
    "why": "OVA|wantNone|relS10|multi|refuse:wrong_season",
    "releaseTitle": "HellSing Ultimate OVA X [1080p][Eng]",
    "target": {
      "titles": [
        "Hellsing Ultimate",
        "hellsing ultimate",
        "Hellsing OVA",
        "hellsing ova",
        "HELLSING OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "777-109",
    "why": "OVA|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[Yap~nyA] Hellsing Ultimate OVA III [russian hardsub]",
    "target": {
      "titles": [
        "Hellsing Ultimate",
        "hellsing ultimate",
        "Hellsing OVA",
        "hellsing ova",
        "HELLSING OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "777-110",
    "why": "OVA|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[Yap~nyA] Hellsing Ultimate OVA II [russian hardsub]",
    "target": {
      "titles": [
        "Hellsing Ultimate",
        "hellsing ultimate",
        "Hellsing OVA",
        "hellsing ova",
        "HELLSING OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "1689-111",
    "why": "MOVIE|wantNone|relNone|multi|accept",
    "releaseTitle": "5 Centimeters Per Second (2007) [1080p x265 HEVC 10bit BD Dual Audio AAC] [Prof]",
    "target": {
      "titles": [
        "5 Centimeters per Second",
        "5 centimeters per second",
        "Byousoku 5 Centimeter",
        "byousoku 5 centimeter",
        "Byousoku 5th Season Centimeter",
        "Byousoku S5 Centimeter",
        "Byousoku V Centimeter",
        "byousoku 5th Season centimeter"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 3,
      "year": 2007
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "102976-112",
    "why": "MOVIE|wantNone|relS2|single|accept",
    "releaseTitle": "[Cerberus] Kono Subarashii Sekai ni Shukufuku wo! (KonoSuba) S1 + S2 + OVA + Kurenai Densetsu Movie [BD 1080p HEVC 10-bit OPUS] [Dual-Audio]",
    "target": {
      "titles": [
        "Eiga Kono Subarashii Sekai ni Shukufuku o!",
        "eiga kono subarashii sekai ni shukufuku o",
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! - Legend of Crimson",
        "konosuba god s blessing on this wonderful world legend of crimson",
        "Kurenai Densetsu",
        "kurenai densetsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "102976-113",
    "why": "MOVIE|wantNone|relS3|single|refuse:wrong_season",
    "releaseTitle": "KONOSUBA Gods blessing on this wonderful world S03E13 1080p CR WEB-DL AAC2.0 H 264-VARYG (Kono Subarashii Sekai ni Shukufuku wo!, Multi-Subs)",
    "target": {
      "titles": [
        "Eiga Kono Subarashii Sekai ni Shukufuku o!",
        "eiga kono subarashii sekai ni shukufuku o",
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! - Legend of Crimson",
        "konosuba god s blessing on this wonderful world legend of crimson",
        "Kurenai Densetsu",
        "kurenai densetsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "146984-114",
    "why": "SPECIAL|wantNone|relNone|single|accept",
    "releaseTitle": "[GbR] Shingeki no Kyojin - The Final Season Part 3 - 01 [2160p H.265].mkv",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2023)",
        "attack on titan the final season 2023",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season",
        "Shingeki no Kyojin: The Final Season - Kanketsu-hen Zenpen",
        "shingeki no kyojin the final season kanketsu hen zenpen",
        "Attack on Titan Final Season THE FINAL CHAPTERS Special 1",
        "attack on titan final season the final chapters special 1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "146984-115",
    "why": "SPECIAL|wantNone|relS1|single|accept",
    "releaseTitle": "[Trix] Shingeki no Kyojin (S01-04 + OVAs) (COMPLETE) [Dual Audio] (BD 1080p AV1 Opus) | Attack On Titan (AoT) + OADs | L'Attaque des Titans (SnK) VOSTFR (OAV)",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2023)",
        "attack on titan the final season 2023",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season",
        "Shingeki no Kyojin: The Final Season - Kanketsu-hen Zenpen",
        "shingeki no kyojin the final season kanketsu hen zenpen",
        "Attack on Titan Final Season THE FINAL CHAPTERS Special 1",
        "attack on titan final season the final chapters special 1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "146984-116",
    "why": "SPECIAL|wantNone|relS4|single|refuse:wrong_episode",
    "releaseTitle": "[Yameii] Attack on Titan - S04E29 [English Dub] [AS WEB-DL 1080p] [DA885F71] (Shingeki no Kyojin: The Final Season - The Final Chapters Special 1)",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2023)",
        "attack on titan the final season 2023",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season",
        "Shingeki no Kyojin: The Final Season - Kanketsu-hen Zenpen",
        "shingeki no kyojin the final season kanketsu hen zenpen",
        "Attack on Titan Final Season THE FINAL CHAPTERS Special 1",
        "attack on titan final season the final chapters special 1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "146984-117",
    "why": "SPECIAL|wantNone|relS4|single|refuse:no_match",
    "releaseTitle": "[Trix] Shingeki no Kyojin - S04E29-31 (Part 3) [Multi Subs] (1080p AV1 E-AC3) - Attack On Titan Kanketsu-hen Kouhen - VOSTFR",
    "target": {
      "titles": [
        "Attack on Titan The Final Season (2023)",
        "attack on titan the final season 2023",
        "Shingeki no Kyojin The Final Season",
        "shingeki no kyojin the final season",
        "Shingeki no Kyojin: The Final Season - Kanketsu-hen Zenpen",
        "shingeki no kyojin the final season kanketsu hen zenpen",
        "Attack on Titan Final Season THE FINAL CHAPTERS Special 1",
        "attack on titan final season the final chapters special 1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "139630-118",
    "why": "TV|wantS6|relNone|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia",
    "target": {
      "titles": [
        "My Hero Academia Season 6",
        "My Hero Academia",
        "my hero academia season 6",
        "my hero academia",
        "my hero academia 6th Season",
        "my hero academia Season 6",
        "my hero academia S6",
        "my hero academia VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 114,
      "format": "TV",
      "latestAired": 25,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139630-119",
    "why": "TV|wantS6|relS1|multi|accept",
    "releaseTitle": "Boku No Hero Academia (My Hero Academia) (S01 S02 S03 S04 S05 S06 S07 Movies OVAs) [BD] [Dual Audio][1080p][HEVC 10bit x265][AAC][Eng Sub] [Batch] - Anime Time",
    "target": {
      "titles": [
        "My Hero Academia Season 6",
        "My Hero Academia",
        "my hero academia season 6",
        "my hero academia",
        "my hero academia 6th Season",
        "my hero academia Season 6",
        "my hero academia S6",
        "my hero academia VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 114,
      "format": "TV",
      "latestAired": 25,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139630-120",
    "why": "TV|wantS6|relS6|multi|accept",
    "releaseTitle": "[fig] My Hero Academia S06 V2 (BluRay Remux 1080p AVC FLAC) [Dual-Audio] | (Boku no Hero Academia) (Season 6)",
    "target": {
      "titles": [
        "My Hero Academia Season 6",
        "My Hero Academia",
        "my hero academia season 6",
        "my hero academia",
        "my hero academia 6th Season",
        "my hero academia Season 6",
        "my hero academia S6",
        "my hero academia VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 114,
      "format": "TV",
      "latestAired": 25,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139630-121",
    "why": "TV|wantS6|relS6|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia Season 6",
        "My Hero Academia",
        "my hero academia season 6",
        "my hero academia",
        "my hero academia 6th Season",
        "my hero academia Season 6",
        "my hero academia S6",
        "my hero academia VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 114,
      "format": "TV",
      "latestAired": 25,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21861-122",
    "why": "TV|wantS2|relS5|multi|refuse:no_match",
    "releaseTitle": "[Judas] Ao no Exorcist (Blue Exorcist) (Season 05) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Ao no Exorcist Kyoto Fujouou-hen",
        "ao no exorcist kyoto fujouou hen",
        "ao no exorcist",
        "Ao no Exorcist: Kyoto Fujouou-hen",
        "Blue Exorcist Kyoto Saga",
        "blue exorcist kyoto saga",
        "blue exorcist 2nd Season",
        "blue exorcist Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21861-123",
    "why": "TV|wantS2|relS4|multi|refuse:wrong_season",
    "releaseTitle": "Blue Exorcist S04E01 Ambition 1080p CR WEB-DL AAC2.0 H 264 DUAL-VARYG (Ao no Exorcist, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Ao no Exorcist Kyoto Fujouou-hen",
        "ao no exorcist kyoto fujouou hen",
        "ao no exorcist",
        "Ao no Exorcist: Kyoto Fujouou-hen",
        "Blue Exorcist Kyoto Saga",
        "blue exorcist kyoto saga",
        "blue exorcist 2nd Season",
        "blue exorcist Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "100723-124",
    "why": "MOVIE|wantNone|relS5|single|refuse:no_match",
    "releaseTitle": "[-KS-] My Hero Academia (Boku no Hero Academia) S5 - 02 [1080p] [Dual Audio] [FUNimation] [01792350]",
    "target": {
      "titles": [
        "BNHA Movie Futari no Hero",
        "bnha movie futari no hero",
        "BNHA Movie: Futari no Hero",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero",
        "My Hero Academia Two Heroes",
        "my hero academia two heroes"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100723-125",
    "why": "MOVIE|wantNone|relS3|single|refuse:no_match",
    "releaseTitle": "[LostYears] My Hero Academia S3 - 01-11 (WEB 720p AAC) [Dual-Audio]",
    "target": {
      "titles": [
        "BNHA Movie Futari no Hero",
        "bnha movie futari no hero",
        "BNHA Movie: Futari no Hero",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero",
        "My Hero Academia Two Heroes",
        "my hero academia two heroes"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100723-126",
    "why": "MOVIE|wantNone|relS10|single|refuse:no_match",
    "releaseTitle": "My Hero Academia S10E01 My Hero Academia I am a hero too 1080p CR WEB-DL DUAL AAC2.0 H.264-VARYG (Boku no Hero Academia, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "BNHA Movie Futari no Hero",
        "bnha movie futari no hero",
        "BNHA Movie: Futari no Hero",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero",
        "My Hero Academia Two Heroes",
        "my hero academia two heroes"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100723-127",
    "why": "MOVIE|wantNone|relS6|single|refuse:no_match",
    "releaseTitle": "[fig] My Hero Academia S06 V2 (BluRay Remux 1080p AVC FLAC) [Dual-Audio] | (Boku no Hero Academia) (Season 6)",
    "target": {
      "titles": [
        "BNHA Movie Futari no Hero",
        "bnha movie futari no hero",
        "BNHA Movie: Futari no Hero",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero",
        "My Hero Academia Two Heroes",
        "my hero academia two heroes"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100723-128",
    "why": "MOVIE|wantNone|relS8|single|refuse:no_match",
    "releaseTitle": "My Hero Academia S08E06 Wrench It Open Izuku Midoriya 1080p NF WEB-DL AAC2.0 H 264-VARYG (Boku no Hero Academia FINAL SEASON, Multi-Subs)",
    "target": {
      "titles": [
        "BNHA Movie Futari no Hero",
        "bnha movie futari no hero",
        "BNHA Movie: Futari no Hero",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero",
        "My Hero Academia Two Heroes",
        "my hero academia two heroes"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100723-129",
    "why": "MOVIE|wantNone|relS7|single|refuse:no_match",
    "releaseTitle": "[ToonsHub] My Hero Academia S07E21 1080p NF WEB-DL DDP2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "BNHA Movie Futari no Hero",
        "bnha movie futari no hero",
        "BNHA Movie: Futari no Hero",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero",
        "My Hero Academia Two Heroes",
        "my hero academia two heroes"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "108928-130",
    "why": "TV|wantS3|relS5|multi|refuse:wrong_season",
    "releaseTitle": "[GST] Nanatsu no Taizai - Fundo no Shinpan Season 5 - (01-24) [720p][Multi-Subs] (The Seven Deadly Sins - Dragon's Judgment)",
    "target": {
      "titles": [
        "The Seven Deadly Sins Imperial Wrath of the Gods",
        "the seven deadly sins imperial wrath of the gods",
        "the seven deadly sins",
        "The Seven Deadly Sins: Imperial Wrath of the Gods",
        "Nanatsu no Taizai Kamigami no Gekirin",
        "nanatsu no taizai kamigami no gekirin",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Kamigami no Gekirin"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 49,
      "format": "TV",
      "latestAired": 24,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "108928-131",
    "why": "TV|wantS3|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[AnimeRG] Nanatsu no Taizai - Imashime no Fukkatsu - Season 2 - (01-24) V2(Complete) (The Seven Deadly Sins) [x265 720p 10bit] [JRR]",
    "target": {
      "titles": [
        "The Seven Deadly Sins Imperial Wrath of the Gods",
        "the seven deadly sins imperial wrath of the gods",
        "the seven deadly sins",
        "The Seven Deadly Sins: Imperial Wrath of the Gods",
        "Nanatsu no Taizai Kamigami no Gekirin",
        "nanatsu no taizai kamigami no gekirin",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Kamigami no Gekirin"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 49,
      "format": "TV",
      "latestAired": 24,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "108928-132",
    "why": "TV|wantS3|relS4|multi|refuse:wrong_season",
    "releaseTitle": "[Judas] Nanatsu no Taizai (The Seven Deadly Sins) (Season 4) [1080p][HEVC x265 10bit][Eng-Subs] (Batch)",
    "target": {
      "titles": [
        "The Seven Deadly Sins Imperial Wrath of the Gods",
        "the seven deadly sins imperial wrath of the gods",
        "the seven deadly sins",
        "The Seven Deadly Sins: Imperial Wrath of the Gods",
        "Nanatsu no Taizai Kamigami no Gekirin",
        "nanatsu no taizai kamigami no gekirin",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Kamigami no Gekirin"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 49,
      "format": "TV",
      "latestAired": 24,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "166240-133",
    "why": "TV|wantS5|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Kimetsu no Yaiba - 01 ~ 26 [1080p][HEVC][BATCH][Multiple Subtitle] [ENG][POR-BR][SPA-LA][FRE][GER][RUS]",
    "target": {
      "titles": [
        "KnY s5",
        "KnY",
        "kny s5",
        "Kimetsu no Yaiba Hashira Geiko-hen",
        "kimetsu no yaiba hashira geiko hen",
        "kimetsu no yaiba",
        "Kimetsu no Yaiba: Hashira Geiko-hen",
        "Demon Slayer Kimetsu no Yaiba"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 56,
      "format": "TV",
      "latestAired": 8,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98291-134",
    "why": "TV_SHORT|wantS1|relNone|multi|accept",
    "releaseTitle": "[HorribleSubs] Tsurezure Children (01-12) [1080p] (Unofficial Batch)",
    "target": {
      "titles": [
        "Tsuredure Children",
        "tsuredure children",
        "Tsure x Dure Children",
        "tsure x dure children",
        "Tsurezure Children",
        "tsurezure children",
        "Tsure x dure children"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21385-135",
    "why": "TV|wantNone|relS5|multi|refuse:no_match",
    "releaseTitle": "[GST] Nanatsu no Taizai - Fundo no Shinpan Season 5 - (01-24) [720p][Multi-Subs] (The Seven Deadly Sins - Dragon's Judgment)",
    "target": {
      "titles": [
        "Nanatsu no Taizai S1.5",
        "Nanatsu no Taizai .5",
        "nanatsu no taizai s1 5",
        "nanatsu no taizai 5",
        "nanatsu no taizai s1 Vol.5",
        "nanatsu no taizai s1 Vol. 5",
        "nanatsu no taizai s1 Volume 5",
        "nanatsu no taizai Vol.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21385-136",
    "why": "TV|wantNone|relNone|multi|refuse:no_match",
    "releaseTitle": "[-KS-] The Seven Deadly Sins: Dragon's Judgement - 01-12 (Nanatsu no Taizai: Fundo no Shinpan) [1080p] [10-bit] [Dual Audio] [WEBRip]",
    "target": {
      "titles": [
        "Nanatsu no Taizai S1.5",
        "Nanatsu no Taizai .5",
        "nanatsu no taizai s1 5",
        "nanatsu no taizai 5",
        "nanatsu no taizai s1 Vol.5",
        "nanatsu no taizai s1 Vol. 5",
        "nanatsu no taizai s1 Volume 5",
        "nanatsu no taizai Vol.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21385-137",
    "why": "TV|wantNone|relS2|multi|refuse:no_match",
    "releaseTitle": "[AnimeRG] Nanatsu no Taizai - Imashime no Fukkatsu - Season 2 - (01-24) V2(Complete) (The Seven Deadly Sins) [x265 720p 10bit] [JRR]",
    "target": {
      "titles": [
        "Nanatsu no Taizai S1.5",
        "Nanatsu no Taizai .5",
        "nanatsu no taizai s1 5",
        "nanatsu no taizai 5",
        "nanatsu no taizai s1 Vol.5",
        "nanatsu no taizai s1 Vol. 5",
        "nanatsu no taizai s1 Volume 5",
        "nanatsu no taizai Vol.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21385-138",
    "why": "TV|wantNone|relS3|multi|refuse:no_match",
    "releaseTitle": "[Judas] Nanatsu no Taizai (The Seven Deadly Sins) (Season 3) [1080p][HEVC x265 10bit][Eng-Subs] (Batch)",
    "target": {
      "titles": [
        "Nanatsu no Taizai S1.5",
        "Nanatsu no Taizai .5",
        "nanatsu no taizai s1 5",
        "nanatsu no taizai 5",
        "nanatsu no taizai s1 Vol.5",
        "nanatsu no taizai s1 Vol. 5",
        "nanatsu no taizai s1 Volume 5",
        "nanatsu no taizai Vol.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21385-139",
    "why": "TV|wantNone|relS4|multi|refuse:no_match",
    "releaseTitle": "[Judas] Nanatsu no Taizai (The Seven Deadly Sins) (Season 4) [1080p][HEVC x265 10bit][Eng-Subs] (Batch)",
    "target": {
      "titles": [
        "Nanatsu no Taizai S1.5",
        "Nanatsu no Taizai .5",
        "nanatsu no taizai s1 5",
        "nanatsu no taizai 5",
        "nanatsu no taizai s1 Vol.5",
        "nanatsu no taizai s1 Vol. 5",
        "nanatsu no taizai s1 Volume 5",
        "nanatsu no taizai Vol.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "153288-140",
    "why": "TV|wantS1|relS1|multi|refuse:no_match",
    "releaseTitle": "[Judas] Kaijuu 8-gou (Kaiju No. 8) (Season 1) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Kaijuu № 8",
        "kaijuu no 8",
        "Kaijuu № Vol.8",
        "Kaijuu № Vol. 8",
        "Kaijuu № Volume 8",
        "kaijuu no Vol.8",
        "kaijuu no Vol. 8",
        "kaijuu no Volume 8"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 12,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "17074-141",
    "why": "TV|wantS3|relS2|multi|accept",
    "releaseTitle": "MONOGATARI Series OFF and MONSTER Season S01E01 OROKAMONOGATARI Tsukihi Undo 1080p CR WEB-DL AAC2.0 H 264-VARYG (Monogatari Series: Second Season, Multi-Subs)",
    "target": {
      "titles": [
        "Monogatari Series Second Season",
        "monogatari series second season",
        "monogatari series second season 3rd Season",
        "monogatari series second season Season 3",
        "monogatari series second season S3",
        "monogatari series second season III",
        "mng s4",
        "mng"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 26,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "17074-142",
    "why": "TV|wantS3|relS2|multi|accept",
    "releaseTitle": "[U2娘@Share][BDMV][アニメ][131023]物語シリーズ セカンドシーズン 猫物語(白) 第一巻/つばさタイガー(上) (Monogatari Series: Second Season)",
    "target": {
      "titles": [
        "Monogatari Series Second Season",
        "monogatari series second season",
        "monogatari series second season 3rd Season",
        "monogatari series second season Season 3",
        "monogatari series second season S3",
        "monogatari series second season III",
        "mng s4",
        "mng"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 26,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "116674-143",
    "why": "TV|wantS17|relNone|multi|accept",
    "releaseTitle": "[NC-Raws] 死神 千年血战篇 / Bleach: Sennen Kessen-hen - 01 (B-Global 3840x2160 HEVC AAC MKV)",
    "target": {
      "titles": [
        "btv (2022)",
        "btv 2022",
        "btv 2022 17th Season",
        "btv 2022 Season 17",
        "btv 2022 S17",
        "BLEACH Sennen Kessen-hen",
        "bleach sennen kessen hen",
        "BLEACH: Sennen Kessen-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 367,
      "format": "TV",
      "latestAired": 13,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "116674-144",
    "why": "TV|wantS17|relS1|multi|accept",
    "releaseTitle": "[Anime Time] Bleach: Thousand-Year Blood War (Season 1) (2022) [BD] [1080p][HEVC 10bit x265][AAC][Eng Sub] (Bleach Season 17 - Bleach Sennen Kessen hen)",
    "target": {
      "titles": [
        "btv (2022)",
        "btv 2022",
        "btv 2022 17th Season",
        "btv 2022 Season 17",
        "btv 2022 S17",
        "BLEACH Sennen Kessen-hen",
        "bleach sennen kessen hen",
        "BLEACH: Sennen Kessen-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 367,
      "format": "TV",
      "latestAired": 13,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "116674-145",
    "why": "TV|wantS17|relNone|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Bleach: Thousand-Year Blood War [1080p BD][AV1][dual audio]",
    "target": {
      "titles": [
        "btv (2022)",
        "btv 2022",
        "btv 2022 17th Season",
        "btv 2022 Season 17",
        "btv 2022 S17",
        "BLEACH Sennen Kessen-hen",
        "bleach sennen kessen hen",
        "BLEACH: Sennen Kessen-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 367,
      "format": "TV",
      "latestAired": 13,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "43-146",
    "why": "MOVIE|wantNone|relS1|single|accept",
    "releaseTitle": "[Ironclad] THE GHOST IN THE SHELL - S01E01 [WEB.1080p.AV1] | THE GHOST in the SHELL (Multi-Audio, Multi-Subs) (Weekly)",
    "target": {
      "titles": [
        "Ghost in the Shell",
        "ghost in the shell",
        "GHOST IN THE SHELL Koukaku Kidoutai",
        "ghost in the shell koukaku kidoutai",
        "GHOST IN THE SHELL: Koukaku Kidoutai",
        "Ghost in the Shell O Fantasma do",
        "ghost in the shell o fantasma do",
        "Ghost in the Shell: O Fantasma do Futuro"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1995
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20996-147",
    "why": "TV|wantS3|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Sylvar] Gintama Season 7 (BD Remux 1080p x264 8-bit FLAC) | Gintama°",
    "target": {
      "titles": [
        "Gintama°",
        "gintama°",
        "gintama",
        "gintama° 3rd Season",
        "gintama° Season 3",
        "gintama° S3",
        "gintama° III",
        "Gintama Season 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 266,
      "format": "TV",
      "latestAired": 51,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "527-148",
    "why": "TV|wantS1|relS21|multi|refuse:wrong_season",
    "releaseTitle": "[SHIRT] Pokemon (Pocket Monsters) S21 - Sun & Moon - Ultra Adventures (DSNY Webrip 1280x720 x264 AAC Dub CCs)",
    "target": {
      "titles": [
        "Pocket Monsters",
        "pocket monsters",
        "Pokemon",
        "pokemon",
        "pm97",
        "Pokémon",
        "Pokémon the Series",
        "pokemon the series"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 276,
      "year": 1997
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "109963-149",
    "why": "TV|wantS4|relNone|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Shokugeki no Souma - Shin no Sara - 01 ~ 12 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Shokugeki no Souma (2019)",
        "shokugeki no souma 2019",
        "shokugeki no souma 2019 4th Season",
        "shokugeki no souma 2019 Season 4",
        "shokugeki no souma 2019 S4",
        "shokugeki no souma 2019 IV",
        "Food Wars! The Fourth Plate",
        "food wars the fourth plate"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 62,
      "format": "TV",
      "latestAired": 12,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "6707-150",
    "why": "TV|wantS2|relS5|multi|accept",
    "releaseTitle": "[Judas] Kuroshitsuji (Black Butler) - S05E01 [1080p][HEVC x265 10bit][Multi-Subs] (Weekly)",
    "target": {
      "titles": [
        "Black Butler II",
        "Black Butler",
        "black butler ii",
        "black butler",
        "black butler 2nd Season",
        "black butler Season 2",
        "black butler S2",
        "black butler II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 12,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "15689-151",
    "why": "TV|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[smol] Monogatari (Season 3) (BD 1080p HEVC Opus) | Nekomonogatari (Kuro) | Monogatari Series | Nekomonogatari Black: Tsubasa Family",
    "target": {
      "titles": [
        "Nekomonogatari (Black) Tsubasa Family",
        "nekomonogatari black tsubasa family",
        "Nekomonogatari (Black): Tsubasa Family",
        "mng s3",
        "mng",
        "Nekomonogatari (Kuro)",
        "nekomonogatari kuro",
        "Nekomonogatari Black"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 4,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4081-152",
    "why": "TV|wantS1|relS6|multi|refuse:wrong_season",
    "releaseTitle": "[LostYears] Natsume's Book of Friends - S06 (BDRip 1080p Hi10P AAC Opus) [Dual-Audio] | Natsume Yuujinchou Roku | 夏目友人帳 陸",
    "target": {
      "titles": [
        "Natsume`s Book of Friends",
        "natsume s book of friends",
        "Natsume 1",
        "natsume 1",
        "Natsume Yuujinchou",
        "natsume yuujinchou",
        "Natsume's Book of Friends Season 1",
        "Natsume's Book of Friends"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2008
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20811-153",
    "why": "OVA|wantNone|relNone|multi|accept",
    "releaseTitle": "[LostYears] Attack on Titan OAD (01-08) (WEB 1080p x265 10-bit AAC FLAC) [Dual-Audio] | Shingeki no Kyojin OAD (Batch)",
    "target": {
      "titles": [
        "Shingeki no Kyojin Gaiden Kuinaki Sentaku",
        "shingeki no kyojin gaiden kuinaki sentaku",
        "Shingeki no Kyojin Gaiden: Kuinaki Sentaku",
        "Attack on Titan No Regrets",
        "attack on titan no regrets",
        "Attack on Titan: No Regrets",
        "SnK",
        "AoT"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20811-154",
    "why": "OVA|wantNone|relS4|multi|accept",
    "releaseTitle": "[NewbSubs] Attack on Titan～Shingeki no Kyojin Series S1-S4 01-75 + OVA + Soundtracks + Extras (1080p Blu-ray x265 Dual Audio)",
    "target": {
      "titles": [
        "Shingeki no Kyojin Gaiden Kuinaki Sentaku",
        "shingeki no kyojin gaiden kuinaki sentaku",
        "Shingeki no Kyojin Gaiden: Kuinaki Sentaku",
        "Attack on Titan No Regrets",
        "attack on titan no regrets",
        "Attack on Titan: No Regrets",
        "SnK",
        "AoT"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20811-155",
    "why": "OVA|wantNone|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[Erai-raws] Shingeki no Kyojin OAD - 07 [1080p][Multiple Subtitle][6D7EEF9B].mkv",
    "target": {
      "titles": [
        "Shingeki no Kyojin Gaiden Kuinaki Sentaku",
        "shingeki no kyojin gaiden kuinaki sentaku",
        "Shingeki no Kyojin Gaiden: Kuinaki Sentaku",
        "Attack on Titan No Regrets",
        "attack on titan no regrets",
        "Attack on Titan: No Regrets",
        "SnK",
        "AoT"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "20811-156",
    "why": "OVA|wantNone|relS4|multi|refuse:wrong_season",
    "releaseTitle": "[Baws] Attack on Titan - S04E30 v3 - The Final Chapters (Part 2) (WEB 1080p HEVC EAC3 AAC) [Dual-Audio] | Shingeki no Kyojin - E89 - S00E37 - SP02",
    "target": {
      "titles": [
        "Shingeki no Kyojin Gaiden Kuinaki Sentaku",
        "shingeki no kyojin gaiden kuinaki sentaku",
        "Shingeki no Kyojin Gaiden: Kuinaki Sentaku",
        "Attack on Titan No Regrets",
        "attack on titan no regrets",
        "Attack on Titan: No Regrets",
        "SnK",
        "AoT"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "99749-157",
    "why": "TV|wantS8|relNone|multi|refuse:no_match",
    "releaseTitle": "[-KS-] Fairy Tail Final Season (278-328) [1080p] [English Dub] [CC] [FUNI-DL]",
    "target": {
      "titles": [
        "Fairy Tail (2018)",
        "fairy tail 2018",
        "fairy tail 2018 8th Season",
        "fairy tail 2018 Season 8",
        "fairy tail 2018 S8",
        "fairy tail 2018 VIII",
        "ft s3",
        "ft"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 278,
      "format": "TV",
      "latestAired": 51,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99749-158",
    "why": "TV|wantS8|relS278|multi|refuse:no_match",
    "releaseTitle": "Fairy Tail Final Season 278-289 (1920x1080 HEVC2 AAC)",
    "target": {
      "titles": [
        "Fairy Tail (2018)",
        "fairy tail 2018",
        "fairy tail 2018 8th Season",
        "fairy tail 2018 Season 8",
        "fairy tail 2018 S8",
        "fairy tail 2018 VIII",
        "ft s3",
        "ft"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 278,
      "format": "TV",
      "latestAired": 51,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "97767-159",
    "why": "TV|wantS4|relNone|multi|accept",
    "releaseTitle": "[AoD] High School DxD Hero - 01 UNCENSORED [Web 1080p x264 8bit AAC][2ef97197].mkv",
    "target": {
      "titles": [
        "High School DxD Hero",
        "high school dxd hero",
        "high school dxd hero 4th Season",
        "high school dxd hero Season 4",
        "high school dxd hero S4",
        "high school dxd hero IV",
        "hsdd s4",
        "hsdd"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 41,
      "format": "TV",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "146066-160",
    "why": "TV|wantS3|relS1|multi|refuse:no_match",
    "releaseTitle": "[DB] Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e | Classroom of the Elite (Season 1-3) [Dual Audio 10bit BD1080p][HEVC-x265] (Batch)",
    "target": {
      "titles": [
        "Classroom of the Elite III",
        "Classroom of the Elite",
        "classroom of the elite iii",
        "classroom of the elite",
        "classroom of the elite 3rd Season",
        "classroom of the elite Season 3",
        "classroom of the elite S3",
        "classroom of the elite III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 26,
      "format": "TV",
      "latestAired": 13,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100643-161",
    "why": "MOVIE|wantNone|relS2|single|refuse:release_year_mismatch",
    "releaseTitle": "Made in Abyss (2017) - S02E04 - 018 - Friend [WEBDL-1080p][8bit][x264][AAC 2.0]-SupaSneed.mkv",
    "target": {
      "titles": [
        "gmia movie",
        "Made in Abyss Dawn of the Deep Soul",
        "made in abyss dawn of the deep soul",
        "Made in Abyss: Dawn of the Deep Soul",
        "Made in Abyss Fukaki Tamashii no Reimei",
        "made in abyss fukaki tamashii no reimei",
        "Made in Abyss: Fukaki Tamashii no Reimei",
        "Made in Abyss Dawn of a Deep Soul"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "release_year_mismatch"
  },
  {
    "id": "45-162",
    "why": "TV|wantS1|relS10|multi|accept",
    "releaseTitle": "[IFA1] Samurai X - Rurouni Kenshin [Complete] [Triple Audio] (Animax Dubbed)",
    "target": {
      "titles": [
        "Rurouni Kenshin",
        "rurouni kenshin",
        "Rurouni Kenshin Meiji Kenkaku Romantan",
        "rurouni kenshin meiji kenkaku romantan",
        "Rurouni Kenshin: Meiji Kenkaku Romantan",
        "Samurai X",
        "Samurai",
        "samurai x"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 94,
      "year": 1996
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21400-163",
    "why": "MOVIE|wantNone|relS3|single|accept",
    "releaseTitle": "[TriForce] Kizumonogatari III - Reiketsu-hen [1080p DTSHD].mkv",
    "target": {
      "titles": [
        "Kizumonogatari III Reiketsu-hen",
        "kizumonogatari iii reiketsu hen",
        "kizumonogatari 3rd Season",
        "kizumonogatari Season 3",
        "kizumonogatari S3",
        "kizumonogatari III",
        "Kizumonogatari III: Reiketsu-hen",
        "Kizumonogatari Part 3 Reiketsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "18397-164",
    "why": "OVA|wantNone|relS3|multi|accept",
    "releaseTitle": "[Anime Time] Attack on Titan (Shingeki no Kyojin) S1 - S3+OVA [BD][Dual Audio][1080p][HEVC 10bit x265][AAC]",
    "target": {
      "titles": [
        "Shingeki no Kyojin OVA",
        "shingeki no kyojin ova",
        "Attack on Titan OVA",
        "attack on titan ova",
        "Attack on Titan Ilse's Journal",
        "attack on titan ilse s journal",
        "Attack on Titan: Ilse's Journal",
        "Attack on Titan A Sudden Visitor"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 3,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "163139-165",
    "why": "TV|wantS7|relNone|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "163139-166",
    "why": "TV|wantS7|relS1|multi|accept",
    "releaseTitle": "Boku No Hero Academia (My Hero Academia) (S01 S02 S03 S04 S05 S06 S07 Movies OVAs) [BD] [Dual Audio][1080p][HEVC 10bit x265][AAC][Eng Sub] [Batch] - Anime Time",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "163139-167",
    "why": "TV|wantS7|relS7|multi|accept",
    "releaseTitle": "[Judas] Boku no Hero Academia (My Hero Academia) (Season 7) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "163139-168",
    "why": "TV|wantS7|relNone|multi|refuse:no_match",
    "releaseTitle": "[SubsPlease] Boku no Hero Academia - 139 (1080p) [5AA223A9].mkv",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "163139-169",
    "why": "TV|wantS7|relS6|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "163139-170",
    "why": "TV|wantS7|relS7|multi|refuse:no_match",
    "releaseTitle": "Boku.no.Hero.Academia.S07.1080p.BluRay.REMUX.AVC.FLAC2.0-VALKYRiE",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "163139-171",
    "why": "TV|wantS7|relS7|multi|refuse:wrong_episode",
    "releaseTitle": "[Yameii] My Hero Academia - S07E07 [English Dub] [CR WEB-DL 1080p] [8C7333FC] (Boku no Hero Academia Season 7 | S7)",
    "target": {
      "titles": [
        "My Hero Academia Season 7",
        "My Hero Academia",
        "my hero academia season 7",
        "my hero academia",
        "my hero academia 7th Season",
        "my hero academia Season 7",
        "my hero academia S7",
        "my hero academia VII"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 139,
      "format": "TV",
      "latestAired": 21,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "126403-172",
    "why": "ONA|wantNone|relS4|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] LINK CLICK S04E01 1080p CR WEB-DL AAC2.0 H.264 (Shiguang Dailiren, Multi-Subs)",
    "target": {
      "titles": [
        "Link Click",
        "link click",
        "Jikou Dairinin",
        "jikou dairinin",
        "Shiguang Dailiren",
        "shiguang dailiren",
        "Time Agent",
        "time agent"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 11,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "126403-173",
    "why": "ONA|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "Link.Click.S03.Bridon.Arc.CUSTOM.MULTi.1080p.WEB-DL.H264-R1 (VF, FRENCH, VOSTFR, Shiguang Dailiren, Multi Audio, Multi Subs, Japanese Dub)",
    "target": {
      "titles": [
        "Link Click",
        "link click",
        "Jikou Dairinin",
        "jikou dairinin",
        "Shiguang Dailiren",
        "shiguang dailiren",
        "Time Agent",
        "time agent"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 11,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "116752-174",
    "why": "TV|wantS4|relS5|multi|refuse:wrong_season",
    "releaseTitle": "[GST] Nanatsu no Taizai - Fundo no Shinpan Season 5 - (01-24) [720p][Multi-Subs] (The Seven Deadly Sins - Dragon's Judgment)",
    "target": {
      "titles": [
        "The Seven Deadly Sins Dragon's Judgement",
        "the seven deadly sins dragon s judgement",
        "the seven deadly sins",
        "The Seven Deadly Sins: Dragon's Judgement",
        "Nanatsu no Taizai Funnu no Shinpan",
        "nanatsu no taizai funnu no shinpan",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Funnu no Shinpan"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 24,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "116752-175",
    "why": "TV|wantS4|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[AnimeRG] Nanatsu no Taizai - Imashime no Fukkatsu - Season 2 - (01-24) V2(Complete) (The Seven Deadly Sins) [x265 720p 10bit] [JRR]",
    "target": {
      "titles": [
        "The Seven Deadly Sins Dragon's Judgement",
        "the seven deadly sins dragon s judgement",
        "the seven deadly sins",
        "The Seven Deadly Sins: Dragon's Judgement",
        "Nanatsu no Taizai Funnu no Shinpan",
        "nanatsu no taizai funnu no shinpan",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Funnu no Shinpan"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 24,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "116752-176",
    "why": "TV|wantS4|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[Judas] Nanatsu no Taizai (The Seven Deadly Sins) (Season 3) [1080p][HEVC x265 10bit][Eng-Subs] (Batch)",
    "target": {
      "titles": [
        "The Seven Deadly Sins Dragon's Judgement",
        "the seven deadly sins dragon s judgement",
        "the seven deadly sins",
        "The Seven Deadly Sins: Dragon's Judgement",
        "Nanatsu no Taizai Funnu no Shinpan",
        "nanatsu no taizai funnu no shinpan",
        "nanatsu no taizai",
        "Nanatsu no Taizai: Funnu no Shinpan"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 24,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "125426-177",
    "why": "ONA|wantNone|relS1|multi|refuse:no_match",
    "releaseTitle": "The Way of the Househusband S01 JAPANESE 1080p NF WEBRip DDP5 1",
    "target": {
      "titles": [
        "The Way of the Househusband",
        "the way of the househusband",
        "Gokushufudou",
        "gokushufudou",
        "La Via del Grembiule",
        "la via del grembiule",
        "Gokushufudou Tatsu Imortal",
        "gokushufudou tatsu imortal"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 5,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "125426-178",
    "why": "ONA|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[ZigZag] Gokushufudou S02 [1080p NF WEB-DL E-AC3] [Multi-Audio] [Multi-Sub] | The Way of the Househusband",
    "target": {
      "titles": [
        "The Way of the Househusband",
        "the way of the househusband",
        "Gokushufudou",
        "gokushufudou",
        "La Via del Grembiule",
        "la via del grembiule",
        "Gokushufudou Tatsu Imortal",
        "gokushufudou tatsu imortal"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 5,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "10863-179",
    "why": "OVA|wantNone|relNone|single|accept",
    "releaseTitle": "[Anime Time] Steins;Gate Complete Series (Steins;Gate+Steins;Gate 0+OVAs+Specials+Movie) [BD] [Dual Audio][1080p][HEVC 10bit x265][Opus][Eng Sub]",
    "target": {
      "titles": [
        "Steins;Gate Oukoubakko no Poriomania",
        "steins;gate oukoubakko no poriomania",
        "Steins;Gate: Oukoubakko no Poriomania",
        "Steins;Gate Egoistic Poriomania",
        "steins;gate egoistic poriomania",
        "Steins;Gate: Egoistic Poriomania",
        "Gate Special",
        "gate special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10863-180",
    "why": "OVA|wantNone|relS1|single|accept",
    "releaseTitle": "[Judas] Steins;Gate (Season 1 + OVA + Movie) [BD 1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Steins;Gate Oukoubakko no Poriomania",
        "steins;gate oukoubakko no poriomania",
        "Steins;Gate: Oukoubakko no Poriomania",
        "Steins;Gate Egoistic Poriomania",
        "steins;gate egoistic poriomania",
        "Steins;Gate: Egoistic Poriomania",
        "Gate Special",
        "gate special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10863-181",
    "why": "OVA|wantNone|relNone|single|refuse:wrong_episode",
    "releaseTitle": "[Commie] Steins;Gate - 25 [BD 1080p AAC] [FF6FD517].mkv",
    "target": {
      "titles": [
        "Steins;Gate Oukoubakko no Poriomania",
        "steins;gate oukoubakko no poriomania",
        "Steins;Gate: Oukoubakko no Poriomania",
        "Steins;Gate Egoistic Poriomania",
        "steins;gate egoistic poriomania",
        "Steins;Gate: Egoistic Poriomania",
        "Gate Special",
        "gate special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "10863-182",
    "why": "OVA|wantNone|relS2|single|refuse:no_match",
    "releaseTitle": "Steins;Gate.S02.1080p.Blu-Ray.10-Bit.Dual-Audio.TrueHD.x265-iAHD",
    "target": {
      "titles": [
        "Steins;Gate Oukoubakko no Poriomania",
        "steins;gate oukoubakko no poriomania",
        "Steins;Gate: Oukoubakko no Poriomania",
        "Steins;Gate Egoistic Poriomania",
        "steins;gate egoistic poriomania",
        "Steins;Gate: Egoistic Poriomania",
        "Gate Special",
        "gate special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "268-183",
    "why": "OVA|wantNone|relS1|multi|accept",
    "releaseTitle": "The.Golden.Boy.S01.COMPLETE.720p.WEBRip.x264-GalaxyTV",
    "target": {
      "titles": [
        "Golden Boy",
        "golden boy",
        "GOLDEN BOY Sasurai no Obenkyou",
        "golden boy sasurai no obenkyou",
        "GOLDEN BOY: Sasurai no Obenkyou Yarou",
        "golden boy sasurai no obenkyou yarou",
        "GoBo",
        "gobo"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "OVA",
      "latestAired": 6,
      "year": 1995
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6956-184",
    "why": "TV|wantNone|relS1|multi|refuse:no_match (unrelated episode subtitle borrows Working)",
    "releaseTitle": "Ill Become a Villainess Who Goes Down in History S01E01 The Villainess and Working Out 1080p CR WEB-DL AAC2.0 H 264 DUAL-VARYG (Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "working",
        "Wagnaria!!",
        "wagnaria",
        "WORKING!!"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 13,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21574-185",
    "why": "OVA|wantNone|relS2|single|accept",
    "releaseTitle": "[Cerberus] Kono Subarashii Sekai ni Shukufuku wo! (KonoSuba) S1 + S2 + OVA + Kurenai Densetsu Movie [BD 1080p HEVC 10-bit OPUS] [Dual-Audio]",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21574-186",
    "why": "OVA|wantNone|relS1|single|refuse:no_match",
    "releaseTitle": "[ED3N] KonoSuba - God's Blessing on This Wonderful World! S01 [BD][1080p][AV1][Dual-Audio][Opus]",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21574-187",
    "why": "OVA|wantNone|relS3|single|refuse:wrong_season",
    "releaseTitle": "[Erai-raws] Kono Subarashii Sekai ni Shukufuku wo! 3 - OVA 01 [1080p CR WEBRip HEVC EAC3][MultiSub][03309776]",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21574-188",
    "why": "OVA|wantNone|relS3|single|refuse:no_match",
    "releaseTitle": "[SubsPlease] Kono Subarashii Sekai ni Shukufuku wo! S3 (01-11) (1080p) [Unofficial Batch]",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21574-189",
    "why": "OVA|wantNone|relS3|single|refuse:no_match",
    "releaseTitle": "[Raze] Kono Subarashii Sekai ni Shukufuku wo! S3 - 01 x265 10bit 1080p 143.8561fps.mkv",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21574-190",
    "why": "OVA|wantNone|relNone|single|accept",
    "releaseTitle": "Kono Subarashii Sekai ni Shukufuku wo! - 11 (OVA) [English Dub][CR 1080p].mkv",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21574-191",
    "why": "OVA|wantNone|relS2|single|accept",
    "releaseTitle": "Kono Subarashii Sekai ni Shukufuku wo! S2 - 11 (OVA) [Multi-Subs][CR 1080p].mkv",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21574-192",
    "why": "OVA|wantNone|relNone|single|refuse:no_match",
    "releaseTitle": "[shincaps] Kono Subarashii Sekai ni Shukufuku wo! - 10 (ANIMAX Asia 1920x1080 H264 MP2).ts",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21574-193",
    "why": "OVA|wantNone|relS1|single|refuse:wrong_episode",
    "releaseTitle": "Kono Subarashii Sekai ni Shukufuku wo! - S01E07 - MULTi 1080p WEB x264 -NanDesuKa (CR).mkv (Japanese, Portuguese, Spanish, English Dubs)",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "21574-194",
    "why": "OVA|wantNone|relS2|single|refuse:wrong_season",
    "releaseTitle": "[IceBlue] Kono Subarashii Sekai ni Shukufuku wo! (Season 2) + EXTRA - [Multi-Dub][Multi-Sub][Dublado][HEVC 10Bits] 1080p BD (Konosuba)",
    "target": {
      "titles": [
        "Konosuba God`s Blessing on This",
        "konosuba god s blessing on this",
        "Konosuba: God`s Blessing on This Wonderful World! God`s Blessing on This Wonderful Choker!",
        "konosuba god s blessing on this wonderful world god s blessing on this wonderful choker",
        "konosuba OAD",
        "konosuba oad",
        "Kono Subarashii Sekai ni Shukufuku wo! Kono Subarashii Choker ni",
        "kono subarashii sekai ni shukufuku wo kono subarashii choker ni"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "162670-195",
    "why": "TV|wantS3|relS2|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Dr. Stone - New World Cour 2 - 01 [1080p][Multiple Subtitle] [ENG][POR-BR][SPA-LA][SPA][ARA][FRE][GER][ITA][RUS]",
    "target": {
      "titles": [
        "Dr.STONE Season 3 Part 2",
        "dr stone season 3 part 2",
        "dr stone 3rd Season",
        "dr stone Season 3",
        "dr stone S3",
        "dr stone III",
        "dr stone Part 2",
        "dr stone Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 48,
      "format": "TV",
      "latestAired": 11,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20918-196",
    "why": "TV|wantNone|relS6|multi|refuse:wrong_season",
    "releaseTitle": "[smol] Monogatari (Season 6) (BD 1080p HEVC Opus) | Tsukimonogatari: Yotsugi Doll | Monogatari Series | Tsukimonogatari: Possession Tale | Possesstory",
    "target": {
      "titles": [
        "Tsukimonogatari Yotsugi Doll",
        "tsukimonogatari yotsugi doll",
        "Tsukimonogatari: Yotsugi Doll",
        "mng s6",
        "mng",
        "Tsukimonogatari",
        "tsukimonogatari",
        "Possession Tale"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 69,
      "format": "TV",
      "latestAired": 4,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20606-197",
    "why": "TV|wantS3|relS5|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Kuroshitsuji | Black Butler S1-S5+OVA+Movie BD/WEB v3 [1080p AV1][Dual Audio]",
    "target": {
      "titles": [
        "Kuroshitsuji Circus Hen",
        "kuroshitsuji circus hen",
        "kuroshitsuji circus hen 3rd Season",
        "kuroshitsuji circus hen Season 3",
        "kuroshitsuji circus hen S3",
        "kuroshitsuji circus hen III",
        "Black Butler Book of Circus",
        "black butler book of circus"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 10,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21745-198",
    "why": "TV|wantS5|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[OZR] Owarimonogatari Second Season (BD 1080p HEVC FLAC)",
    "target": {
      "titles": [
        "Owarimonogatari Second Season",
        "owarimonogatari second season",
        "owarimonogatari second season 5th Season",
        "owarimonogatari second season Season 5",
        "owarimonogatari second season S5",
        "owarimonogatari second season V",
        "mng s8",
        "mng"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 62,
      "format": "TV",
      "latestAired": 7,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21745-199",
    "why": "TV|wantS5|relS2|multi|refuse:wrong_season",
    "releaseTitle": "OWARIMONOGATARI Second Season - 01 (CR 1920x1080).mkv",
    "target": {
      "titles": [
        "Owarimonogatari Second Season",
        "owarimonogatari second season",
        "owarimonogatari second season 5th Season",
        "owarimonogatari second season Season 5",
        "owarimonogatari second season S5",
        "owarimonogatari second season V",
        "mng s8",
        "mng"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 62,
      "format": "TV",
      "latestAired": 7,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "159322-200",
    "why": "TV|wantS17|relS17|multi|refuse:wrong_episode",
    "releaseTitle": "[ToonsHub] BLEACH Thousand-Year Blood War - S17E14 (Japanese 2160p x264 AAC) [Multi-Subs] (Bleach: Sennen Kessen-hen)",
    "target": {
      "titles": [
        "BLEACH Thousand-Year Blood War",
        "bleach thousand year blood war",
        "BLEACH: Thousand-Year Blood War - The Separation",
        "bleach thousand year blood war the separation",
        "BLEACH Sennen Kessen-hen Ketsubetsu-tan",
        "bleach sennen kessen hen ketsubetsu tan",
        "BLEACH: Sennen Kessen-hen - Ketsubetsu-tan",
        "bleach thousand year blood"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 380,
      "format": "TV",
      "latestAired": 13,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "159322-201",
    "why": "TV|wantS17|relS17|multi|accept",
    "releaseTitle": "[NOTMiNATO] Bleach: Thousand-Year Blood War - The Separation [BD 1080p HEVC FLAC] [Dual Audio] | Bleach: Sennen Kessen Hen - Ketsubetsu Tan (Season 17)",
    "target": {
      "titles": [
        "BLEACH Thousand-Year Blood War",
        "bleach thousand year blood war",
        "BLEACH: Thousand-Year Blood War - The Separation",
        "bleach thousand year blood war the separation",
        "BLEACH Sennen Kessen-hen Ketsubetsu-tan",
        "bleach sennen kessen hen ketsubetsu tan",
        "BLEACH: Sennen Kessen-hen - Ketsubetsu-tan",
        "bleach thousand year blood"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 380,
      "format": "TV",
      "latestAired": 13,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "159322-202",
    "why": "TV|wantS17|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "Bleach: Sennen Kessen-hen - Soukoku-tan - 14 | Bleach: Thousand-Year Blood War - The Conflict | S3 [English Dub][1080p]",
    "target": {
      "titles": [
        "BLEACH Thousand-Year Blood War",
        "bleach thousand year blood war",
        "BLEACH: Thousand-Year Blood War - The Separation",
        "bleach thousand year blood war the separation",
        "BLEACH Sennen Kessen-hen Ketsubetsu-tan",
        "bleach sennen kessen hen ketsubetsu tan",
        "BLEACH: Sennen Kessen-hen - Ketsubetsu-tan",
        "bleach thousand year blood"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 380,
      "format": "TV",
      "latestAired": 13,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "104454-203",
    "why": "TV_SHORT|wantS1|relS1|multi|accept",
    "releaseTitle": "[EMBER] Isekai Quartet (2019-2020) (Season 1+2) [BDRip] [1080p Dual Audio HEVC 10 bits]",
    "target": {
      "titles": [
        "Isekai Quartet",
        "isekai quartet"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "104454-204",
    "why": "TV_SHORT|wantS1|relS2|multi|accept",
    "releaseTitle": "[KH] Isekai Quartet S1+S2 (BD 1920x1080 x264-10bit FLAC) [Dual-Audio]",
    "target": {
      "titles": [
        "Isekai Quartet",
        "isekai quartet"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "129196-205",
    "why": "TV|wantS4|relS2|multi|refuse:no_match",
    "releaseTitle": "[Harunatsu] DanMachi (Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka) S2 - 01 [1080p-E-AC3][3E66068B].mkv",
    "target": {
      "titles": [
        "danmachi s4",
        "danmachi",
        "danmachi 4th Season",
        "danmachi Season 4",
        "danmachi S4",
        "danmachi IV",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? IV",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 38,
      "format": "TV",
      "latestAired": 11,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "114121-206",
    "why": "ONA|wantNone|relS5|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] The Daily Life of the Immortal King S05E01 1080p BILI WEB-DL AAC2.0 H.265 (Xian Wang De Richang Shenghuo, Multi-Subs)",
    "target": {
      "titles": [
        "The Daily Life of the Immortal King",
        "the daily life of the immortal king",
        "Xian Wang De Richang Shenghuo",
        "xian wang de richang shenghuo",
        "La vida diaria del rey inmortal",
        "la vida diaria del rey inmortal"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 15,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "98861-207",
    "why": "ONA|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "The Kings Avatar (Quanzhi Gaoshou) S1 S2 Special Movie [1080p][WebRip ENG SUB]",
    "target": {
      "titles": [
        "The King`s Avatar",
        "the king s avatar",
        "Quanzhi Gaoshou",
        "quanzhi gaoshou",
        "Full-Time Expert",
        "full time expert",
        "Master of Skills",
        "master of skills"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "98861-208",
    "why": "ONA|wantNone|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Quanzhi Gaoshou - 01 ~ 12 [1080p CR WEB-DL AVC AAC][MultiSub] [BATCH]",
    "target": {
      "titles": [
        "The King`s Avatar",
        "the king s avatar",
        "Quanzhi Gaoshou",
        "quanzhi gaoshou",
        "Full-Time Expert",
        "full time expert",
        "Master of Skills",
        "master of skills"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "12467-209",
    "why": "TV|wantS10|relS10|multi|refuse:no_match",
    "releaseTitle": "[RASETSU] Nazo no Kanojo X | Mysterious Girlfriend X (BD 1080p Hi10 FLAC) [Dual-Audio]",
    "target": {
      "titles": [
        "Mysterious Girlfriend X",
        "Mysterious Girlfriend",
        "mysterious girlfriend x",
        "mysterious girlfriend",
        "mysterious girlfriend 10th Season",
        "mysterious girlfriend Season 10",
        "mysterious girlfriend S10",
        "mysterious girlfriend X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "12467-210",
    "why": "TV|wantS10|relS10|multi|accept",
    "releaseTitle": "[Exiled-Destiny] Mysterious Girlfriend X [Dual Audio]",
    "target": {
      "titles": [
        "Mysterious Girlfriend X",
        "Mysterious Girlfriend",
        "mysterious girlfriend x",
        "mysterious girlfriend",
        "mysterious girlfriend 10th Season",
        "mysterious girlfriend Season 10",
        "mysterious girlfriend S10",
        "mysterious girlfriend X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "12467-211",
    "why": "TV|wantS10|relNone|multi|refuse:no_match",
    "releaseTitle": "[Final8]Nazo no Kanojo X 01-13 + OVA (BD 10-bit 1920x1080 x264 FLAC)",
    "target": {
      "titles": [
        "Mysterious Girlfriend X",
        "Mysterious Girlfriend",
        "mysterious girlfriend x",
        "mysterious girlfriend",
        "mysterious girlfriend 10th Season",
        "mysterious girlfriend Season 10",
        "mysterious girlfriend S10",
        "mysterious girlfriend X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 13,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "111790-212",
    "why": "OVA|wantNone|relS4|multi|refuse:no_match",
    "releaseTitle": "[DB] Haikyuu!! To the Top | Haikyu!! 4th Season + OVA [Dual Audio 10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Haikyu!! Land vs Air",
        "haikyu land vs air",
        "Haikyuu!! Riku vs Kuu",
        "haikyuu riku vs kuu",
        "Booru no \"Michi\"",
        "booru no michi",
        "The \"Path\" of the Ball",
        "the path of the ball"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "111790-213",
    "why": "OVA|wantNone|relS3|multi|refuse:no_match",
    "releaseTitle": "[DB] Haikyuu!! Karasuno Koukou vs. Shiratorizawa Gakuen Koukou | Haikyu!! 3rd Season + OVA [Dual Audio 10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Haikyu!! Land vs Air",
        "haikyu land vs air",
        "Haikyuu!! Riku vs Kuu",
        "haikyuu riku vs kuu",
        "Booru no \"Michi\"",
        "booru no michi",
        "The \"Path\" of the Ball",
        "the path of the ball"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "111790-214",
    "why": "OVA|wantNone|relS2|multi|refuse:no_match",
    "releaseTitle": "[DB] Haikyuu!! Second Season | Haikyu!! 2nd Season + OVA [Dual Audio 10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Haikyu!! Land vs Air",
        "haikyu land vs air",
        "Haikyuu!! Riku vs Kuu",
        "haikyuu riku vs kuu",
        "Booru no \"Michi\"",
        "booru no michi",
        "The \"Path\" of the Ball",
        "the path of the ball"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21221-215",
    "why": "TV|wantS10|relS1|multi|refuse:no_match",
    "releaseTitle": "[TTGA] Tales of Zestiria the X (Season 1+2+Special {Dawn of the Shepherd}) [BD Remux] [1080p Dual Audio TrueHD AVC] (Tales of Zestiria the Cross)",
    "target": {
      "titles": [
        "Tales of Zestiria the X",
        "Tales of Zestiria the",
        "tales of zestiria the x",
        "tales of zestiria the",
        "tales of zestiria the 10th Season",
        "tales of zestiria the Season 10",
        "tales of zestiria the S10",
        "tales of zestiria the X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20494-216",
    "why": "OVA|wantNone|relS2|multi|accept",
    "releaseTitle": "[Tenrai-Sensei] Noragami S1+S2+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]",
    "target": {
      "titles": [
        "Noragami OAD",
        "noragami oad",
        "Noragami OVA",
        "noragami ova"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "OVA",
      "latestAired": 2,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20021-217",
    "why": "SPECIAL|wantNone|relS2|single|accept",
    "releaseTitle": "Sword Art Online S1 S2+Extra Edition (BDRip 1080p AC3)",
    "target": {
      "titles": [
        "Sword Art Online Extra Edition",
        "sword art online extra edition",
        "Sword Art Online: Extra Edition",
        "S.A.O: Extra Edition",
        "s a o extra edition",
        "saoe",
        "Sword Art Online EXTRA EDITION",
        "SAO: Extra Edition"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "182896-218",
    "why": "TV|wantS8|relS8|multi|refuse:no_match",
    "releaseTitle": "[Judas] Boku no Hero Academia (My Hero Academia) (Season 08) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs]v2 (Batch)",
    "target": {
      "titles": [
        "My Hero Academia Final Season",
        "my hero academia final season",
        "my hero academia final season 8th Season",
        "my hero academia final season Season 8",
        "my hero academia final season S8",
        "my hero academia final season VIII",
        "bnha s8",
        "bnha"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 160,
      "format": "TV",
      "latestAired": 11,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "182896-219",
    "why": "TV|wantS8|relS8|multi|accept",
    "releaseTitle": "[EMBER] Boku no Hero Academia (2025) (Season 8) [1080p] [HEVC WEBRip DDP] (My Hero Academia Final Season) (Batch)",
    "target": {
      "titles": [
        "My Hero Academia Final Season",
        "my hero academia final season",
        "my hero academia final season 8th Season",
        "my hero academia final season Season 8",
        "my hero academia final season S8",
        "my hero academia final season VIII",
        "bnha s8",
        "bnha"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 160,
      "format": "TV",
      "latestAired": 11,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "100049-220",
    "why": "OVA|wantNone|relNone|multi|refuse:no_match",
    "releaseTitle": "[OZR] ReZero kara Hajimeru Isekai Seikatsu - Director's Cut v2 [BDRip 1920x1080 HEVC FLAC] | Re ZERO Starting Life in Another World - Director's Cut",
    "target": {
      "titles": [
        "Re:ZERO -Starting Life in Another World- OVAs",
        "re zero starting life in another world ovas",
        "Re:Zero kara Hajimeru Isekai Seikatsu OVAs",
        "re zero kara hajimeru isekai seikatsu ovas",
        "Re:ZERO -Starting Life in Another World- Memory Snow",
        "re zero starting life in another world memory snow",
        "Re:ZERO -Starting Life in Another World- The Frozen Bond",
        "re zero starting life in another world the frozen bond"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "97731-221",
    "why": "MUSIC|wantNone|relNone|single|accept",
    "releaseTitle": "Shelter.2016.1080p.CR.WEB-DL.AAC2.0.H.264-NOGRP.mkv",
    "target": {
      "titles": [
        "Shelter The Animation",
        "shelter the animation",
        "Shelter.",
        "shelter",
        "Shelter"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "97731-222",
    "why": "MUSIC|wantNone|relNone|single|accept",
    "releaseTitle": "[smol] Shelter (2016) (BD 1080p HEVC FLAC) | Porter Robinson & Madeon - Shelter",
    "target": {
      "titles": [
        "Shelter The Animation",
        "shelter the animation",
        "Shelter.",
        "shelter",
        "Shelter"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "99540-223",
    "why": "MOVIE|wantNone|relS1|single|refuse:wrong_episode",
    "releaseTitle": "[Anime Time] The Seven Deadly Sins Complete Series (Season 01 - 04+OVAs+OADs+Movies) [BD] [Dual Audio][1080p][HEVC 10bit x265][Eng Sub] Nanatsu No Taizai",
    "target": {
      "titles": [
        "sds movie",
        "The Seven Deadly Sins the Movie Prisoners of the Sky",
        "the seven deadly sins the movie prisoners of the sky",
        "The Seven Deadly Sins the Movie: Prisoners of the Sky",
        "Nanatsu no Taizai Movie Tenkuu no Torawarebito",
        "nanatsu no taizai movie tenkuu no torawarebito",
        "Nanatsu no Taizai Movie: Tenkuu no Torawarebito"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "98384-224",
    "why": "MOVIE|wantNone|relS5|single|refuse:wrong_season",
    "releaseTitle": "[LoliHouse] 文豪野犬 第五季 / Bungou Stray Dogs Season 5 [01-11(51-61) 合集][WebRip 1080p HEVC-10bit AAC][未了]",
    "target": {
      "titles": [
        "bsd movie",
        "Bungou Stray Dogs DEAD APPLE",
        "bungou stray dogs dead apple",
        "Bungou Stray Dogs: DEAD APPLE",
        "Bungo Stray Dogs DEAD APPLE",
        "bungo stray dogs dead apple",
        "Bungo Stray Dogs: DEAD APPLE",
        "Bungou Stray Dogs Movie"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "98384-225",
    "why": "MOVIE|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "[Yameii] Bungou Stray Dogs S4 - 09 [English Dub] [Funi WEB-DL 720p] [018510C9]",
    "target": {
      "titles": [
        "bsd movie",
        "Bungou Stray Dogs DEAD APPLE",
        "bungou stray dogs dead apple",
        "Bungou Stray Dogs: DEAD APPLE",
        "Bungo Stray Dogs DEAD APPLE",
        "bungo stray dogs dead apple",
        "Bungo Stray Dogs: DEAD APPLE",
        "Bungou Stray Dogs Movie"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "169755-226",
    "why": "TV|wantS17|relS17|multi|refuse:no_match",
    "releaseTitle": "Bleach: Thousand-Year Blood War (Cour 3) (2023) [1080p][HEVC 10bit x265][AAC][Multi Sub] (Bleach Season 17 - Bleach Sennen Kessen hen) [Batch] - Anime Time",
    "target": {
      "titles": [
        "Bleach 4",
        "bleach 4",
        "bleach 4 17th Season",
        "bleach 4 Season 17",
        "bleach 4 S17",
        "bleach 4th Season S17",
        "bleach S4 S17",
        "bleach IV S17"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 393,
      "format": "TV",
      "latestAired": 14,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "169755-227",
    "why": "TV|wantS17|relS1|multi|refuse:no_match",
    "releaseTitle": "[Lazier] Bleach Thousand-Year Blood War - S01E27-E40 (WEB 1080p AAC) | Bleach: Sennen Kessen-hen - Soukoku-tan | Bleach: Thousand-Year Blood War - The Conflict",
    "target": {
      "titles": [
        "Bleach 4",
        "bleach 4",
        "bleach 4 17th Season",
        "bleach 4 Season 17",
        "bleach 4 S17",
        "bleach 4th Season S17",
        "bleach S4 S17",
        "bleach IV S17"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 393,
      "format": "TV",
      "latestAired": 14,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "12729-228",
    "why": "OVA|wantS15|relNone|multi|accept",
    "releaseTitle": "[Judas] High School DxD (Seasons 1-4 + OVAs + Specials) [UNCENSORED BD 1080p][HEVC x265 10bit][Dual-Audio][Eng-Subs]",
    "target": {
      "titles": [
        "hsdd oad",
        "hsdd oad 15th Season",
        "hsdd oad Season 15",
        "hsdd oad S15",
        "High School DxD OAD",
        "high school dxd oad",
        "high school dxd oad 15th Season",
        "high school dxd oad Season 15"
      ],
      "nextEpisode": 1,
      "seasonHint": 15,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "12729-229",
    "why": "OVA|wantS15|relS4|multi|accept",
    "releaseTitle": "High School DxD S1 - S4 + OVAs + Specials [uncensored] [BD][1080p]",
    "target": {
      "titles": [
        "hsdd oad",
        "hsdd oad 15th Season",
        "hsdd oad Season 15",
        "hsdd oad S15",
        "High School DxD OAD",
        "high school dxd oad",
        "high school dxd oad 15th Season",
        "high school dxd oad Season 15"
      ],
      "nextEpisode": 1,
      "seasonHint": 15,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "12729-230",
    "why": "OVA|wantS15|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[OtakuMura] High School Dxd New OVA - 13 [1080p]",
    "target": {
      "titles": [
        "hsdd oad",
        "hsdd oad 15th Season",
        "hsdd oad Season 15",
        "hsdd oad S15",
        "High School DxD OAD",
        "high school dxd oad",
        "high school dxd oad 15th Season",
        "high school dxd oad Season 15"
      ],
      "nextEpisode": 1,
      "seasonHint": 15,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "6811-231",
    "why": "TV|wantS7|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] InuYasha: Kanketsu-hen - 01 ~ 26 [1080p NF WEB-DL AVC AAC][MultiSub] [BATCH]",
    "target": {
      "titles": [
        "iy s2",
        "iy",
        "InuYasha The Final Act",
        "inuyasha the final act",
        "InuYasha: The Final Act",
        "Inuyasha Kanketsu-hen",
        "inuyasha kanketsu hen",
        "Inuyasha: Kanketsu-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 168,
      "format": "TV",
      "latestAired": 26,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21688-232",
    "why": "OVA|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[LostYears] The Ancient Magus' Bride - Season 02 Part 02 (WEB 1080p x264 AAC) [Dual-Audio] | Mahoutsukai no Yome Season 2 | S02 Part 02 | S2 Part 2",
    "target": {
      "titles": [
        "Mahoyome OVA",
        "mahoyome ova",
        "The Ancient Magus' Bride Those Awaiting a Star",
        "the ancient magus bride those awaiting a star",
        "The Ancient Magus' Bride: Those Awaiting a Star",
        "Mahoutsukai no Yome Hoshi Matsu Hito",
        "mahoutsukai no yome hoshi matsu hito",
        "Mahoutsukai no Yome: Hoshi Matsu Hito"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 3,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "14829-233",
    "why": "ONA|wantNone|relS4|multi|accept",
    "releaseTitle": "[NS-HAV1E] Fate/kaleid liner Prisma☆Illya S1 - S4 + OVA + SP [BD 1080p][AV1][OPUS]",
    "target": {
      "titles": [
        "Fate/Kaleid Liner Prisma Illya",
        "fate kaleid liner prisma illya",
        "Prillya",
        "prillya",
        "Fate/kaleid liner Prisma☆Illya"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "44-234",
    "why": "OVA|wantNone|relS10|multi|accept",
    "releaseTitle": "Samurai X - Trust and Betrayal (1999) AVC 1080p BD50",
    "target": {
      "titles": [
        "kenshin ova 1",
        "kenshin ova Vol.1",
        "kenshin ova Vol. 1",
        "kenshin ova Volume 1",
        "Samurai X Trust & Betrayal",
        "samurai x trust and betrayal",
        "samurai 10th Season",
        "samurai Season 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 4,
      "year": 1999
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "11737-235",
    "why": "MOVIE|wantNone|relS3|single|refuse:wrong_season",
    "releaseTitle": "[Yameii] Blue Exorcist - S03E01 v2 [English Dub] [CR WEB-DL 1080p] [95F16A93] (Ao no Exorcist: Shimane Illuminati Hen | Shimane Illuminati Saga)",
    "target": {
      "titles": [
        "ane movie",
        "Blue Exorcist The Movie",
        "blue exorcist the movie",
        "Blue Exorcist: The Movie",
        "Ao no Exorcist Movie",
        "ao no exorcist movie",
        "Ao no Exorcist Gekijouban",
        "ao no exorcist gekijouban"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "528-236",
    "why": "MOVIE|wantNone|relS21|single|refuse:no_match",
    "releaseTitle": "[SHIRT] Pokemon (Pocket Monsters) S21 - Sun & Moon - Ultra Adventures (DSNY Webrip 1280x720 x264 AAC Dub CCs)",
    "target": {
      "titles": [
        "pm movie 1",
        "Pokémon The First Movie",
        "pokemon the first movie",
        "Pokémon: The First Movie",
        "Pocket Monsters Mewtwo no Gyakushuu",
        "pocket monsters mewtwo no gyakushuu",
        "Pocket Monsters: Mewtwo no Gyakushuu",
        "Pokemon The First Movie"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1998
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "9062-237",
    "why": "SPECIAL|wantNone|relNone|multi|accept",
    "releaseTitle": "[Cerberus] Angel Beats! + Special [BD 1080p HEVC 10-bit AAC]",
    "target": {
      "titles": [
        "Angel Beats! Tokubetsu-hen",
        "angel beats tokubetsu hen",
        "Angel Beats! Specials",
        "angel beats specials",
        "Angel Beats! Stairway to Heaven",
        "angel beats stairway to heaven",
        "Angel Beats!: Stairway to Heaven",
        "Angel Beats! Hell's Kitchen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "9062-238",
    "why": "SPECIAL|wantNone|relS1|multi|accept",
    "releaseTitle": "[jaaj] Angel Beats! S01+OVA (2010) (BD 1080p AV1 OPUS)",
    "target": {
      "titles": [
        "Angel Beats! Tokubetsu-hen",
        "angel beats tokubetsu hen",
        "Angel Beats! Specials",
        "angel beats specials",
        "Angel Beats! Stairway to Heaven",
        "angel beats stairway to heaven",
        "Angel Beats!: Stairway to Heaven",
        "Angel Beats! Hell's Kitchen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "4155-239",
    "why": "MOVIE|wantNone|relS10|single|refuse:wrong_season",
    "releaseTitle": "[df68] One Piece Season 10 - Part 1 [1080p][x264][JPN][SUB]",
    "target": {
      "titles": [
        "op movie 10",
        "ONE PIECE FILM STRONG WORLD",
        "one piece film strong world",
        "ONE PIECE FILM: STRONG WORLD",
        "One Piece Film 10",
        "one piece film 10",
        "One Piece Film Vol.10",
        "One Piece Film Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4155-240",
    "why": "MOVIE|wantNone|relS20|single|refuse:wrong_season",
    "releaseTitle": "[Fullmetal] One Piece Season 20 (Wano Kuni) Vol 01 - 06 [BD][1080p][HEVC 10bits]",
    "target": {
      "titles": [
        "op movie 10",
        "ONE PIECE FILM STRONG WORLD",
        "one piece film strong world",
        "ONE PIECE FILM: STRONG WORLD",
        "One Piece Film 10",
        "one piece film 10",
        "One Piece Film Vol.10",
        "One Piece Film Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4155-241",
    "why": "MOVIE|wantNone|relS16|single|refuse:wrong_season",
    "releaseTitle": "[df68] One Piece Season 16 (Punk Hazard) - Vol.01-06 [v3][BD][1080p][x264][AC3][SUB]",
    "target": {
      "titles": [
        "op movie 10",
        "ONE PIECE FILM STRONG WORLD",
        "one piece film strong world",
        "ONE PIECE FILM: STRONG WORLD",
        "One Piece Film 10",
        "one piece film 10",
        "One Piece Film Vol.10",
        "One Piece Film Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4155-242",
    "why": "MOVIE|wantNone|relS17|single|refuse:wrong_season",
    "releaseTitle": "[df68] One Piece Season 17 (Dress Rosa) - Vol.01 [BD][1080p][x264][AC3][SUB]",
    "target": {
      "titles": [
        "op movie 10",
        "ONE PIECE FILM STRONG WORLD",
        "one piece film strong world",
        "ONE PIECE FILM: STRONG WORLD",
        "One Piece Film 10",
        "one piece film 10",
        "One Piece Film Vol.10",
        "One Piece Film Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4155-243",
    "why": "MOVIE|wantNone|relS6|single|refuse:wrong_season",
    "releaseTitle": "[OnePieceBD] One Piece Season 06 Voyage 01 [DVD 480p] [Dual-Audio] [AC3] [Hi10]",
    "target": {
      "titles": [
        "op movie 10",
        "ONE PIECE FILM STRONG WORLD",
        "one piece film strong world",
        "ONE PIECE FILM: STRONG WORLD",
        "One Piece Film 10",
        "one piece film 10",
        "One Piece Film Vol.10",
        "One Piece Film Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "120209-244",
    "why": "TV|wantS10|relS2|multi|refuse:no_match",
    "releaseTitle": "[Judas] Hamefura (My Next Life as a Villainess: All Routes Lead to Doom! / Otome game...) (Season 2) [1080p][HEVC x265 10bit][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Tensei Shiteshimatta",
        "tensei shiteshimatta",
        "tensei shiteshimatta 10th Season",
        "tensei shiteshimatta Season 10",
        "tensei shiteshimatta S10",
        "tensei shiteshimatta X",
        "Otome Game no Hametsu Flag shika Nai Akuyaku Reijou ni Tensei Shiteshimatta... Season 2",
        "Otome Game no Hametsu Flag shika Nai Akuyaku Reijou ni Tensei Shiteshimatta..."
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "120209-245",
    "why": "TV|wantS10|relNone|multi|accept",
    "releaseTitle": "[Chihiro] Otome Game no Hametsu Flag Shika Nai Akuyaku Reijou ni Tensei Shiteshimatta X 01-06 [Blu-ray 1080p Hi10P FLAC]",
    "target": {
      "titles": [
        "Tensei Shiteshimatta",
        "tensei shiteshimatta",
        "tensei shiteshimatta 10th Season",
        "tensei shiteshimatta Season 10",
        "tensei shiteshimatta S10",
        "tensei shiteshimatta X",
        "Otome Game no Hametsu Flag shika Nai Akuyaku Reijou ni Tensei Shiteshimatta... Season 2",
        "Otome Game no Hametsu Flag shika Nai Akuyaku Reijou ni Tensei Shiteshimatta..."
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "16001-246",
    "why": "OVA|wantS17|relNone|multi|accept",
    "releaseTitle": "[DB] Kokoro Connect + Specials [Dual Audio 10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Kokoro Connect Michi Random",
        "kokoro connect michi random",
        "kokoro connect 17th Season",
        "kokoro connect Season 17",
        "kokoro connect S17",
        "Kokoro Connect: Michi Random",
        "Kokoro Connect ~ The OVAs",
        "kokoro connect the ovas"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 4,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20670-247",
    "why": "OVA|wantNone|relS5|multi|accept",
    "releaseTitle": "[Sokudo] Kuroshitsuji | Black Butler S1-S5+OVA+Movie BD/WEB v3 [1080p AV1][Dual Audio]",
    "target": {
      "titles": [
        "Black Butler Book of Murder",
        "black butler book of murder",
        "Black Butler: Book of Murder",
        "Kuroshitsuji Book of Murder",
        "kuroshitsuji book of murder",
        "Kuroshitsuji: Book of Murder",
        "Phantomhive Manor Murder Case",
        "phantomhive manor murder case"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21132-248",
    "why": "OVA|wantNone|relS3|single|accept",
    "releaseTitle": "[Breeze] Tokyo Ghoul S1-S3+OVA [1080p BD AV1][Dual Audio]",
    "target": {
      "titles": [
        "Tokyo Ghoul [JACK]",
        "tokyo ghoul jack",
        "Tokyo Ghoul: [JACK]",
        "Tokyo Kushu Jack",
        "tokyo kushu jack",
        "Tokyo Kushu: Jack"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "550-249",
    "why": "TV|wantS1|relS5|multi|refuse:no_match",
    "releaseTitle": "Yu-gi-oh Seasons 0-5 COMPLETE [251 total episodes]",
    "target": {
      "titles": [
        "Yuugi Ou",
        "yuugi ou",
        "yuugiou",
        "King of Games!",
        "king of games",
        "Yu-Gi-Oh! First Series",
        "yu gi oh first series",
        "Yu-Gi-Oh! Serie Zero"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 27,
      "year": 1998
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "7338-250",
    "why": "SPECIAL|wantNone|relS2|multi|accept",
    "releaseTitle": "[Tenrai-Sensei] Darker Than Black S1+S2+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]",
    "target": {
      "titles": [
        "DARKER THAN BLACK Kuro no Keiyakusha",
        "darker than black kuro no keiyakusha",
        "DARKER THAN BLACK Kuro no Keiyakusha Gaiden",
        "darker than black kuro no keiyakusha gaiden",
        "DARKER THAN BLACK: Kuro no Keiyakusha - Gaiden",
        "Darker than Black Origins",
        "darker than black origins",
        "Darker than Black: Origins"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 2,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "184237-251",
    "why": "ONA|wantNone|relS1|multi|refuse:wrong_episode",
    "releaseTitle": "[DKB] Sakamoto Days - S01E12 [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs][weekly]",
    "target": {
      "titles": [
        "Sakamoto Days (2025)",
        "sakamoto days 2025",
        "SAKAMOTO DAYS Part 2",
        "sakamoto days part 2",
        "sakamoto days Part 2",
        "sakamoto days Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 11,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "163263-252",
    "why": "TV|wantS5|relS5|multi|refuse:wrong_episode",
    "releaseTitle": "[Yameii] Bungo Stray Dogs - S05E05 [English Dub] [CR WEB-DL 1080p] [C994422B] (Bungou Stray Dogs Season 5 | S5)",
    "target": {
      "titles": [
        "Bungo Stray Dogs 5",
        "bungo stray dogs 5",
        "bungo stray dogs 5th Season",
        "bungo stray dogs Season 5",
        "bungo stray dogs S5",
        "bungo stray dogs V",
        "Bungo Stray Dogs Vol.5",
        "Bungo Stray Dogs Vol. 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 51,
      "format": "TV",
      "latestAired": 11,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "156092-253",
    "why": "ONA|wantS3|relS1|multi|accept",
    "releaseTitle": "[EMBER] To Be Hero X (2025) (Season 1) [1080p] [Dual Audio HEVC WEBRip] (Tu Bian Yingxiong X) (Batch)",
    "target": {
      "titles": [
        "To Be Hero X",
        "to be hero x",
        "to be hero x 3rd Season",
        "to be hero x Season 3",
        "to be hero x S3",
        "to be hero x III",
        "Tu Bian Yingxiong X",
        "tu bian yingxiong x",
        "tu bian yingxiong x 3rd Season",
        "tu bian yingxiong x Season 3",
        "tu bian yingxiong x S3",
        "tu bian yingxiong x III",
        "To Be Hero 3",
        "to be hero 3",
        "to be hero 3rd Season",
        "to be hero Season 3",
        "to be hero S3",
        "to be hero III",
        "To Be Hero Vol.3",
        "To Be Hero Vol. 3",
        "To Be Hero Volume 3",
        "to be hero Vol.3",
        "to be hero Vol. 3",
        "to be hero Volume 3",
        "TBHX",
        "tbhx"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 24,
      "year": 2025,
      "mappedSeason": 1,
      "rawSearchTitles": [
        "Tu Bian Yingxiong X",
        "To Be Hero X",
        "凸变英雄 第三季",
        "To Be Hero 3",
        "TBHX"
      ]
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "156092-254",
    "why": "ONA|wantS10|relNone|multi|accept",
    "releaseTitle": "DB Tu Bian Yingxiong X To Be Hero X Dual Audio 10bit 1080p",
    "target": {
      "titles": [
        "To Be Hero X",
        "To Be Hero",
        "to be hero x",
        "to be hero",
        "to be hero 10th Season",
        "to be hero Season 10",
        "to be hero S10",
        "to be hero X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 24,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "156092-255",
    "why": "ONA|wantS10|relS10|multi|accept",
    "releaseTitle": "[SubsPlease] To Be Hero X - 01 (1080p) [5C3287DA].mkv",
    "target": {
      "titles": [
        "To Be Hero X",
        "To Be Hero",
        "to be hero x",
        "to be hero",
        "to be hero 10th Season",
        "to be hero Season 10",
        "to be hero S10",
        "to be hero X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 24,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "156092-256",
    "why": "ONA|wantS10|relNone|multi|refuse:no_match",
    "releaseTitle": "[Vampire] 凸变英雄LEAF / Tu Bian Yingxiong LEAF / To Be Heroine (Chinese Version) (1080p)",
    "target": {
      "titles": [
        "To Be Hero X",
        "To Be Hero",
        "to be hero x",
        "to be hero",
        "to be hero 10th Season",
        "to be hero Season 10",
        "to be hero S10",
        "to be hero X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 24,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21005-257",
    "why": "SPECIAL|wantNone|relNone|single|refuse:wrong_episode",
    "releaseTitle": "[FreakCrSuBuS] Grisaia no Meikyuu - Caprice no Mayu - 00 [1080][Multisub].mkv",
    "target": {
      "titles": [
        "The Labyrinth of Grisaia The Cocoon of Caprice",
        "the labyrinth of grisaia the cocoon of caprice",
        "The Labyrinth of Grisaia: The Cocoon of Caprice 0",
        "the labyrinth of grisaia the cocoon of caprice 0",
        "grisaia s2",
        "grisaia",
        "grisaia 2nd Season",
        "grisaia Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "110178-258",
    "why": "TV_SHORT|wantS2|relS1|multi|accept",
    "releaseTitle": "[EMBER] Isekai Quartet (2019-2020) (Season 1+2) [BDRip] [1080p Dual Audio HEVC 10 bits]",
    "target": {
      "titles": [
        "Isekai Quartet 2",
        "isekai quartet 2",
        "isekai quartet 2nd Season",
        "isekai quartet Season 2",
        "isekai quartet S2",
        "isekai quartet II",
        "Isekai Quartet Vol.2",
        "Isekai Quartet Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "110178-259",
    "why": "TV_SHORT|wantS2|relS2|multi|accept",
    "releaseTitle": "[KH] Isekai Quartet S1+S2 (BD 1920x1080 x264-10bit FLAC) [Dual-Audio]",
    "target": {
      "titles": [
        "Isekai Quartet 2",
        "isekai quartet 2",
        "isekai quartet 2nd Season",
        "isekai quartet Season 2",
        "isekai quartet S2",
        "isekai quartet II",
        "Isekai Quartet Vol.2",
        "Isekai Quartet Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "110178-260",
    "why": "TV_SHORT|wantS2|relNone|multi|accept",
    "releaseTitle": "[千夏字幕组&VCB-Studio] 异世界四重奏 / Isekai Quartet / 異世界かるてっと 10-bit 1080p HEVC BDRip [S1-S2 Fin]",
    "target": {
      "titles": [
        "Isekai Quartet 2",
        "isekai quartet 2",
        "isekai quartet 2nd Season",
        "isekai quartet Season 2",
        "isekai quartet S2",
        "isekai quartet II",
        "Isekai Quartet Vol.2",
        "Isekai Quartet Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "110178-261",
    "why": "TV_SHORT|wantS2|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "[Erai-raws] Isekai Quartet 2nd Season - 02 [1080p].mkv",
    "target": {
      "titles": [
        "Isekai Quartet 2",
        "isekai quartet 2",
        "isekai quartet 2nd Season",
        "isekai quartet Season 2",
        "isekai quartet S2",
        "isekai quartet II",
        "Isekai Quartet Vol.2",
        "Isekai Quartet Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "18139-262",
    "why": "TV_SHORT|wantS1|relS1|multi|accept",
    "releaseTitle": "Tonari no Yokai-san S01E01 Untitled 1080p CR WEB-DL AAC2.0 H 264-VARYG (Tonari no Seki-kun, Multi-Subs)",
    "target": {
      "titles": [
        "Tonari no Seki-kun The Master of Killing",
        "tonari no seki kun the master of killing",
        "Tonari no Seki-kun: The Master of Killing Time",
        "tonari no seki kun the master of killing time",
        "Tonari no Seki-kun",
        "tonari no seki kun",
        "My Neighbor Seki",
        "my neighbor seki"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 21,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101972-263",
    "why": "ONA|wantNone|relS3|multi|accept",
    "releaseTitle": "[SanKyuu] 魔道祖师 | Mo Dao Zu Shi | MDZS S1 + S2 + S3 [BD 1080p AV1 OPUS] [Japanese & Chinese Dub] (Grandmaster of Demonic Cultivation)",
    "target": {
      "titles": [
        "Madou Soshi",
        "madou soshi",
        "The Founder of Demonic Path",
        "the founder of demonic path",
        "Modao Zushi",
        "modao zushi",
        "The Founder of Diabolism",
        "the founder of diabolism"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 15,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101972-264",
    "why": "ONA|wantNone|relS2|multi|refuse:no_match",
    "releaseTitle": "[BDRIP] Grandmaster of Demonic Cultivation S1 + S2 [HFR]",
    "target": {
      "titles": [
        "Madou Soshi",
        "madou soshi",
        "The Founder of Demonic Path",
        "the founder of demonic path",
        "Modao Zushi",
        "modao zushi",
        "The Founder of Diabolism",
        "the founder of diabolism"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 15,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21335-265",
    "why": "MOVIE|wantNone|relS13|single|refuse:wrong_season",
    "releaseTitle": "[df68] One Piece Season 13 - Part 2 [1080p][x264][JPN][SUB]",
    "target": {
      "titles": [
        "op movie 13",
        "ONE PIECE FILM GOLD",
        "one piece film gold",
        "ONE PIECE FILM: GOLD",
        "One Piece Film 13",
        "one piece film 13",
        "One Piece Film Vol.13",
        "One Piece Film Vol. 13"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "112625-266",
    "why": "ONA|wantNone|relNone|multi|refuse:no_match",
    "releaseTitle": "[RH] Saiki Kusuo no Psi Nan - 03 (The Disastrous Life of Saiki K.) [English Dubbed] [1080p] [MP4]",
    "target": {
      "titles": [
        "Saiki K 2",
        "saiki k 2",
        "The Disastrous Life of Saiki K. Reawakened",
        "the disastrous life of saiki k reawakened",
        "The Disastrous Life of Saiki K.: Reawakened",
        "Saiki Kusuo no Ψ-nan Ψ-shidou-hen",
        "saiki kusuo no ψ nan ψ shidou hen",
        "Saiki Kusuo no Ψ-nan: Ψ-shidou-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 6,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112625-267",
    "why": "ONA|wantNone|relS2|multi|accept",
    "releaseTitle": "[DB] Saiki Kusuo no Ψ-nan 2 | The Disastrous Life of Saiki K. 2 [10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Saiki K 2",
        "saiki k 2",
        "The Disastrous Life of Saiki K. Reawakened",
        "the disastrous life of saiki k reawakened",
        "The Disastrous Life of Saiki K.: Reawakened",
        "Saiki Kusuo no Ψ-nan Ψ-shidou-hen",
        "saiki kusuo no ψ nan ψ shidou hen",
        "Saiki Kusuo no Ψ-nan: Ψ-shidou-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 6,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "112625-268",
    "why": "ONA|wantNone|relS3|multi|refuse:no_match",
    "releaseTitle": "[RAI] Saiki Kusuo no Psi-nan - Kanketsu-hen (WEB 1080p x264 E-AC-3) | The Disastrous Life of Saiki K. | Season 3 | Final Arc",
    "target": {
      "titles": [
        "Saiki K 2",
        "saiki k 2",
        "The Disastrous Life of Saiki K. Reawakened",
        "the disastrous life of saiki k reawakened",
        "The Disastrous Life of Saiki K.: Reawakened",
        "Saiki Kusuo no Ψ-nan Ψ-shidou-hen",
        "saiki kusuo no ψ nan ψ shidou hen",
        "Saiki Kusuo no Ψ-nan: Ψ-shidou-hen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 6,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "104580-269",
    "why": "SPECIAL|wantNone|relS2|single|refuse:no_match",
    "releaseTitle": "[Cerberus] Saiki Kusuo no Psi Nan (The Disastrous Life of Saiki K.) S1 + S2 + Special [BD 1080p HEVC 10-bit AAC]",
    "target": {
      "titles": [
        "The Disastrous Life of Saiki K. (TV Special)",
        "the disastrous life of saiki k tv special",
        "saiki s3",
        "saiki",
        "Saiki Kusuo no Ψ-nan Kanketsu-hen",
        "saiki kusuo no ψ nan kanketsu hen",
        "Saiki Kusuo no Ψ-nan: Kanketsu-hen",
        "The Disastrous Life of Saiki K. Season 3"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "104580-270",
    "why": "SPECIAL|wantNone|relS3|single|accept",
    "releaseTitle": "The Disastrous Life of Saiki K. S03 (WEB 1080p AC3) [HaiveMind]",
    "target": {
      "titles": [
        "The Disastrous Life of Saiki K. (TV Special)",
        "the disastrous life of saiki k tv special",
        "saiki s3",
        "saiki",
        "Saiki Kusuo no Ψ-nan Kanketsu-hen",
        "saiki kusuo no ψ nan kanketsu hen",
        "Saiki Kusuo no Ψ-nan: Kanketsu-hen",
        "The Disastrous Life of Saiki K. Season 3"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 3,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10067-271",
    "why": "SPECIAL|wantNone|relS2|single|refuse:wrong_season",
    "releaseTitle": "Angel Beats! (2010) 1-13 + 2 OVA [BD 1080p Hi10P AAC dual-audio ][kuchikirukia]",
    "target": {
      "titles": [
        "Angel Beats! Another Epilogue",
        "angel beats another epilogue",
        "Angel Beats!: Another Epilogue"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "10067-272",
    "why": "SPECIAL|wantNone|relS9|single|refuse:wrong_season",
    "releaseTitle": "[N LogN Fansubs] Angel Beats! 9 [PS3 | X264 | AAC]",
    "target": {
      "titles": [
        "Angel Beats! Another Epilogue",
        "angel beats another epilogue",
        "Angel Beats!: Another Epilogue"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "142455-273",
    "why": "ONA|wantNone|relNone|single|accept",
    "releaseTitle": "[Judas] Bubble (2022) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Movie)",
    "target": {
      "titles": [
        "Bubble",
        "bubble",
        "Burbujas",
        "burbujas"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20159-274",
    "why": "SPECIAL|wantNone|relNone|multi|accept",
    "releaseTitle": "Pokemon Origins Episode 01 English Dubbed 720p WEBRip x264 AAC-CodeDonut",
    "target": {
      "titles": [
        "pm special 4",
        "pm special Vol.4",
        "pm special Vol. 4",
        "pm special Volume 4",
        "Pokemon Origins",
        "pokemon origins",
        "Pocket Monsters THE ORIGIN",
        "pocket monsters the origin"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108522-275",
    "why": "ONA|wantS2|relS1|multi|accept",
    "releaseTitle": "BAKI 2018 S01-S02 1080p NF WEB-DL MULTi AAC2.0 H 264-VARYG (Multi-Audio Multi-Subs)",
    "target": {
      "titles": [
        "baki s4",
        "baki",
        "Baki: The Great Raitai Tournament Saga",
        "baki the great raitai tournament saga",
        "Raitaisai-hen",
        "raitaisai hen",
        "raitaisaihen",
        "raitaisai hen 2nd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108522-276",
    "why": "ONA|wantS2|relS2|multi|accept",
    "releaseTitle": "[-KS-] Baki (2018) - Season 2 - The Great Raitai Tournament Saga [1080p] [Dual Audio] [Netflix]",
    "target": {
      "titles": [
        "baki s4",
        "baki",
        "Baki: The Great Raitai Tournament Saga",
        "baki the great raitai tournament saga",
        "Raitaisai-hen",
        "raitaisai hen",
        "raitaisaihen",
        "raitaisai hen 2nd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108522-277",
    "why": "ONA|wantS2|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Baki (2020) - 01 ~ 13 [1080p][Multiple Subtitle]",
    "target": {
      "titles": [
        "baki s4",
        "baki",
        "Baki: The Great Raitai Tournament Saga",
        "baki the great raitai tournament saga",
        "Raitaisai-hen",
        "raitaisai hen",
        "raitaisaihen",
        "raitaisai hen 2nd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "182205-278",
    "why": "TV|wantS4|relS4|single|accept",
    "releaseTitle": "[Feibanyama] That Time I Got Reincarnated as a Slime S04E01 [IQIYI WebRip 2160p HEVC AAC Multi-Subs] (Tensei Shitara Slime Datta Ken)",
    "target": {
      "titles": [
        "That Time I Got Reincarnated as a Slime (2026)",
        "that time i got reincarnated as a slime 2026",
        "that time i got reincarnated as a slime 2026 4th Season",
        "that time i got reincarnated as a slime 2026 Season 4",
        "that time i got reincarnated as a slime 2026 S4",
        "that time i got reincarnated as a slime 2026 IV",
        "TenSura S4",
        "TenSura"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "182205-279",
    "why": "TV|wantS4|relS4|single|refuse:no_match",
    "releaseTitle": "[SubsPlease] Tensei Shitara Slime Datta Ken S4 - 04 (1080p) [D226971B].mkv",
    "target": {
      "titles": [
        "That Time I Got Reincarnated as a Slime (2026)",
        "that time i got reincarnated as a slime 2026",
        "that time i got reincarnated as a slime 2026 4th Season",
        "that time i got reincarnated as a slime 2026 Season 4",
        "that time i got reincarnated as a slime 2026 S4",
        "that time i got reincarnated as a slime 2026 IV",
        "TenSura S4",
        "TenSura"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "182205-280",
    "why": "TV|wantS4|relS4|single|refuse:wrong_episode",
    "releaseTitle": "[Yameii] That Time I Got Reincarnated as a Slime - S04E04 [English Dub] [CR WEB-DL 1080p H264 AAC] [9A189AF6] (Tensei Shitara Slime Datta Ken Season 4 | S4)",
    "target": {
      "titles": [
        "That Time I Got Reincarnated as a Slime (2026)",
        "that time i got reincarnated as a slime 2026",
        "that time i got reincarnated as a slime 2026 4th Season",
        "that time i got reincarnated as a slime 2026 Season 4",
        "that time i got reincarnated as a slime 2026 S4",
        "that time i got reincarnated as a slime 2026 IV",
        "TenSura S4",
        "TenSura"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "182205-281",
    "why": "TV|wantS4|relS3|single|refuse:wrong_season",
    "releaseTitle": "[Yameii] That Time I Got Reincarnated as a Slime - S00E14 [English Dub] [CR WEB-DL 720p] [21C7321F] (Tensei Shitara Slime Datta Ken Season 3 | S3)",
    "target": {
      "titles": [
        "That Time I Got Reincarnated as a Slime (2026)",
        "that time i got reincarnated as a slime 2026",
        "that time i got reincarnated as a slime 2026 4th Season",
        "that time i got reincarnated as a slime 2026 Season 4",
        "that time i got reincarnated as a slime 2026 S4",
        "that time i got reincarnated as a slime 2026 IV",
        "TenSura S4",
        "TenSura"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "182205-282",
    "why": "TV|wantS4|relS2|single|refuse:wrong_season",
    "releaseTitle": "[HorribleSubs] Tensei Shitara Slime Datta Ken | That Time I Got Reincarnated as a Slime - Complete 01-24 + Recap + 2 OADs [1080p] (Unofficial Batch)",
    "target": {
      "titles": [
        "That Time I Got Reincarnated as a Slime (2026)",
        "that time i got reincarnated as a slime 2026",
        "that time i got reincarnated as a slime 2026 4th Season",
        "that time i got reincarnated as a slime 2026 Season 4",
        "that time i got reincarnated as a slime 2026 S4",
        "that time i got reincarnated as a slime 2026 IV",
        "TenSura S4",
        "TenSura"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 73,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "433-283",
    "why": "MOVIE|wantNone|relS2|single|refuse:wrong_season",
    "releaseTitle": "Sengoku Youko S02E18 Leaping beyond the Clouds 1080p NF WEB-DL AAC2.0 H 264-VARYG (Sengoku Youko: Yonaoshi Kyoudai-hen, Multi-Subs)",
    "target": {
      "titles": [
        "The Place Promised in Our Early Days",
        "the place promised in our early days",
        "kumonomukou",
        "Kumo no Mukou Yakusoku no Basho",
        "kumo no mukou yakusoku no basho",
        "Kumo no Mukou, Yakusoku no Basho",
        "Beyond the Clouds",
        "beyond the clouds"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2004
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "190327-284",
    "why": "ONA|wantNone|relS6|single|refuse:wrong_season",
    "releaseTitle": "[Anime Chap] JoJo's Bizarre Adventure Part 7: Steel Ball Run S06E01 [WEB 1080p] {Corrected Names} Episode 01 [Dual Audio]",
    "target": {
      "titles": [
        "Steel Ball Run JoJo no Kimyou",
        "steel ball run jojo no kimyou",
        "Steel Ball Run: JoJo no Kimyou na Bouken",
        "steel ball run jojo no kimyou na bouken",
        "Steel Ball Run JoJo’s Bizarre Adventure",
        "steel ball run jojo s bizarre adventure",
        "Steel Ball Run: JoJo’s Bizarre Adventure",
        "JoJo no Kimyou na Bouken Steel Ball Run"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "170732-285",
    "why": "ONA|wantS5|relS5|multi|refuse:no_match",
    "releaseTitle": "[SubsPlease] Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka S5 - 01 (1080p) [FBDB99BE].mkv",
    "target": {
      "titles": [
        "DanMachi V",
        "DanMachi",
        "danmachi v",
        "danmachi",
        "danmachi 5th Season",
        "danmachi Season 5",
        "danmachi S5",
        "danmachi V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 15,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21840-286",
    "why": "TV|wantS1|relS6|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Hitori No Shita The Outcast S06E01 1080p CR WEB-DL AAC2.0 H.264 (Yi Ren Zhi Xia, Multi-Subs)",
    "target": {
      "titles": [
        "Hitori no Shita The Outcast",
        "hitori no shita the outcast",
        "Hitori no Shita: The Outcast",
        "Yi Ren Zhi Xia",
        "yi ren zhi xia",
        "Hitori no Shita",
        "hitori no shita",
        "Hitori no Shita - The Outcast"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 12,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "105143-287",
    "why": "MOVIE|wantNone|relS14|single|refuse:no_match",
    "releaseTitle": "One Piece S14E16 Unwavering Justice The Navys Proud Log 1080p CR WEB-DL.AAC2.0 H 264-VARYG (Multi-Subs)",
    "target": {
      "titles": [
        "op movie 14",
        "STAMPEDE",
        "stampede",
        "ONE PIECE STAMPEDE",
        "one piece stampede",
        "One Piece Estampida",
        "one piece estampida",
        "One Piece: Estampida"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "105143-288",
    "why": "MOVIE|wantNone|relS20|single|refuse:no_match",
    "releaseTitle": "[Fullmetal] One Piece Season 20 (Wano Kuni) Vol 01 - 06 [BD][1080p][HEVC 10bits]",
    "target": {
      "titles": [
        "op movie 14",
        "STAMPEDE",
        "stampede",
        "ONE PIECE STAMPEDE",
        "one piece stampede",
        "One Piece Estampida",
        "one piece estampida",
        "One Piece: Estampida"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "105143-289",
    "why": "MOVIE|wantNone|relS16|single|refuse:no_match",
    "releaseTitle": "[df68] One Piece Season 16 (Punk Hazard) - Vol.01-06 [v3][BD][1080p][x264][AC3][SUB]",
    "target": {
      "titles": [
        "op movie 14",
        "STAMPEDE",
        "stampede",
        "ONE PIECE STAMPEDE",
        "one piece stampede",
        "One Piece Estampida",
        "one piece estampida",
        "One Piece: Estampida"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "105143-290",
    "why": "MOVIE|wantNone|relS17|single|refuse:no_match",
    "releaseTitle": "[df68] One Piece Season 17 (Dress Rosa) - Vol.01 [BD][1080p][x264][AC3][SUB]",
    "target": {
      "titles": [
        "op movie 14",
        "STAMPEDE",
        "stampede",
        "ONE PIECE STAMPEDE",
        "one piece stampede",
        "One Piece Estampida",
        "one piece estampida",
        "One Piece: Estampida"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "13357-291",
    "why": "SPECIAL|wantNone|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[adz] High School DxD BorN Special - 06 [BD 1080p FLAC] [ECC966FA].mkv",
    "target": {
      "titles": [
        "High School DxD Specials",
        "high school dxd specials",
        "High School DxD Fantasy Jiggles Unleashed",
        "high school dxd fantasy jiggles unleashed",
        "High School DxD: Fantasy Jiggles Unleashed",
        "Highschool DxD Specials",
        "highschool dxd specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 6,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "13271-292",
    "why": "MOVIE|wantNone|relS6|single|refuse:wrong_season",
    "releaseTitle": "[ZigZag] Hunter X Hunter (2011) S06 [1080p NF WEB-DL] [Multi-Dub] [Multi-Sub]",
    "target": {
      "titles": [
        "Gekijouban Hunter x Hunter Phantom Rouge",
        "gekijouban hunter x hunter phantom rouge",
        "Gekijouban Hunter x Hunter: Phantom Rouge",
        "HUNTER×HUNTER Phantom Rouge",
        "hunter x hunter phantom rouge",
        "HUNTER×HUNTER: Phantom Rouge",
        "Gekijouban Hunter x Hunter Hiiro no Genei",
        "gekijouban hunter x hunter hiiro no genei"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "317-293",
    "why": "MOVIE|wantNone|relS7|single|accept",
    "releaseTitle": "Final Fantasy VII - Advent Children Complete 1080p HDR - FiNAL",
    "target": {
      "titles": [
        "Final Fantasy VII Advent Children",
        "final fantasy vii advent children",
        "final fantasy 7th Season",
        "final fantasy Season 7",
        "final fantasy S7",
        "final fantasy VII",
        "Final Fantasy VII: Advent Children",
        "Final Fantasy 7 Advent Childen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 7,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2005
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "141534-294",
    "why": "SPECIAL|wantNone|relNone|single|refuse:no_match",
    "releaseTitle": "[Lia] Mushoku Tensei - S00E01 - Eris The Goblin Slayer [WEB-DL 1080p AAC]",
    "target": {
      "titles": [
        "mushoku tensei jobless reincarnation cour Part 2",
        "mushoku tensei jobless reincarnation cour Cour 2",
        "mushoku tensei Part 2",
        "mushoku tensei Cour 2",
        "Mushoku Tensei: Jobless Reincarnation Cour 2 - Eris the Goblin Slayer",
        "mushoku tensei jobless reincarnation cour 2 eris the goblin slayer",
        "mushoku tensei jobless reincarnation eris the goblin slayer Part 2",
        "mushoku tensei jobless reincarnation eris the goblin slayer Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 2,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "130183-295",
    "why": "OVA|wantNone|relS8|single|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] My Hero Academia S08E05 1080p NF WEB-DL AAC2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "Boku no Hero Academia Training of the Dead",
        "boku no hero academia training of the dead",
        "Boku no Hero Academia: Training of the Dead",
        "My Hero Academia Training of the Dead",
        "my hero academia training of the dead",
        "My Hero Academia: Training of the Dead"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21000-296",
    "why": "TV_SHORT|wantS2|relNone|multi|refuse:no_match",
    "releaseTitle": "[BlueLobster] Danna ga Nani wo Itteiru ka Wakaranai Ken (01-26) [1080p] (Batch)",
    "target": {
      "titles": [
        "I Can`t Understand What My Husband Is Saying 2nd Thread",
        "i can t understand what my husband is saying 2nd thread",
        "i can t understand what my husband is saying",
        "I Can`t Understand What My Husband Is Saying: 2nd Thread",
        "Dannaken 2",
        "dannaken 2",
        "dannaken 2nd Season",
        "dannaken Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21815-297",
    "why": "OVA|wantS2|relS2|multi|accept",
    "releaseTitle": "[IK] Strike the Blood Season 2 (BD 1080p x264 Hi10P FLAC) | Strike the Blood Second | Strike the Blood II",
    "target": {
      "titles": [
        "Strike the Blood II",
        "Strike the Blood",
        "strike the blood ii",
        "strike the bloodii",
        "strike the blood",
        "strike the blood 2nd Season",
        "strike the blood Season 2",
        "strike the blood S2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 8,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21815-298",
    "why": "OVA|wantS2|relNone|multi|accept",
    "releaseTitle": "[Hatsuyuki-Kaitou]_Strike_the_Blood_II_-_01_[BD_1080p][10bit][FLAC][8787B555].mkv",
    "target": {
      "titles": [
        "Strike the Blood II",
        "Strike the Blood",
        "strike the blood ii",
        "strike the bloodii",
        "strike the blood",
        "strike the blood 2nd Season",
        "strike the blood Season 2",
        "strike the blood S2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 8,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21710-299",
    "why": "TV|wantS5|relS5|multi|accept",
    "releaseTitle": "[Yameii] Natsume's Book of Friends - S05E01 [English Dub] [CR WEB-DL 1080p] [A713F322] (Natsume Yuujinchou Go)",
    "target": {
      "titles": [
        "Natsume Yujin-cho Go",
        "natsume yujin cho go",
        "natsume yujin cho go 5th Season",
        "natsume yujin cho go Season 5",
        "natsume yujin cho go S5",
        "natsume yujin cho go V",
        "Natsume Yuujinchou Go",
        "natsume yuujinchou go"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 55,
      "format": "TV",
      "latestAired": 11,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "97983-300",
    "why": "TV|wantS6|relS1|multi|refuse:no_match",
    "releaseTitle": "Natsume Yujin-cho 5 S01E01 Unchanging Form 1080p CR WEB-DL AAC2.0 H 264 DUAL-VARYG (Natsume Yuujinchou Roku, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Natsume Yujin-cho Roku",
        "natsume yujin cho roku",
        "natsume yujin cho roku 6th Season",
        "natsume yujin cho roku Season 6",
        "natsume yujin cho roku S6",
        "natsume yujin cho roku VI",
        "nyc s6",
        "nyc"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 68,
      "format": "TV",
      "latestAired": 11,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "1564-301",
    "why": "TV|wantS6|relNone|multi|refuse:no_match",
    "releaseTitle": "[F-R] Pokemon Battle Frontier (ENGLISH DUB ONLY)",
    "target": {
      "titles": [
        "Pokémon the Series Ruby and Sapphire",
        "pokemon the series ruby and sapphire",
        "pokemon the series",
        "Pokémon the Series: Ruby and Sapphire",
        "Pocket Monsters Advanced Generation",
        "pocket monsters advanced generation",
        "pocket monsters advanced generation 6th Season",
        "pocket monsters advanced generation Season 6"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 280,
      "format": "TV",
      "latestAired": 192,
      "year": 2002
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "122349-302",
    "why": "ONA|wantNone|relS6|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "Survival Kunren",
        "survival kunren",
        "BNHA: Ikinokore! Kesshi no Survival Kunren",
        "bnha ikinokore kesshi no survival kunren",
        "Boku no Hero Academia Ikinokore! Kesshi no Survival",
        "boku no hero academia ikinokore kesshi no survival",
        "Boku no Hero Academia: Ikinokore! Kesshi no Survival Kunren",
        "boku no hero academia ikinokore kesshi no survival kunren"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 2,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20767-303",
    "why": "OVA|wantNone|relS2|single|refuse:wrong_episode",
    "releaseTitle": "[Scales] DATE A LIVE II - 11 [7EA95DD9].mp4",
    "target": {
      "titles": [
        "dal ova",
        "Date A Live II Kurumi Star Festival",
        "date a live ii kurumi star festival",
        "date a liveii kurumi star festival",
        "date a live",
        "Date A Live II: Kurumi Star Festival",
        "Date A Live II Episode 11",
        "date a live ii episode 11"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "19315-304",
    "why": "TV_SHORT|wantS1|relNone|multi|accept",
    "releaseTitle": "[RAW-Hereos] Pupa - 01 [CR 720p x264 AAC][76C614DF].mkv",
    "target": {
      "titles": [
        "Pupa",
        "pupa"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19291-305",
    "why": "TV|wantS16|relS16|multi|accept",
    "releaseTitle": "Pokemon [STAGIONE 16 COMPLETA][720p x264 - Ita Jap AAC] - Gianplasma97",
    "target": {
      "titles": [
        "pm s9",
        "pm",
        "Pokémon the Series: XY",
        "pokemon the series xy",
        "Pocket Monsters XY",
        "pocket monsters xy",
        "pocket monsters xy 16th Season",
        "pocket monsters xy Season 16"
      ],
      "nextEpisode": 1,
      "seasonHint": 16,
      "absoluteEpisode": 805,
      "format": "TV",
      "latestAired": 93,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19291-306",
    "why": "TV|wantS16|relNone|multi|accept",
    "releaseTitle": "Pocket Monsters (Pokemon) XY [10bit TV 720p]",
    "target": {
      "titles": [
        "pm s9",
        "pm",
        "Pokémon the Series: XY",
        "pokemon the series xy",
        "Pocket Monsters XY",
        "pocket monsters xy",
        "pocket monsters xy 16th Season",
        "pocket monsters xy Season 16"
      ],
      "nextEpisode": 1,
      "seasonHint": 16,
      "absoluteEpisode": 805,
      "format": "TV",
      "latestAired": 93,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101231-307",
    "why": "MOVIE|wantNone|relNone|multi|accept",
    "releaseTitle": "[Kitsune] Flavors of Youth (2018) (NF WEB-DL 1080p DV HEVC 10-bit EAC-3) [Dual Audio] | Shikioriori",
    "target": {
      "titles": [
        "Flavors of Youth",
        "flavors of youth",
        "Shikioriori",
        "shikioriori",
        "Si Shi Qing Chun",
        "si shi qing chun",
        "Shiki Oriori O Sabor da",
        "shiki oriori o sabor da"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 3,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "87486-308",
    "why": "OVA|wantNone|relS6|single|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "Boku no Hero Academia Sukue! Kyuujo Kunren!",
        "boku no hero academia sukue kyuujo kunren",
        "Boku no Hero Academia: Sukue! Kyuujo Kunren!",
        "Boku no Hero Academia Jump Festa 2016",
        "boku no hero academia jump festa 2016",
        "Boku no Hero Academia: Jump Festa 2016 Special",
        "boku no hero academia jump festa 2016 special",
        "My Hero Academia Rescue! Rescue Training"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "87486-309",
    "why": "OVA|wantNone|relS5|single|refuse:no_match",
    "releaseTitle": "[Usagi] My Hero Academia S00E13-14 (CR WEB-DL 1080p x264 AAC) [Dual Audio] | My Hero Academia Season 5 OVA | Boku no Hero Academia 5 (ONA)",
    "target": {
      "titles": [
        "Boku no Hero Academia Sukue! Kyuujo Kunren!",
        "boku no hero academia sukue kyuujo kunren",
        "Boku no Hero Academia: Sukue! Kyuujo Kunren!",
        "Boku no Hero Academia Jump Festa 2016",
        "boku no hero academia jump festa 2016",
        "Boku no Hero Academia: Jump Festa 2016 Special",
        "boku no hero academia jump festa 2016 special",
        "My Hero Academia Rescue! Rescue Training"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "87486-310",
    "why": "OVA|wantNone|relS6|single|refuse:no_match",
    "releaseTitle": "[LostYears] My Hero Academia - S00E15 v2 - U.A. Heroes Battle (WEB 1080p x264 AAC) [Dual-Audio] | Boku no Hero Academia: UA Heroes Battle S06 OVA",
    "target": {
      "titles": [
        "Boku no Hero Academia Sukue! Kyuujo Kunren!",
        "boku no hero academia sukue kyuujo kunren",
        "Boku no Hero Academia: Sukue! Kyuujo Kunren!",
        "Boku no Hero Academia Jump Festa 2016",
        "boku no hero academia jump festa 2016",
        "Boku no Hero Academia: Jump Festa 2016 Special",
        "boku no hero academia jump festa 2016 special",
        "My Hero Academia Rescue! Rescue Training"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "87486-311",
    "why": "OVA|wantNone|relS6|single|accept",
    "releaseTitle": "My Hero Academia - S06EOVA - U.A. Heroes Battle [English Dub][1080p][CR] (Boku no Hero Academia - Season 6 OVA)",
    "target": {
      "titles": [
        "Boku no Hero Academia Sukue! Kyuujo Kunren!",
        "boku no hero academia sukue kyuujo kunren",
        "Boku no Hero Academia: Sukue! Kyuujo Kunren!",
        "Boku no Hero Academia Jump Festa 2016",
        "boku no hero academia jump festa 2016",
        "Boku no Hero Academia: Jump Festa 2016 Special",
        "boku no hero academia jump festa 2016 special",
        "My Hero Academia Rescue! Rescue Training"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "87486-312",
    "why": "OVA|wantNone|relS4|single|refuse:no_match",
    "releaseTitle": "[EMBER] My Hero Academia S04 OVA (01-02) [1080p] [Dual Audio HEVC WEBRip] (Boku no Hero Academia)",
    "target": {
      "titles": [
        "Boku no Hero Academia Sukue! Kyuujo Kunren!",
        "boku no hero academia sukue kyuujo kunren",
        "Boku no Hero Academia: Sukue! Kyuujo Kunren!",
        "Boku no Hero Academia Jump Festa 2016",
        "boku no hero academia jump festa 2016",
        "Boku no Hero Academia: Jump Festa 2016 Special",
        "boku no hero academia jump festa 2016 special",
        "My Hero Academia Rescue! Rescue Training"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "87486-313",
    "why": "OVA|wantNone|relS8|single|refuse:no_match",
    "releaseTitle": "[ToonsHub] My Hero Academia S08E05 1080p NF WEB-DL AAC2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "Boku no Hero Academia Sukue! Kyuujo Kunren!",
        "boku no hero academia sukue kyuujo kunren",
        "Boku no Hero Academia: Sukue! Kyuujo Kunren!",
        "Boku no Hero Academia Jump Festa 2016",
        "boku no hero academia jump festa 2016",
        "Boku no Hero Academia: Jump Festa 2016 Special",
        "boku no hero academia jump festa 2016 special",
        "My Hero Academia Rescue! Rescue Training"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "126357-314",
    "why": "ONA|wantS2|relS2|multi|accept",
    "releaseTitle": "[Yameii] Xian Wang de Richang Shenghuo S2 - 01 | The Daily Life of the Immortal King S2 [English Dub] [Funi WEB-DL 1080p] [9934A754]",
    "target": {
      "titles": [
        "The Daily Life of the Immortal King (2021)",
        "the daily life of the immortal king 2021",
        "the daily life of the immortal king 2021 2nd Season",
        "the daily life of the immortal king 2021 Season 2",
        "the daily life of the immortal king 2021 S2",
        "the daily life of the immortal king 2021 II",
        "Xian Wang De Richang Shenghuo 2",
        "xian wang de richang shenghuo 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21660-315",
    "why": "OVA|wantNone|relS5|single|refuse:wrong_season",
    "releaseTitle": "[Erai-raws] Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka: Familia Myth V - 15 [1080p CR WEB-DL AVC EAC3][MultiSub][010AF067]",
    "target": {
      "titles": [
        "danmachi ova",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? Is It Wrong to",
        "is it wrong to try to pick up girls in a dungeon is it wrong to",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?: Is It Wrong to Expect a Hot Spring in a Dungeon?",
        "is it wrong to try to pick up girls in a dungeon is it wrong to expect a hot spring in a dungeon",
        "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka Dungeon ni Onsen wo",
        "dungeon ni deai wo motomeru no wa machigatteiru darou ka dungeon ni onsen wo",
        "dungeon ni deai o motomeru no wa machigatteiru darou ka dungeon ni onsen o"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21660-316",
    "why": "OVA|wantNone|relS5|single|refuse:no_match",
    "releaseTitle": "[Raze] Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka S5 - 01 x265 10bit 1080p 143.8561fps.mkv",
    "target": {
      "titles": [
        "danmachi ova",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? Is It Wrong to",
        "is it wrong to try to pick up girls in a dungeon is it wrong to",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?: Is It Wrong to Expect a Hot Spring in a Dungeon?",
        "is it wrong to try to pick up girls in a dungeon is it wrong to expect a hot spring in a dungeon",
        "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka Dungeon ni Onsen wo",
        "dungeon ni deai wo motomeru no wa machigatteiru darou ka dungeon ni onsen wo",
        "dungeon ni deai o motomeru no wa machigatteiru darou ka dungeon ni onsen o"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21660-317",
    "why": "OVA|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "[神楽坂 まひろ]  Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka S4 - 01-22 (2160p)",
    "target": {
      "titles": [
        "danmachi ova",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? Is It Wrong to",
        "is it wrong to try to pick up girls in a dungeon is it wrong to",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?: Is It Wrong to Expect a Hot Spring in a Dungeon?",
        "is it wrong to try to pick up girls in a dungeon is it wrong to expect a hot spring in a dungeon",
        "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka Dungeon ni Onsen wo",
        "dungeon ni deai wo motomeru no wa machigatteiru darou ka dungeon ni onsen wo",
        "dungeon ni deai o motomeru no wa machigatteiru darou ka dungeon ni onsen o"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21660-318",
    "why": "OVA|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "[Anime Time] Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka (Season 04) - 01 [1080p][HEVC 10bit x265][AAC][Eng Sub] [Weekly] Danmachi S4",
    "target": {
      "titles": [
        "danmachi ova",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? Is It Wrong to",
        "is it wrong to try to pick up girls in a dungeon is it wrong to",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?: Is It Wrong to Expect a Hot Spring in a Dungeon?",
        "is it wrong to try to pick up girls in a dungeon is it wrong to expect a hot spring in a dungeon",
        "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka Dungeon ni Onsen wo",
        "dungeon ni deai wo motomeru no wa machigatteiru darou ka dungeon ni onsen wo",
        "dungeon ni deai o motomeru no wa machigatteiru darou ka dungeon ni onsen o"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "138-319",
    "why": "OVA|wantS2|relNone|multi|refuse:no_match",
    "releaseTitle": "[KiwiFed] Hunter x Hunter - Yorknew (1999-2003)",
    "target": {
      "titles": [
        "HxH GI",
        "hxh gi",
        "hxh gi 2nd Season",
        "hxh gi Season 2",
        "hxh gi S2",
        "hxh gi II",
        "HUNTER×HUNTER Greed Island",
        "hunter x hunter greed island"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 8,
      "year": 2003
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20839-320",
    "why": "TV|wantS1|relS1|multi|accept",
    "releaseTitle": "Triage X [Season 1+OVA][UNCEN][BD 1080p HEVC ][EngSubs][Complete Series] (Batch)",
    "target": {
      "titles": [
        "Triage X",
        "triage x"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 10,
      "year": 2015,
      "mappedSeason": 1,
      "rawSearchTitles": [
        "Triage X"
      ]
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98702-321",
    "why": "OVA|wantNone|relS4|multi|refuse:wrong_season",
    "releaseTitle": "[REISEN] Shokugeki no Souma Ni no Sara OAD 2 / OVA 4 [576P]",
    "target": {
      "titles": [
        "Shokugeki no Souma: Ni no Sara OVA",
        "shokugeki no souma ni no sara ova",
        "Food Wars! The Second Plate OVA",
        "food wars the second plate ova",
        "Food Wars! The Second Plate A Fateful Encounter",
        "food wars the second plate a fateful encounter",
        "Food Wars! The Second Plate: A Fateful Encounter Under the Autumn Moon",
        "food wars the second plate a fateful encounter under the autumn moon"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "136484-322",
    "why": "ONA|wantS2|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[poop] Link Click (Shiguang Dailiren) – S01E01 [WEB 1920x800]",
    "target": {
      "titles": [
        "Link Click Season 2",
        "Link Click",
        "link click season 2",
        "link click",
        "link click 2nd Season",
        "link click Season 2",
        "link click S2",
        "link click II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21046-323",
    "why": "TV_SHORT|wantS2|relS2|multi|refuse:no_match",
    "releaseTitle": "Diabolik.Lovers.S02E01.480p.x264-mSD",
    "target": {
      "titles": [
        "Diabolik Lovers More Blood",
        "diabolik lovers more blood",
        "diabolik lovers more blood 2nd Season",
        "diabolik lovers more blood Season 2",
        "diabolik lovers more blood S2",
        "diabolik lovers more blood II",
        "diabolik lovers more 2nd Season",
        "diabolik lovers more Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "138056-324",
    "why": "ONA|wantS2|relNone|multi|refuse:no_match",
    "releaseTitle": "Shuumatsu no Valkyrie *2021-* [S01-S02] [1080p.WEB-DL.H264-FT][ENG-Dubbing PL][Alusia]",
    "target": {
      "titles": [
        "Record of Ragnarok II",
        "Record of Ragnarok",
        "record of ragnarok ii",
        "record of ragnarokii",
        "record of ragnarok",
        "record of ragnarok 2nd Season",
        "record of ragnarok Season 2",
        "record of ragnarok S2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "9982-325",
    "why": "OVA|wantNone|relS8|multi|refuse:wrong_season",
    "releaseTitle": "[UrbanTbc] Fairy Tail OAD 8 [EngSub]",
    "target": {
      "titles": [
        "ft ova",
        "Fairy Tail OVA",
        "fairy tail ova",
        "FAIRY TAIL OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 5,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "9982-326",
    "why": "OVA|wantNone|relS5|multi|refuse:wrong_season",
    "releaseTitle": "Fairy Tail - OAD 5 (2013)",
    "target": {
      "titles": [
        "ft ova",
        "Fairy Tail OVA",
        "fairy tail ova",
        "FAIRY TAIL OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 5,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "97645-327",
    "why": "TV|wantS2|relS10|multi|accept",
    "releaseTitle": "[Exiled-Destiny] Tales of Zestiria the X [Dual Audio]",
    "target": {
      "titles": [
        "Tales of Zestiria the X (2017)",
        "Tales of Zestiria the (2017)",
        "tales of zestiria the x 2017",
        "tales of zestiria the 2017",
        "tales of zestiria the 2017 2nd Season",
        "tales of zestiria the 2017 Season 2",
        "tales of zestiria the 2017 S2",
        "tales of zestiria the 2017 II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21356-328",
    "why": "TV|wantS17|relNone|multi|accept",
    "releaseTitle": "Pokémon (1997-2023) [S01 S17-S26] [1080p] [WEB-DL] [H.264] [Dubbing PL] [kzs]",
    "target": {
      "titles": [
        "pm s11",
        "pm",
        "Pokémon the Series: XYZ",
        "pokemon the series xyz",
        "Pocket Monsters XY&Z",
        "pocket monsters xy and z",
        "pocket monsters xy and z 17th Season",
        "pocket monsters xy and z Season 17"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 897,
      "format": "TV",
      "latestAired": 47,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1462-329",
    "why": "MOVIE|wantNone|relS1|multi|refuse:no_match (MHA recap is not Memories film)",
    "releaseTitle": "[EMBER] Boku no Hero Academia: Memories S01E01 [1080p] [HEVC WEBRip]",
    "target": {
      "titles": [
        "Memories",
        "memories",
        "Kanojo no Omoide",
        "kanojo no omoide",
        "Saishuu-heiki",
        "saishuu heiki",
        "saishuuheiki",
        "Taihou no Machi"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "MOVIE",
      "latestAired": 3,
      "year": 1995
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "264-330",
    "why": "SPECIAL|wantNone|relNone|single|accept",
    "releaseTitle": "[Erai-raws] Hajime no Ippo - 01 ~ 76 [720p NF WEB-DL AVC AAC][MultiSub] [BATCH]",
    "target": {
      "titles": [
        "hni special",
        "Fighting Spirit Champion Road",
        "fighting spirit champion road",
        "Fighting Spirit: Champion Road",
        "Hajime no Ippo The Fighting! Champion",
        "hajime no ippo the fighting champion",
        "Hajime no Ippo: The Fighting! - Champion Road",
        "hajime no ippo the fighting champion road"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2003
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139-331",
    "why": "OVA|wantS3|relNone|multi|accept",
    "releaseTitle": "[WIP] Hunter x Hunter Greed Island Final - OVA",
    "target": {
      "titles": [
        "HxH OVA 3",
        "hxh ova 3",
        "hxh ova 3rd Season",
        "hxh ova Season 3",
        "hxh ova S3",
        "hxh ova III",
        "HUNTER×HUNTER Greed Island Final",
        "hunter x hunter greed island final"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 14,
      "year": 2004
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139-332",
    "why": "OVA|wantS3|relNone|multi|refuse:no_match",
    "releaseTitle": "Hunter X Hunter Dublado Pt-br Completo + OVAs [01-92]",
    "target": {
      "titles": [
        "HxH OVA 3",
        "hxh ova 3",
        "hxh ova 3rd Season",
        "hxh ova Season 3",
        "hxh ova S3",
        "hxh ova III",
        "HUNTER×HUNTER Greed Island Final",
        "hunter x hunter greed island final"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 14,
      "year": 2004
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "142877-333",
    "why": "TV|wantS1|relS10|multi|refuse:shared_relation_alias",
    "releaseTitle": "[IFA1] Samurai X - Rurouni Kenshin [Complete] [Triple Audio] (Animax Dubbed)",
    "target": {
      "titles": [
        "Rurouni Kenshin (2023)",
        "rurouni kenshin 2023",
        "kenshin s2",
        "kenshin",
        "Rurouni Kenshin Meiji Kenkaku Romantan",
        "rurouni kenshin meiji kenkaku romantan",
        "Rurouni Kenshin: Meiji Kenkaku Romantan (2023)",
        "rurouni kenshin meiji kenkaku romantan 2023"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 24,
      "year": 2023,
      "relatedTitles": [
        {
          "id": 45,
          "relationType": "ALTERNATIVE",
          "format": "TV",
          "episodes": 94,
          "year": 1996,
          "titles": [
            "Rurouni Kenshin: Meiji Kenkaku Romantan",
            "Rurouni Kenshin",
            "Samurai X",
            "Rurouni Kenshin: Meiji Swordsman Romantic Story",
            "ซามูไรพเนจร",
            "Kenshin - Samurai vagabondo",
            "Lãng khách Kenshin",
            "רורואוני קנשין"
          ]
        },
        {
          "id": 169447,
          "relationType": "OTHER",
          "format": "MUSIC",
          "episodes": 1,
          "year": 2023,
          "titles": [
            "Hiten"
          ]
        },
        {
          "id": 171637,
          "relationType": "SEQUEL",
          "format": "TV",
          "episodes": 23,
          "year": 2024,
          "titles": [
            "Rurouni Kenshin: Meiji Kenkaku Romantan - Kyoto Douran",
            "Rurouni Kenshin -Kyoto Disturbance-"
          ]
        }
      ]
    },
    "expect": "refuse",
    "expectReason": "shared_relation_alias"
  },
  {
    "id": "99200-334",
    "why": "ONA|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[OZi Works] Quanzhi Fashi (Full-Time Magister) Season 03 [WeTV Web Rips][1080p][ENG SUB]",
    "target": {
      "titles": [
        "Versatile Mage",
        "versatile mage",
        "Quanzhi Fashi",
        "quanzhi fashi",
        "Full-Time Magister",
        "full time magister",
        "qzfs",
        "Quan Zhi Fa Shi"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 12,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "99200-335",
    "why": "ONA|wantNone|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Full-Time Magister S07E01 1080p CR WEB-DL AAC2.0 H.264 (Quanzhi Fashi, Multi-Subs)",
    "target": {
      "titles": [
        "Versatile Mage",
        "versatile mage",
        "Quanzhi Fashi",
        "quanzhi fashi",
        "Full-Time Magister",
        "full time magister",
        "qzfs",
        "Quan Zhi Fa Shi"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 12,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20845-336",
    "why": "TV|wantS3|relS4|multi|accept",
    "releaseTitle": "[NS-HAV1E] Fate/kaleid liner Prisma☆Illya S1 - S4 + OVA + SP [BD 1080p][AV1][OPUS]",
    "target": {
      "titles": [
        "Fate/Kaleid Liner Prisma Illya 2wei Herz!",
        "fate kaleid liner prisma illya 2wei herz",
        "Fate/kaleid liner Prisma☆Illya Zwei Herz!",
        "fate kaleid liner prisma illya zwei herz",
        "Fate/kaleid liner Prisma☆Illya 2wei Herz!",
        "Fate/kaleid liner Prisma☆Illya 2wei! Herz!"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 23,
      "format": "TV",
      "latestAired": 10,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "666-337",
    "why": "OVA|wantNone|relS6|multi|refuse:wrong_season",
    "releaseTitle": "[Judas] JoJo no Kimyou na Bouken (JoJo's Bizarre Adventure) - S06E01 [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Weekly)",
    "target": {
      "titles": [
        "JoJo no Kimiyona Boken",
        "jojo no kimiyona boken",
        "JoJo`s Bizarre Adventure",
        "jojo s bizarre adventure",
        "JoJo no Kimyou na Bouken",
        "jojo no kimyou na bouken",
        "JoJo's Bizarre Adventure OVA 1",
        "jojo s bizarre adventure ova 1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 1993
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "108945-338",
    "why": "OVA|wantS2|relS1|multi|accept",
    "releaseTitle": "[Sokudo] One Punch Man S01+S02+OVA [1080p BD AV1][dual audio]",
    "target": {
      "titles": [
        "One Punch Man 2 OVA",
        "one punch man 2 ova",
        "one punch man 2 ova 2nd Season",
        "one punch man 2 ova Season 2",
        "one punch man 2 ova S2",
        "one punch man 2 ova II",
        "One Punch Man 2nd Season OVA",
        "One Punch Man S2 OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "105893-339",
    "why": "OVA|wantNone|relS6|multi|accept",
    "releaseTitle": "[Sokudo] Boku no Hero Academia v2 [S1-S7+Movie 1-4 1080p BD AV1 Dual Audio]+[OVA 1080p BD/WEB AV1] | My Hero Academia S2 S3 S4 S5 S6",
    "target": {
      "titles": [
        "My Hero Academia the Movie Two Heroes Specials",
        "my hero academia the movie two heroes specials",
        "My Hero Academia the Movie: Two Heroes Specials",
        "Boku no Hero Academia THE MOVIE Futari no Hero",
        "boku no hero academia the movie futari no hero",
        "Boku no Hero Academia THE MOVIE: Futari no Hero Specials",
        "boku no hero academia the movie futari no hero specials",
        "All Might Rising The Animation"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "107912-340",
    "why": "ONA|wantNone|relS5|multi|refuse:wrong_season",
    "releaseTitle": "Scissor Seven S05 REPACK 1080p NF WEB-DL DUAL AAC2.0 H 264-VARYG (Cike Wu Liuqi, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Scissor Seven",
        "scissor seven",
        "Cike Wu Liuqi",
        "cike wu liuqi",
        "Assassin Seven",
        "assassin seven",
        "Killer Seven",
        "killer seven"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 10,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "107912-341",
    "why": "ONA|wantNone|relS4|multi|refuse:wrong_season",
    "releaseTitle": "Scissor.Seven.S04.1080p.NF.WEB-DL.AAC2.0.x264-GST [Multi-Dub][Multi-Subs] (Cike Wu Liuqi, Anying Suming)",
    "target": {
      "titles": [
        "Scissor Seven",
        "scissor seven",
        "Cike Wu Liuqi",
        "cike wu liuqi",
        "Assassin Seven",
        "assassin seven",
        "Killer Seven",
        "killer seven"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 10,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "9366-342",
    "why": "SPECIAL|wantNone|relS1|single|refuse:no_match",
    "releaseTitle": "Maid-sama! S01 - VOSTFR BD 1080p x264 AAC v2 -Fuceo",
    "target": {
      "titles": [
        "Kaichou wa Maid-sama! Omake dayo!",
        "kaichou wa maid sama omake dayo",
        "Kaichou wa Maid-sama!: Omake dayo!",
        "Maid-Sama! It's an extra!",
        "maid sama it s an extra",
        "Kaicho wa Maid-sama! Special",
        "kaicho wa maid sama special",
        "Kaichou wa Meido Sama Special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "166-343",
    "why": "TV|wantS1|relS7|multi|accept",
    "releaseTitle": "[bonkai77] Samurai 7 [1080p] [DUAL-AUDIO] [x265] [HEVC] [AAC] [10bit]",
    "target": {
      "titles": [
        "Samurai Seven",
        "samurai seven",
        "Samurai7",
        "samurai7",
        "Samurai 7",
        "samurai 7",
        "Siedmiu samurajów",
        "siedmiu samurajow"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 26,
      "year": 2004
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10119-344",
    "why": "OVA|wantNone|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Femme] Seitokai Yakuindomo OVA - 3, 6, 7 [BD 720p Hi444PP AAC]",
    "target": {
      "titles": [
        "Seitokai Yakuindomo OVA",
        "seitokai yakuindomo ova",
        "Seitokai Yakuindomo (2011)",
        "seitokai yakuindomo 2011",
        "Seitokai Yakuindomo (2012)",
        "seitokai yakuindomo 2012"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 8,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "120150-345",
    "why": "TV_SHORT|wantS1|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[Yameii] Bungo Stray Dogs WAN! - S02E01 [English Dub] [CR WEB-DL 1080p H264 AAC] [7F305063] (Bungo Stray Dogs WAN! 2 | Season 2 | S2)",
    "target": {
      "titles": [
        "bsd wan",
        "Bungou Stray Dogs Wan!",
        "bungou stray dogs wan",
        "Bungo Stray Dogs WAN!",
        "bungo stray dogs wan"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "97634-346",
    "why": "TV|wantS18|relNone|multi|accept",
    "releaseTitle": "Pokémon (1997-2023) [S01 S17-S26] [1080p] [WEB-DL] [H.264] [Dubbing PL] [kzs]",
    "target": {
      "titles": [
        "pm s12",
        "pm",
        "Pokémon the Series Sun & Moon",
        "pokemon the series sun and moon",
        "pokemon the series",
        "Pokémon the Series: Sun & Moon",
        "Pocket Monsters Sun & Moon",
        "pocket monsters sun and moon"
      ],
      "nextEpisode": 1,
      "seasonHint": 18,
      "absoluteEpisode": 944,
      "format": "TV",
      "latestAired": 146,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "97634-347",
    "why": "TV|wantS18|relNone|multi|accept",
    "releaseTitle": "Pokemon the Series XY - 01 - Kalos, Where Dreams and Adventures Begin! [720p] [C-W]",
    "target": {
      "titles": [
        "pm s12",
        "pm",
        "Pokémon the Series Sun & Moon",
        "pokemon the series sun and moon",
        "pokemon the series",
        "Pokémon the Series: Sun & Moon",
        "Pocket Monsters Sun & Moon",
        "pocket monsters sun and moon"
      ],
      "nextEpisode": 1,
      "seasonHint": 18,
      "absoluteEpisode": 944,
      "format": "TV",
      "latestAired": 146,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "102436-348",
    "why": "OVA|wantS3|relS3|multi|accept",
    "releaseTitle": "[silly] Strike the Blood III (BD 1080p HEVC Opus)",
    "target": {
      "titles": [
        "Strike the Blood III",
        "Strike the Blood",
        "strike the blood iii",
        "strike the blood",
        "strike the blood 3rd Season",
        "strike the blood Season 3",
        "strike the blood S3",
        "strike the blood III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "102997-349",
    "why": "ONA|wantS2|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "The.King's.Avatar.S02.1080p.AMZN.WEB-DL.DDP2.0.H.264-FlowerPower | Quanzhi Gaoshou 2",
    "target": {
      "titles": [
        "The King`s Avatar 2",
        "the king s avatar 2",
        "the king s avatar 2nd Season",
        "the king s avatar Season 2",
        "the king s avatar S2",
        "the king s avatar II",
        "The King`s Avatar Vol.2",
        "The King`s Avatar Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "21629-350",
    "why": "ONA|wantNone|relNone|single|accept",
    "releaseTitle": "[Crunchyroll Rips] Noblesse : Awakening (OAV) [Eng Sub] 720p",
    "target": {
      "titles": [
        "NOBLESSE:Awakening",
        "noblesse awakening",
        "noblesseawakening",
        "Noblesse Awakening",
        "Noblesse: Awakening"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21629-351",
    "why": "ONA|wantNone|relNone|single|refuse:wrong_episode",
    "releaseTitle": "Noblesse - Awakening - 00 [480p]",
    "target": {
      "titles": [
        "NOBLESSE:Awakening",
        "noblesse awakening",
        "noblesseawakening",
        "Noblesse Awakening",
        "Noblesse: Awakening"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "141852-352",
    "why": "ONA|wantS3|relS1|multi|accept",
    "releaseTitle": "[Anime Time] The Daily Life Of The Immortal King (S01+S02+S03) [Dual Audio] [1080p][HEVC 10bit x265][AAC][Eng Sub] [Batch] (Xian Wang de Richang Shenghuo)",
    "target": {
      "titles": [
        "The Daily Life of the Immortal King Season 3",
        "The Daily Life of the Immortal King",
        "the daily life of the immortal king season 3",
        "the daily life of the immortal king",
        "the daily life of the immortal king 3rd Season",
        "the daily life of the immortal king Season 3",
        "the daily life of the immortal king S3",
        "the daily life of the immortal king III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "141852-353",
    "why": "ONA|wantS3|relS3|multi|refuse:no_match",
    "releaseTitle": "[CW] Xian Wang de Richang Shenghuo 3 - The Daily Life of the Immortal King S03 [Dual Audio][1080p][AAC][AVC]",
    "target": {
      "titles": [
        "The Daily Life of the Immortal King Season 3",
        "The Daily Life of the Immortal King",
        "the daily life of the immortal king season 3",
        "the daily life of the immortal king",
        "the daily life of the immortal king 3rd Season",
        "the daily life of the immortal king Season 3",
        "the daily life of the immortal king S3",
        "the daily life of the immortal king III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "141852-354",
    "why": "ONA|wantS3|relS3|multi|accept",
    "releaseTitle": "[TRC] The Daily Life of the Immortal King - S03 [English Dub] [CR WEB-RIP 1080p HEVC-10 AAC]",
    "target": {
      "titles": [
        "The Daily Life of the Immortal King Season 3",
        "The Daily Life of the Immortal King",
        "the daily life of the immortal king season 3",
        "the daily life of the immortal king",
        "the daily life of the immortal king 3rd Season",
        "the daily life of the immortal king Season 3",
        "the daily life of the immortal king S3",
        "the daily life of the immortal king III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6793-355",
    "why": "SPECIAL|wantNone|relS5|single|accept",
    "releaseTitle": "[Sokudo] Kuroshitsuji | Black Butler S1-S5+OVA+Movie BD/WEB v3 [1080p AV1][Dual Audio]",
    "target": {
      "titles": [
        "Kuroshitsuji Sono Shitsuji Kougyou",
        "kuroshitsuji sono shitsuji kougyou",
        "Kuroshitsuji: Sono Shitsuji, Kougyou",
        "Black Butler His Butler Performer",
        "black butler his butler performer",
        "Black Butler: His Butler, Performer",
        "Kuroshitsuji Special",
        "kuroshitsuji special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6793-356",
    "why": "SPECIAL|wantNone|relS4|single|accept",
    "releaseTitle": "[Sokudo] Kuroshitsuji | Black Butler S1-S4+OVA+Movie BD/WEB v2 [1080p AV1][Dual Audio]",
    "target": {
      "titles": [
        "Kuroshitsuji Sono Shitsuji Kougyou",
        "kuroshitsuji sono shitsuji kougyou",
        "Kuroshitsuji: Sono Shitsuji, Kougyou",
        "Black Butler His Butler Performer",
        "black butler his butler performer",
        "Black Butler: His Butler, Performer",
        "Kuroshitsuji Special",
        "kuroshitsuji special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6793-357",
    "why": "SPECIAL|wantNone|relS5|single|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Black Butler S05E13 1080p CR WEB-DL AAC2.0 H.264 (Kuroshitsuji, Multi-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Kuroshitsuji Sono Shitsuji Kougyou",
        "kuroshitsuji sono shitsuji kougyou",
        "Kuroshitsuji: Sono Shitsuji, Kougyou",
        "Black Butler His Butler Performer",
        "black butler his butler performer",
        "Black Butler: His Butler, Performer",
        "Kuroshitsuji Special",
        "kuroshitsuji special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "6793-358",
    "why": "SPECIAL|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "Black Butler S04E02 His Butler in Disguise 1080p CR WEB-DL AAC2.0 H 264 DUAL-VARYG (Kuroshitsuji, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Kuroshitsuji Sono Shitsuji Kougyou",
        "kuroshitsuji sono shitsuji kougyou",
        "Kuroshitsuji: Sono Shitsuji, Kougyou",
        "Black Butler His Butler Performer",
        "black butler his butler performer",
        "Black Butler: His Butler, Performer",
        "Kuroshitsuji Special",
        "kuroshitsuji special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "15751-359",
    "why": "TV_SHORT|wantS1|relS2|multi|refuse:wrong_season",
    "releaseTitle": "Senyu S02 1080p CR WEB-DL AAC2.0 x264-Tsundere-Raws (Multi Subs, Senyuu, Senyu 2, Senyuu S2, Senyu Temporada 2, Senyuu Partie 2, Senyuu 2, Senyuu Teil 2)",
    "target": {
      "titles": [
        "Senyu",
        "senyu",
        "Senyuu.",
        "senyuu",
        "Senyuu",
        "Senyu."
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "112125-360",
    "why": "OVA|wantNone|relS4|single|accept",
    "releaseTitle": "[Sokudo] Is It Wrong to Try to Pick Up Girls in a Dungeon? S1-S4 OVAs Oratoria Arrow v2 [1080p AV1][dual audio]",
    "target": {
      "titles": [
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? II Is It Wrong to",
        "is it wrong to try to pick up girls in a dungeon ii is it wrong to",
        "is it wrong to try to pick up girls in a dungeonii is it wrong to",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon? II",
        "Is It Wrong to Try to Pick Up Girls in a Dungeon?",
        "is it wrong to try to pick up girls in a dungeon ii",
        "is it wrong to try to pick up girls in a dungeonii",
        "is it wrong to try to pick up girls in a dungeon"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "168872-361",
    "why": "ONA|wantS3|relNone|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Kimi ni Todoke - 01 ~ 25 [1080p][HEVC][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "kimitodo 3",
        "kimitodo 3rd Season",
        "kimitodo Season 3",
        "kimitodo S3",
        "kimitodo III",
        "kimitodo Vol.3",
        "kimitodo Vol. 3",
        "kimitodo Volume 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 5,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "104458-362",
    "why": "ONA|wantS2|relS3|multi|refuse:no_match",
    "releaseTitle": "[SanKyuu] 魔道祖师 | Mo Dao Zu Shi | MDZS S1 + S2 + S3 [BD 1080p AV1 OPUS] [Japanese & Chinese Dub] (Grandmaster of Demonic Cultivation)",
    "target": {
      "titles": [
        "Madou Soshi (2019)",
        "madou soshi 2019",
        "madou soshi 2019 2nd Season",
        "madou soshi 2019 Season 2",
        "madou soshi 2019 S2",
        "madou soshi 2019 II",
        "The Master of Diabolism (2019)",
        "the master of diabolism 2019"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 8,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "2131-363",
    "why": "OVA|wantS2|relS2|multi|refuse:no_match",
    "releaseTitle": "[Dollars - Καραmilko Fansubs] Bokusatsu Tenshi Dokuro-chan 2 (Batch Επεισοδίων)",
    "target": {
      "titles": [
        "Bludgeoning Angel Dokuro-chan 2",
        "bludgeoning angel dokuro chan 2",
        "bludgeoning angel dokuro chan 2nd Season",
        "bludgeoning angel dokuro chan Season 2",
        "bludgeoning angel dokuro chan S2",
        "bludgeoning angel dokuro chan II",
        "Bludgeoning Angel Dokuro-chan Vol.2",
        "Bludgeoning Angel Dokuro-chan Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2007
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "194884-364",
    "why": "SPECIAL|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[LostYears] Kaguya-sama Love is War - S03E01 (WEB 1080p x265 10-bit AAC) [Dual Audio] | (Kaguya-sama wa Kokurasetai: Ultra Romantic)",
    "target": {
      "titles": [
        "Kaguya-sama Love Is War",
        "kaguya sama love is war",
        "Kaguya-sama: Love Is War -Stairway to Adulthood-",
        "kaguya sama love is war stairway to adulthood",
        "Kaguya-sama wa Kokurasetai Otona e no Kaidan",
        "kaguya sama wa kokurasetai otona e no kaidan",
        "Kaguya-sama wa Kokurasetai: Otona e no Kaidan",
        "Kaguya-sama: Love Is War - The Grown-Up Staircase"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "9107-365",
    "why": "TV|wantS14|relNone|multi|refuse:no_match",
    "releaseTitle": "[AWI] Pokemon Black & White 01 'In the Shadow of Zekrom!' [KIDSxBS-JxCNHD][10-bit][0E05BFC2].mkv",
    "target": {
      "titles": [
        "pokemon bw",
        "pokemon bw 14th Season",
        "pokemon bw Season 14",
        "pokemon bw S14",
        "Pocket Monsters Best Wishes!",
        "pocket monsters best wishes",
        "pocket monsters best wishes 14th Season",
        "pocket monsters best wishes Season 14"
      ],
      "nextEpisode": 1,
      "seasonHint": 14,
      "absoluteEpisode": 663,
      "format": "TV",
      "latestAired": 84,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "9107-366",
    "why": "TV|wantS14|relNone|multi|accept",
    "releaseTitle": "[P-O] Pocket Monsters Best Wishes 01 [SUB+RAW]",
    "target": {
      "titles": [
        "pokemon bw",
        "pokemon bw 14th Season",
        "pokemon bw Season 14",
        "pokemon bw S14",
        "Pocket Monsters Best Wishes!",
        "pocket monsters best wishes",
        "pocket monsters best wishes 14th Season",
        "pocket monsters best wishes Season 14"
      ],
      "nextEpisode": 1,
      "seasonHint": 14,
      "absoluteEpisode": 663,
      "format": "TV",
      "latestAired": 84,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "166715-367",
    "why": "TV|wantS4|relS5|multi|refuse:no_match",
    "releaseTitle": "[Sokudo] Kuroshitsuji | Black Butler S1-S5+OVA+Movie BD/WEB v3 [1080p AV1][Dual Audio]",
    "target": {
      "titles": [
        "Kuroshitsuji Kishuku Gakkou-hen",
        "kuroshitsuji kishuku gakkou hen",
        "kuroshitsuji kishuku gakkou hen 4th Season",
        "kuroshitsuji kishuku gakkou hen Season 4",
        "kuroshitsuji kishuku gakkou hen S4",
        "kuroshitsuji kishuku gakkou hen IV",
        "Kuroshitsuji - Kishuku Gakkou-hen",
        "Black Butler Public School Arc"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 51,
      "format": "TV",
      "latestAired": 11,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "113917-368",
    "why": "ONA|wantNone|relNone|multi|refuse:wrong_episode",
    "releaseTitle": "[HorribleSubs] PSYCHO-PASS 3 - First Inspector - 03 [1080p].mkv",
    "target": {
      "titles": [
        "pp movie 3",
        "PSYCHO-PASS 3 FIRST INSPECTOR",
        "psycho pass 3 first inspector",
        "PSYCHO-PASS 3rd Season FIRST INSPECTOR",
        "PSYCHO-PASS S3 FIRST INSPECTOR",
        "PSYCHO-PASS III FIRST INSPECTOR",
        "psycho pass 3rd Season first inspector",
        "psycho pass S3 first inspector"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 3,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "207141-369",
    "why": "TV|wantS1|relS1|single|accept",
    "releaseTitle": "[ToonsHub] Chainsmoker Cat S01E01 1080p NF WEB-DL AAC2.0 H.264 (Multi-Subs Uncensored)",
    "target": {
      "titles": [
        "Yani Neko",
        "yani neko",
        "Chainsmoker Cat",
        "chainsmoker cat"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "11077-370",
    "why": "SPECIAL|wantNone|relNone|multi|refuse:no_match",
    "releaseTitle": "[Samir755] Hellsing Ultimate [Dual Audio - Multi Sub] [BD 1080p] [HEVC 10Bits x265]",
    "target": {
      "titles": [
        "HELLSING THE DAWN",
        "hellsing the dawn",
        "HELLSING: THE DAWN",
        "Hellsing The Dawn A supplementary",
        "hellsing the dawn a supplementary",
        "Hellsing: The Dawn: A supplementary of HELLSING",
        "hellsing the dawn a supplementary of hellsing",
        "Hellsing OVA Specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 3,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "11077-371",
    "why": "SPECIAL|wantNone|relS10|multi|refuse:wrong_season",
    "releaseTitle": "HellSing Ultimate OVA X [1080p][Eng]",
    "target": {
      "titles": [
        "HELLSING THE DAWN",
        "hellsing the dawn",
        "HELLSING: THE DAWN",
        "Hellsing The Dawn A supplementary",
        "hellsing the dawn a supplementary",
        "Hellsing: The Dawn: A supplementary of HELLSING",
        "hellsing the dawn a supplementary of hellsing",
        "Hellsing OVA Specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 3,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "11077-372",
    "why": "SPECIAL|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[Yap~nyA] Hellsing Ultimate OVA II [russian hardsub]",
    "target": {
      "titles": [
        "HELLSING THE DAWN",
        "hellsing the dawn",
        "HELLSING: THE DAWN",
        "Hellsing The Dawn A supplementary",
        "hellsing the dawn a supplementary",
        "Hellsing: The Dawn: A supplementary of HELLSING",
        "hellsing the dawn a supplementary of hellsing",
        "Hellsing OVA Specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 3,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21384-373",
    "why": "SPECIAL|wantNone|relS3|single|refuse:wrong_season",
    "releaseTitle": "[Mysteria] WORKING!!! [Season 3] [BD 1080p] (HEVC x265 10-bit Opus)",
    "target": {
      "titles": [
        "Wagnaria!!3 Lord of the Takanashi",
        "wagnaria 3 lord of the takanashi",
        "Wagnaria!!3: Lord of the Takanashi",
        "wagnaria 3rd Season lord of the takanashi",
        "wagnaria S3 lord of the takanashi",
        "wagnaria III lord of the takanashi",
        "WORKING!!! Lord of the Takanashi",
        "working lord of the takanashi"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "1566-374",
    "why": "SPECIAL|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "GHOST in the SHELL (1995-2015) - 4 Movies 2 COMPLETE Series 4 OVAs - 720p DUAL Audio x264",
    "target": {
      "titles": [
        "Ghost in the Shell Stand Alone Complex",
        "ghost in the shell stand alone complex",
        "Ghost in the Shell: Stand Alone Complex - Solid State Society",
        "ghost in the shell stand alone complex solid state society",
        "Koukaku Kidoutai STAND ALONE COMPLEX",
        "koukaku kidoutai stand alone complex",
        "Koukaku Kidoutai: STAND ALONE COMPLEX - Solid State Society",
        "koukaku kidoutai stand alone complex solid state society"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "1566-375",
    "why": "SPECIAL|wantNone|relS1|single|refuse:release_year_mismatch",
    "releaseTitle": "[Judas] Koukaku Kidoutai (2026) (The Ghost in the Shell) - S01E06 [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Weekly)",
    "target": {
      "titles": [
        "Ghost in the Shell Stand Alone Complex",
        "ghost in the shell stand alone complex",
        "Ghost in the Shell: Stand Alone Complex - Solid State Society",
        "ghost in the shell stand alone complex solid state society",
        "Koukaku Kidoutai STAND ALONE COMPLEX",
        "koukaku kidoutai stand alone complex",
        "Koukaku Kidoutai: STAND ALONE COMPLEX - Solid State Society",
        "koukaku kidoutai stand alone complex solid state society"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "release_year_mismatch"
  },
  {
    "id": "112153-376",
    "why": "TV|wantS19|relNone|multi|accept",
    "releaseTitle": "Pokémon (1997-2023) [S01 S17-S26] [1080p] [WEB-DL] [H.264] [Dubbing PL] [kzs]",
    "target": {
      "titles": [
        "pm s13",
        "pm",
        "Pokémon Journeys The Series",
        "pokemon journeys the series",
        "pokemon journeys 19th Season",
        "pokemon journeys Season 19",
        "pokemon journeys S19",
        "Pokémon Journeys: The Series"
      ],
      "nextEpisode": 1,
      "seasonHint": 19,
      "absoluteEpisode": 1087,
      "format": "TV",
      "latestAired": 136,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "112153-377",
    "why": "TV|wantS19|relS19|multi|refuse:no_match",
    "releaseTitle": "Pokemon S19E001 Enter Pikachu 1080p AMZN WEB-DL DDP2 0 H 264-Kitsune",
    "target": {
      "titles": [
        "pm s13",
        "pm",
        "Pokémon Journeys The Series",
        "pokemon journeys the series",
        "pokemon journeys 19th Season",
        "pokemon journeys Season 19",
        "pokemon journeys S19",
        "Pokémon Journeys: The Series"
      ],
      "nextEpisode": 1,
      "seasonHint": 19,
      "absoluteEpisode": 1087,
      "format": "TV",
      "latestAired": 136,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112153-378",
    "why": "TV|wantS19|relNone|multi|refuse:no_match",
    "releaseTitle": "[Some-Stuffs]_Pocket_Monsters_(2019)_001_(1080p)_[0CF97158].mkv",
    "target": {
      "titles": [
        "pm s13",
        "pm",
        "Pokémon Journeys The Series",
        "pokemon journeys the series",
        "pokemon journeys 19th Season",
        "pokemon journeys Season 19",
        "pokemon journeys S19",
        "Pokémon Journeys: The Series"
      ],
      "nextEpisode": 1,
      "seasonHint": 19,
      "absoluteEpisode": 1087,
      "format": "TV",
      "latestAired": 136,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112153-379",
    "why": "TV|wantS19|relS1|multi|refuse:no_match",
    "releaseTitle": "Pokemon.S01-S19.DUBBED.WEBRip.AAC.2.0.x264-SRS",
    "target": {
      "titles": [
        "pm s13",
        "pm",
        "Pokémon Journeys The Series",
        "pokemon journeys the series",
        "pokemon journeys 19th Season",
        "pokemon journeys Season 19",
        "pokemon journeys S19",
        "Pokémon Journeys: The Series"
      ],
      "nextEpisode": 1,
      "seasonHint": 19,
      "absoluteEpisode": 1087,
      "format": "TV",
      "latestAired": 136,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21348-380",
    "why": "SPECIAL|wantNone|relS3|single|refuse:no_match",
    "releaseTitle": "[DB] Haikyuu!! Karasuno Koukou vs. Shiratorizawa Gakuen Koukou | Haikyu!! 3rd Season + OVA [Dual Audio 10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Haikyuu!! VS Akaten",
        "haikyuu vs akaten",
        "Haikyuu!!: VS Akaten",
        "HAIKYU!! VS Failing Marks",
        "haikyu vs failing marks",
        "HAIKYU!!: VS Failing Marks",
        "Haikyuu!! Jump Festa 2015",
        "haikyuu jump festa 2015"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "179344-381",
    "why": "ONA|wantS4|relS2|multi|refuse:no_match",
    "releaseTitle": "[Judas] Kanojo Okarishimasu (Rent-A-Girlfriend) (Season 02) [1080p][HEVC x265 10bit][Dual-Audio][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2025)",
        "rent a girlfriend 2025",
        "rent a girlfriend 2025 4th Season",
        "rent a girlfriend 2025 Season 4",
        "rent a girlfriend 2025 S4",
        "rent a girlfriend 2025 IV",
        "KanoKari s4",
        "KanoKari"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "179344-382",
    "why": "ONA|wantS4|relS4|multi|accept",
    "releaseTitle": "[EMBER] Kanojo Okarishimasu (2025) (Season 4) [1080p] [HEVC WEBRip DDP] (Rent-a-Girlfriend Season 4) (Batch)",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2025)",
        "rent a girlfriend 2025",
        "rent a girlfriend 2025 4th Season",
        "rent a girlfriend 2025 Season 4",
        "rent a girlfriend 2025 S4",
        "rent a girlfriend 2025 IV",
        "KanoKari s4",
        "KanoKari"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "179344-383",
    "why": "ONA|wantS4|relS4|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Kanojo Okarishimasu 4th Season - 01 [1080p CR WEB-DL AVC AAC][MultiSub][B63EFF93]",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2025)",
        "rent a girlfriend 2025",
        "rent a girlfriend 2025 4th Season",
        "rent a girlfriend 2025 Season 4",
        "rent a girlfriend 2025 S4",
        "rent a girlfriend 2025 IV",
        "KanoKari s4",
        "KanoKari"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "179344-384",
    "why": "ONA|wantS4|relS3|multi|refuse:no_match",
    "releaseTitle": "[Anime Time] Kanojo Okarishimasu Season 03 - 01 [1080p][HEVC 10bit x265][AAC][Multi Sub] [Weekly] (Rent A GirlFriend)",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2025)",
        "rent a girlfriend 2025",
        "rent a girlfriend 2025 4th Season",
        "rent a girlfriend 2025 Season 4",
        "rent a girlfriend 2025 S4",
        "rent a girlfriend 2025 IV",
        "KanoKari s4",
        "KanoKari"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "179344-385",
    "why": "ONA|wantS4|relS4|multi|refuse:wrong_episode",
    "releaseTitle": "Rent a Girlfriend S04E04 Decision and Girlfriend 1080p CR WEB-DL MULTi AAC2.0 H 264-VARYG (Kanojo, Okarishimasu 4th Season, Multi-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2025)",
        "rent a girlfriend 2025",
        "rent a girlfriend 2025 4th Season",
        "rent a girlfriend 2025 Season 4",
        "rent a girlfriend 2025 S4",
        "rent a girlfriend 2025 IV",
        "KanoKari s4",
        "KanoKari"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "110857-386",
    "why": "ONA|wantS3|relNone|multi|accept",
    "releaseTitle": "[SRW] Aggressive Retsuko (Aggretsuko) [1080p HEVC 10bit] [Dual-Audio] [Multi-Subs]",
    "target": {
      "titles": [
        "aggretsuko3",
        "aggretsuko3 3rd Season",
        "aggretsuko3 Season 3",
        "aggretsuko3 S3",
        "aggretsuko3 III",
        "Aggressive Retsuko Season 3",
        "Aggressive Retsuko",
        "aggressive retsuko season 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "207-387",
    "why": "OVA|wantNone|relS1|multi|refuse:no_match",
    "releaseTitle": "Record of Lodoss War - Chronicles of the Heroic Knight S01e01-08 [Mux - H264 - Ita Eng Aac][TNT Village]",
    "target": {
      "titles": [
        "Record of Lodoss War",
        "record of lodoss war",
        "Lodoss-tou Senki",
        "lodoss tou senki",
        "lodosstou senki",
        "Record of Lodoss War OVA",
        "record of lodoss war ova",
        "Cronache della guerra di Lodoss"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "OVA",
      "latestAired": 13,
      "year": 1990
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "198188-388",
    "why": "MOVIE|wantNone|relNone|multi|refuse:no_match",
    "releaseTitle": "[DeadFish] Reikenzan: Eichi e no Shikaku - 01 [720p][AAC].mp4",
    "target": {
      "titles": [
        "Fujimoto Tatsuki 17-26",
        "fujimoto tatsuki 17 26",
        "fujimoto tatsuki 17 Vol.26",
        "fujimoto tatsuki 17 Vol. 26",
        "fujimoto tatsuki 17 Volume 26",
        "Tatsuki Fujimoto 17-26",
        "tatsuki fujimoto 17 26",
        "tatsuki fujimoto 17 Vol.26"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "MOVIE",
      "latestAired": 8,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "112296-389",
    "why": "OVA|wantS4|relS4|multi|accept",
    "releaseTitle": "Strike the Blood IV - 01-12 [BD 1920x1080 x265-10Bit Flac]",
    "target": {
      "titles": [
        "Strike the Blood Fourth",
        "strike the blood fourth",
        "strike the blood fourth 4th Season",
        "strike the blood fourth Season 4",
        "strike the blood fourth S4",
        "strike the blood fourth IV",
        "Strike the Blood IV",
        "Strike the Blood"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "168013-390",
    "why": "MOVIE|wantNone|relS8|single|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] My Hero Academia S08E05 1080p NF WEB-DL AAC2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "bnha movie 4",
        "bnha movie Vol.4",
        "bnha movie Vol. 4",
        "bnha movie Volume 4",
        "Boku no Hero Academia THE MOVIE YOU'RE NEXT",
        "boku no hero academia the movie you re next",
        "Boku no Hero Academia THE MOVIE: YOU'RE NEXT",
        "My Hero Academia You’re Next"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "98497-391",
    "why": "MOVIE|wantNone|relS3|multi|accept",
    "releaseTitle": "[PS4Trophies] Free! Iwatobi Swim Club Seasons 1-3 + OVA + Movie + Take Your Marks [Dual Audio][1080p][Subbed][V2]",
    "target": {
      "titles": [
        "Tokubetsuban Free! Take Your Marks",
        "tokubetsuban free take your marks",
        "Free!: Take Your Marks",
        "free take your marks",
        "Free! -Take Your Marks-"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 4,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101924-392",
    "why": "OVA|wantNone|relS5|single|accept",
    "releaseTitle": "[Sokudo] Shokugeki no Souma | Food Wars S1-S5+OVA v2 [1080p BD AV1][dual audio]",
    "target": {
      "titles": [
        "Food Wars! The Third Plate Erina at Polar",
        "food wars the third plate erina at polar",
        "Food Wars! The Third Plate: Erina at Polar Star Dormitory",
        "food wars the third plate erina at polar star dormitory",
        "Shokugeki no Souma San no Sara",
        "shokugeki no souma san no sara",
        "Shokugeki no Souma: San no Sara - Kyokuseiryou no Erina",
        "shokugeki no souma san no sara kyokuseiryou no erina"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "99394-393",
    "why": "ONA|wantNone|relS1|single|accept",
    "releaseTitle": "[Judas] Demi-chan wa Kataritai (Season 1) [BD 1080p][HEVC x265 10bit][Dual Audio][Eng-Subs]",
    "target": {
      "titles": [
        "Interviews with Monster Girls The Demi-chans' Summer",
        "interviews with monster girls the demi chans summer",
        "Interviews with Monster Girls: The Demi-chans' Summer Break",
        "interviews with monster girls the demi chans summer break",
        "Demi-chan wa Kataritai Demi-chan no Natsuyasumi",
        "demi chan wa kataritai demi chan no natsuyasumi",
        "Demi-chan wa Kataritai: Demi-chan no Natsuyasumi",
        "The Demis' Summer Break"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20478-394",
    "why": "OVA|wantNone|relS7|single|refuse:wrong_episode",
    "releaseTitle": "[ToonsHub] Natsumes Book of Friends S07E12 1080p CR WEB-DL AAC2.0 H.264 (Natsume Yuujinchou: Itsuka Yuki no Hi ni, Natsume's Book of Friends OVA, Multi-Subs)",
    "target": {
      "titles": [
        "nyc ova 2",
        "Natsume on One Snowy Day",
        "natsume on one snowy day",
        "Natsume Yuujinchou Itsuka Yuki no Hi ni",
        "natsume yuujinchou itsuka yuki no hi ni",
        "Natsume Yuujinchou: Itsuka Yuki no Hi ni",
        "Natsume's Book of Friends OVA",
        "natsume s book of friends ova"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "20478-395",
    "why": "OVA|wantNone|relS7|single|refuse:no_match",
    "releaseTitle": "Natsumes Book of Friends S07E12 From the Path of Dreams 1080p CR WEB-DL AAC2.0 H 264 DUAL-VARYG (Natsume Yuujinchou, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "nyc ova 2",
        "Natsume on One Snowy Day",
        "natsume on one snowy day",
        "Natsume Yuujinchou Itsuka Yuki no Hi ni",
        "natsume yuujinchou itsuka yuki no hi ni",
        "Natsume Yuujinchou: Itsuka Yuki no Hi ni",
        "Natsume's Book of Friends OVA",
        "natsume s book of friends ova"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "97988-396",
    "why": "OVA|wantS2|relS1|multi|refuse:no_match",
    "releaseTitle": "[Breeze] Drifters S1+OVA v2 [1080p BluRay][AV1][dual audio]",
    "target": {
      "titles": [
        "Drifters Second Season",
        "drifters second season",
        "drifters second season 2nd Season",
        "drifters second season Season 2",
        "drifters second season S2",
        "drifters second season II",
        "Drifters 2nd Season",
        "Drifters"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 3,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "127595-397",
    "why": "ONA|wantS3|relS4|multi|refuse:no_match",
    "releaseTitle": "[Sav1or] Cike Wu Liuqi (Scissor Seven) Seasons S1 + S2 + S3 + S4 + OVAs [1080p][AV1][AAC][Multi Dual Audio + Subtitle]",
    "target": {
      "titles": [
        "Scissor Seven (2021)",
        "scissor seven 2021",
        "scissor seven 2021 3rd Season",
        "scissor seven 2021 Season 3",
        "scissor seven 2021 S3",
        "scissor seven 2021 III",
        "Wu Liuqi Xuanwu Guo Pian",
        "wu liuqi xuanwu guo pian"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99470-398",
    "why": "MOVIE|wantNone|relS1|multi|accept",
    "releaseTitle": "Grisaia Phantom Trigger S01E01 Mothers Cradle I 1080p CR WEB-DL AAC2.0 H 264-VARYG (Grisaia: Phantom Trigger The Animation, Multi-Subs)",
    "target": {
      "titles": [
        "Grisaia Phantom Trigger THE ANIMATION",
        "grisaia phantom trigger the animation",
        "Grisaia: Phantom Trigger THE ANIMATION",
        "Grisaia Phantom Trigger the Animation",
        "Grisaia: Phantom Trigger the Animation"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 2,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "104175-399",
    "why": "OVA|wantNone|relS1|single|refuse:wrong_episode",
    "releaseTitle": "[Anime Time] The Seven Deadly Sins Complete Series (Season 01 - 04+OVAs+OADs+Movies) [BD] [Dual Audio][1080p][HEVC 10bit x265][Eng Sub] Nanatsu No Taizai",
    "target": {
      "titles": [
        "sds ova",
        "The Seven Deadly Sins Revival of the Commandments (2018)",
        "the seven deadly sins revival of the commandments 2018",
        "The Seven Deadly Sins: Revival of the Commandments (2018)",
        "Nanatsu no Taizai Eiyuu-tachi wa Hashagu",
        "nanatsu no taizai eiyuu tachi wa hashagu",
        "Nanatsu no Taizai: Eiyuu-tachi wa Hashagu",
        "Nanatsu no Taizai: Imashime no Fukkatsu OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "19759-400",
    "why": "SPECIAL|wantNone|relS2|single|refuse:wrong_episode",
    "releaseTitle": "[RH] Assassination Classroom S2 (Ansatsu Kyoushitsu) - 25 [English Dubbed] [1080p] [WebRip] [h.264] [2.0Ch AAC] [MP4]",
    "target": {
      "titles": [
        "actv (2013)",
        "actv 2013",
        "Ansatsu Kyoushitsu",
        "ansatsu kyoushitsu",
        "Ansatsu Kyoushitsu Jump Festa 2013",
        "ansatsu kyoushitsu jump festa 2013",
        "Ansatsu Kyoushitsu: Jump Festa 2013 Special",
        "ansatsu kyoushitsu jump festa 2013 special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "100294-401",
    "why": "ONA|wantS2|relS2|multi|accept",
    "releaseTitle": "[OZi Works] Quanzhi Fashi (Full-Time Magister) Season 02 [WeTV Web Rips][1080p][ENG SUB]",
    "target": {
      "titles": [
        "Full-Time Magister Season 2",
        "Full-Time Magister",
        "full time magister season 2",
        "full time magister",
        "full time magister 2nd Season",
        "full time magister Season 2",
        "full time magister S2",
        "full time magister II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98574-402",
    "why": "TV|wantS2|relS6|multi|refuse:wrong_season",
    "releaseTitle": "[Gecko] Hitori No Shita - The Outcast - S06E25v2 (一人之下; Yi Ren Zhi Xia 6; Hitori no Shita) [WETV.WEB-DL 1920x798 AVC, AAC, M-SUB][62E5B49C]",
    "target": {
      "titles": [
        "Hitori no Shita The Outcast 2",
        "hitori no shita the outcast 2",
        "hitori no shita 2nd Season",
        "hitori no shita Season 2",
        "hitori no shita S2",
        "hitori no shita II",
        "hitori no shita",
        "Hitori no Shita: The Outcast 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV",
      "latestAired": 24,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "19123-403",
    "why": "SPECIAL|wantNone|relS14|single|refuse:no_match",
    "releaseTitle": "[Zoku] One Piece - Season 14 Voyage 11 (1013-1024+Specials) [720p] [English Dub] [CR]",
    "target": {
      "titles": [
        "One Piece Episode of Merry",
        "one piece episode of merry",
        "One Piece: Episode of Merry - The Tale of One More Friend",
        "one piece episode of merry the tale of one more friend",
        "ONE PIECE Episode of Merry",
        "ONE PIECE: Episode of Merry - Mou Hitori no Nakama no Monogatari",
        "one piece episode of merry mou hitori no nakama no monogatari",
        "one piece episode of merrymou hitori no nakama no monogatari"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "19511-404",
    "why": "SPECIAL|wantNone|relS5|single|refuse:no_match",
    "releaseTitle": "Naruto Kai Eps 1-72 with 5 OVAs",
    "target": {
      "titles": [
        "NARUTO Shippuuden Sunny Side",
        "naruto shippuuden sunny side",
        "NARUTO Shippuuden",
        "naruto shippuuden",
        "NARUTO: Shippuuden - Sunny Side Battle!!!",
        "naruto shippuuden sunny side battle",
        "Naruto Shippuuden Jump Festa",
        "naruto shippuuden jump festa"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "19511-405",
    "why": "SPECIAL|wantNone|relS16|single|refuse:wrong_season",
    "releaseTitle": "Naruto Shippuuden Season 16 (720p) [Taka][Kurama]",
    "target": {
      "titles": [
        "NARUTO Shippuuden Sunny Side",
        "naruto shippuuden sunny side",
        "NARUTO Shippuuden",
        "naruto shippuuden",
        "NARUTO: Shippuuden - Sunny Side Battle!!!",
        "naruto shippuuden sunny side battle",
        "Naruto Shippuuden Jump Festa",
        "naruto shippuuden jump festa"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "135866-406",
    "why": "ONA|wantNone|relS2|single|refuse:wrong_season",
    "releaseTitle": "[DKB] Youjo Senki - S02E06 [1080p][HEVC x265 10bit][Multi-Subs][weekly]",
    "target": {
      "titles": [
        "Saga of Tanya the Evil Operation Desert Pasta",
        "saga of tanya the evil operation desert pasta",
        "Saga of Tanya the Evil: Operation Desert Pasta",
        "Youjo Senki Sabaku no Pasta",
        "youjo senki sabaku no pasta",
        "Youjo Senki: Sabaku no Pasta Daisakusen",
        "youjo senki sabaku no pasta daisakusen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "558-407",
    "why": "TV|wantS2|relS6|multi|accept",
    "releaseTitle": "Major S1+S2+S3+S4+S5+S6+OVAs+Movie",
    "target": {
      "titles": [
        "Major S2",
        "Major",
        "major s2",
        "major",
        "major2",
        "major2 2nd Season",
        "major2 Season 2",
        "major2 S2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 27,
      "format": "TV",
      "latestAired": 26,
      "year": 2006
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "15323-408",
    "why": "SPECIAL|wantNone|relS14|single|accept",
    "releaseTitle": "[Zoku] One Piece - Season 14 Voyage 11 (1013-1024+Specials) [720p] [English Dub] [CR]",
    "target": {
      "titles": [
        "ONE PIECE Episode of Nami",
        "one piece episode of nami",
        "ONE PIECE: Episode of Nami - Koukaishi no Namida to Nakama no Kizuna",
        "one piece episode of nami koukaishi no namida to nakama no kizuna",
        "One Piece Special",
        "one piece special",
        "ONE PIECE Koukaishi no Namida to Nakama no Kizuna",
        "one piece koukaishi no namida to nakama no kizuna"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "5028-409",
    "why": "TV|wantS5|relS6|multi|accept",
    "releaseTitle": "Major S1+S2+S3+S4+S5+S6+OVAs+Movie",
    "target": {
      "titles": [
        "Major 5th",
        "major 5th",
        "major 5th 5th Season",
        "major 5th Season 5",
        "major 5th S5",
        "major 5th V",
        "Major S5",
        "Major"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 105,
      "format": "TV",
      "latestAired": 25,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1842-410",
    "why": "TV|wantS3|relS6|multi|accept",
    "releaseTitle": "Major S1+S2+S3+S4+S5+S6+OVAs+Movie",
    "target": {
      "titles": [
        "Major S3",
        "Major",
        "major s3",
        "major",
        "Major 3rd Season",
        "major 3rd season",
        "major3",
        "major3 3rd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 53,
      "format": "TV",
      "latestAired": 26,
      "year": 2007
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "3848-411",
    "why": "MOVIE|wantNone|relS9|single|refuse:no_match",
    "releaseTitle": "[cloaknsmoke-rips] One Piece Season 9 Voyage 1-3 DVD Dual Audio 10bit",
    "target": {
      "titles": [
        "One Piece Episode Of Chopper",
        "one piece episode of chopper",
        "One Piece: Episode Of Chopper +: The Miracle Winter Cherry Blossom",
        "one piece episode of chopper + the miracle winter cherry blossom",
        "ONE PIECE THE MOVIE Episode of Chopper",
        "one piece the movie episode of chopper",
        "ONE PIECE THE MOVIE: Episode of Chopper Plus - Fuyu ni Saku, Kiseki no Sakura",
        "one piece the movie episode of chopper plus fuyu ni saku kiseki no sakura"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2008
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "204356-412",
    "why": "SPECIAL|wantNone|relS8|single|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] My Hero Academia S08E05 1080p NF WEB-DL AAC2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "My Hero Academia More",
        "my hero academia more",
        "My Hero Academia: More",
        "Boku no Hero Academia More",
        "boku no hero academia more",
        "Boku no Hero Academia: More",
        "Boku no Hero Academia No. 170+1 More",
        "boku no hero academia no 170+1 more"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "106862-413",
    "why": "SPECIAL|wantNone|relS2|single|refuse:wrong_episode",
    "releaseTitle": "[shincaps] Lord El-Melloi II-sei no Jikenbo ~Rail Zeppelin Grace note~ - 08 (BS11 1920x1080 MPEG2 AAC).ts",
    "target": {
      "titles": [
        "Lord El-Melloi II`s Case Files Rail Zeppelin Grace",
        "lord el melloi ii s case files rail zeppelin grace",
        "lord el melloiii s case files rail zeppelin grace",
        "Lord El-Melloi II`s Case Files: Rail Zeppelin Grace Note - A Grave Keeper, a Cat, and a Mage",
        "lord el melloi ii s case files rail zeppelin grace note a grave keeper a cat and a mage",
        "lord el melloiii s case files rail zeppelin grace note a grave keeper a cat and a mage",
        "Lord El-Melloi II-sei no Jikenbo \"Rail Zeppelin\" Grace",
        "Lord El-Melloi-sei no Jikenbo \"Rail Zeppelin\" Grace"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "3226-414",
    "why": "TV|wantS4|relS6|multi|accept",
    "releaseTitle": "Major S1+S2+S3+S4+S5+S6+OVAs+Movie",
    "target": {
      "titles": [
        "Major S4",
        "Major",
        "major s4",
        "major",
        "Major 4th Season",
        "major 4th season",
        "major4",
        "major4 4th Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 79,
      "format": "TV",
      "latestAired": 26,
      "year": 2008
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "4134-415",
    "why": "SPECIAL|wantNone|relS5|single|refuse:wrong_season",
    "releaseTitle": "Naruto Shippuden Movie 5 + OVA 5 [1080p][5.1][Dual-Audio][Hi10p]",
    "target": {
      "titles": [
        "NARUTO Shippuuden Shippu! \"Konoha",
        "naruto shippuuden shippu konoha",
        "NARUTO Shippuuden",
        "naruto shippuuden",
        "NARUTO: Shippuuden - Shippu! \"Konoha Gakuen\" Den",
        "naruto shippuuden shippu konoha gakuen den",
        "Naruto Shippuden Konoha Gakuen Special",
        "naruto shippuden konoha gakuen special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2008
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4134-416",
    "why": "SPECIAL|wantNone|relS19|single|refuse:wrong_season",
    "releaseTitle": "[Winkel] Naruto Shippuden - Season 19 - [iTunes] x264 720p (Dual Audio)",
    "target": {
      "titles": [
        "NARUTO Shippuuden Shippu! \"Konoha",
        "naruto shippuuden shippu konoha",
        "NARUTO Shippuuden",
        "naruto shippuuden",
        "NARUTO: Shippuuden - Shippu! \"Konoha Gakuen\" Den",
        "naruto shippuuden shippu konoha gakuen den",
        "Naruto Shippuden Konoha Gakuen Special",
        "naruto shippuden konoha gakuen special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2008
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "4134-417",
    "why": "SPECIAL|wantNone|relS18|single|refuse:wrong_season",
    "releaseTitle": "[Winkel] Naruto Shippuden - Season 18 - [iTunes] x264 720p (Dual Audio)",
    "target": {
      "titles": [
        "NARUTO Shippuuden Shippu! \"Konoha",
        "naruto shippuuden shippu konoha",
        "NARUTO Shippuuden",
        "naruto shippuuden",
        "NARUTO: Shippuuden - Shippu! \"Konoha Gakuen\" Den",
        "naruto shippuuden shippu konoha gakuen den",
        "Naruto Shippuden Konoha Gakuen Special",
        "naruto shippuden konoha gakuen special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2008
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "408-418",
    "why": "OVA|wantNone|relS7|single|accept",
    "releaseTitle": "[Anime Land] Final Fantasy VII - Advent Children Complete (Dual Audio) (BDRip 1080p Hi10P TrueHDx2) [498DC4B1].mkv",
    "target": {
      "titles": [
        "LO FFVII",
        "lo ffvii",
        "Last Order Final Fantasy VII",
        "Last Order Final Fantasy",
        "last order final fantasy vii",
        "last order final fantasy",
        "last order final fantasy 7th Season",
        "last order final fantasy Season 7"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2005
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21155-419",
    "why": "SPECIAL|wantS2|relS2|multi|accept",
    "releaseTitle": "[DeadFish] Sword Art Online II: Sword Art Offline II - 01 - Special [BD][720p][AAC].mp4",
    "target": {
      "titles": [
        "Sword Art Offline II",
        "Sword Art Offline",
        "sword art offline ii",
        "sword art offlineii",
        "sword art offline",
        "sword art offline 2nd Season",
        "sword art offline Season 2",
        "sword art offline S2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 11,
      "format": "SPECIAL",
      "latestAired": 9,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "7017-420",
    "why": "SPECIAL|wantS1|relNone|multi|refuse:no_match",
    "releaseTitle": "[Crow] K-ON! [BDRip 1920x1080 x264 FLAC Dual Audio]",
    "target": {
      "titles": [
        "K-ON!: Ura-On!",
        "k on ura on",
        "K-ON! Season 1 Shorts",
        "K-ON! Shorts",
        "k on season 1 shorts",
        "k on shorts",
        "K-ON! Season 1st Season Shorts",
        "K-ON! Season S1 Shorts"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 7,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "7017-421",
    "why": "SPECIAL|wantS1|relNone|multi|accept",
    "releaseTitle": "K-ON! Ura-ON! 1-7 (Complete)",
    "target": {
      "titles": [
        "K-ON!: Ura-On!",
        "k on ura on",
        "K-ON! Season 1 Shorts",
        "K-ON! Shorts",
        "k on season 1 shorts",
        "k on shorts",
        "K-ON! Season 1st Season Shorts",
        "K-ON! Season S1 Shorts"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 7,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "7017-422",
    "why": "SPECIAL|wantS1|relS1|multi|refuse:no_match",
    "releaseTitle": "[Anime Time] K-On! [Complete Series] (Season 01 + Season 02 + Movie + OVA + Specials) [BD][Dual Audio][1080p][HEVC 10bit x265][AAC][Eng Sub]",
    "target": {
      "titles": [
        "K-ON!: Ura-On!",
        "k on ura on",
        "K-ON! Season 1 Shorts",
        "K-ON! Shorts",
        "k on season 1 shorts",
        "k on shorts",
        "K-ON! Season 1st Season Shorts",
        "K-ON! Season S1 Shorts"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 7,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "2273-423",
    "why": "MOVIE|wantNone|relS9|single|refuse:wrong_season",
    "releaseTitle": "[EG] Gundam Wing Remastered - Episode 9(H264/Vorbis)",
    "target": {
      "titles": [
        "Gundam Wing Endless Waltz",
        "gundam wing endless waltz",
        "Gundam Wing: Endless Waltz",
        "Shin Kidou Senki Gundam W Endless Waltz Gekijouban",
        "shin kidou senki gundam w endless waltz gekijouban",
        "Shin Kidou Senki Gundam W: Endless Waltz Gekijouban",
        "Shin Kidou Senki Gundam Wing Endless Waltz Tokubetsu-hen",
        "shin kidou senki gundam wing endless waltz tokubetsu hen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1998
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "187921-424",
    "why": "ONA|wantS3|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[ShafinKun] Record of Ragnarok - Season 2 (2023) | Part 1 (EP: 01-10) [1080p ESub] [HEVC WEBRip E-AC-3]",
    "target": {
      "titles": [
        "Record of Ragnarok III",
        "Record of Ragnarok",
        "record of ragnarok iii",
        "record of ragnarok",
        "record of ragnarok 3rd Season",
        "record of ragnarok Season 3",
        "record of ragnarok S3",
        "record of ragnarok III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 15,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "187921-425",
    "why": "ONA|wantS3|relS2|multi|refuse:no_match",
    "releaseTitle": "[GST] Record of Ragnarok Season 2 (Shuumatsu no Walkure/Valkyrie II) - (01-10) [1080p][Dual-Audio][Multi-Subs]",
    "target": {
      "titles": [
        "Record of Ragnarok III",
        "Record of Ragnarok",
        "record of ragnarok iii",
        "record of ragnarok",
        "record of ragnarok 3rd Season",
        "record of ragnarok Season 3",
        "record of ragnarok S3",
        "record of ragnarok III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 15,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "187921-426",
    "why": "ONA|wantS3|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[GST] Record of Ragnarok (Shuumatsu no Valkyrie) Season 1 -  (01-12) [720p][Dual-Audio][Multi-Subs]",
    "target": {
      "titles": [
        "Record of Ragnarok III",
        "Record of Ragnarok",
        "record of ragnarok iii",
        "record of ragnarok",
        "record of ragnarok 3rd Season",
        "record of ragnarok Season 3",
        "record of ragnarok S3",
        "record of ragnarok III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 15,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "165557-427",
    "why": "ONA|wantNone|relS3|single|accept",
    "releaseTitle": "Kaguya-sama Love is War S1 S2 S3 1080p BD Dual-Audio AV1-DBMS",
    "target": {
      "titles": [
        "Kaguya-sama Love is War",
        "kaguya sama love is war",
        "Kaguya-sama: Love is War -Ultra Romantic- \"Yu Ishigami Wants to Chat\"",
        "kaguya sama love is war ultra romantic yu ishigami wants to chat",
        "kaguya sama love is war ultra romanticyu ishigami wants to chat",
        "Kaguya-sama wa Kokurasetai Ultra Romantic 3rd",
        "kaguya sama wa kokurasetai ultra romantic 3rd",
        "Kaguya-sama wa Kokurasetai: Ultra Romantic 3rd Season Teaser PV - Ishigami Yuu wa Kataritai"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "165557-428",
    "why": "ONA|wantNone|relS3|single|refuse:wrong_season",
    "releaseTitle": "[LostYears] Kaguya-sama Love is War - S03E13 (WEB 1080p x265 10-bit AAC) [Dual Audio] | (Kaguya-sama wa Kokurasetai: Ultra Romantic)",
    "target": {
      "titles": [
        "Kaguya-sama Love is War",
        "kaguya sama love is war",
        "Kaguya-sama: Love is War -Ultra Romantic- \"Yu Ishigami Wants to Chat\"",
        "kaguya sama love is war ultra romantic yu ishigami wants to chat",
        "kaguya sama love is war ultra romanticyu ishigami wants to chat",
        "Kaguya-sama wa Kokurasetai Ultra Romantic 3rd",
        "kaguya sama wa kokurasetai ultra romantic 3rd",
        "Kaguya-sama wa Kokurasetai: Ultra Romantic 3rd Season Teaser PV - Ishigami Yuu wa Kataritai"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "165557-429",
    "why": "ONA|wantNone|relS2|single|accept",
    "releaseTitle": "[Sokudo] Kaguya-sama Love Is War S1+S2 [1080p BD][AV1][dual audio]",
    "target": {
      "titles": [
        "Kaguya-sama Love is War",
        "kaguya sama love is war",
        "Kaguya-sama: Love is War -Ultra Romantic- \"Yu Ishigami Wants to Chat\"",
        "kaguya sama love is war ultra romantic yu ishigami wants to chat",
        "kaguya sama love is war ultra romanticyu ishigami wants to chat",
        "Kaguya-sama wa Kokurasetai Ultra Romantic 3rd",
        "kaguya sama wa kokurasetai ultra romantic 3rd",
        "Kaguya-sama wa Kokurasetai: Ultra Romantic 3rd Season Teaser PV - Ishigami Yuu wa Kataritai"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "104745-430",
    "why": "ONA|wantS3|relS3|multi|accept",
    "releaseTitle": "[OZi Works] Quanzhi Fashi (Full-Time Magister) Season 03 [WeTV Web Rips][1080p][ENG SUB]",
    "target": {
      "titles": [
        "Full-Time Magister Season 3",
        "Full-Time Magister",
        "full time magister season 3",
        "full time magister",
        "full time magister 3rd Season",
        "full time magister Season 3",
        "full time magister S3",
        "full time magister III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "127619-431",
    "why": "ONA|wantS4|relNone|multi|accept",
    "releaseTitle": "[SRW] Aggressive Retsuko (Aggretsuko) [1080p HEVC 10bit] [Dual-Audio] [Multi-Subs]",
    "target": {
      "titles": [
        "Aggressive Retsuko Season 4",
        "Aggressive Retsuko",
        "aggressive retsuko season 4",
        "aggressive retsuko",
        "aggressive retsuko 4th Season",
        "aggressive retsuko Season 4",
        "aggressive retsuko S4",
        "aggressive retsuko IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1506-432",
    "why": "MOVIE|wantNone|relS5|single|accept",
    "releaseTitle": "Case Closed / Detective Conan Seasons 1-5 + Movies (High Quality)(Dual Audio) MKV DVDRip",
    "target": {
      "titles": [
        "Detective Conan The Private Eyes'",
        "detective conan the private eyes",
        "Detective Conan: The Private Eyes' Requiem",
        "detective conan the private eyes requiem",
        "Meitantei Conan Tantei-tachi no Requiem",
        "meitantei conan tantei tachi no requiem",
        "Meitantei Conan: Tantei-tachi no Requiem",
        "Detective Conan Movie 10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 10,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 2006
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19391-433",
    "why": "SPECIAL|wantNone|relS4|multi|accept",
    "releaseTitle": "Attack on Titan S04 Season 4 The Final Season Specials 1080p WEBRip 10bits x265-Rapta",
    "target": {
      "titles": [
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin: Chimi Kyara Gekijou - Tondeke! Kunren Heidan",
        "shingeki no kyojin chimi kyara gekijou tondeke kunren heidan",
        "Attack on Titan Picture Drama",
        "attack on titan picture drama",
        "Kunren Heidan",
        "kunren heidan"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 9,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "19391-434",
    "why": "SPECIAL|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Attack on Titan - Season THE FINAL CHAPTERS Special 2 (AMZN 720p x264 AAC) [Multi-Subs] (Shingeki no Kyojin: The Final Season Part 3 Special 2)",
    "target": {
      "titles": [
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin: Chimi Kyara Gekijou - Tondeke! Kunren Heidan",
        "shingeki no kyojin chimi kyara gekijou tondeke kunren heidan",
        "Attack on Titan Picture Drama",
        "attack on titan picture drama",
        "Kunren Heidan",
        "kunren heidan"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 9,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "18523-435",
    "why": "TV_SHORT|wantS2|relS2|multi|accept",
    "releaseTitle": "Senyu S02 1080p CR WEB-DL AAC2.0 x264-Tsundere-Raws (Multi Subs Senyuu Senyu 2 Senyuu S2 Senyu Temporada 2 Senyuu Partie 2 Senyuu 2 Senyuu Teil 2)",
    "target": {
      "titles": [
        "Senyu (2013)",
        "senyu 2013",
        "senyu 2013 2nd Season",
        "senyu 2013 Season 2",
        "senyu 2013 S2",
        "senyu 2013 II",
        "Senyuu 2",
        "senyuu 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "118123-436",
    "why": "ONA|wantNone|relS4|single|refuse:wrong_season",
    "releaseTitle": "[TardS] Holo no Graffiti 1-2 4 6-8 11 14 17 19 22 24 27 29-30 33 38-39 45-52 54 (WEB 720p)",
    "target": {
      "titles": [
        "Holo no Graffiti",
        "holo no graffiti",
        "Hologra 3D Short Animation",
        "hologra 3d short animation",
        "HoloGra",
        "hologra",
        "Hologra",
        "Hololive"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "107294-437",
    "why": "ONA|wantS2|relS1|multi|refuse:no_match",
    "releaseTitle": "[zza] Jashin-chan Dropkick (S01-S02) [1080p.x265][multisubs:eng fre ger ita por spa+ara rus S2][Vostfr]",
    "target": {
      "titles": [
        "Dropkick on My Devil!! Dash",
        "dropkick on my devil dash",
        "dropkick on my devil dash 2nd Season",
        "dropkick on my devil dash Season 2",
        "dropkick on my devil dash S2",
        "dropkick on my devil dash II",
        "jashin-chan2",
        "jashin chan2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 11,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "9925-438",
    "why": "OVA|wantNone|relS6|single|refuse:wrong_season",
    "releaseTitle": "[Final8]Amagami SS Plus 11-12 + Special 6 (BD 10-bit 1920x1080 x264 FLAC)",
    "target": {
      "titles": [
        "Amagami SS Imouto",
        "amagami ss imouto",
        "Amagami SS: Imouto",
        "Amagami SS Sister",
        "amagami ss sister",
        "Amagami SS: Sister",
        "Amagami SS Special",
        "amagami ss special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "149073-439",
    "why": "ONA|wantS5|relNone|multi|refuse:no_match",
    "releaseTitle": "[SubsPlease] Vigilante - Boku no Hero Academia Illegals (01-13) (1080p) [Batch]",
    "target": {
      "titles": [
        "My Hero Academia (Web)",
        "my hero academia web",
        "my hero academia web 5th Season",
        "my hero academia web Season 5",
        "my hero academia web S5",
        "my hero academia web V",
        "Boku no Hero Academia 5 (ONA)",
        "boku no hero academia 5 ona"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 2,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "149073-440",
    "why": "ONA|wantS5|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] My Hero Academia S01E01 1080p NF WEB-DL DDP5.1 H.264 (Boku no Hero Academia, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "My Hero Academia (Web)",
        "my hero academia web",
        "my hero academia web 5th Season",
        "my hero academia web Season 5",
        "my hero academia web S5",
        "my hero academia web V",
        "Boku no Hero Academia 5 (ONA)",
        "boku no hero academia 5 ona"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 2,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "149073-441",
    "why": "ONA|wantS5|relS3|multi|refuse:no_match",
    "releaseTitle": "[SilVeR] My Hero Academia S3 - 01 (Boku no Hero Academia - 39) (WEB Dual Audio 1080p) [81519163].mkv",
    "target": {
      "titles": [
        "My Hero Academia (Web)",
        "my hero academia web",
        "my hero academia web 5th Season",
        "my hero academia web Season 5",
        "my hero academia web S5",
        "my hero academia web V",
        "Boku no Hero Academia 5 (ONA)",
        "boku no hero academia 5 ona"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 2,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "149073-442",
    "why": "ONA|wantS5|relS6|multi|refuse:no_match",
    "releaseTitle": "[EMBER] My Hero Academia (2022) (Season 6 + OVA) [BDRip] [1080p Dual Audio HEVC 10 bits DD] (Boku no Hero Academia 6th Season) (Batch)",
    "target": {
      "titles": [
        "My Hero Academia (Web)",
        "my hero academia web",
        "my hero academia web 5th Season",
        "my hero academia web Season 5",
        "my hero academia web S5",
        "my hero academia web V",
        "Boku no Hero Academia 5 (ONA)",
        "boku no hero academia 5 ona"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 2,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "149073-443",
    "why": "ONA|wantS5|relS4|multi|refuse:no_match",
    "releaseTitle": "[EMBER] My Hero Academia S04 OVA (01-02) [1080p] [Dual Audio HEVC WEBRip] (Boku no Hero Academia)",
    "target": {
      "titles": [
        "My Hero Academia (Web)",
        "my hero academia web",
        "my hero academia web 5th Season",
        "my hero academia web Season 5",
        "my hero academia web S5",
        "my hero academia web V",
        "Boku no Hero Academia 5 (ONA)",
        "boku no hero academia 5 ona"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 2,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21891-444",
    "why": "TV_SHORT|wantNone|relNone|multi|accept",
    "releaseTitle": "Re Petit kara Hajimeru Isekai Seikatsu [WEB] [720p] [MX-ES-EN-DE-FR-IT-PT]",
    "target": {
      "titles": [
        "Re:PETIT ~Re Starting Life in Another",
        "re petit re starting life in another",
        "Re:PETIT ~Re",
        "re petit re",
        "Re:PETIT ~Re: Starting Life in Another World From PETIT~",
        "re petit re starting life in another world from petit",
        "Re:Petit kara Hajimeru Isekai Seikatsu",
        "re petit kara hajimeru isekai seikatsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 12,
      "format": "TV_SHORT",
      "latestAired": 14,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "136145-445",
    "why": "ONA|wantNone|relS1|single|refuse:no_match",
    "releaseTitle": "[Anime Time] Link Click (Season 01 + OVA) [BD] [Multi Audio][1080p][HEVC 10bit x265][AAC][Eng Sub]",
    "target": {
      "titles": [
        "Shiguang Dailiren Special",
        "shiguang dailiren special",
        "LINK CLICK Episode 5.5",
        "link click episode 5 5",
        "link click episode 5 Vol.5",
        "link click episode 5 Vol. 5",
        "link click episode 5 Volume 5",
        "Shiguang Dailiren Episode 5.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "136145-446",
    "why": "ONA|wantNone|relNone|single|refuse:no_match",
    "releaseTitle": "[Metaljerk] Link Click 01-06 + OAD 01 [1080p] [CR] (English Dub)",
    "target": {
      "titles": [
        "Shiguang Dailiren Special",
        "shiguang dailiren special",
        "LINK CLICK Episode 5.5",
        "link click episode 5 5",
        "link click episode 5 Vol.5",
        "link click episode 5 Vol. 5",
        "link click episode 5 Volume 5",
        "Shiguang Dailiren Episode 5.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "136145-447",
    "why": "ONA|wantNone|relS2|single|refuse:no_match",
    "releaseTitle": "[Gecko] LINK CLICK - S00E22 - Mini Link Click Episode 2 (Shiguang Dailiren Mini Theater; 时光代理人小剧场) [YTB.WEB-DL 1080P AVC, Opus, SUB][ED198965]",
    "target": {
      "titles": [
        "Shiguang Dailiren Special",
        "shiguang dailiren special",
        "LINK CLICK Episode 5.5",
        "link click episode 5 5",
        "link click episode 5 Vol.5",
        "link click episode 5 Vol. 5",
        "link click episode 5 Volume 5",
        "Shiguang Dailiren Episode 5.5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100133-448",
    "why": "TV_SHORT|wantS2|relS1|multi|refuse:wrong_season",
    "releaseTitle": "Studio Apartment Good Lighting Angel Included S01E01 Towa and Shintaro 1080p CR WEB-DL AAC2.0 H 264-VARYG (One Room, Hiatari Futsuu, Tenshi-tsuki., Multi-Subs)",
    "target": {
      "titles": [
        "One Room S2",
        "One Room",
        "one room s2",
        "one room",
        "one room 2nd Season",
        "one room Season 2",
        "one room S2",
        "one room II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "46-449",
    "why": "MOVIE|wantNone|relS10|single|accept",
    "releaseTitle": "[IFA1] Samurai X - Rurouni Kenshin [Complete] [Triple Audio] (Animax Dubbed)",
    "target": {
      "titles": [
        "kenshin movie",
        "Samurai X The Motion Picture",
        "samurai x the motion picture",
        "samurai 10th Season",
        "samurai Season 10",
        "samurai S10",
        "samurai X",
        "Samurai X: The Motion Picture"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1997
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "7334-450",
    "why": "TV|wantS3|relS1|multi|accept",
    "releaseTitle": "Bakugan.Battle.Brawlers.S01-S15.DUBBED.TUBI.WEB-DL.AAC2.0.x264-JEW",
    "target": {
      "titles": [
        "Bakugan Battle Brawlers Gundalian Invaders",
        "bakugan battle brawlers gundalian invaders",
        "bakugan battle brawlers",
        "Bakugan Battle Brawlers: Gundalian Invaders",
        "Bakugan Gundalian Invaders",
        "bakugan gundalian invaders",
        "Bakugan: Gundalian Invaders",
        "Bakugan Invasjon fra Gundalia"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 105,
      "format": "TV",
      "latestAired": 39,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10536-451",
    "why": "SPECIAL|wantS2|relS2|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Kimi ni Todoke 2nd Season - 01 ~ 13 [1080p][HEVC][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Kimi ni Todoke 2nd Season Specials",
        "Kimi ni Todoke Specials",
        "kimi ni todoke 2nd season specials",
        "kimi ni todoke specials",
        "kimi ni todoke specials 2nd Season",
        "kimi ni todoke specials Season 2",
        "kimi ni todoke specials S2",
        "kimi ni todoke specials II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 3,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "10536-452",
    "why": "SPECIAL|wantS2|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "[Eclipse] Kimi ni Todoke 2nd Season - 02 (1280x720 h264) [F7C578D4].mkv",
    "target": {
      "titles": [
        "Kimi ni Todoke 2nd Season Specials",
        "Kimi ni Todoke Specials",
        "kimi ni todoke 2nd season specials",
        "kimi ni todoke specials",
        "kimi ni todoke specials 2nd Season",
        "kimi ni todoke specials Season 2",
        "kimi ni todoke specials S2",
        "kimi ni todoke specials II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 3,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "126661-453",
    "why": "SPECIAL|wantNone|relS6|single|refuse:no_match",
    "releaseTitle": "[LostYears] My Hero Academia - S00E15 v2 - U.A. Heroes Battle (WEB 1080p x264 AAC) [Dual-Audio] | Boku no Hero Academia: UA Heroes Battle S06 OVA",
    "target": {
      "titles": [
        "Boku no Hero Academia THE MOVIE Heroes:Rising Epilogue Plus",
        "boku no hero academia the movie heroes rising epilogue plus",
        "Boku no Hero Academia THE MOVIE Heroes:Rising",
        "boku no hero academia the movie heroes rising",
        "Boku no Hero Academia THE MOVIE: Heroes:Rising - Epilogue Plus: Yume wo Genjitsu ni",
        "boku no hero academia the movie heroes rising epilogue plus yume wo genjitsu ni",
        "boku no hero academia the movie heroes rising epilogue plus yume o genjitsu ni",
        "Boku no Hero Academia Heroes Rising Epilogue"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "126661-454",
    "why": "SPECIAL|wantNone|relS8|single|refuse:no_match",
    "releaseTitle": "[ToonsHub] My Hero Academia S08E05 1080p NF WEB-DL AAC2.0 H.264 (Boku no Hero Academia, Multi-Subs)",
    "target": {
      "titles": [
        "Boku no Hero Academia THE MOVIE Heroes:Rising Epilogue Plus",
        "boku no hero academia the movie heroes rising epilogue plus",
        "Boku no Hero Academia THE MOVIE Heroes:Rising",
        "boku no hero academia the movie heroes rising",
        "Boku no Hero Academia THE MOVIE: Heroes:Rising - Epilogue Plus: Yume wo Genjitsu ni",
        "boku no hero academia the movie heroes rising epilogue plus yume wo genjitsu ni",
        "boku no hero academia the movie heroes rising epilogue plus yume o genjitsu ni",
        "Boku no Hero Academia Heroes Rising Epilogue"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100283-455",
    "why": "SPECIAL|wantS6|relS6|multi|refuse:no_match",
    "releaseTitle": "[neoHEVC] Natsume's Book of Friends [Season 6 + Specials] [BD 1080p x265 HEVC AAC] Natsume Yuujinchou Roku",
    "target": {
      "titles": [
        "Natsume Yuujinchou Roku Tokubetsu-hen",
        "natsume yuujinchou roku tokubetsu hen",
        "natsume yuujinchou roku tokubetsu hen 6th Season",
        "natsume yuujinchou roku tokubetsu hen Season 6",
        "natsume yuujinchou roku tokubetsu hen S6",
        "natsume yuujinchou roku tokubetsu hen VI",
        "Natsume Yujin-cho 6 Specials",
        "natsume yujin cho 6 specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100283-456",
    "why": "SPECIAL|wantS6|relNone|multi|accept",
    "releaseTitle": "Natsume Yuujinchou Roku Specials - 01 (1280x720 HEVC2 AAC).mkv",
    "target": {
      "titles": [
        "Natsume Yuujinchou Roku Tokubetsu-hen",
        "natsume yuujinchou roku tokubetsu hen",
        "natsume yuujinchou roku tokubetsu hen 6th Season",
        "natsume yuujinchou roku tokubetsu hen Season 6",
        "natsume yuujinchou roku tokubetsu hen S6",
        "natsume yuujinchou roku tokubetsu hen VI",
        "Natsume Yujin-cho 6 Specials",
        "natsume yujin cho 6 specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "100283-457",
    "why": "SPECIAL|wantS6|relS7|multi|refuse:no_match",
    "releaseTitle": "[ToonsHub] Natsumes Book of Friends S07E12 1080p CR WEB-DL AAC2.0 H.264 (Natsume Yuujinchou: Itsuka Yuki no Hi ni, Natsume's Book of Friends OVA, Multi-Subs)",
    "target": {
      "titles": [
        "Natsume Yuujinchou Roku Tokubetsu-hen",
        "natsume yuujinchou roku tokubetsu hen",
        "natsume yuujinchou roku tokubetsu hen 6th Season",
        "natsume yuujinchou roku tokubetsu hen Season 6",
        "natsume yuujinchou roku tokubetsu hen S6",
        "natsume yuujinchou roku tokubetsu hen VI",
        "Natsume Yujin-cho 6 Specials",
        "natsume yujin cho 6 specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100283-458",
    "why": "SPECIAL|wantS6|relS5|multi|refuse:no_match",
    "releaseTitle": "[neoHEVC] Natsume's Book of Friends [Season 5 + Specials] [BD 1080p x265 HEVC AAC] Natsume Yuujinchou Go",
    "target": {
      "titles": [
        "Natsume Yuujinchou Roku Tokubetsu-hen",
        "natsume yuujinchou roku tokubetsu hen",
        "natsume yuujinchou roku tokubetsu hen 6th Season",
        "natsume yuujinchou roku tokubetsu hen Season 6",
        "natsume yuujinchou roku tokubetsu hen S6",
        "natsume yuujinchou roku tokubetsu hen VI",
        "Natsume Yujin-cho 6 Specials",
        "natsume yujin cho 6 specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100283-459",
    "why": "SPECIAL|wantS6|relS4|multi|refuse:no_match",
    "releaseTitle": "[neoHEVC] Natsume's Book of Friends [Season 4 + OVA + Special] [BD 1080p x265 HEVC AAC] Natsume Yuujinchou Shi",
    "target": {
      "titles": [
        "Natsume Yuujinchou Roku Tokubetsu-hen",
        "natsume yuujinchou roku tokubetsu hen",
        "natsume yuujinchou roku tokubetsu hen 6th Season",
        "natsume yuujinchou roku tokubetsu hen Season 6",
        "natsume yuujinchou roku tokubetsu hen S6",
        "natsume yuujinchou roku tokubetsu hen VI",
        "Natsume Yujin-cho 6 Specials",
        "natsume yujin cho 6 specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "194447-460",
    "why": "TV_SHORT|wantS3|relS3|multi|accept",
    "releaseTitle": "[SubsPlease] Isekai Quartet S3 - 01 (1080p) [BAB1E5CA].mkv",
    "target": {
      "titles": [
        "Isekai Quartet 3",
        "isekai quartet 3",
        "isekai quartet 3rd Season",
        "isekai quartet Season 3",
        "isekai quartet S3",
        "isekai quartet III",
        "Isekai Quartet Vol.3",
        "Isekai Quartet Vol. 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 25,
      "format": "TV_SHORT",
      "latestAired": 11,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20659-461",
    "why": "OVA|wantNone|relS9|single|refuse:wrong_season",
    "releaseTitle": "[NemDiggers] Ano Natsu de Matteru - 9 [720p] [H264 AAC MP4]",
    "target": {
      "titles": [
        "Ano Natsu de Matteru Bokutachi wa Koukou",
        "ano natsu de matteru bokutachi wa koukou",
        "Ano Natsu de Matteru: Bokutachi wa Koukou Saigo no Natsu wo Sugoshinagara, Ano Natsu de Matteru.",
        "ano natsu de matteru bokutachi wa koukou saigo no natsu wo sugoshinagara ano natsu de matteru",
        "ano natsu de matteru bokutachi wa koukou saigo no natsu o sugoshinagara ano natsu de matteru",
        "Waiting in the Summer OVA",
        "waiting in the summer ova",
        "Natsumachi OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20659-462",
    "why": "OVA|wantNone|relS8|single|refuse:wrong_season",
    "releaseTitle": "[NemDiggers] Ano Natsu de Matteru - 8 [720p] [H264 AAC MP4]",
    "target": {
      "titles": [
        "Ano Natsu de Matteru Bokutachi wa Koukou",
        "ano natsu de matteru bokutachi wa koukou",
        "Ano Natsu de Matteru: Bokutachi wa Koukou Saigo no Natsu wo Sugoshinagara, Ano Natsu de Matteru.",
        "ano natsu de matteru bokutachi wa koukou saigo no natsu wo sugoshinagara ano natsu de matteru",
        "ano natsu de matteru bokutachi wa koukou saigo no natsu o sugoshinagara ano natsu de matteru",
        "Waiting in the Summer OVA",
        "waiting in the summer ova",
        "Natsumachi OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20659-463",
    "why": "OVA|wantNone|relS7|single|refuse:wrong_season",
    "releaseTitle": "[NemDiggers] Ano Natsu de Matteru - 7 [720p] [H264 AAC MP4]",
    "target": {
      "titles": [
        "Ano Natsu de Matteru Bokutachi wa Koukou",
        "ano natsu de matteru bokutachi wa koukou",
        "Ano Natsu de Matteru: Bokutachi wa Koukou Saigo no Natsu wo Sugoshinagara, Ano Natsu de Matteru.",
        "ano natsu de matteru bokutachi wa koukou saigo no natsu wo sugoshinagara ano natsu de matteru",
        "ano natsu de matteru bokutachi wa koukou saigo no natsu o sugoshinagara ano natsu de matteru",
        "Waiting in the Summer OVA",
        "waiting in the summer ova",
        "Natsumachi OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "199029-464",
    "why": "ONA|wantS5|relS5|multi|accept",
    "releaseTitle": "[ToonsHub] Rent-a-Girlfriend S05E01 1080p CR WEB-DL AAC2.0 H.264 (Multi-Subs)",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2026)",
        "rent a girlfriend 2026",
        "rent a girlfriend 2026 5th Season",
        "rent a girlfriend 2026 Season 5",
        "rent a girlfriend 2026 S5",
        "rent a girlfriend 2026 V",
        "KanoKari 5",
        "kanokari 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "199029-465",
    "why": "ONA|wantS5|relS5|multi|refuse:wrong_episode",
    "releaseTitle": "Rent a Girlfriend S05E05 Legitimate Girlfriend 1080p CR WEB-DL DUAL AAC2.0 H 264-VARYG (Kanojo, Okarishimasu 5th Season, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Rent-a-Girlfriend (2026)",
        "rent a girlfriend 2026",
        "rent a girlfriend 2026 5th Season",
        "rent a girlfriend 2026 Season 5",
        "rent a girlfriend 2026 S5",
        "rent a girlfriend 2026 V",
        "KanoKari 5",
        "kanokari 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "99363-466",
    "why": "SPECIAL|wantS5|relS5|multi|refuse:no_match",
    "releaseTitle": "Natsume Yuujinchou Go Specials - 01 | Natsume's Book of Friends Season 5 OVA [English Dub][1080p]",
    "target": {
      "titles": [
        "Natsume Yuujinchou Go Tokubetsu-hen",
        "natsume yuujinchou go tokubetsu hen",
        "natsume yuujinchou go tokubetsu hen 5th Season",
        "natsume yuujinchou go tokubetsu hen Season 5",
        "natsume yuujinchou go tokubetsu hen S5",
        "natsume yuujinchou go tokubetsu hen V",
        "Natsume's Book of Friends Go Specials",
        "natsume s book of friends go specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99363-467",
    "why": "SPECIAL|wantS5|relNone|multi|refuse:no_match",
    "releaseTitle": "[HorribleSubs] Natsume Yuujinchou Go Specials - 01 [1080p].mkv",
    "target": {
      "titles": [
        "Natsume Yuujinchou Go Tokubetsu-hen",
        "natsume yuujinchou go tokubetsu hen",
        "natsume yuujinchou go tokubetsu hen 5th Season",
        "natsume yuujinchou go tokubetsu hen Season 5",
        "natsume yuujinchou go tokubetsu hen S5",
        "natsume yuujinchou go tokubetsu hen V",
        "Natsume's Book of Friends Go Specials",
        "natsume s book of friends go specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99363-468",
    "why": "SPECIAL|wantS5|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Natsumes Book of Friends S07E12 1080p CR WEB-DL AAC2.0 H.264 (Natsume Yuujinchou: Itsuka Yuki no Hi ni, Natsume's Book of Friends OVA, Multi-Subs)",
    "target": {
      "titles": [
        "Natsume Yuujinchou Go Tokubetsu-hen",
        "natsume yuujinchou go tokubetsu hen",
        "natsume yuujinchou go tokubetsu hen 5th Season",
        "natsume yuujinchou go tokubetsu hen Season 5",
        "natsume yuujinchou go tokubetsu hen S5",
        "natsume yuujinchou go tokubetsu hen V",
        "Natsume's Book of Friends Go Specials",
        "natsume s book of friends go specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "99363-469",
    "why": "SPECIAL|wantS5|relS7|multi|refuse:no_match",
    "releaseTitle": "[ToonsHub] Natsumes Book of Friends S07E05v2 1080p NF WEB-DL AAC2.0 H.264 (Natsume Yuujinchou: Itsuka Yuki no Hi ni, Natsume's Book of Friends OVA, Multi-Subs)",
    "target": {
      "titles": [
        "Natsume Yuujinchou Go Tokubetsu-hen",
        "natsume yuujinchou go tokubetsu hen",
        "natsume yuujinchou go tokubetsu hen 5th Season",
        "natsume yuujinchou go tokubetsu hen Season 5",
        "natsume yuujinchou go tokubetsu hen S5",
        "natsume yuujinchou go tokubetsu hen V",
        "Natsume's Book of Friends Go Specials",
        "natsume s book of friends go specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99363-470",
    "why": "SPECIAL|wantS5|relS6|multi|refuse:no_match",
    "releaseTitle": "[neoHEVC] Natsume's Book of Friends [Season 6 + Specials] [BD 1080p x265 HEVC AAC] Natsume Yuujinchou Roku",
    "target": {
      "titles": [
        "Natsume Yuujinchou Go Tokubetsu-hen",
        "natsume yuujinchou go tokubetsu hen",
        "natsume yuujinchou go tokubetsu hen 5th Season",
        "natsume yuujinchou go tokubetsu hen Season 5",
        "natsume yuujinchou go tokubetsu hen S5",
        "natsume yuujinchou go tokubetsu hen V",
        "Natsume's Book of Friends Go Specials",
        "natsume s book of friends go specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "99363-471",
    "why": "SPECIAL|wantS5|relS4|multi|refuse:no_match",
    "releaseTitle": "[neoHEVC] Natsume's Book of Friends [Season 4 + OVA + Special] [BD 1080p x265 HEVC AAC] Natsume Yuujinchou Shi",
    "target": {
      "titles": [
        "Natsume Yuujinchou Go Tokubetsu-hen",
        "natsume yuujinchou go tokubetsu hen",
        "natsume yuujinchou go tokubetsu hen 5th Season",
        "natsume yuujinchou go tokubetsu hen Season 5",
        "natsume yuujinchou go tokubetsu hen S5",
        "natsume yuujinchou go tokubetsu hen V",
        "Natsume's Book of Friends Go Specials",
        "natsume s book of friends go specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "98231-472",
    "why": "TV|wantNone|relNone|multi|accept",
    "releaseTitle": "Yu-Gi-Oh! VRAINS - 1080p - Crunchyroll RIP - All Crunchyroll subtitles [ENG GER SPA POR]",
    "target": {
      "titles": [
        "Yu-Gi-Oh! Vrains",
        "yu gi oh vrains",
        "Yuu Gi Ou Vrains",
        "yuu gi ou vrains",
        "Yuu Gi Ou: Vrains",
        "Yu☆Gi☆Oh! VRAINS",
        "Yu-Gi-Oh! VRAINS"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 120,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21485-473",
    "why": "SPECIAL|wantNone|relS20|single|refuse:wrong_season",
    "releaseTitle": "[Fullmetal] One Piece Season 20 (Wano Kuni) Vol 01 - 06 [BD][1080p][HEVC 10bits]",
    "target": {
      "titles": [
        "One Piece Adventure of Nebulandia",
        "one piece adventure of nebulandia",
        "One Piece: Adventure of Nebulandia",
        "One Piece Aventura en Nebulandia",
        "one piece aventura en nebulandia",
        "One Piece",
        "one piece",
        "One Piece - Aventura en Nebulandia"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21485-474",
    "why": "SPECIAL|wantNone|relS17|single|refuse:wrong_season",
    "releaseTitle": "[df68] One Piece Season 17 (Dress Rosa) - Vol.01 [BD][1080p][x264][AC3][SUB]",
    "target": {
      "titles": [
        "One Piece Adventure of Nebulandia",
        "one piece adventure of nebulandia",
        "One Piece: Adventure of Nebulandia",
        "One Piece Aventura en Nebulandia",
        "one piece aventura en nebulandia",
        "One Piece",
        "one piece",
        "One Piece - Aventura en Nebulandia"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21485-475",
    "why": "SPECIAL|wantNone|relS6|single|refuse:wrong_season",
    "releaseTitle": "[OnePieceBD] One Piece Season 06 Voyage 01 [DVD 480p] [Dual-Audio] [AC3] [Hi10]",
    "target": {
      "titles": [
        "One Piece Adventure of Nebulandia",
        "one piece adventure of nebulandia",
        "One Piece: Adventure of Nebulandia",
        "One Piece Aventura en Nebulandia",
        "one piece aventura en nebulandia",
        "One Piece",
        "one piece",
        "One Piece - Aventura en Nebulandia"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "13093-476",
    "why": "OVA|wantNone|relS10|single|accept",
    "releaseTitle": "[IB] Nazo no Kanojo X - 01 [720p] [10bit] [AD347EB3].mkv",
    "target": {
      "titles": [
        "mgx ova",
        "nazokano ova",
        "Nazo no Kanojo X Nazo no Natsu",
        "nazo no kanojo x nazo no natsu",
        "nazo no kanojo",
        "Nazo no Kanojo X: Nazo no Natsu Matsuri",
        "nazo no kanojo x nazo no natsu matsuri",
        "Mysterious Girlfriend X Nazo no Natsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "13093-477",
    "why": "OVA|wantNone|relS10|single|refuse:no_match",
    "releaseTitle": "[HorribleSubs] Mysterious Girlfriend X - 01 [1080p].mkv",
    "target": {
      "titles": [
        "mgx ova",
        "nazokano ova",
        "Nazo no Kanojo X Nazo no Natsu",
        "nazo no kanojo x nazo no natsu",
        "nazo no kanojo",
        "Nazo no Kanojo X: Nazo no Natsu Matsuri",
        "nazo no kanojo x nazo no natsu matsuri",
        "Mysterious Girlfriend X Nazo no Natsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "13093-478",
    "why": "OVA|wantNone|relS10|single|refuse:wrong_episode",
    "releaseTitle": "[IB] Nazo no Kanojo X - 13 END [720p] [10bit] [2B1ADE57].mkv",
    "target": {
      "titles": [
        "mgx ova",
        "nazokano ova",
        "Nazo no Kanojo X Nazo no Natsu",
        "nazo no kanojo x nazo no natsu",
        "nazo no kanojo",
        "Nazo no Kanojo X: Nazo no Natsu Matsuri",
        "nazo no kanojo x nazo no natsu matsuri",
        "Mysterious Girlfriend X Nazo no Natsu"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "19109-479",
    "why": "SPECIAL|wantNone|relS4|multi|accept",
    "releaseTitle": "[NS-HAV1E] Fate/kaleid liner Prisma☆Illya S1 - S4 + OVA + SP [BD 1080p][AV1][OPUS]",
    "target": {
      "titles": [
        "Fate/kaleid liner Prisma☆Illya Short Anime",
        "fate kaleid liner prisma illya short anime",
        "Fate/kaleid liner Prisma☆Illya Specials",
        "fate kaleid liner prisma illya specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 5,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1177-480",
    "why": "OVA|wantNone|relS9|multi|accept",
    "releaseTitle": "[Obscurerips] Alien Nine/Alien 9 (480p DVDrip) (Dual Audio)",
    "target": {
      "titles": [
        "Alien Nine",
        "alien nine",
        "Alien 9",
        "alien 9"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "OVA",
      "latestAired": 4,
      "year": 2001
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "9203-481",
    "why": "SPECIAL|wantS2|relNone|multi|accept",
    "releaseTitle": "K-ON!! Ura-ON!! 8 - Fairy Tale",
    "target": {
      "titles": [
        "K-ON!! Ura-On!!",
        "k on ura on",
        "K-ON!!: Ura-On!!",
        "K-ON! Season 2 Shorts",
        "K-ON! Shorts",
        "k on season 2 shorts",
        "k on shorts",
        "k on shorts 2nd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 8,
      "format": "SPECIAL",
      "latestAired": 9,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "124641-482",
    "why": "TV|wantS10|relS3|multi|refuse:no_match",
    "releaseTitle": "[neoHEVC] Dropkick On My Devil!! X [Season 3] [BD 1080p x265 HEVC AAC] Jashin-chan Dropkick X",
    "target": {
      "titles": [
        "Dropkick on My Devil!! X",
        "Dropkick on My Devil!!",
        "dropkick on my devil x",
        "dropkick on my devil",
        "dropkick on my devil 10th Season",
        "dropkick on my devil Season 10",
        "dropkick on my devil S10",
        "dropkick on my devil X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 25,
      "format": "TV",
      "latestAired": 12,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "102598-483",
    "why": "ONA|wantNone|relS11|multi|refuse:wrong_season",
    "releaseTitle": "[GuodongSubs][Fox Spirit Matchmaker][Hu Yao Xiao Hong Niang][Season11][English][MKV][EP01-03]",
    "target": {
      "titles": [
        "Huyao Xiao Hongniang Xiasha",
        "huyao xiao hongniang xiasha",
        "Huyao Xiao Hongniang: Xiasha",
        "Enmusubi no Youko-chan",
        "enmusubi no youko chan",
        "Matchmaker",
        "matchmaker",
        "Fox Spirit Matchmaker"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "102598-484",
    "why": "ONA|wantNone|relS10|multi|refuse:wrong_season",
    "releaseTitle": "[GuodongSubs][Fox Spirit Matchmaker][Hu Yao Xiao Hong Niang][Season10][English][MKV][EP01-12]",
    "target": {
      "titles": [
        "Huyao Xiao Hongniang Xiasha",
        "huyao xiao hongniang xiasha",
        "Huyao Xiao Hongniang: Xiasha",
        "Enmusubi no Youko-chan",
        "enmusubi no youko chan",
        "Matchmaker",
        "matchmaker",
        "Fox Spirit Matchmaker"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "102598-485",
    "why": "ONA|wantNone|relS8|multi|refuse:wrong_season",
    "releaseTitle": "[GuodongSubs][Fox Spirit Matchmaker][Hu Yao Xiao Hong Niang][Season8][English][MKV][ReSeed]",
    "target": {
      "titles": [
        "Huyao Xiao Hongniang Xiasha",
        "huyao xiao hongniang xiasha",
        "Huyao Xiao Hongniang: Xiasha",
        "Enmusubi no Youko-chan",
        "enmusubi no youko chan",
        "Matchmaker",
        "matchmaker",
        "Fox Spirit Matchmaker"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "102598-486",
    "why": "ONA|wantNone|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[GuodongSubs][Fox Spirit Matchmaker][Hu Yao Xiao Hong Niang][Season7][English][MKV][ReSeed]",
    "target": {
      "titles": [
        "Huyao Xiao Hongniang Xiasha",
        "huyao xiao hongniang xiasha",
        "Huyao Xiao Hongniang: Xiasha",
        "Enmusubi no Youko-chan",
        "enmusubi no youko chan",
        "Matchmaker",
        "matchmaker",
        "Fox Spirit Matchmaker"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20962-487",
    "why": "ONA|wantS6|relNone|multi|accept",
    "releaseTitle": "Hetalia - The World Twinkle - 01 [480p]",
    "target": {
      "titles": [
        "Hetalia The World Twinkle",
        "hetalia the world twinkle",
        "Hetalia: The World Twinkle",
        "Hetalia Season 6",
        "Hetalia",
        "hetalia season 6",
        "hetalia",
        "hetalia 6th Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 15,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108942-488",
    "why": "SPECIAL|wantS3|relS3|multi|accept",
    "releaseTitle": "[Erai-raws] Shingeki no Kyojin Season 3 - 01 ~ 12 [480p][BATCH][Multiple Subtitle] [ENG][POR-BR][SPA-LA][SPA][ARA][FRE][GER][ITA][RUS]",
    "target": {
      "titles": [
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin Chimi Kyara Gekijou Rivai-han",
        "shingeki no kyojin chimi kyara gekijou rivai han",
        "shingeki no kyojin",
        "Shingeki no Kyojin: Chimi Kyara Gekijou - Rivai-han",
        "Attack on Titan Season 3 Picture Drama",
        "Attack on Titan Picture Drama"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108942-489",
    "why": "SPECIAL|wantS3|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Shingeki no Kyojin OAD - 01 ~ 08 [480p][BATCH][Multiple Subtitle] [ENG][POR-BR][SPA-LA][SPA][ARA][FRE][GER][ITA][RUS]",
    "target": {
      "titles": [
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin Chimi Kyara Gekijou Rivai-han",
        "shingeki no kyojin chimi kyara gekijou rivai han",
        "shingeki no kyojin",
        "Shingeki no Kyojin: Chimi Kyara Gekijou - Rivai-han",
        "Attack on Titan Season 3 Picture Drama",
        "Attack on Titan Picture Drama"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "108942-490",
    "why": "SPECIAL|wantS3|relS4|multi|refuse:wrong_season",
    "releaseTitle": "Attack on Titan S04 Season 4 The Final Season Specials 1080p WEBRip 10bits x265-Rapta",
    "target": {
      "titles": [
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin Chimi Kyara Gekijou Rivai-han",
        "shingeki no kyojin chimi kyara gekijou rivai han",
        "shingeki no kyojin",
        "Shingeki no Kyojin: Chimi Kyara Gekijou - Rivai-han",
        "Attack on Titan Season 3 Picture Drama",
        "Attack on Titan Picture Drama"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "108942-491",
    "why": "SPECIAL|wantS3|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Attack on Titan - Season THE FINAL CHAPTERS Special 2 (AMZN 720p x264 AAC) [Multi-Subs] (Shingeki no Kyojin: The Final Season Part 3 Special 2)",
    "target": {
      "titles": [
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin Chimi Kyara Gekijou Rivai-han",
        "shingeki no kyojin chimi kyara gekijou rivai han",
        "shingeki no kyojin",
        "Shingeki no Kyojin: Chimi Kyara Gekijou - Rivai-han",
        "Attack on Titan Season 3 Picture Drama",
        "Attack on Titan Picture Drama"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "141352-492",
    "why": "ONA|wantNone|relS1|single|refuse:wrong_episode",
    "releaseTitle": "[Anime Time] The Seven Deadly Sins Complete Series (Season 01 - 04+OVAs+OADs+Movies) [BD] [Dual Audio][1080p][HEVC 10bit x265][Eng Sub] Nanatsu No Taizai",
    "target": {
      "titles": [
        "The Seven Deadly Sins Grudge of Edinburgh",
        "the seven deadly sins grudge of edinburgh",
        "The Seven Deadly Sins: Grudge of Edinburgh Part 1",
        "The Seven Deadly Sins: Grudge of Edinburgh",
        "the seven deadly sins grudge of edinburgh part 1",
        "Nanatsu no Taizai Ensa no Edinburgh",
        "nanatsu no taizai ensa no edinburgh",
        "Nanatsu no Taizai Ensa no Edinburgh Zenpen"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "158871-493",
    "why": "TV|wantS20|relS20|single|refuse:no_match",
    "releaseTitle": "Pokemon S20E001 The Pendant That Starts It All Part 1 1080p AMZN WEB-DL DDP",
    "target": {
      "titles": [
        "Pokémon Horizons The Series",
        "pokemon horizons the series",
        "pokemon horizons 20th Season",
        "pokemon horizons Season 20",
        "pokemon horizons S20",
        "Pokémon Horizons: The Series",
        "Pocket Monsters (2023)",
        "pocket monsters 2023"
      ],
      "nextEpisode": 1,
      "seasonHint": 20,
      "absoluteEpisode": 1223,
      "format": "TV",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "158871-494",
    "why": "TV|wantS20|relNone|single|accept",
    "releaseTitle": "[Some-Stuffs] Pocket Monsters (2023) 001-025 (1080p) (Chapter 1 - Liko and Roy Set Off)",
    "target": {
      "titles": [
        "Pokémon Horizons The Series",
        "pokemon horizons the series",
        "pokemon horizons 20th Season",
        "pokemon horizons Season 20",
        "pokemon horizons S20",
        "Pokémon Horizons: The Series",
        "Pocket Monsters (2023)",
        "pocket monsters 2023"
      ],
      "nextEpisode": 1,
      "seasonHint": 20,
      "absoluteEpisode": 1223,
      "format": "TV",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "7805-495",
    "why": "ONA|wantNone|relS5|single|refuse:wrong_season",
    "releaseTitle": "Baka to Test to Shoukanjuu 05 - Maps and Treasures and Striker Sigma V",
    "target": {
      "titles": [
        "Baka and Test",
        "baka and test",
        "Baka and Test - Summon the Beasts: Christmas Special",
        "baka and test summon the beasts christmas special",
        "Baka to Test to Shoukanjuu Mondai Christmas ni Tsuite",
        "baka to test to shoukanjuu mondai christmas ni tsuite",
        "Baka to Test to Shoukanjuu Mondai",
        "baka to test to shoukanjuu mondai"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "105401-496",
    "why": "ONA|wantS3|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "[GuodongSubs][The Outcast][Yi Ren Zhi Xia][Season3][Hardsub][EP003][Chinese Dub][English][WEBRIP]",
    "target": {
      "titles": [
        "Hitori no Shita The Outcast 3",
        "hitori no shita the outcast 3",
        "hitori no shita 3rd Season",
        "hitori no shita Season 3",
        "hitori no shita S3",
        "hitori no shita III",
        "hitori no shita",
        "Hitori no Shita: The Outcast 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 8,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "756-497",
    "why": "ONA|wantNone|relS1|single|refuse:wrong_episode",
    "releaseTitle": "WANDANCE S01E07 Wandas Pre-High School Days 1080p DSNP WEB-DL MULTi AAC2.0 H 264-VARYG (Multi-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "School Days",
        "school days",
        "School Days ONA",
        "school days ona"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2005
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "12673-498",
    "why": "SPECIAL|wantNone|relS9|single|refuse:no_match",
    "releaseTitle": "[NemDiggers] Papa no Iukoto wo Kikinasai! - 9 [720p] [H264 AAC MP4]",
    "target": {
      "titles": [
        "Papa no Iukoto wo Kikinasai! Pokkapoka",
        "papa no iukoto wo kikinasai pokkapoka",
        "papa no iukoto o kikinasai pokkapoka",
        "Papa no Iukoto wo Kikinasai!: Pokkapoka",
        "Papakiki Special",
        "papakiki special",
        "Listen to Me",
        "listen to me"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "12673-499",
    "why": "SPECIAL|wantNone|relS7|single|refuse:no_match",
    "releaseTitle": "[NemDiggers] Papa no Iukoto wo Kikinasai! - 7 [720p] [H264 AAC MP4]",
    "target": {
      "titles": [
        "Papa no Iukoto wo Kikinasai! Pokkapoka",
        "papa no iukoto wo kikinasai pokkapoka",
        "papa no iukoto o kikinasai pokkapoka",
        "Papa no Iukoto wo Kikinasai!: Pokkapoka",
        "Papakiki Special",
        "papakiki special",
        "Listen to Me",
        "listen to me"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "190840-500",
    "why": "TV|wantS6|relS6|multi|refuse:wrong_episode",
    "releaseTitle": "[Erai-raws] Kingdom 6th Season - 06 (JN) [1080p CR WEBRip HEVC AAC][MultiSub][94CB3208]",
    "target": {
      "titles": [
        "Kingdom S6",
        "Kingdom",
        "kingdom s6",
        "kingdom",
        "kingdom 6th Season",
        "kingdom Season 6",
        "kingdom S6",
        "kingdom VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 143,
      "format": "TV",
      "latestAired": 13,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "100635-501",
    "why": "TV_SHORT|wantS25|relNone|multi|accept",
    "releaseTitle": "25歳の女子高生 完全版(18禁版) 25-sai no Joshikousei Complete Edition ep 01-12 (BD Hi10P 1920x1080 WV)",
    "target": {
      "titles": [
        "25-sai no Joshikousei",
        "25 sai no joshikousei",
        "25 sai no joshikousei 25th Season",
        "25 sai no joshikousei Season 25",
        "25 sai no joshikousei S25",
        "25-Year-Old High School Girl I Wouldn't Do",
        "25 year old high school girl i wouldn t do",
        "25 year old high school girl i wouldn t do 25th Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 25,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21473-502",
    "why": "TV_SHORT|wantS3|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 3",
        "yami shibai 3",
        "yami shibai 3rd Season",
        "yami shibai Season 3",
        "yami shibai S3",
        "yami shibai III",
        "Yami Shibai Vol.3",
        "Yami Shibai Vol. 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 27,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21473-503",
    "why": "TV_SHORT|wantS3|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "[DeadFish] Yami Shibai 3rd Season - 03 [720p][AAC].mp4",
    "target": {
      "titles": [
        "Yami Shibai 3",
        "yami shibai 3",
        "yami shibai 3rd Season",
        "yami shibai Season 3",
        "yami shibai S3",
        "yami shibai III",
        "Yami Shibai Vol.3",
        "Yami Shibai Vol. 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 27,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "12669-504",
    "why": "SPECIAL|wantS2|relNone|multi|refuse:no_match",
    "releaseTitle": "[DB] Amagami SS (Complete Series+Specials+OVAs) [10bit BD1080p][HEVC-x265]",
    "target": {
      "titles": [
        "Amagami SS+ plus Specials",
        "amagami ss+ plus specials",
        "amagami ss+ plus specials 2nd Season",
        "amagami ss+ plus specials Season 2",
        "amagami ss+ plus specials S2",
        "amagami ss+ plus specials II",
        "Amagami SS Dai Ni Ki Specials",
        "amagami ss dai ni ki specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 6,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "18849-505",
    "why": "SPECIAL|wantNone|relS7|single|refuse:wrong_season",
    "releaseTitle": "[ToonsHub] Natsumes Book of Friends S07E12 1080p CR WEB-DL AAC2.0 H.264 (Natsume Yuujinchou: Itsuka Yuki no Hi ni, Natsume's Book of Friends OVA, Multi-Subs)",
    "target": {
      "titles": [
        "nyc ova",
        "Nyanko-sensei & the First Errand",
        "nyanko sensei and the first errand",
        "Natsume's Book of Friends Nyanko-sensei & The First",
        "natsume s book of friends nyanko sensei and the first",
        "Natsume's Book of Friends: Nyanko-sensei & The First Errand",
        "natsume s book of friends nyanko sensei and the first errand",
        "Natsume Yuujinchou Nyanko-sensei to Hajimete no"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "116147-506",
    "why": "TV_SHORT|wantS3|relS1|multi|refuse:wrong_season",
    "releaseTitle": "Studio Apartment Good Lighting Angel Included S01E01 Towa and Shintaro 1080p CR WEB-DL AAC2.0 H 264-VARYG (One Room, Hiatari Futsuu, Tenshi-tsuki., Multi-Subs)",
    "target": {
      "titles": [
        "One Room S3",
        "One Room",
        "one room s3",
        "one room",
        "one room 3rd Season",
        "one room Season 3",
        "one room S3",
        "one room III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 25,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "140291-507",
    "why": "ONA|wantS1|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Disney Twisted-Wonderland: Episode of Heartslabyul - 01 [1080p DSNP WEBRip HEVC AAC][MultiSub][CC926A01]",
    "target": {
      "titles": [
        "Disney Twisted-Wonderland the Animation",
        "disney twisted wonderland the animation",
        "Disney: Twisted-Wonderland the Animation - Episode of Heartslabyul",
        "disney twisted wonderland the animation episode of heartslabyul",
        "Disney Twisted-Wonderland The Animation",
        "Disney Twisted-Wonderland: The Animation",
        "Disney Twisted-Wonderland: THE ANIMATION - Season 1: EPISODE of HEARTSLABYUL",
        "Disney Twisted-Wonderland: THE ANIMATION - : EPISODE of HEARTSLABYUL"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 8,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "140291-508",
    "why": "ONA|wantS1|relS1|multi|accept",
    "releaseTitle": "[torta] Disney Twisted-Wonderland (Season 01) [1080p][HEVC x265 10bit][Dual-Audio]",
    "target": {
      "titles": [
        "Disney Twisted-Wonderland the Animation",
        "disney twisted wonderland the animation",
        "Disney: Twisted-Wonderland the Animation - Episode of Heartslabyul",
        "disney twisted wonderland the animation episode of heartslabyul",
        "Disney Twisted-Wonderland The Animation",
        "Disney Twisted-Wonderland: The Animation",
        "Disney Twisted-Wonderland: THE ANIMATION - Season 1: EPISODE of HEARTSLABYUL",
        "Disney Twisted-Wonderland: THE ANIMATION - : EPISODE of HEARTSLABYUL"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 8,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10834-509",
    "why": "SPECIAL|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "[JacobSwaggedUp] Baka to Test to Shoukanjuu Ni! | Baka & Test – Summon the Beasts 2 [Season 2] (BD 1280x720) [MP4 Batch]",
    "target": {
      "titles": [
        "Baka to Test to Shoukanjuu SPINOUT! Sore ga Bokura no",
        "baka to test to shoukanjuu spinout sore ga bokura no",
        "Baka to Test to Shoukanjuu: SPINOUT! Sore ga Bokura no Nichijou",
        "baka to test to shoukanjuu spinout sore ga bokura no nichijou",
        "Baka and Test Summon the Beasts",
        "baka and test summon the beasts",
        "Baka and Test",
        "baka and test"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 6,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "199112-510",
    "why": "TV|wantNone|relS1|multi|refuse:no_match",
    "releaseTitle": "[DKB] Watashi ga Koibito ni Nareru Wake Nai jan, Muri Muri! (※Muri ja Nakatta!?) - S01E13 [1080p][HEVC x265 10bit][Multi-Subs][weekly]",
    "target": {
      "titles": [
        "Watashi ga Koibito ni Nareru Wake Nai jan Muri Muri! (※Muri",
        "watashi ga koibito ni nareru wake nai jan muri muri ※muri",
        "Watashi ga Koibito ni Nareru Wake Nai jan, Muri Muri! (※Muri ja Nakatta!?): Next Shine!",
        "watashi ga koibito ni nareru wake nai jan muri muri ※muri ja nakatta next shine",
        "~Next Shine~",
        "next shine",
        "There's No Freaking Way I'll Be Your Lover! Unless… ~Next Shine~",
        "there s no freaking way i ll be your lover unless next shine"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 13,
      "format": "TV",
      "latestAired": 5,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "882-511",
    "why": "MOVIE|wantNone|relS4|single|accept",
    "releaseTitle": "[B0NES] Yu Yu Hakusho (1992) S01-S04 + Sp + Movie [1080p Bluray AV1 10bit Opus 5.1 Dual Audio] (Yuu Yuu Hakusho)",
    "target": {
      "titles": [
        "Yuu Yuu Hakusho (1993)",
        "yuu yuu hakusho 1993",
        "Yu Yu Hakusho The Movie",
        "yu yu hakusho the movie",
        "Yu Yu Hakusho: The Movie",
        "Yuu☆Yuu☆Hakusho The Golden Seal",
        "yuu yuu hakusho the golden seal",
        "Yuu☆Yuu☆Hakusho: The Golden Seal"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1993
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1066-512",
    "why": "SPECIAL|wantNone|relS4|multi|refuse:wrong_season",
    "releaseTitle": "[Ruffian-Zero-Raws] Shakugan No Shana S OVA 4",
    "target": {
      "titles": [
        "Shakugan no Shana Specials",
        "shakugan no shana specials",
        "Shana Specials",
        "shana specials",
        "Shana of the Burning Eyes Specials",
        "shana of the burning eyes specials",
        "Shakugan no Shana-tan",
        "shakugan no shana tan"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 4,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "154983-513",
    "why": "ONA|wantS5|relNone|multi|accept",
    "releaseTitle": "[SRW] Aggressive Retsuko (Aggretsuko) [1080p HEVC 10bit] [Dual-Audio] [Multi-Subs]",
    "target": {
      "titles": [
        "aggretsuko5",
        "aggretsuko5 5th Season",
        "aggretsuko5 Season 5",
        "aggretsuko5 S5",
        "aggretsuko5 V",
        "Aggretsuko Season 5",
        "Aggretsuko",
        "aggretsuko season 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20686-514",
    "why": "OVA|wantNone|relS12|single|refuse:no_match",
    "releaseTitle": "[Madao]Toaru Kagaku no Railgun S 12 1080p",
    "target": {
      "titles": [
        "Toaru: Railgun S OVA",
        "toaru railgun s ova",
        "A Certain Scientific Railgun S All the Important",
        "a certain scientific railgun s all the important",
        "A Certain Scientific Railgun S: All the Important Things I Learned in a Bathhouse",
        "a certain scientific railgun s all the important things i learned in a bathhouse",
        "Toaru Kagaku no Railgun S Daiji na Koto wa",
        "toaru kagaku no railgun s daiji na koto wa"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20686-515",
    "why": "OVA|wantNone|relS11|single|refuse:no_match",
    "releaseTitle": "[Madao]Toaru Kagaku no Railgun S 11 1080p",
    "target": {
      "titles": [
        "Toaru: Railgun S OVA",
        "toaru railgun s ova",
        "A Certain Scientific Railgun S All the Important",
        "a certain scientific railgun s all the important",
        "A Certain Scientific Railgun S: All the Important Things I Learned in a Bathhouse",
        "a certain scientific railgun s all the important things i learned in a bathhouse",
        "Toaru Kagaku no Railgun S Daiji na Koto wa",
        "toaru kagaku no railgun s daiji na koto wa"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20686-516",
    "why": "OVA|wantNone|relS9|single|refuse:no_match",
    "releaseTitle": "[Madao]Toaru Kagaku no Railgun S 09 1080p",
    "target": {
      "titles": [
        "Toaru: Railgun S OVA",
        "toaru railgun s ova",
        "A Certain Scientific Railgun S All the Important",
        "a certain scientific railgun s all the important",
        "A Certain Scientific Railgun S: All the Important Things I Learned in a Bathhouse",
        "a certain scientific railgun s all the important things i learned in a bathhouse",
        "Toaru Kagaku no Railgun S Daiji na Koto wa",
        "toaru kagaku no railgun s daiji na koto wa"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "100780-517",
    "why": "ONA|wantS2|relS4|multi|accept",
    "releaseTitle": "[Sav1or] Ginga Eiyuu Densetsu: Die Neue These (Legend of the Galactic Heroes: The New Thesis) Seasons S1 + S2 + S3 + S4 [1080p][AV1][OPUS][Dual Audio]",
    "target": {
      "titles": [
        "Legend of the Galactic Heroes Die Neue These",
        "legend of the galactic heroes die neue these",
        "legend of the galactic heroes",
        "Legend of the Galactic Heroes: Die Neue These Second",
        "legend of the galactic heroes die neue these second",
        "Ginga Eiyuu Densetsu Die Neue These",
        "ginga eiyuu densetsu die neue these",
        "ginga eiyuu densetsu die neue these 2nd Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "18121-518",
    "why": "TV_SHORT|wantNone|relS2|multi|accept",
    "releaseTitle": "[Commie] Teekyuu 2 [13-24] [BD 720p AAC]",
    "target": {
      "titles": [
        "Teekyuu 2",
        "teekyuu 2",
        "Te-kyuu 2",
        "te kyuu 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "16468-519",
    "why": "SPECIAL|wantNone|relS1|multi|accept",
    "releaseTitle": "[ToonsHub] One Piece S01E01-16 1080p NF WEB-DL MULTi AAC2.0 H.264 (REMASTERED, Multi-Audio, Multi-Subs) [BATCH]",
    "target": {
      "titles": [
        "ONE PIECE FILM Z GLORIOUS ISLAND",
        "one piece film z glorious island",
        "ONE PIECE FILM: Z - GLORIOUS ISLAND",
        "One Piece Glorious Island",
        "one piece glorious island",
        "One Piece: Glorious Island",
        "One Piece Special Glorious Island",
        "one piece special glorious island"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "16468-520",
    "why": "SPECIAL|wantNone|relS14|multi|refuse:no_match",
    "releaseTitle": "[Zoku] One Piece - Season 14 Voyage 11 (1013-1024+Specials) [720p] [English Dub] [CR]",
    "target": {
      "titles": [
        "ONE PIECE FILM Z GLORIOUS ISLAND",
        "one piece film z glorious island",
        "ONE PIECE FILM: Z - GLORIOUS ISLAND",
        "One Piece Glorious Island",
        "one piece glorious island",
        "One Piece: Glorious Island",
        "One Piece Special Glorious Island",
        "one piece special glorious island"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "101830-521",
    "why": "OVA|wantNone|relS10|single|refuse:wrong_season",
    "releaseTitle": "Golden Kamuy S10E01 The Bodyguard of Barato-Terror The Mysterious Giant Bird 1080p CR WEB-DL AAC2.0 H 264-VARYG (Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "Golden Kamuy OVA",
        "golden kamuy ova",
        "Barato no Youjinbou",
        "barato no youjinbou",
        "The Bodyguard of Barato",
        "the bodyguard of barato",
        "Kaiki! Nazo no Kyodai Tori",
        "kaiki nazo no kyodai tori"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "383-522",
    "why": "TV_SHORT|wantS1|relS1|multi|refuse:no_match",
    "releaseTitle": "[BDRIP]ギャラクシーエンジェル 第1-4期(無印+A+AA+S+X)/Galaxy Angel Season1-4 全126話+映像特典(1080p HEVC 10bit FLAC softSub(chi+eng) chap)[softsub:chinese+english][新人募集]",
    "target": {
      "titles": [
        "Galaxy Angel",
        "galaxy angel"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 25,
      "year": 2001
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "97890-523",
    "why": "TV_SHORT|wantS4|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 4",
        "yami shibai 4",
        "yami shibai 4th Season",
        "yami shibai Season 4",
        "yami shibai S4",
        "yami shibai IV",
        "Yami Shibai Vol.4",
        "Yami Shibai Vol. 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 40,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "97890-524",
    "why": "TV_SHORT|wantS4|relS4|multi|accept",
    "releaseTitle": "[BakedFsh] Yami Shibai 4th Season - 01 [720p][AAC].mp4",
    "target": {
      "titles": [
        "Yami Shibai 4",
        "yami shibai 4",
        "yami shibai 4th Season",
        "yami shibai Season 4",
        "yami shibai S4",
        "yami shibai IV",
        "Yami Shibai Vol.4",
        "Yami Shibai Vol. 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 40,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "97890-525",
    "why": "TV_SHORT|wantS4|relS4|multi|refuse:wrong_episode",
    "releaseTitle": "[BakedFsh] Yami Shibai 4th Season - 04 [720p][AAC].mp4",
    "target": {
      "titles": [
        "Yami Shibai 4",
        "yami shibai 4",
        "yami shibai 4th Season",
        "yami shibai Season 4",
        "yami shibai S4",
        "yami shibai IV",
        "Yami Shibai Vol.4",
        "Yami Shibai Vol. 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 40,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "6548-526",
    "why": "MUSIC|wantNone|relNone|single|refuse:no_match",
    "releaseTitle": "[-__-'] Tengen Toppa Gurren Lagann 01 [BD 1080p AAC] [BB14684A].mkv",
    "target": {
      "titles": [
        "TTGL: Kirameki Youko Box - Pieces of Sweet Stars",
        "ttgl kirameki youko box pieces of sweet stars",
        "Gurren Lagann Sparkle Youko Box Pieces of Sweet",
        "gurren lagann sparkle youko box pieces of sweet",
        "Gurren Lagann Sparkle Youko Box: Pieces of Sweet Stars",
        "gurren lagann sparkle youko box pieces of sweet stars",
        "Tengen Toppa Gurren Lagann Kirameki★Yoko BOX Pieces",
        "tengen toppa gurren lagann kirameki yoko box pieces"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "6548-527",
    "why": "MUSIC|wantNone|relS1|single|accept",
    "releaseTitle": "[misc72] Tengen Toppa Gurren Lagann Season 1 v2 (BD 1080p HEVC Opus 2.0) [Dual-Audio]",
    "target": {
      "titles": [
        "TTGL: Kirameki Youko Box - Pieces of Sweet Stars",
        "ttgl kirameki youko box pieces of sweet stars",
        "Gurren Lagann Sparkle Youko Box Pieces of Sweet",
        "gurren lagann sparkle youko box pieces of sweet",
        "Gurren Lagann Sparkle Youko Box: Pieces of Sweet Stars",
        "gurren lagann sparkle youko box pieces of sweet stars",
        "Tengen Toppa Gurren Lagann Kirameki★Yoko BOX Pieces",
        "tengen toppa gurren lagann kirameki yoko box pieces"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "122671-528",
    "why": "ONA|wantS5|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Queen Medusa] Quanzhi Fashi S07E01 (73) [4K SUHD HEVC 10bit Tencent WEBRip HIFI 2.1, DDP2.0 & AAC 2.0] (Full-Time Magister)",
    "target": {
      "titles": [
        "Full-Time Magister Season 5",
        "Full-Time Magister",
        "full time magister season 5",
        "full time magister",
        "full time magister 5th Season",
        "full time magister Season 5",
        "full time magister S5",
        "full time magister V"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "540-529",
    "why": "OVA|wantS2|relS5|multi|refuse:no_match",
    "releaseTitle": "Tenchi Muyo! Ryo-Ohki S1-S5 (BDRip 1440x1080p x265 HEVC TrueHD FLACx2 5.1x2+2.0)(Dual Audio)[sxales]",
    "target": {
      "titles": [
        "tenchi ova 2",
        "tenchi ova 2nd Season",
        "tenchi ova Season 2",
        "tenchi ova S2",
        "tenchi ova II",
        "tenchi ova Vol.2",
        "tenchi ova Vol. 2",
        "tenchi ova Volume 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 1994
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "9598-530",
    "why": "TV_SHORT|wantS1|relNone|multi|refuse:no_match",
    "releaseTitle": "[HorribleSubs] Haiyore! Nyaruko-san W - 01-12 [1080p] (Unofficial Batch)",
    "target": {
      "titles": [
        "Haiyore! Nyaruko-san TV (2010)",
        "haiyore nyaruko san tv 2010",
        "Haiyoru! Nyaruani Remember My Love(craft-sensei)",
        "haiyoru nyaruani remember my love craft sensei",
        "Haiyoru! Nyaruani: Remember My Love(craft-sensei)",
        "Haiyoru! Nyaruani Remember My Mr.",
        "haiyoru nyaruani remember my mr",
        "Haiyoru! Nyaruani: Remember My Mr. Lovecraft"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 11,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "98866-531",
    "why": "TV_SHORT|wantS3|relNone|multi|refuse:no_match",
    "releaseTitle": "Yama no Susume Complete (BD HEVC 1920x1080 FLAC) - YuushaNi",
    "target": {
      "titles": [
        "Yama no Susume Third Season",
        "yama no susume third season",
        "yama no susume third season 3rd Season",
        "yama no susume third season Season 3",
        "yama no susume third season S3",
        "yama no susume third season III",
        "Encouragement of Climb Season 3",
        "Encouragement of Climb"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 41,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "98866-532",
    "why": "TV_SHORT|wantS3|relNone|multi|accept",
    "releaseTitle": "[WBDP] Yama no Susume / Encouragement of Climb (Complete) (S1 S2 OVAs S3) [BD][1080p-FLAC][HEVC]",
    "target": {
      "titles": [
        "Yama no Susume Third Season",
        "yama no susume third season",
        "yama no susume third season 3rd Season",
        "yama no susume third season Season 3",
        "yama no susume third season S3",
        "yama no susume third season III",
        "Encouragement of Climb Season 3",
        "Encouragement of Climb"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 41,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98866-533",
    "why": "TV_SHORT|wantS3|relS3|multi|refuse:no_match",
    "releaseTitle": "[PuyaSubs!] Yama no Susume 3 [720p][Batch]",
    "target": {
      "titles": [
        "Yama no Susume Third Season",
        "yama no susume third season",
        "yama no susume third season 3rd Season",
        "yama no susume third season Season 3",
        "yama no susume third season S3",
        "yama no susume third season III",
        "Encouragement of Climb Season 3",
        "Encouragement of Climb"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 41,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "98978-534",
    "why": "TV_SHORT|wantS5|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 5",
        "yami shibai 5",
        "yami shibai 5th Season",
        "yami shibai Season 5",
        "yami shibai S5",
        "yami shibai V",
        "Yami Shibai Vol.5",
        "Yami Shibai Vol. 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 53,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98978-535",
    "why": "TV_SHORT|wantS5|relS5|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 5 - 01 ~ 13 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 5",
        "yami shibai 5",
        "yami shibai 5th Season",
        "yami shibai Season 5",
        "yami shibai S5",
        "yami shibai V",
        "Yami Shibai Vol.5",
        "Yami Shibai Vol. 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 53,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98978-536",
    "why": "TV_SHORT|wantS5|relS5|multi|refuse:no_match",
    "releaseTitle": "[AnimeRG] Yamishibai Japanese Ghost Stories 5- 5 [1280x720] [Multi Sub] [Pseudo-Bitch].mkv",
    "target": {
      "titles": [
        "Yami Shibai 5",
        "yami shibai 5",
        "yami shibai 5th Season",
        "yami shibai Season 5",
        "yami shibai S5",
        "yami shibai V",
        "Yami Shibai Vol.5",
        "Yami Shibai Vol. 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 53,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20444-537",
    "why": "TV_SHORT|wantNone|relS3|multi|accept",
    "releaseTitle": "[Erai-raws] Teekyuu 3 - 01 ~ 12 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Teekyuu 3",
        "teekyuu 3"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 25,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "1003-538",
    "why": "SPECIAL|wantS26|relS2|multi|refuse:no_match",
    "releaseTitle": "[Tenrai-Sensei] Ah! My Goddess! (Aa! Megami-Sama) S1+S2+Movie+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]",
    "target": {
      "titles": [
        "Aa! Megami-sama! Specials",
        "aa megami sama specials",
        "aa megami sama specials 26th Season",
        "aa megami sama specials Season 26",
        "aa megami sama specials S26",
        "Oh! My Goddess Specials",
        "oh my goddess specials",
        "oh my goddess specials 26th Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 26,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2005
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "1003-539",
    "why": "SPECIAL|wantS26|relS1|multi|refuse:no_match",
    "releaseTitle": "[sandoe41] Ah! My Goddess - S01-02 TV Release 540p mp4 + Extras (Complete)",
    "target": {
      "titles": [
        "Aa! Megami-sama! Specials",
        "aa megami sama specials",
        "aa megami sama specials 26th Season",
        "aa megami sama specials Season 26",
        "aa megami sama specials S26",
        "Oh! My Goddess Specials",
        "oh my goddess specials",
        "oh my goddess specials 26th Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 26,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2005
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "1003-540",
    "why": "SPECIAL|wantS26|relNone|multi|accept",
    "releaseTitle": "[TODO] Aa! Megami-sama! (1993 OVA)",
    "target": {
      "titles": [
        "Aa! Megami-sama! Specials",
        "aa megami sama specials",
        "aa megami sama specials 26th Season",
        "aa megami sama specials Season 26",
        "aa megami sama specials S26",
        "Oh! My Goddess Specials",
        "oh my goddess specials",
        "oh my goddess specials 26th Season"
      ],
      "nextEpisode": 1,
      "seasonHint": 26,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2005
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "107764-541",
    "why": "MUSIC|wantNone|relNone|multi|accept",
    "releaseTitle": "aiko - Koi wo Shita no wa (Koe no Katachi) (BDRip 1920x1080 FLAC)",
    "target": {
      "titles": [
        "Koe no Katachi Specials",
        "koe no katachi specials",
        "A Silent Voice Specials",
        "a silent voice specials",
        "Koi wo Shita no wa",
        "koi wo shita no wa",
        "koi o shita no wa",
        "Speed of Youth"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "2198-542",
    "why": "SPECIAL|wantNone|relS2|multi|refuse:no_match",
    "releaseTitle": "[Tenrai-Sensei] Ah! My Goddess! (Aa! Megami-Sama) S1+S2+Movie+OVAs [BD][1080p][HEVC 10bit x265][Dual Audio]",
    "target": {
      "titles": [
        "Oh! My Goddess Flights of Fancy",
        "oh my goddess flights of fancy",
        "Oh! My Goddess: Flights of Fancy Specials",
        "oh my goddess flights of fancy specials",
        "Aa! Megami-sama! Sorezore no Tsubasa",
        "aa megami sama sorezore no tsubasa",
        "Aa! Megami-sama!: Sorezore no Tsubasa Specials",
        "aa megami sama sorezore no tsubasa specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2007
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "2198-543",
    "why": "SPECIAL|wantNone|relS1|multi|refuse:no_match",
    "releaseTitle": "Ah! My Goddess (2005) S01 Specials [1080p x265 HEVC 10bit BluRay Dual Audio AAC] [Prof]",
    "target": {
      "titles": [
        "Oh! My Goddess Flights of Fancy",
        "oh my goddess flights of fancy",
        "Oh! My Goddess: Flights of Fancy Specials",
        "oh my goddess flights of fancy specials",
        "Aa! Megami-sama! Sorezore no Tsubasa",
        "aa megami sama sorezore no tsubasa",
        "Aa! Megami-sama!: Sorezore no Tsubasa Specials",
        "aa megami sama sorezore no tsubasa specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2007
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "211711-544",
    "why": "SPECIAL|wantNone|relS6|single|accept",
    "releaseTitle": "[LostYears] My Hero Academia - S00E15 v2 - U.A. Heroes Battle (WEB 1080p x264 AAC) [Dual-Audio] | Boku no Hero Academia: UA Heroes Battle S06 OVA",
    "target": {
      "titles": [
        "My Hero Academia I am a hero",
        "my hero academia i am a hero",
        "My Hero Academia: I am a hero too",
        "my hero academia i am a hero too",
        "Boku no Hero Academia I am a hero",
        "boku no hero academia i am a hero",
        "Boku no Hero Academia: I am a hero too",
        "boku no hero academia i am a hero too"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "211711-545",
    "why": "SPECIAL|wantNone|relS10|single|refuse:wrong_season",
    "releaseTitle": "My Hero Academia S10E01 My Hero Academia I am a hero too 1080p CR WEB-DL DUAL AAC2.0 H.264-VARYG (Boku no Hero Academia, Dual-Audio, Multi-Subs)",
    "target": {
      "titles": [
        "My Hero Academia I am a hero",
        "my hero academia i am a hero",
        "My Hero Academia: I am a hero too",
        "my hero academia i am a hero too",
        "Boku no Hero Academia I am a hero",
        "boku no hero academia i am a hero",
        "Boku no Hero Academia: I am a hero too",
        "boku no hero academia i am a hero too"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "97853-546",
    "why": "ONA|wantS2|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[LostYears] Mobile Suit Gundam - The Witch from Mercury - S01E01 (WEB 1080p x265 10-bit AAC E-AC-3) [Dual Audio] | (Kidou Senshi Gundam: Suisei no Majo)",
    "target": {
      "titles": [
        "Gundam Thunderbolt (2017)",
        "gundam thunderbolt 2017",
        "Gundam: Thunderbolt (2017)",
        "Mobile Suit Gundam Thunderbolt (2017)",
        "mobile suit gundam thunderbolt 2017",
        "mobile suit gundam",
        "Mobile Suit Gundam: Thunderbolt (2017)",
        "Kidou Senshi Gundam Thunderbolt 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 4,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "134413-547",
    "why": "OVA|wantS2|relS3|multi|accept",
    "releaseTitle": "[SavI0r] Yuru Camp△ (Laid-Back Camp) Seasons S1 + S2 + S3 + Movie + OVAs [BD][1080p][AV1][OPUS][Dual Audio]",
    "target": {
      "titles": [
        "Yuru Camp△ SEASON 2 OVA",
        "Yuru Camp△ OVA",
        "yuru camp△ season 2 ova",
        "yuru camp△ ova",
        "yuru camp△ ova 2nd Season",
        "yuru camp△ ova Season 2",
        "yuru camp△ ova S2",
        "yuru camp△ ova II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "134623-548",
    "why": "TV|wantS6|relS3|multi|refuse:no_match",
    "releaseTitle": "Lupin III - Part 6 (2021) (BDRip 1920x1080p x265 HEVC OPUS 2.0)(Dual Audio)[MICO XD]",
    "target": {
      "titles": [
        "Lupin the 3rd Part 6",
        "lupin the 3rd part 6",
        "lupin the 3rd 6th Season",
        "lupin the 3rd Season 6",
        "lupin the 3rd S6",
        "lupin the 3rd VI",
        "lupin the 3rd Part 6",
        "lupin the 3rd Cour 6"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 280,
      "format": "TV",
      "latestAired": 25,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "1729-549",
    "why": "OVA|wantS3|relS3|multi|refuse:no_match",
    "releaseTitle": "Maria.Sama.Ga.Miteru.S03.MULTISub[FRE][ENG][CHI].1080p.BDRip.CUSTOM.x264.PCM-KuroNeko - Maria Watches Over Us 3rd VOSTFR VOSTEN マリア様がみてる〜３rd〜",
    "target": {
      "titles": [
        "Maria Watches Over Us 3rd Season OVA",
        "Maria Watches Over Us OVA",
        "maria watches over us 3rd season ova",
        "maria watches over us ova",
        "maria watches over us ova 3rd Season",
        "maria watches over us ova Season 3",
        "maria watches over us ova S3",
        "maria watches over us ova III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 5,
      "year": 2006
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "18099-550",
    "why": "TV_SHORT|wantS3|relS3|multi|accept",
    "releaseTitle": "[X5-452] Recorder & Randsell Mi☆ - S3 [Webrip][SD][x265][Opus][multisubs en.es.fr.pt][Vostfr]",
    "target": {
      "titles": [
        "Recorder to Ransel Mi",
        "recorder to ransel mi",
        "recorder to ransel mi 3rd Season",
        "recorder to ransel mi Season 3",
        "recorder to ransel mi S3",
        "recorder to ransel mi III",
        "Recorder and Randsell (3)",
        "recorder and randsell 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 27,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "8348-551",
    "why": "SPECIAL|wantS2|relS1|multi|refuse:no_match",
    "releaseTitle": "[Mehul] Gurren Lagann S01 (BD 1080p HEVC 10-bit Opus) [Dual-Audio] | Tengen Toppa Gurren Lagann | TTGL",
    "target": {
      "titles": [
        "ttgl: pw 2",
        "ttgl pw 2",
        "Gurren Lagann Parallel Works 2",
        "gurren lagann parallel works 2",
        "gurren lagann parallel works 2nd Season",
        "gurren lagann parallel works Season 2",
        "gurren lagann parallel works S2",
        "gurren lagann parallel works II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 9,
      "format": "SPECIAL",
      "latestAired": 7,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "101098-552",
    "why": "SPECIAL|wantNone|relS3|multi|accept",
    "releaseTitle": "Overlord S1 - S3 + Movie 1 & 2 + Ple Ple Pleiades S1[RAW] - OVA - S2 - S3[RAW]",
    "target": {
      "titles": [
        "Gekijouban Ple Ple Pleiades",
        "gekijouban ple ple pleiades",
        "Overlord Movie Ple Ple Pleiades",
        "overlord movie ple ple pleiades",
        "Overlord Movie: Ple Ple Pleiades",
        "Overlord Ple Ple Pleiades",
        "overlord ple ple pleiades",
        "Overlord: Ple Ple Pleiades Theatrical Version"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101743-553",
    "why": "TV_SHORT|wantS6|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai Japanese Ghost Stories",
        "yami shibai japanese ghost stories",
        "yami shibai japanese ghost stories 6th Season",
        "yami shibai japanese ghost stories Season 6",
        "yami shibai japanese ghost stories S6",
        "yami shibai japanese ghost stories VI",
        "Yami Shibai",
        "yami shibai"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 66,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101743-554",
    "why": "TV_SHORT|wantS6|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 16 - 01 [1080p CR WEBRip HEVC AAC][MultiSub][DD15FAF8]",
    "target": {
      "titles": [
        "Yami Shibai Japanese Ghost Stories",
        "yami shibai japanese ghost stories",
        "yami shibai japanese ghost stories 6th Season",
        "yami shibai japanese ghost stories Season 6",
        "yami shibai japanese ghost stories S6",
        "yami shibai japanese ghost stories VI",
        "Yami Shibai",
        "yami shibai"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 66,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "101743-555",
    "why": "TV_SHORT|wantS6|relNone|multi|accept",
    "releaseTitle": "[ASW] Yami Shibai 16 - 01 [1080p HEVC x265 10Bit][AAC]",
    "target": {
      "titles": [
        "Yami Shibai Japanese Ghost Stories",
        "yami shibai japanese ghost stories",
        "yami shibai japanese ghost stories 6th Season",
        "yami shibai japanese ghost stories Season 6",
        "yami shibai japanese ghost stories S6",
        "yami shibai japanese ghost stories VI",
        "Yami Shibai",
        "yami shibai"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": 66,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20833-556",
    "why": "TV_SHORT|wantNone|relS4|multi|accept",
    "releaseTitle": "[Erai-raws] Teekyuu 4 - 01 ~ 12 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Teekyuu 4",
        "teekyuu 4",
        "Te-kyuu 4",
        "te kyuu 4"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 37,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "140842-557",
    "why": "TV_SHORT|wantS1|relS1|single|accept",
    "releaseTitle": "[Gecko] Chiikawa - S01E01-E368 (ちいかわ) [VIU.WEB-DL 1080P AVC AAC…",
    "target": {
      "titles": [
        "Chiikawa",
        "chiikawa",
        "Nanka Chiisakute Kawaii Yatsu",
        "nanka chiisakute kawaii yatsu"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "9930-558",
    "why": "MUSIC|wantNone|relS2|single|refuse:no_match",
    "releaseTitle": "[o7] Love Live! School Idol Project 2nd Season (BD 1080p x264 10-bit FLAC) [Dual Audio]",
    "target": {
      "titles": [
        "Love Live! 2",
        "love live 2",
        "Love Live! Vol.2",
        "Love Live! Vol. 2",
        "Love Live! Volume 2",
        "love live Vol.2",
        "love live Vol. 2",
        "love live Volume 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "137726-559",
    "why": "ONA|wantS6|relS7|multi|refuse:wrong_season",
    "releaseTitle": "[Queen Medusa] Quanzhi Fashi S07E01 (73) [4K SUHD HEVC 10bit Tencent WEBRip HIFI 2.1, DDP2.0 & AAC 2.0] (Full-Time Magister)",
    "target": {
      "titles": [
        "Full-Time Magister Season 6",
        "Full-Time Magister",
        "full time magister season 6",
        "full time magister",
        "full time magister 6th Season",
        "full time magister Season 6",
        "full time magister S6",
        "full time magister VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "137726-560",
    "why": "ONA|wantS6|relS6|multi|accept",
    "releaseTitle": "Quan Zhi Fa Shi S6 - 1-12 - Full-Time Magister V2 (ep11 replaced)",
    "target": {
      "titles": [
        "Full-Time Magister Season 6",
        "Full-Time Magister",
        "full time magister season 6",
        "full time magister",
        "full time magister 6th Season",
        "full time magister Season 6",
        "full time magister S6",
        "full time magister VI"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "109603-561",
    "why": "TV_SHORT|wantS7|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 7",
        "yami shibai 7",
        "yami shibai 7th Season",
        "yami shibai Season 7",
        "yami shibai S7",
        "yami shibai VII",
        "Yami Shibai Vol.7",
        "Yami Shibai Vol. 7"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 79,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "109603-562",
    "why": "TV_SHORT|wantS7|relS7|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 7 - 01 ~ 13 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 7",
        "yami shibai 7",
        "yami shibai 7th Season",
        "yami shibai Season 7",
        "yami shibai S7",
        "yami shibai VII",
        "Yami Shibai Vol.7",
        "Yami Shibai Vol. 7"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 79,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "541-563",
    "why": "OVA|wantS3|relS5|multi|accept",
    "releaseTitle": "Tenchi Muyo! Ryo-Ohki S1-S5 (BDRip 1440x1080p x265 HEVC TrueHD, FLACx2 5.1x2+2.0)(Dual Audio)[sxales]",
    "target": {
      "titles": [
        "Tenchi Muyo! Ryo-Ohki (2003)",
        "tenchi muyo ryo ohki 2003",
        "tenchi muyo ryo ohki 2003 3rd Season",
        "tenchi muyo ryo ohki 2003 Season 3",
        "tenchi muyo ryo ohki 2003 S3",
        "tenchi muyo ryo ohki 2003 III",
        "Tenchi Muyou! Ryououki Dai 3-ki",
        "tenchi muyou ryououki dai 3 ki"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 2003
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "541-564",
    "why": "OVA|wantS3|relNone|multi|refuse:wrong_season",
    "releaseTitle": "[BYG-RAWS][Tenchi Muyo! Ryo-Ohki S5][01-02][WEB-1080P][CNSUB]",
    "target": {
      "titles": [
        "Tenchi Muyo! Ryo-Ohki (2003)",
        "tenchi muyo ryo ohki 2003",
        "tenchi muyo ryo ohki 2003 3rd Season",
        "tenchi muyo ryo ohki 2003 Season 3",
        "tenchi muyo ryo ohki 2003 S3",
        "tenchi muyo ryo ohki 2003 III",
        "Tenchi Muyou! Ryououki Dai 3-ki",
        "tenchi muyou ryououki dai 3 ki"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 2003
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "177634-565",
    "why": "TV|wantS4|relS2|multi|accept",
    "releaseTitle": "[Onalrie] Ace of Diamond Act II - S02E01 [1080p WEBRip AV1].mkv",
    "target": {
      "titles": [
        "Dia no Ace Act II Second",
        "dia no ace act ii second",
        "dia no ace",
        "Dia no Ace: Act II Second Season",
        "dia no ace act ii second season",
        "Ace of the Diamond Act II Second",
        "ace of the diamond act ii second",
        "ace of the diamond actii second"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 179,
      "format": "TV",
      "latestAired": 13,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21113-566",
    "why": "TV_SHORT|wantS2|relS1|multi|refuse:no_match",
    "releaseTitle": "Miss Monochrome (S01-S02+OVA+ONA) (480p/720p/1080p) (DVD/Web/BDRip) (Eng Sub)",
    "target": {
      "titles": [
        "Miss Monochrome The Animation 2",
        "miss monochrome the animation 2",
        "miss monochrome the animation 2nd Season",
        "miss monochrome the animation Season 2",
        "miss monochrome the animation S2",
        "miss monochrome the animation II",
        "Miss Monochrome The Animation Vol.2",
        "Miss Monochrome The Animation Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 14,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "2768-567",
    "why": "MUSIC|wantNone|relS2|single|accept",
    "releaseTitle": "Clamp in Wonderland 2",
    "target": {
      "titles": [
        "Clamp in Wonderland 2 1995-2006",
        "clamp in wonderland 2 1995 2006",
        "CLAMP in Wonderland 2",
        "clamp in wonderland 2",
        "CLAMP in Wonderland Vol.2",
        "CLAMP in Wonderland Vol. 2",
        "CLAMP in Wonderland Volume 2",
        "clamp in wonderland Vol.2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 2,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2007
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20941-568",
    "why": "OVA|wantS10|relNone|multi|refuse:no_match",
    "releaseTitle": "Shin Tennis no Ouji-sama OVA vs. Genius 10 - 01-10 - ENG UNCUT 1080p WEB H.264 -NanDesuKa (FUNi)",
    "target": {
      "titles": [
        "Ouji-sama 2014",
        "ouji sama 2014",
        "ouji sama 2014 10th Season",
        "ouji sama 2014 Season 10",
        "ouji sama 2014 S10",
        "ouji sama 2014 X",
        "Shin Tennis no Ouji-sama (2014)",
        "shin tennis no ouji sama 2014"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20941-569",
    "why": "OVA|wantS10|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Shin Tennis no Ouji-sama - Hyoutei vs Rikkai - Game of Future - 01 (OVA) [540p].mkv",
    "target": {
      "titles": [
        "Ouji-sama 2014",
        "ouji sama 2014",
        "ouji sama 2014 10th Season",
        "ouji sama 2014 Season 10",
        "ouji sama 2014 S10",
        "ouji sama 2014 X",
        "Shin Tennis no Ouji-sama (2014)",
        "shin tennis no ouji sama 2014"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 10,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "182445-570",
    "why": "ONA|wantS5|relS2|multi|refuse:no_match",
    "releaseTitle": "Scissor Seven | Killer Seven S2 | Wu Liuqi Zhi Zui Qiang Fa Xing Shi (Webrip, 1080p)",
    "target": {
      "titles": [
        "Scissor Seven 5",
        "scissor seven 5",
        "scissor seven 5th Season",
        "scissor seven Season 5",
        "scissor seven S5",
        "scissor seven V",
        "Scissor Seven Vol.5",
        "Scissor Seven Vol. 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 41,
      "format": "ONA",
      "latestAired": 10,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21136-571",
    "why": "TV_SHORT|wantNone|relS5|multi|accept",
    "releaseTitle": "[Erai-raws] Teekyuu 5 - 01 ~ 12 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Teekyuu 5",
        "teekyuu 5"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 49,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139754-572",
    "why": "SPECIAL|wantNone|relS4|multi|refuse:no_match",
    "releaseTitle": "[Anime Time] Shingeki no Kyojin The Final Season Part 2 - 04 [1080p][HEVC 10bit x265][AAC][Multi Sub] [Weekly] Attack On Titan Season 4",
    "target": {
      "titles": [
        "Attack On Titan The Final Season",
        "attack on titan the final season",
        "Attack On Titan: The Final Season Specials",
        "attack on titan the final season specials",
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin Chimi Kyara Gekijou Final",
        "shingeki no kyojin chimi kyara gekijou final"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 4,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "139754-573",
    "why": "SPECIAL|wantNone|relS4|multi|refuse:wrong_episode",
    "releaseTitle": "[Baws] Attack on Titan - S04E30 v3 - The Final Chapters (Part 2) (WEB 1080p HEVC EAC3 AAC) [Dual-Audio] | Shingeki no Kyojin - E89 - S00E37 - SP02",
    "target": {
      "titles": [
        "Attack On Titan The Final Season",
        "attack on titan the final season",
        "Attack On Titan: The Final Season Specials",
        "attack on titan the final season specials",
        "Shingeki no Kyojin Chimi Kyara Gekijou",
        "shingeki no kyojin chimi kyara gekijou",
        "Shingeki no Kyojin Chimi Kyara Gekijou Final",
        "shingeki no kyojin chimi kyara gekijou final"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 4,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "9907-574",
    "why": "MUSIC|wantNone|relS1|single|refuse:no_match",
    "releaseTitle": "[anime4life.] Love Live! School Idol Project 1-13 Complete [Season 1] (BDRip 1080p AC3 10bit) [HEVC] Dual Audio",
    "target": {
      "titles": [
        "Love Live! 1",
        "love live 1",
        "Love Live! Vol.1",
        "Love Live! Vol. 1",
        "Love Live! Volume 1",
        "love live Vol.1",
        "love live Vol. 1",
        "love live Volume 1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2010
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "104371-575",
    "why": "ONA|wantS2|relNone|multi|accept",
    "releaseTitle": "[Rabu] A day before us (Webrip) (Spa-Eng) (Korean anime)",
    "target": {
      "titles": [
        "A Day Before Us 2",
        "a day before us 2",
        "a day before us 2nd Season",
        "a day before us Season 2",
        "a day before us S2",
        "a day before us II",
        "A Day Before Us Vol.2",
        "A Day Before Us Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 30,
      "format": "ONA",
      "latestAired": 15,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21301-576",
    "why": "TV_SHORT|wantNone|relS6|multi|accept",
    "releaseTitle": "[Erai-raws] Teekyuu 6 - 01 ~ 12 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Teekyuu 6",
        "teekyuu 6"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 61,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "9988-577",
    "why": "OVA|wantS2|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[EMBER] Otoboku: Maidens are Falling for Me! (2006-2012) (Season 1 + OVA) [BDRip] [1080p HEVC 10 bits DD] (Otome wa Boku ni Koishiteru) (Batch)",
    "target": {
      "titles": [
        "Maidens are Falling for Me The Two Elders",
        "maidens are falling for me the two elders",
        "maidens are falling for me",
        "Maidens are Falling for Me: The Two Elders",
        "Otoboku Maidens are Falling",
        "otoboku maidens are falling",
        "Otoboku: Maidens are Falling for Me 2",
        "otoboku maidens are falling for me 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 3,
      "year": 2012
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "21513-578",
    "why": "TV_SHORT|wantNone|relS7|multi|accept",
    "releaseTitle": "[Erai-raws] Teekyuu 7 - 01 ~ 12 [720p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Teekyuu 7",
        "teekyuu 7"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 73,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "121962-579",
    "why": "TV|wantNone|relS14|multi|refuse:wrong_season",
    "releaseTitle": "CARDFIGHT VANGUARD overDress S14E01 Destined Showdown 1080p CR WEB-DL AAC2.0 H 264-VARYG (Cardfight!! Vanguard: overDress, Multi-Subs)",
    "target": {
      "titles": [
        "Cardfight!! Vanguard overDress",
        "cardfight vanguard overdress",
        "Cardfight!! Vanguard: overDress",
        "Cardfight!! Vanguard Over Dress",
        "cardfight vanguard over dress",
        "Cardfight!! Vanguard: Over Dress"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "121962-580",
    "why": "TV|wantNone|relS13|multi|refuse:wrong_season",
    "releaseTitle": "CARDFIGHT VANGUARD overDress S13E01 Destined Showdown 1080p CR WEB-DL AAC2.0 H 264-VARYG (Cardfight!! Vanguard: overDress, Multi-Subs)",
    "target": {
      "titles": [
        "Cardfight!! Vanguard overDress",
        "cardfight vanguard overdress",
        "Cardfight!! Vanguard: overDress",
        "Cardfight!! Vanguard Over Dress",
        "cardfight vanguard over dress",
        "Cardfight!! Vanguard: Over Dress"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "2298-581",
    "why": "SPECIAL|wantNone|relS7|single|refuse:wrong_season",
    "releaseTitle": "[NemDiggers] Mobile Suit Gundam SEED Remastered - 7 [720p] [H264 AAC MP4]",
    "target": {
      "titles": [
        "Mobile Suit Gundam Seed After-Phase Between the Stars",
        "mobile suit gundam seed after phase between the stars",
        "Mobile Suit Gundam Seed: After-Phase Between the Stars",
        "Kidou Senshi Gundam SEED Hoshi no Hazama de",
        "kidou senshi gundam seed hoshi no hazama de",
        "Kidou Senshi Gundam SEED: Hoshi no Hazama de"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2004
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "102608-582",
    "why": "SPECIAL|wantS3|relS2|multi|refuse:no_match",
    "releaseTitle": "[Biraru] Bakuman. 2nd Season Special (BD 1080p x264 Hi10P FLAC)",
    "target": {
      "titles": [
        "Bakuman. 3 Specials",
        "bakuman 3 specials",
        "bakuman 3 specials 3rd Season",
        "bakuman 3 specials Season 3",
        "bakuman 3 specials S3",
        "bakuman 3 specials III",
        "Bakuman. 3rd Season Specials",
        "Bakuman. S3 Specials"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "19051-583",
    "why": "OVA|wantNone|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "Imouto Paradise! 2 (妹ぱらだいす! 2) - 02 (720X480).mp4",
    "target": {
      "titles": [
        "Imouto Paradise! 2",
        "imouto paradise 2",
        "Imouto Paradise! Vol.2",
        "Imouto Paradise! Vol. 2",
        "Imouto Paradise! Volume 2",
        "imouto paradise Vol.2",
        "imouto paradise Vol. 2",
        "imouto paradise Volume 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2013
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "126678-584",
    "why": "TV_SHORT|wantS8|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 8",
        "yami shibai 8",
        "yami shibai 8th Season",
        "yami shibai Season 8",
        "yami shibai S8",
        "yami shibai VIII",
        "Yami Shibai Vol.8",
        "Yami Shibai Vol. 8"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 92,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "126678-585",
    "why": "TV_SHORT|wantS8|relS8|multi|accept",
    "releaseTitle": "[SSA] Yami Shibai 8 (1-13) [480p][Batch]",
    "target": {
      "titles": [
        "Yami Shibai 8",
        "yami shibai 8",
        "yami shibai 8th Season",
        "yami shibai Season 8",
        "yami shibai S8",
        "yami shibai VIII",
        "Yami Shibai Vol.8",
        "Yami Shibai Vol. 8"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 92,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "13231-586",
    "why": "TV_SHORT|wantS4|relNone|multi|accept",
    "releaseTitle": "Beyblade Shogun Steel - Metal Fight Beyblade Zero-G [720p WEBDLrip h264 ITA-ENG Aac]",
    "target": {
      "titles": [
        "Metal Fight Beyblade Zero G",
        "metal fight beyblade zero g",
        "metal fight beyblade zero g 4th Season",
        "metal fight beyblade zero g Season 4",
        "metal fight beyblade zero g S4",
        "metal fight beyblade zero g IV",
        "Beyblade Shogun Steel",
        "beyblade shogun steel"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 155,
      "format": "TV_SHORT",
      "latestAired": 38,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10694-587",
    "why": "OVA|wantS2|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "Bloods Inraku no Ketsuzoku 2  (Bloods～淫落の血族2～) - 02.mkv",
    "target": {
      "titles": [
        "Bloods Inraku no Ketsuzoku",
        "bloods inraku no ketsuzoku",
        "Bloods: Inraku no Ketsuzoku 2",
        "bloods inraku no ketsuzoku 2",
        "bloods 2nd Season",
        "bloods Season 2",
        "bloods S2",
        "bloods II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 2,
      "year": 2011
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "102464-588",
    "why": "ONA|wantS1|relS1|multi|refuse:no_match",
    "releaseTitle": "Battle.Through.The.Heavens.Complete.Series+Specials.S01E001-S05E126.+BullitSect.Subs.(Easier.to.View).(EFC)",
    "target": {
      "titles": [
        "Doupo Capong",
        "doupo capong",
        "Fights Break Sphere",
        "fights break sphere",
        "Cangqiong",
        "cangqiong",
        "Dou Po Cangqiong",
        "dou po cangqiong"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "102464-589",
    "why": "ONA|wantS1|relNone|multi|refuse:no_match",
    "releaseTitle": "[FS Pavilion] Battle Through The Heavens SP1 [1080p]",
    "target": {
      "titles": [
        "Doupo Capong",
        "doupo capong",
        "Fights Break Sphere",
        "fights break sphere",
        "Cangqiong",
        "cangqiong",
        "Dou Po Cangqiong",
        "dou po cangqiong"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21896-590",
    "why": "TV_SHORT|wantS8|relNone|multi|accept",
    "releaseTitle": "[BlueLobster] Teekyuu (01-108) [720p] (Batch)",
    "target": {
      "titles": [
        "Teekyuu (2016)",
        "teekyuu 2016",
        "teekyuu 2016 8th Season",
        "teekyuu 2016 Season 8",
        "teekyuu 2016 S8",
        "teekyuu 2016 VIII",
        "Teekyu 8",
        "teekyu 8"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 85,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "171144-591",
    "why": "TV|wantS1|relS1|multi|refuse:wrong_episode",
    "releaseTitle": "[Judas] Meiji Gekken - 1874 (Season 01) [1080p][HEVC x265 10bit][Multi-Subs] (Batch)",
    "target": {
      "titles": [
        "Meiji Gekken 1874",
        "meiji gekken 1874",
        "Meiji Gekken: 1874"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 10,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "98566-592",
    "why": "TV_SHORT|wantS9|relNone|multi|accept",
    "releaseTitle": "[BlueLobster] Teekyuu (01-108) [720p] (Batch)",
    "target": {
      "titles": [
        "Teekyuu (2017)",
        "teekyuu 2017",
        "teekyuu 2017 9th Season",
        "teekyuu 2017 Season 9",
        "teekyuu 2017 S9",
        "teekyuu 2017 IX",
        "Teekyu 9",
        "teekyu 9"
      ],
      "nextEpisode": 1,
      "seasonHint": 9,
      "absoluteEpisode": 97,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98566-593",
    "why": "TV_SHORT|wantS9|relS9|multi|accept",
    "releaseTitle": "[Erai-raws] Teekyuu 9 - 01 ~ 12 [1080p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Teekyuu (2017)",
        "teekyuu 2017",
        "teekyuu 2017 9th Season",
        "teekyuu 2017 Season 9",
        "teekyuu 2017 S9",
        "teekyuu 2017 IX",
        "Teekyu 9",
        "teekyu 9"
      ],
      "nextEpisode": 1,
      "seasonHint": 9,
      "absoluteEpisode": 97,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98566-594",
    "why": "TV_SHORT|wantS9|relS1|multi|accept",
    "releaseTitle": "[Commie] Teekyuu S01-S09 [S01-04 BD | S05-09 TV] (Unofficial Batch)",
    "target": {
      "titles": [
        "Teekyuu (2017)",
        "teekyuu 2017",
        "teekyuu 2017 9th Season",
        "teekyuu 2017 Season 9",
        "teekyuu 2017 S9",
        "teekyuu 2017 IX",
        "Teekyu 9",
        "teekyu 9"
      ],
      "nextEpisode": 1,
      "seasonHint": 9,
      "absoluteEpisode": 97,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "98566-595",
    "why": "TV_SHORT|wantS9|relS9|multi|refuse:wrong_episode",
    "releaseTitle": "[Commie] Teekyuu 9",
    "target": {
      "titles": [
        "Teekyuu (2017)",
        "teekyuu 2017",
        "teekyuu 2017 9th Season",
        "teekyuu 2017 Season 9",
        "teekyuu 2017 S9",
        "teekyuu 2017 IX",
        "Teekyu 9",
        "teekyu 9"
      ],
      "nextEpisode": 1,
      "seasonHint": 9,
      "absoluteEpisode": 97,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "20706-596",
    "why": "TV_SHORT|wantS2|relNone|multi|accept",
    "releaseTitle": "Strange+ Complete Series - Strange+ & Shin Strange+ (S1 & S2) 1080p Web-DL V2",
    "target": {
      "titles": [
        "Shin Strange Plus",
        "shin strange plus",
        "shin strange plus 2nd Season",
        "shin strange plus Season 2",
        "shin strange plus S2",
        "shin strange plus II",
        "Shin Strange+",
        "shin strange+"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "177879-597",
    "why": "TV_SHORT|wantNone|relS2|multi|refuse:wrong_season",
    "releaseTitle": "0-saiji Start Dash Monogatari (Head Start at Birth) - S02E01 (WEBDL 1080p x264 AAC) [S1PH3R]",
    "target": {
      "titles": [
        "Head Start at Birth",
        "head start at birth",
        "0-saiji Start Dash Monogatari",
        "0 saiji start dash monogatari",
        "0 years old child starting dash story",
        "HEAD START AT BIRTH"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "6152-598",
    "why": "SPECIAL|wantNone|relS7|single|accept",
    "releaseTitle": "Final Fantasy VII - Advent Children Complete 1080p HDR - FiNAL",
    "target": {
      "titles": [
        "Final Fantasy VII Advent Children Venice",
        "final fantasy vii advent children venice",
        "final fantasy 7th Season",
        "final fantasy Season 7",
        "final fantasy S7",
        "final fantasy VII",
        "Final Fantasy VII: Advent Children - Venice Film Festival Footage",
        "final fantasy vii advent children venice film festival footage"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 7,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2005
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6581-599",
    "why": "SPECIAL|wantNone|relS3|single|accept",
    "releaseTitle": "[Tenrai-Sensei] Sengoku Basara S1+S2+S3+OVAs+Movies  [BD][1080p][HEVC 10bit x265][Dual Audio] Judge End | Mini | The Last Party",
    "target": {
      "titles": [
        "Sengoku BASARA Setonai no Gekitotsu!",
        "sengoku basara setonai no gekitotsu",
        "Sengoku BASARA Setonai no Gekitotsu! Fugaku!!",
        "sengoku basara setonai no gekitotsu fugaku",
        "Sengoku BASARA: Setonai no Gekitotsu! Hi wo Fuku Umi no Daiyousai - Fugaku!!",
        "sengoku basara setonai no gekitotsu hi wo fuku umi no daiyousai fugaku",
        "sengoku basara setonai no gekitotsu hi o fuku umi no daiyousai fugaku",
        "Sengoku Basara OVA"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2010
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "10870-600",
    "why": "TV_SHORT|wantNone|relNone|multi|refuse:no_match",
    "releaseTitle": "[DVD_ISO] Ghost in the Shell {Special Edition} (US, Manga Video)",
    "target": {
      "titles": [
        "GitS: Stand Alone Complex - Tachikoma na Hibi",
        "gits stand alone complex tachikoma na hibi",
        "Ghost in the Shell Stand Alone Complex",
        "ghost in the shell stand alone complex",
        "Ghost in the Shell: Stand Alone Complex: Tachikomatic Days",
        "ghost in the shell stand alone complex tachikomatic days",
        "Koukaku Kidoutai STAND ALONE COMPLEX",
        "koukaku kidoutai stand alone complex"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2007
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "87476-601",
    "why": "TV|wantS8|relNone|multi|accept",
    "releaseTitle": "[DeadFish] Cardfight!! Vanguard G: Next - 01 [720p][AAC].mp4",
    "target": {
      "titles": [
        "Cardfight!! Vanguard G Next",
        "cardfight vanguard g next",
        "cardfight vanguard g",
        "Cardfight!! Vanguard G: Next",
        "Cardfight!! Vanguard G NEXT",
        "cardfight vanguard g next 8th Season",
        "cardfight vanguard g next Season 8",
        "cardfight vanguard g next S8"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": 295,
      "format": "TV",
      "latestAired": 52,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "142826-602",
    "why": "TV_SHORT|wantS10|relS10|multi|accept",
    "releaseTitle": "[NC-Raws] 暗芝居 第十季 / Yami Shibai S10 - 01 [B-Global][WEB-DL][1080p][AVC AAC][Multiple Subtitle][MKV]",
    "target": {
      "titles": [
        "Yami Shibai 10",
        "yami shibai 10",
        "yami shibai 10th Season",
        "yami shibai Season 10",
        "yami shibai S10",
        "yami shibai X",
        "Yami Shibai Vol.10",
        "Yami Shibai Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 118,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "142826-603",
    "why": "TV_SHORT|wantS10|relNone|multi|accept",
    "releaseTitle": "[SubsPlease] Yami Shibai 10 (01-13) (1080p) [Batch]",
    "target": {
      "titles": [
        "Yami Shibai 10",
        "yami shibai 10",
        "yami shibai 10th Season",
        "yami shibai Season 10",
        "yami shibai S10",
        "yami shibai X",
        "Yami Shibai Vol.10",
        "Yami Shibai Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 118,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21003-604",
    "why": "SPECIAL|wantS2|relNone|multi|accept",
    "releaseTitle": "[NC-Raws] 向山进发 回忆的礼物 / Yama no Susume: Omoide Present - 01 (B-Global 1920x1080 HEVC AAC MKV)",
    "target": {
      "titles": [
        "Yama no Susume Second Season Specials",
        "yama no susume second season specials",
        "yama no susume",
        "Yama no Susume: Second Season Specials",
        "Yama no Susume 2 Specials",
        "yama no susume 2 specials",
        "yama no susume 2 specials 2nd Season",
        "yama no susume 2 specials Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2014
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21003-605",
    "why": "SPECIAL|wantS2|relS3|multi|refuse",
    "releaseTitle": "[Erai-raws] Yama no Susume - Third Season - 01 ~ 13 + Ova [1080p][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yama no Susume Second Season Specials",
        "yama no susume second season specials",
        "yama no susume",
        "Yama no Susume: Second Season Specials",
        "Yama no Susume 2 Specials",
        "yama no susume 2 specials",
        "yama no susume 2 specials 2nd Season",
        "yama no susume 2 specials Season 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season",
    // Re-decided 2026-08-19. The third season's pack carries the third season's OVA; the
    // second season's specials are a different entry and are not in it. Mined as an accept
    // because the oracle's multi-season waiver read `01 ~ 13` as a season range.
  },
  {
    "id": "116968-606",
    "why": "SPECIAL|wantS2|relS1|multi|accept",
    "releaseTitle": "[hchcsen] Granblue Fantasy (S01-S02+OVA) (1080p) (BDRip) (Dual Audio/Eng Sub)",
    "target": {
      "titles": [
        "granblue fantasy the animation season 2nd Season",
        "granblue fantasy the animation season Season 2",
        "granblue fantasy the animation season S2",
        "granblue fantasy the animation season II",
        "granblue fantasy 2nd Season",
        "granblue fantasy Season 2",
        "granblue fantasy S2",
        "granblue fantasy II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "116968-607",
    "why": "SPECIAL|wantS2|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[Inverti] Granblue Fantasy Season 1 <OVAs included> [BD-remux] [DUAL AUDIO]",
    "target": {
      "titles": [
        "granblue fantasy the animation season 2nd Season",
        "granblue fantasy the animation season Season 2",
        "granblue fantasy the animation season S2",
        "granblue fantasy the animation season II",
        "granblue fantasy 2nd Season",
        "granblue fantasy Season 2",
        "granblue fantasy S2",
        "granblue fantasy II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "137729-608",
    "why": "ONA|wantS3|relS1|multi|refuse:no_match",
    "releaseTitle": "Battle Through the Heavens (Doupo Cangqiong) v2 | Season 01-05 + Specials | 1080p & 2160p",
    "target": {
      "titles": [
        "Battle Through The Heavens Three Year Agreement",
        "battle through the heavens three year agreement",
        "battle through the heavens three year agreement 3rd Season",
        "battle through the heavens three year agreement Season 3",
        "battle through the heavens three year agreement S3",
        "battle through the heavens three year agreement III",
        "Dou Po Cangqiong San Nian Zhi",
        "dou po cangqiong san nian zhi"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 61,
      "format": "ONA",
      "latestAired": 13,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "102621-609",
    "why": "MUSIC|wantNone|relS1|multi|accept",
    "releaseTitle": "[TardSubs] Mekakucity V's 01-14 (BD 1080p FLAC) - Kagerou Project: Nekakucity Days, Children Record, Mekakucity Records, Mekakucity V's)",
    "target": {
      "titles": [
        "Mekakucity Mekakucity Days",
        "mekakucity mekakucity days",
        "Mekakucity: Mekakucity Days",
        "Mekakucity Days",
        "mekakucity days",
        "Heat Haze Project",
        "heat haze project",
        "Kagerou Project"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 5,
      "year": 2012
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "177007-610",
    "why": "OVA|wantS3|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "[RABBIT] Laid-Back Camp S00E20-E22 (BD Remux 1080p x264 8-bit FLAC) | Laid-Back Camp Season 3 OVA | Yuru Camp△ SEASON 3 OVA",
    "target": {
      "titles": [
        "Yuru Camp△ SEASON 3 OVA",
        "Yuru Camp△ OVA",
        "yuru camp△ season 3 ova",
        "yuru camp△ ova",
        "yuru camp△ ova 3rd Season",
        "yuru camp△ ova Season 3",
        "yuru camp△ ova S3",
        "yuru camp△ ova III"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 3,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "1196-611",
    "why": "TV_SHORT|wantS1|relS5|multi|accept",
    "releaseTitle": "[Bird] Gag Manga Biyori S1 - S5 (1080p) [Batch]",
    "target": {
      "titles": [
        "Masuda Kousuke`s Theater A Perfect Day",
        "masuda kousuke s theater a perfect day",
        "Masuda Kousuke`s Theater: A Perfect Day for Gag-Manga",
        "masuda kousuke s theater a perfect day for gag manga",
        "gyagumanga",
        "Masuda Kousuke Gekijou Gag Manga Biyori",
        "masuda kousuke gekijou gag manga biyori",
        "Gag Manga Biyori"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2005
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "104712-612",
    "why": "TV_SHORT|wantS5|relNone|multi|accept",
    "releaseTitle": "Ame-iro Cocoa - Side G ( x265 1080p AAC ) (01-12)",
    "target": {
      "titles": [
        "Rainy Cocoa Side G",
        "rainy cocoa side g",
        "rainy cocoa 5th Season",
        "rainy cocoa Season 5",
        "rainy cocoa S5",
        "rainy cocoa V",
        "Rainy Cocoa: Side G",
        "Ameiro Cocoa sideG"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": 49,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2019
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "3468-613",
    "why": "SPECIAL|wantNone|relS3|multi|refuse:no_match",
    "releaseTitle": "Maria Watches Over Us 3rd Season / Maria-sama ga Miteru S3 OVA (DVD) [GrimRipper]",
    "target": {
      "titles": [
        "Maria-sama ga Miteru Maria-sama ni wa Naisho.",
        "maria sama ga miteru maria sama ni wa naisho",
        "Maria-sama ga Miteru: Maria-sama ni wa Naisho.",
        "Maria Watches Over Us Don't Tell Mother",
        "maria watches over us don t tell mother",
        "Maria Watches Over Us: Don't Tell Mother Maria.",
        "maria watches over us don t tell mother maria",
        "La Vierge Marie Vous Regarde"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 7,
      "year": 2004
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "2406-614",
    "why": "TV|wantNone|relNone|single|accept",
    "releaseTitle": "[Inka-Subs] Sazae-san - Episode 00001",
    "target": {
      "titles": [
        "Mrs. Sazae",
        "mrs sazae",
        "Sazae-san",
        "sazae san",
        "sazaesan",
        "sazae"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 1,
      "year": 1969
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "100966-615",
    "why": "TV_SHORT|wantS3|relNone|multi|accept",
    "releaseTitle": "Ниндзя Нобунаги / Nobunaga no Shinobi: Anegawa Ishiyama-hen [S03] (2018) WEBRip 720p | AniMaunt",
    "target": {
      "titles": [
        "Ninja Girl & Samurai Master Anegawa and Ishiyama",
        "ninja girl and samurai master anegawa and ishiyama",
        "ninja girl and samurai master",
        "Ninja Girl & Samurai Master: Anegawa and Ishiyama Arc",
        "ninja girl and samurai master anegawa and ishiyama arc",
        "Nobunaga no Shinobi Anegawa Ishiyama-hen",
        "nobunaga no shinobi anegawa ishiyama hen",
        "nobunaga no shinobi"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 53,
      "format": "TV_SHORT",
      "latestAired": 26,
      "year": 2018
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "99733-616",
    "why": "TV|wantS9|relNone|multi|accept",
    "releaseTitle": "Cardfight!! Vanguard G Z 01-24 (1280x720 HEVC2 AAC) (Batch)",
    "target": {
      "titles": [
        "Cardfight!! Vanguard G Z",
        "cardfight vanguard g z",
        "cardfight vanguard g z 9th Season",
        "cardfight vanguard g z Season 9",
        "cardfight vanguard g z S9",
        "cardfight vanguard g z IX",
        "Cardfight!! Vanguard G: Z"
      ],
      "nextEpisode": 1,
      "seasonHint": 9,
      "absoluteEpisode": 347,
      "format": "TV",
      "latestAired": 24,
      "year": 2017
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "107744-617",
    "why": "ONA|wantNone|relS6|multi|refuse:wrong_season",
    "releaseTitle": "Wu Dong Qiankun Season 6 (Martial Universe) 4K",
    "target": {
      "titles": [
        "Martial Universe",
        "martial universe",
        "Wu Dong Qiankun",
        "wu dong qiankun",
        "Martial Movement Upheaval",
        "martial movement upheaval",
        "Earth-Shattering Martial Arts",
        "earth shattering martial arts"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2019
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "137742-618",
    "why": "ONA|wantS2|relS4|multi|refuse:no_match",
    "releaseTitle": "[Queen Medusa] A Will Eternal S04 E01 (166) [1080p HEVC 10bit DDP2.0 & AAC 2.0] (Yi Nian Yong Heng).mkv",
    "target": {
      "titles": [
        "A Will Eternal 2",
        "a will eternal 2",
        "a will eternal 2nd Season",
        "a will eternal Season 2",
        "a will eternal S2",
        "a will eternal II",
        "A Will Eternal Vol.2",
        "A Will Eternal Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 53,
      "format": "ONA",
      "latestAired": 20,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21429-619",
    "why": "OVA|wantS4|relS4|multi|refuse:no_match",
    "releaseTitle": "[BDMV] Tenchi Muyo! Ryo-Ohki Season 4",
    "target": {
      "titles": [
        "tenchi ova 4",
        "tenchi ova 4th Season",
        "tenchi ova Season 4",
        "tenchi ova S4",
        "tenchi ova IV",
        "tenchi ova Vol.4",
        "tenchi ova Vol. 4",
        "tenchi ova Volume 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21429-620",
    "why": "OVA|wantS4|relNone|multi|refuse:no_match",
    "releaseTitle": "[AI-Raws] Tenchi Muyo! Ryo-Ohki 天地無用! 魎皇鬼 Complete Series BDRip 1080p MKV",
    "target": {
      "titles": [
        "tenchi ova 4",
        "tenchi ova 4th Season",
        "tenchi ova Season 4",
        "tenchi ova S4",
        "tenchi ova IV",
        "tenchi ova Vol.4",
        "tenchi ova Vol. 4",
        "tenchi ova Volume 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "21429-621",
    "why": "OVA|wantS4|relS5|multi|refuse:no_match",
    "releaseTitle": "Tenchi Muyo! Ryo-Ohki S1-S5 (BDRip 1440x1080p x265 HEVC TrueHD, FLACx2 5.1x2+2.0)(Dual Audio)[sxales]",
    "target": {
      "titles": [
        "tenchi ova 4",
        "tenchi ova 4th Season",
        "tenchi ova Season 4",
        "tenchi ova S4",
        "tenchi ova IV",
        "tenchi ova Vol.4",
        "tenchi ova Vol. 4",
        "tenchi ova Volume 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 4,
      "year": 2016
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "17395-622",
    "why": "OVA|wantNone|relS9|single|accept",
    "releaseTitle": "[DeadFish] Ark IX - OVA [DVD][480p][AAC].mp4",
    "target": {
      "titles": [
        "Ark Nine",
        "ark nine",
        "Ark IX",
        "Ark",
        "ark ix"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 2013
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6149-623",
    "why": "TV|wantNone|relNone|single|refuse:no_match",
    "releaseTitle": "[Koto] Chibi Maruko-chan TV 01-02",
    "target": {
      "titles": [
        "Chibi Maruko-chan 2",
        "chibi maruko chan 2",
        "Chibi Maruko-chan Vol.2",
        "Chibi Maruko-chan Vol. 2",
        "Chibi Maruko-chan Volume 2",
        "chibi maruko chan Vol.2",
        "chibi maruko chan Vol. 2",
        "chibi maruko chan Volume 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 143,
      "format": "TV",
      "latestAired": 1,
      "year": 1995
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "166829-624",
    "why": "TV_SHORT|wantS11|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 11 - 01 [1080p][HEVC][Multiple Subtitle] [ENG][POR-BR][SPA-LA][SPA][FRE][GER][ITA][RUS]",
    "target": {
      "titles": [
        "Yami Shibai 11",
        "yami shibai 11",
        "yami shibai 11th Season",
        "yami shibai Season 11",
        "yami shibai S11",
        "Yami Shibai Vol.11",
        "Yami Shibai Vol. 11",
        "Yami Shibai Volume 11"
      ],
      "nextEpisode": 1,
      "seasonHint": 11,
      "absoluteEpisode": 131,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "20747-625",
    "why": "ONA|wantNone|relS3|single|refuse:wrong_season",
    "releaseTitle": "[X5-452] Miss Monochrome - S3 [Webrip][1080p][x265][Opus][multisubs ar.de.en.es.fr.it.pt][Vostfr]",
    "target": {
      "titles": [
        "Miss Monochrome The Animation Soccer-hen",
        "miss monochrome the animation soccer hen",
        "Miss Monochrome",
        "miss monochrome",
        "Miss Monochrome - The Animation: Soccer-hen",
        "Miss Monochrome Supporter",
        "miss monochrome supporter",
        "Miss Monochrome: Supporter"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "20747-626",
    "why": "ONA|wantNone|relS2|single|refuse:wrong_season",
    "releaseTitle": "[X5-452] Miss Monochrome - S2 [Webrip][1080p][x265][Opus][multisubs ar.de.en.es.fr.it.pt][Vostfr]",
    "target": {
      "titles": [
        "Miss Monochrome The Animation Soccer-hen",
        "miss monochrome the animation soccer hen",
        "Miss Monochrome",
        "miss monochrome",
        "Miss Monochrome - The Animation: Soccer-hen",
        "Miss Monochrome Supporter",
        "miss monochrome supporter",
        "Miss Monochrome: Supporter"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2014
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "210687-627",
    "why": "ONA|wantS4|relNone|single|refuse:no_match",
    "releaseTitle": "[AniDL] Re:Zero kara Hajimeru Break Time ( Re:ZERO ~Starting Break Time From Zero~ ) [720p][1080p][BD]",
    "target": {
      "titles": [
        "Re:Zero kara Hajimeru Kyuukei Jikan (Break Time) 4th Season",
        "Re:Zero kara Hajimeru Kyuukei Jikan (Break Time)",
        "re zero kara hajimeru kyuukei jikan break time 4th season",
        "re zero kara hajimeru kyuukei jikan break time",
        "re zero kara hajimeru kyuukei jikan break time 4th Season",
        "re zero kara hajimeru kyuukei jikan break time Season 4",
        "re zero kara hajimeru kyuukei jikan break time S4",
        "re zero kara hajimeru kyuukei jikan break time IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 29,
      "format": "ONA",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "180923-628",
    "why": "TV_SHORT|wantS10|relS10|multi|refuse:no_match",
    "releaseTitle": "[FckDubs] Lockdown Zone: Level X ( Kankin Kuiki Level X ) - 01 - Confinement [1080p h264][DDP2.0]",
    "target": {
      "titles": [
        "Lockdown Zone Lv. X",
        "Lockdown Zone Lv.",
        "lockdown zone lv x",
        "lockdown zone lv",
        "lockdown zone lv 10th Season",
        "lockdown zone lv Season 10",
        "lockdown zone lv S10",
        "lockdown zone lv X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 6,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "1514-629",
    "why": "OVA|wantS3|relS4|multi|refuse:no_match",
    "releaseTitle": "[Exiled-Destiny] UFO_Princess_Valkyrie S1-S4[480p, eng sub]",
    "target": {
      "titles": [
        "UFO Princess Walküre 3",
        "ufo princess walkure 3",
        "ufo princess walkure 3rd Season",
        "ufo princess walkure Season 3",
        "ufo princess walkure S3",
        "ufo princess walkure III",
        "UFO Princess Walküre Vol.3",
        "UFO Princess Walküre Vol. 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 2005
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "116964-630",
    "why": "ONA|wantS4|relS1|multi|refuse:wrong_season",
    "releaseTitle": "Tales.of.Demons.and.Gods.(Yao.Shen.Ji).S01-S06akaS07+EngSubs (w S01-02 resub by DuskAngels) Edited for Cotent(EFC)",
    "target": {
      "titles": [
        "Tales of Demons and Gods 4",
        "tales of demons and gods 4",
        "tales of demons and gods 4th Season",
        "tales of demons and gods Season 4",
        "tales of demons and gods S4",
        "tales of demons and gods IV",
        "Tales of Demons and Gods Vol.4",
        "Tales of Demons and Gods Vol. 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 121,
      "format": "ONA",
      "latestAired": 52,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "165159-631",
    "why": "TV|wantS10|relNone|single|accept",
    "releaseTitle": "[HnY] Beyblade X 01 - X (1080p) v2.mkv",
    "target": {
      "titles": [
        "Beyblade X",
        "Beyblade",
        "beyblade x",
        "beyblade",
        "beyblade 10th Season",
        "beyblade Season 10",
        "beyblade S10",
        "beyblade X"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 1,
      "format": "TV",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "8626-632",
    "why": "MUSIC|wantNone|relS1|single|accept",
    "releaseTitle": "Welcome to Japan Ms Elf S01E01 Good Morning Ms Elf 1080p CR WEB-DL AAC2.0 H 264-VARYG (Nihon e Youkoso Elf-san., Multi-Subs)",
    "target": {
      "titles": [
        "Good Morning",
        "good morning"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2008
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "3005-633",
    "why": "OVA|wantNone|relS17|single|refuse:no_match",
    "releaseTitle": "Bleach S17E37 Thousand-Year Blood War Shadows Gone 1080p DSNP WEB-DL AAC2.0 H 264-NTb",
    "target": {
      "titles": [
        "Shadow Skill Epilogue",
        "shadow skill epilogue",
        "Shadow Skill: Epilogue",
        "Eigi: SHADOW SKILL",
        "eigi shadow skill",
        "Shadow Skill 1",
        "shadow skill 1",
        "Shadow Skill Vol.1"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 1,
      "year": 1995
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "170953-634",
    "why": "TV_SHORT|wantS12|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 12 - 01 [1080p][HEVC][Multiple Subtitle] [ENG][POR-BR][SPA-LA][SPA][FRE][GER][ITA][RUS]",
    "target": {
      "titles": [
        "Yami Shibai 12",
        "yami shibai 12",
        "yami shibai 12th Season",
        "yami shibai Season 12",
        "yami shibai S12",
        "Yami Shibai Vol.12",
        "Yami Shibai Vol. 12",
        "Yami Shibai Volume 12"
      ],
      "nextEpisode": 1,
      "seasonHint": 12,
      "absoluteEpisode": 144,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "185646-635",
    "why": "TV_SHORT|wantS1|relNone|single|refuse:no_match",
    "releaseTitle": "[CicakRumah] Koupen-chan Extra: Hanamaru Morning Radio - Episode 1 (『コウペンちゃん』はなまるモーニングラジオ企画) [TWTR.WEB-DL, 1080P AVC, AAC, M-SUB][59ABCB02]",
    "target": {
      "titles": [
        "Koupen-chan",
        "koupen chan",
        "koupenchan"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "9716-636",
    "why": "SPECIAL|wantNone|relS10|single|refuse:no_match",
    "releaseTitle": "[IFA1] Samurai X - Rurouni Kenshin [Complete] [Triple Audio] (Animax Dubbed)",
    "target": {
      "titles": [
        "Rurouni Kenshin Review Special",
        "rurouni kenshin review special",
        "Rurouni Kenshin: Review Special",
        "Samurai X Review Special",
        "samurai x review special",
        "samurai 10th Season",
        "samurai Season 10",
        "samurai S10"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 1997
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "188619-637",
    "why": "ONA|wantNone|relS7|single|refuse:wrong_season",
    "releaseTitle": "[ASW] Natsume Yuujinchou S7 - 01 [1080p HEVC x265 10Bit][AAC]",
    "target": {
      "titles": [
        "Natsume Yuujinchou × Kumamoto-ken Hitoyoshi Kuma de no Yasashii",
        "natsume yuujinchou x kumamoto ken hitoyoshi kuma de no yasashii",
        "Natsume Yuujinchou × Kumamoto-ken: Hitoyoshi Kuma de no Yasashii Jikan",
        "natsume yuujinchou x kumamoto ken hitoyoshi kuma de no yasashii jikan",
        "Natsume's Book of Friends",
        "natsume s book of friends",
        "Natsume Yuujinchou",
        "natsume yuujinchou"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "114442-638",
    "why": "OVA|wantS5|relS5|multi|refuse:no_match",
    "releaseTitle": "Tenchi Muyo! Ryo-Ohki S1-S5 (BDRip 1440x1080p x265 HEVC TrueHD FLACx2 5.1x2+2.0)(Dual Audio)[sxales]",
    "target": {
      "titles": [
        "tenchi ova 5",
        "tenchi ova 5th Season",
        "tenchi ova Season 5",
        "tenchi ova S5",
        "tenchi ova V",
        "tenchi ova Vol.5",
        "tenchi ova Vol. 5",
        "tenchi ova Volume 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "114442-639",
    "why": "OVA|wantS5|relNone|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Tenchi Muyou! Ryououki Dai Go-ki - 01 [1080p][Multiple Subtitle].mkv (Torrent) - AniDex",
    "target": {
      "titles": [
        "tenchi ova 5",
        "tenchi ova 5th Season",
        "tenchi ova Season 5",
        "tenchi ova S5",
        "tenchi ova V",
        "tenchi ova Vol.5",
        "tenchi ova Vol. 5",
        "tenchi ova Volume 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "OVA",
      "latestAired": 6,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "711-640",
    "why": "MOVIE|wantNone|relS14|single|refuse:wrong_season",
    "releaseTitle": "Star Blazers Space Battleship Yamato S14E18 Chain Warp Yamato Cross Over Time 1080p CR WEB-DL AAC2.0 H 264-VARYG (Yamato yo Towa ni: REBEL3199, Multi-Subs)",
    "target": {
      "titles": [
        "Uchuu Senkan Yamato (1977)",
        "uchuu senkan yamato 1977",
        "Space Battleship Yamato The Movie",
        "space battleship yamato the movie",
        "Space Battleship Yamato: The Movie",
        "Uchuu Senkan Yamato (Movie)",
        "uchuu senkan yamato movie",
        "Space Battleship Yamato"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1977
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "711-641",
    "why": "MOVIE|wantNone|relS13|single|accept",
    "releaseTitle": "Star Blazers Space Battleship Yamato S13E00 Star Blazers Chronicle 2202 1080p CR WEB-DL AAC2.0 H 264-VARYG (Uchuu Senkan Yamato 2199)",
    "target": {
      "titles": [
        "Uchuu Senkan Yamato (1977)",
        "uchuu senkan yamato 1977",
        "Space Battleship Yamato The Movie",
        "space battleship yamato the movie",
        "Space Battleship Yamato: The Movie",
        "Uchuu Senkan Yamato (Movie)",
        "uchuu senkan yamato movie",
        "Space Battleship Yamato"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MOVIE",
      "latestAired": 1,
      "year": 1977
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "166219-642",
    "why": "ONA|wantS4|relNone|multi|refuse:no_match",
    "releaseTitle": "Tunshi Xingkong - 086-87 - Swallowed Star - (to kick start new season)",
    "target": {
      "titles": [
        "Swallowed Star 4th Season",
        "Swallowed Star",
        "swallowed star 4th season",
        "swallowed star",
        "swallowed star 4th Season",
        "swallowed star Season 4",
        "swallowed star S4",
        "swallowed star IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 86,
      "format": "ONA",
      "latestAired": 175,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "6299-643",
    "why": "SPECIAL|wantS4|relS4|multi|accept",
    "releaseTitle": "Maria-sama ga Miteru 4th Season &quot;Maria-sama ni wa Naisho&quot; 1-11 (Complete)",
    "target": {
      "titles": [
        "Maria-sama ga Miteru 4th Season Maria-sama ni wa Naisho.",
        "Maria-sama ga Miteru Maria-sama ni wa Naisho.",
        "maria sama ga miteru 4th season maria sama ni wa naisho",
        "maria sama ga miteru maria sama ni wa naisho",
        "maria sama ga miteru maria sama ni wa naisho 4th Season",
        "maria sama ga miteru maria sama ni wa naisho Season 4",
        "maria sama ga miteru maria sama ni wa naisho S4",
        "maria sama ga miteru maria sama ni wa naisho IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 11,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6299-644",
    "why": "SPECIAL|wantS4|relNone|multi|accept",
    "releaseTitle": "[SMNF] Maria-sama ga Miteru 4th Ni wa Naisho 01-08 AVI-MP3",
    "target": {
      "titles": [
        "Maria-sama ga Miteru 4th Season Maria-sama ni wa Naisho.",
        "Maria-sama ga Miteru Maria-sama ni wa Naisho.",
        "maria sama ga miteru 4th season maria sama ni wa naisho",
        "maria sama ga miteru maria sama ni wa naisho",
        "maria sama ga miteru maria sama ni wa naisho 4th Season",
        "maria sama ga miteru maria sama ni wa naisho Season 4",
        "maria sama ga miteru maria sama ni wa naisho S4",
        "maria sama ga miteru maria sama ni wa naisho IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 11,
      "year": 2009
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "6299-645",
    "why": "SPECIAL|wantS4|relS4|multi|refuse:no_match",
    "releaseTitle": "[漏勺rip] Maria-sama ga Miteru: 4th Season [BDrip X264 AAC 720P]",
    "target": {
      "titles": [
        "Maria-sama ga Miteru 4th Season Maria-sama ni wa Naisho.",
        "Maria-sama ga Miteru Maria-sama ni wa Naisho.",
        "maria sama ga miteru 4th season maria sama ni wa naisho",
        "maria sama ga miteru maria sama ni wa naisho",
        "maria sama ga miteru maria sama ni wa naisho 4th Season",
        "maria sama ga miteru maria sama ni wa naisho Season 4",
        "maria sama ga miteru maria sama ni wa naisho S4",
        "maria sama ga miteru maria sama ni wa naisho IV"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 11,
      "year": 2009
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "108992-646",
    "why": "TV|wantNone|relS1|single|accept",
    "releaseTitle": "[Judas] Mebius Dust - S01E01 [1080p][HEVC x265 10bit][Multi-Subs] (Weekly)",
    "target": {
      "titles": [
        "Mebius Dust",
        "mebius dust",
        "Mobius Dust",
        "mobius dust",
        "Project Anima",
        "project anima",
        "Möbius Dust"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "121177-647",
    "why": "ONA|wantS2|relS6|multi|refuse:wrong_season",
    "releaseTitle": "Wu Dong Qiankun Season 6 (Martial Universe) 4K",
    "target": {
      "titles": [
        "Martial Universe 2nd Season",
        "Martial Universe",
        "martial universe 2nd season",
        "martial universe",
        "martial universe 2nd Season",
        "martial universe Season 2",
        "martial universe S2",
        "martial universe II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 13,
      "format": "ONA",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "99741-648",
    "why": "TV_SHORT|wantS4|relNone|multi|refuse:no_match",
    "releaseTitle": "[HorribleSubs] Ame-con!! [1080p] (unofficial batch)",
    "target": {
      "titles": [
        "Ame-iro Cocoa (2017)",
        "ame iro cocoa 2017",
        "ame iro cocoa 2017 4th Season",
        "ame iro cocoa 2017 Season 4",
        "ame iro cocoa 2017 S4",
        "ame iro cocoa 2017 IV",
        "Ameiro Cocoa Series Ame-con!!",
        "ameiro cocoa series ame con"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 37,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2017
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "20929-649",
    "why": "TV_SHORT|wantNone|relS2|multi|refuse:wrong_episode",
    "releaseTitle": "[Podongi] Ketsuekigata-kun! 2 - 02 (720x438)",
    "target": {
      "titles": [
        "Ketsuekigata-kun! 2",
        "ketsuekigata kun 2",
        "Ketsuekigata-kun! Vol.2",
        "Ketsuekigata-kun! Vol. 2",
        "Ketsuekigata-kun! Volume 2",
        "ketsuekigata kun Vol.2",
        "ketsuekigata kun Vol. 2",
        "ketsuekigata kun Volume 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 13,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2015
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "155971-650",
    "why": "TV_SHORT|wantNone|relS3|multi|refuse:wrong_season",
    "releaseTitle": "[Seigyoku] Hyakushou Kizoku - Season 3 (WEB 1080p Batch) | Noble Farmer | The Farmer's Days",
    "target": {
      "titles": [
        "Noble Farmer",
        "noble farmer",
        "Hyakushou Kizoku",
        "hyakushou kizoku",
        "Hyakusho Kizoku-the farmer's days",
        "hyakusho kizoku the farmer s days",
        "Nobles Paysans",
        "nobles paysans"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "177922-651",
    "why": "TV_SHORT|wantS13|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 13 - 01 [1080p][HEVC][Multiple Subtitle] [ENG][POR-BR][SPA-LA][SPA][ARA][FRE][GER][ITA][RUS]",
    "target": {
      "titles": [
        "Yami Shibai 13",
        "yami shibai 13",
        "yami shibai 13th Season",
        "yami shibai Season 13",
        "yami shibai S13",
        "Yami Shibai Vol.13",
        "Yami Shibai Vol. 13",
        "Yami Shibai Volume 13"
      ],
      "nextEpisode": 1,
      "seasonHint": 13,
      "absoluteEpisode": 157,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "177922-652",
    "why": "TV_SHORT|wantS13|relS13|multi|accept",
    "releaseTitle": "Theatre.of.Darkness.Yamishibai.S13E01.1080p.CR.WEB-DL.AAC2.0.H.264-NanDesuKa.mkv",
    "target": {
      "titles": [
        "Yami Shibai 13",
        "yami shibai 13",
        "yami shibai 13th Season",
        "yami shibai Season 13",
        "yami shibai S13",
        "Yami Shibai Vol.13",
        "Yami Shibai Vol. 13",
        "Yami Shibai Volume 13"
      ],
      "nextEpisode": 1,
      "seasonHint": 13,
      "absoluteEpisode": 157,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "106320-653",
    "why": "OVA|wantS2|relNone|multi|accept",
    "releaseTitle": "[Abysswalker] Boku no Yayoi-san (ボクの弥生さん) [1080p][WEB-DL]",
    "target": {
      "titles": [
        "Boku no Yayoi-san 2",
        "boku no yayoi san 2",
        "boku no yayoi san 2nd Season",
        "boku no yayoi san Season 2",
        "boku no yayoi san S2",
        "boku no yayoi san II",
        "Boku no Yayoi-san Vol.2",
        "Boku no Yayoi-san Vol. 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 3,
      "format": "OVA",
      "latestAired": 2,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "21437-654",
    "why": "SPECIAL|wantNone|relS5|multi|accept",
    "releaseTitle": "[MyaaSubs] Teekyuu 5 - OVA [BD 720p FLAC]",
    "target": {
      "titles": [
        "Teekyuu 5 Specials",
        "teekyuu 5 specials",
        "Teekyuu 5th Season Specials",
        "Teekyuu S5 Specials",
        "Teekyuu V Specials",
        "teekyuu 5th Season specials",
        "teekyuu S5 specials",
        "teekyuu V specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2015
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "185088-655",
    "why": "TV_SHORT|wantS14|relS14|multi|accept",
    "releaseTitle": "[ToonsHub] Theatre of Darkness Yamishibai S14E01 1080p CR WEB-DL AAC2.0 H.264 (Multi-Subs)",
    "target": {
      "titles": [
        "Yami Shibai 14",
        "yami shibai 14",
        "yami shibai 14th Season",
        "yami shibai Season 14",
        "yami shibai S14",
        "Yami Shibai Vol.14",
        "Yami Shibai Vol. 14",
        "Yami Shibai Volume 14"
      ],
      "nextEpisode": 1,
      "seasonHint": 14,
      "absoluteEpisode": 170,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "185088-656",
    "why": "TV_SHORT|wantS14|relNone|multi|accept",
    "releaseTitle": "[SubsPlease] Yami Shibai 14 - 01 (1080p) [12B81C74].mkv",
    "target": {
      "titles": [
        "Yami Shibai 14",
        "yami shibai 14",
        "yami shibai 14th Season",
        "yami shibai Season 14",
        "yami shibai S14",
        "Yami Shibai Vol.14",
        "Yami Shibai Vol. 14",
        "Yami Shibai Volume 14"
      ],
      "nextEpisode": 1,
      "seasonHint": 14,
      "absoluteEpisode": 170,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "206354-657",
    "why": "ONA|wantS7|relS7|multi|accept",
    "releaseTitle": "[ASW] Quanzhi Fashi S7 - 01 [1080p HEVC x265 10Bit][AAC]",
    "target": {
      "titles": [
        "Versatile Mage (2026)",
        "versatile mage 2026",
        "versatile mage 2026 7th Season",
        "versatile mage 2026 Season 7",
        "versatile mage 2026 S7",
        "versatile mage 2026 VII",
        "Quanzhi Fashi 7",
        "quanzhi fashi 7"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": 73,
      "format": "ONA",
      "latestAired": 12,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "143145-658",
    "why": "ONA|wantNone|relS8|multi|accept",
    "releaseTitle": "[Anime-Releases] The Missing 8 [complete]",
    "target": {
      "titles": [
        "The Missing 8",
        "the missing 8",
        "The Missing Vol.8",
        "The Missing Vol. 8",
        "The Missing Volume 8",
        "the missing Vol.8",
        "the missing Vol. 8",
        "the missing Volume 8"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": 1,
      "format": "ONA",
      "latestAired": 8,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "152636-659",
    "why": "SPECIAL|wantNone|relNone|single|refuse:junk_extra",
    "releaseTitle": "Blue Archive: 1.5 Shuunenkinen Short Animation | Blue Archive: 1.5th Anniversary Short Animation - New Summer Animation PV (WEB 1080p)",
    "target": {
      "titles": [
        "Blue Archive 1.5 Shuunen Kinen",
        "blue archive 1 5 shuunen kinen",
        "Blue Archive: 1.5 Shuunen Kinen Short Animation",
        "blue archive 1 5 shuunen kinen short animation",
        "blue archive 1 5th Season shuunen kinen",
        "blue archive 1 S5 shuunen kinen",
        "blue archive 1 V shuunen kinen",
        "blue archive 1 5th Season shuunen kinen short animation"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "junk_extra"
  },
  {
    "id": "98759-660",
    "why": "SPECIAL|wantNone|relS6|multi|accept",
    "releaseTitle": "Teekyuu 6 Specials",
    "target": {
      "titles": [
        "Teekyuu 6 Specials",
        "teekyuu 6 specials",
        "Teekyuu 6th Season Specials",
        "Teekyuu S6 Specials",
        "Teekyuu VI Specials",
        "teekyuu 6th Season specials",
        "teekyuu S6 specials",
        "teekyuu VI specials"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 2,
      "year": 2016
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "175035-661",
    "why": "ONA|wantS1|relS1|multi|refuse:wrong_episode",
    "releaseTitle": "Pokemon Concierge S01E05 1080p HEVC x265-MeGusta",
    "target": {
      "titles": [
        "Pokemon Concierge (2025)",
        "pokemon concierge 2025",
        "Pokémon Concierge Part 2",
        "pokemon concierge part 2",
        "pokemon concierge Part 2",
        "pokemon concierge Cour 2",
        "pokemon concierge part Part 2",
        "pokemon concierge part Cour 2"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 4,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "117572-662",
    "why": "ONA|wantS8|relNone|multi|accept",
    "releaseTitle": "Huyao Xiao Hongniang TV1 1-13",
    "target": {
      "titles": [
        "Huyao Xiao Hongniang Jin Chenxi",
        "huyao xiao hongniang jin chenxi",
        "huyao xiao hongniang",
        "Huyao Xiao Hongniang: Jin Chenxi",
        "Fox Spirit Matchmaker 8",
        "fox spirit matchmaker 8",
        "fox spirit matchmaker 8th Season",
        "fox spirit matchmaker Season 8"
      ],
      "nextEpisode": 1,
      "seasonHint": 8,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "122672-663",
    "why": "ONA|wantS9|relNone|multi|accept",
    "releaseTitle": "Fox Spirit Matchmaker (Hu Yao Xiao Hong Niang) (Arcs 01-11)",
    "target": {
      "titles": [
        "Fox Spirit Matchmaker Mutian City Chapter",
        "fox spirit matchmaker mutian city chapter",
        "fox spirit matchmaker",
        "Fox Spirit Matchmaker: Mutian City Chapter",
        "Huyao Xiao Hongniang Mu Tiancheng",
        "huyao xiao hongniang mu tiancheng",
        "huyao xiao hongniang",
        "Huyao Xiao Hongniang: Mu Tiancheng"
      ],
      "nextEpisode": 1,
      "seasonHint": 9,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "115800-664",
    "why": "ONA|wantNone|relS4|multi|refuse:no_match",
    "releaseTitle": "[GM-Team][国漫][全职法师 第4季][Quanzhi Fashi 4th Season][2020][01-12 Fin][AVC][GB][1080P]",
    "target": {
      "titles": [
        "Full-Time Magister IV",
        "Full-Time Magister",
        "full time magister iv",
        "full time magister",
        "full time magister 4th Season",
        "full time magister Season 4",
        "full time magister S4",
        "full time magister IV"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2020
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "131459-665",
    "why": "TV_SHORT|wantNone|relS8|multi|accept",
    "releaseTitle": "[KPMP] Wasimo 8 (2020) [HDTV x265 10bit AAC]",
    "target": {
      "titles": [
        "Washimo (2020)",
        "washimo 2020",
        "wasimo 8"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 40,
      "year": 2020
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "132528-666",
    "why": "TV_SHORT|wantS1|relS2|multi|refuse:no_match",
    "releaseTitle": "[Erai-raws] Kaginado Season 2 - 01 [1080p][Multiple Subtitle][A15E8885].mkv",
    "target": {
      "titles": [
        "Key, etc.",
        "key etc",
        "Kagi-nado",
        "kagi nado",
        "kaginado",
        "Kaginado",
        "KAGINADO",
        "KAGI-NADO"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "177230-667",
    "why": "ONA|wantS7|relNone|multi|accept",
    "releaseTitle": "[YES] Ponkotsu Quest - Maou to Haken no Mamono-tachi - 01-72 END (AniTV 1920x1080 AVC AAC)",
    "target": {
      "titles": [
        "Ponkotsu Quest Maou to Haken no",
        "ponkotsu quest maou to haken no",
        "ponkotsu quest maou to haken no 7th Season",
        "ponkotsu quest maou to haken no Season 7",
        "ponkotsu quest maou to haken no S7",
        "ponkotsu quest maou to haken no VII",
        "ponkotsu quest 7th Season",
        "ponkotsu quest Season 7"
      ],
      "nextEpisode": 1,
      "seasonHint": 7,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "136146-668",
    "why": "ONA|wantS5|relS1|multi|accept",
    "releaseTitle": "Wonderland.(Wan.Jie.Xian.Zong).S01-S05.HEVC.(EFC).v2",
    "target": {
      "titles": [
        "Wonderland 5",
        "wonderland 5",
        "wonderland 5th Season",
        "wonderland Season 5",
        "wonderland S5",
        "wonderland V",
        "Wonderland Vol.5",
        "Wonderland Vol. 5"
      ],
      "nextEpisode": 1,
      "seasonHint": 5,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 48,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "131927-669",
    "why": "TV_SHORT|wantNone|relS9|multi|accept",
    "releaseTitle": "[KPMP] Wasimo 9 (2021) [HDTV x265 10bit AAC]",
    "target": {
      "titles": [
        "Washimo (2021)",
        "washimo 2021",
        "wasimo 9"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 40,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139588-670",
    "why": "SPECIAL|wantNone|relS9|single|accept",
    "releaseTitle": "Yami Shibai 9 1-13 + Special (WEB 720p) [Erai-raws - Unofficial Batch]",
    "target": {
      "titles": [
        "Theatre of Darkness Yamishibai 9 Special",
        "theater of darkness yamishibai 9 special",
        "Theatre of Darkness: Yamishibai 9 Special",
        "Theatre of Darkness Yamishibai 9th Season Special",
        "Theatre of Darkness Yamishibai S9 Special",
        "Theatre of Darkness Yamishibai IX Special",
        "theater of darkness yamishibai 9th Season special",
        "theater of darkness yamishibai S9 special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "139588-671",
    "why": "SPECIAL|wantNone|relS12|single|refuse:wrong_season",
    "releaseTitle": "Theatre of Darkness Yamishibai S12E10 Inkstone 1080p CR WEB-DL AAC2.0 H 264-VARYG (Yami Shibai, Multi-Subs)",
    "target": {
      "titles": [
        "Theatre of Darkness Yamishibai 9 Special",
        "theater of darkness yamishibai 9 special",
        "Theatre of Darkness: Yamishibai 9 Special",
        "Theatre of Darkness Yamishibai 9th Season Special",
        "Theatre of Darkness Yamishibai S9 Special",
        "Theatre of Darkness Yamishibai IX Special",
        "theater of darkness yamishibai 9th Season special",
        "theater of darkness yamishibai S9 special"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "SPECIAL",
      "latestAired": 1,
      "year": 2021
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "140842-672",
    "why": "TV_SHORT|wantS1|relNone|single|accept",
    "releaseTitle": "[Erai-raws] Chiikawa - 01 ~ 84 [480p][BATCH] [ENG]",
    "target": {
      "titles": [
        "Chiikawa",
        "chiikawa",
        "Nanka Chiisakute Kawaii Yatsu",
        "nanka chiisakute kawaii yatsu"
      ],
      "nextEpisode": 1,
      "seasonHint": 1,
      "absoluteEpisode": 1,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "145012-673",
    "why": "ONA|wantNone|relNone|single|refuse:junk_extra",
    "releaseTitle": "[TardS] Kamigawa: Kagayakeru Sekai (Kamigawa Neon Dynasty Official Animated Trailer - Magic The Gathering) (WEB 1080p)",
    "target": {
      "titles": [
        "Kamigawa Neon Dynasty",
        "kamigawa neon dynasty",
        "Kamigawa: Neon Dynasty",
        "Magic: The Gathering",
        "magic the gathering",
        "Kamigawa Kagayakeru Sekai",
        "kamigawa kagayakeru sekai",
        "Kamigawa: Kagayakeru Sekai"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "junk_extra"
  },
  {
    "id": "159454-674",
    "why": "TV_SHORT|wantNone|relS1|single|accept",
    "releaseTitle": "[Gecko] Tom & Jerry Gokko S01E01-E22 (+S00E01) | とむとじぇりーごっこ (2022) [YTB.WEB-DL 1080P AVC, Opus][BATCH]",
    "target": {
      "titles": [
        "Tom & Jerry Gokko",
        "tom and jerry gokko",
        "Tom to Jerry Gokko",
        "tom to jerry gokko",
        "Tom and Jerry (2022)",
        "tom and jerry 2022",
        "Tom to Jerry",
        "tom to jerry"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "142826-675",
    "why": "TV_SHORT|wantS10|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 10",
        "yami shibai 10",
        "yami shibai 10th Season",
        "yami shibai Season 10",
        "yami shibai S10",
        "yami shibai X",
        "Yami Shibai Vol.10",
        "Yami Shibai Vol. 10"
      ],
      "nextEpisode": 1,
      "seasonHint": 10,
      "absoluteEpisode": 118,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2022
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "142016-676",
    "why": "TV_SHORT|wantS4|relS1|multi|refuse:wrong_season",
    "releaseTitle": "[neoHEVC] Yatogame-chan Kansatsu Nikki [Season 1-4] [BD WEB 1080p x265 HEVC AAC]",
    "target": {
      "titles": [
        "Yatogame-chan Kansatsu Nikki 4",
        "yatogame chan kansatsu nikki 4",
        "yatogame chan kansatsu nikki 4th Season",
        "yatogame chan kansatsu nikki Season 4",
        "yatogame chan kansatsu nikki S4",
        "yatogame chan kansatsu nikki IV",
        "Yatogame-chan Kansatsu Nikki Vol.4",
        "Yatogame-chan Kansatsu Nikki Vol. 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 37,
      "format": "TV_SHORT",
      "latestAired": 10,
      "year": 2022
    },
    "expect": "refuse",
    "expectReason": "wrong_season"
  },
  {
    "id": "137885-677",
    "why": "ONA|wantS11|relNone|multi|accept",
    "releaseTitle": "Huyao Xiao Hongniang TV1 1-13",
    "target": {
      "titles": [
        "foxspirit11",
        "foxspirit11 11th Season",
        "foxspirit11 Season 11",
        "foxspirit11 S11",
        "huyao xiao hongniang",
        "Huyao Xiao Hongniang: Wu Mu",
        "huyao xiao hongniang wu mu",
        "Fox Spirit Matchmaker 11"
      ],
      "nextEpisode": 1,
      "seasonHint": 11,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "137885-678",
    "why": "ONA|wantS11|relS11|multi|accept",
    "releaseTitle": "[GuodongSubs][Fox Spirit Matchmaker][Hu Yao Xiao Hong Niang][Season11][English][MKV][EP01-03]",
    "target": {
      "titles": [
        "foxspirit11",
        "foxspirit11 11th Season",
        "foxspirit11 Season 11",
        "foxspirit11 S11",
        "huyao xiao hongniang",
        "Huyao Xiao Hongniang: Wu Mu",
        "huyao xiao hongniang wu mu",
        "Fox Spirit Matchmaker 11"
      ],
      "nextEpisode": 1,
      "seasonHint": 11,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "163203-679",
    "why": "MUSIC|wantNone|relNone|single|refuse:wrong_episode",
    "releaseTitle": "[notShroud] Jujutsu Kaisen (2023) v2 - 17 - Thunderclap, Part 2 [1080p BD REMUX AVC FLAC] [Dual Audio]",
    "target": {
      "titles": [
        "SEVENTEEN",
        "seventeen",
        "17"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "MUSIC",
      "latestAired": 1,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "170511-680",
    "why": "TV_SHORT|wantNone|relS1|multi|refuse:no_match",
    "releaseTitle": "[Gecko] Sumikko Gurashi Sorairo no Mainichi Tokubetsu-hen - S01E01 (すみっコぐらし そらいろのまいにち 特別編; Edited/Special Edition) (2025) [TVER.WEB-DL 1080P AVC, AAC][4DF423DC]",
    "target": {
      "titles": [
        "Sumikko Gurashi Sorairo no Mainichi",
        "sumikko gurashi sorairo no mainichi",
        "Sumikko Gurashi: Sorairo no Mainichi"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 5,
      "year": 2023
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "166829-681",
    "why": "TV_SHORT|wantS11|relS1|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai - S01 ~ S11 [1080p][BATCH][Multiple Subtitle]",
    "target": {
      "titles": [
        "Yami Shibai 11",
        "yami shibai 11",
        "yami shibai 11th Season",
        "yami shibai Season 11",
        "yami shibai S11",
        "Yami Shibai Vol.11",
        "Yami Shibai Vol. 11",
        "Yami Shibai Volume 11"
      ],
      "nextEpisode": 1,
      "seasonHint": 11,
      "absoluteEpisode": 131,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2023
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "168083-682",
    "why": "ONA|wantS12|relNone|multi|accept",
    "releaseTitle": "Huyao Xiao Hongniang TV1 1-13",
    "target": {
      "titles": [
        "Fox Fairy Little Matchmaker Flowers in the Mirror",
        "fox fairy little matchmaker flowers in the mirror",
        "fox fairy little matchmaker",
        "Fox Fairy Little Matchmaker: Flowers in the Mirror Chapter",
        "fox fairy little matchmaker flowers in the mirror chapter",
        "Huyao Xiao Hongniang Jinghua Yuan",
        "huyao xiao hongniang jinghua yuan",
        "huyao xiao hongniang"
      ],
      "nextEpisode": 1,
      "seasonHint": 12,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2024
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "168083-683",
    "why": "ONA|wantS12|relNone|multi|refuse:no_match",
    "releaseTitle": "[AnimeRG] Fox Spirit Matchmaker - 1 [1280X720] [English Sub] [Web-DL] [Pseudo-ReleaseBitch] V2.mkv",
    "target": {
      "titles": [
        "Fox Fairy Little Matchmaker Flowers in the Mirror",
        "fox fairy little matchmaker flowers in the mirror",
        "fox fairy little matchmaker",
        "Fox Fairy Little Matchmaker: Flowers in the Mirror Chapter",
        "fox fairy little matchmaker flowers in the mirror chapter",
        "Huyao Xiao Hongniang Jinghua Yuan",
        "huyao xiao hongniang jinghua yuan",
        "huyao xiao hongniang"
      ],
      "nextEpisode": 1,
      "seasonHint": 12,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 10,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "183383-684",
    "why": "TV_SHORT|wantS3|relS1|multi|refuse:no_match",
    "releaseTitle": "[neoDESU] Love Live! Superstar!! [Season 1-3] [BD 1080p x265 HEVC OPUS AAC] [Dual Audio]",
    "target": {
      "titles": [
        "love live superstar nhk e tokubetsu part 3rd Season",
        "love live superstar nhk e tokubetsu part Season 3",
        "love live superstar nhk e tokubetsu part S3",
        "love live superstar nhk e tokubetsu part III",
        "Love Live! Superstar!! Season 3 Liella no Uta",
        "Love Live! Superstar!! Liella no Uta",
        "love live superstar season 3 liella no uta",
        "love live superstar liella no uta"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 12,
      "year": 2024
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "193883-685",
    "why": "TV_SHORT|wantS3|relNone|single|accept",
    "releaseTitle": "【MCE汉化组】[小哥斯拉的逆襲][Chibi Godzilla no Gyakushuu][03][繁體][1080P][x264 AAC]",
    "target": {
      "titles": [
        "Chibi Godzilla Raids Again (2025)",
        "chibi godzilla raids again 2025",
        "chibi godzilla raids again 2025 3rd Season",
        "chibi godzilla raids again 2025 Season 3",
        "chibi godzilla raids again 2025 S3",
        "chibi godzilla raids again 2025 III",
        "Gyakushuu 2025",
        "gyakushuu 2025"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 3,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "182877-686",
    "why": "TV_SHORT|wantS2|relS10|multi|refuse:no_match",
    "releaseTitle": "[FckDubs] Lockdown Zone: Level X ( Kankin Kuiki Level X ) - 01 - Confinement [1080p h264][DDP2.0]",
    "target": {
      "titles": [
        "Kankin Kuiki Level X (2025)",
        "Kankin Kuiki Level (2025)",
        "kankin kuiki level x 2025",
        "kankin kuiki level 2025",
        "kankin kuiki level 2025 2nd Season",
        "kankin kuiki level 2025 Season 2",
        "kankin kuiki level 2025 S2",
        "kankin kuiki level 2025 II"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": 7,
      "format": "TV_SHORT",
      "latestAired": 6,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "188653-687",
    "why": "TV_SHORT|wantNone|relS3|multi|refuse:wrong_episode",
    "releaseTitle": "[PuniRunes Wiki] PuniRunes Puni 3 - 03 (ABEMA 1280x720 x264 AAC).mkv",
    "target": {
      "titles": [
        "Punirunes Puni 3",
        "punirunes puni 3",
        "Punirunes: Puni 3",
        "Punirunes Puni Vol.3",
        "Punirunes Puni Vol. 3",
        "Punirunes Puni Volume 3",
        "punirunes puni Vol.3",
        "punirunes puni Vol. 3"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 26,
      "year": 2025
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "194088-688",
    "why": "TV_SHORT|wantS15|relNone|multi|accept",
    "releaseTitle": "[Erai-raws] Yami Shibai 15 - 01 [1080p CR WEBRip HEVC AAC][MultiSub][88E47A01]",
    "target": {
      "titles": [
        "Yami Shibai 15",
        "yami shibai 15",
        "yami shibai 15th Season",
        "yami shibai Season 15",
        "yami shibai S15",
        "Yami Shibai Vol.15",
        "Yami Shibai Vol. 15",
        "Yami Shibai Volume 15"
      ],
      "nextEpisode": 1,
      "seasonHint": 15,
      "absoluteEpisode": 183,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2025
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "206270-689",
    "why": "ONA|wantS3|relS3|single|accept",
    "releaseTitle": "[HuangSubs] The Demon Hunter Season 3 01-15 (1080p) | (沧元图 第三季 Cang Yuan Tu 3)",
    "target": {
      "titles": [
        "The Demon Hunter 3",
        "the demon hunter 3",
        "the demon hunter 3rd Season",
        "the demon hunter Season 3",
        "the demon hunter S3",
        "the demon hunter III",
        "The Demon Hunter Vol.3",
        "The Demon Hunter Vol. 3"
      ],
      "nextEpisode": 1,
      "seasonHint": 3,
      "absoluteEpisode": 3,
      "format": "ONA",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "214855-690",
    "why": "ONA|wantS4|relNone|single|refuse:wrong_episode",
    "releaseTitle": "[ReinForce] Fate／Grand Order ~Fujimaru Ritsuka wa Wakaranai~ (BDRip 1920x1080 x264 FLAC)",
    "target": {
      "titles": [
        "Fate/Grand Order Fujimaru Ritsuka wa Wakaranai",
        "fate grand order fujimaru ritsuka wa wakaranai",
        "fate grand order fujimaru ritsuka wa wakaranai 4th Season",
        "fate grand order fujimaru ritsuka wa wakaranai Season 4",
        "fate grand order fujimaru ritsuka wa wakaranai S4",
        "fate grand order fujimaru ritsuka wa wakaranai IV",
        "fate grand order 4th Season",
        "fate grand order Season 4"
      ],
      "nextEpisode": 1,
      "seasonHint": 4,
      "absoluteEpisode": 4,
      "format": "ONA",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  },
  {
    "id": "208824-691",
    "why": "TV_SHORT|wantNone|relS1|single|refuse:no_match",
    "releaseTitle": "[Gecko] Plannosaurus Serious Paleontology Club - S01E01 (プラノサウルス ガチコセイブツ部; Planosaurus Gachi Koseibutsu-bu) [YTB.WEB-DL 1080P AVC, Opus][F7F1B56D]",
    "target": {
      "titles": [
        "Plannosaurus Gachi Koseibutsu-bu",
        "plannosaurus gachi koseibutsu bu",
        "Plannosaurus Seriously Extinct Creatures Club",
        "plannosaurus seriously extinct creatures club"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "208824-692",
    "why": "TV_SHORT|wantNone|relNone|single|accept",
    "releaseTitle": "[JibaRAWS] Plannosaurus Gachi Koseibutsu Bu - 01 (AMZN 1080p)",
    "target": {
      "titles": [
        "Plannosaurus Gachi Koseibutsu-bu",
        "plannosaurus gachi koseibutsu bu",
        "Plannosaurus Seriously Extinct Creatures Club",
        "plannosaurus seriously extinct creatures club"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "213516-693",
    "why": "ONA|wantS2|relNone|single|accept",
    "releaseTitle": "[GM-Team][国漫][吞噬星空 决战原始星][Swallowed Star][Movie][2026][HEVC][GB][4K]",
    "target": {
      "titles": [
        "Swallowed Star Showdown on Primeval",
        "swallowed star showdown on primeval",
        "swallowed star 2nd Season",
        "swallowed star Season 2",
        "swallowed star S2",
        "swallowed star II",
        "Swallowed Star: Showdown on Primeval Star",
        "swallowed star showdown on primeval star"
      ],
      "nextEpisode": 1,
      "seasonHint": 2,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "203939-694",
    "why": "TV_SHORT|wantS16|relNone|multi|accept",
    "releaseTitle": "[SubsPlease] Yami Shibai 16 (01-13) (1080p) [Batch]",
    "target": {
      "titles": [
        "Yami Shibai 16",
        "yami shibai 16",
        "yami shibai 16th Season",
        "yami shibai Season 16",
        "yami shibai S16",
        "Yami Shibai Vol.16",
        "Yami Shibai Vol. 16",
        "Yami Shibai Volume 16"
      ],
      "nextEpisode": 1,
      "seasonHint": 16,
      "absoluteEpisode": 196,
      "format": "TV_SHORT",
      "latestAired": 13,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "213359-695",
    "why": "TV_SHORT|wantS17|relS17|single|accept",
    "releaseTitle": "[Gecko] Theatre of Darkness Yamishibai - S17E01 (闇芝居; Yami Shibai 17) [YTB.WEB-DL 1080P AVC, Opus][985E4FAF]",
    "target": {
      "titles": [
        "Theatre of Darkness Yamishibai 17",
        "theater of darkness yamishibai 17",
        "theater of darkness 17th Season",
        "theater of darkness Season 17",
        "theater of darkness S17",
        "theater of darkness",
        "Theatre of Darkness: Yamishibai 17",
        "Theatre of Darkness Yamishibai Vol.17"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 17,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "accept",
    "expectReason": null
  },
  {
    "id": "213359-696",
    "why": "TV_SHORT|wantS17|relS17|single|refuse:no_match",
    "releaseTitle": "[ToonsHub] Yamishibai S17E01 1080p AMZN WEB-DL DDP2.0 H.264 (Theatre of Darkness: Yamishibai)",
    "target": {
      "titles": [
        "Theatre of Darkness Yamishibai 17",
        "theater of darkness yamishibai 17",
        "theater of darkness 17th Season",
        "theater of darkness Season 17",
        "theater of darkness S17",
        "theater of darkness",
        "Theatre of Darkness: Yamishibai 17",
        "Theatre of Darkness Yamishibai Vol.17"
      ],
      "nextEpisode": 1,
      "seasonHint": 17,
      "absoluteEpisode": 17,
      "format": "TV_SHORT",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "213486-697",
    "why": "ONA|wantS6|relS6|multi|refuse:no_match",
    "releaseTitle": "[ToonsHub] Fabulous Beasts S06E01 1080p BILI WEB-DL AAC2.0 H.265 (You Shou Yan Multi-Subs)",
    "target": {
      "titles": [
        "You Shou Yan 6th Season",
        "You Shou Yan",
        "you shou yan 6th season",
        "youshou yan 6th season",
        "you shou yan",
        "youshou yan",
        "you shou yan 6th Season",
        "you shou yan Season 6"
      ],
      "nextEpisode": 1,
      "seasonHint": 6,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 12,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "no_match"
  },
  {
    "id": "213961-698",
    "why": "ONA|wantNone|relS2|single|refuse:wrong_episode",
    "releaseTitle": "[CenturyZeta] Youjo Shenki 2 - 05 (1080p) (Youjo Senki)",
    "target": {
      "titles": [
        "Youjo Shenki 2",
        "youjo shenki 2",
        "Youjo Shenki Vol.2",
        "Youjo Shenki Vol. 2",
        "Youjo Shenki Volume 2",
        "youjo shenki Vol.2",
        "youjo shenki Vol. 2",
        "youjo shenki Volume 2"
      ],
      "nextEpisode": 1,
      "seasonHint": null,
      "absoluteEpisode": null,
      "format": "ONA",
      "latestAired": 1,
      "year": 2026
    },
    "expect": "refuse",
    "expectReason": "wrong_episode"
  }
]
