import { esc, formatBytes } from "../components.mjs";

function appRow(app, release) {
  const meta = release
    ? `      <p class="meta">
        <a href="${esc(release.htmlUrl)}">${esc(release.tag)}</a>
        <span aria-hidden="true">·</span>
        <span>${esc(formatBytes(release.size))}</span>
        <span aria-hidden="true">·</span>
        <span>${esc(app.android)}</span>
      </p>`
    : `      <p class="meta">
        <span>${esc(app.android)}</span>
        <span aria-hidden="true">·</span>
        <span>No release available right now.</span>
        <a href="${esc(app.releasesUrl)}" rel="noopener">Releases on GitHub</a>
      </p>`;

  const downloadAction = release
    ? `      <a class="button" href="${esc(release.downloadUrl)}">Download APK</a>\n`
    : "";
  const checksum = release
    ? `      <details class="checksum">
        <summary>SHA-256</summary>
        <code>${esc(release.sha256)}</code>
      </details>\n`
    : "";
  const privacyAction = app.privacyUrl
    ? `      <a class="text-link" href="${esc(app.privacyUrl)}">Privacy</a>\n`
    : "";

  return `  <li class="app-row">
    <img class="app-icon" src="${esc(app.icon)}" alt="" width="56" height="56">
    <div class="app-body">
      <h2>${esc(app.name)}</h2>
      <p class="tagline">${esc(app.tagline)}</p>
${meta}
${checksum}    </div>
    <div class="app-actions">
${downloadAction}      <a class="text-link" href="${esc(app.sourceUrl)}" rel="noopener">Source</a>
${privacyAction}    </div>
  </li>`;
}

export function appsPage(ctx) {
  const { apps, releases } = ctx;
  const released = apps.filter((app) => app.status === "released");
  const rows = released.map((app) => appRow(app, releases[app.slug])).join("\n");

  const body = `<section class="page-head">
  <h1>Apps</h1>
</section>

<ul class="apps">
${rows}
</ul>`;

  return {
    path: "/apps/",
    file: "apps/index.html",
    title: "Apps — Material Apps",
    description: "Material Notes: offline notes for Android, with no permissions and no tracking.",
    body
  };
}
