# Release Matcher for Shiru

A torrent & Usenet release-matching extension for [Shiru](https://github.com/RockinChaos/Shiru). It searches across multiple anime sources, filters out wrong episodes, seasons, and spinoffs, and puts the highest-quality, healthiest releases at the top.

---

## Install in Shiru

1. Open **Settings → Extensions** in Shiru.
2. Add this repository:
   ```text
   gh:AitsukiNakuru67/shiru-extensions
   ```
3. Enable **Release Matcher**.

It works out of the box — no extra setup or server required. Shiru will also keep it up to date automatically whenever new improvements are released.

---

## What It Does

- **Accurate episode & season matching** — Handles batch packs, multi-season collections, OVAs, specials, movies, alternate/Japanese titles, and older or obscure catalog titles so you get the right episode on the first try.
- **Quality & health ranking** — Prioritizes curated SeaDex releases, trusted fansub groups, preferred resolution, and active seeders, while neatly separating foreign-language, unseeded, or uncertain matches.
- **Usenet support for rare episodes** — Optionally surfaces Usenet releases alongside torrents when an older episode has no active seeders.
- **External player downloads** — When a rare show only exists as a raw Blu-ray/DVD disc image (`BDMV` / `ISO`), archive, or legacy video format, it is clearly marked with an **External player** badge so you know it can be downloaded and played in an external player like MPV or VLC.
- **Optional instant local search** — Works completely live on your device by default, or you can enable Shiru's optional local index during setup for near-instant episode loading.

---

## Settings

Click the gear icon next to **Release Matcher** in Shiru to customize optional settings:

| Setting | Default | What it does |
| --- | --- | --- |
| **Include Usenet results** | On | Also look for Usenet releases — helpful for older or unseeded episodes. |
| **Use episode ID mappings** | On | Uses AniZip episode mappings to match tricky season numbering and specials more accurately. |
| **ameNZB API key (Optional)** | Empty | Add your personal ameNZB key to include ameNZB in searches. Stays strictly on your device. |
| **Sources list URL** | Built-in default | Web address of the default search sources list. Leave as default unless you maintain your own. |
| **Custom server URL (Optional)** | Empty | Connect to your own pre-built search server (for example `http://127.0.0.1:8787`) for instant cached results. |
| **Extra feed URLs (Optional)** | Empty | Comma-separated extra RSS/Torznab feed URLs to search alongside the default sources. |
