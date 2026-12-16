import { blogCategoryPath } from "../src/lib/routes.mjs";

// Pages static redirect rules cannot match query parameters. Only map legacy
// categories that still have a published destination, never a user-supplied path.
const categories = ["海外AI使用教程", "海外工具使用教程", "AI教程", "AI实用工具", "AI工具使用教程"];

export function onRequest({ request }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const url = new URL(request.url);
  const key = url.searchParams.get("category")?.trim().toLowerCase();
  const category = categories.find((name) => name.toLowerCase() === key);
  return Response.redirect(new URL(category ? blogCategoryPath(category) : "/blog/", url.origin), 301);
}
