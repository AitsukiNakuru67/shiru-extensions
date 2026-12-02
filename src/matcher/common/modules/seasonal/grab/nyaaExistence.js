/**
 * Deletion safety for nyaa-identity releases (fail closed).
 *
 * Neither NyaaCacheV2 nor Anime Tosho NEW marks a torrent nyaa deleted, and nyaa deletes
 * torrents for a reason (deleted uploads can be malware). So before AutoGrab delivers a
 * release whose identity is a nyaa / sukebei torrent, it asks nyaa.si itself, once:
 *
 *   200          → exists   → delivery proceeds
 *   404 / 410    → deleted  → this candidate is refused (`deleted_on_nyaa`), the walk moves on
 *   anything else → unknown → transient: nothing is delivered this poll (`existence_unconfirmed`)
 *
 * An unknown answer never opens the oversized size tier: it says nothing about whether the
 * in-band release can work, only that it could not be confirmed right now.
 *
 * A torrent that names no nyaa listing (an Anime Tosho row without `nyaaUrl`, a SeaDex row on another
 * tracker), and an NZB that names no source listing but states its torrent's hash, is looked up by that
 * info hash on Anime Tosho, which mirrors nyaa and keeps its record of a torrent after nyaa deletes it
 * (`lookupByHash`, `hashListing`):
 *
 *   AT's record names a nyaa listing   → that listing is checked as above
 *   AT's record names another tracker  → never on nyaa: `unlisted`, left to the trust rules
 *   AT has no record of the hash       → `unlisted` when the row's own source names no nyaa listing,
 *                                        but `unknown` for a row Anime Tosho itself listed
 *   no answer, or a record it cannot read → `unknown`: nothing is delivered this poll
 *
 * Pure apart from the injected `request` / `lookupByHash`; the Electron client routes them through
 * main-process IPC, the benchmark through its post-cascade verification fetch. Both keep this receipt.
 */
import { nyaaIdentity } from './nyaaCache.js'
import { ANIMETOSHO_FEED } from './animetoshoHosts.js'

export const NYAA_EXISTENCE_VERSION = 'nyaa-existence-v1'
export const NYAA_EXISTENCE_TIMEOUT_MS = 10_000
/** How old the release index's check of a listing may be to stand for nyaa's answer (the index's own default, 10 minutes). */
export const INDEX_EXISTENCE_MAX_AGE_S = 600
export const NYAA_EXISTENCE_RECEIPT_KEYS = Object.freeze(['version', 'domain', 'nyaaId', 'url', 'status', 'verdict', 'error', 'checkedAt'])
/**
 * A benchmark receipt is also bound to the strict run that made it: the request went through
 * the transport's explicit post-cascade GET boundary of that run (`cascadeRunId`, transport
 * version). The app's receipt is the unbound subset.
 */
export const NYAA_EXISTENCE_STRICT_BINDING = 'strict_transport_explicit_get_only'
export const NYAA_EXISTENCE_BOUND_RECEIPT_KEYS = Object.freeze([...NYAA_EXISTENCE_RECEIPT_KEYS, 'binding', 'strictTransportVersion', 'cascadeRunId'])
/** The receipt of a torrent with no nyaa listing of its own: Anime Tosho's record by hash, and the listing it names. */
export const NYAA_HASH_EXISTENCE_VERSION = 'nyaa-existence-hash-v1'
export const NYAA_HASH_EXISTENCE_RECEIPT_KEYS = Object.freeze(['version', 'infoHash', 'lookupUrl', 'lookupStatus', 'lookupRecord', 'lookup',
  'domain', 'nyaaId', 'url', 'status', 'verdict', 'error', 'checkedAt'])
export const NYAA_HASH_EXISTENCE_BOUND_RECEIPT_KEYS = Object.freeze([...NYAA_HASH_EXISTENCE_RECEIPT_KEYS, 'binding', 'strictTransportVersion', 'cascadeRunId'])
/** Verdict of a torrent that was never on nyaa, by its own source's record: the deletion check does not apply. */
export const NYAA_UNLISTED_VERDICT = 'unlisted'

/**
 * @param {unknown} status
 * @returns {'exists' | 'deleted' | 'unknown'}
 */
export function nyaaExistenceVerdict (status) {
  const code = Number(status)
  if (code === 200) return 'exists'
  if (code === 404 || code === 410) return 'deleted'
  return 'unknown'
}

