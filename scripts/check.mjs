import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(root, "..", "dist");
const baseUrl = "https://material-apps.github.io";

const errors = [];
const passes = [];

function pass(message) {
  passes.push(message);
}

function fail(message) {
  errors.push(message);
}

function formatBytes(bytes) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function urlToFile(rawUrl, fromFile) {
  const clean = rawUrl.split("#")[0].split("?")[0];
  if (!clean) return null;
  let target;
  if (clean.startsWith("/")) {
    target = path.join(distDir, clean.slice(1));
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith("//")) {
    return null;
  } else {
    target = path.join(path.dirname(path.join(distDir, fromFile)), clean);
  }
  if (clean.endsWith("/")) target = path.join(target, "index.html");
  return path.normalize(target);
}

function internalPath(value) {
  const clean = value.split("#")[0].split("?")[0];
  if (!clean) return null;
  if (clean === baseUrl) return "/";
  if (clean.startsWith(`${baseUrl}/`)) return clean.slice(baseUrl.length);
  if (clean.startsWith("/")) return clean;
  return null;
}

let allFiles;
try {
  allFiles = await walk(distDir);
} catch (error) {
  console.error(`dist/ is missing or unreadable: ${error.message}`);
  process.exit(1);
}

const relativeFiles = new Set(
  allFiles.map((file) => path.relative(distDir, file).split(path.sep).join("/"))
);

const expected = [
  "index.html",
  "apps/index.html",
  "about/index.html",
  "privacy/index.html",
  "privacy/material-notes/index.html",
  "404.html",
  "styles.css",
  "assets/fonts/OFL.txt",
  "assets/fonts/roboto-flex-latin.woff2",
  "assets/icons/app-notes.svg",
  "assets/icons/material-apps-192.png",
  "assets/icons/material-apps-512.png",
  "assets/icons/material-apps-96.png",
  "assets/icons/material-apps.svg",
  "sitemap.xml",
  "robots.txt",
  ".nojekyll"
];

for (const file of expected) {
  if (!relativeFiles.has(file)) fail(`Missing expected file: ${file}`);
}
if (errors.length === 0) pass(`${expected.length} expected files present`);

if (relativeFiles.has("apps.json")) fail("dist/apps.json must not exist");
else pass("No apps.json output");

const jsFiles = [...relativeFiles].filter((file) => file.endsWith(".js"));
if (jsFiles.length > 0) fail(`JavaScript files must not be emitted: ${jsFiles.join(", ")}`);
else pass("No JavaScript files emitted");

const htmlFiles = allFiles.filter((file) => file.endsWith(".html"));
const htmlRelative = htmlFiles
  .map((file) => path.relative(distDir, file).split(path.sep).join("/"))
  .sort();

if (
  htmlRelative.join(",") !==
  "404.html,about/index.html,apps/index.html,index.html,privacy/index.html,privacy/material-notes/index.html"
) {
  fail(
    `Expected only 404.html, about/index.html, apps/index.html, index.html, privacy/index.html, and privacy/material-notes/index.html, found: ${htmlRelative.join(", ") || "none"}`
  );
} else {
  pass("Exactly six HTML pages found");
}

const titles = new Map();
const descriptions = new Map();
const canonicals = new Map();

const textExtensions = new Set([".html", ".css", ".xml", ".txt", ".svg"]);
const forbidden = [
  { label: "undefined", pattern: /\bundefined\b/ },
  { label: "[object Object]", pattern: /\[object Object\]/ },
  { label: "TODO", pattern: /\bTODO\b/ },
  { label: "lorem", pattern: /lorem/i }
];

for (const file of allFiles) {
  const relative = path.relative(distDir, file).split(path.sep).join("/");
  if (!textExtensions.has(path.extname(file))) continue;
  const text = await readFile(file, "utf8");
  for (const marker of forbidden) {
    if (marker.pattern.test(text)) {
      fail(`${relative} contains forbidden text: ${marker.label}`);
    }
  }
}

