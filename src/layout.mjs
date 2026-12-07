import { esc } from "./components.mjs";

function headerMarkup(site, pagePath) {
  const appsCurrent = pagePath === "/apps/" ? ' aria-current="page"' : "";
  const privacyCurrent = pagePath.startsWith("/privacy/") ? ' aria-current="page"' : "";
  const aboutCurrent = pagePath === "/about/" ? ' aria-current="page"' : "";
  return `<header class="site-header">
  <div class="shell header-inner">
    <a class="brand" href="/">
      <img src="/assets/icons/material-apps.svg" alt="" width="26" height="26">
      <span>${esc(site.name)}</span>
    </a>
    <nav class="site-nav" aria-label="Primary">
      <a href="/apps/"${appsCurrent}>Apps</a>
      <a href="/privacy/"${privacyCurrent}>Privacy</a>
      <a href="/about/"${aboutCurrent}>About</a>
    </nav>
  </div>
</header>`;
}

function footerMarkup() {
  return `<footer class="site-footer">
  <div class="shell footer-inner">
    <p>GPL-3.0 · No cookies, no analytics.</p>
    <p>© 2026 Material Apps</p>
  </div>
</footer>`;
}

export function layout(ctx, page) {
  const { site } = ctx;
  const canonical = `${site.baseUrl}${page.path}`;
  const robots = page.indexable === false ? '  <meta name="robots" content="noindex">\n' : "";
  const ogImage = `${site.baseUrl}${page.ogImage || "/assets/icons/material-apps-512.png"}`;
  const jsonLd = page.jsonLd
    ? (Array.isArray(page.jsonLd) ? page.jsonLd : [page.jsonLd])
        .map(
          (item) =>
            `  <script type="application/ld+json">${JSON.stringify(item).replace(/</g, "\\u003c")}</script>`
        )
        .join("\n")
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}">
  <link rel="canonical" href="${esc(canonical)}">
${robots}  <meta name="theme-color" content="#fcfaff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f0d13" media="(prefers-color-scheme: dark)">
  <meta property="og:site_name" content="${esc(site.name)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(page.title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:alt" content="${esc(site.name)} mark">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(page.title)}">
  <meta name="twitter:description" content="${esc(page.description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">
  <link rel="icon" href="/assets/icons/material-apps.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/icons/material-apps-96.png" sizes="96x96" type="image/png">
  <link rel="apple-touch-icon" href="/assets/icons/material-apps-192.png">
  <link rel="preload" href="/assets/fonts/roboto-flex-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/styles.css">
${jsonLd}
</head>
<body>
${headerMarkup(site, page.path)}
<main class="shell" id="main">
${page.body}
</main>
${footerMarkup()}
</body>
</html>`;
}
