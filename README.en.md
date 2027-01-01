# Trustworthy Nav · Personal Edition (open source)

[中文](README.md) · [CHANGELOG](CHANGELOG.md) · [Live demo](https://apollozhg.github.io/trustworthy-nav/)

[![test](https://github.com/apollozhg/trustworthy-nav/actions/workflows/test.yml/badge.svg)](https://github.com/apollozhg/trustworthy-nav/actions/workflows/test.yml)
[![license MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![node >= 20](https://img.shields.io/badge/node-%3E%3D20-3c873a.svg)](package.json)

One command, one **industry hub page** for yourself: collect the upstream and downstream players, regulators and daily tools of your industry into a single page, with **public / password / private** visibility. Competitor lists and internal notes never show up publicly.

Zero dependencies (Node.js 20+ standard library only), a single JSON data file, self-hosted, MIT licensed.

```bash
npm run seed && npm start
# → http://127.0.0.1:8787/p/demo-public/      (public demo page)
# → http://127.0.0.1:8787/p/demo-password/   (password page, password: demo-2027)
# → http://127.0.0.1:8787/p/demo-private/    (private page, 403)
```

## Live demo

- Static site (GitHub Pages, public page only): <https://apollozhg.github.io/trustworthy-nav/>
- Full version (password page, private page, admin console): <https://www.lesiai.cn/p/demo-public/>

## Why

- **Too many nav sites**: bookmarks, chat messages and spreadsheets are scattered; newcomers keep asking "where do I file customs again?".
- **Some lists must not be public**: competitors, customer follow-ups, pricing ledgers. On a public page these are placeholders only.
- **No SaaS account, no data upload**: the personal edition runs locally; the data is your own `data/pages.json`.

## Three-state visibility

| Page visibility | Behaviour |
|---|---|
| `public` | Rendered normally, indexable; outbound links use `rel="noopener nofollow"` |
| `password` | Password gate first (`scrypt` check + HttpOnly cookie, 5 wrong tries lock for 60s with HTTP 429), `noindex`, not cached |
| `private` | HTTP 403 with a "private page" notice; the index only says "private page, not public" |

| Link visibility | Behaviour |
|---|---|
| `public` / `inherit` | Shown on the public page |
| `private` | Only a placeholder card is rendered: **neither title nor URL is sent to the browser** |

> Private content is stripped both from the public HTML view and from `/api/p/:slug`; the tests assert this.

## Commands

```bash
trustnav seed                     # write demo data (Ningbo foreign-trade hub)
trustnav serve --port 8787        # start the local server
trustnav list                     # list pages, visibility and counts
trustnav export <slug>            # print the public JSON of one page
trustnav build --out dist         # static export of public pages (GitHub Pages ready)
trustnav add-link <slug> --url https://example.org/ --title Name \
    --section partners --note "why it matters" --tags platform,audit --visibility public
trustnav import bookmarks.html --page <slug> --section favorites   # import browser bookmarks
trustnav rename-section <slug> custom_1 "Internal follow-ups"      # rename a section
trustnav visibility <slug> password --password your-passphrase     # change page visibility
trustnav remove-link <slug> --url https://example.org/              # delete one entry (also --id / --index)
trustnav clean <slug>                                              # drop duplicate URLs, keep the first
trustnav --version
trustnav --help
```

Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` / `HOST` | `8787` / `127.0.0.1` | Listen address |
| `TRUSTNAV_DATA` | `./data` | Data directory (`pages.json` lives here) |
| `TRUSTNAV_CONTACT` | `service@lesiai.cn` | Report / takedown mailbox in the footer |

Endpoints:

- `GET /p/:slug/` public page HTML; `POST /p/:slug/unlock` submit the passphrase (rate limited: 5 tries / 60s)
- `GET /api/p/:slug` public JSON (401 for a locked password page, 403 for private)
- `GET /healthz` health check

## Compliance rules (in the UI and in the code)

- **No ranking implied**: entries are listed per section; nothing means partnership, endorsement or recommendation. Link content and availability are maintained by the page owner.
- **Demo data stays safe**: only public official sites, public services and well-known vendor homepages; competitor and internal lists use `example.com` placeholders and default to `private`.
- **Takedown channel**: a report mailbox sits in the footer; verified reports are removed within 3 working days.
- **No AI recommendation promises**: this tool only organises links.

## Editing data

`data/pages.json` is the whole database; edit it directly or use the CLI:

```json
{
  "version": 1,
  "pages": [
    {
      "slug": "my-hub",
      "title": "My industry hub",
      "brand_title": "XX industry hub",
      "theme_color": "#0f7f8c",
      "visibility": "public",
      "sections": [{ "key": "custom_1", "label": "Internal follow-ups" }],
      "links": [
        { "section_key": "partners", "title": "Some platform", "url": "https://example.com/", "note": "why", "tags": ["platform"], "visibility": "public" },
        { "section_key": "custom_1", "title": "Internal ledger", "url": "https://example.com/internal", "note": "private", "visibility": "private" }
      ]
    }
  ]
}
```

A password page needs a `password_hash` field (`trustnav visibility <slug> password --password xxx` creates one):

```bash
node -e "import('./src/store.js').then(m=>console.log(m.hashPassword('your-passphrase')))"
```

## Personal vs. team editions

This repository (MIT) covers one page plus three-state visibility. Everything below is part of the hosted paid editions and is intentionally **not** included:

| Capability | Personal (this repo) | Team / Park editions (hosted) |
|---|---|---|
| Pages / sub-pages | 1 / 0 | 1 / 3 and 1 / 10 |
| Member accounts | none | 5 / 50 |
| White label (logo, title, theme colour, favicon) | edit config by hand | admin UI |
| Custom fields, watermarked CSV export with batch id | none | yes |
| Report handling, sampling review, accounts and billing | none | yes |

Need hosting, team collaboration, white label and export? See [lesiai.cn/nav/hub/](https://www.lesiai.cn/nav/hub/) (CNY 999/yr for teams, CNY 3,000/yr for parks and associations).

## Development

```bash
npm test    # node:test, 11 cases: visibility, password gate, rate limit, editing, delete/clean, bookmark import, static export
```

```
bin/trustnav.js      CLI entry (serve / seed / list / export / build / add-link / import / rename-section / visibility / remove-link / clean / --version)
src/store.js         JSON file store + scrypt passphrase hashing
src/visibility.js    three-state visibility, public view (private content stripped)
src/render.js        page / gate / index rendering (inline styles and search script)
src/server.js        HTTP server (page / unlock / JSON API / healthz / unlock rate limit)
src/build.js         static export (public pages only; password and private pages are never written)
src/edit.js          editing: add link, rename section, change visibility, import bookmarks
seeds/demo.js        Ningbo foreign-trade demo data
test/                visibility, password gate, rate limit, editing and export tests
```

## Roadmap

- [x] Page editing CLI (`add-link` / `rename-section` / `visibility`)
- [x] Bookmark HTML import (dedupe, skips `javascript:` and `place:`)
- [x] Static export (`trustnav build`; the GitHub Pages demo is generated this way)
- [x] Password gate rate limiting (5 wrong tries, 60s lock, 429 + `Retry-After`)
- [x] English README
- [x] Cleanup / dedupe commands (`trustnav clean <slug>`, `trustnav remove-link`)
- [ ] Map bookmark folders to sections (create sections from `<H3>` folders)
- [ ] Optional SQLite backend (JSON is fine below ~500 links)
- [ ] Passphrase attempt audit log (file based; the hosted edition already has it)

## License

Code: MIT (see `LICENSE`). Docs and demo data: CC BY 4.0.
"乐丝" (Lesi) and "可信导航" (Trustworthy Nav) are product names of 北京乐丝科技有限公司. This repository is the personal edition only and contains no server-side code or production configuration of the hosted editions.
