# material-apps.github.io

Static site for the Material Apps organization, published at
<https://material-apps.github.io/>.

The site has five content pages plus a 404. The header links to Apps and About.
The footer links to Privacy. There is no executable JavaScript, no cookies, no
analytics, and no third-party runtime requests.

`build.mjs` uses Node built-ins only: no framework, no package manager, no npm
dependencies.

## Pages

- `/` — organization intro and a Material Notes teaser.
- `/apps/` — Material Notes only, with release details when a download exists,
  plus Source and Privacy links.
- `/about/` — the project, contact channels, and financial support links.
- `/privacy/` — the organization privacy hub: shared rules, website policy,
  app policy links, contact, and changes.
- `/privacy/material-notes/` — the Material Notes app policy.
- `/404.html` — not found.

## Build and preview

Requirements: Node 24 and Python 3 (Python is only needed for the preview
server).

```sh
node build.mjs
node scripts/check.mjs
python3 -m http.server -d dist 8123
```

Then open <http://localhost:8123/>. The build writes `index.html`,
`apps/index.html`, `about/index.html`, `privacy/index.html`,
`privacy/material-notes/index.html`, `404.html`, `styles.css`, the copied
assets, `sitemap.xml`, `robots.txt`, and `.nojekyll`. The sitemap lists the five
indexable pages. `scripts/check.mjs` verifies the six pages, internal links,
metadata, the apps page contents, the privacy links, the absence of executable
scripts, the sitemap, and the output size.

## Data

`content/site.json` holds `name`, `baseUrl`, `description`, and `orgUrl`.

`content/apps.json` holds one entry per released app. Material Notes uses
`slug`, `name`, `status: "released"`, `repo`, `tagline`, `android`, `icon`,
`sourceUrl`, `releasesUrl`, `privacyUrl`, and `pinnedRelease`.

The home teaser needs only `slug`, `name`, `tagline`, and `icon`. The apps page
maps over released apps and adds release metadata when a download is available,
plus Source and the per-app privacy link.

`pinnedRelease` needs `tag`, `publishedAt`, `assetName`, `size`, and `sha256`.
It is used when GitHub cannot be reached, or when the latest release has no APK
asset, and only if the pinned APK still exists.

## Release refresh and fallback

Every build asks GitHub for the latest release of each released app. It prefers
a `-latest.apk` asset, then `app-release.apk`, then the first `.apk`. The APK is
downloaded so its real byte length and SHA-256 are shown on the apps page.

The download always points at the exact tagged asset:
`https://github.com/<repo>/releases/download/<tag>/<asset>`. It never uses
`/releases/latest/`, so the file cannot drift from the size and checksum shown.

If the API or download fails or times out, the build prints a warning and uses
`pinnedRelease` when that exact APK is still downloadable. If neither the latest
release nor the pinned asset is available, the apps page shows
`Android 8.0+ · No release available right now.` with a link to the releases
page, and omits the download button and SHA-256 details. Update the pin whenever
a release should survive a GitHub outage with its current data.

Set `GITHUB_TOKEN` to raise API rate limits. The deploy workflow passes it
automatically.

## Deploy

`.github/workflows/deploy.yml` runs on every push to `main`, daily at 05:17
UTC, and on manual dispatch. It runs `node build.mjs`, then
`node scripts/check.mjs`, and deploys `dist/` through the official GitHub Pages
actions. In the repository settings, set Pages source to **GitHub Actions**.

## Font

`src/static/assets/fonts/roboto-flex-latin.woff2` is a subset of Roboto Flex
with the `opsz` and `wght` axes kept. The license is in
`src/static/assets/fonts/OFL.txt`.

## License

GPL-3.0. See `LICENSE`.
