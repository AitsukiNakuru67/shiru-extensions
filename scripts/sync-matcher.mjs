/**
 * One-command matcher sync (and optional prod release bump) from `../anime-release-index/src/shiru/common/`.
 *
 * Usage:
 *   npm run sync                        # sync changed matcher files + rebuild sources/release-index.js + run tests
 *   node scripts/sync-matcher.mjs --bump patch   # also bump version in package.json & index.json (ready to commit/push)
 *   node scripts/sync-matcher.mjs --only-copy    # copy changed files only (used by dev watcher)
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXT_COMMON = path.join(ROOT, 'src', 'matcher', 'common')

export function resolveAriCommon (explicit) {
  const candidates = [
    explicit,
    process.env.ARI_SHIRU_COMMON,
    path.resolve(ROOT, '..', 'anime-release-index', 'src', 'shiru', 'common')
  ].filter(Boolean)
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'modules', 'seasonal', 'grab', 'benchmarkVerifier.js'))) return dir
  }
  return null
}

/** Copy any differing tracked matcher files from `ariCommon` into `src/matcher/common/`. */
export function syncMatcherFiles (ariCommon) {
  const copied = []
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const extPath = path.join(dir, ent.name)
      if (ent.isDirectory()) { walk(extPath); continue }
      const rel = path.relative(EXT_COMMON, extPath)
      const ariPath = path.join(ariCommon, rel)
      if (!fs.existsSync(ariPath)) continue
      const a = fs.readFileSync(ariPath)
      const b = fs.readFileSync(extPath)
      if (!a.equals(b)) {
        fs.writeFileSync(extPath, a)
        copied.push(rel.replace(/\\/g, '/'))
      }
    }
  }
  walk(EXT_COMMON)
  return copied
}

function bumpSemver (ver, kind = 'patch') {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(ver || '').trim())
  if (!m) throw new Error(`Invalid semver: ${ver}`)
  let [maj, min, pat] = m.slice(1).map(Number)
  if (kind === 'major') { maj++; min = 0; pat = 0 }
  else if (kind === 'minor') { min++; pat = 0 }
  else pat++
  return `${maj}.${min}.${pat}`
}

function bumpManifestVersions (kind) {
  const pkgPath = path.join(ROOT, 'package.json')
  const idxPath = path.join(ROOT, 'index.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  const next = bumpSemver(pkg.version, kind)
  pkg.version = next
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')

  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  if (Array.isArray(idx) && idx[0]) idx[0].version = next
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n')
  return next
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null }
  const ariCommon = resolveAriCommon(arg('--from'))
  if (!ariCommon) {
    console.error('Could not locate anime-release-index/src/shiru/common (set ARI_SHIRU_COMMON or --from).')
    process.exit(1)
  }

  const copied = syncMatcherFiles(ariCommon)
  console.log(`[sync] ${copied.length ? `updated ${copied.length} file(s): ${copied.join(', ')}` : 'already in sync (0 diffs)'}`)
  if (argv.includes('--only-copy')) process.exit(0)

  const nodeBin = process.execPath
  execFileSync(nodeBin, [path.join(ROOT, 'scripts', 'build.mjs')], { cwd: ROOT, stdio: 'inherit' })
  execFileSync(nodeBin, ['--test', ...fs.readdirSync(path.join(ROOT, 'test')).filter((f) => f.endsWith('.test.mjs')).map((f) => path.join(ROOT, 'test', f))], { cwd: ROOT, stdio: 'inherit' })

  const bump = arg('--bump')
  if (bump) {
    const next = bumpManifestVersions(bump)
    console.log(`[release] bumped version to ${next} in package.json & index.json. Commit and run \`git push origin main\` when ready to ship to Shiru users.`)
  }
}
