/**
 * Human-readable AutoGrab skip / failure reasons + fix steps.
 * Codes stay machine-stable; UI should always go through these helpers.
 */
import { privatelyAvailableText } from './privateAvailability.js'
import { hostLabel } from './nsfwHosts.js'

/**
 * @typedef {Object} ReasonInfo
 * @property {string} label Short badge / toast label
 * @property {string} summary One-line explanation of what failed
 * @property {string[]} steps Concrete actions the user can take (ordered)
 */

/** @type {Record<string, ReasonInfo>} */
const REASONS = {
  wrong_group: {
    // A *hold* rather than a dead end: the episode is waiting for the group the show was last
    // played in (either Group priority mode), or for a higher rung of the ladder, and the
    // search re-runs every poll. Phrased so a user reading it on a poster does not conclude
    // the grab has failed and start fixing things that are not broken. The accompanying
    // `detail.message` names the groups being waited for and, on a ladder, the one that
    // joins next. A day after airing it joins the pending-decisions banner.
    label: 'Waiting for your group',
    summary: 'Releases exist, but not from your group for this show (or one high enough on your ladder).',
    steps: [
      'Nothing to do: AutoGrab checks again, and a day after airing the episode is listed for you to decide.',
      'To take a release now, pick it in the search modal.',
      'To follow another group from now on, pick it in the search modal or pin it in Fix the search.',
      'On a ladder, shorten the step or reorder Settings → Seasonal → Group priority to wait less.'
    ]
  },
  blacklisted_group: {
    label: 'Group blacklisted',
    summary: 'Matching releases came from a group on your blacklist.',
    steps: [
      'Remove that group from Settings → Seasonal → Blacklist Groups.',
      'Or wait for a preferred group to release the episode.'
    ]
  },
  not_trusted: {
    label: 'Not trusted',
    summary: 'Only untrusted uploads matched, and AutoGrab takes trusted ones only (Settings → Seasonal → What counts as trusted).',
    steps: [
      'Set Untrusted Downloads to Last resort or Allowed in Settings → Seasonal (with care), or',
      'Open Fix the search for this show and turn on Enable untrusted, or',
      'Wait for a trusted release from a preferred group.'
    ]
  },
  // The key stays `remake` — it is Nyaa's own flag name and the filter reads it — but every
  // word the user sees says re-encode, which is what the flag actually asserts.
  remake: {
    label: 'Re-encodes filtered out',
    summary: "The only matches were flagged on Nyaa as someone's re-encode of another release, and Allow re-encodes is off.",
    steps: [
      'Enable Allow re-encodes in Settings → Seasonal, or',
      'Wait for an original release from a preferred group.'
    ]
  },
  wrong_resolution: {
    label: 'Wrong resolution',
    summary: 'Releases existed but not at your preferred resolution.',
    steps: [
      'Change resolution in Settings → Seasonal (or per-show override).',
      'Enable resolution fallback if you accept nearby resolutions (e.g. 720 when 1080 is missing).'
    ]
  },
  wrong_season: {
    label: 'Wrong season',
    summary: 'Releases name a different season.',
    steps: [
      'Seasons that share a name are the usual cause.',
      'If a release really is this season, set Episode numbering in Fix the search → Edit details so AutoGrab reads it right.',
      'Open debug to see the season each release names.'
    ]
  },
  wrong_sibling: {
    label: 'Related movie / side story',
    summary: 'The release names a related movie or side story, not this show.',
    steps: [
      'Open the search modal and pick it yourself if it is what you want.',
      'If it is a collection that holds this episode, pick the file with this show and episode in its name.',
      'Open debug to see which work it named.'
    ]
  },
  wrong_episode: {
    label: 'Wrong episode number',
    summary: 'Release names point to other episode numbers.',
    steps: [
      'Check that your progress on this show is right.',
      'If releases count episodes across seasons, set Episode numbering to Absolute in Fix the search → Edit details.',
      'Open debug to see the episode number each release names.'
    ]
  },
  junk_extra: {
    label: 'Creditless OP/ED / promo',
    summary: 'The matches were openings, endings, trailers or other extras, not the episode.',
    steps: [
      'Wait for an episode release.',
      'Or pick a pack that includes the episode in the search modal.'
    ]
  },
  duplicate: {
    label: 'Already grabbed',
    summary: 'This episode was already downloaded or queued.',
    steps: [
      'Check Continue Watching or your download folder.',
      'If the download failed, use Retry.'
    ]
  },
  disabled: {
    label: 'AutoGrab disabled',
    summary: 'AutoGrab is turned off for this show.',
    steps: [
      'Right-click the poster → Enable AutoGrab for this show.',
      'Or open Fix the search and turn the show back on.'
    ]
  },
  quiet_hours: {
    label: 'Quiet hours',
    summary: 'Automatic checks are paused during quiet hours.',
    steps: [
      'Download best from the poster menu ignores quiet hours.',
      'Or adjust Quiet hours in Settings → Seasonal.'
    ]
  },
  // The pool was empty: the release index listed nothing for the episode, its fallback found nothing, and no installed
  // extension had a row. Not a Nyaa answer any more, so the words name no source.
  no_result: {
    label: 'No release found',
    summary: 'No release of this episode was found.',
    steps: [
      'If releases use another name for the show, add it under Other names in Fix the search → Edit details.',
      'Hold Shift and choose Download best to see what the search found.',
      'Check that the episode is out from your groups.'
    ]
  },
  no_seeders: {
    label: 'Nobody is sharing it',
    summary: 'Releases were found, but nobody is sharing any of them right now.',
    steps: [
      'The search modal lists them in its Unseeded tab; you can still start one and wait for a peer.',
      'Older shows are often on Usenet: set it up in Settings → Seasonal.'
    ]
  },
  // pick.js `trustedUploadWindowOpen`: an upload under a known group's name from an uploader the site does not mark trusted is not
  // taken by itself while the episode is under 14 days old or not aired yet (fakes are posted then). Words proposed and accepted by
  // a chat on the owner's R456 (2026-11-14), listed in the weekend report for him to correct (src/live/answer-verdict.mjs serves them).
  trusted_upload_expected: {
    label: 'New upload held back',
    summary: 'A release under a known group\'s name came from an uploader the site does not mark as trusted, and the episode is less than 14 days old, so AutoGrab does not take it by itself yet.',
    steps: [
      'Nothing to do: AutoGrab checks again and takes the group\'s trusted release when it appears.',
      'After 14 days the held release can be taken if nothing better is found.',
      'To take it now, start it yourself from the search modal.'
    ]
  },
  // A copy with few sharers set aside because others had 6 or more (pick.js's seeder floor, `floorKeepsCurated`).
  below_seeder_floor: {
    label: 'Few people sharing it',
    summary: 'Only a few people were sharing this release, so better-shared releases were tried first.',
    steps: [
      'The search modal lists it; you can still start it and wait for peers.'
    ]
  },
  // The walk held back a weaker release while a stronger one could not be checked yet (verifiedSelection.js v17,
  // `stronger_release_pending`): nothing was downloaded, and the next poll tries the stronger release again.
  stronger_release_pending: {
    label: 'Waiting on a better release',
    summary: 'A better release could not be checked yet, so AutoGrab did not take a weaker one.',
    steps: [
      'AutoGrab tries it again on the next check.',
      'Or start a release yourself from the search modal.'
    ]
  },
  // Size never refuses a release (pick.js / verifiedSelection.js `sizeOrdersOnly`, 2026-10-31): it only orders them, so no walk
  // or pick ends for size any more. These four codes stay for events recorded before, and their copy says what actually
  // stopped the grab, which was never the size itself: the releases left could not be proven, or one was still being checked.
  over_size_band: {
    label: 'No release could be confirmed',
    summary: 'No release left could be confirmed as this episode, so nothing was downloaded.',
    steps: [
      'AutoGrab downloads a release only once its name or files confirm the episode, and the ones left could not be checked.',
      'Start one yourself from the search modal.'
    ]
  },
  // Through verified-selection-v12, a release that was tried and not proven unusable (its metadata timed out, or its files
  // were not yet proven) made the walk wait for the next poll.
  size_band_held: {
    label: 'Waiting on a release to confirm',
    summary: 'A release was tried but could not be confirmed yet, so nothing was downloaded.',
    steps: [
      'AutoGrab tries again on the next check.',
      'Or start a release yourself from the search modal.'
    ]
  },
  // A release the walk can never attempt (an NZB, or a torrent without a usable hash) kept the walk waiting.
  size_band_held_unchecked: {
    label: 'Release cannot be checked',
    summary: 'The matching release can’t be checked before downloading and the others failed, so nothing was downloaded.',
    steps: [
      'Its details or its file list could not be read. AutoGrab tries again on the next check.',
      'Or start it yourself from the search modal.'
    ]
  },
  // The walk's releases all failed their delivery check, and the ones left could not stand in.
  size_band_exhausted: {
    label: 'No usable release left',
    summary: 'Every release AutoGrab tried failed its checks and the rest could not be confirmed, so nothing was downloaded.',
    steps: [
      'A release fails when it can’t be fetched, nobody is sharing it, it isn’t confirmed as this episode, or it is unsafe. A raw or non-English release is not taken while English releases exist.',
      'Start one yourself from the search modal.'
    ]
  },
  // The walk's only acceptable releases are private-tracker torrents (privateTrackerOnlyOutcome
  // in verifiedSelection.js). Never downloaded; the grab keeps `privatelyAvailable` (hosts only)
  // and the hover names the tracker.
  private_tracker_only: {
    label: 'Only on a private tracker',
    summary: 'The only release is on a private tracker, which AutoGrab never downloads from.',
    steps: [
      'AutoGrab keeps checking; a public release is taken as soon as one appears.',
      'If you are a member of that tracker, you can download it there yourself.'
    ]
  },
  // Verified delivery stopped because nyaa could not confirm the chosen torrent still exists
  // (see nyaaExistence.js). Nothing was downloaded; the next poll retries.
  nyaa_existence_unconfirmed: {
    label: 'Waiting to confirm the release on Nyaa',
    summary: 'Nyaa could not be reached to confirm the best release still exists, so nothing was downloaded yet.',
    steps: [
      'Deleted uploads can be harmful, so AutoGrab waits for Nyaa. It tries again on the next check.',
      'If Nyaa is down for a while, open the search modal and start a release yourself.'
    ]
  },
  // A nyaa search failed after its retries with backoff (nyaaRetry.js), so the pool was missing
  // nyaa's answer and nothing was picked from the rest (the release index's Nyaa health check).
  // Transient: the next poll searches again.
  nyaa_unavailable: {
    label: 'Nyaa unavailable, retrying next check',
    summary: 'Nyaa did not answer, so AutoGrab picked nothing rather than choose from an incomplete list.',
    steps: [
      'AutoGrab searches again on the next check.',
      'If Nyaa is down for a while, open the search modal and start a release yourself.'
    ]
  },
  // The index server could not pick for this episode right now (POST /rank refused or out of reach). AutoGrab has no search
  // of its own (owner 2026-11-03: "Finder only in the API"), so it picked nothing. Transient: the next poll asks again.
  index_unavailable: {
    label: 'Release list unavailable, retrying next check',
    summary: "Shiru's release list could not be reached, so AutoGrab picked nothing this time.",
    steps: [
      'AutoGrab asks again on the next check.',
      'If it stays unavailable, open the search modal later and start a release yourself.'
    ]
  },
  // The server picked a Usenet copy it does not name in a way the app can download (port audit 8 N1). Never swapped for a torrent;
  // transient: the next check asks again.
  usenet_unnamed: {
    label: 'Usenet copy not ready, retrying next check',
    summary: 'Shiru picked a Usenet copy it could not hand over yet, so AutoGrab took nothing this time.',
    steps: [
      'AutoGrab asks again on the next check.',
      'Or open the search modal and start a release yourself.'
    ]
  },
  // The only copy Shiru could pick is on Usenet and this viewer cannot download Usenet (off, or no download client): port audit 9 G1.
  // AutoGrab asked for the best torrent instead and there was none. Transient: the next check asks again.
  usenet_not_ready: {
    label: 'Only on Usenet, which is not set up',
    summary: 'The only release Shiru could pick is a Usenet copy, and Usenet downloads are not set up here, so nothing was downloaded.',
    steps: [
      'Set up Usenet in Settings → Seasonal to let AutoGrab take Usenet copies.',
      'Otherwise AutoGrab checks again for a torrent on the next check.'
    ]
  },
  // The only copy Shiru could pick is an ameNZB post and this viewer has no ameNZB key (port audit 9 G3; owner 2026-11-03: users
  // bring their own NZB keys). Transient: the next check asks again.
  usenet_key_missing: {
    label: 'Usenet copy needs your key',
    summary: 'The only release Shiru could pick is on a Usenet site that needs your own key, and none is set, so nothing was downloaded.',
    steps: [
      'Add your key for that site in Settings → Seasonal to let AutoGrab take it.',
      'Otherwise AutoGrab checks again for a torrent on the next check.'
    ]
  },
  // The index server answered but was too busy to pick (POST /rank 429 / 504, port audit 8 N6): not an outage. Transient too.
  index_busy: {
    label: 'Release list busy, retrying next check',
    summary: "Shiru's release list was busy, so AutoGrab picked nothing this time.",
    steps: [
      'AutoGrab asks again on the next check.',
      'Or open the search modal in a moment and start a release yourself.'
    ]
  },
  // The server's precomputed pick measured 0 seeders when the app checked its trackers just before downloading
  // (servedPreflight.js, the session's live seeder check, R57). Nothing was taken; the
  // next check asks again.
  release_no_seeders: {
    label: 'Waiting for seeders',
    summary: 'The best release has no seeders right now, so nothing was downloaded yet.',
    steps: [
      'AutoGrab checks again on the next check.',
      'To start it anyway, pick it in the search modal and wait for a peer.'
    ]
  },
  // AutoGrab gets its releases from the built-in Shiru source alone (owner 2026-11-03: "Finder only in the API"). With that source
  // turned off in Settings → Extensions it picks nothing and asks the server nothing (owner 2026-11-04 15:45); the next check after
  // it is turned back on picks as usual.
  needs_shiru_source: {
    label: 'Needs the Shiru source',
    summary: 'AutoGrab finds releases through the Shiru source, which is turned off.',
    steps: [
      'Turn the Shiru source back on in Settings → Extensions to let AutoGrab download episodes.',
      'Or pick a release yourself in the search modal.'
    ]
  },
  // A Usenet pick whose source nyaa torrent was deleted, and nothing else in the pool could
  // stand in for it (see screenNzbDelivery in verifiedSelection.js). Nothing was queued.
  nyaa_deleted: {
    label: 'Release was deleted on Nyaa',
    summary: 'Nyaa deleted the best release and nothing else could replace it, so nothing was downloaded.',
    steps: [
      'Deleted uploads can be harmful, so AutoGrab never takes one, not even from Usenet.',
      'A new upload of this episode is picked up on a later check.',
      'Open the search modal to look for another release yourself.'
    ]
  },
  // A Usenet pick whose listing does not prove the episode (`listingRefusal` in pick.js), and nothing else in the pool could
  // stand in for it (see screenNzbDelivery in verifiedSelection.js). Nothing was queued.
  unread_delivery_unverified: {
    label: 'Usenet release not confirmed',
    summary: 'The best release is on Usenet, and neither its name nor its file list confirms it is this episode.',
    steps: [
      'AutoGrab keeps checking for a release it can confirm.',
      'If you know it is right, start it from the Usenet tab in the search modal.'
    ]
  },
  raw_disc: {
    label: 'Only full disc images',
    summary: 'The matches were whole-disc images, not playable episodes.',
    steps: [
      'The search modal lists them if you want the disc image.',
      'Otherwise wait for an episode release; AutoGrab never takes a disc image.'
    ]
  },
  missing_anidb_eid: {
    label: 'Episode not listed yet',
    summary: 'Anime Tosho could not be searched because this episode has no ID there yet.',
    steps: [
      'AutoGrab searched Nyaa by title instead.',
      'Retry later, once the episode is listed.',
      'If Nyaa also failed, add the name releases use under Other names in Fix the search → Edit details.'
    ]
  },
  no_match: {
    label: 'No matching release',
    summary: 'Releases were found, but none matched this show and episode.',
    steps: [
      'Check the Possibly inaccurate tab in the search modal.',
      'Open debug to see why releases were turned down.',
      'If names look unrelated, add the right name under Other names in Fix the search → Edit details.',
      'If most were the wrong group or untrusted, loosen Preferred Groups or Untrusted Downloads.',
      'If most were the wrong episode, check your progress or set Episode numbering in Fix the search → Edit details.'
    ]
  },
  foreign_only: {
    label: 'Only non-English / RAW',
    summary: 'Every release is raw or in another language, and none passed AutoGrab’s checks.',
    steps: [
      'They are in the Other language tab of the search modal.',
      'If that tab is empty, check Possibly inaccurate.',
      'Start one yourself if a non-English release is fine.',
      'Or wait for an English release, or teach another title in Fix the search.'
    ]
  },
  derivative_work: {
    label: 'Only fan re-dubs',
    summary: 'Every release under this name is a fan re-dub or abridged series, which AutoGrab never downloads.',
    steps: [
      'They are in the Possibly inaccurate tab if you want one.',
      'A bundle with the real episodes and a re-dub is there too.',
      'If this show is the abridged series, its AniList title must say so.'
    ]
  },
  parse_failed: {
    label: 'Release names unreadable',
    summary: 'The group or episode could not be read from the release names.',
    steps: [
      'Open debug to see the release names.',
      'If releases use another name for the show, add it under Other names in Fix the search → Edit details, then retry.',
      'Unusual pack or movie names may need a pick from the search modal.'
    ]
  },
  already_local: {
    label: 'Already on disk',
    summary: 'This episode is already on disk.',
    steps: [
      'Play it from Continue Watching or the poster.',
      'If the file is wrong, delete it and retry.'
    ]
  },
  enqueue_failed: {
    label: 'Download failed to start',
    summary: 'A release was found, but its download did not start.',
    steps: [
      'Open debug for the cause.',
      'If the app just started, wait a moment or restart it.',
      'Retry; if it keeps failing, pick the release in the search modal.'
    ]
  },
  delivery_unverified: {
    label: 'Downloaded file could not be verified',
    summary: 'The download finished, but no file could be confirmed as this episode.',
    steps: [
      'The files were kept, but the episode was not marked ready.',
      'Pick the right file in the episode picker if you can tell.',
      'Or retry to try another release.'
    ]
  },
  // Verified delivery read the file lists of the best releases before downloading anything and
  // none proved to be this episode (see deliveryWalkFailureReason; the walk's own reason, such
  // as delivery_attempt_limit, is in detail.cause). Nothing was downloaded; the next poll retries.
  delivery_unproven: {
    label: 'No release confirmed as this episode',
    summary: 'No release checked had a file confirmed as this episode, so nothing was downloaded.',
    steps: [
      'AutoGrab tries again on the next check.',
      'Or pick a release yourself in the search modal.'
    ]
  },
  // An episode that comes only split into parts (verifiedSelection.js, episodeParts.js `PART_ONLY_EPISODE_REASON`). Owner R464
  // (2026-11-14): listed as "download manually, not supported". The same label and sentence as the app's reasons.js
  // (p5-5-7-app-reason-part-only; sentence accepted under R456, review-342); no steps beyond R464's words.
  part_only_episode: {
    label: 'Download manually (not supported)',
    summary: 'This episode only comes split into several parts, which Shiru does not handle.',
    steps: []
  },
  // Downloads were found but their files were never read (verifiedSelection.js `FILES_NOT_READ_REASON`). Owner p8-8-23 (21 Nov 19:42:
  // "figure something out for the sentence"): the words a chat proposed (R456), in his wording rules (no technical words, "download").
  files_not_read: {
    label: 'Downloads found, not checked yet',
    summary: 'Downloads exist for this episode, but what is inside them has not been read yet, so none could be checked as this episode.',
    steps: [
      'AutoGrab checks again once they have been read.',
      'Or pick a download yourself in the search modal.'
    ]
  },
  // Written by the status bridge (statusBridge.js `deadSwarmVerdict`): a staged release moved no bytes for DEAD_SWARM_MS. Plain
  // words on the poster (owner 2026-11-06: "dead swarm is too technical"); the code stays `dead_swarm`.
  dead_swarm: {
    label: 'Stuck: no one sharing it',
    summary: 'The download got nothing for 5 minutes because no one was sharing the release AutoGrab picked.',
    steps: [
      'AutoGrab tries another release on its own, up to three times.',
      'Or pick a release yourself in the search modal.'
    ]
  },
  // servedDelivery.js: the release's chosen files include a file type that can harm the computer.
  unsafe_torrent: {
    label: 'Unsafe files in release',
    summary: 'The release AutoGrab would take contains files that could harm your computer, so it was not downloaded.',
    steps: [
      'AutoGrab keeps looking for a safe release.',
      'Or pick another release in the search modal.'
    ]
  },
  // client.js: an adult entry while the app's adult setting hides adult content.
  adult_blocked: {
    label: 'Adult content is off',
    summary: 'This show is adult content, which your settings hide, so AutoGrab skipped it.',
    steps: [
      'Change Adult Content in Settings → Interface if you want AutoGrab to download it.'
    ]
  },
  paused: {
    label: 'Paused',
    summary: 'This AutoGrab download is paused in Downloads.',
    steps: [
      'Open Downloads and resume the torrent.',
      'Or Retry grab if you want a fresh download.'
    ]
  },
  unknown: {
    label: 'Grab issue',
    summary: 'AutoGrab could not finish this episode.',
    steps: [
      'Open debug to see what the search found.',
      'Retry, or adjust Fix the search or Preferred Groups.'
    ]
  }
}