/** Attempt reason of a candidate nyaa answered 404/410 for: refused, the walk moves on. */
export const NYAA_DELETED_REASON = 'deleted_on_nyaa'
/** Walk reason when nyaa could not confirm a candidate: transient, the next poll retries. */
export const NYAA_EXISTENCE_UNCONFIRMED_REASON = 'existence_unconfirmed'

/**
 * Whether the deletion check applies to this row at all: it names a nyaa / sukebei torrent.
 * @param {any} item
 */
export function nyaaExistenceApplies (item) {
  return nyaaIdentity(item) != null
}

/**
 * The nyaa listing an Anime Tosho / TsukiHime NZB was posted from. Those NZBs are Usenet
 * posts of that torrent's files, so a torrent nyaa deleted is the same payload as an NZB.
 * The NZB is not the torrent (`nyaaIdentity` stays null for it: no hash, no metadata URL), so
 * the listing rides on `sourceNyaaUrl`, read only by the deletion check.
 *
 * @param {any} item
 * @returns {{ domain: 'nyaa.si' | 'sukebei.nyaa.si', id: number, viewUrl: string } | null}
 */
export function nzbSourceNyaaIdentity (item) {
  if (!item || item.kind !== 'nzb' || !item.sourceNyaaUrl) return null
  return nyaaIdentity({ nyaaUrl: item.sourceNyaaUrl })
}

/**
 * The listing the deletion check asks nyaa about: the torrent itself, or an NZB's source.
 * @param {any} item
 */
export function nyaaExistenceIdentity (item) {
  return nyaaIdentity(item) || nzbSourceNyaaIdentity(item)
}

/** @param {unknown} value */
const infoHashOf = (value) => {
  const hash = String(value || '').trim().toLowerCase()
  return /^[0-9a-f]{40}$/.test(hash) ? hash : null
}

/**
 * Whether the deletion check reaches this row through Anime Tosho's record of its hash: a torrent
 * that names no nyaa listing of its own, or an NZB that names no source listing (`nzbSourceNyaaIdentity`)
 * but states the hash of the torrent it posts (an indexer's `info_hash=` answer, an Anime Tosho post of a
 * torrent with no nyaa id on its row). Such a post is the payload of that torrent, so a listing nyaa deleted
 * refuses it as it would the torrent (spec audit G1, 2026-11-01). An NZB stating neither stays outside the gate.
 * @param {any} item
 */
export function nyaaHashLookupApplies (item) {
  if (!item || nyaaIdentity(item)) return false
  return item.kind !== 'nzb' || (!nzbSourceNyaaIdentity(item) && infoHashOf(item.infoHash) != null)
}

/** Anime Tosho's exact-hash record URL (the request `toshoByHash` makes). @param {any} item */
export function nyaaHashLookupUrl (item) {
  const hash = infoHashOf(item?.infoHash)
  return hash ? `${ANIMETOSHO_FEED}/json?show=torrent&hash=${hash}` : null
}

/** A row Anime Tosho itself listed: its record must exist, so a hash it does not know is no answer. @param {any} item */
const animetoshoSourced = (item) => item?.animetoshoListed === true || String(item?.host || '').toLowerCase() === 'animetosho'

/**
 * The fields of Anime Tosho's hash record the listing is read from, or null when the answer holds no record
 * of this torrent. Throws on an answer that is not a record at all (not JSON, another torrent's record).
 * @param {string} json
 * @param {string} infoHash
 * @returns {{ source: string, nyaaId: number | null, nyaaSubdom: string | null } | null}
 */
export function animetoshoHashRecord (json, infoHash) {
  const row = JSON.parse(json)
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('not_a_record')
  // A miss answers with an empty object rather than a 404.
  if (!row.id) return null
  const recorded = infoHashOf(row.info_hash)
  if (recorded && recorded !== infoHash) throw new Error('other_torrent')
  const nyaaId = Number(row.nyaa_id)
  return {
    source: String(row.source || '').trim().toLowerCase(),
    nyaaId: Number.isSafeInteger(nyaaId) ? nyaaId : null,
    nyaaSubdom: row.nyaa_subdom == null ? null : String(row.nyaa_subdom).trim().toLowerCase()
  }
}

/**
 * What Anime Tosho's hash record says about the torrent's nyaa listing (the rule `animetoshoNyaaViewUrl` reads rows by).
 *
 * @param {{ source: string, nyaaId: number | null, nyaaSubdom: string | null } | null} record null: no record of the hash
 * @param {any} item the row the hash was looked up for
 * @param {boolean} answered whether Anime Tosho answered at all
 * @returns {{ lookup: 'listed', viewUrl: string } | { lookup: 'unlisted' | 'not_indexed' | 'unknown' }}
 */
