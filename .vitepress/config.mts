import { defineConfig } from 'vitepress';

const base = process.env.DOCS_BASE || '/';
if (!base.startsWith('/') || !base.endsWith('/')) {
  throw new Error('DOCS_BASE 必须以 / 开头和结尾，例如 /deepseek-code/');
}

const concepts = [
  { text: '工作原理', items: [
    { text: '设计概览与优点', link: '/concepts/' },
    { text: 'DeepSeek Code 如何工作', link: '/how-deepseek-code-works' },
    { text: '上下文与缓存', link: '/concepts/context' },
    { text: '工具、权限与数据', link: '/concepts/tools-and-data' },
    { text: '设计思路与取舍', link: '/concepts/design' },
    { text: '优化清单', link: '/concepts/optimizations' },
    { text: '与其他 harness 的区别', link: '/concepts/comparison' }
  ] },
  { text: '深入阅读', items: [
    { text: '会话 Worker 与进程模型', link: '/cli/session-worker-and-processes' },
    { text: 'Desktop 通信架构', link: '/desktop/development/architecture' },
    { text: 'Responses 的系统指令与提示词缓存', link: '/development/responses-instructions-prompt-cache' }
  ] }
];

const development = [
  { text: '开发', items: [
    { text: '项目经验索引', link: '/development/experience' },
    { text: 'Responses 的系统指令与提示词缓存', link: '/development/responses-instructions-prompt-cache' },
    { text: 'Desktop 通信架构', link: '/desktop/development/architecture' },
    { text: 'Code 模式的提示词与工具', link: '/desktop/development/code-prompt' },
    { text: 'Super Agent 架构规范', link: '/cli/super-agent#architecture' },
    { text: '文档站构建与部署', link: '/deployment' }
  ] }
];