/** @type {Record<string, ReasonInfo>} */
const OUTCOMES = {
  no_result: REASONS.no_result,
  filtered: REASONS.no_match,
  foreign_only: REASONS.foreign_only,
  enqueue_failed: REASONS.enqueue_failed,
  already_local: REASONS.already_local,
  enqueued: {
    label: 'Queued',
    summary: 'Found a release and queued it.',
    steps: []
  },
  matched: {
    label: 'Matched',
    summary: 'Found an acceptable release.',
    steps: []
  }
}

/** @type {Record<string, ReasonInfo>} */
const ENQUEUE_CAUSES = {
  missing_candidate: {
    label: 'Nothing to download',
    summary: 'The download started without a release.',
    steps: ['Retry. If it keeps happening, open debug and report it.']
  },
  missing_torrent_id: {
    label: 'No download link',
    summary: 'The release had no download link.',
    steps: [
      'Retry later — the listing may be incomplete.',
      'Or pick a release in the search modal.'
    ]
  },
  webtorrent_unavailable: {
    label: 'Downloader not ready',
    summary: 'Shiru’s downloader has not started yet.',
    steps: [
      'Wait a few seconds after startup and retry.',
      'Or restart the app.'
    ]
  },
  stage_timeout: {
    label: 'Torrent did not appear',
    summary: 'The torrent never showed up in Downloads.',
    steps: [
      'Retry the grab.',
      'Check your connection.',
      'Or start the same release from the search modal.'
    ]
  },
  stage_exception: {
    label: 'Download error',
    summary: 'Adding the torrent failed.',
    steps: [
      'Open debug for the error.',
      'Restart the app and Retry.',
      'If it keeps failing, use the search modal.'
    ]
  }
}

