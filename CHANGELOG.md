# Changelog

All notable changes to the Trustworthy Nav personal edition are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [SemVer](https://semver.org/).

## [0.2.0] - 2027-01-01

### Added

- `src/edit.js` and CLI commands `trustnav add-link`, `trustnav import <bookmarks.html>`, `trustnav rename-section`, `trustnav visibility`, `trustnav remove-link`, `trustnav clean`.
- Bookmark import for Netscape `bookmarks.html`: entity decoding, URL normalisation, dedupe against existing entries, skips `javascript:` and `place:` entries.
- Static export: `trustnav build [--out dist] [--base /repo/]` writes the index, `p/<slug>/index.html`, `.nojekyll`, `robots.txt` and `sitemap.xml`. Password and private pages are never written.
- Unlock rate limit: five wrong passphrases lock a page for 60 seconds (`429` + `Retry-After`); a correct passphrase during the lock is also rejected. `resetUnlockState()` exported for tests.
- `.github/workflows/pages.yml` publishing the demo to GitHub Pages, plus an English README, CHANGELOG and issue templates.
- Test suite grew to 11 `node:test` cases (visibility, password gate, rate limit, editing, delete/clean, bookmark import, static export).
- `trustnav --version`, English README and issue templates; scope notes in the feature-request template.

### Changed

- `renderIndex` / `renderGate` accept a `base` prefix so exported pages work under a sub-path.
- README rewritten with badges, a command reference and an explicit personal-vs-team feature table.

### Fixed

- `npm test` uses `node --test` (auto discovery) instead of `node --test test/`, which failed on Node 22 with `MODULE_NOT_FOUND`.

## [0.1.0] - 2027-01-01

### Added

- Personal edition of Trustworthy Nav: one industry hub page with three-state visibility (`public` / `password` / `private`), link-level `private` placeholders, JSON file storage (`data/pages.json`), scrypt passphrase hashing, HTTP server (`/p/:slug/`, `POST /p/:slug/unlock`, `/api/p/:slug`, `/healthz`).
- Inline-styled public page: stats row, section chips, client-side search, `打开 ↗` cards, compliance footer (no ranking implied, takedown mailbox, no AI recommendation promises).
- Ningbo foreign-trade demo data (`seeds/demo.js`, 31 public links, 4 private placeholders, one password page with a members-only section, one private page).
- CLI: `serve`, `seed`, `list`, `export`, `--help`.
- GitHub Actions test workflow for Node 20 and 22.
