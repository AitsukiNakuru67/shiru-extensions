import { expandTitleVariants, foldAlnum } from './titleNormalize.js'
import { isVideoFilePath } from '../../anime/videoFiles.js'
import { ANIMETOSHO_FEED, sameAnimetoshoFeedUrl } from './animetoshoHosts.js'
export { sameAnimetoshoFeedUrl }

export const CATALOG_REFERENCE_VERSION = 'nyaa-description-mal-v1'
export const ANIMETOSHO_CATALOG_REFERENCE_VERSION = 'animetosho-hash-anidb-v1'
export const CATALOG_REFERENCE_MAX_BYTES = 256 * 1024
export const ANIMETOSHO_CATALOG_REFERENCE_MAX_BYTES = 1024 * 1024
export const CATALOG_REFERENCE_TIMEOUT_MS = 6000
// Exact-hash AnimeTosho responses can wait 11–14s even for a 1.3KB record.
// Match the existing AnimeTosho search budget without adding another request.
export const ANIMETOSHO_CATALOG_REFERENCE_TIMEOUT_MS = 15000
export const BASE_SERIES_MAPPING_VERSION = 'ani-zip-base-series-mapping-v1'

const EXTRA_FORMATS = ['OVA', 'ONA', 'SPECIAL', 'MOVIE']
/** The one base work an exact-hash row may file the target under besides its own: an extra's (a film's) sole serial (TV, TV short,
 * ONA) PARENT, else, as for a TV sequel, its sole serial prequel. */
function baseSeriesPrequel (target) {
  const sole = (type) => {
    const found = (target?.relatedTitles || []).filter(relation => relation.relationType === type &&
      ['TV', 'TV_SHORT', 'ONA'].includes(relation.format) && positiveId(relation.id))
    return found.length === 1 ? found[0] : null
  }
  return (EXTRA_FORMATS.includes(target?.format) && sole('PARENT')) || sole('PREQUEL')
}

/**
 * AniTosho often files a later season's torrent under the franchise's first AniDB work, and an extra's (a film's) under its
 * series'. When an exact-hash row names another AID for a TV sequel with exactly one TV prequel, or for an extra with one base
 * work (`baseSeriesPrequel`), that work's own ani.zip mapping says whether that AID is the base work or an unrelated one: the
 * one base-work lookup, for a sequel's own torrent and a pack of several seasons alike. Lookup eligibility is not proof of
 * anything: the verifier still requires the selected file to prove the installment (the extra) independently before it sets
 * aside the row (`baseFiledNamed`).
 */
export function needsPrequelBaseMapping (reference, candidate, target, manifest) {
  if (!baseSeriesPrequel(target) || ![...EXTRA_FORMATS, 'TV', 'TV_SHORT'].includes(target?.format)) return false
  const proof = readCatalogReference(reference, candidate, target, manifest)
  return proof?.status === 'mismatch' && proof.version === ANIMETOSHO_CATALOG_REFERENCE_VERSION &&
    positiveId(proof.anidbAid) != null
}

/** The base-work reading of the ani.zip receipt; `null` when not eligible. */
export function readPrequelBaseMapping (reference, candidate, target, manifest) {
  const receipt = reference?.baseSeriesMapping
  if (!receipt || !needsPrequelBaseMapping(reference, candidate, target, manifest)) return null
  const invalid = { status: 'invalid' }
  const prequel = baseSeriesPrequel(target)
  if (receipt.version !== BASE_SERIES_MAPPING_VERSION ||
      receipt.url !== `https://api.ani.zip/mappings?anilist_id=${prequel?.id}`) return invalid
  if (receipt.status === 'unavailable') return { status: 'unavailable' }
  if (receipt.status !== 'fetched' || typeof receipt.json !== 'string' ||
      new TextEncoder().encode(receipt.json).length > ANIMETOSHO_CATALOG_REFERENCE_MAX_BYTES) return invalid
  let row
  try { row = JSON.parse(receipt.json) } catch { return invalid }
  const proof = readCatalogReference(reference, candidate, target, manifest)
  if (positiveId(row?.mappings?.anilist_id) !== prequel.id) return invalid
  // ani.zip knows the prequel but files it under no AniDB work: the receipt is genuine and
  // names no base work, so it settles nothing either way.
  if (row.mappings.anidb_id == null) return { status: 'unavailable' }
  if (!positiveId(row.mappings.anidb_id)) return invalid
  return { status: row.mappings.anidb_id === proof.anidbAid ? 'matched' : 'mismatch',
    baseAnilistId: prequel.id, baseAnidbAid: row.mappings.anidb_id }
}

