// Each group covers one reader task. An article can serve several tasks.
const groups = [
  ["ai-membership-comparison-2026", "poe-subscription-guide", "claude-subscription-guide", "chatgpt-plus-subscription-guide"],
  ["claude-fable-5-review", "claude-opus-5-5-guide", "claude-subscription-guide", "claude-china-guide-2026"],
  ["claude-code-guide", "claude-china-guide-2026", "claude-subscription-guide", "antigravity-guide"],
  ["poe-subscription-guide", "multi-model-ai-workflow", "ai-membership-comparison-2026", "google-ai-studio-guide"],
  ["chatgpt-plus-subscription-guide", "chatgpt-api-credits-guide", "gpt-6-3-astra-china-guide", "gpt-6-astra-china-guide"],
  ["openai-skydive-guide", "chatgpt-dot-guide", "grok-bot-guide", "multi-model-ai-workflow"],
  ["gpt-6-3-astra-china-guide", "openai-skydive-guide", "codex-china-guide-2026", "gpt-6-astra-china-guide"],
  ["codex-china-guide-2026", "claude-code-guide", "deepseek-harness-install-guide", "antigravity-guide"],
  ["jev-model-guide", "deepseek-harness-install-guide", "google-ai-studio-guide", "chatgpt-api-credits-guide"],
  ["jev-model-guide", "multi-model-ai-workflow", "google-ai-studio-guide"],
  ["gemini-4-desktop-guide", "antigravity-guide", "google-ai-studio-guide", "nano-banana-3-guide"],
  ["notebooklm-guide", "gemini-notebook-guide", "ai-mindmap-guide", "ai-ppt-tools-guide"],
  ["ai-ppt-tools-guide", "nano-banana-3-guide", "suno-ai-music-guide"],
  ["google-account-email-guide", "google-play-install-guide", "us-apple-id-guide", "telegram-account-guide"],
  ["spotify-premium-guide", "suno-ai-music-guide"],
  ["spotify-premium-guide", "us-apple-id-guide", "google-play-install-guide"],
];

// Candidates are already published and newest first. Break ties by that order.
export function relatedArticles(article, candidates) {
  const tasks = groups.filter((group) => group.includes(article.slug));
  const score = (candidate) => {
    const sharedTasks = tasks.filter((group) => group.includes(candidate.slug)).length;
    const sharedTools = candidate.relatedTools.filter((tool) => article.relatedTools.includes(tool)).length;
    return sharedTasks * 10 + Math.min(sharedTools, 3) * 2 + Number(candidate.category === article.category);
  };
  return candidates
    .filter((candidate) => candidate.slug !== article.slug)
    .map((candidate) => ({ candidate, score: score(candidate) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ candidate }) => ({ ...candidate, featured: false }));
}
