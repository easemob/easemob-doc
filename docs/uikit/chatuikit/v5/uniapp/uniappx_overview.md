---
title: 产品概述
---

# 产品概述

:::tip
**关于本 UIKit 的维护方式**：Uniapp X UIKit 最初由社区开发者出于兴趣发起，用 uni-app x 蒸汽模式把环信 IM 的能力封装成开箱即用的界面组件。它在社区中逐渐被广泛使用，也获得了环信官方的认可，已被收录进本手册，推荐给 uni-app x 项目使用。

日常迭代由社区维护者主导，环信官方提供 IM SDK 与云端服务，并在文档与集成方式上与社区保持同步。源码获取见[社区文档站 · 获取源码](https://easemob-community-docs.easemob.com/source.html#uniappx)，问题反馈与版本发布见 [GitHub 仓库](https://github.com/Easemob-Community/easemob-uikit-uniapp)，欢迎提交 Issue 或 PR 一起完善。
:::

Uniapp X UIKit 是一套面向 **uni-app x 蒸汽模式**的即时通讯 UI 组件库，由社区开发者主导开发与维护，底层使用环信官方 IM SDK 与云端服务。它提供会话列表、聊天、聊天信息、通讯录、好友与群组等完整页面，以及可以自由组合的原子组件，帮助宿主用较少代码搭建包含 UI 的 IM 能力。

- 组件前缀统一为 `em-`，样式变量前缀为 `--em-*`，插件 id 为 `easemob-uikit-uni`。
- 一套代码覆盖 Android、iOS、鸿蒙、H5 与微信小程序五端。
- 仓库为 MIT 开源，通过 DCloud 插件市场分发；插件与文档由社区维护，环信官方同步收录。

## 两套 Uniapp UIKit 的区别

Uniapp 平台目前有两套 UIKit，请按项目类型选择，不要混用文档：

| 产品 | 适用项目 | 渲染模式 | 本文档 |
| :--- | :--- | :--- | :--- |
| Uniapp X UIKit（蒸汽模式，社区维护） | 基于 uni-app x 新建的项目 | uni-app x 蒸汽模式（Vapor） | 当前章节 |
| Uniapp UIKit | 基于经典 uni-app 与 Vue 3 的现有项目 | 经典 uni-app 渲染 | [Uniapp UIKit](chatuikit_overview.html) |

Uniapp X UIKit 仅支持 uni-app x 蒸汽模式，不兼容经典 uni-app（Vue 2 / Vue 3、nvue）和 uni-app x 的 vdom 模式。DCloud 已逐步停止 nvue 与 5+ 的维护，并计划停止 uni-app App 平台与 uni-app x vdom 平台的维护，新项目建议直接使用蒸汽模式；具体时间安排以 DCloud 官方公告为准。

## 能力一览

| 模块 | 组件 | 覆盖能力 |
| :--- | :--- | :--- |
| 会话列表 | `em-conversation-page` | 搜索、筛选 tab、置顶、免打扰、删除、发起单聊、直接建群、连接状态条、首次同步骨架、空态重试、水印 |
| 聊天 | `em-chat-page` | 文本 / 图片 / 语音 / 视频 / 文件 / 自定义 / 复合消息收发，引用、撤回、编辑、置顶、失败重发、@提及、群公告、快捷回复、自定义长按菜单、草稿、已读回执 |
| 聊天信息 | `em-chat-info-page` | 单聊资料与会话设置；群成员宫格、群名、群公告、邀请与移除成员、成员管理、退群与解散、删除会话、删除好友 |
| 通讯录 | `em-contact-page` | 好友、群组、新的朋友三个入口及未读计数与红点 |
| 好友列表 | `em-contact-list-page` | 字母分组、索引条、搜索、长按备注与删除 |
| 好友申请 | `em-contact-requests-page` | 好友申请与群邀请的接受、拒绝及已处理状态 |
| 群组 | `em-group-page` | 已加入群列表、搜索、建群面板 |
| 建群弹层 | `em-create-group-modal` | 多选联系人、可选群名与群设置、自动群名 |

除页面组件外，UIKit 还提供一组原子组件（头像、按钮、徽标、输入栏、各类消息气泡、弹出层、字母索引等），可在自绘页面中单独使用。完整清单与选型见[组件总览与选型](uniappx_components.html)。

## 平台与环境要求

| 项 | 说明 |
| :--- | :--- |
| 开发工具 | HBuilderX + uni-app x，需支持蒸汽模式 |
| 环信 SDK | `easemob-websdk` 为 peer 依赖，版本需与插件严格对应 |
| 端 | Android、iOS、鸿蒙、H5 与微信小程序 |
| Node.js | CLI 编译、分包后处理与体积校验需要 |

工具链版本、SDK 版本、各端最低系统与小程序基础库要求会随插件迭代调整，具体数字统一以社区文档站为准：

| 需要确认的内容 | 位置 |
| :--- | :--- |
| HBuilderX、uni-app x、`easemob-websdk` 的最低与推荐版本 | [快速开始 · 前置条件](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html) |
| 插件版本与 SDK 版本的对应关系 | [更新日志](https://easemob-community-docs.easemob.com/uniapp/guide/changelog.html) |
| 各端系统版本、机型与已知差异 | [设备与端差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform-devices.html) |
| 微信小程序基础库与 SDK 分包要求 | [微信小程序 SDK 分包](https://easemob-community-docs.easemob.com/uniapp/guide/weapp-sdk-subpackage.html) |

## 能力边界

- 仅支持 uni-app x 蒸汽模式。经典 uni-app 与 vdom 模式不在支持范围，蒸汽模式已兼容 js/ts 写法。
- UIKit 不内置文件选择器；App 端由宿主接入系统 `uni.chooseFile`，未注册附件能力时「文件」入口自动隐藏；H5 与微信小程序内置可用。文件上传与下载均支持。
- H5 不支持语音录制，语音入口自动隐藏；H5 的视频播放可能受浏览器自动播放策略限制。
- 位置消息目前只作为复合消息的分段展示，独立位置消息显示为不支持的类型占位。
- 微信小程序的 SDK 必须走分包加载，主包体积有上限；接入方式见[集成 UIKit](uniappx_integration.html)。
- App 端的 CSS 能力受限：只支持 class 与分组选择器，无伪元素，`@keyframes` 不执行，字体族设置无效。定制样式时以变量覆盖为主。

各端逐项能力矩阵、已知差异与处理方式见[平台能力与差异](uniappx_platform.html)与[设备与端差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform-devices.html)。

## 工程结构

插件本体位于宿主工程的 `uni_modules/easemob-uikit-uni/`：

```text
uni_modules/easemob-uikit-uni/
├── components/              # 原子组件（走内置 easycom，零配置）
│   ├── em-avatar/
│   ├── em-chat-inputbar/
│   ├── em-text-message/
│   └── pages/               # 页面组件，需要 easycom custom 规则
│       ├── em-conversation-page/
│       ├── em-chat-page/
│       └── ...
├── libs/                    # 运行时
│   ├── index.ts             # EmKit 门面与对外导出
│   ├── chat/                # 消息、联系人、群组领域逻辑
│   ├── client/              # SDK 初始化、登录、token、设备信息
│   ├── store/               # 会话、消息、联系人、群组、草稿、配置、主题
│   ├── use/                 # 组合式函数（主题、语言、安全区、输入栏、未读等）
│   ├── platform.ts          # 跨端能力适配
│   ├── locale/              # 中英文案
│   ├── style/               # variables.css 等设计变量
│   ├── constants/           # 枚举与常量
│   └── types/               # 类型定义
├── assets/                  # 图标等静态资源
├── changelog.md
└── package.json
```

## 架构要点

- **页面组件 + 原子组件**：页面组件负责完整业务页，原子组件只做展示与交互，不直接连 store，便于自绘页面时复用。
- **EmKit 单一门面**：初始化、登录、消息、会话、联系人、群组、日志等对外能力统一从 `EmKit` 进入，内部按领域拆分。宿主从 `@/uni_modules/easemob-uikit-uni/libs` 引入即可。
- **只读 store + 组合式函数**：会话、消息、用户、群组状态在 store 中维护，宿主通过 `useUnreadCounts`、`useTheme`、`useLocale` 等组合式函数读取，避免直接改状态。
- **零运行时依赖**：除 `easemob-websdk` 这一 peer 依赖外不引入第三方运行时库，所有代码为纯 TS 与 ucss 子集。
- **平台差异收口在库内**：键盘避让、安全区、胶囊避让、附件选择、下载打开、主题跟随系统等平台差异由 UIKit 处理，业务代码不需要写平台分支。

## 维护方与支持

| 项目 | 说明 |
| :--- | :--- |
| 维护方 | 由社区开发者发起并持续迭代（GitHub 组织 [Easemob-Community](https://github.com/Easemob-Community)），环信官方收录并在本手册中推荐 |
| 许可 | MIT 开源，欢迎提交 Issue 与 PR 参与共建 |
| 代码与发布 | 源码获取见[社区文档站 · 获取源码](https://easemob-community-docs.easemob.com/source.html#uniappx)，DCloud 插件市场条目由社区发布 |
| 问题反馈 | 优先在 GitHub Issues 反馈，社区维护者会及时跟进 |
| 安全报告 | 涉及安全的问题请通过 GitHub Security Advisory 私下报告，避免在公开 Issue 中暴露细节 |
| 官方能力范围 | `easemob-websdk`、环信 IM 云端服务、账号与应用配置由环信官方提供，相关问题可走环信官方支持渠道 |
| 文档维护 | 本手册中的 Uniapp X 文档与社区文档站同步，随代码更新 |

如果你的项目对支持响应时效有明确要求，建议在选型阶段与环信确认 IM SDK 与云端服务的支持方案；UIKit 自身的问题，社区维护者会在 GitHub 上与你一起跟进。

## 继续阅读

| 目标 | 文档 |
| :--- | :--- |
| 从空工程跑到收发消息 | [快速开始](uniappx_quickstart.html) |
| 让 AI 编程工具按技能包完成接入 | [使用 Skills 接入](uniappx_skills.html) |
| 了解页面注册、样式与分包 | [集成 UIKit](uniappx_integration.html) |
| 初始化配置与登录 | [初始化](uniappx_initialization.html) |
| 查看页面契约 | [会话列表页](uniappx_conversation_list.html)、[聊天页](uniappx_chat.html)、[通讯录与好友](uniappx_contacts.html) |
| 选择页面组件或原子组件 | [组件总览与选型](uniappx_components.html) |
| 改主题、样式与适配端差异 | [主题与国际化](uniappx_theme.html)、[设计变量与样式定制](uniappx_styling.html)、[平台能力与差异](uniappx_platform.html) |
| 查组件属性、事件与 API | [组件与 API 索引](uniappx_reference.html) |
| 体验示例 | [体验 Uniapp X Demo](demo_uniappx.html) |

完整的页面指南、组件参考与 API 文档位于社区文档站，见[Uniapp X UIKit 文档](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html)。