/** `options`: `{ fetchImpl, signal, untimed }` as `fetchCatalogReference`. */
export async function enrichBaseSeriesMapping (reference, candidate, target, manifest, options = {}) {
  if (reference?.baseSeriesMapping || !needsPrequelBaseMapping(reference, candidate, target, manifest)) return reference
  const prequel = baseSeriesPrequel(target)
  const baseSeriesMapping = await fetchReferenceBody({ version: BASE_SERIES_MAPPING_VERSION,
    url: `https://api.ani.zip/mappings?anilist_id=${prequel.id}` }, 'json', ANIMETOSHO_CATALOG_REFERENCE_MAX_BYTES,
  CATALOG_REFERENCE_TIMEOUT_MS, options)
  return { ...reference, baseSeriesMapping }
}

/** Only the selected Nyaa listing, never a URL supplied by its description. */
export function nyaaCatalogReferenceUrl (candidate) {
  const value = String(candidate?.guid || '')
  return /^https:\/\/nyaa\.si\/view\/[1-9]\d*$/.test(value) ? value : null
}

const hash = value => /^[a-f\d]{40}$/i.test(String(value || '')) ? String(value).toLowerCase() : null
const positiveId = value => Number.isSafeInteger(value) && value > 0 ? value : null
const nonNegativeSize = value => Number.isSafeInteger(value) && value >= 0 ? value : null
// The exact-hash AniTosho record can bind a standalone film or special to its
// AniDB work too. Keep the selected-file and extra-identity gates in the verifier.
const sourceCatalogTargetEligible = target => ['TV', 'TV_SHORT', 'ONA', 'OVA', 'MOVIE', 'SPECIAL'].includes(target?.format) &&
  positiveId(target?.anidbAid) != null

// AniTosho's episode ID applies to its catalogued file. It can identify a raw
// torrent selection only when both sides contain the same sole video file.
function animetoshoEpisodeProof (row, target, manifest) {
  const expectedEid = positiveId(target?.anidbEid)
  const catalogEid = positiveId(row?.anidb_eid)
  if (!expectedEid || !catalogEid) return { status: 'unavailable' }
  const rawVideos = (manifest?.files || []).map((file, index) => ({ file, index }))
    .filter(({ file }) => isVideoFilePath(file?.path || file?.name || ''))
  const catalogFiles = row?.files
  if (rawVideos.length !== 1 || !Array.isArray(catalogFiles) || catalogFiles.length !== 1) return { status: 'unavailable' }
  const { file, index } = rawVideos[0]
  const rawPath = file.path || file.name
  const catalogPath = catalogFiles[0]?.filename
  if (typeof rawPath !== 'string' || typeof catalogPath !== 'string' ||
      rawPath.replace(/\\/g, '/') !== catalogPath.replace(/\\/g, '/') ||
      !isVideoFilePath(catalogPath) || nonNegativeSize(file.length) === null) return { status: 'unavailable' }
  // A present but malformed size is contrary evidence, never an omitted size.
  if (catalogFiles[0].size !== undefined && catalogFiles[0].size !== null &&
      nonNegativeSize(catalogFiles[0].size) !== file.length) return { status: 'unavailable' }
  if (catalogEid !== expectedEid) return { status: 'mismatch', anidbEid: catalogEid }
  return { status: 'matched', anidbEid: catalogEid, fileIndex: index, filePath: rawPath, fileLength: file.length }
}

