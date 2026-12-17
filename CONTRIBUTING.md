# Contributing

Work in an isolated checkout with Node 22.13+ or 24, npm and tar. Run `npm ci --ignore-scripts` and `npm run check`. Commit the rebuilt client.js with source changes. Use `npm pack --ignore-scripts --json > .cache/pack-report.json` after creating `.cache`, then `node scripts/verify-pack.js .cache/pack-report.json`.

Keep shape math independent of React and DSH. Put new host-specific calls behind a capability check, add failure tests, preserve localization pairs, and document any IndexedDB migration. Do not add install scripts, external image services, remote fonts or automatic sending. Include relevant acceptance IDs, test results and any remaining manual checks in a change request. Use synthetic examples only. Do not include private images, profiles or credentials.

Before a stable release, run the live checks in docs/VERIFICATION.md with consent, record the exact DSH version, and review package contents and license. CI checks the package but cannot publish it. A maintainer chooses the repository, package account, version and publication separately.