export function hashListing (record, item, answered) {
  if (!answered) return { lookup: 'unknown' }
  if (record == null) return { lookup: 'not_indexed' }
  // Another tracker (nekoBT) is the torrent's source: Anime Tosho records a placeholder id, never a nyaa listing.
  if (record.source && record.source !== 'nyaa') return { lookup: 'unlisted' }
  const id = record.nyaaId
  if (id == null || id <= 0) return { lookup: 'unknown' }
  if (!record.nyaaSubdom || record.nyaaSubdom === 'www') return { lookup: 'listed', viewUrl: `https://nyaa.si/view/${id}` }
  if (record.nyaaSubdom === 'sukebei') return { lookup: 'listed', viewUrl: `https://sukebei.nyaa.si/view/${id}` }
  // The same number names unrelated torrents on the two trackers: any other subdomain names no listing it can check.
  return { lookup: 'unknown' }
}

/**
 * The verdict a hash lookup that names no listing to check stands for. A hash Anime Tosho has no record of was never
 * on nyaa only when the row's own source names no nyaa listing either; a row Anime Tosho listed itself must have a
 * record, so its missing one is no answer.
 * @param {'unlisted' | 'not_indexed' | 'unknown'} lookup
 * @param {any} item
 */
export function hashLookupVerdict (lookup, item) {
  if (lookup === 'unlisted') return NYAA_UNLISTED_VERDICT
  if (lookup === 'not_indexed' && !animetoshoSourced(item)) return NYAA_UNLISTED_VERDICT
  return 'unknown'
}

/**
 * What one existence receipt means for the delivery walk. `null` lets the attempt proceed
 * (no nyaa identity, or nyaa confirmed the torrent); otherwise the attempt's decision and
 * reason. Shared by `selectVerifiedRelease` and the benchmark report's replay of it.
 *
 * @param {{ verdict?: string } | null | undefined} receipt
 * @returns {{ decision: 'rejected' | 'unproven', reason: string } | null}
 */
export function nyaaExistenceAttemptOutcome (receipt) {
  if (receipt == null || receipt.verdict === 'exists' || receipt.verdict === NYAA_UNLISTED_VERDICT) return null
  if (receipt.verdict === 'deleted') return { decision: 'rejected', reason: NYAA_DELETED_REASON }
  return { decision: 'unproven', reason: NYAA_EXISTENCE_UNCONFIRMED_REASON }
}

/**
 * One checker per AutoGrab run: identical view URLs share one request.
 *
 * `request(url)` resolves to `{ status }` (an HTTP answer of any status) or rejects / resolves
 * `{ error }` when no answer arrived. An NZB is checked against the listing it was posted from
 * (`nzbSourceNyaaIdentity`); an NZB without one goes through its torrent's hash as below
 * (`nyaaHashLookupApplies`), and one with no hash either resolves to `null`, the gate does not apply.
 *
 * A torrent with no nyaa listing of its own is looked up by hash first (`lookupByHash(url)`, Anime
 * Tosho's record: `{ status, json }`, or `{ error }` / a rejection when no answer arrived), and its
 * receipt is `NYAA_HASH_EXISTENCE_VERSION`. Without `lookupByHash` it is never confirmed (fail closed).
 *
 * `binding` (benchmark only) stamps every receipt with the strict run it belongs to.
 *
 * `indexExistence(btih, maxAgeSeconds)` (the app: the release index's `GET /releases/{btih}/existence`): a torrent with a nyaa
 * listing is first asked of the index, which checks nyaa for everyone; only its fresh 'present' or 'deleted' for the same nyaa id
 * is taken (fail closed: a stale, unknown or missing answer goes to nyaa directly). The receipt says `vouchedBy: 'release-index'`.
 *
 * @param {{
 *   request: (url: string) => Promise<{ status?: number, error?: string } | null | undefined>,
 *   lookupByHash?: ((url: string) => Promise<{ status?: number, json?: string, error?: string } | null | undefined>) | null,
 *   indexExistence?: ((btih: string, maxAgeSeconds: number) => Promise<{ nyaa?: number | null, status?: string | null, checkedAt?: string | null, stale?: boolean } | null>) | null,
 *   now?: () => number,
 *   binding?: { strictTransportVersion: string, cascadeRunId: string } | null
 * }} opts
 */