export function animetoshoCatalogReferenceUrl (candidate) {
  const infoHash = hash(candidate?.infoHash)
  return infoHash ? `${ANIMETOSHO_FEED}/json?show=torrent&hash=${infoHash}` : null
}

export function sourceCatalogReferenceEligible (candidate, target, manifest) {
  return sourceCatalogTargetEligible(target) &&
    hash(candidate?.infoHash) != null && hash(candidate.infoHash) === hash(manifest?.infoHash)
}

export function standaloneCatalogReferenceEligible (candidate, target, manifest) {
  return target?.format === 'MOVIE' && target?.nextEpisode === 1 && Number(target?.episodes) === 1 &&
    positiveId(target?.idMal) != null && nyaaCatalogReferenceUrl(candidate) != null &&
    hash(candidate?.infoHash) != null && hash(candidate.infoHash) === hash(manifest?.infoHash) &&
    (manifest?.files || []).filter(file => isVideoFilePath(file?.path || file?.name || '')).length === 1
}

/** Fetch only when the sole possible file has an alias ambiguity, not contrary evidence. */
export function needsCatalogReference (candidate, target, manifest, verification) {
  if (sourceCatalogReferenceEligible(candidate, target, manifest)) {
    return verification?.verdict === 'ambiguous' && verification.conflicts?.length === 0
  }
  return standaloneCatalogReferenceEligible(candidate, target, manifest) &&
    verification?.verdict === 'ambiguous' && verification.conflicts?.length === 0 &&
    verification.uncertainties?.some(reason => /unproven_alias_ownership$/.test(reason))
}

