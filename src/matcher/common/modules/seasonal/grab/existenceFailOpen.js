// Owner decision N3 (2026-11-05, "Yes, download anyway" for the app, R63, then "Yes, server too"): in the server's walk a copy whose
// Nyaa existence is unknown or cannot be checked (no answer, a stale or failed check, an error, a listing Anime Tosho's record could not
// name) is taken like a confirmed one. Only a CONFIRMED deletion (Nyaa answered 404/410) is still refused. Applied by Shiru's own walk
// (verifiedSelection.js `ledger.existenceFailOpen`) and Usenet fallback (strict-usenet-fallback.mjs `existenceFailOpen`); design audit #14
// (2026-11-10) moved it here from src/live so the index runs one system.
// W1 (owner 2026-11-05 evening, "yes", the Usenet twin of N3): the same for a Usenet post not marked trusted. Its Nyaa listing is the
// trust it can have (strict-usenet-fallback.mjs usenetDeliveryCertification: trusted flag, or its listing with Nyaa's `exists`), so an
// unconfirmed listing now counts as confirmed there too, as it does for a torrent.
//
// How: the walk's `confirmExists` is wrapped. A receipt Shiru's gate would read as unconfirmed comes back as `verdict: 'exists'` (the one
// verdict the gate lets through besides 'unlisted') marked `existenceUnconfirmed: true`, with Nyaa's own answer kept in `nyaaVerdict`,
// `status` and `error`, so the served detail can say "unconfirmed" (src/live/answer-detail.mjs) and never "present".
//
// Kept as they were: a deleted listing (refused, its pool rows pruned), a confirmed or unlisted one, a row the gate does not apply to
// (null). `untrustedNzb: false` keeps an untrusted post's unconfirmed receipt: the pipeline uses it only for the screen that would REPLACE
// a verified torrent nobody could count (verifiedSelection.js nzbFileProven: an untrusted post nobody vouched for never displaces a
// delivery, Kamen no Maid Guy replay 2026-11-01); there the torrent stays the delivery, as before.
// Every other safety check (dangerous files, private trackers, wrong work, the post's own file proof) runs after this gate, unchanged.

/** The mark on a receipt the walk took although Nyaa could not confirm it. */
export const EXISTENCE_UNCONFIRMED_ACCEPTED = 'existence_unconfirmed_accepted'

const PASSES = new Set(['exists', 'deleted', 'unlisted'])

/**
 * `confirmExists` (Shiru's per-run checker) with an unconfirmed answer taken as existing; a confirmed deletion still refuses.
 * @param {(item: any) => Promise<any>} confirmExists
 * @param {{ untrustedNzb?: boolean }} [opts] `untrustedNzb: false`: an NZB not marked trusted keeps its unconfirmed receipt
 * @returns {(item: any) => Promise<any>}
 */
export function existenceFailOpen (confirmExists, { untrustedNzb = true } = {}) {
  if (typeof confirmExists !== 'function') throw new TypeError('confirmExists must be a function')
  return async function existsUnlessDeleted (item) {
    let receipt
    try { receipt = await confirmExists(item) } catch (error) { receipt = { verdict: 'unknown', error: String(error?.message || error).replace(/\s+/g, ' ').slice(0, 200) } }
    if (receipt == null || PASSES.has(receipt.verdict)) return receipt
    if (!untrustedNzb && item?.kind === 'nzb' && item.trusted !== true) return receipt
    return { ...receipt, verdict: 'exists', existenceUnconfirmed: true, nyaaVerdict: receipt.verdict ?? null, acceptedAs: EXISTENCE_UNCONFIRMED_ACCEPTED }
  }
}

/** Whether a walk attempt's receipt is one this wrapper accepted unconfirmed. @param {any} receipt */
export const acceptedUnconfirmed = (receipt) => receipt?.existenceUnconfirmed === true && receipt?.acceptedAs === EXISTENCE_UNCONFIRMED_ACCEPTED
