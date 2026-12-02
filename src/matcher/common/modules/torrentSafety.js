/**
 * Always-on torrent content safety: reject torrents that include executables / scripts.
 */

/** Extensions Shiru will never download (case-insensitive, no dot). */
export const DANGEROUS_TORRENT_EXTENSIONS = Object.freeze([
  // Windows executables / installers / drivers
  'exe', 'msi', 'msp', 'mst', 'msu', 'com', 'scr', 'pif', 'cpl', 'msc',
  'dll', 'sys', 'vxd', 'drv', 'ocx', 'ax', 'msix', 'appx', 'cab', 'gadget',
  // Scripts / automation / scheduled tasks
  'bat', 'cmd', 'ps1', 'vbs', 'vbe', 'jse', 'wsf', 'wsh', 'ws', 'vb',
  'hta', 'inf', 'reg', 'rgs', 'scf', 'job',
  // Shortcuts / internet shortcuts / help
  'lnk', 'url', 'chm',
  // macOS packages / Automator
  'dmg', 'pkg', 'app', 'action', 'command', 'workflow',
  // Linux / JVM / mobile packages
  'deb', 'rpm', 'jar', 'apk',
  // Shell / interpreters
  'sh', 'bash', 'zsh', 'csh', 'fish',
  'py', 'rb', 'pl', 'phar', 'cgi',
  // Web shells / script pages (should never appear in anime releases)
  'js', 'html', 'htm', 'asp', 'aspx', 'php', 'jsp',
  // Disk images that can hide bootable malware (ISO excluded — used for BD remuxes)
  'img', 'vhd', 'vhdx'
])

const EXT_SET = new Set(DANGEROUS_TORRENT_EXTENSIONS)

// What the file store removes from a file's name before writing it (filename-reserved-regex 3.0.0, used by fs-chunk-store 5.0.1).
// The two slashes are path separators here and are split on first.
const DROPPED_ON_WRITE = /[<>:"|?*\u0000-\u001F]/g

// Names Windows opens as a device, not a file, whatever follows a dot (`aux.ass`, `CON.mkv`).
const DEVICE_NAME = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³]|conin\$|conout\$)$/i

/**
 * The parts a torrent file's path comes to once the path library has joined them and the file store has
 * made its own path of them:
 * - an empty part and `.` vanish and `..` takes the part before it away (so separators at the end are
 *   ignored, and `evil.exe/x/..` is `evil.exe`);
 * - the LAST part, and only it, loses the characters the store drops. When that leaves nothing (`:`,
 *   `?`, a control character) or `.`, the store writes to the part before it, as it stands, colons and
 *   all; when it leaves `..`, to the part before that.
 * @param {string} fileName
 * @returns {string[]}
 */
function writtenParts (fileName) {
  const joined = []
  for (const part of String(fileName || '').split(/[\x2f\x5c]/)) {
    if (part === '' || part === '.') continue
    if (part === '..') { joined.pop(); continue }
    joined.push(part)
  }
  if (!joined.length) return joined
  const last = joined.pop().replace(DROPPED_ON_WRITE, '')
  if (last === '..') joined.pop()
  else if (last !== '' && last !== '.') joined.push(last)
  return joined
}

/**
 * The name a torrent file ends up under on disk, read from its path the way the file store and
 * Windows read it (security audit 2026-11-11, row 3, its second pass, and the stream names of
 * 2026-11-12):
 * - the path's parts as the store writes them (`writtenParts`): `evil.exe/`, `evil.exe/:` and
 *   `evil.exe/x/..` are the file `evil.exe`;
 * - Windows reads `name:stream` as the file `name`: writing `evil.exe::$DATA` writes `evil.exe`, and
 *   `evil.exe:x` makes an empty `evil.exe` with the bytes hidden in it. The store drops colons from the
 *   last part only, so a path like `evil.exe::$DATA/:` (its last part comes to nothing) is written to
 *   exactly such a name. So of every part only what stands before its first colon is the name;
 * - trailing dots and spaces are dropped, as Windows drops them, and a part that comes to nothing
 *   (a space, `. .`) names nothing.
 * Never the whole path: a path with no name left is the empty string.
 * @param {string} fileName a file's name or path inside a torrent
 * @returns {string}
 */
export function writtenFileName (fileName) {
  const kept = []
  for (const part of writtenParts(fileName)) {
    const colon = part.indexOf(':')
    const name = (colon < 0 ? part : part.slice(0, colon)).replace(/[.\s]+$/u, '')
    if (name) kept.push(name)
  }
  return kept.at(-1) || ''
}

