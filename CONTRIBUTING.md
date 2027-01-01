# Contributing

Thanks for taking a look. This repository is the **personal edition** of Trustworthy Nav: one page, three-state visibility (public / password / private), self-hosted, zero dependencies.

## Scope

In scope:

- Making the single-page flow better: rendering, search, import/export, CLI ergonomics, tests.
- Security and privacy of the personal edition (passphrase gate, private link stripping, static export safety).

Out of scope (hosted paid editions, please do not send PRs for these):

- Accounts, members, roles, billing, subscriptions
- White label, sub-pages, custom fields, watermarked CSV export
- Admin console, report handling, content sampling, AI visibility tracking

## Development

```bash
node --version   # >= 20
npm test         # node --test, 11 cases
npm run seed && npm start   # http://127.0.0.1:8787/
```

Conventions:

- No third-party dependencies. Node.js standard library only (`node:test` for tests).
- Keep the data model a plain JSON file (`data/pages.json`).
- Chinese and English READMEs stay in sync; user-visible strings are Chinese (matching the product language).
- Add or update a test for every behaviour change. Tests use a temporary `TRUSTNAV_DATA` directory, never the repo's `data/`.

## Privacy rules for demo data

- Only public official sites, public services and well-known vendor homepages.
- Competitor lists and internal lists must use `example.com` placeholders and default to `private`.
- Never commit real customer data, passphrases, tokens or URLs of private dashboards.

## Pull requests

- One topic per PR, with a short "why" in the description.
- Run `npm test` locally before opening the PR; CI runs Node 20 and 22.
- Update `CHANGELOG.md` under an "Unreleased" or next-version heading when you change behaviour.
