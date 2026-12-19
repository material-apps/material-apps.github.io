export function privacyHubPage(ctx) {
  const body = `<section class="page-head">
  <h1>Privacy</h1>
</section>

<article class="prose">
  <p class="page-meta">Effective December 8, 2026</p>
  <p>No accounts, no analytics, no advertising, no cookies, no tracking. The apps are offline by default.</p>
  <p>Each app has its own policy. This page covers the shared rules and this website.</p>

  <h2>Apps</h2>
  <a class="feature" href="/privacy/material-notes/">
    <img class="feature-icon" src="/assets/icons/app-notes.svg" alt="" width="48" height="48">
    <span class="feature-body">
      <span class="feature-name">Material Notes</span>
      <span class="feature-tagline">Offline notes. No permissions, no tracking.</span>
    </span>
    <span class="feature-arrow">Read policy →</span>
  </a>
  <p>Material Reader will get its own policy before release.</p>

  <h2>This website</h2>
  <p>The site is static HTML generated when it is built and served by GitHub Pages. It has no executable JavaScript, no cookies, and no analytics. Fonts, styles, and images come from this domain.</p>
  <p>GitHub Pages may log requests such as IP address and user agent under the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub Privacy Statement</a>. Links to X, Discord, Buy Me a Coffee, GitHub, and email open only when you follow them, and those services have their own policies.</p>

  <h2>Contact</h2>
  <p>Questions about privacy: <a href="mailto:potata@tuta.io">potata@tuta.io</a>, or the other channels on the <a href="/about/">About page</a>.</p>

  <h2>Changes</h2>
  <p>This page is dated December 8, 2026. Each app policy has its own date. Material changes update the relevant date.</p>
</article>`;

  return {
    path: "/privacy/",
    file: "privacy/index.html",
    title: "Privacy — Material Apps",
    description: "Material Apps privacy: no accounts, no analytics, no cookies, and a separate policy for each app.",
    body
  };
}

export function materialNotesPrivacyPage(ctx) {
  const body = `<section class="page-head">
  <h1>Material Notes privacy</h1>
</section>

<article class="prose">
  <p class="page-meta">Effective December 20, 2026</p>
  <p>This policy covers the Material Notes Android app (package <code>com.materialapps.notes</code>). It does not cover this website; see the <a href="/privacy/">Material Apps privacy page</a>.</p>

  <h2>Data collected</h2>
  <p>None. Material Notes does not collect, transmit, or sell personal data. It has no accounts and no analytics.</p>

  <h2>Permissions</h2>
  <p>Material Notes requests no Android permissions, including no internet access.</p>

  <h2>Storage</h2>
  <p>Notes and attached photos are stored in the app's private storage on your device. Android backup is off by default. Deleted notes and their photos stay in the app's Bin on your device until the auto-delete period you choose (off, or 7, 14, 30, or 60 days) or you empty the Bin. Uninstalling the app removes only its private data, not files you exported.</p>
  <p>Export and import use the system file picker, and files you export are written where you choose and are not uploaded anywhere. Export is manual; optional Auto backup is off by default and, when enabled, writes the same ZIP to a file you choose once a day when you open the app. Exported files are unencrypted ZIP archives containing your notes, labels, and attached photos, so anyone who can access an exported file can read it. Keep exported files safe. The app cannot remove or control copies once exported.</p>

  <h2>Network and third parties</h2>
  <p>The app itself makes no network requests and shares no data with third parties. Links you tap in the app, such as to this policy, GitHub, support, email, or social, open in your browser or another external app and are handled under their own policies. If you download the APK from GitHub, GitHub handles that request under its own policy.</p>

  <h2>Contact</h2>
  <p>Questions about this policy: <a href="mailto:potata@tuta.io">potata@tuta.io</a>, or the other channels on the <a href="/about/">About page</a>.</p>

  <h2>Changes</h2>
  <p>This policy is dated. Material changes will update the date above and be noted in the app's release notes.</p>
</article>`;

  return {
    path: "/privacy/material-notes/",
    file: "privacy/material-notes/index.html",
    title: "Material Notes privacy — Material Apps",
    description: "Material Notes collects no data, requests no permissions, and stores notes locally on your device.",
    body
  };
}
