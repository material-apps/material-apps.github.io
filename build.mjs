import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatBytes } from "./src/components.mjs";
import { layout } from "./src/layout.mjs";
import { homePage } from "./src/pages/home.mjs";
import { appsPage } from "./src/pages/apps.mjs";
import { aboutPage } from "./src/pages/about.mjs";
import { privacyHubPage, materialNotesPrivacyPage } from "./src/pages/privacy.mjs";
import { notFoundPage } from "./src/pages/notfound.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(root, "dist");
const staticDir = path.join(root, "src", "static");

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(root, relativePath), "utf8"));
}

function releaseDownloadUrl(app, tag, assetName) {
  // Always link the exact tagged release, never /releases/latest/, so the
  // download can never drift away from the size and SHA-256 shown on the page.
  return `https://github.com/${app.repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(assetName)}`;
}

function identityHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "material-apps-site"
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function assetExists(url) {
  try {
    const response = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": "material-apps-site" },
      signal: AbortSignal.timeout(10_000)
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function resolveRelease(app) {
  try {
    const releaseResponse = await fetch(
      `https://api.github.com/repos/${app.repo}/releases/latest`,
      {
        headers: identityHeaders(),
        signal: AbortSignal.timeout(10_000)
      }
    );
    if (!releaseResponse.ok) {
      throw new Error(`GitHub API returned HTTP ${releaseResponse.status}`);
    }

    const data = await releaseResponse.json();
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apks = assets.filter((asset) => /\.apk$/i.test(asset.name));
    const asset =
      apks.find((item) => item.name.endsWith("-latest.apk")) ||
      apks.find((item) => item.name === "material-notes.apk") ||
      apks.find((item) => item.name === "app-release.apk") ||
      apks[0];
    if (!asset) throw new Error("latest release has no APK asset");

    const downloadResponse = await fetch(asset.browser_download_url, {
      headers: { "User-Agent": "material-apps-site" },
      signal: AbortSignal.timeout(60_000)
    });
    if (!downloadResponse.ok) {
      throw new Error(`APK download returned HTTP ${downloadResponse.status}`);
    }

    const bytes = Buffer.from(await downloadResponse.arrayBuffer());
    const sha256 = createHash("sha256").update(bytes).digest("hex");

    return {
      tag: data.tag_name,
      publishedAt: data.published_at,
      assetName: asset.name,
      size: bytes.byteLength,
      sha256,
      downloadUrl: releaseDownloadUrl(app, data.tag_name, asset.name),
      htmlUrl: data.html_url,
      source: "github"
    };
  } catch (error) {
    const pinned = app.pinnedRelease;
    if (!pinned) {
      console.warn(`[warn] ${app.name}: no release available (${error.message}).`);
      return null;
    }

    const downloadUrl = releaseDownloadUrl(app, pinned.tag, pinned.assetName);
    if (!(await assetExists(downloadUrl))) {
      console.warn(
        `[warn] ${app.name}: no downloadable release. The pinned ${pinned.tag} asset is gone ` +
          `(${error.message}).`
      );
      return null;
    }

    console.warn(
      `[warn] ${app.name}: could not read the latest GitHub release (${error.message}). ` +
        `Using the pinned ${pinned.tag} release.`
    );
    return {
      tag: pinned.tag,
      publishedAt: pinned.publishedAt,
      assetName: pinned.assetName,
      size: pinned.size,
      sha256: pinned.sha256,
      downloadUrl,
      htmlUrl: `https://github.com/${app.repo}/releases/tag/${pinned.tag}`,
      source: "pinned"
    };
  }
}

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[
      character
    ];
  });
}

const site = await readJson("content/site.json");
const catalog = await readJson("content/apps.json");
const apps = catalog.apps;
const releasedApps = apps.filter((app) => app.status === "released");

const releases = {};
for (const app of releasedApps) {
  releases[app.slug] = await resolveRelease(app);
}

const buildDate = new Date();
const ctx = { site, apps, releases, buildDate };

const pages = [
  homePage(ctx),
  appsPage(ctx),
  aboutPage(ctx),
  privacyHubPage(ctx),
  materialNotesPrivacyPage(ctx),
  notFoundPage(ctx)
];

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });

for (const entry of await readdir(staticDir)) {
  await cp(path.join(staticDir, entry), path.join(distDir, entry), { recursive: true });
}

for (const page of pages) {
  const target = path.join(distDir, page.file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, layout(ctx, page));
}

const lastmod = buildDate.toISOString().slice(0, 10);
const sitemapPages = pages.filter((page) => page.sitemap !== false);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPages
  .map(
    (page) =>
      `  <url><loc>${xmlEscape(`${site.baseUrl}${page.path}`)}</loc><lastmod>${lastmod}</lastmod></url>`
  )
  .join("\n")}
</urlset>
`;
await writeFile(path.join(distDir, "sitemap.xml"), sitemap);

await writeFile(
  path.join(distDir, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${site.baseUrl}/sitemap.xml\n`
);

await writeFile(path.join(distDir, ".nojekyll"), "");

console.log(`Built ${pages.length} pages in dist/: ${pages.map((page) => page.file).join(", ")}`);
for (const app of releasedApps) {
  const release = releases[app.slug];
  if (!release) {
    console.log(`  ${app.name}: no downloadable release`);
    continue;
  }
  console.log(
    `  ${app.name}: ${release.tag} · ${formatBytes(release.size)} · ${release.source === "github" ? "downloaded from GitHub" : "pinned fallback"}`
  );
}