/**
 * Whether the path a torrent file is written to still holds a colon (`writtenParts`). On Windows such
 * a path names a stream inside a file or cannot be made at all, and no release needs one; elsewhere a
 * colon is an ordinary character of a name. The caller knows which system it is on.
 * @param {string} fileName a file's name or path inside a torrent
 */
export function writtenPathHasColon (fileName) {
  return writtenParts(fileName).some((part) => part.includes(':'))
}

/**
 * Whether a written name is one Windows opens as a device (`CON`, `NUL`, `COM1`, `LPT1`, `AUX`,
 * `PRN`, `CONIN$`, `CONOUT$`), with any extension.
 * @param {string} name `writtenFileName(...)`
 */
function isDeviceName (name) {
  return DEVICE_NAME.test(String(name || '').split('.')[0].replace(/\s+$/u, ''))
}

/**
 * Only the final extension decides what the OS does with a file, so only it is judged.
 * Windows drops trailing dots and spaces from a name, which makes `x.exe.` and `x.exe `
 * run as `.exe`; strip them first. An executable extension *inside* a name
 * (`payload.exe.mkv`, `...Targeted.by.a.CPL.Kunoichi...mkv`, `show_site.com.mkv`) opens
 * as its final type; blocking it rejected 258 legitimate video files in the Anime Tosho
 * archive (2026-10-10) while every disguised executable found there (`.mkv.scr`,
 * `.mkv.exe`, `.mkv.lnk`, `.mkv.vbs`) ends in the dangerous extension and stays blocked.
 *
 * The name is judged as it will be written to disk (security audit 2026-11-11, row 3). The
 * download engine's file store drops the characters Windows forbids in a name before it
 * writes (`< > : " | ? *` and control characters; fs-chunk-store with
 * filename-reserved-regex), so `evil.ex:e`, `evil.exe?` and `setup.l:nk` land as
 * `evil.exe` and `setup.lnk`. They are dropped here first, then the trailing dots and spaces.
 * A name Windows opens as a device (`aux.ass`, `CON.mkv`) is refused whatever its extension.
 *
 * @param {string} fileName
 * @returns {boolean}
 */
export function isDangerousTorrentFileName (fileName) {
  const raw = String(fileName || '').trim()
  if (!raw) return false
  const base = writtenFileName(raw).toLowerCase()
  if (isDeviceName(base)) return true
  const dot = base.lastIndexOf('.')
  if (dot < 0 || dot === base.length - 1) return false
  return EXT_SET.has(base.slice(dot + 1))
}

/**
 * @param {Array<string | { name?: string }>} files
 * @returns {string[]} Dangerous file names (basename)
 */
export function findDangerousTorrentFiles (files) {
  const list = Array.isArray(files) ? files : []
  /** @type {string[]} */
  const hits = []
  for (const entry of list) {
    const name = typeof entry === 'string' ? entry : (entry?.name || '')
    if (!isDangerousTorrentFileName(name)) continue
    const base = String(name).split(/[/\\]/).pop() || String(name)
    hits.push(base)
  }
  return hits
}

/**
 * Indexes of the files Shiru never downloads, in the torrent's own file order.
 * @param {Array<string | { path?: string, name?: string }>} files
 * @returns {number[]}
 */
export function dangerousTorrentFileIndexes (files) {
  const list = Array.isArray(files) ? files : []
  return list.flatMap((entry, index) =>
    isDangerousTorrentFileName(typeof entry === 'string' ? entry : (entry?.path || entry?.name || '')) ? [index] : [])
}

/**
 * Toast for a torrent kept with its dangerous files left out (never written to disk).
 * @param {string[]} dangerousNames
 * @param {number} [max=4]
 */
export function formatSkippedDangerousFilesMessage (dangerousNames, max = 4) {
  const names = (dangerousNames || []).filter(Boolean)
  const shown = names.slice(0, max)
  const more = names.length > max ? ` (+${names.length - max} more)` : ''
  return `Skipped unsafe files: ${shown.join(', ')}${more}. Shiru never downloads executables or scripts.`
}

/**
 * Human-readable summary for settings / toasts.
 * @param {string[]} dangerousNames
 * @param {number} [max=4]
 */
export function formatDangerousFilesMessage (dangerousNames, max = 4) {
  const names = (dangerousNames || []).filter(Boolean)
  if (!names.length) return 'Blocked unsafe torrent (dangerous files detected).'
  const shown = names.slice(0, max)
  const more = names.length > max ? ` (+${names.length - max} more)` : ''
  return `Blocked unsafe torrent: contains ${shown.join(', ')}${more}. Shiru never downloads executables or scripts.`
}