/**
 * @param {string} [code]
 * @returns {ReasonInfo}
 */
export function reasonInfo (code) {
  if (!code) return REASONS.unknown
  return REASONS[code] || {
    label: String(code).replace(/_/g, ' '),
    summary: `AutoGrab stopped with code “${code}”.`,
    steps: REASONS.unknown.steps
  }
}

/**
 * @param {string} [code]
 * @returns {string}
 */
export function reasonLabel (code) {
  return reasonInfo(code).label
}

/**
 * @param {string} [outcome]
 * @returns {ReasonInfo}
 */
export function outcomeInfo (outcome) {
  if (!outcome) return REASONS.unknown
  return OUTCOMES[outcome] || {
    label: String(outcome).replace(/_/g, ' '),
    summary: `Sweep outcome: ${outcome}`,
    steps: []
  }
}

/**
 * @param {string} [cause]
 * @returns {ReasonInfo}
 */
export function enqueueCauseInfo (cause) {
  if (!cause) return REASONS.enqueue_failed
  return ENQUEUE_CAUSES[cause] || {
    label: String(cause).replace(/_/g, ' '),
    summary: `Enqueue failed (${cause}).`,
    steps: REASONS.enqueue_failed.steps
  }
}

/**
 * The grab-event reason for a verified-delivery walk that ended without a release.
 * A walk that ends at `over_size_band` downloaded nothing, so the `delivery_unverified` copy
 * ("The torrent completed…") would be false. The walk's own `sizeBandHold` decides which
 * account is true: held by an in-band attempt not proven unusable (`size_band_held`, walks
 * through verified-selection-v12; from v13 a failed attempt's hold expires), held
 * only by an in-band row the walk cannot attempt (`size_band_held_unchecked`), or not held
 * at all — the in-band releases were proven unusable and the picker refused the larger rows
 * (`size_band_exhausted`). A walk nyaa could not vouch for (`existence_unconfirmed`) is
 * `nyaa_existence_unconfirmed`. Every other failed walk read only torrent file lists and
 * downloaded nothing either, so it is `delivery_unproven` (its walk reason, such as
 * `delivery_attempt_limit`, stays in the event's `detail.cause`); `delivery_unverified` is left
 * to a torrent that really completed (statusBridge.js).
 * @param {string | null | undefined} walkReason `selectVerifiedRelease(...).reason`
 * @param {'attempt' | 'undeliverable' | null | undefined} [sizeBandHold] `selectVerifiedRelease(...).sizeBandHold`
 * A walk that held a weaker release back for a stronger unsettled one is `stronger_release_pending` (v17).
 * @returns {'size_band_held' | 'size_band_held_unchecked' | 'size_band_exhausted' | 'nyaa_existence_unconfirmed' | 'stronger_release_pending' | 'delivery_unproven'}
 */
