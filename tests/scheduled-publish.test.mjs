import assert from 'node:assert/strict';
import { duePosts, dueUrls, missingUrls, notificationUrls } from '../scripts/scheduled-publish.mjs';
import { readFileSync } from 'node:fs';
const source = (date, draft = false) => `---\nslug: example\npublished: ${date}\ndraft: ${draft}\n---\n`;
const now = Date.parse('2026-09-10T00:00:00Z');
assert.deepEqual(dueUrls([source('2026-09-10')], now - 1), []);
const urls = dueUrls([source('2026-09-10'), source('2026-09-11'), source('2026-09-09', true)], now);
assert.deepEqual(urls, ['https://toolmanai.com/blog/example/']);
assert.throws(() => dueUrls([source('invalid')], now));
assert.deepEqual(await missingUrls(urls, async () => new Response('', {status:404})), urls);
assert.deepEqual(await missingUrls(urls, async () => new Response(`<link rel="canonical" href="${urls[0]}">`)), []);
await assert.rejects(missingUrls(urls, async () => new Response('error', {status:503})), /503/);
await assert.rejects(missingUrls(urls, async () => new Response('soft 404')), /canonical/);
await assert.rejects(missingUrls(urls, async () => {throw new Error('network');}), /network/);
const origin = 'https://toolmanai.com';
const posts = duePosts([
  source('2026-09-09').replace('example', 'old'),
  source('2026-09-10').replace('published:', 'category: "海外AI使用教程"\npublished:'),
  source('2026-09-11').replace('example', 'future'),
  source('2026-09-01', true).replace('example', 'draft'),
], now);
assert.equal(posts.length, 2);
assert.deepEqual(notificationUrls(posts, []), []);
assert.deepEqual(notificationUrls(posts, [...urls, ...urls, origin + '/blog/future/']), [
  origin + '/', origin + '/blog/', origin + '/blog/categories/overseas-ai-guides/', ...urls,
]);
const older = notificationUrls([...Array(8).fill(posts[0]), posts[1]], [posts[1].url]);
assert.deepEqual(older, [origin + '/blog/', origin + '/blog/categories/ai-tutorials/', posts[1].url]);
const linked = duePosts([source('2026-09-10').replace('draft:', 'relatedTools: ["google-ai", "chatgpt"]\ndraft:')], now);
assert.deepEqual(notificationUrls(linked, urls).filter(url => url.includes('/tools/')), [
  origin + '/tools/', origin + '/tools/chatgpt/', origin + '/tools/google-ai-studio/',
]);
const unicode = origin + '/blog/categories/ai工具使用教程/';
assert.deepEqual(await missingUrls([new URL(unicode).href], async () => new Response(`<link rel="canonical" href="${unicode}">`)), []);
await assert.rejects(missingUrls(urls, async () => new Response(`<link rel="canonical" href="${origin}/">`)), /canonical/);
const workflow = readFileSync(new URL('../.github/workflows/scheduled-publish.yml', import.meta.url), 'utf8');
assert.match(workflow, /outputs:[\s\S]+steps\.due\.outputs\.urls[\s\S]+verify-and-notify:[\s\S]+needs: deploy[\s\S]+needs\.deploy\.outputs\.urls/);
const frozen = JSON.stringify(notificationUrls(posts, urls));
const online = async url => new Response(`<link rel="canonical" href="${url.split('?')[0]}">`);
// A retry after publication would find nothing if it recomputed the 404 list.
assert.deepEqual(notificationUrls(posts, await missingUrls(urls, online)), []);
assert.equal(JSON.parse(frozen).length, 4);
assert.deepEqual(await missingUrls(JSON.parse(frozen), online), []);
assert.match(workflow, /scheduled-publish\.mjs --verify[\s\S]+submit-indexnow\.cjs --urls-file/);
assert.doesNotMatch(workflow, /--remote|--all/);
console.log('Scheduled publication recovery checks passed');
