import { test } from 'node:test'
import assert from 'node:assert/strict'
import { anitomyPure } from '../src/parse-title.js'
import {
  parseViewFileList,
  extractNyaaViewUrl,
  fetchViewFileList,
  verifyUnprovenPacksWithViewFiles,
  clearViewFilesCache,
  matchCandidatesLocally
} from '../sources/release-index.js'

globalThis.__shiruAnitomyscript = anitomyPure

const H = (n) => String(n).padStart(40, 'a')

function nyaaHtml (files, totalSize = '1.0 GiB') {
  const items = files.map(([name, size]) => `<li><i class="fa fa-file"></i>${name}<span class="file-size">(${size})</span></li>`).join('')
  return `<html><body>
    <div>File size:</div><div>${totalSize}</div>
    <div class="torrent-file-list"><ul>${items}</ul></div>
  </body></html>`
}

function nestedNyaaHtml () {
  return `<html><body>
    <div>File size:</div><div>2.0 GiB</div>
    <div class="torrent-file-list">
      <ul>
        <li>
          <a href="#" class="folder"><i class="fa fa-folder"></i>Season 1</a>
          <ul>
            <li><i class="fa fa-file"></i>[SubsPlease] Show &amp; Tell - 01 (1080p).mkv<span class="file-size">(1.0 GiB)</span></li>
            <li><i class="fa fa-file"></i>[SubsPlease] Show &amp; Tell - 02 (1080p).mkv<span class="file-size">(1.0 GiB)</span></li>
          </ul>
        </li>
      </ul>
    </div>
  </body></html>`
}

test('parseViewFileList parses nested folders, HTML entities, partial lists, and unavailable pages', () => {
  const nested = parseViewFileList(nestedNyaaHtml())
  assert.equal(nested.state, 'list')
  assert.equal(nested.partial, false)
  assert.equal(nested.files.length, 2)
  assert.equal(nested.files[0].name, 'Season 1/[SubsPlease] Show & Tell - 01 (1080p).mkv')
  assert.equal(nested.files[0].size, 1024 ** 3)

  const partial = parseViewFileList(nyaaHtml([['Ep 01.mkv', '100.0 MiB']], '2.0 GiB'))
  assert.equal(partial.state, 'list')
  assert.equal(partial.partial, true)

  const none = parseViewFileList('<div>File list is not available for this torrent.</div>')
  assert.equal(none.state, 'none')

  const unknown = parseViewFileList('<html><body>empty</body></html>')
  assert.equal(unknown.state, 'unknown')
})

test('extractNyaaViewUrl extracts Nyaa and Sukebei view URLs and ignores magnets/other hosts', () => {
  assert.deepEqual(extractNyaaViewUrl({ pageUrl: 'https://nyaa.si/view/123456' }), {
    url: 'https://nyaa.si/view/123456',
    id: 123456,
    host: 'nyaa'
  })
  assert.deepEqual(extractNyaaViewUrl({ guid: 'https://sukebei.nyaa.si/view/998877#comments' }), {
    url: 'https://sukebei.nyaa.si/view/998877',
    id: 998877,
    host: 'sukebei'
  })
  assert.equal(extractNyaaViewUrl({ link: 'magnet:?xt=urn:btih:' + H(1) }), null)
  assert.equal(extractNyaaViewUrl({ pageUrl: 'https://example.com/view/123' }), null)
})

test('fetchViewFileList caches responses and flags HTTP 404 as deleted (R63)', async () => {
  clearViewFilesCache()
  let hits = 0
  const fakeFetch = async (url) => {
    hits++
    if (url.endsWith('/404')) return { ok: false, status: 404, text: async () => '' }
    return { ok: true, status: 200, text: async () => nestedNyaaHtml() }
  }
  const ok1 = await fetchViewFileList({ infoHash: H(10), pageUrl: 'https://nyaa.si/view/100' }, { fetchImpl: fakeFetch, skipPace: true })
  const ok2 = await fetchViewFileList({ infoHash: H(10), pageUrl: 'https://nyaa.si/view/100' }, { fetchImpl: fakeFetch, skipPace: true })
  assert.equal(ok1.state, 'list')
  assert.equal(ok2.state, 'list')
  assert.equal(hits, 1, 'second lookup served from LRU cache')

  const del = await fetchViewFileList({ infoHash: H(11), pageUrl: 'https://nyaa.si/view/404' }, { fetchImpl: fakeFetch, skipPace: true })
  assert.equal(del.state, 'deleted')
  assert.equal(del.status, 404)
})