export function deliveryWalkFailureReason (walkReason, sizeBandHold = null) {
  if (walkReason === 'existence_unconfirmed') return 'nyaa_existence_unconfirmed'
  if (walkReason === 'stronger_release_pending') return 'stronger_release_pending'
  if (walkReason === 'part_only_episode') return 'part_only_episode'
  if (walkReason === 'files_not_read') return 'files_not_read'
  if (walkReason !== 'over_size_band') return 'delivery_unproven'
  if (sizeBandHold === 'attempt') return 'size_band_held'
  if (sizeBandHold === 'undeliverable') return 'size_band_held_unchecked'
  return 'size_band_exhausted'
}

/**
 * Best explanation for a grab ledger event (poster hover / toasts).
 * @param {import('./types.js').GrabEvent | null | undefined} ev
 * @returns {ReasonInfo & { code?: string, detailMessage?: string }}
 */
export function eventReasonInfo (ev) {
  if (!ev) return { ...REASONS.unknown }
  const code = ev.reason || (ev.status === 'failed' ? 'enqueue_failed' : 'unknown')
  const base = reasonInfo(code)
  const cause = ev.detail?.cause ? enqueueCauseInfo(ev.detail.cause) : null
  // A private-tracker-only refusal names the tracker host(s) it kept: "Only available on a private tracker (bakabt.me)."
  const detailMessage = ev.detail?.message || (code === 'private_tracker_only' ? privatelyAvailableText(ev.privatelyAvailable) : '')
  return {
    ...base,
    label: cause && code === 'enqueue_failed' ? cause.label : base.label,
    summary: cause && code === 'enqueue_failed' ? cause.summary : base.summary,
    steps: cause && code === 'enqueue_failed' && cause.steps.length ? cause.steps : base.steps,
    code,
    detailMessage,
    outageMessage: sourceOutageText(ev.sourceOutages)
  }
}

