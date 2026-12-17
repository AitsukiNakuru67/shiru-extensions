import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { createLocalIndexServer } from '../server/local-index.mjs'
import { importSeed, openSeedStore, buildAnswersIndex } from '../server/seed-store.mjs'

const HEX = (c) => c.repeat(40)

function makeTarBuffer (entries) {
  const blocks = []
  for (const { name, data } of entries) {
    const body = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8')
    const header = Buffer.alloc(512, 0)
    header.write(name, 0, Math.min(100, name.length), 'utf8')
    header.write('0000644\0', 100, 8, 'ascii')
    header.write('0000000\0', 108, 8, 'ascii')
    header.write('0000000\0', 116, 8, 'ascii')
    header.write(body.length.toString(8).padStart(11, '0') + '\0', 124, 12, 'ascii')
    header.write(Math.floor(Date.now() / 1000).toString(8).padStart(11, '0') + '\0', 136, 12, 'ascii')
    header.write('        ', 148, 8, 'ascii')
    header[156] = 0x30 // '0' regular file
    header.write('ustar\0', 257, 6, 'ascii')
    header.write('00', 263, 2, 'ascii')
    let sum = 0
    for (let i = 0; i < 512; i++) sum += header[i]
    header.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii')
    blocks.push(header, body)
    const pad = (512 - (body.length % 512)) % 512
    if (pad) blocks.push(Buffer.alloc(pad, 0))
  }
  blocks.push(Buffer.alloc(1024, 0))
  return Buffer.concat(blocks)
}

