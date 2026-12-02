/**
 * Which file-proof levers inspection applies. The app and the probe apply every one; the strict report replays a row recorded
 * under an older benchmark profile with that profile's set (seasonal-benchmark-report.mjs, per row), so a lever added later never
 * re-decides an attempt the record made without it.
 *   extraFileProof (profile v80): an extra's own episode title in its franchise's package (candidateInspection.js
 *     `episodeTitledFile`), and a film's place after its kind word (`filmPlaceDropped`) in the own-subtitle readings.
 *   catalogPackSearch (profile v82): a package Anime Tosho files under another work still has its lone named file searched
 *     (`loneNamedFile`).
 *   identityFixes (profile v83): the picker's and the listing verifier's identity fixes (resolve.js, benchmarkVerifier.js,
 *     aliasOwnership.js): a later part's numbers within its season (`seasonPartPriorEpisodes`), an own title then another own
 *     title's closing words (`ownTitleWithOwnSubtitle`), an own title's `&` word joined, a part in roman numerals, a film no
 *     numbered special, a numbered film's line naming no film of its own read as the film's index.
 *   kindWordNoName (profile v95): an own title that is only a kind word (`Specials`, `OVA 2`, `The Movie`; episodeMapping.js
 *     `namesOnlyAKind`) is no name of the work: not in the picker's title gate (resolve.js), not in the name checks of the
 *     parent's file proofs (benchmarkVerifier.js `parentSlotFileIndex`, `parentPackKindTier`).
 */
const ALL = Object.freeze({ extraFileProof: true, catalogPackSearch: true, identityFixes: true, kindWordNoName: true })
let era = ALL

/** @param {{ extraFileProof?: boolean, catalogPackSearch?: boolean, identityFixes?: boolean, kindWordNoName?: boolean } | null} next null restores every lever. */
export function setInspectionEra (next) {
  era = next ? Object.freeze({ ...ALL, ...next }) : ALL
}

export const inspectionEra = () => era