/**
 * The sources a check could not reach, for the poster and AutoGrab's log: "SeaDex (seadex_http_503) and Anime Tosho (timed out)
 * did not answer this check; their releases were not considered." Each counted as no rows; none held the pick back.
 * @param {Array<{ host?: string, error?: string, timedOut?: boolean }> | undefined} outages
 */
export function sourceOutageText (outages) {
  const list = (Array.isArray(outages) ? outages : []).filter((o) => o?.host)
  if (!list.length) return ''
  const named = list.map((o) => `${hostLabel(String(o.host))} (${o.timedOut ? 'timed out' : String(o.error || 'failed').slice(0, 80)})`)
  const joined = named.length === 1 ? named[0] : `${named.slice(0, -1).join(', ')} and ${named.at(-1)}`
  return `${joined} did not answer this check; ${list.length === 1 ? 'its' : 'their'} releases were not considered.`
}

/**
 * Format a skipReasons tally map for debug UI.
 * @param {Record<string, number>} [reasons]
 * @returns {string}
 */
export function formatReasonTally (reasons = {}) {
  return Object.entries(reasons)
    .sort((a, b) => b[1] - a[1])
    .map(([r, n]) => `${reasonLabel(r)} ×${n}`)
    .join(' · ')
}

/**
 * Human-readable story of how a release was chosen from the Preferred Groups ladder.
 * @param {object} t Debug target from grabDebugLog
 * @returns {string[]}
 */
