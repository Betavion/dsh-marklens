# Contributing

Work in an isolated checkout with Node 22.13+ or 24, npm and tar. Run `npm ci --ignore-scripts` and `npm run check`. Commit the rebuilt client.js with source changes. Use `npm pack --ignore-scripts --json > .cache/pack-report.json` after creating `.cache`, then `node scripts/verify-pack.js .cache/pack-report.json`.

Keep shape math independent of React and DSH. Put new host-specific calls behind a capability check, add failure tests, preserve localization pairs, and document any IndexedDB migration. Do not add install scripts, external image services, remote fonts or automatic sending. Include relevant acceptance IDs, test results and any remaining manual checks in a change request. Use synthetic examples only. Do not include private images, profiles or credentials.

## Publishing a release

Before a stable release, run the live checks in docs/VERIFICATION.md with consent, record the exact DSH version, and review package contents and license. Only a pushed version tag can publish. Ordinary CI and manual runs of **Release MarkLens** only verify and pack. Do not create the GitHub Release by hand.

1. On `main`, update the changelog and version-specific docs. Set a new, unused version with `npm version 0.1.0-beta.4 --no-git-tag-version` (example). Commit both manifests and any rebuilt client with the release changes.
2. Push `main`, check CI, then tag that commit. For example:

   ```sh
   tag="v$(node -p 'require("./package.json").version')"
   node scripts/release.js "$tag"
   git tag -a "$tag" -m "MarkLens $tag"
   git push origin "$tag"
   ```

3. Check [Actions](https://github.com/Betavion/dsh-marklens/actions/workflows/release.yml), npm and the release assets. `vX.Y.Z` publishes to `latest`; `vX.Y.Z-alpha.N`, `-beta.N` and `-rc.N` use their corresponding non-stable channels and create GitHub prereleases. Keep versions increasing within each channel. Never move a published tag. If npm has succeeded but the GitHub Release failed, rerun only the failed job, not the publish job.

The npm trusted publisher must match `Betavion/dsh-marklens`, workflow `release.yml` and GitHub environment `npm` (tags `v*` only). The isolated publish job uses GitHub OIDC, not an npm secret. Build and test jobs have no publish credentials. Changing the repository, workflow file name or environment requires updating the trust relationship. Treat permission to push version tags as release authority.
