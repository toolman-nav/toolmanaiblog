// These names are the visible headings in the tool and tutorial directories.
const toolCategories = {
  "AI 工具": {
    title: "AI 工具分类与用途",
    description: "从手头的任务出发，按对话、音乐、编程、办公或制图浏览 AI 工具。需要接入模型时，也能找到 API 平台、本地运行工具和开发辅助项目。",
  },
  "海外数字服务": {
    title: "海外数字服务与账号工具",
    description: "查找海外邮箱、通讯软件、安卓应用商店和流媒体服务，按使用场景区分产品入口与第三方订阅服务。涉及账号和付款时，可先查看对应服务的使用说明。",
  },
  "AI 对话助手": {
    title: "AI 对话助手与多模型客户端",
    description: "写作、文档问答和多模型对比各需要什么工具？浏览 ChatGPT、Claude、Poe 等对话平台，以及能连接模型 API 的客户端，按使用方式选择入口。",
  },
  "AI 音乐生成": {
    title: "AI 音乐生成与歌曲创作工具",
    description: "想把一段歌词或旋律构想变成歌曲草稿，可以从 Suno 开始。查看工具介绍和中文教程，了解如何描述曲风、安排歌词段落并尝试不同的创作方向。",
  },
  "AI 编程工具": {
    title: "AI 编程工具与代码编辑器",
    description: "浏览 Claude Code、OpenAI Codex、Cursor 和 DeepSeek Harness，了解如何在终端或编辑器里阅读项目、修改代码，并找到安装和模型配置资料。",
  },
  "AI 开发辅助": {
    title: "AI 开发辅助工具与扩展",
    description: "为编程助手切换模型服务、在本地运行模型，或为 DeepSeek Harness 查找桌面客户端与插件。按用途查看配置工具、项目入口和兼容性说明。",
  },
  "AI 办公工具": {
    title: "AI 办公工具与文档处理",
    description: "从一份会议记录到一套演示文稿，先看要整理文字还是直接制作幻灯片。这里收录 WPS AI 和 Z.ai 的产品入口、适用场景与相关教程。",
  },
  "模型 API": {
    title: "模型 API 平台与多模型接入",
    description: "为应用或编程助手选择模型服务，了解智谱开放平台和 OpenRouter 的不同用途。查看 GLM 接入与多模型聚合的使用场景，再核对客户端所需的接口配置。",
  },
  "图表与可视化": {
    title: "图表与可视化工具",
    description: "要把汇报材料中的一段文字变成流程图或信息图，可从 Napkin AI 入手。查看工具简介和演示文稿教程，了解如何生成、编辑和导出图示。",
  },
  "思维导图": {
    title: "思维导图与 Markdown 可视化工具",
    description: "想直接从资料提取重点，还是先写大纲再排版？浏览 Mapify、GitMind、Markmap 和 XMind，选择适合文档整理、笔记复习或头脑风暴的导图工具。",
  },
  "流媒体娱乐": {
    title: "海外流媒体音乐与订阅服务",
    description: "查找 Spotify 的音乐播放与歌单管理入口，了解 Premium 会员适用场景。通过相关中文指南查看账号注册、订阅方案和使用前要核对的地区信息。",
  },
  "通讯服务": {
    title: "海外通讯软件与账号设置",
    description: "从 Telegram 的产品入口了解聊天、群组与频道的用途。需要注册或更换设备时，可继续查看中文指南，排查验证码接收和账号登录问题。",
  },
  "邮箱与账号服务": {
    title: "海外邮箱与账号服务",
    description: "查找 Gmail、Proton Mail、Tuta Mail 和 iCloud Mail 等邮箱，也可进入 Apple 账号管理页面。按邮件收发、账号注册或地区设置选择服务。",
  },
  "应用商店": {
    title: "安卓应用商店与安装包下载",
    description: "查看 Google Play 商店和第三方安装包网站 APKMirror 的不同用途。安装前先了解设备已有的谷歌服务，再根据安卓版本和机型核对安装要求。",
  },
  "网络与环境检测": {
    title: "网络环境与 IP 信息查询工具",
    description: "查看 Ping0 和 CheckCC 等网络环境查询入口，了解检测结果能提供哪些排查线索。涉及账号登录和地区可用性时，还需核对服务方的实际提示。",
  },
  "订阅与辅助服务": {
    title: "第三方订阅与账号辅助服务",
    description: "按产品查找第三方 AI 订阅、流媒体服务及账号辅助平台。先阅读各页的渠道说明和推广标识，再向服务方核对交付方式、费用和售后条款。",
  },
};

const tutorialCategories = {
  "AI教程": {
    title: "AI 编程入门与 Claude Code 教程",
    description: "想在终端里用 AI 协助写代码，可以从 Claude Code 入门。跟着中文教程了解安装、启动与模型接入，动手前先核对自己的操作系统和服务配置。",
  },
  "海外AI使用教程": {
    title: "海外 AI 使用教程与订阅对比",
    description: "按产品查找 ChatGPT、Claude、Gemini 和 Poe 等海外 AI 的使用教程，了解账号要求、会员选择和模型差异，也可以跟着案例尝试多模型协作。",
  },
  "海外工具使用教程": {
    title: "海外工具使用教程与账号注册指南",
    description: "从海外邮箱与谷歌账号注册，到安卓手机安装 Google Play、美区 Apple ID 设置和 Spotify 会员订阅，按设备与服务查找中文操作步骤。",
  },
  "AI实用工具": {
    title: "AI 实用工具教程与办公案例",
    description: "把长文档整理成可查证的笔记、思维导图或演示文稿。查看 NotebookLM 资料问答、Markdown 转导图和 AI 制作 PPT 的操作示例。",
  },
  "AI工具使用教程": {
    title: "AI 工具安装与配置教程",
    description: "以 DeepSeek Harness 为例，了解命令行和第三方桌面客户端的区别，按步骤配置模型与扩展，并根据启动报错排查安装和连接问题。",
  },
};

export function toolCategoryCopy(name, tools) {
  return toolCategories[name] ?? {
    title: name,
    description: `浏览${name}分类下的${tools.slice(0, 3).map((tool) => tool.name).join("、")}，查看各项工具的适用场景、产品入口和相关使用说明。`,
  };
}

export function tutorialCategoryCopy(name, articles) {
  return tutorialCategories[name] ?? {
    title: name,
    description: `按主题浏览${name}文章，近期收录《${articles[0].title}》。${articles[0].summary}`,
  };
}