// Runtime placement may require stronger ownership evidence than filename-only
// download selection. Keep this separate so ordinary picker acquisition is unchanged.
const runtimeSourceTargetEligible = target => ['TV', 'TV_SHORT', 'ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(target?.format) &&
  positiveId(target?.anidbAid) != null
function runtimeSourceEligible (candidate, target, manifest) {
  return runtimeSourceTargetEligible(target) && hash(candidate?.infoHash) != null &&
    hash(candidate.infoHash) === hash(manifest?.infoHash)
}
function runtimeNyaaEligible (candidate, target, manifest) {
  return ['ONA', 'OVA', 'SPECIAL', 'MOVIE'].includes(target?.format) &&
    target?.nextEpisode === 1 && Number(target?.episodes) === 1 && positiveId(target?.idMal) != null &&
    nyaaCatalogReferenceUrl(candidate) != null && hash(candidate?.infoHash) != null &&
    hash(candidate.infoHash) === hash(manifest?.infoHash) &&
    (manifest?.files || []).filter(file => isVideoFilePath(file?.path || file?.name || '')).length === 1
}
export function runtimeOwnershipCatalogReferenceEligible (candidate, target, manifest) {
  return runtimeSourceEligible(candidate, target, manifest) || runtimeNyaaEligible(candidate, target, manifest)
}
export function needsRuntimeOwnershipCatalogReference (candidate, target, manifest, verification) {
  return runtimeOwnershipCatalogReferenceEligible(candidate, target, manifest) &&
    verification?.verdict === 'verified' && verification.infoHashMatches === true &&
    verification.selectedFileIndexes?.length === 1 && verification.conflicts?.length === 0
}
export async function fetchRuntimeOwnershipCatalogReference (candidate, { target, manifest, fetchImpl = globalThis.fetch, signal, untimed = false } = {}) {
  if (!runtimeOwnershipCatalogReferenceEligible(candidate, target, manifest)) return null
  const source = runtimeSourceEligible(candidate, target, manifest)
  const url = source ? animetoshoCatalogReferenceUrl(candidate) : nyaaCatalogReferenceUrl(candidate)
  return fetchReferenceBody({ version: source ? ANIMETOSHO_CATALOG_REFERENCE_VERSION : CATALOG_REFERENCE_VERSION, url },
    source ? 'json' : 'html', source ? ANIMETOSHO_CATALOG_REFERENCE_MAX_BYTES : CATALOG_REFERENCE_MAX_BYTES,
    source ? ANIMETOSHO_CATALOG_REFERENCE_TIMEOUT_MS : CATALOG_REFERENCE_TIMEOUT_MS, { fetchImpl, signal, untimed })
}

/** Parse the site-owned hash header and uploader description, excluding comments. */
export function readCatalogReference (reference, candidate, target, manifest) {
  if (!reference) return null
  const invalid = { status: 'invalid' }
  if (reference.version === ANIMETOSHO_CATALOG_REFERENCE_VERSION) {
    if (!runtimeSourceEligible(candidate, target, manifest) || !sameAnimetoshoFeedUrl(reference.url, animetoshoCatalogReferenceUrl(candidate))) return invalid
    if (reference.status !== 'fetched') return { status: 'unavailable' }
    if (typeof reference.json !== 'string' || new TextEncoder().encode(reference.json).length > ANIMETOSHO_CATALOG_REFERENCE_MAX_BYTES) return invalid
    let row
    try { row = JSON.parse(reference.json) } catch { return invalid }
    if (!row || Array.isArray(row) || hash(row.info_hash) !== hash(manifest.infoHash) || row.deleted === true) return invalid
    // A catalogued torrent may explicitly have no series assignment. Its raw
    // response is valid evidence of missing corroboration, not a malformed receipt.
    if (row.anidb_aid === null) return { status: 'unavailable' }
    if (!positiveId(row.anidb_aid)) return invalid
    const status = row.anidb_aid === target.anidbAid ? 'matched' : 'mismatch'
    return { version: ANIMETOSHO_CATALOG_REFERENCE_VERSION, status,
      // An id the target learned from AnimeTosho's own title search (`anidbAidLearned`), not ani.zip's mapping: an extra AniDB
      // keeps among its parent's specials learns the parent's id, which files the parent's releases too (the verifier's
      // `learnedFilingOfRelatedName`).
      ...(target.anidbAidLearned === true ? { learned: true } : {}),
      anidbAid: row.anidb_aid, infoHash: hash(row.info_hash), url: reference.url,
      // AniDB's own record of the file (its ed2k hash): a filing that holds one is AniDB's, not a name match of Anime Tosho's.
      ...(positiveId(row.anidb_fid) ? { anidbFid: row.anidb_fid } : {}),
      ...(status === 'matched' && positiveId(target?.anidbEid)
        ? { episodeProof: animetoshoEpisodeProof(row, target, manifest) } : {}) }
  }
  if ((!standaloneCatalogReferenceEligible(candidate, target, manifest) && !runtimeNyaaEligible(candidate, target, manifest)) ||
      reference.version !== CATALOG_REFERENCE_VERSION || reference.url !== nyaaCatalogReferenceUrl(candidate)) return invalid
  if (reference.status !== 'fetched') return { status: 'unavailable' }
  const html = reference.html
  if (typeof html !== 'string' || new TextEncoder().encode(html).length > CATALOG_REFERENCE_MAX_BYTES) return invalid
  const description = /<div\b[^>]*\bid="torrent-description"[^>]*>([\s\S]*?)<\/div>/gi
  const descriptions = [...html.matchAll(description)]
  if (descriptions.length !== 1) return invalid
  const header = html.slice(0, descriptions[0].index)
  const hashes = [...header.matchAll(/Info hash:\s*<\/div>\s*<div\b[^>]*>\s*<kbd>([a-f\d]{40})<\/kbd>/gi)]
  const id = reference.url.split('/').at(-1)
  if (hashes.length !== 1 || hash(hashes[0][1]) !== hash(manifest.infoHash) ||
      !header.includes(`href="/download/${id}.torrent"`)) return invalid
  // Nyaa HTML-escapes the markdown description. Do not scan the whole page: a
  // comment, recommended release, or an unrelated link must not pin work identity.
  const text = descriptions[0][1].replace(/&#(?:x([a-f\d]+)|(\d+));/gi, (_, hex, decimal) => {
    const value = parseInt(hex || decimal, hex ? 16 : 10)
    return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : ''
  }).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  const malIds = [...new Set([...text.matchAll(/(?:^|\s|\]\(|href\s*=\s*["'])https:\/\/myanimelist\.net\/anime\/([1-9]\d*)(?=[/\s)<>"'?#]|$)/g)]
    .map(match => positiveId(Number(match[1]))).filter(Boolean))]
  if (malIds.length !== 1) return { status: 'ambiguous', malIds }
  return { status: malIds[0] === target.idMal ? 'matched' : 'mismatch', malId: malIds[0],
    infoHash: hash(manifest.infoHash), url: reference.url }
}

/**
 * The names a target holds only through an AniDB abbreviation: ani.zip can give a work's lower-case AniDB short title as its
 * title (`koihimemusou ova` for Shin Koihime†Musou: LIVE Revolution, `baki s1` for Grappler Baki), and no capitalised name of the
 * target folds to it. A capitalised name's own head before its subtitle is no abbreviation (`puchimas` of `Puchimas!: Petit
 * iDOLM@STER`). Returns the folds of the abbreviations and of every spelling they expand to that no other name reaches.
 */
function abbreviationOnlyNames (target) {
  const named = [target?.title, target?.english, ...(target?.rawSearchTitles || []), ...(target?.mappingTitles || [])]
    .map(title => String(title || '').trim()).filter(Boolean)
  const proper = named.filter(title => title !== title.toLowerCase())
  const heads = proper.flatMap(title => {
    const head = title.split(/\s*[:：]\s+|\s+[-–—]\s+/)[0]
    return head !== title && foldAlnum(head).length >= 4 ? [head] : []
  })
  const properKeys = new Set([...proper, ...heads].map(foldAlnum))
  const abbreviations = [...new Set((target?.mappingTitles || []).map(title => String(title || '').trim())
    .filter(title => /[a-z]/.test(title) && title === title.toLowerCase() && !properKeys.has(foldAlnum(title))))]
  if (!abbreviations.length) return new Set()
  const reached = new Set(expandTitleVariants([...proper, ...heads]).titles.map(foldAlnum))
  return new Set([...abbreviations, ...expandTitleVariants(abbreviations).titles].map(foldAlnum).filter(key => key && !reached.has(key)))
}

/** Whether a work outside the target's franchise (its relations, their extras, its sequel chain) contests one of its names. */
function unrelatedOwner (target) {
  const related = new Set([target?.anilistId])
  for (const relation of target?.relatedTitles || []) {
    related.add(relation?.id)
    for (const extra of relation?.extras || []) related.add(extra?.id)
  }
  for (const link of target?.sequelChain || []) related.add(link?.id)
  return (target?.aliasOwners || []).some(owner => !related.has(owner?.id))
}

/** Resolve only ownership of shared literal aliases; all other identity gates survive. */
export function catalogReferenceTarget (reference, candidate, target, manifest) {
  const proof = readCatalogReference(reference, candidate, target, manifest)
  if (proof?.status !== 'matched') return { target, proof }
  // Anime Tosho files a release AniDB holds no file record of by its name against AniDB's titles, short ones too: a name the
  // target answers to only through such an abbreviation is the very name that filing read, so where a work outside the
  // franchise contests the target's names the filing cannot vouch for it (`[ReDone] Koihime Musou OVA` is Koihime†Musou OVA's,
  // filed under LIVE Revolution's `koihimemusou ova`). Those names go. Among one franchise's own works (a spin-off, the parent's
  // OVA) the filing still settles which work it is.
  const guessed = proof.version === ANIMETOSHO_CATALOG_REFERENCE_VERSION && !proof.anidbFid && unrelatedOwner(target)
  const abbreviated = guessed ? abbreviationOnlyNames(target) : new Set()
  if (abbreviated.size) {
    const keep = list => Array.isArray(list) ? list.filter(title => !abbreviated.has(foldAlnum(title))) : list
    target = { ...target, titles: keep(target.titles), rawSearchTitles: keep(target.rawSearchTitles), mappingTitles: keep(target.mappingTitles) }
  }
  const owned = new Set([...(target.rawSearchTitles || []), ...(target.titles || [])].map(foldAlnum))
  return { proof, target: { ...target,
    // The matched work owns every name it answers to.
    aliasOwners: [],
    relatedTitles: (target.relatedTitles || []).map(relation => ({ ...relation,
      titles: (relation.titles || []).filter(title => !owned.has(foldAlnum(title))) }))
  } }
}

/**
 * One bounded GET after ordinary file verification. A failure remains visible evidence.
 * `untimed` (the strict benchmark's answer-driven transport only; the app never passes it): no
 * wall-clock window of its own, because the transport owns every timeout and retry, so whether an
 * answer is used never depends on how busy the process was. The caller's `signal` still applies.
 */
export async function fetchCatalogReference (candidate, { target, fetchImpl = globalThis.fetch, signal, untimed = false } = {}) {
  const source = sourceCatalogTargetEligible(target)
  const url = source ? animetoshoCatalogReferenceUrl(candidate) : nyaaCatalogReferenceUrl(candidate)
  if (!url) return null
  const base = { version: source ? ANIMETOSHO_CATALOG_REFERENCE_VERSION : CATALOG_REFERENCE_VERSION, url }
  const maxBytes = source ? ANIMETOSHO_CATALOG_REFERENCE_MAX_BYTES : CATALOG_REFERENCE_MAX_BYTES
  return fetchReferenceBody(base, source ? 'json' : 'html', maxBytes,
    source ? ANIMETOSHO_CATALOG_REFERENCE_TIMEOUT_MS : CATALOG_REFERENCE_TIMEOUT_MS, { fetchImpl, signal, untimed })
}

/**
 * The exact-hash AnimeTosho record of a candidate as a receipt of `version` (durationVeto.js reads its files' MediaInfo), with
 * the catalog reference's transport: one bounded GET, its failure a visible `unavailable` receipt. null without an info hash.
 */
export async function fetchAnimetoshoRecord (candidate, version, maxBytes, { fetchImpl = globalThis.fetch, signal, untimed = false } = {}) {
  const url = animetoshoCatalogReferenceUrl(candidate)
  if (!url) return null
  return fetchReferenceBody({ version, url }, 'json', maxBytes, ANIMETOSHO_CATALOG_REFERENCE_TIMEOUT_MS, { fetchImpl, signal, untimed })
}

async function fetchReferenceBody (base, bodyKey, maxBytes, timeoutMs, { fetchImpl = globalThis.fetch, signal, untimed = false } = {}) {
  const url = base.url
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  if (signal?.aborted) abort()
  const timer = untimed === true ? null : setTimeout(abort, timeoutMs)
  let reader
  try {
    controller.signal.throwIfAborted()
    const response = await fetchImpl(url, { method: 'GET', redirect: 'error', signal: controller.signal })
    controller.signal.throwIfAborted()
    if (response.status !== 200 || response.url !== url) return { ...base, status: 'unavailable', reason: `http_${response.status}` }
    if (!response.body?.getReader) return { ...base, status: 'unavailable', reason: 'body_unavailable' }
    reader = response.body.getReader()
    const chunks = []
    let length = 0
    while (true) {
      const { value, done } = await reader.read()
      controller.signal.throwIfAborted()
      if (done) break
      length += value.byteLength
      if (length > maxBytes) return { ...base, status: 'unavailable', reason: 'too_large' }
      chunks.push(value)
    }
    const bytes = new Uint8Array(length)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
    const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
      .map(byte => byte.toString(16).padStart(2, '0')).join('')
    controller.signal.throwIfAborted()
    return { ...base, status: 'fetched', [bodyKey]: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes), sha256 }
  } catch (error) {
    return { ...base, status: 'unavailable', reason: controller.signal.aborted ? 'timeout_or_aborted' : 'fetch_failed' }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
    reader?.cancel().catch(() => {})
    controller.abort()
  }
}