export function createNyaaExistenceChecker ({ request, lookupByHash = null, indexExistence = null, now = Date.now, binding = null }) {
  if (typeof request !== 'function') throw new TypeError('request is required')
  /** @type {Map<string, Promise<any>>} */
  const cache = new Map()
  const bound = binding
    ? {
        binding: NYAA_EXISTENCE_STRICT_BINDING,
        strictTransportVersion: String(binding.strictTransportVersion || ''),
        cascadeRunId: String(binding.cascadeRunId || '')
      }
    : {}
  /** @param {string} viewUrl */
  const askNyaa = async (viewUrl) => {
    try {
      const answer = await request(viewUrl)
      const code = Number(answer?.status)
      if (Number.isSafeInteger(code) && code >= 100 && code <= 599) return { status: code, error: null }
      return { status: null, error: String(answer?.error || 'no_http_status').slice(0, 200) }
    } catch (caught) {
      return { status: null, error: String(caught?.message || caught || 'request_failed').replace(/\s+/g, ' ').slice(0, 200) }
    }
  }
  /**
   * The index's recent check of the same listing (owner 2026-11-02: existence moves to the index), as the status nyaa answered
   * then: 200 for 'present', 404 for 'deleted'. Null when the index has no check younger than `INDEX_EXISTENCE_MAX_AGE_S`,
   * does not serve the release, or cannot be reached: the direct check below answers then.
   * @param {any} item @param {{ domain: string, id: number }} identity
   */
  const askIndex = async (item, identity) => {
    const hash = infoHashOf(item?.infoHash)
    if (typeof indexExistence !== 'function' || !hash) return null
    try {
      const answer = await indexExistence(hash, INDEX_EXISTENCE_MAX_AGE_S)
      const at = Date.parse(answer?.checkedAt || '')
      if (!answer || answer.stale || Number(answer.nyaa) !== identity.id || !Number.isFinite(at) || now() - at > INDEX_EXISTENCE_MAX_AGE_S * 1000) return null
      if (answer.status === 'present') return { status: 200, checkedAt: new Date(at).toISOString() }
      if (answer.status === 'deleted') return { status: 404, checkedAt: new Date(at).toISOString() }
    } catch {}
    return null
  }
  /** @param {{ domain: string, id: number, viewUrl: string }} identity @param {any} [item] */
  const confirmListing = (identity, item) => {
    const hit = cache.get(identity.viewUrl)
    if (hit) return hit
    const pending = (async () => {
      const vouched = await askIndex(item, identity)
      if (vouched) {
        return { version: NYAA_EXISTENCE_VERSION, domain: identity.domain, nyaaId: identity.id, url: identity.viewUrl, status: vouched.status,
          verdict: nyaaExistenceVerdict(vouched.status), error: null, checkedAt: vouched.checkedAt, vouchedBy: 'release-index', ...bound }
      }
      const { status, error } = await askNyaa(identity.viewUrl)
      return {
        version: NYAA_EXISTENCE_VERSION,
        domain: identity.domain,
        nyaaId: identity.id,
        url: identity.viewUrl,
        status,
        verdict: nyaaExistenceVerdict(status),
        error,
        checkedAt: new Date(now()).toISOString(),
        ...bound
      }
    })()
    cache.set(identity.viewUrl, pending)
    return pending
  }
  /** @param {any} item */
  const confirmByHash = (item) => {
    const infoHash = infoHashOf(item?.infoHash)
    const lookupUrl = nyaaHashLookupUrl(item)
    const key = `hash:${infoHash}:${animetoshoSourced(item) ? 'at' : 'other'}`
    const hit = infoHash ? cache.get(key) : null
    if (hit) return hit
    const pending = (async () => {
      let lookupStatus = null
      let lookupRecord = null
      let error = null
      let answered = false
      if (!lookupUrl) error = 'no_info_hash'
      else if (typeof lookupByHash !== 'function') error = 'no_hash_lookup'
      else {
        try {
          const answer = await lookupByHash(lookupUrl)
          const code = Number(answer?.status)
          if (Number.isSafeInteger(code) && code >= 100 && code <= 599) lookupStatus = code
          if (lookupStatus !== 200 || typeof answer?.json !== 'string') {
            error = String(answer?.error || (lookupStatus ? `lookup_http_${lookupStatus}` : 'no_http_status')).slice(0, 200)
          } else {
            lookupRecord = animetoshoHashRecord(answer.json, /** @type {string} */ (infoHash))
            answered = true
          }
        } catch (caught) {
          error = String(caught?.message || caught || 'lookup_failed').replace(/\s+/g, ' ').slice(0, 200)
        }
      }
      const listing = hashListing(lookupRecord, item, answered)
      const base = { version: NYAA_HASH_EXISTENCE_VERSION, infoHash, lookupUrl, lookupStatus, lookupRecord, lookup: listing.lookup }
      if (listing.lookup === 'listed') {
        const identity = /** @type {{ domain: 'nyaa.si' | 'sukebei.nyaa.si', id: number, viewUrl: string }} */ (nyaaIdentity({ nyaaUrl: listing.viewUrl }))
        const { status, error: nyaaError } = await askNyaa(identity.viewUrl)
        return { ...base, domain: identity.domain, nyaaId: identity.id, url: identity.viewUrl, status, verdict: nyaaExistenceVerdict(status),
          error: nyaaError, checkedAt: new Date(now()).toISOString(), ...bound }
      }
      return { ...base, domain: null, nyaaId: null, url: null, status: null, verdict: hashLookupVerdict(listing.lookup, item),
        error: listing.lookup === 'unknown' ? (error || 'listing_unreadable') : null, checkedAt: new Date(now()).toISOString(), ...bound }
    })()
    if (infoHash) cache.set(key, pending)
    return pending
  }
  return function confirmNyaaExists (item) {
    const identity = nyaaExistenceIdentity(item)
    if (identity) return confirmListing(identity, item)
    if (nyaaHashLookupApplies(item)) return confirmByHash(item)
    return Promise.resolve(null)
  }
}

