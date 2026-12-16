import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublished, publicationTime } from '../src/lib/publication.mjs';
import { blogCategoryPath, blogDetailPath, toolDetailPath } from '../src/lib/routes.mjs';
import { directoryTutorials, guidesForTool } from '../src/lib/tool-guides.mjs';
import site from '../src/data/site.mjs';
import config from '../indexnow.config.cjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = config.siteOrigin;
export function duePosts(sources, now = Date.now()) {
  return sources.flatMap(source => {
    const front = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    if (!front) throw new Error('Missing post frontmatter');
    const scalar = key => (front.match(new RegExp('^' + key + ':\\s*([^\\r\\n]+)', 'm'))?.[1] || '').trim().replace(/^["']|["']$/g, '');
    const data = { published: scalar('published'), draft: scalar('draft') === 'true' };
    const slug = scalar('slug');
    if (!Number.isFinite(publicationTime(data.published)) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid post date or slug');
    const category = scalar('category') || 'AI教程';
    if (!isPublished(data, now)) return [];
    const relatedTools = (front.match(/^relatedTools:[ \t]*\[([^\]]*)\]/m)?.[1] || '')
      .split(',').map(id => id.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    return [{ url: origin + blogDetailPath({ slug }), slug, category, relatedTools, published: data.published }];
  }).sort((a, b) => b.published.localeCompare(a.published));
}

export function dueUrls(sources, now = Date.now()) {
  return duePosts(sources, now).map(post => post.url);
}

// Freeze the plan before calling the hook. After deployment the 404 list will be empty.
export function notificationUrls(posts, missing) {
  if (!missing.length) return [];
  const urls = new Set();
  const isNew = post => missing.includes(post.url);
  for (const [index, post] of posts.entries()) {
    if (!isNew(post)) continue;
    urls.add(post.url);
    urls.add(origin + '/blog/');
    urls.add(new URL(blogCategoryPath(post.category), origin).href);
    if (index < 8) urls.add(origin + '/');
  }
  // A new guide can change both a tool's tutorial list and the directory shortcut.
  if (directoryTutorials(posts, site.tools).some(isNew)) urls.add(origin + '/tools/');
  for (const tool of site.tools) {
    const guides = guidesForTool(tool, posts);
    if (guides.some(isNew)) urls.add(origin + toolDetailPath(tool));
    if (guides.length && isNew(guides[0])) urls.add(origin + '/tools/');
  }
  return [...urls].sort();
}

export async function missingUrls(urls, fetchImpl = fetch) {
  const missing = [];
  for (const url of urls) {
    const response = await fetchImpl(url + '?publication-check=' + Date.now(), {
      redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'Cache-Control': 'no-cache' },
    });
    if (response.status === 404) { missing.push(url); continue; }
    if (response.status !== 200) throw new Error('Cannot verify article: HTTP ' + response.status + ' ' + url);
    const html = await response.text();
    // Reject soft 404s, challenges, and pages that belong to a different article.
    const canonical = [...html.matchAll(/<link\b[^>]*>/gi)].some(([tag]) => {
      const href = tag.match(/\shref=["']([^"']+)["']/i)?.[1];
      return /\brel=["']canonical["']/i.test(tag) && href && new URL(href).href === url;
    });
    if (!canonical) throw new Error('Article response lacks expected canonical: ' + url);
  }
  return missing;
}

async function main() {
  const postsDir = path.join(root, 'src/content/posts');
  const posts = duePosts(fs.readdirSync(postsDir, { recursive: true })
    .filter(f => f.endsWith('.md')).map(f => fs.readFileSync(path.join(postsDir, f), 'utf8')));
  const verify = process.argv.includes('--verify');
  const plan = process.env.INDEXNOW_PLAN_FILE;
  const urls = verify && plan
    ? fs.readFileSync(plan, 'utf8').split(/\r?\n/).filter(Boolean)
    : posts.map(post => post.url);
  if (verify && !urls.length) throw new Error('No publication URLs to verify');
  for (let attempt = 0; attempt < (verify ? 20 : 1); attempt++) {
    const missing = await missingUrls(urls);
    console.log('Due articles: ' + urls.length + '; not online: ' + missing.length);
    if (!verify) {
      const targets = notificationUrls(posts, missing);
      if (plan) fs.writeFileSync(plan, targets.join('\n'));
      if (process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(process.env.GITHUB_OUTPUT, 'needed=' + (missing.length > 0) + '\nurls=' + JSON.stringify(targets) + '\n');
      }
      missing.forEach(url => console.log(url));
      return;
    }
    if (!missing.length) return;
    if (attempt < 19) await new Promise(resolve => setTimeout(resolve, 30000));
  }
  throw new Error('Deployment did not publish all due articles. A later scheduled check will retry.');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
