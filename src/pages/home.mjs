export function homePage(ctx) {
  const { site } = ctx;

  const body = `<section class="intro">
  <h1>Building open source, private, Material-themed apps.</h1>
  <p>Material Apps is an independent project. The apps are built with Kotlin and Jetpack Compose, work offline, and ask for as little as possible.</p>
</section>`;

  return {
    path: "/",
    file: "index.html",
    title: "Material Apps — open source, private Android apps",
    description: site.description,
    body,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "Material Apps",
        url: site.baseUrl,
        logo: `${site.baseUrl}/assets/icons/material-apps-512.png`,
        sameAs: [site.orgUrl]
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Material Apps",
        url: `${site.baseUrl}/`,
        description: site.description,
        inLanguage: "en"
      }
    ]
  };
}
