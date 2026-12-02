/**
 * Search-path debug logging.
 *
 * One copy because there were two, byte for byte, in `modalJudge.js` and `torrentSearch.js`
 * — the kind of duplication that survives precisely because it is too small to notice and
 * then drifts when one side gains a field the other does not.
 */
import Debug from 'debug'

const debug = Debug('ui:seasonal:search')

/**
 * electron-log stringifies extra args as "[object Object]" in the terminal, which turns a
 * skip tally or a reject sample — the whole reason for logging here — into noise. Encoding
 * objects before they reach it keeps them readable.
 *
 * @param {string} stage
 * @param {...any} args
 */
export function nyaaLog (stage, ...args) {
  const encoded = args.map((a) => {
    if (a == null || typeof a !== 'object') return a
    try {
      return JSON.stringify(a, null, 2)
    } catch {
      return String(a)
    }
  })
  console.log(`[Nyaa] ${stage}`, ...encoded)
  debug(`${stage}`, ...args)
}
