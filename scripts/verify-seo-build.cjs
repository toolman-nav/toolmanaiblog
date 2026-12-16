const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const indexNow = require("../indexnow.config.cjs");

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function outputFileForUrl(url) {
  const pathname = decodeURI(new URL(url, "https://toolmanai.com").pathname);
  if (pathname === "/") return path.join(dist, "index.html");
  if (path.extname(pathname)) return path.join(dist, pathname.replace(/^\//, ""));
  return path.join(dist, pathname.replace(/^\//, ""), "index.html");
}

assert.ok(fs.existsSync(dist), "dist must exist; run pnpm build first");

const htmlFiles = walk(dist).filter((file) => file.endsWith(".html"));
const textFiles = walk(dist).filter((file) => /\.(html|xml|txt|js|css)$/.test(file));
const allDistText = textFiles.map((file) => fs.readFileSync(file, "utf8")).join("\n");

assert.ok(!allDistText.includes("categories/%"), "dist should not contain encoded category links");
assert.ok(!allDistText.includes("%20"), "dist should not contain %20 links");
assert.ok(!allDistText.includes("pic.code-nav.cn"), "dist should not reference pic.code-nav.cn");
assert.ok(!/(?:my\.)?feishu\.cn|larksuite\.com/i.test(allDistText), "dist should not reference Feishu/Lark images");
assert.ok(!allDistText.includes("12.8k"), "dist should not contain fake read counts");

// Internal review notes must never be visible to users (HTML comments are tolerated).
for (const file of htmlFiles) {
  const visible = fs.readFileSync(file, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  for (const phrase of ["需人工核实", "人工复核", "人工补充", "需人工"]) {
    assert.ok(!visible.includes(phrase), `${path.relative(dist, file)} leaks internal note "${phrase}" into visible content`);
  }
}

// og:image must be a real share image, never a favicon-sized icon.
for (const file of htmlFiles) {
  const og = fs.readFileSync(file, "utf8").match(/property="og:image" content="([^"]+)"/)?.[1] || "";
  assert.ok(og && !/\.(ico|svg)$/i.test(og), `${path.relative(dist, file)} og:image must not be a favicon/icon (got "${og}")`);
}

assert.ok(fs.existsSync(path.join(dist, "404.html")), "dist must contain 404.html so the host stops serving index.html with 200 for unknown paths");
assert.ok(fs.existsSync(path.join(dist, "_redirects")), "dist must contain the Cloudflare Pages _redirects file");
assert.ok(fs.existsSync(path.join(dist, "_headers")), "dist must contain the Cloudflare Pages _headers file");
assert.ok(!fs.existsSync(path.join(dist, "tutorials")), "dist must not contain the legacy /tutorials/ tree");

const redirectEntries = read("dist/_redirects")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => {
    const parts = line.split(/\s+/);
    assert.equal(parts.length, 3, `redirect line must have source, destination and status: ${line}`);
    const [source, destination, status] = parts;
    assert.equal(status, "301", `redirect must be permanent: ${line}`);
    return { source, destination };
  });
const redirectSources = new Set(redirectEntries.map(({ source }) => source));
for (const { source, destination } of redirectEntries) {
  assert.ok(fs.existsSync(outputFileForUrl(destination)), `${source} redirects to missing build output ${destination}`);
  assert.ok(!redirectSources.has(destination), `${source} creates a redirect chain through ${destination}`);
}

const sitemapXml = read("dist/sitemap-0.xml");
const sitemapDates = new Map([...sitemapXml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, row]) => [
  row.match(/<loc>([^<]+)<\/loc>/)?.[1],
  row.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.slice(0, 10),
]));
const sitemapUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.ok(sitemapUrls.length > 0, "sitemap must contain final public URLs");
assert.ok(!sitemapUrls.includes("https://toolmanai.com/deployment.json"), "sitemap must exclude the deployment marker");
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, "sitemap URLs must be unique");
for (const url of sitemapUrls) {
  const pathname = new URL(url).pathname;
  assert.ok(!pathname.startsWith("/posts/") && !pathname.startsWith("/tutorials/"), `sitemap must not include legacy URL ${url}`);
  assert.ok(!redirectSources.has(pathname), `sitemap URL must not redirect: ${url}`);
  assert.ok(fs.existsSync(outputFileForUrl(url)), `sitemap URL must exist in build output: ${url}`);
}

