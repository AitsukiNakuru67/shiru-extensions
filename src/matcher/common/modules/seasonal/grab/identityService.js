/**
 * The identity service: given an anime by its AniList, MAL or AniDB id, an episode, and a release (its title, and its files and
 * info hash when known), whether the release is that episode of that anime, with the evidence.
 *
 * It is the app's own matcher, not a copy: the release is judged by `judgeRelease` (identity.js), the gate every search row of the
 * picker, the search ladder and the modal passes, against the target the torrent modal builds for that episode (`buildModalTarget`)
 * with the catalog's literal titles AutoGrab's target carries (`oversizeIdentityFromMedia`); the files by the delivery walk's own
 * selection (`seasonalManifestDeliverySelection`) and file verifier (`verifyBenchmarkTorrentManifest`).
 *
 * Reached over Electron IPC (`identity:identify`, answered by the main window's renderer) and, when the user turns it on in the
 * Seasonal settings (`identityApi.enabled`, off by default), a local HTTP endpoint on 127.0.0.1 (electron/src/main/seasonal/identityApi.js).
 *
 * Verdicts: `match` (the name passes and the files verify, or a proof outside the name holds), `refused` (the name or the files
 * are another work, season or episode), `unproven` (the name passes; no files were given, or they do not prove the episode).
 */
import { parseReleaseTitle, applyIndexerMetadata } from '@/modules/anime/anitomyParse.js'
import { judgeRelease, seasonEvidence } from './identity.js'
import { oversizeIdentityFromMedia } from './pick.js'
import { seasonalManifestDeliverySelection } from './deliveryPlan.js'
import { verifyBenchmarkTorrentManifest } from './benchmarkVerifier.js'

export const IDENTITY_SERVICE_VERSION = 'identity-service-v1'

const ID_KINDS = new Set(['anilist', 'mal', 'anidb'])

/**
 * @typedef {{ idKind: 'anilist' | 'mal' | 'anidb', id: number | string, episode: number | string, title: string,
 *   files?: Array<{ path?: string, name?: string, length?: number }>, infoHash?: string, pubDate?: string }} IdentityRequest
 * @typedef {{ mediaFor: (kind: 'anilist' | 'mal' | 'anidb', id: number) => Promise<any>,
 *   targetFor: (media: any, episode: number) => Promise<{ target: any, mappings?: any }> }} IdentityDeps
 */

/**
 * The request's fields checked, or the reason it cannot be answered.
 * @param {any} request
 * @returns {{ ok: true, kind: 'anilist' | 'mal' | 'anidb', id: number, episode: number, title: string, files: any[] | null, infoHash: string, pubDate?: string } | { ok: false, error: string }}
 */
export function normalizeIdentityRequest (request) {
  const kind = String(request?.idKind || 'anilist').toLowerCase()
  const id = Number(request?.id)
  const episode = Number(request?.episode)
  const title = String(request?.title || '').trim()
  if (!ID_KINDS.has(kind)) return { ok: false, error: 'idKind must be anilist, mal or anidb' }
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: 'id must be a positive integer' }
  if (!Number.isInteger(episode) || episode < 1) return { ok: false, error: 'episode must be a positive integer' }
  if (!title) return { ok: false, error: 'title is required' }
  const files = Array.isArray(request?.files) && request.files.length
    ? request.files.slice(0, 5000).map((file) => ({ path: String(file?.path || file?.name || ''), length: Number(file?.length) || 0 })).filter((file) => file.path)
    : null
  const infoHash = /^[a-f0-9]{40}$/i.test(String(request?.infoHash || '')) ? String(request.infoHash).toLowerCase() : ''
  return { ok: true, kind: /** @type {any} */ (kind), id, episode, title, files: files?.length ? files : null, infoHash, ...(request?.pubDate ? { pubDate: String(request.pubDate) } : {}) }
}

/**
 * Judge one release for one episode of one anime.
 * @param {IdentityRequest} request
 * @param {IdentityDeps} deps
 */