for (const file of htmlFiles) {
  const relative = path.relative(distDir, file).split(path.sep).join("/");
  const html = await readFile(file, "utf8");

  const title = html.match(/<title>([\s\S]*?)<\/title>/i);
  if (!title || !title[1].trim()) {
    fail(`${relative} has no <title>`);
  } else {
    const value = title[1].trim();
    if (titles.has(value)) fail(`${relative} duplicates the title of ${titles.get(value)}`);
    titles.set(value, relative);
  }

  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  if (!description || !description[1].trim()) {
    fail(`${relative} has no meta description`);
  } else {
    const value = description[1];
    if (descriptions.has(value)) {
      fail(`${relative} duplicates the description of ${descriptions.get(value)}`);
    }
    descriptions.set(value, relative);
  }

  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
  if (!canonical) {
    fail(`${relative} has no canonical URL`);
  } else if (!canonical[1].startsWith(`${baseUrl}/`) && canonical[1] !== baseUrl) {
    fail(`${relative} canonical is not absolute: ${canonical[1]}`);
  } else {
    if (canonicals.has(canonical[1])) {
      fail(`${relative} duplicates the canonical URL of ${canonicals.get(canonical[1])}`);
    }
    canonicals.set(canonical[1], relative);
  }

  const imageTags = html.match(/<img\b[^>]*>/gi) || [];
  for (const tag of imageTags) {
    if (!/\salt\s*=/i.test(tag)) fail(`${relative} has an <img> without alt: ${tag.slice(0, 80)}`);
  }

  const scriptTags = html.match(/<script\b[^>]*>/gi) || [];
  for (const tag of scriptTags) {
    if (!/\stype="application\/ld\+json"/i.test(tag)) {
      fail(`${relative} has an executable script tag: ${tag.slice(0, 80)}`);
    }
  }
  const jsonLdBlocks = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi) || [];
  if (jsonLdBlocks.length !== scriptTags.length) {
    fail(`${relative} has malformed JSON-LD script markup`);
  }
  for (const block of jsonLdBlocks) {
    const payload = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      JSON.parse(payload);
    } catch (error) {
      fail(`${relative} has invalid JSON-LD: ${error.message}`);
    }
  }

  const linkValues = [...html.matchAll(/\s(?:href|src)="([^"]*)"/gi)].map((match) => match[1]);
  for (const value of linkValues) {
    if (!value || value.startsWith("#")) continue;
    if (/^(?:mailto:|tel:|data:)/i.test(value)) continue;

    const pathOnly = internalPath(value);
    if (pathOnly && /^\/(?:contact|support)(?:\/|$)/.test(pathOnly)) {
      fail(`${relative} links to a removed page: ${value}`);
    }
    if (pathOnly === "/apps.json") {
      fail(`${relative} links to apps.json: ${value}`);
    }

    if (/^(?:https?:)?\/\//i.test(value)) continue;
    const target = urlToFile(value, relative);
    if (!target) continue;
    const targetRelative = path.relative(distDir, target).split(path.sep).join("/");
    if (targetRelative.startsWith("..") || path.isAbsolute(targetRelative)) {
      fail(`${relative} links outside dist: ${value}`);
      continue;
    }
    if (!relativeFiles.has(targetRelative)) {
      fail(`${relative} links to a missing internal file: ${value}`);
    }
  }

  if (/(?:href|src)="(?:https?:)?\/\//i.test(html)) {
    const externalSrcTags = html.match(
      /<(?:img|script|iframe|source|video|audio)\b[^>]*\s(?:src|srcset)="(?:https?:)?\/\//gi
    ) || [];
    for (const tag of externalSrcTags) {
      fail(`${relative} loads an external resource: ${tag.slice(0, 100)}`);
    }
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const rel = tag.match(/\srel="([^"]*)"/i);
    const href = tag.match(/\shref="([^"]*)"/i);
    if (!rel || !href) continue;
    const relValue = rel[1].toLowerCase();
    const subresource = /(?:stylesheet|preload|prefetch|icon|apple-touch-icon|manifest)/.test(relValue);
    if (subresource && /^(?:https?:)?\/\//i.test(href[1])) {
      fail(`${relative} loads an external ${relValue}: ${href[1]}`);
    }
  }

  if (html.includes("/releases/latest/")) {
    fail(`${relative} links to /releases/latest/ instead of a tagged release`);
  }

  const downloadLinks = [...html.matchAll(/href="(https:\/\/github\.com\/[^"]+\/releases\/download\/[^"]+)"/gi)];
  for (const match of downloadLinks) {
    const value = match[1];
    if (!/\/releases\/download\/[^/]+\/[^/]+$/.test(value)) {
      fail(`${relative} has a malformed versioned download URL: ${value}`);
    }
  }
}

