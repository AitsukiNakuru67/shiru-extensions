// Compatibility module, no shipped list. The per-show alias table is gone (identity-one-matcher E1): AniList's own titles and
// the release's own name decide identity. The shared gate harness (.local/audit-2026-10-10/lib/target.mjs) still imports
// `shouldSearchUntagged` statically from this path for every code root it builds; without the file the gate fails to link.
// Nothing in the app imports it. Delete it once that harness import is dynamic.

/** No title searches untagged by a shipped per-show rule. @param {number} _anilistId */
export function shouldSearchUntagged (_anilistId) {
  return false
}
