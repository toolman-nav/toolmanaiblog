const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { collectSitemapUrls, normalizeUrl } = require("./submit-indexnow.cjs");
const { siteOrigin } = require("../indexnow.config.cjs");

// Compare real published output, not source filenames. The site's static layout always
// renders one <main>. Ignore shared chrome, asset version strings and rotating "继续阅读".
function pageContent(html, imageIdentity = (src) => src) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];
  if (!title || !main) throw new Error("Missing title or main content");
  const content = main
    .split(/<div class="related-block">/i)[0]
    .replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, (tag) => {
      if (/^<a\b/i.test(tag)) return " " + (tag.match(/\shref="([^"]+)"/i)?.[1] || "") + " ";
      if (/^<img\b/i.test(tag)) {
        const alt = tag.match(/\salt="([^"]*)"/i)?.[1];
        const src = tag.match(/\ssrc="([^"]+)"/i)?.[1];
        if (alt && src) return " " + JSON.stringify([alt, imageIdentity(src)]) + " ";
      }
      return " ";
    })
    .replace(/\s+/g, " ").trim();

  return JSON.stringify([
    title, content,
    html.match(/<meta name="description" content="([^"]*)"/i)?.[1],
    html.match(/<meta name="robots" content="([^"]*)"/i)?.[1],
    html.match(/<link rel="canonical" href="([^"]*)"/i)?.[1],
  ]);
}

function snapshot(dist) {
  const pages = new Map();
  const hashes = new Map();
  function imageIdentity(src) {
    // Astro generates different filenames when the checkout path changes.
    if (!/^\/_astro\/[\w.-]+$/.test(src)) return src;
    if (!hashes.has(src)) {
      const bytes = fs.readFileSync(path.join(dist, src));
      hashes.set(src, createHash("sha256").update(bytes).digest("hex"));
    }
    return hashes.get(src);
  }

  for (const value of collectSitemapUrls(dist)) {
    const url = normalizeUrl(value);
    const pathname = decodeURI(new URL(url).pathname);
    if (!pathname.endsWith("/")) continue;
    const file = path.join(dist, pathname, "index.html");
    pages.set(url, pageContent(fs.readFileSync(file, "utf8"), imageIdentity));
  }
  if (!pages.has(siteOrigin + "/")) throw new Error("Incomplete sitemap in " + dist);

  // Real legacy URLs may no longer be in either sitemap. Never submit redirect patterns.
  const redirects = path.join(dist, "_redirects");
  if (fs.existsSync(redirects)) {
    for (const line of fs.readFileSync(redirects, "utf8").split(/\r?\n/)) {
      const [source, destination, status] = line.trim().split(/\s+/);
      if (!source.startsWith("/") || /[:*]/.test(source) || !destination || !status) continue;
      pages.set(normalizeUrl(source), JSON.stringify([status, destination]));
    }
  }
  // Cloudflare handles the two old archive paths with a Pages function because
  // the destination depends on the category. They never appear in _redirects.
  const routes = path.join(dist, "_routes.json");
  if (fs.existsSync(routes)) {
    const { include } = JSON.parse(fs.readFileSync(routes, "utf8"));
    for (const source of ["/archive", "/archive/"]) {
      if (include.includes(source)) pages.set(normalizeUrl(source), "archive redirect");
    }
  }
  return pages;
}

function changedUrls(before, after) {
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((url) => before.get(url) !== after.get(url))
    .sort();
}

if (require.main === module) {
  const [before, after] = process.argv.slice(2);
  if (!before || !after) throw new Error("Usage: node scripts/collect-indexnow-urls.cjs <previous-dist> <current-dist>");
  for (const url of changedUrls(snapshot(before), snapshot(after))) console.log(url);
}

module.exports = { changedUrls, pageContent, snapshot };