if (titles.size === htmlFiles.length) pass("Every page has a unique title");
if (descriptions.size === htmlFiles.length) pass("Every page has a unique meta description");
if (canonicals.size === htmlFiles.length) pass("Every page has a unique canonical URL");

const cssFiles = allFiles.filter((file) => file.endsWith(".css"));
for (const file of cssFiles) {
  const relative = path.relative(distDir, file).split(path.sep).join("/");
  const css = await readFile(file, "utf8");
  if (/url\(\s*["']?(?:https?:)?\/\//i.test(css)) fail(`${relative} loads an external resource`);
  if (/@import\s+(?:url\()?["']?(?:https?:)?\/\//i.test(css)) {
    fail(`${relative} imports an external stylesheet`);
  }
  for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    const value = match[1].trim();
    if (/^(?:data:|https?:|\/\/)/i.test(value)) continue;
    if (!value.startsWith("/")) continue;
    const target = urlToFile(value, relative);
    if (!target) continue;
    const targetRelative = path.relative(distDir, target).split(path.sep).join("/");
    if (!relativeFiles.has(targetRelative)) {
      fail(`${relative} references a missing internal file: ${value}`);
    }
  }
}
if (cssFiles.length > 0) pass("No external CSS resources");

const appsPagePath = path.join(distDir, "apps", "index.html");
try {
  const appsHtml = await readFile(appsPagePath, "utf8");
  if (!appsHtml.includes("Material Notes")) {
    fail("apps/index.html does not contain Material Notes");
  }
  if (appsHtml.includes("Material Reader")) {
    fail("apps/index.html must not contain Material Reader");
  }
  if (!appsHtml.includes('href="/privacy/material-notes/"')) {
    fail("apps/index.html does not link to the Material Notes privacy policy");
  }
  if (appsHtml.includes("Material Notes") && !appsHtml.includes("Material Reader")) {
    pass("Apps page lists Material Notes and not Material Reader");
  }
} catch (error) {
  fail(`apps/index.html is unreadable: ${error.message}`);
}

try {
  const privacyHubHtml = await readFile(path.join(distDir, "privacy", "index.html"), "utf8");
  if (!privacyHubHtml.includes('href="/privacy/material-notes/"')) {
    fail("privacy/index.html does not link to the Material Notes privacy policy");
  } else {
    pass("Privacy hub links to the Material Notes policy");
  }
} catch (error) {
  fail(`privacy/index.html is unreadable: ${error.message}`);
}

try {
  const sitemap = await readFile(path.join(distDir, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expectedLocs = [
    `${baseUrl}/`,
    `${baseUrl}/apps/`,
    `${baseUrl}/about/`,
    `${baseUrl}/privacy/`,
    `${baseUrl}/privacy/material-notes/`
  ];
  if (locs.length !== expectedLocs.length || expectedLocs.some((loc, index) => locs[index] !== loc)) {
    fail(`sitemap.xml must contain only ${expectedLocs.join(" and ")} (found: ${locs.join(", ") || "none"})`);
  } else {
    pass("sitemap.xml contains only the home, apps, about, privacy, and Material Notes policy URLs");
  }
} catch (error) {
  fail(`sitemap.xml is unreadable: ${error.message}`);
}

const filesWithSizes = [];
let totalSize = 0;
for (const file of allFiles) {
  const info = await stat(file);
  totalSize += info.size;
  filesWithSizes.push({
    relative: path.relative(distDir, file).split(path.sep).join("/"),
    size: info.size
  });
}
filesWithSizes.sort((a, b) => b.size - a.size);

for (const message of passes) console.log(`ok  ${message}`);
if (errors.length > 0) {
  console.error("");
  for (const message of errors) console.error(`err ${message}`);
  console.error(`\n${errors.length} problem(s) found.`);
  process.exitCode = 1;
} else {
  console.log(`\nAll checks passed.`);
}

console.log(
  `\nTotal transfer size (uncompressed): ${formatBytes(totalSize)} across ${filesWithSizes.length} files`
);
console.log("Largest files:");
for (const item of filesWithSizes.slice(0, 10)) {
  console.log(`  ${formatBytes(item.size).padStart(9)}  ${item.relative}`);
}