export function formatMatchStory (t) {
  /** @type {string[]} */
  const lines = []
  const pick = t?.pick
  const winner = pick?.winner
  const groups = (pick?.preferredGroups || t?.preferredGroups || []).filter(Boolean)

  if (winner) {
    const resLabel = !winner.resolution || winner.resolution === 'any'
      ? 'any resolution'
      : `${winner.resolution}p`
    lines.push(
      `Accepted [${winner.releaseGroup}] for season episode ${winner.matchedEpisode} at ${resLabel}.`
    )
    if (
      Number.isFinite(winner.parsedEpisode) &&
      Number.isFinite(winner.matchedEpisode) &&
      Number(winner.parsedEpisode) !== Number(winner.matchedEpisode)
    ) {
      lines.push(
        `Release title numbered episode ${winner.parsedEpisode}; mapped onto season episode ${winner.matchedEpisode}.`
      )
    }
  } else if (t?.pickedTitle) {
    lines.push(`Picked [${t.pickedGroup || '?'}] ${t.pickedTitle}`)
  }

  if (groups.length) {
    lines.push(`Preferred Groups: ${groups.join(', ')} (equal preference).`)
  }

  if (winner && groups.length) {
    const winSlot = winner.preferredSlot || winner.releaseGroup
    const inPreferred = groups.some((g) => String(g).toLowerCase() === String(winSlot).toLowerCase())
    if (inPreferred) {
      lines.push(`[${winner.releaseGroup}] is in your Preferred Groups.`)
    } else {
      lines.push(
        `[${winner.releaseGroup}] was not in Preferred Groups — picked after preferred groups had no acceptable release.`
      )
    }
  }

  const hint = (t?.queries || []).find((q) => q.role === 'group_hint' || q.groupHint)
  if (hint) {
    const name = hint.groupHint || 'that group'
    lines.push(
      `Note: query “${hint.q}” only biases Nyaa toward ${name}; matching still walks the full Preferred Groups list on all merged hits.`
    )
    if (hint.count === 0) {
      lines.push(`That group-hint query returned 0 hits — the winner came from the broader title searches.`)
    }
  }

  if (t?.targetEpisode != null && t?.absoluteEpisode != null && Number(t.absoluteEpisode) !== Number(t.targetEpisode)) {
    lines.push(
      `Episode mapping: season ep ${t.targetEpisode}, absolute ep ${t.absoluteEpisode}` +
      (t.episodeNumbering ? ` (${t.episodeNumbering})` : '') +
      '.'
    )
  }

  return lines
}