test('matchCandidatesLocally with verifyViewFiles unlocks unproven pack file proof, drops 404s, and demotes contradicted packs', async () => {
  clearViewFilesCache()
  const goodHash = H(21)
  const delHash = H(22)
  const badHash = H(23)

  const media = {
    id: 154587,
    idMal: 52991,
    episodes: 28,
    format: 'TV',
    status: 'FINISHED',
    seasonYear: 2023,
    title: { romaji: 'Sousou no Frieren', english: "Frieren: Beyond Journey's End", native: '葬送のフリーレン', userPreferred: 'Sousou no Frieren' },
    synonyms: []
  }
  const query = { anilistId: 154587, episode: 5, resolution: '1080', media }

  const candidates = [
    {
      title: '[SubsPlease] Sousou no Frieren (01-28) (1080p) [Batch]',
      rawTitle: '[SubsPlease] Sousou no Frieren (01-28) (1080p) [Batch]',
      infoHash: goodHash,
      hash: goodHash,
      seeders: 45,
      size: 28 * 1024 ** 3,
      batch: true,
      host: 'nyaa',
      pageUrl: 'https://nyaa.si/view/200001',
      link: `magnet:?xt=urn:btih:${goodHash}`,
      date: new Date('2024-03-25T00:00:00Z')
    },
    {
      title: '[DeletedGrp] Sousou no Frieren (01-28) (1080p) [Batch]',
      rawTitle: '[DeletedGrp] Sousou no Frieren (01-28) (1080p) [Batch]',
      infoHash: delHash,
      hash: delHash,
      seeders: 60,
      size: 28 * 1024 ** 3,
      batch: true,
      host: 'nyaa',
      pageUrl: 'https://nyaa.si/view/200002',
      link: `magnet:?xt=urn:btih:${delHash}`,
      date: new Date('2024-03-25T00:00:00Z')
    },
    {
      title: '[WrongEpGrp] Sousou no Frieren (01-28) (1080p) [Batch]',
      rawTitle: '[WrongEpGrp] Sousou no Frieren (01-28) (1080p) [Batch]',
      infoHash: badHash,
      hash: badHash,
      seeders: 30,
      size: 14 * 1024 ** 3,
      batch: true,
      host: 'nyaa',
      pageUrl: 'https://nyaa.si/view/200003',
      link: `magnet:?xt=urn:btih:${badHash}`,
      date: new Date('2024-03-25T00:00:00Z')
    }
  ]

  const goodFiles = Array.from({ length: 28 }, (_, i) => [
    `[SubsPlease] Sousou no Frieren - ${String(i + 1).padStart(2, '0')} (1080p).mkv`,
    '1.0 GiB'
  ])
  const wrongFiles = Array.from({ length: 4 }, (_, i) => [
    `[WrongEpGrp] Sousou no Frieren - ${String(i + 1).padStart(2, '0')} (1080p).mkv`,
    '1.0 GiB'
  ])

  const fakeFetch = async (url) => {
    if (url.endsWith('/200001')) return { ok: true, status: 200, text: async () => nyaaHtml(goodFiles, '28.0 GiB') }
    if (url.endsWith('/200002')) return { ok: false, status: 404, text: async () => '' }
    if (url.endsWith('/200003')) return { ok: true, status: 200, text: async () => nyaaHtml(wrongFiles, '4.0 GiB') }
    return { ok: false, status: 500, text: async () => '' }
  }

  const ranked = await matchCandidatesLocally(query, candidates, {
    useAnizip: false,
    verifyViewFiles: true,
    viewFilesFetch: fakeFetch
  })

  // Deleted 404 release must be gone from recommended (R63)
  assert.equal(ranked.sections.recommended.some((r) => r.hash === delHash), false, 'HTTP 404 deleted release is dropped')
  // Good pack must be verified with exact episode 05 file path
  const goodRow = ranked.sections.recommended.find((r) => r.hash === goodHash)
  assert.ok(goodRow, 'verified pack stays in recommended')
  assert.equal(goodRow.proof, 'view_files')
  assert.match(String(goodRow.file || ''), /Sousou no Frieren - 05/)
  assert.ok(Array.isArray(goodRow.selectedFiles) && goodRow.selectedFiles.length === 1)
})

test('verifyUnprovenPacksWithViewFiles never demotes a pack on a partial view-page list (decision #143)', async () => {
  clearViewFilesCache()
  const hash = H(31)
  const target = {
    anilistId: 154587,
    format: 'TV',
    episodes: 28,
    nextEpisode: 20,
    year: 2023,
    title: 'Sousou no Frieren',
    titles: ['Sousou no Frieren'],
    aliases: ['Sousou no Frieren'],
    relatedTitles: [],
    aliasOwners: []
  }
  const row = {
    title: '[SubsPlease] Sousou no Frieren (01-28) (1080p) [Batch]',
    rawTitle: '[SubsPlease] Sousou no Frieren (01-28) (1080p) [Batch]',
    infoHash: hash,
    hash,
    seeders: 20,
    batch: true,
    pageUrl: 'https://nyaa.si/view/300001'
  }
  // Partial list: only eps 01..02 listed (2 GiB of 28 GiB total -> partial=true)
  const fakeFetch = async () => ({
    ok: true,
    status: 200,
    text: async () => nyaaHtml([
      ['[SubsPlease] Sousou no Frieren - 01 (1080p).mkv', '1.0 GiB'],
      ['[SubsPlease] Sousou no Frieren - 02 (1080p).mkv', '1.0 GiB']
    ], '28.0 GiB')
  })
  const out = await verifyUnprovenPacksWithViewFiles([row], target, { episodes: 28 }, 20, {
    fetchImpl: fakeFetch,
    skipPace: true
  })
  assert.equal(out.results.length, 1, 'partial list does not demote or drop candidate')
  assert.equal(out.demotedPossible.length, 0)
})
