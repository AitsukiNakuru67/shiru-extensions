// Owner decision 2026-11-05 ~23:0x, "show me what they are (and take them)", about the two Usenet cases W1 (src/live/existence-fail-open.mjs)
// still refused. Both end in Shiru's certification as `usenet_not_trusted` (strict-usenet-fallback.mjs usenetDeliveryCertification: a post not
// marked trusted is certified only through a Nyaa listing it or the pool names, with Nyaa's `exists` for it):
//   (1) a post with no known Nyaa listing at all: the post names none and no pool torrent of its hash has one. Its deletion check went through
//       Anime Tosho's record of its hash (nyaaExistence.js hashListing); a listing that check found and Nyaa confirmed did not count either,
//       since the certification reads only the post's own or the pool's listing;
//   (2) a post Anime Tosho records as never on Nyaa (`unlisted`: another tracker's torrent, or a hash Anime Tosho has no record of).
// Now both are taken: the record's certification becomes `certified` / `usenet_delivery`, marked `taken: 'usenet_not_trusted'` with what was
// known of the listing (`existence`), so the served answer says so (src/live/answer-detail.mjs, src/live/pipeline.mjs's row marks).
//
// Only that one refusal is lifted, and it is Shiru's LAST check: a post reaching it was accepted by the screen (its listing not deleted: a
// confirmed 404/410 refuses it before, `deleted_on_nyaa`), and its files proved the episode (`usenet_files_unproven` comes first: Anime
// Tosho's file list or the post's own NZB, the walk's inspection with its dangerous-file check; an executable or another episode refuses it).
// Identity (Shiru's matcher, the pick) still decides it is the right episode. Applied by strict-usenet-fallback.mjs runUsenetFallback
// (`takeUntrusted`); design audit #14 (2026-11-10) moved it here from src/live.
//
// Kept (e514b77's exception, the owner's words do not contradict it): when the walk delivered a verified torrent no tracker could count
// (`record.walk.delivered`), an untrusted post replaces it only after Nyaa confirmed a listing of it. Shiru's screen already ends such a screen
// `nzb_not_file_proven` for an unlisted post or one with no listing checked (verifiedSelection.js nzbFileProven), and the pipeline keeps an
// untrusted post's unconfirmed receipt there (existenceFailOpen `untrustedNzb: false`); this module checks it again and takes only a
// Nyaa-confirmed listing (Anime Tosho's record of the hash naming it) in that screen.
// The index's RI_USENET_UNTRUSTED=0 is the control arm (src/live/pipeline.mjs passes `takeUntrusted: false`: the record unchanged).

/** The mark on a certification this module granted. */
export const USENET_NOT_TRUSTED = 'usenet_not_trusted'

/**
 * What was known of an accepted post's Nyaa listing, from its screen receipt: 'present' (Nyaa confirmed it), 'unconfirmed' (a listing was
 * asked about and Nyaa could not confirm it, or Anime Tosho could not name one), 'unlisted' (Anime Tosho records it as never on Nyaa),
 * 'unchecked' (no listing and no hash to look one up by).
 * @param {any} receipt the attempt's `nyaaExistence`
 */
export function listingState (receipt) {
  if (receipt == null) return 'unchecked'
  if (receipt.existenceUnconfirmed === true) return 'unconfirmed'
  if (receipt.verdict === 'exists') return 'present'
  if (receipt.verdict === 'unlisted') return 'unlisted'
  if (receipt.verdict === 'deleted') return 'deleted'
  return 'unconfirmed'
}

/** The accepted last attempt of a recorded screen, or null. */
const acceptedLast = (screen) => {
  const last = screen?.attempts?.at(-1)
  return screen?.ok === true && last?.decision === 'accepted' ? last : null
}

/**
 * The fallback record (strict-usenet-fallback.mjs runUsenetFallback) with an untrusted post taken: a certification refused only for
 * `usenet_not_trusted` becomes certified, marked. Any other record comes back as it was.
 * @param {any} record
 * @param {{ enabled?: boolean }} [opts]
 */
export function takeUntrustedUsenet (record, { enabled = true } = {}) {
  if (!enabled || !record || record.certification?.verdict !== 'refused' || record.certification?.reason !== USENET_NOT_TRUSTED) return record
  const last = acceptedLast(record.screen)
  if (!last) return record
  const existence = listingState(last.nyaaExistence)
  if (existence === 'deleted') return record
  // The uncounted-torrent screen: only a listing Nyaa confirmed displaces that torrent.
  if (record.walk?.delivered != null && existence !== 'present') return record
  return { ...record, certification: { verdict: 'certified', reason: 'usenet_delivery', taken: USENET_NOT_TRUSTED, existence } }
}

/**
 * The served marks of a delivered post, from its accepted screen attempt and the record's certification: `existence` as `listingState`,
 * `existenceUnconfirmed` / `unlisted` when so, `takenUntrusted` when this module certified it.
 * @param {any} record
 */
export function usenetDeliveryMarks (record) {
  const last = acceptedLast(record?.screen)
  if (!last || record?.certification?.verdict !== 'certified') return null
  const existence = listingState(last.nyaaExistence)
  return { existence, existenceUnconfirmed: existence === 'unconfirmed' || existence === 'unchecked', unlisted: existence === 'unlisted',
    takenUntrusted: record.certification?.taken === USENET_NOT_TRUSTED }
}