export default defineConfig({
  lang: 'zh-CN',
  title: 'DeepSeek Code 文档',
  description: 'DeepSeek Code 文档：Desktop 桌面客户端（dcd）、CLI 命令行（dcl）与轻量客户端 DCLite（dclite）的安装、配置、使用、开发与维护。',
  base,
  vite: { publicDir: 'assets' },
  srcExclude: ['README.md', 'CONTRIBUTING.md', '.agents/**'],
  lastUpdated: false,
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: '官网', link: 'https://deepseek-code.dev/' },
      { text: '工作原理', link: '/concepts/', activeMatch: '^/(concepts/|how-deepseek-code-works)' },
      { text: 'Desktop', link: '/desktop/guide/overview', activeMatch: '^/desktop/' },
      { text: 'CLI', link: '/cli/', activeMatch: '^/cli/' },
      { text: 'DCLite', link: '/dclite/', activeMatch: '^/dclite/' },
      { text: 'Java SDK', link: '/sdk/java/', activeMatch: '^/sdk/' },
      { text: 'Android', link: '/android/', activeMatch: '^/android/' },
      { text: '开发', link: '/development/experience', activeMatch: '^/(development/|deployment)' }
    ],
    sidebar: {
      '/concepts/': concepts,
      '/how-deepseek-code-works': concepts,
      '/development/': development,
      '/deployment': development,
      '/desktop/': [
      { text: '产品概览', items: [
        { text: '项目介绍', link: '/desktop/guide/overview' },
        { text: '功能地图与阅读路线', link: '/desktop/guide/features' }
      ] },
      { text: '安装与入门', collapsed: false, items: [
        { text: '安装客户端', link: '/desktop/guide/installation' },
        { text: '首次使用', link: '/desktop/guide/usage' },
        { text: '从源码运行', link: '/desktop/guide/quick-start' },
        { text: '在浏览器和手机上使用', link: '/desktop/guide/web-and-mobile' },
        { text: '独立网页版 dc-web（WebAssembly）', link: '/desktop/guide/dc-web' },
        { text: '多人账号', link: '/desktop/guide/accounts' },
        { text: '自建远程中继服务（Cloudflare）', link: '/desktop/guide/remote-server' },
        { text: '远程 MCP 端点', link: '/desktop/guide/remote-mcp' }
      ] },
      { text: '配置', collapsed: false, items: [
        { text: '运行模式与模型供应商', link: '/desktop/configuration/models' },
        { text: '通用设置与工作目录', link: '/desktop/configuration/preferences' },
        { text: '服务与团队', link: '/desktop/configuration/services' },
        { text: '请求记录', link: '/desktop/configuration/request-recording' },
        { text: '工具权限', link: '/desktop/configuration/permissions' },
        { text: 'MCP 服务', link: '/desktop/configuration/mcp' }
      ] },
      { text: '使用指南', collapsed: false, items: [
        { text: '聊天与会话', link: '/desktop/usage/chat' },
        { text: '项目与文件工作流', link: '/desktop/usage/projects' },
        { text: '自定义：技能与扩展', link: '/desktop/usage/skills' },
        { text: '知识库与记忆', link: '/desktop/usage/knowledge' }
      ] },
      { text: '进阶功能', collapsed: true, items: [
        { text: '定时任务', link: '/desktop/advanced/tasks' },
        { text: 'IM 集成', link: '/desktop/advanced/im' },
        { text: '研究、创作与辅助面板', link: '/desktop/advanced/workbench' }
      ] },
      { text: '开发指南', collapsed: true, items: [
        { text: '通信架构', link: '/desktop/development/architecture' },
        { text: '浏览器调试', link: '/desktop/development/browser' },
        { text: '源码与接口导航', link: '/desktop/development/source' },
        { text: 'Code 模式的提示词与工具', link: '/desktop/development/code-prompt' },
        { text: 'Super Agent 架构规范', link: '/cli/super-agent#architecture' },
        { text: '测试与故障排查', link: '/desktop/development/troubleshooting' }
      ] },
      { text: '维护与参考', collapsed: true, items: [
        { text: '数据备份、升级与迁移', link: '/desktop/maintenance/data' },
        { text: '常见问题', link: '/desktop/maintenance/faq' },
        { text: '文档站构建与部署', link: '/deployment' },
        { text: '应用界面', link: '/desktop/verification' }
      ] }
      ],
      '/android/': [
        { text: 'Android', items: [
          { text: '概览与开始', link: '/android/' },
          { text: '构建与安装', link: '/android/build' },
          { text: '首次使用与开发环境', link: '/android/usage' },
          { text: '桌面版运行原理与命令', link: '/android/desktop-on-android' },
          { text: 'Android CLI（Termux）', link: '/cli/android' }
        ] }
      ],
      '/sdk/': [
        { text: 'Java SDK', items: [
          { text: '概览与安装', link: '/sdk/java/' },
          { text: '查询与多轮会话', link: '/sdk/java/sessions' },
          { text: '工具权限与 Hook', link: '/sdk/java/permissions-hooks' },
          { text: '进程内工具与子 Agent', link: '/sdk/java/tools-agents' },
          { text: '会话控制与选项', link: '/sdk/java/control' },
          { text: '测试与示例应用', link: '/sdk/java/testing' }
        ] }
      ],
      '/dclite/': [
        { text: 'DCLite', items: [
          { text: '概览与安装', link: '/dclite/' },
          { text: '协议与供应商配置', link: '/dclite/providers' },
          { text: '使用、确认与排错', link: '/dclite/usage' }
        ] }
      ],
      '/cli/': [
        { text: '入门', items: [
          { text: 'dcl 概览', link: '/cli/' },
          { text: '安装与构建', link: '/cli/install' },
          { text: '首次启动与内置提供商', link: '/cli/first-run' },
          { text: '交互界面与快捷键', link: '/cli/interface' },
          { text: '在 Android 上运行', link: '/cli/android' }
        ] },
        { text: '配置', items: [
          { text: '接入 DeepSeek', link: '/cli/deepseek' },
          { text: '接入 OpenCode Go 与 Zen', link: '/cli/opencode-go' },
          { text: '模型与提供商', link: '/cli/providers' },
          { text: '模式管理（Mode）', link: '/cli/modes' },
          { text: '数据目录', link: '/cli/data-directory' },
          { text: '设置项参考', link: '/cli/settings' }
        ] },
        { text: '工具与输入', items: [
          { text: '初始化开发环境', link: '/cli/environment-init' },
          { text: '工具调用与改动详情', link: '/cli/tool-calls' },
          { text: '内置工具', link: '/cli/tools' },
          { text: 'ToolScript：用 JavaScript 组合工具', link: '/cli/toolscript' },
          { text: '凭据保管与引用（Vault）', link: '/cli/vault' },
          { text: '数据库工具', link: '/cli/database-tools' },
          { text: 'SSH 工具', link: '/cli/ssh' },
          { text: 'SSH 远程开发', link: '/cli/remote-development' },
          { text: '本机仓库', link: '/cli/repositories' },
          { text: '桌面操作与截图', link: '/cli/computer-use' },
          { text: '! 命令模式', link: '/cli/shell-mode' },
          { text: '@ 引用文件', link: '/cli/file-mentions' },
          { text: '本地语音识别与远程转写', link: '/cli/voice' },
          { text: '接听和拨打电话', link: '/cli/phone' },
          { text: '图片', link: '/cli/images' },
          { text: '本地 OCR', link: '/cli/ocr' },
          { text: '生成和编辑图片', link: '/cli/image-generation' },
          { text: 'vim 模式', link: '/cli/vim-mode' }
        ] },
        { text: '项目与记忆', items: [
          { text: '# 写入项目说明', link: '/cli/memory-notes' },
          { text: '长期记忆', link: '/cli/memory' },
          { text: '项目知识：概览与区域卡片', link: '/cli/project-knowledge' },
          { text: '项目经验索引', link: '/development/experience' },
          { text: '回退', link: '/cli/rewind' }
        ] },
        { text: '权限与沙箱', items: [
          { text: '权限模式与工具审批', link: '/cli/permissions' },
          { text: 'Shell 危险命令规则', link: '/cli/dangerous-commands' },
          { text: '计划模式', link: '/cli/plan-mode' },
          { text: '持久模式', link: '/cli/persistent-mode' },
          { text: '模型提示', link: '/cli/model-tips' },
          { text: '自动权限模式', link: '/cli/auto-mode' },
          { text: '沙箱', link: '/cli/sandbox' }
        ] },
        { text: '提示、状态与用量', items: [
          { text: '建议补全', link: '/cli/suggestions' },
          { text: '运行提示', link: '/cli/tips' },
          { text: '状态查看', link: '/cli/status' },
          { text: '配置诊断', link: '/cli/doctor' },
          { text: '输出上限与自动续写', link: '/cli/output-limit' },
          { text: '上下文用量与费用', link: '/cli/context-and-cost' }
        ] },
        { text: '代码智能与外部代理', items: [
          { text: '语言服务器（LSP）', link: '/cli/lsp' },
          { text: '调用 Claude Code、Codex 与 dcl', link: '/cli/external-agents' },
          { text: '代码审查与安全审查', link: '/cli/code-review' },
          { text: '用 skill-creator 创建技能', link: '/cli/skill-creator' },
          { text: '技能与插件面板', link: '/cli/skills' },
          { text: '提示词别名', link: '/cli/alias' },
          { text: 'MCP 服务', link: '/cli/mcp' },
          { text: '接入本机 Codex Node REPL', link: '/cli/codex-node-repl' },
          { text: '联网搜索与深度研究', link: '/cli/web-search' },
          { text: '读取网页与 PDF（WebFetch）', link: '/cli/web-fetch' }
        ] },
        { text: '自动化', items: [
          { text: '非交互模式', link: '/cli/non-interactive' },
          { text: '结构化输出', link: '/cli/structured-output' },
          { text: 'SDK 与 stream-json 协议', link: '/cli/sdk' },
          { text: 'ACP 服务（dcl acp）', link: '/cli/acp' },
          { text: 'Codex 协议服务（dcl app-server）', link: '/cli/app-server' },
          { text: '工作流', link: '/cli/workflows' },
          { text: '定时任务与循环', link: '/cli/scheduling' }
        ] },
        { text: 'IM 集成', items: [
          { text: 'IM 集成概览与命令参考', link: '/cli/im' },
          { text: '接入微信（WeChat iLink）', link: '/cli/im-wechat' },
          { text: '接入飞书（Feishu）', link: '/cli/im-feishu' },
          { text: '接入 Lark', link: '/cli/im-lark' },
          { text: '接入钉钉（DingTalk）', link: '/cli/im-dingtalk' },
          { text: '接入 Telegram', link: '/cli/im-telegram' },
          { text: '接入 Slack', link: '/cli/im-slack' },
          { text: '接入 QQ', link: '/cli/im-qq' },
          { text: '接入 HuLa', link: '/cli/im-hula' },
          { text: '通过 dsh-im 扩展其余渠道', link: '/cli/im-dsh-im' }
        ] },
        { text: '协作', items: [
          { text: '团队同步', link: '/cli/team-sync' },
          { text: '登录服务器账号', link: '/cli/server-account' },
          { text: '远程控制', link: '/cli/remote-control' },
          { text: '用手机远程使用 dcl', link: '/cli/remote-phone' },
          { text: '用手机远程控制 dcl（HAPI）', link: '/cli/hapi' },
          { text: 'Windows 远程开发 macOS', link: '/cli/windows-macos-development' },
          { text: '会话消息', link: '/cli/session-messages' },
          { text: '本地协调与运行中的会话', link: '/cli/local-coordination' },
          { text: '会话 Worker 与进程模型', link: '/cli/session-worker-and-processes' },
          { text: '代理团队', link: '/cli/agent-teams' },
          { text: '协作方式', link: '/cli/orchestration' },
          { text: 'Super Agent', link: '/cli/super-agent' }
        ] },
        { text: '实战与参考', items: [
          { text: '用 dcl 修复开源项目 Issue', link: '/cli/case-qwerty-learner' },
          { text: '请求记录', link: '/cli/request-recording' },
          { text: '故障排查', link: '/cli/troubleshooting' }
        ] }
      ]
    },
    search: { provider: 'local', options: { locales: { root: { translations: {
      button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
      modal: { noResultsText: '没有找到相关内容', resetButtonTitle: '清除搜索',
        footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' } }
    } } } } },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    sidebarMenuLabel: '目录', returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '外观',
    footer: { message: '独立文档站 · Desktop（Tauri 2）、CLI 与 DCLite（Rust）', copyright: 'DeepSeek Code 使用指南。' }
  }
});
