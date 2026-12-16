const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const config = require("../indexnow.config.cjs");
const {
  buildPayload,
  collectRemoteSitemapUrls,
  extractSitemapUrls,
  normalizeUrl,
  parseArgs,
  submitIndexNow,
} = require("../scripts/submit-indexnow.cjs");
const { changedUrls, pageContent, snapshot } = require("../scripts/collect-indexnow-urls.cjs");
const { waitForDeployment } = require("../scripts/wait-for-deployment.cjs");

const root = path.resolve(__dirname, "..");
const keyFile = path.join(root, "public", config.keyFileName);

assert.match(config.key, /^[A-Za-z0-9-]{8,128}$/, "IndexNow key should use the allowed format");
assert.ok(fs.existsSync(keyFile), "IndexNow key file should exist in public/");
assert.equal(fs.readFileSync(keyFile, "utf8").trim(), config.key, "key file content should exactly match the configured key");
assert.equal(config.keyLocation, `${config.siteOrigin}/${config.keyFileName}`);

assert.equal(normalizeUrl("/blog/example/"), "https://toolmanai.com/blog/example/");
assert.equal(normalizeUrl("https://toolmanai.com/tools/chatgpt/#details"), "https://toolmanai.com/tools/chatgpt/");
assert.throws(() => normalizeUrl("https://example.com/"), /must belong to toolmanai\.com/);

assert.deepEqual(
  extractSitemapUrls("<urlset><url><loc>https://toolmanai.com/?a=1&amp;b=2</loc></url></urlset>"),
  ["https://toolmanai.com/?a=1&b=2"],
);

const payload = buildPayload(["/", "/blog/example/", "https://toolmanai.com/blog/example/#top"]);
assert.deepEqual(payload, {
  host: "toolmanai.com",
  key: config.key,
  keyLocation: config.keyLocation,
  urlList: ["https://toolmanai.com/", "https://toolmanai.com/blog/example/"],
});

assert.deepEqual(parseArgs(["--", "--dry-run", "--all", "/blog/example/"]), {
  all: true,
  dryRun: true,
  remote: false,
  urls: ["/blog/example/"],
  urlsFile: "",
});
assert.throws(() => parseArgs(["--unknown"]), /Unknown option/);
assert.throws(() => parseArgs(["--all", "--remote"]), /only one/);

const html = '<title>Guide</title><meta name="description" content="Example"><main id="app">' +
  '<a href="/tools/">Tools</a><img src="/_astro/01.one.webp" alt="Diagram">' +
  '<div class="related-block">More articles</div></main><footer>Footer</footer>';
assert.equal(pageContent(html), pageContent(html.replace("app", "app-v2").replace("More articles", "Other").replace("Footer", "New footer")));
for (const value of ["Guide", "Example", "/tools/", "Tools", "Diagram"]) {
  assert.notEqual(pageContent(html), pageContent(html.replace(value, "changed")));
}
assert.throws(() => pageContent("<html>broken</html>"), /Missing title or main/);

// Simulate two builds. A slug change must keep both URLs. Astro's asset hash alone
// and any private/draft files outside the public sitemap must not generate requests.
const fixture = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "indexnow-test-"));
const site = config.siteOrigin;
function buildSnapshot(slug, hash, image, redirects = "") {
  const routes = ["/", "/blog/", "/blog/" + slug + "/", "/tools/"];
  const xml = routes.map(route => "<url><loc>" + site + route + "</loc></url>").join("");
  fs.writeFileSync(path.join(fixture, "sitemap-0.xml"), "<urlset>" + xml + "</urlset>");
  fs.writeFileSync(path.join(fixture, "_redirects"), redirects);
  fs.mkdirSync(path.join(fixture, "_astro"), { recursive: true });
  fs.writeFileSync(path.join(fixture, "_astro/01." + hash + ".webp"), image);
  for (const route of routes) {
    fs.mkdirSync(path.join(fixture, route), { recursive: true });
    const page = route === "/tools/"
      ? html.replace("01.one.", "01." + hash + ".")
      : "<title>Listing</title><main>" + slug + "</main>";
    fs.writeFileSync(path.join(fixture, route, "index.html"), page);
  }
  return snapshot(fixture);
}
try {
  const first = buildSnapshot("one", "one", "pixels");
  const same = buildSnapshot("one", "two", "pixels");
  assert.deepEqual(changedUrls(first, same), []);
  const image = buildSnapshot("one", "three", "new pixels");
  assert.deepEqual(changedUrls(first, image), [site + "/tools/"]);
  const next = buildSnapshot("two", "two", "pixels", "/archive /blog/ 301\n/:category/foo /blog/ 301\n");
  assert.deepEqual(changedUrls(first, next), ["/", "/archive", "/blog/", "/blog/one/", "/blog/two/"].map(route => site + route));
  fs.writeFileSync(path.join(fixture, "_routes.json"), JSON.stringify({ include: ["/archive", "/archive/", "/*"] }));
  const dynamic = buildSnapshot("one", "one", "pixels");
  assert.deepEqual(changedUrls(first, dynamic), [site + "/archive", site + "/archive/"]);
} finally {
  fs.rmSync(fixture, { recursive: true, force: true });
}
const workflow = fs.readFileSync(path.join(root, ".github/workflows/indexnow.yml"), "utf8");
assert.doesNotMatch(workflow, /--remote|--all/);
assert.match(workflow, /INDEXNOW_COMPARE_AS_OF[\s\S]+pnpm build[\s\S]+pnpm verify:seo[\s\S]+collect-indexnow-urls/);
assert.match(workflow, /wait-for-deployment\.cjs[\s\S]+submit-indexnow\.cjs --urls-file/);

(async () => {
  let captured;
  const status = await submitIndexNow(payload, async (url, options) => {
    captured = { url, options };
    return { status: 202, text: async () => "" };
  });
  assert.equal(status, 202);
  assert.equal(captured.url, "https://api.indexnow.org/indexnow");
  assert.deepEqual(JSON.parse(captured.options.body), payload);
  assert.equal(captured.options.method, "POST");

  const sitemapResponses = new Map([
    [
      "/sitemap-index.xml",
      '<sitemapindex><sitemap><loc>https://toolmanai.com/sitemap-0.xml</loc></sitemap></sitemapindex>',
    ],
    [
      "/sitemap-0.xml",
      '<urlset><url><loc>https://toolmanai.com/</loc></url><url><loc>https://toolmanai.com/blog/</loc></url></urlset>',
    ],
  ]);
  const remoteUrls = await collectRemoteSitemapUrls(async (url) => ({
    ok: true,
    status: 200,
    text: async () => sitemapResponses.get(new URL(url).pathname),
  }));
  assert.deepEqual(remoteUrls, ["https://toolmanai.com/", "https://toolmanai.com/blog/"]);

  const expectedCommit = "a".repeat(40);
  let deploymentChecks = 0;
  const matchedAttempt = await waitForDeployment(expectedCommit, {
    attempts: 2,
    intervalMs: 0,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ commit: ++deploymentChecks === 2 ? expectedCommit : "b".repeat(40) }),
    }),
  });
  assert.equal(matchedAttempt, 2);
  console.log("IndexNow integration assertions passed");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