export async function identifyRelease (request, deps) {
  const req = normalizeIdentityRequest(request)
  if (!req.ok) return { version: IDENTITY_SERVICE_VERSION, verdict: 'error', error: req.error }
  const media = await deps.mediaFor(req.kind, req.id)
  if (!media?.id) return { version: IDENTITY_SERVICE_VERSION, verdict: 'error', error: `no AniList entry for ${req.kind} ${req.id}` }
  const built = await deps.targetFor(media, req.episode)
  const identity = oversizeIdentityFromMedia(media, built.mappings)
  // The catalog's literal titles, as AutoGrab's target carries them: the listing verifier reads its names from these.
  const target = identity && !(built.target.rawSearchTitles?.length)
    ? { ...built.target, rawSearchTitles: identity.rawSearchTitles.slice(), oversizeIdentity: identity, title: built.target.title ?? identity.title, english: built.target.english ?? identity.english }
    : built.target
  const item = { title: req.title, host: 'identity-api', ...(req.infoHash ? { infoHash: req.infoHash } : {}), ...(req.pubDate ? { pubDate: req.pubDate } : {}) }
  let parsed
  try {
    parsed = applyIndexerMetadata(await parseReleaseTitle(req.title), item)
  } catch (error) {
    return { version: IDENTITY_SERVICE_VERSION, verdict: 'error', error: `title unreadable: ${error?.message || error}` }
  }
  const judged = await judgeRelease(item, target, parsed, { proof: true, gate: 'api' })
  const evidence = {
    anilistId: media.id,
    idMal: media.idMal ?? null,
    anidbAid: target.anidbAid ?? null,
    episode: req.episode,
    season: seasonEvidence(target),
    name: { ok: judged.ok, reason: judged.reason, episode: judged.episode ?? null, proof: judged.proof || null, resolver: judged.resolved?.ok ? 'ok' : judged.resolved?.reason || null }
  }
  if (!judged.ok) return { version: IDENTITY_SERVICE_VERSION, verdict: 'refused', reason: judged.reason, evidence }
  if (!req.files) return { version: IDENTITY_SERVICE_VERSION, verdict: judged.proof ? 'match' : 'unproven', reason: judged.proof ? null : 'files_not_given', evidence }
  // The files are bound to the release by the caller's info hash; without one they can still contradict, never prove.
  const manifest = { infoHash: req.infoHash || undefined, name: req.title, files: req.files }
  const selection = seasonalManifestDeliverySelection(target, req.title, manifest, { resolvedEpisode: Number(judged.episode) || req.episode, pubDate: req.pubDate, listingRow: item })
  const files = verifyBenchmarkTorrentManifest(item, target, manifest, {
    selectedFileIndexes: selection.selectedFileIndexes,
    wholePackFallback: selection.wholePackFallback,
    usedFileIndexHint: selection.usedFileIndexHint,
    fileIndexHintStatus: selection.fileIndexHintStatus ?? null
  })
  const selected = (files.selectedFiles || []).map((file) => file?.path || file?.name).filter(Boolean)
  const fileEvidence = { verdict: files.verdict, conflicts: files.conflicts, uncertainties: files.uncertainties, selected, proof: files.proof?.by || selection.proofSelected || null }
  const verdict = files.verdict === 'verified' ? 'match' : files.verdict === 'contradicted' ? 'refused' : 'unproven'
  return { version: IDENTITY_SERVICE_VERSION, verdict, reason: verdict === 'match' ? null : files.conflicts?.[0] || files.uncertainties?.[0] || (req.infoHash ? 'files_unproven' : 'files_unbound'),
    evidence: { ...evidence, files: fileEvidence } }
}

/**
 * The app's dependencies: AniList for the entry (by its id, or by MAL's), ani.zip for AniDB's, the modal's target builder.
 * Loaded on first use, so the module stays importable where the renderer is not.
 * @returns {IdentityDeps}
 */
export function appIdentityDeps () {
  return {
    async mediaFor (kind, id) {
      const { anilistClient } = await import('@/modules/providers/anilist/anilist.js')
      let anilistId = kind === 'anilist' ? id : null
      if (kind === 'anidb') {
        const res = await fetch(`https://api.ani.zip/mappings?anidb_id=${id}`)
        anilistId = res.ok ? Number((await res.json())?.mappings?.anilist_id) || null : null
        if (!anilistId) return null
      }
      const res = await anilistClient.searchIDSingle(kind === 'mal' ? { idMal: id } : { id: anilistId })
      return res?.data?.Media || null
    },
    async targetFor (media, episode) {
      const { buildModalTarget } = await import('./torrentSearch.js')
      const built = await buildModalTarget(media, episode)
      return { target: built.target, mappings: built.mappings }
    }
  }
}
