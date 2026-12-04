/**
 * dmhy (share.dmhy.org) and Mikan (mikanani.me) as tracker hosts beside Nyaa (owner 2026-11-11, relayed by the coordinator: "we aim to cover eveyrthing so
 * every little win on an obscure show is a plus"). dmhy lists Chinese releases, many of them never on Nyaa; its titles carry the show's
 * native (Chinese) name, which Nyaa queries never use (titleNormalize.js: "Never CJK/native"). So dmhy is asked by the target's native
 * titles: each one whole and its first word (`凡人修仙传 魔道争锋` -> `凡人修仙传`), dmhy matching a keyword inside the title.
 *
 * Asked only where the client offers `searchDmhy` (the release index's transport does; the app's own client does not, and it gets
 * dmhy's rows through the release index). Rows are untrusted (dmhy has no trusted flag) and carry no seeder count: the swarm's count
 * and every safety check apply as to any other copy.
 */
import { SEASONAL } from '@/modules/bridge.js'

/** At most this many keywords a target: the native titles' distinct forms plus episode-targeted queries for multi-ep works. */
export const DMHY_MAX_QUERIES = 8
const CJK = /[぀-ヿ㐀-鿿豈-﫿가-힣]/
const YEAR_SUFFIX = /[\s\u3000]*[(（]\s*(?:19|20)\d\d[^)）]*[)）]\s*$/u
const SUBTITLE_SPLIT = /[\s\u3000:：・·~〜～\-–—]+/u

/**
 * The keywords dmhy is asked for a target: its native titles that hold CJK characters, whole,
 * year-stripped, and their leading head before whitespace or CJK subtitle punctuation
 * (`凡人修仙传：魔道争锋` -> `凡人修仙传`, `アニメ親子劇場 (1981)` -> `アニメ親子劇場`),
 * without repeats; for multi-episode works (`totalEps >= 12` or long-running), also episode-targeted
 * queries (`<base> 第N`, `<base> NN`) so older episodes are not hidden behind the newest 100 rows.
 * At most DMHY_MAX_QUERIES.
 * @param {{ nativeTitles?: string[], native?: string | null, nextEpisode?: number | null, episodes?: number | null, absoluteEpisode?: number | null, chainEpisodes?: number | null }} target
 * @returns {string[]}
 */
export function dmhyQueries (target) {
  const out = []
  const push = (q) => {
    const v = String(q || '').replace(/\s+/g, ' ').trim()
    if (v.length >= 2 && CJK.test(v) && !out.includes(v)) out.push(v)
  }
  const titles = [...(target?.nativeTitles || []), target?.native].filter(Boolean)
  for (const t of titles) push(t)
  for (const t of titles) {
    const stripped = String(t).replace(YEAR_SUFFIX, '').trim()
    push(stripped)
    push(stripped.split(/\s+/)[0])
    push(stripped.split(SUBTITLE_SPLIT)[0])
  }
  const ep = Number(target?.nextEpisode)
  const abs = Number(target?.absoluteEpisode)
  const chain = Number(target?.chainEpisodes)
  const totalEps = Number(target?.episodes)
  // Add episode-targeted & continuous-number queries for multi-cour / long-running series (>=24 eps) where
  // the 100-newest-rows store cap can hide older episodes; 1-cour shows (<=12 eps) keep bare queries.
  const needsEpQuery = totalEps >= 24 || chain > 0 || ep > 12 || abs > 12
  if (needsEpQuery && Number.isInteger(ep) && ep >= 1 && totalEps !== 1 && out.length) {
    const base = String(titles[0] || '').replace(YEAR_SUFFIX, '').split(SUBTITLE_SPLIT)[0].trim()
    if (base.length >= 2 && CJK.test(base)) {
      const nums = [ep]
      if (Number.isInteger(abs) && abs > ep && !nums.includes(abs)) nums.push(abs)
      if (Number.isInteger(chain) && chain > 0 && !nums.includes(chain + ep)) nums.push(chain + ep)
      for (const n of nums.slice(0, 2)) {
        push(`${base} 第${n}`)
        if (n < 100) push(`${base} 第${String(n).padStart(2, '0')}`)
        push(`${base} ${n < 100 ? String(n).padStart(2, '0') : n}`)
      }
    }
  }
  return out.slice(0, DMHY_MAX_QUERIES)
}

/** Whether the target carries at least one CJK native title eligible for DMHY/Mikan search. */
export function hasCjkNativeTitle (target) {
  return dmhyQueries(target).length > 0
}

const HAN = /[\u3400-\u9fff\uf900-\ufaff]/
const KANA = /[\u3040-\u30ff]/

/**
 * Whether the target is a Chinese-language work, the works dmhy and Mikan were measured to add copies for (2026-11-11: 1,366 Chinese
 * and Taiwanese undelivered shows searched, the hits all theirs; 1 right of 300 episodes of other shows): a native title with Han
 * characters and no kana (of 2,113 undelivered such shows 1,366 were Chinese or Taiwanese, 747 Japanese). The title is what the server
 * already holds: no country is fetched for this (owner: the server relies only on the release search; coordinator decisions #380, #394).
 */
export function chineseWork (target) {
  const native = String(target?.nativeTitles?.[0] ?? target?.native ?? '')
  return HAN.test(native) && !KANA.test(native)
}

/** Whether this client can ask dmhy at all. */
export function dmhyAvailable () {
  return typeof SEASONAL?.searchDmhy === 'function'
}

/** Whether this client can ask Mikan at all (the same keywords as dmhy: Mikan matches a keyword inside a title too). */
export function mikanAvailable () {
  return typeof SEASONAL?.searchMikan === 'function'
}

/**
 * Every row dmhy answers for the target's keywords, merged by info hash. A failed search throws, so the wave records dmhy as failed
 * (never as "no rows"); a target with no native title asks nothing.
 * @param {any} target
 * @param {{ deadlineAt?: number }} [ctx]
 */
export async function fetchDmhy (target, ctx = {}) {
  return askByNativeTitles('dmhy', 'searchDmhy', target, ctx)
}

/** As fetchDmhy, on Mikan. */
export async function fetchMikan (target, ctx = {}) {
  return askByNativeTitles('mikan', 'searchMikan', target, ctx)
}

async function askByNativeTitles (host, method, target, ctx) {
  const seen = new Map()
  for (const q of dmhyQueries(target)) {
    const r = await SEASONAL[method](q, Number.isFinite(ctx.deadlineAt) ? { deadlineAt: ctx.deadlineAt } : {})
    if (!r?.ok) throw new Error(`${host} search failed: ${String(r?.error || 'no answer').slice(0, 120)}`)
    for (const it of r.items || []) if (it?.infoHash && !seen.has(it.infoHash)) seen.set(it.infoHash, { ...it, host })
  }
  return [...seen.values()]
}