test('local pre-builder server: pre-builds to disk, serves cached episode in milliseconds, exposes /site.json and /health.json', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shiru-local-idx-'))
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:torznab="http://torznab.com/schemas/2015/feed">
  <channel>
    <item>
      <title>[SubsPlease] Sousou no Frieren - 01 (1080p) [11111111].mkv</title>
      <pubDate>Fri, 29 Sep 2023 14:00:00 +0000</pubDate>
      <torznab:attr name="infohash" value="${HEX('a')}" />
      <torznab:attr name="size" value="1450000000" />
      <torznab:attr name="seeders" value="120" />
      <torznab:attr name="trusted" value="yes" />
    </item>
  </channel>
</rss>`

  const origFetch = globalThis.fetch
  let feedCalls = 0
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://feed.example.test/')) {
      feedCalls++
      return new Response(xml, { status: 200, headers: { 'content-type': 'application/rss+xml' } })
    }
    return origFetch(url, init)
  }

  const app = createLocalIndexServer({
    host: '127.0.0.1',
    port: 0,
    dataDir: tmp,
    seedDir: path.join(tmp, 'seed'),
    seedUrl: '',
    sourcesUrl: '',
    feedUrls: 'https://feed.example.test/api?q={query}',
    refreshMinutes: 0,
    useAnizip: false,
    log: () => {},
    resolveMedia: async (id) => ({
      id,
      episodes: 28,
      format: 'TV',
      status: 'FINISHED',
      title: { romaji: 'Sousou no Frieren', english: "Frieren: Beyond Journey's End", userPreferred: 'Sousou no Frieren' },
      synonyms: [],
      relations: { edges: [] }
    })
  })

  const { port } = await app.start()
  const base = `http://127.0.0.1:${port}`
  try {
    // 1. Pre-build ahead of time
    const built = await app.buildEpisode(154587, 1)
    assert.ok(built, 'pre-built episode saved')
    assert.equal(feedCalls > 0, true, 'fetched feed once during pre-build')
    const callsAfterPrebuild = feedCalls

    // 2. Subsequent HTTP read hits cache with zero upstream calls in milliseconds
    const t0 = performance.now()
    const res = await origFetch(`${base}/anime/anilist/154587/1.rank.json`)
    const elapsedMs = performance.now() - t0
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('x-local-cache'), 'hit')
    const body = await res.json()
    assert.equal(body.sections.recommended[0].hash, HEX('a'))
    assert.equal(body.sections.recommended[0].cardType, 'best')
    assert.equal(feedCalls, callsAfterPrebuild, 'served from pre-built cache with zero upstream fetches')
    assert.ok(elapsedMs < 1000, `cached read was fast (${elapsedMs.toFixed(1)} ms)`)

    // 3. /site.json & /health.json
    const site = await (await origFetch(`${base}/site.json`)).json()
    assert.equal(site.features.rank, true)
    const health = await (await origFetch(`${base}/health.json`)).json()
    assert.equal(health.ok, true)
    assert.equal(health.cachedFiles, 1)
  } finally {
    globalThis.fetch = origFetch
    await app.stop()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('seed importer & local-index: downloads .tar.zst, verifies SHA-256, indexes byte offsets, serves episodes in <50 ms', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shiru-seed-test-'))
  const seedDir = path.join(tmp, 'seed')
  const hWinner = HEX('f')
  const hAlt = HEX('e')
  const line = JSON.stringify({
    at: '2026-11-27T00:00:00.000Z',
    anilistId: 1,
    episode: 1,
    rows: [
      { btih: hAlt, name: '[Alt] Cowboy Bebop - 01 [1080p].mkv', size: 800_000_000, seeders: 12, nyaa: 1001 },
      { btih: hWinner, name: '[Judas] Cowboy Bebop - 01 [BD 1080p].mkv', size: 1_200_000_000, seeders: 95, seadex: true, seadexBest: true, trusted: true, nyaa: 1002 }
    ],
    answer: { v: 3, pick: { winner: { hash: hWinner } } }
  }) + '\n'

  const tarBuf = makeTarBuffer([{ name: 'live/serve/live/episode-answers.jsonl', data: line }])
  const zstBuf = zlib.zstdCompressSync(tarBuf)
  const sha256 = crypto.createHash('sha256').update(zstBuf).digest('hex')

  const mockFetch = async (url) => {
    if (String(url).endsWith('/seed.json')) {
      return new Response(JSON.stringify({ sha256, generatedAt: '2026-11-27T02:00:00.000Z' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (String(url).endsWith('/seed.tar.zst')) {
      return new Response(zstBuf, { status: 200, headers: { 'content-type': 'application/zstd' } })
    }
    if (String(url).endsWith('/sources.json')) {
      return new Response(JSON.stringify({ trackers: ['http://tracker.example.test:7777/announce'], sources: [] }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    throw new Error('Unexpected network call: ' + url)
  }

  const imported = await importSeed({
    seedUrl: 'https://seed.example.test/seed.tar.zst',
    seedMetaUrl: 'https://seed.example.test/seed.json',
    seedDir,
    fetchImpl: mockFetch,
    log: () => {}
  })
  assert.equal(imported.skipped, false)
  assert.equal(imported.sha256, sha256)
  assert.equal(imported.episodesIndexed, 1)

  // Re-running import with matching SHA-256 skips download cleanly
  const second = await importSeed({
    seedUrl: 'https://seed.example.test/seed.tar.zst',
    seedMetaUrl: 'https://seed.example.test/seed.json',
    seedDir,
    fetchImpl: mockFetch,
    log: () => {}
  })
  assert.equal(second.alreadyUpToDate, true)

  const app = createLocalIndexServer({
    host: '127.0.0.1',
    port: 0,
    dataDir: path.join(tmp, 'cache'),
    seedDir,
    seedUrl: '',
    sourcesUrl: 'https://seed.example.test/sources.json',
    feedUrls: '',
    refreshMinutes: 0,
    fetch: mockFetch,
    log: () => {}
  })
  const { port } = await app.start()
  try {
    const site = await (await fetch(`http://127.0.0.1:${port}/site.json`)).json()
    assert.ok(site.trackers.includes('http://tracker.example.test:7777/announce'), '/site.json forwards trackers from sources.json')

    const res = await fetch(`http://127.0.0.1:${port}/anime/anilist/1/1.rank.json`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('x-local-cache'), 'seed')
    const body = await res.json()
    assert.equal(body.sections.recommended.length, 2)
    assert.equal(body.sections.recommended[0].hash, hWinner, 'winner from seed leads recommended')
    assert.equal(body.sections.recommended[0].seadexBest, true)
    assert.equal(body.sections.recommended[0].crown, 'curatedBest', 'curated winner gets Curated Best crown without colliding Best badge')
    assert.ok(body.sections.recommended[0].labels.some((l) => l.text === 'Curated Best'), 'curated winner has Curated Best chip')
    assert.equal(body.sections.recommended[1].cardType, 'best', 'top non-curated row gets Best badge (R259)')
    assert.equal(body.sections.recommended[0].groupName, 'Judas', 'seeded row formatted with real groupName')
    assert.ok(body.sections.recommended[0].terms.some((t) => t.text === '1080p'), 'seeded row formatted with resolution chip')
    assert.ok(body.sections.recommended[0].link.includes(encodeURIComponent('http://tracker.example.test:7777/announce')), 'seeded magnet link includes manifest trackers')

    // Streaming endpoint returns instant done on seed hit
    const streamRes = await fetch(`http://127.0.0.1:${port}/rank/stream`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ anilistId: 1, episode: 1 })
    })
    assert.equal(streamRes.status, 200)
    const lines = (await streamRes.text()).trim().split('\n').map((l) => JSON.parse(l))
    assert.equal(lines.at(-1).type, 'done')
    assert.equal(lines.at(-1).list.sections.recommended[0].hash, hWinner)

    const health = await (await fetch(`http://127.0.0.1:${port}/health.json`)).json()
    assert.equal(health.seedReady, true)
    assert.equal(health.seedEpisodes, 1)
    assert.equal(health.seedHits, 1)
  } finally {
    await app.stop()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('lossless offline catch-up: backfills paginated AiringSchedule episodes after 48h downtime, persists cursor, and refreshes stale 48h v2s', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shiru-catchup-test-'))
  const nowMs = Date.now()
  const nowSec = Math.floor(nowMs / 1000)
  const cursorBefore = nowSec - 48 * 3600

  // Simulate PC that shut down 48 hours ago
  fs.writeFileSync(path.join(tmp, 'catchup-state.json'), JSON.stringify({ lastCatchupAt: cursorBefore, caughtUpTotal: 0 }))

  const mediaA = {
    id: 20001,
    episodes: 12,
    format: 'TV',
    status: 'RELEASING',
    genres: ['Action'],
    title: { romaji: 'Missed Show Alpha', english: 'Missed Show Alpha', userPreferred: 'Missed Show Alpha' },
    synonyms: [],
    relations: { edges: [] }
  }
  const mediaB = {
    id: 20002,
    episodes: 12,
    format: 'TV',
    status: 'RELEASING',
    genres: ['Comedy'],
    title: { romaji: 'Obscure Show Beta', english: 'Obscure Show Beta', userPreferred: 'Obscure Show Beta' },
    synonyms: [],
    relations: { edges: [] }
  }

  const origFetch = globalThis.fetch
  const anilistPages = []
  const mockFetch = async (url, init) => {
    const u = String(url)
    if (u === 'https://graphql.anilist.co') {
      const body = JSON.parse(init?.body || '{}')
      const page = body?.variables?.page || 1
      anilistPages.push(page)
      if (page === 1) {
        return new Response(JSON.stringify({
          data: {
            Page: {
              pageInfo: { hasNextPage: true },
              airingSchedules: [
                { airingAt: nowSec - 36 * 3600, episode: 4, media: mediaA },
                { airingAt: nowSec - 20 * 3600, episode: 5, media: mediaA }
              ]
            }
          }
        }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response(JSON.stringify({
        data: {
          Page: {
            pageInfo: { hasNextPage: false },
            airingSchedules: [
              { airingAt: nowSec - 4 * 3600, episode: 9, media: mediaB }
            ]
          }
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (u.startsWith('https://feed.example.test/')) {
      const q = decodeURIComponent(u)
      const xml = q.includes('Alpha')
        ? `<rss><channel>
            <item><title>[SubsPlease] Missed Show Alpha - 04 (1080p).mkv</title><torznab:attr name="infohash" value="${HEX('1')}" /><torznab:attr name="seeders" value="50" /><torznab:attr name="size" value="1200000000" /></item>
            <item><title>[SubsPlease] Missed Show Alpha - 05 (1080p).mkv</title><torznab:attr name="infohash" value="${HEX('2')}" /><torznab:attr name="seeders" value="60" /><torznab:attr name="size" value="1200000000" /></item>
          </channel></rss>`
        : `<rss><channel>
            <item><title>[Erai-raws] Obscure Show Beta - 09 (1080p).mkv</title><torznab:attr name="infohash" value="${HEX('3')}" /><torznab:attr name="seeders" value="30" /><torznab:attr name="size" value="1100000000" /></item>
          </channel></rss>`
      return new Response(xml, { status: 200, headers: { 'content-type': 'application/xml' } })
    }
    return origFetch(url, init)
  }

  globalThis.fetch = mockFetch
  const app = createLocalIndexServer({
    host: '127.0.0.1',
    port: 0,
    dataDir: tmp,
    seedDir: path.join(tmp, 'seed'),
    seedUrl: '',
    sourcesUrl: '',
    feedUrls: 'https://feed.example.test/rss?q={query}',
    refreshMinutes: 0,
    useAnizip: false,
    enableUsenet: false,
    yieldMs: 0,
    now: () => nowMs,
    fetch: mockFetch,
    log: () => {}
  })

  try {
    // 1. First catch-up after 48h offline builds ALL 3 missed episodes across 2 pages (including multi-ep drop 4 & 5)
    const r1 = await app.catchupSweep()
    assert.deepEqual(anilistPages, [1, 2], 'paginated through all AiringSchedule pages')
    assert.equal(r1.discovered, 3)
    assert.equal(r1.built, 3, 'built every missed episode including multi-episode drop and obscure show')
    assert.ok(fs.existsSync(path.join(tmp, 'anilist', '20001', '4.rank.json.gz')))
    assert.ok(fs.existsSync(path.join(tmp, 'anilist', '20001', '5.rank.json.gz')))
    assert.ok(fs.existsSync(path.join(tmp, 'anilist', '20002', '9.rank.json.gz')))

    const saved = JSON.parse(fs.readFileSync(path.join(tmp, 'catchup-state.json'), 'utf8'))
    assert.equal(saved.lastCatchupAt, nowSec, 'advanced and persisted catchup cursor to now')
    assert.equal(saved.caughtUpTotal, 3)

    // 2. Immediate repeat sweep skips all 3 fresh files (0 redundant builds)
    const r2 = await app.catchupSweep()
    assert.equal(r2.built, 0, 'skips already-fresh episodes')

    // 3. Age one episode from the last 48h by 7 hours -> recheck window rebuilds it to catch late v2/fansubs
    const ep9File = path.join(tmp, 'anilist', '20002', '9.rank.json.gz')
    const oldTime = new Date(nowMs - 7 * 3600_000)
    fs.utimesSync(ep9File, oldTime, oldTime)
    const r3 = await app.catchupSweep()
    assert.equal(r3.built, 1, 're-checks stale episode inside 48h window for late v2/fansubs')
  } finally {
    globalThis.fetch = origFetch
    await app.stop()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('seed-store surfaces Archive.org WebSeed, AnimeTosho Usenet NZB, ACGNX possible, and YouTube external rows', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-alt-'))
  try {
    const ansDir = path.join(tmp, 'live', 'serve', 'live')
    fs.mkdirSync(ansDir, { recursive: true })
    const ansFile = path.join(ansDir, 'episode-answers.jsonl')
    const idxFile = path.join(tmp, 'answers.idx.json')
    const lines = [
      JSON.stringify({
        at: '2026-12-17T00:00:00.000Z',
        anilistId: 176,
        episode: 1,
        rows: [
          {
            btih: 'c49e9bdd6e56997472fb7af65328304a6ac99c2e',
            name: 'Triangle Heart ~Sweet Songs Forever~ (complete OVA)',
            host: 'archive_org',
            kind: 'torrent',
            seeders: 1,
            size: 315132305,
            link: 'magnet:?xt=urn:btih:c49e9bdd6e56997472fb7af65328304a6ac99c2e&ws=https%3A%2F%2Farchive.org%2Fdownload%2Ftriangle-heart%2Ftriangle-heart_archive.torrent',
            webSeedUrl: 'https://archive.org/download/triangle-heart/triangle-heart_archive.torrent',
            pageUrl: 'https://archive.org/details/triangle-heart'
          },
          {
            btih: 'b4099387b70be1f0a9494796faf214acc8420c73',
            name: 'Triangle Heart OVA [Usenet NZB]',
            host: 'animetosho',
            kind: 'nzb',
            nzbUrl: 'https://feed.animetosho.net/nzb/701607',
            size: 302910,
            pageUrl: 'https://animetosho.org/view/701607'
          },
          {
            btih: 'f86bc9b50359459a7d85f5da71fb63fcc249f98d',
            name: '[老番]Triangle Heart ~Sweet Songs Forever~',
            host: 'acgnx',
            kind: 'torrent',
            seeders: null,
            pageUrl: 'https://share.acgnx.se/show-f86bc9b50359459a7d85f5da71fb63fcc249f98d.html'
          }
        ]
      }),
      JSON.stringify({
        at: '2026-12-17T00:00:00.000Z',
        anilistId: 656,
        episode: 1,
        rows: [
          {
            btih: '',
            name: 'Air in Summer 02 BD 1080p',
            host: 'youtube',
            kind: 'external',
            link: 'https://www.youtube.com/watch?v=sQyQVrztMnE',
            externalUrl: 'https://www.youtube.com/watch?v=sQyQVrztMnE',
            pageUrl: 'https://www.youtube.com/watch?v=sQyQVrztMnE'
          }
        ]
      })
    ]
    fs.writeFileSync(ansFile, lines.join('\n') + '\n')
    await buildAnswersIndex(ansFile, idxFile)

    const store = openSeedStore(tmp)
    const p176 = store.getRankPayload(176, 1)
    assert.equal(p176.sections.recommended.length, 1)
    assert.equal(p176.sections.recommended[0].host, 'archive_org')
    assert.ok(p176.sections.recommended[0].webSeedUrl.includes('archive.org'))
    assert.equal(p176.sections.usenet.length, 1)
    assert.equal(p176.sections.usenet[0].kind, 'nzb')
    assert.equal(p176.sections.usenet[0].nzbUrl, 'https://feed.animetosho.net/nzb/701607')
    assert.equal(p176.sections.possible.length, 1)
    assert.equal(p176.sections.possible[0].host, 'acgnx')

    const p656 = store.getRankPayload(656, 1)
    assert.equal(p656.sections.recommended.length, 0)
    assert.equal(p656.sections.external.length, 1)
    assert.equal(p656.sections.external[0].kind, 'external')
    assert.equal(p656.sections.external[0].externalUrl, 'https://www.youtube.com/watch?v=sQyQVrztMnE')
    assert.equal(p656.autoplay, null, 'never auto-plays external watch links as torrent streams')
    store.close()
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('seed-store & local-index: loads bonuses.json, attaches bonuses to rank payload, and serves GET /anime/anilist/:id/bonuses.json', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shiru-bonuses-test-'))
  try {
    const seedDir = path.join(tmp, 'seed')
    const ansFile = path.join(seedDir, 'live', 'serve', 'live', 'episode-answers.jsonl')
    const idxFile = path.join(seedDir, 'answers.idx.json')
    const bonusesFile = path.join(seedDir, 'bonuses.json')
    fs.mkdirSync(path.dirname(ansFile), { recursive: true })
    const hWin = HEX('a')
    const hBonus = HEX('b')
    fs.writeFileSync(ansFile, JSON.stringify({
      at: '2026-12-17T00:00:00.000Z',
      anilistId: 1,
      episode: 1,
      rows: [{ btih: hWin, name: '[SeaDex] Cowboy Bebop - 01 [BD 1080p].mkv', seeders: 42, size: 700000000 }]
    }) + '\n')
    await buildAnswersIndex(ansFile, idxFile)
    fs.writeFileSync(bonusesFile, JSON.stringify({
      generatedAt: '2026-12-17T00:00:00.000Z',
      workCount: 1,
      entries: {
        1: {
          bd: [{ tier: 1, site: 'nyaa', btih: hBonus, name: '[DB] Cowboy Bebop+Extras [BD]', cats: ['ncop_nced', 'sp_extra'], bytes: 858000000 }],
          ost: { btih: HEX('c'), name: 'Cowboy Bebop OST [FLAC]', size: 1200000000, cat: '2_1' }
        }
      }
    }))

    const store = openSeedStore(seedDir)
    assert.equal(store.bonusesCount, 1)
    const p = store.getRankPayload(1, 1)
    assert.ok(p.bonuses, 'rank payload includes bonuses object')
    assert.equal(p.bonuses.bd[0].btih, hBonus)
    assert.deepEqual(p.bonuses.bd[0].cats, ['ncop_nced', 'sp_extra'])
    assert.equal(store.getBonuses(999999), null)
    store.close()

    const app = createLocalIndexServer({
      dataDir: path.join(tmp, 'cache'),
      seedDir,
      seedUrl: '',
      sourcesUrl: '',
      feedUrls: '',
      refreshMinutes: 0,
      log: () => {}
    })
    const { port } = await app.start()
    try {
      const rOk = await fetch(`http://127.0.0.1:${port}/anime/anilist/1/bonuses.json`)
      assert.equal(rOk.status, 200)
      const body = await rOk.json()
      assert.equal(body.anilistId, 1)
      assert.equal(body.bonuses.bd[0].btih, hBonus)
      assert.equal(body.bonuses.ost.cat, '2_1')

      const rMiss = await fetch(`http://127.0.0.1:${port}/anime/anilist/999999/bonuses.json`)
      assert.equal(rMiss.status, 404)
    } finally {
      await app.stop()
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
