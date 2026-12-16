# 定时发布

published: YYYY-MM-DD 表示该日北京时间 08:00 开始可发布。draft: true 始终不发布。
构建时所有文章入口、详情页、RSS、sitemap 和 llms.txt 都排除未到期文章。
日期字段为日期，不支持自定义小时；dateModified 不控制发布。

## 线上启用

1. Cloudflare Pages 项目 Settings → Builds → Add deploy hook，分支选择 website-h5。
2. 将 hook URL 保存到 GitHub 仓库 Settings → Secrets and variables → Actions，名称 CLOUDFLARE_PAGES_DEPLOY_HOOK。不要写入仓库。
3. 合并发布逻辑到生产分支；scheduled-publish.yml 必须也在 GitHub 默认分支上，schedule 才运行。
4. Actions 中手动运行 Publish scheduled posts，确认 Cloudflare 构建成功。

每天 UTC 00:00（北京时间 08:00）检查待发布文章，仅在有到期文章缺失时触发构建。GitHub 排队和 Cloudflare 构建可能延迟，不能保证准点上线。调度失败可手动重跑，后续成功构建也会发布已到期文章。
文章必须提前推送到 website-h5，本地文件不会自动上传。此流程不是 Codex 本地提醒。
未来文章虽不进入网站，但公开 GitHub 仓库里的 Markdown 仍可被访问。

## 自动补发与验证
每小时 13 分和 43 分补查所有到期的非草稿文章。仅 HTTP 404 会触发构建。网络错误、重定向、错误的规范地址或服务器错误会报告失败。

部署任务将本次缺失文章及受影响的列表地址交给独立任务 `verify-and-notify`。该任务最多检查 20 轮，每轮间隔 30 秒，确认所有地址返回 HTTP 200 且规范地址正确后才通知 IndexNow。验证或通知失败时，在原工作流运行记录中选择 **Re-run failed jobs**，保留部署任务生成的清单。重新运行整个工作流会重新检测 404，已经上线的文章将不会被选中。
