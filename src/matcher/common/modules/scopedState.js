/**
 * Per-caller module state, for the strict benchmark's in-process concurrency only.
 *
 * A few shared grab modules keep process-lifetime caches (SeaDex responses, the parsed
 * anime-relations graph, curated `.torrent` sizes). The app runs one AutoGrab sweep per
 * process and keeps them process-wide, exactly as before: it never installs a provider, so
 * `scopedState(key, create, fallback)` always returns the module's own `fallback` object.
 *
 * The strict benchmark (`scripts/strict-show-context.mjs`) runs several shows at once in one
 * Node process. It installs a provider that returns the current show's own state map (from an
 * AsyncLocalStorage context), so each show gets its own copy of every such cache, created on
 * first use. The provider throws when no show is current: a lookup outside a show is a bug,
 * never a silent fallback to shared state.
 *
 * Plain JS with no Node imports: the renderer bundles this module.
 */

/** @type {null | ((key: string) => Map<string, any>)} */
let provider = null

/**
 * Benchmark only: route every `scopedState` lookup through `resolve(key)`, which returns the
 * current scope's state map (or throws). Pass null to remove it (tests).
 * @param {null | ((key: string) => Map<string, any>)} resolve
 */
export function installScopedStateProvider (resolve) {
  if (resolve != null && typeof resolve !== 'function') throw new Error('scoped_state_provider_invalid')
  provider = resolve
}

/** True when a provider is installed (the strict benchmark process). */
export function scopedStateInstalled () {
  return provider != null
}

/**
 * The state object a module should use for `key`: the module's own `fallback` without a
 * provider (the app, every test that does not opt in), else the current scope's object for
 * `key`, created with `create()` the first time that scope asks.
 * @template T
 * @param {string} key
 * @param {() => T} create
 * @param {T} fallback
 * @returns {T}
 */
export function scopedState (key, create, fallback) {
  if (!provider) return fallback
  const scope = provider(key)
  if (!(scope instanceof Map)) throw new Error(`scoped_state_scope_invalid:${key}`)
  let state = scope.get(key)
  if (state === undefined) {
    state = create()
    scope.set(key, state)
  }
  return state
}
