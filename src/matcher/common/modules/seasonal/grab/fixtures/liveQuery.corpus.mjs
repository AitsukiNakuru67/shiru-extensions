/**
 * Live cheap+expand acceptance fixtures (plan library_search_audit).
 * assertLiveQueries: true — production-reachable query set must unlock these forms.
 */
export const LIVE_QUERY_CORPUS = [
  {
    id: 'live-adachi-to-shimamura',
    assertLiveQueries: true,
    inputTitles: ['Adachi and Shimamura', 'adashima', 'Adachi to Shimamura'],
    mustIncludeStem: [/adachi\s+to\s+shimamura/i],
    mustMatchRelease: ['[Erai-raws] Adachi to Shimamura - 01 [1080p].mkv'],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/adachi\s+to\s+shimamura/i],
    budgetMustNotInclude: [/^adashima(\s+-\s+01)?$/i]
  },
  {
    id: 'live-english-and-to-twin',
    assertLiveQueries: true,
    inputTitles: ['Foo and Bar', 'foobarb', 'Foo to Bar'],
    mustIncludeStem: [/foo\s+to\s+bar/i],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/foo\s+to\s+bar/i],
    budgetMustNotInclude: [/^foobarb(\s+-\s+01)?$/i]
  },
  {
    id: 'live-kanojo-mo-kanojo-s2',
    assertLiveQueries: true,
    inputTitles: [
      'Girlfriend, Girlfriend Season 2',
      'kanojo mo kanojo S2',
      'girlfriend girlfriend S2',
      'kanokano s2'
    ],
    mustIncludeStem: [/kanojo\s+mo\s+kanojo/i],
    mustMatchRelease: [
      '[Erai-raws] Kanojo mo Kanojo Season 2 - 04 [1080p][Multiple Subtitle]'
    ],
    seasonHint: 2,
    episode: 4,
    absoluteEpisode: 16,
    budgetMustInclude: [/kanojo\s+mo\s+kanojo\s+(?:Season\s+2|S2|2nd\s+Season|II)/i],
    budgetMustNotInclude: [/^kanokano\b/i]
  },
  {
    id: 'live-yuusha-yamemasu',
    assertLiveQueries: true,
    inputTitles: ["I'm Quitting Heroing", 'Yuusha, Yamemasu', 'Yuusha Yamemasu', 'yumasu'],
    mustIncludeStem: [/yuusha\s+yamemasu/i],
    mustMatchRelease: ['[Erai-raws] Yuusha Yamemasu - 01 [1080p].mkv'],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/yuusha\s+yamemasu/i],
    budgetMustNotInclude: [/^yumasu(\s+-\s+01)?$/i]
  },
  {
    id: 'live-classroom-elite',
    assertLiveQueries: true,
    inputTitles: [
      'Classroom of the Elite',
      'Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e',
      'youjitsu'
    ],
    mustIncludeStem: [/youkoso\s+jitsuryoku/i],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/youkoso\s+jitsuryoku|classroom\s+of\s+the\s+elite/i],
    budgetMustNotInclude: [/^youjitsu(\s+-\s+01)?$/i]
  },
  {
    id: 'live-jigokuraku-s2',
    assertLiveQueries: true,
    inputTitles: [
      'Jigokuraku 2nd Season',
      'jigokuraku S2',
      "Hell's Paradise Season 2",
      'hell s paradise S2'
    ],
    mustIncludeStem: [/jigokuraku/i],
    seasonHint: 2,
    episode: 8,
    absoluteEpisode: 21,
    budgetMustInclude: [/jigokuraku\s+(?:S2|Season\s+2|2nd\s+Season|II)/i],
    budgetMustNotInclude: [/paradiser/i]
  },
  {
    id: 'live-machikado-mazoku',
    assertLiveQueries: true,
    inputTitles: [
      'The Demon Girl Next Door',
      'Machikado Mazoku',
      'machima'
    ],
    mustIncludeStem: [/machikado\s+mazoku/i],
    seasonHint: 1,
    episode: 7,
    budgetMustInclude: [/machikado\s+mazoku/i],
    budgetMustNotInclude: [/^machima(\s+-\s+07)?$/i]
  },
  {
    id: 'live-kaizoku-oujo',
    assertLiveQueries: true,
    inputTitles: ['Kaizoku Oujo', 'Fena: Pirate Princess', 'princess'],
    mustIncludeStem: [/kaizoku\s+oujo/i],
    seasonHint: 1,
    episode: 4,
    budgetMustInclude: [/kaizoku\s+oujo/i],
    budgetMustNotInclude: [/^princess(\s+-\s+04)?$/i]
  },
  {
    id: 'live-sora-no-woto',
    assertLiveQueries: true,
    inputTitles: ['So Ra No Wo To', 'Sora no Woto', 'sorawoto'],
    mustIncludeStem: [/sora\s+no\s+woto/i],
    mustMatchRelease: ['[Commie] Sora no Woto - 01 [B761BE81].mkv'],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/sora\s+no\s+woto/i],
    budgetMustNotInclude: [/^sorawoto(\s+-\s+01)?$/i]
  },
  {
    id: 'live-rezero-s3',
    assertLiveQueries: true,
    inputTitles: [
      'Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season',
      'rezero s3',
      'Re:Zero Starting Life in Another World Season 3'
    ],
    mustIncludeStem: [/re\s*zero/i],
    seasonHint: 3,
    episode: 1,
    budgetMustInclude: [/re\s*zero.*(?:3rd\s+Season|S3|Season\s+3|III)/i]
  },
  {
    id: 'live-kanokari-s3',
    assertLiveQueries: true,
    inputTitles: [
      'Kanojo, Okarishimasu 3rd Season',
      'Rent-a-Girlfriend Season 3',
      'kanokari s3'
    ],
    mustIncludeStem: [/kanojo\s+okarishimasu|rent\s+a\s+girlfriend/i],
    seasonHint: 3,
    episode: 1,
    absoluteEpisode: 25,
    budgetMustInclude: [
      /(?:kanojo\s+okarishimasu|rent\s+a\s+girlfriend).*(?:S3|3rd\s+Season|Season\s+3)/i
    ],
    budgetMustNotInclude: [/^kanokari\b/i]
  },
  {
    id: 'live-flood-another',
    assertLiveQueries: true,
    inputTitles: ['Another'],
    mustIncludeStem: [/^another$/i],
    seasonHint: 1,
    episode: 1,
    budgetMustInclude: [/another/i]
  }
]
