const fs = require("fs/promises");
const path = require("path");
const express = require("express");
const config = require("../config");
const { getPublicBundle } = require("../cms/bundle");
const { wrap } = require("../middleware/auth");

const router = express.Router();
const indexFile = path.join(config.frontendDist, "index.html");
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const absolute = (url) => (url.startsWith("/") ? config.siteUrl + url : url);

function head(page, bundle) {
  const { seo } = page;
  const title = seo.title || bundle.settings.siteName;
  const description = seo.description || "";
  const meta = (attr, name, value) => (value ? `<meta ${attr}="${name}" content="${escapeHtml(value)}" />` : "");
  return [
    `<title>${escapeHtml(title)}</title>`,
    bundle.settings.favicon ? `<link rel="icon" href="${escapeHtml(bundle.settings.favicon.url)}" />` : "",
    `<link rel="canonical" href="${escapeHtml(config.siteUrl + page.path)}" />`,
    meta("name", "description", description),
    meta("name", "keywords", seo.keywords),
    seo.noindex ? meta("name", "robots", "noindex") : "",
    meta("property", "og:type", "website"),
    meta("property", "og:url", config.siteUrl + page.path),
    meta("property", "og:title", seo.ogTitle || title),
    meta("property", "og:description", seo.ogDescription || description),
    seo.ogImage ? meta("property", "og:image", absolute(seo.ogImage.url)) : "",
    meta("name", "twitter:card", seo.ogImage ? "summary_large_image" : "summary"),
  ].filter(Boolean).join("\n    ");
}

// The built page with its current title, sharing tags and content already inside,
// so search engines and link previews see them and the page appears at once.
async function renderPage(page, bundle) {
  const html = await fs.readFile(indexFile, "utf8");
  const data = JSON.stringify(bundle).replace(/</g, "\\u003c");
  return html
    .replace(/<!-- cms:head -->[\s\S]*?<!-- \/cms:head -->/, () => head(page, bundle))
    .replace("</body>", () => `<script type="application/json" id="cms-content">${data}</script>\n  </body>`);
}

router.get("/robots.txt", (req, res) => {
  res.type("text/plain").send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
});

router.get("/sitemap.xml", wrap(async (req, res) => {
  const { pages } = await getPublicBundle();
  const urls = Object.values(pages).filter((p) => !p.seo.noindex).map((p) => `  <url><loc>${escapeHtml(config.siteUrl + p.path)}</loc></url>`);
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
}));

router.use("/assets", express.static(path.join(config.frontendDist, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
router.use(express.static(config.frontendDist, { index: false }));

router.get("*", wrap(async (req, res) => {
  res.set("Cache-Control", "no-cache");
  if (/^\/admin(\/|$)/.test(req.path)) {
    res.set("X-Robots-Tag", "noindex");
    return res.type("html").send(await fs.readFile(indexFile, "utf8"));
  }
  const bundle = await getPublicBundle();
  const pages = Object.values(bundle.pages);
  res.type("html").send(await renderPage(pages.find((p) => p.path === req.path) || bundle.pages.home, bundle));
}));

module.exports = router;