/**
 * Build ordered “what we tried / how to fix” steps for a debug target row.
 * @param {object} t Debug target from grabDebugLog
 * @returns {{ happened: string[], fix: string[], matchStory: string[] }}
 */
export function debugTargetGuide (t) {
  /** @type {string[]} */
  const happened = []
  const queries = t?.queries || []
  if (queries.length) {
    const hits = queries.reduce((n, q) => n + (Number(q.count) || 0), 0)
    happened.push(
      `Step 1 — Search: ${queries.length} Nyaa quer${queries.length === 1 ? 'y' : 'ies'} → ${hits} raw hit${hits === 1 ? '' : 's'} (merged to ${t.itemCount ?? 0} unique).`
    )
    for (const q of queries.slice(0, 4)) {
      const phase = q.phase && q.phase !== 'primary' ? ` [${q.phase}]` : ''
      const role = q.label ? ` — ${q.label}` : ''
      happened.push(
        `Query “${q.q}”${phase}${role} → ${q.ok ? `${q.count} hit${q.count === 1 ? '' : 's'}` : (q.error || 'request failed')}`
      )
    }
  } else {
    happened.push('No Nyaa queries were recorded for this target.')
  }
  const outages = sourceOutageText(t?.sourceOutages)
  if (outages) happened.push(`Sources down: ${outages}`)

  if (t?.probe?.inferred) {
    const inf = t.probe.inferred
    happened.push(
      `Prior-episode probe inferred stem “${inf.stem}”` +
      (inf.group ? `, group ${inf.group}` : '') +
      `, numbering ${inf.episodeNumbering}` +
      (inf.episodeOffset != null ? ` (offset ${inf.episodeOffset})` : '') +
      (t.probeRecovered ? ' — retry matched.' : '.')
    )
  } else if (t?.probe && t.probe.ok === false && t.probe.reason) {
    happened.push(`Prior-episode probe skipped (${t.probe.reason}).`)
  }

  const matchStory = formatMatchStory(t)
  if (matchStory.length) {
    happened.push('Step 2 — Match (Preferred Groups ladder):')
    for (const line of matchStory) happened.push(line)
  }

  const tally = t?.skipReasons || {}
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1])
  if (top.length && !matchStory.length) {
    happened.push('Filter rejects: ' + top.map(([r, n]) => `${reasonLabel(r)} ×${n}`).join(', '))
  }

  if (t?.outcome === 'enqueue_failed' || t?.enqueue?.ok === false) {
    const cause = enqueueCauseInfo(t.enqueue?.cause)
    happened.push(`Step 3 — Download: matched a release but enqueue failed: ${cause.summary}`)
    if (t.enqueue?.message) happened.push(t.enqueue.message)
  } else if (t?.outcome === 'enqueued' || t?.outcome === 'already_local') {
    happened.push(
      t.outcome === 'already_local'
        ? 'Step 3 — Download: file already local; marked ready.'
        : 'Step 3 — Download: staged into Shiru torrents.'
    )
  } else if (t?.outcome === 'no_result' || t?.outcome === 'filtered' || t?.outcome === 'foreign_only') {
    const code = resolveGuideCode(t)
    if (REASONS[t?.reason]) {
      happened.push(reasonInfo(t.reason).summary)
    } else if (typeof t?.reason === 'string' && t.reason && !REASONS[code]) {
      happened.push(t.reason)
    } else {
      happened.push(reasonInfo(code).summary)
    }
  }

  const code = resolveGuideCode(t)
  const info = t?.enqueue?.cause && (t.outcome === 'enqueue_failed' || t?.enqueue?.ok === false)
    ? enqueueCauseInfo(t.enqueue.cause)
    : reasonInfo(code)

  return {
    happened,
    fix: info.steps?.length ? info.steps : REASONS.unknown.steps,
    matchStory
  }
}

/**
 * @param {Record<string, number>} tally
 * @returns {string | null}
 */
function dominantReasonCode (tally) {
  const top = Object.entries(tally || {}).sort((a, b) => b[1] - a[1])[0]
  return top?.[0] || null
}

/**
 * @param {object} t
 * @returns {string}
 */
function resolveGuideCode (t) {
  if (t?.outcome === 'enqueue_failed') return 'enqueue_failed'
  if (t?.outcome === 'no_result') return 'no_result'
  if (t?.outcome === 'foreign_only') return 'foreign_only'
  if (t?.outcome === 'filtered') {
    return dominantReasonCode(t.skipReasons) || (REASONS[t.reason] ? t.reason : 'no_match')
  }
  if (REASONS[t?.reason]) return t.reason
  return dominantReasonCode(t?.skipReasons) || 'unknown'
}
