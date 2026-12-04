/**
 * Dev watch mode for shiru-extensions:
 * Watches `src/` and rebuilds `sources/release-index.js` in ~150 ms on every save.
 * Pair with adding `D:\Projekty\shiru-extensions\index.json` as a local extension path in Shiru
 * (`Settings → Extensions`) to test changes locally without pushing to GitHub or waiting on esm.sh.
 */
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { context } from 'esbuild'
import { resolveAriCommon, syncMatcherFiles } from './sync-matcher.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MATCHER_COMMON = path.join(ROOT, 'src/matcher/common')
const SHIMS = path.join(ROOT, 'src/shims')

if (!fs.existsSync(path.join(MATCHER_COMMON, 'modules/seasonal/grab/modalJudge.js'))) {
  console.error('src/matcher missing.')
  process.exit(1)
}

const workerShimsPlugin = {
  name: 'shiru-worker-shims',
  setup (b) {
    b.onResolve({ filter: /^anitomyscript$/ }, () => ({ path: path.join(SHIMS, 'anitomyscript.js') }))
    b.onResolve({ filter: /^debug$/ }, () => ({ path: path.join(SHIMS, 'debug.js') }))
    b.onResolve({ filter: /^(parse-torrent|bencode|uint8-util)$/ }, () => ({ path: path.join(SHIMS, 'noop.js') }))
    b.onResolve({ filter: /^@\/modules\/bridge\.js$/ }, () => ({ path: path.join(SHIMS, 'bridge.js') }))
    b.onResolve({ filter: /^@\/modules\/anime\/seadex\.js$/ }, () => ({ path: path.join(SHIMS, 'seadex.js') }))
    b.onResolve({ filter: /^@\/modules\/util\.js$/ }, () => ({ path: path.join(SHIMS, 'util.js') }))
    b.onResolve({ filter: /^@\/modules\/settings\.js$/ }, () => ({ path: path.join(SHIMS, 'seasonalSettings.js') }))
    b.onResolve({ filter: /^@\// }, (args) => ({ path: path.join(MATCHER_COMMON, args.path.slice(2)) }))
    b.onResolve({ filter: /^\.\.\/settings\.js$/ }, (args) =>
      args.importer.replace(/\\/g, '/').includes('/src/matcher/common/modules/seasonal/grab/')
        ? { path: path.join(SHIMS, 'seasonalSettings.js') }
        : null
    )
    b.onResolve({ filter: /^\.\/releaseIndexClient\.js$/ }, (args) =>
      args.importer.replace(/\\/g, '/').includes('/src/matcher/common/modules/seasonal/grab/')
        ? { path: path.join(SHIMS, 'releaseIndexClient.js') }
        : null
    )
    b.onResolve({ filter: /^\.\/groupAffinity\.js$/ }, (args) =>
      args.importer.replace(/\\/g, '/').includes('/src/matcher/common/modules/seasonal/grab/')
        ? { path: path.join(SHIMS, 'groupAffinity.js') }
        : null
    )
    b.onEnd((res) => {
      const ts = new Date().toLocaleTimeString()
      if (res.errors?.length) console.error(`[dev ${ts}] build failed (${res.errors.length} errors)`)
      else console.log(`[dev ${ts}] rebuilt sources/release-index.js`)
    })
  }
}

const ctx = await context({
  entryPoints: [path.join(ROOT, 'src/extension.js')],
  outfile: path.join(ROOT, 'sources/release-index.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  define: {
    'process.env': '{}',
    process: 'undefined'
  },
  minifySyntax: true,
  minifyWhitespace: true,
  keepNames: true,
  plugins: [workerShimsPlugin]
})

const ariCommon = resolveAriCommon()
if (ariCommon) {
  const initial = syncMatcherFiles(ariCommon)
  if (initial.length) console.log(`[dev] synced ${initial.length} matcher file(s) from ${ariCommon}`)
  let timer = null
  fs.watch(ariCommon, { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        const changed = syncMatcherFiles(ariCommon)
        if (changed.length) console.log(`[dev] hot-synced ${changed.length} file(s): ${changed.join(', ')}`)
      } catch (e) {
        console.error('[dev] hot-sync error:', e?.message || e)
      }
    }, 120)
  })
  console.log(`[dev] hot-syncing ${ariCommon} -> src/matcher/common`)
}

await ctx.watch()
console.log('[dev] watching src/ -> sources/release-index.js')
