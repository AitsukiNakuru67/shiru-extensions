import { defaultSortEngine } from './grab/sortEngine.js'

/** @typedef {import('./types.js').SeasonalSettings} SeasonalSettings */

/** @type {SeasonalSettings} */
export const DEFAULT_SEASONAL = {
  enabled: false,
  homeMode: 'seasonal',
  scheduleView: 'week',
  listStatuses: ['CURRENT', 'REPEATING'],
  groups: ['SubsPlease', 'Erai-raws', 'ASW', 'New-raws'],
  /**
   * How `groups` is read.
   *
   * `equivalent` stays the default: the list is a membership set, order means nothing, and a
   * non-listed group is demoted by ranking rather than refused. Switching to `ladder` is a real
   * change of contract — the list becomes a priority order *and* a hard gate for unattended
   * grabs — so it is opt-in.
   *
   * In both modes the group a show was last played in is a gate for unattended grabs, not a
   * preference (`groupLadderAt`): while it is absent the episode waits, a hand grab opens the
   * search modal, and an automatic one reaches the pending-decisions banner 24 hours after the
   * episode aired. AutoGrab never silently takes another group; only the ladder may widen.
   *
   * @type {'equivalent' | 'ladder'}
   */
  groupPriority: 'equivalent',
  /**
   * Minutes an episode must age past its AniList broadcast time before the next ladder rung
   * becomes admissible. 180 = the three hours asked for: rung 1 alone at broadcast, rungs
   * 1–2 at +3h, 1–3 at +6h, and so on until the ladder is fully open.
   *
   * Measured from broadcast rather than from the sweep, so a user who opens the app a day
   * late does not get every rung at once and lose the lock entirely.
   */
  groupLadderStepMins: 180,
  /** Fansub groups AutoGrab never accepts (unless a per-show preferredGroup overrides). */
  blacklistGroups: [],
  /** Sort trusted Nyaa uploads ahead of untrusted (search + AutoGrab preference). Not a hard filter. */
  trustedFirst: true,
  /**
   * When true, every automatic download (AutoGrab of an airing or a finished show) ranks
   * untrusted torrents with trusted ones (`untrustedDownloads: 'allow'`). Off,
   * `untrustedDownloads` decides: unset or 'last' takes an untrusted torrent only after every
   * trusted release (as the oversized tier is taken after the in-band one), 'never' refuses
   * them. Per-show `allowUntrusted` overrides either (`untrustedPolicy` in grab/filters.js).
   * Downloads the user starts by hand (context menu, library, search modal) may always take
   * untrusted rows.
   */
  allowUntrustedDownloads: false,
  /** Accept Nyaa remake-flagged torrents (often re-encodes / lossy). */
  allowRemake: true,
  /** Per-host cascade timeout (ms) for torrent search / AutoGrab. */
  hostTimeoutMs: 5000,
  /**
   * Base URL of the episode-title service (the release index's `episode-titles` route, `episodeTitleSources.js`): MyAnimeList's
   * episode titles, which prove a file names the wanted episode where ani.zip has none. Empty = off. Read fail-open
   * (`episodeTitleClient.js`): a slow or failing service adds no titles and holds nothing up.
   */
  episodeTitleSource: '',
  resolution: '1080',
  /**
   * Download size to prefer when committing without the search modal, by per-episode band.
   *
   * Default `standard` steers away from huge remuxes / BD boxes while still taking a
   * full-quality encode. Band ceilings are megabytes calibrated for ~24-minute TV episodes
   * (tiny under 300 MB, mini under 500 MB, standard 1500 MB or below; `variety.js`
   * `megabytes`, AutoGrab's units since 2026-10-31) and scale with AniList `duration` (a
   * 110-minute movie's "standard" is ~6,900 MB, not 1500 MB) — otherwise every movie encode
   * lands in `huge` and the preference finds nothing. The setting stores only the band's name,
   * so the ceilings reach every install with no migration: whoever kept the default (or chose
   * `standard`) gets 1500 MB, and whoever chose another band, or no preference, keeps that
   * choice. A pack is judged by the bytes the streamed delivery downloads (the
   * episode's selected files plus every non-video file, which always downloads) when streamed
   * download is on; otherwise by its whole size per episode.
   * Applies to automatic AutoGrab *and* context-menu / library download actions
   * (user-initiated picks may be untrusted, but still should not land a huge file by
   * default). Empty `''` means no preference. In the modal a person can see the sizes
   * and choose.
   *
   * An order, never a refusal (pick.js `sizeOrdersOnly`, 2026-10-31): among releases of the same
   * standing (SeaDex, the pinned group, a known group) and health, those at or under it are tried
   * first, then unknown sizes, then bigger ones, least overshoot first. A bigger release of higher
   * standing still comes before a smaller no-name one. Bands are in megabytes, standard inclusive
   * (`variety.js`). An NZB is ordered the same way, by the files it would download (the selected
   * episode files, read from the NZB, plus their PAR2 sets). There is deliberately no
   * separate on/off setting for that fallback: a new key here would change the canonical
   * benchmark settings and their digest. The picker's `oversizeFallback` call option covers
   * the places (discovery probes, historical replays) that need the strict refusal.
   *
   * @type {'' | 'tiny' | 'mini' | 'standard' | 'huge'}
   */
  autoGrabSize: 'standard',
  /**
   * Editable torrent sort engine (simple reorder or advanced weights).
   * @type {import('./types.js').SortEngineSettings}
   */
  /**
   * Derived, never hand-written.
   *
   * These values used to be copied out by hand and had drifted: the object listed the
   * unscaled factor templates (seadexBest 200, codec 40) while `weightsFromSimpleOrder`
   * scales every factor by its position in the order, so the engine actually ran 180 and 24.
   * The advanced-settings form falls back to this object, so it displayed numbers the
   * ranking was not using — and any future change to the factor order would have silently
   * widened the gap again.
   *
   * Calling the engine's own constructor makes the two agree by construction. Safe: this
   * module imports nothing else, and `sortEngine.js` does not import defaults, so there is
   * no cycle.
   *
   * @type {import('./types.js').SortEngineSettings}
   */
  sortEngine: defaultSortEngine(),
  pollIntervalSec: 300,
  quietHours: null,
  autoGrab: true,
  /** How many missing aired episodes to queue per show per sweep (1 = progress+1 only). */
  backfillMax: 1,
  /** Continue Watching: recent (on-disk then last watch) | behind | title | watched */
  catchUpSort: 'recent',
  /** Optional AutoGrab download folder; falls back to settings.torrentPathNew */
  downloadPath: '',
  /** Queue Shiru notifications when a grab becomes ready */
  grabNotify: true,
  /**
   * Usenet / NZB archives (optional). When enabled, Newznab peers compete with torrents.
   * @type {{
   *   enabled: boolean,
   *   preferDelivery: 'auto' | 'torrent' | 'usenet',
   *   client: 'sabnzbd' | 'nzbget',
   *   clientUrl: string,
   *   clientApiKey: string,
   *   clientUsername?: string,
   *   category: string,
   *   amenzbApiKey: string,
   *   aninzb: boolean
   * }}
   */
  usenet: {
    // Off by default. NZB rows must not compete with torrents under stock AutoGrab —
    // turning Usenet on is an explicit choice once a client or NNTP provider is set up.
    enabled: false,
    preferDelivery: 'auto',
    client: 'sabnzbd',
    clientUrl: 'http://127.0.0.1:8080',
    clientApiKey: '',
    clientUsername: '',
    category: '',
    // Sent to ameNZB only (grab/usenetIndexers.js), which also caps a day's use: the app counts its own and stops first.
    amenzbApiKey: '',
    // aniNZB is retired (it no longer answers, 2026-10-31): never asked, whatever this says. Kept so saved settings still read.
    aninzb: false,
    /**
     * The user's own Newznab indexers (grab/usenetIndexers.js `userIndexers`): `{ preset?, name, baseUrl, apiKey, apiPerDay,
     * nzbPerDay, enabled }`. Each key goes to its own https base only; each indexer's daily use is counted and stopped below its caps.
     */
    indexers: [],
    /**
     * NNTP account for the built-in downloader.
     *
     * Separate from the indexers above, and easy to conflate: ameNZB and aniNZB tell us
     * *where* an article lives, a provider is what actually serves the bytes. With no
     * provider the built-in path cannot run at all and NZBs fall through to SABnzbd /
     * NZBGet, which is why every failure message names both routes.
     */
    provider: {
      host: '',
      port: 563,
      tls: true,
      user: '',
      pass: '',
      connections: 8
    }
  },
  perShow: {}
}