/**
 * Independent replay of one recorded existence receipt against the candidate it gated.
 * A receipt must be present exactly when the candidate has a nyaa identity, name that
 * torrent's canonical view URL, and carry the verdict its own status implies.
 *
 * With `expected` (the benchmark report), the receipt must also be bound to that strict run:
 * the transport version and cascade run id it was recorded under, and checked no earlier than
 * the run's search ended (`notBefore`, the transport's `endedAt`) and not in the future. A
 * receipt copied from another run or day, or a hand-written `{ status: 200 }`, fails.
 *
 * @param {any} receipt
 * @param {any} candidate
 * @param {{ strictTransportVersion?: unknown, cascadeRunId?: unknown, notBefore?: unknown, nowMs?: number, requireHashReceipt?: boolean } | null} [expected]
 * @returns {string[]}
 */
export function nyaaExistenceReceiptIssues (receipt, candidate, expected = null) {
  const identity = nyaaIdentity(candidate)
  if (!identity) {
    // Runs before the hash route recorded no receipt for such a torrent; a run that has the route must carry one.
    if (receipt == null) return expected?.requireHashReceipt === true && nyaaHashLookupApplies(candidate) ? ['nyaa_existence_receipt_missing'] : []
    return nyaaHashLookupApplies(candidate) ? nyaaHashReceiptIssues(receipt, candidate, expected) : ['nyaa_existence_receipt_unexpected']
  }
  if (receipt == null) return ['nyaa_existence_receipt_missing']
  if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) return ['nyaa_existence_receipt_invalid']
  const keys = Object.keys(receipt)
  const shape = expected ? NYAA_EXISTENCE_BOUND_RECEIPT_KEYS : NYAA_EXISTENCE_RECEIPT_KEYS
  if (keys.length !== shape.length || keys.some((key) => !shape.includes(key))) {
    return ['nyaa_existence_receipt_invalid']
  }
  const statusOk = receipt.status === null || (Number.isSafeInteger(receipt.status) && receipt.status >= 100 && receipt.status <= 599)
  const errorOk = receipt.status === null ? typeof receipt.error === 'string' && receipt.error.length > 0 : receipt.error === null
  if (receipt.version !== NYAA_EXISTENCE_VERSION || !statusOk || !errorOk ||
      typeof receipt.checkedAt !== 'string' || !Number.isFinite(Date.parse(receipt.checkedAt))) {
    return ['nyaa_existence_receipt_invalid']
  }
  if (receipt.domain !== identity.domain || receipt.nyaaId !== identity.id || receipt.url !== identity.viewUrl) {
    return ['nyaa_existence_receipt_identity_mismatch']
  }
  if (receipt.verdict !== nyaaExistenceVerdict(receipt.status)) return ['nyaa_existence_receipt_verdict_mismatch']
  return bindingIssues(receipt, expected)
}

/**
 * @param {any} receipt
 * @param {{ strictTransportVersion?: unknown, cascadeRunId?: unknown, notBefore?: unknown, nowMs?: number } | null} expected
 * @returns {string[]}
 */
