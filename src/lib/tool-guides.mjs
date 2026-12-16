// Keep the directory shortcut and first related article in agreement.
const primaryGuides = {
  "2233-ai": "claude-subscription-guide",
  "account-planet": "telegram-account-guide",
  "apkmirror": "google-play-install-guide",
  "apple-account": "us-apple-id-guide",
  "bigmodel": "claude-code-guide",
  "cc-switch": "codex-china-guide-2026",
  "chatgpt": "chatgpt-plus-subscription-guide",
  "cherry-studio": "claude-china-guide-2026",
  "claude": "claude-subscription-guide",
  "claude-code": "claude-code-guide",
  "codex": "codex-china-guide-2026",
  "cursor": "claude-subscription-guide",
  "deepseek": "ai-mindmap-guide",
  "deepseek-harness": "deepseek-harness-install-guide",
  "doubao": "suno-ai-music-guide",
  "dsh-desktop": "deepseek-harness-install-guide",
  "dsh-plugin-list": "deepseek-harness-install-guide",
  "gemini": "google-ai-studio-guide",
  "gitmind": "ai-mindmap-guide",
  "gmail": "google-account-email-guide",
  "google-ai": "google-ai-studio-guide",
  "google-play": "google-play-install-guide",
  "icloud-mail": "google-account-email-guide",
  "kimi": "ai-ppt-tools-guide",
  "lobechat": "claude-china-guide-2026",
  "mapify": "ai-mindmap-guide",
  "markmap": "ai-mindmap-guide",
  "napkin-ai": "ai-ppt-tools-guide",
  "nextchat": "claude-china-guide-2026",
  "nf-video": "chatgpt-plus-subscription-guide",
  "notebooklm": "notebooklm-guide",
  "ollama": "deepseek-harness-install-guide",
  "openrouter": "claude-china-guide-2026",
  "poe": "poe-subscription-guide",
  "proton-mail": "google-account-email-guide",
  "sms-man": "telegram-account-guide",
  "telegram": "telegram-account-guide",
  "tuta-mail": "google-account-email-guide",
  "universalbus": "chatgpt-plus-subscription-guide",
  "wild-ai": "chatgpt-plus-subscription-guide",
  "wps-ai": "ai-mindmap-guide",
  "xmind": "ai-mindmap-guide",
  "z-ai": "ai-ppt-tools-guide",
};

export function mentionsTool(article, tool) {
  return article.relatedTools.some((id) => id === tool.id || id === tool.slug);
}

export function directoryTutorials(articles, tools) {
  return articles.filter((article) => tools.some((tool) => mentionsTool(article, tool))).slice(0, 3);
}

export function guidesForTool(tool, articles) {
  const primarySlug = primaryGuides[tool.id];
  const primary = articles.find((article) => article.slug === primarySlug);
  const others = articles.filter((article) =>
    article !== primary && mentionsTool(article, tool)
  );
  return primary ? [primary, ...others] : others;
}
