import { isPublished } from "../src/lib/publication.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const postsDir = path.join(root, "src", "content", "posts");

function scalar(frontmatter, key) {
  const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
  if (!match) return "";
  const value = match[1].trim();
  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  return value.replace(/^['"]|['"]$/g, "");
}

export function readPosts() {
  return fs.readdirSync(postsDir, { recursive: true })
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const source = fs.readFileSync(path.join(postsDir, file), "utf8");
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "";
      return {
        title: scalar(frontmatter, "title"),
        slug: scalar(frontmatter, "slug"),
        description: scalar(frontmatter, "description"),
        dateModified: scalar(frontmatter, "dateModified"),
        published: scalar(frontmatter, "published"),
        draft: scalar(frontmatter, "draft") === "true",
      };
    })
    .filter((post) => isPublished(post) && post.title && post.slug)
    .sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title, "zh-CN"));
}