function bindingIssues (receipt, expected) {
  if (!expected) return []
  const checkedAt = Date.parse(receipt.checkedAt)
  const notBefore = Date.parse(String(expected.notBefore || ''))
  if (receipt.binding !== NYAA_EXISTENCE_STRICT_BINDING ||
      !String(expected.strictTransportVersion || '') || receipt.strictTransportVersion !== expected.strictTransportVersion ||
      !String(expected.cascadeRunId || '') || receipt.cascadeRunId !== expected.cascadeRunId ||
      !Number.isFinite(notBefore) || checkedAt < notBefore || checkedAt > (expected.nowMs ?? Date.now())) {
    return ['nyaa_existence_receipt_binding_invalid']
  }
  return []
}

/**
 * A hash-route receipt replayed against the torrent it gated: bound to its hash and Anime Tosho's URL for it, the lookup
 * re-read from the record fields it kept, and the verdict that reading implies (nyaa's status for a listed one).
 * @param {any} receipt
 * @param {any} candidate
 * @param {{ strictTransportVersion?: unknown, cascadeRunId?: unknown, notBefore?: unknown, nowMs?: number } | null} expected
 * @returns {string[]}
 */
function nyaaHashReceiptIssues (receipt, candidate, expected) {
  if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) return ['nyaa_existence_receipt_invalid']
  const keys = Object.keys(receipt)
  const shape = expected ? NYAA_HASH_EXISTENCE_BOUND_RECEIPT_KEYS : NYAA_HASH_EXISTENCE_RECEIPT_KEYS
  if (keys.length !== shape.length || keys.some((key) => !shape.includes(key)) || receipt.version !== NYAA_HASH_EXISTENCE_VERSION ||
      typeof receipt.checkedAt !== 'string' || !Number.isFinite(Date.parse(receipt.checkedAt))) {
    return ['nyaa_existence_receipt_invalid']
  }
  if (receipt.infoHash !== infoHashOf(candidate?.infoHash) || receipt.lookupUrl !== nyaaHashLookupUrl(candidate)) {
    return ['nyaa_existence_receipt_identity_mismatch']
  }
  const record = receipt.lookupRecord
  const recordOk = record === null || (record && typeof record === 'object' && Object.keys(record).sort().join(',') === 'nyaaId,nyaaSubdom,source' &&
    typeof record.source === 'string' && (record.nyaaId === null || Number.isSafeInteger(record.nyaaId)) &&
    (record.nyaaSubdom === null || typeof record.nyaaSubdom === 'string'))
  if (!recordOk || (record !== null && receipt.lookupStatus !== 200)) return ['nyaa_existence_receipt_invalid']
  // A record was read only from an answer: no record with a 200 is a miss, anything else is no answer.
  const answered = receipt.lookupStatus === 200 && (record !== null || receipt.lookup === 'not_indexed')
  const listing = hashListing(record, candidate, answered)
  if (listing.lookup !== receipt.lookup) return ['nyaa_existence_receipt_verdict_mismatch']
  if (listing.lookup === 'listed') {
    const identity = nyaaIdentity({ nyaaUrl: listing.viewUrl })
    if (!identity || receipt.domain !== identity.domain || receipt.nyaaId !== identity.id || receipt.url !== identity.viewUrl) {
      return ['nyaa_existence_receipt_identity_mismatch']
    }
    const statusOk = receipt.status === null || (Number.isSafeInteger(receipt.status) && receipt.status >= 100 && receipt.status <= 599)
    const errorOk = receipt.status === null ? typeof receipt.error === 'string' && receipt.error.length > 0 : receipt.error === null
    if (!statusOk || !errorOk) return ['nyaa_existence_receipt_invalid']
    if (receipt.verdict !== nyaaExistenceVerdict(receipt.status)) return ['nyaa_existence_receipt_verdict_mismatch']
  } else {
    if (receipt.domain !== null || receipt.nyaaId !== null || receipt.url !== null || receipt.status !== null) return ['nyaa_existence_receipt_invalid']
    if (receipt.verdict !== hashLookupVerdict(listing.lookup, candidate)) return ['nyaa_existence_receipt_verdict_mismatch']
    if (listing.lookup === 'unknown' ? !(typeof receipt.error === 'string' && receipt.error) : receipt.error !== null) return ['nyaa_existence_receipt_invalid']
  }
  return bindingIssues(receipt, expected)
}
