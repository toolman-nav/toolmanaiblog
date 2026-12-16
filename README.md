# 工具人AI导航

工具人AI导航是面向中文用户的 AI 工具评测与国内使用教程站，线上地址为 https://toolmanai.com 。

## 技术栈

- Astro static output
- Astro Content Collections
- `@astrojs/sitemap`
- `@astrojs/rss`
- Sharp image processing

## 本地开发

```bash
pnpm install
pnpm dev
pnpm post:prepare
pnpm build
pnpm test
pnpm run verify:seo
pnpm run check:tool-reviews
```

当前 Codex 桌面环境未提供 `npm/npx`，本仓库本次验证使用 `pnpm`。

## 目录结构

- `src/pages/`: Astro 页面路由
- `src/content/posts/`: 教程文章内容
- `src/components/`: 页面组件
- `src/data/site.mjs`: 工具与分类数据
- `src/lib/`: 路由、SEO 和渲染工具
- `public/`: 静态资源、robots、llms、OG 默认图
- `scripts/`: SEO 构建验证和工具复查脚本
- `_archive/legacy-spa/`: 旧 SPA 原型归档，不参与部署

## 文章图片优化

把新的 PNG/JPG 截图放到 `src/assets/images/` 对应文章目录后，运行：

```bash
pnpm post:prepare
```

该命令会用 Sharp（WebP quality 82、effort 6）递归转换图片，自动更新 Markdown、frontmatter 以及 Astro/JS/TS/CSS 源码中的本地引用。只有在所有旧引用都已迁移、目标 WebP 存在且图片校验通过后才会删除 PNG/JPG 原图。已有且比源图新的 WebP 会跳过；需要重新编码时可运行 `pnpm images:optimize -- --force`，需要临时保留原图时可加 `--keep-originals`。

`pnpm images:check` 会检查未优化图片、缺失的本地图片和空 alt；它也已接入 `pnpm test`。`.github/workflows/quality.yml` 会在 PR 和 `website-h5` push 时运行测试与静态构建，因此 PNG/JPG 或坏引用无法进入正常发布流程。通用占位 alt（“这是图片描述”）会触发图片检查警告，并使文章源码测试失败。

## 部署与站点集成

- 生产环境使用 Cloudflare Pages。静态跳转在 `public/_redirects` 维护。旧版归档页需要读取分类参数，只有 `/archive` 和 `/archive/` 会按 `public/_routes.json` 调用 `functions/archive.js`。已知分类返回 301 到相应栏目，其他值回到教程列表。
- 文章的 sitemap 日期取自 `dateModified`。修改正文时更新该字段，其他没有可信日期的页面不填。构建后运行 `pnpm verify:seo` 会检查站内链接、规范网址、历史跳转和结构化数据，GitHub 的质量检查也会执行它。
- Google 站点验证与 Google Analytics 统一由 `src/config/integrations.mjs` 提供默认值，再由 `src/components/SiteIntegrations.astro` 注入一次。需要切换账号时，在 Cloudflare Pages 设置对应的 `PUBLIC_GOOGLE_SITE_VERIFICATION` 或 `PUBLIC_GOOGLE_ANALYTICS_ID` 环境变量覆盖默认值。
- `public/llms.txt` 由文章 frontmatter 与工具数据自动生成。修改内容后可运行 `pnpm generate:llms`；构建前会自动更新，测试会检查文件是否同步。

## IndexNow

站点在根目录发布 IndexNow 所需的所有权验证文件，并通过 `scripts/submit-indexnow.cjs` 主动通知支持 IndexNow 的搜索引擎。构建过程本身不会发送通知，避免预览构建或生产部署完成前误报 URL。

Push 到 `website-h5` 后，`.github/workflows/indexnow.yml` 会自动执行以下流程：

1. 独立构建上次成功通知的版本和本次版本。若查不到合适的基准，回退到推送前的提交。比较页面标题、描述、正文、主要链接和具体重定向，生成新增、变更及删除网址清单。页脚或样式变化不触发全量通知。
2. 轮询 `https://toolmanai.com/deployment.json`，直到其中的 `CF_PAGES_COMMIT_SHA` 与本次 push 完全一致。
3. 确认 Cloudflare Pages 已发布该提交后，将差异清单交给 IndexNow。没有变化时跳过通知。

对比时，旧版本按其最近成功检查的时间构建，避免漏掉本次推送刚好带上线的定时文章。新版本通过 SEO 检查后才会发送通知。

定时发布会先记录已到期且线上仍返回 404 的文章，连同受影响的栏目、教程列表和首页生成清单。上线后确认这些网址均返回 200 且规范网址正确，再发送通知。若验证或通知失败，请在原运行记录中选择 **Re-run failed jobs** 复用原始清单。

IndexNow 通知使用公开的站点验证文件。定时发布触发构建另需配置 `CLOUDFLARE_PAGES_DEPLOY_HOOK`，请勿公开部署钩子。

首次启用时，应先把验证文件部署到生产站。确认 `https://toolmanai.com/41edbf7721a023c052c2d785e69dab39.txt` 可访问后，再提交 URL：

```bash
# 先构建并预览全站提交内容，不发送网络请求
pnpm build
pnpm indexnow -- --dry-run --all

# 生产部署完成后，只提交本次新增、修改或删除的 URL（推荐）
pnpm indexnow -- /blog/example/ /tools/example/

# 确需通知全站时，从构建后的 sitemap 批量提交
pnpm indexnow:all
```

脚本只接受 `toolmanai.com` 下的 URL，会自动去重，单次最多提交 10,000 条。IndexNow 返回 HTTP 200 或首次验证时的 HTTP 202 均视为已接收。
