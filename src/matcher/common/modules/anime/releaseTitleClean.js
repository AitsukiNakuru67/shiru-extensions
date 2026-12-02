/**
 * Display-only cleanup for release / Anitomy file names.
 */

/** Bracket body that looks like an ISO language / locale tag (ENG, POR-BR, SPA-LA). */
const LANG_CODE = '[A-Za-z]{2,3}(?:-[A-Za-z]{2,3})?'

/**
 * Strip Erai-style dumps of stacked language brackets:
 * `… - 03 [ENG][POR-BR][SPA-LA][SPA]…` → `… - 03`
 * Leaves single tags alone ([ASW], [BD], [TV]) and non-lang brackets ([1080p], [HEVC]).
 * @param {string} title
 * @returns {string}
 */
export function stripLanguageCodeBrackets (title) {
  const s = String(title || '')
  if (!s) return ''
  return s
    .replace(new RegExp(`(?:\\s*\\[(?:${LANG_CODE})\\]){2,}`, 'g'), '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}
