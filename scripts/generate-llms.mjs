import { readPosts } from "./published-posts.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import siteData from "../src/data/site.mjs";
import { blogDetailPath, toolDetailPath } from "../src/lib/routes.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(root, "public", "llms.txt");
const siteUrl = "https://toolmanai.com";

function absolute(pathname) {
  return new URL(pathname, siteUrl).href;
}

function render() {
  const posts = readPosts();
  const tools = [...siteData.tools].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  const lines = [
    "# 工具人AI导航",
    "",
    "工具人AI导航是面向中文用户的 AI 工具评测与国内使用教程站，整理常用 AI 工具、订阅充值、海外数字服务和实践教程，帮助用户更快找到可用入口并完成上手。",
    "",
    "Toolman AI Navigation is a Chinese AI tools and tutorials directory focused on practical reviews, local usage guides, subscriptions, and workflows for AI products and overseas digital services.",
    "",
    "## 主要入口",
    "",
    `- [首页](${absolute("/")}): 站点首页与精选内容。`,
    `- [AI 教程](${absolute("/blog/")}): 全部教程与指南。`,
    `- [AI 工具导航](${absolute("/tools/")}): 工具目录与分类。`,
    `- [关于我们](${absolute("/about/")}): 站点定位与编辑说明。`,
    `- [RSS](${absolute("/rss.xml")}): 最新文章订阅源。`,
    `- [Sitemap](${absolute("/sitemap-index.xml")}): 全站 XML 站点地图。`,
    "",
    "## 教程文章",
    "",
    ...posts.map((post) => `- [${post.title}](${absolute(blogDetailPath(post))}): ${post.description}`),
    "",
    "## 工具目录",
    "",
    ...tools.map((tool) => `- [${tool.name}](${absolute(toolDetailPath(tool))}): ${tool.description}`),
    "",
  ];
  return lines.join("\n");
}

const generated = render();
if (process.argv.includes("--check")) {
  // Git can check the tracked file out with CRLF on Windows.
  const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, "utf8").replace(/\r\n/g, "\n") : "";
  if (current !== generated) {
    console.error("public/llms.txt is out of date; run pnpm generate:llms");
    process.exit(1);
  }
  console.log("llms.txt is up to date");
} else {
  fs.writeFileSync(outputPath, generated, "utf8");
  console.log(`generated ${path.relative(root, outputPath)}`);
}
