import test from 'node:test'
import assert from 'node:assert/strict'
import extension from '../sources/release-index.js'
import { classifyExternalPlayerRelease } from '../src/matcher/common/modules/seasonal/grab/releaseQuality.js'

const stubAnitomy = async (input) => {
  const list = Array.isArray(input) ? input : [input]
  return list.map((name) => {
    const s = String(name || '')
    const grp = /^\[([^\]]+)\]/.exec(s)?.[1]
    const ext = /\.([a-z0-9]{2,5})$/i.exec(s)?.[1]
    return {
      file_name: s,
      anime_title: s.replace(/^\[[^\]]+\]\s*/, '').replace(/\.[^.]+$/, ''),
      ...(grp ? { release_group: grp } : {}),
      ...(ext ? { file_extension: ext } : {})
    }
  })
}

test('shiru-extensions externalPlayerOnly: classifies raw_disc/archive/legacy_container and surfaces warning badge + fields in built bundle', async () => {
  assert.equal(
    classifyExternalPlayerRelease({ title: '[DVD_ISO] Twin Signal (US, Anime Works)' }),
    'raw_disc'
  )
  assert.equal(
    classifyExternalPlayerRelease({ title: '[Group] Old Anime - 01', files: [{ name: 'Old Anime - 01.rmvb', size: 120_000_000 }] }),
    'legacy_container'
  )
  assert.equal(
    classifyExternalPlayerRelease({ title: '[SubsPlease] Sousou no Frieren - 01 (1080p).mkv' }),
    null
  )

  extension.anitomyscript = stubAnitomy
  const media = {
    id: 1900,
    episodes: 3,
    format: 'OVA',
    title: { romaji: 'Twin Signal', english: 'Twin Signal', native: 'ツインシグナル' },
    synonyms: [],
    relations: { edges: [] }
  }
  const formatted = await extension.formatSeedPayload({
    anilistId: 1900,
    sections: {
      recommended: [{
        hash: 'a'.repeat(40),
        title: '[DVD_ISO] Twin Signal (US, Anime Works)',
        seeders: 5,
        size: 4_500_000_000,
        host: 'nyaa',
        rawDisc: true
      }],
      unconfirmed: [],
      usenet: [],
      foreign: [],
      possible: [],
      unseeded: []
    }
  }, { media, episode: 1 })
  const found = formatted.sections.recommended.find((r) => r.hash === 'a'.repeat(40))
  assert.ok(found, 'raw_disc row present in formatted rank payload')
  assert.equal(found.externalPlayerOnly, true)
  assert.equal(found.externalPlayerReason, 'raw_disc')
  assert.ok((found.labels || []).some((l) => /External player \(raw disc\)/i.test(l.text) && l.cls === 'chip-warn'))
})

test('shiru-extensions built bundle parity: playable releases stay externalPlayerOnly=false and legacy .rmvb auto-tags', async () => {
  extension.anitomyscript = stubAnitomy
  const media = {
    id: 10313,
    episodes: 1,
    format: 'MOVIE',
    seasonYear: 1985,
    title: { romaji: 'Dallos Special', english: 'Dallos Special', native: 'ダロス Special' },
    synonyms: [],
    relations: { edges: [] }
  }
  const formatted = await extension.formatSeedPayload({
    anilistId: 10313,
    sections: {
      recommended: [
        {
          hash: 'c'.repeat(40),
          title: '[Orphan] Dallos Special (LD) [69A44644].mkv',
          seeders: 12,
          size: 950_000_000,
          host: 'nyaa'
        },
        {
          hash: 'd'.repeat(40),
          title: '[OldSub] Dallos Special.rmvb',
          seeders: 3,
          size: 350_000_000,
          host: 'nyaa'
        }
      ],
      unconfirmed: [],
      usenet: [],
      foreign: [],
      possible: [],
      unseeded: []
    }
  }, { media, episode: 1 })
  const mkv = formatted.sections.recommended.find((r) => r.hash === 'c'.repeat(40))
  const rmvb = formatted.sections.recommended.find((r) => r.hash === 'd'.repeat(40))
  assert.equal(mkv.externalPlayerOnly, false)
  assert.equal(mkv.externalPlayerReason, null)
  assert.equal(rmvb.externalPlayerOnly, true)
  assert.equal(rmvb.externalPlayerReason, 'legacy_container')
  assert.ok((rmvb.labels || []).some((l) => /External player/i.test(l.text) && l.cls === 'chip-warn'))
})
