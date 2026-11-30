---
title: 使用 Skills 接入
---

# 使用 Skills 接入

Uniapp X UIKit 的仓库附带一套接入技能包（Agent Skills）：把安装、页面注册、初始化、页面接入、扩展与排错写成可独立加载的 `SKILL.md`，交给 Claude Code、Codex、Cursor 等支持项目级 Skills 的 AI 编程工具执行。安装技能包后，Agent 可以按技能内的步骤与验收清单完成接入，减少手工对照文档的往返。

手工接入的完整步骤见[集成 UIKit](uniappx_integration.html)。本页只说明技能包的安装方式、技能分工与在接入流程中的位置；技能的具体内容随仓库版本更新，最新说明以社区文档站的[接入技能包（Agent Skills）](https://easemob-community-docs.easemob.com/uniapp/guide/agent-skills.html)为准。

:::tip
技能包由社区维护，与 UIKit 同仓发布，版本节奏和插件一致。技能只描述源码已支持的能力，接入时只改宿主工程，不修改 UIKit 源码。
:::

## 适用场景

| 场景 | 建议加载的技能 |
| :--- | :--- |
| 从零把一个 uni-app x 工程接到能收发消息 | `em-host-integration`（总纲） |
| 只做会话列表、聊天页或聊天信息页 | `em-host-conversation-chat` |
| 客服、医疗、招聘等业务页直进会话 | `em-host-business-extension` |
| AI 回复需要流式输出 | `em-host-ai-stream` |
| 微信小程序需要 SDK 分包 | 先总纲，再 `em-host-mp-subpackage` |
| 深色模式、品牌色、中英文与配置裁剪 | `em-host-theme-i18n` |
| 白屏、双导航、登录弹回、发不出消息 | `em-host-troubleshooting` |

不适用的情况：

- 要新增或修改 UIKit 组件、`libs`、样式：属于开发 UIKit，应阅读仓库根目录 `AGENTS.md` 与 `.agents/skills/`，不是本技能包。
- 只接 `easemob-websdk`、不用 UIKit 界面：直接使用环信 SDK 文档，或参考 Web SDK 的[使用 Agent Skills 集成](https://doc.easemob.com/document/web/integrate_with_agent_skills.html)。
- 经典 uni-app 或 uni-app x 的 vdom 模式：本插件只支持蒸汽模式，见[产品概述](uniappx_overview.html)。

## 前提条件

| 项 | 要求 |
| :--- | :--- |
| 技能包来源 | 克隆或下载 [UIKit 仓库](https://github.com/Easemob-Community/easemob-uikit-uniapp)，技能位于仓库根目录 `skills/` |
| 宿主工程 | uni-app x 蒸汽模式工程，工具链版本见[快速开始 · 前置条件](uniappx_quickstart.html) |
| AI 工具 | 支持项目级 Skills（如 Claude Code、Codex、Cursor），或允许 Agent 直接读取仓库文件 |
| 业务信息 | 已确认 App Key、Token 签发接口、userId 映射、入口形态与目标端 |

插件市场导入只写入 `uni_modules/easemob-uikit-uni/`，不包含 `skills/` 目录；需要用技能包时请从仓库获取，技能文件不需要随业务代码提交。

技能开始动代码前会先确认上述业务信息，缺失时只会写占位符并标注待填，不会编造 App Key 或写死假 Token。

## 安装技能包

在 UIKit 仓库根目录执行，把 `em-host-*` 技能目录复制到宿主工程。按所用 AI 工具的约定选择目录，不确定时两个都放：

```bash
# Claude Code
mkdir -p your-app/.claude/skills
cp -R skills/em-host-* your-app/.claude/skills/
```

```bash
# Codex 或其他遵循 .agents/skills 约定的工具
mkdir -p your-app/.agents/skills
cp -R skills/em-host-* your-app/.agents/skills/
```

也可以不复制，直接在对话里把技能文件指给 Agent：

```text
按 easemob-uikit-uni/skills/em-host-integration/SKILL.md 接入环信 IM。
```

复制完成后重新打开项目会话或重新加载 Agent，使技能生效。

## 技能地图

| 技能 | 解决什么 | 详细说明 |
| :--- | :--- | :--- |
| `em-host-integration` | 总纲：环境自检、安装、`pages.json` 与 easycom、初始化、登录、路由、验收与 API 地图 | [宿主接入总纲](https://easemob-community-docs.easemob.com/uniapp/guide/skills-integration.html) |
| `em-host-conversation-chat` | 会话列表、聊天页、聊天信息：路由参数、高度链、未读、返回与插槽 | [会话列表 / 聊天页](https://easemob-community-docs.easemob.com/uniapp/guide/skills-conversation-chat.html) |
| `em-host-contacts-groups` | 通讯录三入口、好友申请、群列表与建群、群详情管理 | [通讯录 / 群组](https://easemob-community-docs.easemob.com/uniapp/guide/skills-contacts-groups.html) |
| `em-host-business-extension` | 业务直进会话：`ext`、自定义卡片、banner、输入栏入口、快捷回复 | [业务直进会话](https://easemob-community-docs.easemob.com/uniapp/guide/skills-business-extension.html) |
| `em-host-ai-stream` | AI 流式消息：分片合并、`#stream-message`、订阅与富文本 | [AI 流式消息](https://easemob-community-docs.easemob.com/uniapp/guide/skills-ai-stream.html) |
| `em-host-theme-i18n` | 深色模式、品牌色、中英文、输入栏与菜单裁剪、日志隐私 | [主题 / i18n](https://easemob-community-docs.easemob.com/uniapp/guide/skills-theme-i18n.html) |
| `em-host-mp-subpackage` | 微信小程序 SDK 分包异步化、主包体积、`sub-sdk/im-sdk.js` 报错 | [小程序分包](https://easemob-community-docs.easemob.com/uniapp/guide/skills-mp-subpackage.html) |
| `em-host-troubleshooting` | 白屏、双导航、列表空、登录弹回、发送失败、收不到消息的按症状定位 | [接入排错](https://easemob-community-docs.easemob.com/uniapp/guide/skills-troubleshooting.html) |

## 推荐用法

1. **从零接入**：先加载 `em-host-integration`，让 Agent 问清 App Key、Token 接口、入口形态与目标端，再动代码。
2. **只补某个页面**：直接加载对应技能，不必每次都从总纲开始。
3. **业务直进会话**：加载 `em-host-business-extension`，由它说明 `ext` 与自定义卡片的写法。
4. **小程序**：在总纲之后加载 `em-host-mp-subpackage`，分包步骤不能跳过。
5. **出问题**：加载 `em-host-troubleshooting`，按症状表定位，避免盲改业务代码。

给 Agent 的请求示例：

```text
请阅读 skills/em-host-integration/SKILL.md，把环信 IM 接入当前 uni-app x 工程。
AppKey 用环境变量注入，Token 由我们服务端 POST /api/im/token 返回 { userId, token }。
先只接会话列表 + 单聊，H5 和微信小程序都要能跑。
```

## 验收与注意事项

- 技能内的验收清单与[快速开始 · 验证接入结果](uniappx_quickstart.html#验证接入结果)一致，逐项在目标端确认，尤其是 App 端的 `uni-websocket` 模块与小程序分包。
- 技能包与插件版本对应：升级 `easemob-uikit-uni` 或 `easemob-websdk` 后，重新从仓库获取 `skills/`，不要沿用旧副本。
- 技能与手册冲突时，以当前插件版本的源码与手册为准，并在 [GitHub Issues](https://github.com/Easemob-Community/easemob-uikit-uniapp/issues) 反馈，便于社区同步更新技能。
- 技能不会替你申请权限、配置签名或填写真实凭据；App 端权限、鸿蒙签名与小程序隐私声明仍需按[集成 UIKit](uniappx_integration.html)处理。
- 不要把 App Secret、生产 Token 或未脱敏日志贴进对话；需要排错时先脱敏。

## 延伸阅读

| 主题 | 文档 |
| :--- | :--- |
| 技能包总览与安装位置 | [接入技能包（Agent Skills）](https://easemob-community-docs.easemob.com/uniapp/guide/agent-skills.html) |
| 总纲技能全文 | [宿主接入总纲](https://easemob-community-docs.easemob.com/uniapp/guide/skills-integration.html) |
| 排错技能全文 | [接入排错与平台边界](https://easemob-community-docs.easemob.com/uniapp/guide/skills-troubleshooting.html) |
| 手工接入步骤 | [快速开始](uniappx_quickstart.html)、[集成 UIKit](uniappx_integration.html)、[初始化](uniappx_initialization.html) |