const publishedPaths = new Set(sitemapUrls.map((url) => decodeURI(new URL(url).pathname)));
const incoming = new Map();
const ids = new Map();
const titles = new Set();
const descriptions = new Set();
let links = 0;
let fragments = 0;
let datedPosts = 0;
const failures = [];
const parserInsertedGtag = /<script\b[^>]*\bsrc=["']https:\/\/www\.googletagmanager\.com\/gtag\/js[^"']*["']/;
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const page = "/" + path.relative(dist, file).split(path.sep).join("/").replace(/index\.html$/, "");
  const base = new URL(page, indexNow.siteOrigin);
  if (page !== "/404.html") {
    assert.ok(publishedPaths.has(page), 'Missing from sitemap: ' + page);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).href, base.href, 'Canonical mismatch: ' + page);
    assert.ok(!/<meta name="robots" content="[^"]*noindex/i.test(html), 'Noindex page in sitemap: ' + page);
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, 'Expected one H1: ' + page);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1]?.trim();
    assert.ok(title && !titles.has(title), "Empty or duplicate title: " + page);
    assert.ok(description && !descriptions.has(description), "Empty or duplicate description: " + page);
    titles.add(title);
    descriptions.add(description);
  }
  if (/^\/blog\/[^/]+\/$/.test(page)) {
    const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(([, json]) => JSON.parse(json)).find((item) => item["@type"] === "BlogPosting");
    assert.ok(schema?.dateModified >= schema?.datePublished, 'Invalid article dates: ' + page);
    assert.equal(sitemapDates.get(base.href), schema.dateModified, 'Incorrect lastmod: ' + page);
    datedPosts++;
  }
  // Resolve absolute and relative links just as a browser would, including query strings.
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  for (const [, , raw] of markup.matchAll(/<a\b[^>]*?\shref=(["'])(.*?)\1/gi)) {
    const target = new URL(raw.replace(/&amp;/g, "&"), base);
    if (target.hostname !== base.hostname) continue;
    links++;
    const dest = decodeURI(target.pathname);
    const output = outputFileForUrl(target.href);
    if (dest === "/404.html" || !fs.existsSync(output) || !fs.statSync(output).isFile()) {
      failures.push(page + " -> " + raw);
      continue;
    }
    if (target.hash && output.endsWith(".html")) {
      const anchor = decodeURIComponent(target.hash.slice(1).split(":~:")[0]);
      if (anchor && anchor.toLowerCase() !== "top") {
        fragments++;
        if (!ids.has(output)) {
          const document = fs.readFileSync(output, "utf8");
          ids.set(output, new Set([...document.matchAll(/\sid=["']([^"']+)["']/gi)].map((m) => m[1])));
        }
        if (!ids.get(output).has(anchor)) failures.push(page + " -> " + raw);
      }
    }
    if (page !== "/404.html" && dest !== page) {
      if (!incoming.has(dest)) incoming.set(dest, new Set());
      incoming.get(dest).add(page);
    }
  }
  const internalHrefs = [...html.matchAll(/href="((?:https:\/\/toolmanai\.com)?\/(?:posts|tutorials)\/[^\"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(internalHrefs, [], `${path.relative(dist, file)} must not link to legacy post or tutorial URLs`);
  assert.ok(!parserInsertedGtag.test(html), `${path.relative(dist, file)} must not parser-insert gtag.js`);
  assert.ok(!html.includes("data-defer-src"), `${path.relative(dist, file)} images must expose their real src`);
}
assert.deepEqual(failures, [], "Broken internal links:\n" + failures.join("\n"));
for (const pathname of publishedPaths) assert.ok(incoming.has(pathname), "Orphan page: " + pathname);
console.log('Verified ' + links + ' internal links including ' + fragments + ' fragments, ' + publishedPaths.size + ' canonical pages and ' + datedPosts + ' article dates');

const notFoundHtml = read("dist/404.html");
assert.ok(notFoundHtml.includes('name="robots" content="noindex, follow"'), "404 page must be noindex");
assert.ok(!notFoundHtml.includes('rel="canonical"'), "static 404 page must not canonicalize unrelated missing URLs");

for (const file of [path.join(dist, "index.html"), path.join(dist, "blog/claude-code-guide/index.html")]) {
  const html = fs.readFileSync(file, "utf8");
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  assert.equal(h1Count, 1, `${path.relative(dist, file)} should have exactly one H1`);
  assert.ok(html.includes('property="og:image" content="https://toolmanai.com/'), `${file} should use absolute og:image`);
  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), `${file} should use large Twitter card`);
  const jsonLdBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  assert.ok(jsonLdBlocks.length > 0, `${file} should include JSON-LD`);
  for (const block of jsonLdBlocks) {
    const parsed = JSON.parse(block);
    assert.ok(parsed["@context"], "JSON-LD should include @context");
    assert.ok(parsed["@type"], "JSON-LD should include @type");
  }
}

const articleHtml = fs.readFileSync(path.join(dist, "blog/claude-code-guide/index.html"), "utf8");
const title = articleHtml.match(/<title>([^<]+)<\/title>/)?.[1] || "";
const h1 = articleHtml.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1] || "";
assert.notEqual(title, h1, "article title tag should differ from H1");
assert.ok(title.includes("Claude Code 国内使用教程 2026"), "article title should include seoTitle");

const robots = read("dist/robots.txt");
for (const line of ["User-agent: GPTBot", "User-agent: ClaudeBot", "User-agent: PerplexityBot", "User-agent: Google-Extended", "Sitemap: https://toolmanai.com/sitemap-index.xml"]) {
  assert.ok(robots.includes(line), `robots should include ${line}`);
}
assert.ok(fs.existsSync(path.join(dist, "llms.txt")), "llms.txt should exist in dist");
assert.ok(fs.existsSync(path.join(dist, "rss.xml")), "rss.xml should exist in dist");
assert.ok(fs.existsSync(path.join(dist, "sitemap-index.xml")), "sitemap-index.xml should exist in dist");
const deploymentMarker = JSON.parse(read("dist/deployment.json"));
assert.ok(deploymentMarker.commit, "deployment marker must contain a commit identifier");
const indexNowKeyFile = path.join(dist, indexNow.keyFileName);
assert.ok(fs.existsSync(indexNowKeyFile), "dist must contain the IndexNow ownership key file");
assert.equal(fs.readFileSync(indexNowKeyFile, "utf8").trim(), indexNow.key, "built IndexNow key file must match configuration");

console.log(`SEO build verification passed for ${htmlFiles.length} HTML files`);
