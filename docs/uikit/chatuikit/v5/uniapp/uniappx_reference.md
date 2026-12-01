---
title: 组件与 API 索引
---

# 组件与 API 索引

本页汇总 Uniapp X UIKit 的页面、组件与 API 的位置。页面指南与通用能力已在本站整理；组件属性、事件、插槽与函数签名会随版本演进，统一以社区文档站为准。

Uniapp X UIKit 及其文档由社区开发者发起并维护，环信官方收录并在本手册中推荐；维护方式与反馈渠道见[产品概述 · 维护方与支持](uniappx_overview.html#维护方与支持)。

## 页面指南

| 页面 | 组件 | 用途 |
| :--- | :--- | :--- |
| [会话列表页](uniappx_conversation_list.html) | `em-conversation-page` | 会话列表整页，含搜索、筛选、置顶、免打扰、删除与发起会话 |
| [聊天页](uniappx_chat.html) | `em-chat-page` | 单聊与群聊整页，含消息列表、输入栏、引用、撤回与已读 |
| [聊天信息与群资料](uniappx_chat_info.html) | `em-chat-info-page` | 单聊资料与会话设置；群成员、群公告、邀请与移除、退群 |
| [通讯录与好友](uniappx_contacts.html) | `em-contact-page`、`em-contact-list-page`、`em-contact-requests-page` | 通讯录入口、好友列表与好友申请 |
| [群组列表与建群](uniappx_groups.html) | `em-group-page` | 已加入群列表、搜索与建群面板 |

页面组件的完整 props / events / slots 契约仍以社区文档站为准，本站页面整理了能力、最小用法、宿主接线与自定义方式。组件分类与选型见[组件总览与选型](uniappx_components.html)。

## 组件索引

### 基础组件

| 组件 | 用途 |
| :--- | :--- |
| `em-avatar` | 头像，加载失败时回落文字色块 |
| `em-badge` | 未读徽标，支持数字截断与红点 |
| `em-button` | 按钮，支持类型、尺寸、胶囊与加载态 |
| `em-icon` | 字体图标 |
| `em-text` | 文本收口，处理省略、折叠与断词 |
| `em-switch` | 受控开关 |
| `em-skeleton` | 骨架屏 |
| `em-empty` | 空状态 |
| `em-load-more` | 触底加载提示 |
| `em-search-bar` | 搜索条 |
| `em-nav-bar` | 自绘导航栏，含安全区与胶囊避让 |
| `em-popup` | 弹层容器 |
| `em-action-sheet` | 底部动作菜单 |
| `em-watermark` | 水印内容渲染 |

完整属性与示例见[基础组件](https://easemob-community-docs.easemob.com/uniapp/guide/components-basic.html)。

### 会话与导航组件

| 组件 | 用途 |
| :--- | :--- |
| `em-conversation-item` | 会话行，纯展示，数据由页面装配 |
| `em-conversation-tabs` | 会话筛选 tab |
| `em-connection-banner` | 连接状态条 |

完整说明见[会话与导航组件](https://easemob-community-docs.easemob.com/uniapp/guide/components-conversation.html)。

### 聊天与消息组件

| 组件 | 用途 |
| :--- | :--- |
| `em-chat-inputbar` | 输入栏，含语音、表情、媒体面板与引用条 |
| `em-text-message` | 文本气泡 |
| `em-image-message` | 图片气泡 |
| `em-audio-message` | 语音气泡 |
| `em-video-message` | 视频气泡 |
| `em-video-preview` | 视频全屏播放 |
| `em-file-message` | 文件气泡 |
| `em-multi-body-message` | 复合消息气泡 |
| `em-mention-picker` | @选人弹层 |
| `em-pinned-bar` | 置顶消息条 |
| `em-quick-reply-bar` | 快捷回复条 |

完整说明见[聊天与消息组件](https://easemob-community-docs.easemob.com/uniapp/guide/components-chat.html)。

### 联系人与群组组件

| 组件 | 用途 |
| :--- | :--- |
| `em-contact-nav` | 通讯录入口项 |
| `em-alphabet-nav` | 字母索引条 |
| `em-select-contact` | 选人弹层 |
| `em-create-group-modal` | 建群弹层 |

完整说明见[联系人与群组组件](https://easemob-community-docs.easemob.com/uniapp/guide/components-contact.html)。

## API 索引

### EmKit

| 文档 | 内容 |
| :--- | :--- |
| [EmKit API](https://easemob-community-docs.easemob.com/uniapp/guide/api-kit.html) | 门面总览与调用约定 |
| [初始化与生命周期](https://easemob-community-docs.easemob.com/uniapp/api/kit-lifecycle.html) | `init`、`whenReady`、`login`、`logout`、`renewToken` |
| [状态与只读 Store](https://easemob-community-docs.easemob.com/uniapp/api/kit-state.html) | `EmKit.state` 与会话、消息、联系人、群组 store |
| [发送消息](https://easemob-community-docs.easemob.com/uniapp/api/kit-messages.html) | 各类消息的发送入口与参数 |
| [消息操作](https://easemob-community-docs.easemob.com/uniapp/api/kit-message-operations.html) | 加载历史、撤回、编辑、置顶、删除与下载 |
| [会话](https://easemob-community-docs.easemob.com/uniapp/api/kit-conversations.html) | 同步、进入、置顶、免打扰、删除与未读 |
| [联系人](https://easemob-community-docs.easemob.com/uniapp/api/kit-contacts.html) | 好友同步、申请处理与备注 |
| [群组](https://easemob-community-docs.easemob.com/uniapp/api/kit-groups.html) | 群列表、建群、成员管理与群资料 |
| [日志与调试](https://easemob-community-docs.easemob.com/uniapp/api/kit-logs.html) | 日志级别、导出与清空 |

### 类型与常量

| 文档 | 内容 |
| :--- | :--- |
| [类型与常量总览](https://easemob-community-docs.easemob.com/uniapp/guide/api-types.html) | 类型体系与导入方式 |
| [消息类型与常量](https://easemob-community-docs.easemob.com/uniapp/api/types-messages.html) | 消息类型、状态、菜单与流式常量 |
| [会话类型与常量](https://easemob-community-docs.easemob.com/uniapp/api/types-conversations.html) | 会话类型、筛选 tab 与菜单项 |
| [用户、联系人与群组类型](https://easemob-community-docs.easemob.com/uniapp/api/types-contacts-groups.html) | 用户、联系人、群与成员类型 |
| [组件公共类型](https://easemob-community-docs.easemob.com/uniapp/api/types-components.html) | 组件 props 与插槽作用域类型 |
| [主题、语言与状态常量](https://easemob-community-docs.easemob.com/uniapp/api/types-theme.html) | 主题、语言、连接状态常量 |
| [平台与媒体类型](https://easemob-community-docs.easemob.com/uniapp/api/types-platform.html) | 平台能力与媒体相关类型 |

### 组件、组合式函数与工具

| 文档 | 内容 |
| :--- | :--- |
| [组件 API](https://easemob-community-docs.easemob.com/uniapp/api/components.html) | 全部组件的属性、事件与插槽 |
| [Composables](https://easemob-community-docs.easemob.com/uniapp/api/composables.html) | 主题、语言、未读、安全区等组合式函数 |
| [Utils](https://easemob-community-docs.easemob.com/uniapp/api/utils.html) | 时间、下载、mention、pinyin、stream 等工具函数 |
| [配置参考](https://easemob-community-docs.easemob.com/uniapp/guide/config.html) | 全部 `EmKit.init` 与 `setConfig` 配置项 |
| [消息与扩展协议](https://easemob-community-docs.easemob.com/uniapp/guide/messaging.html) | 引用、@提及、自定义消息与业务扩展字段 |

## 设计与运行

| 文档 | 内容 |
| :--- | :--- |
| [主题与国际化](uniappx_theme.html) | 明暗主题、跟随系统、语言切换与文案扩展 |
| [设计变量与样式定制](uniappx_styling.html) | `--em-*` 变量、覆盖方式与 App 端样式限制 |
| [平台能力与差异](uniappx_platform.html) | 五端能力矩阵、环境要求与各端注意事项 |
| [设计变量全表](https://easemob-community-docs.easemob.com/uniapp/guide/design-tokens.html) | 全部 `--em-*` 变量与取值 |
| [设备与端差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform-devices.html) | 已记录的机型与系统差异 |
| [常见问题](https://easemob-community-docs.easemob.com/uniapp/guide/faq.html) | 接入、页面、消息与工具问题 |
| [界面截图](https://easemob-community-docs.easemob.com/uniapp/guide/screenshots.html) | 各页面与状态的界面参考 |

## 进阶接入

| 文档 | 内容 |
| :--- | :--- |
| [多场景接入](uniappx_scenarios.html) | 客服、医疗、招聘、交易等场景的接线方式 |
| [AI 流式消息](uniappx_ai_stream.html) | 流式消息协议与渲染 |
| [小程序分包与按需接入](uniappx_packaging.html) | 页面与组件的体积影响、可裁剪边界、微信小程序双分包 |
| [鸿蒙真机运行与签名](https://easemob-community-docs.easemob.com/uniapp/guide/harmony-realdevice-run.html) | 鸿蒙运行环境与签名配置 |
| [使用 Skills 接入](uniappx_skills.html) | 技能包安装、技能分工与提示词，供 AI 编程工具使用 |
| [接入技能包（Agent Skills）](https://easemob-community-docs.easemob.com/uniapp/guide/agent-skills.html) | 技能包总览与各技能全文 |

## 示例与版本

| 资源 | 地址 |
| :--- | :--- |
| 示例工程 | [示例工程（Demo）](https://easemob-community-docs.easemob.com/uniapp/guide/demo.html) |
| 在线体验 | [体验 Uniapp X Demo](demo_uniappx.html) |
| 更新日志 | [更新日志](uniappx_releasenote.html) |
| API 参考入口 | [uniApp UIKit API 参考](https://easemob-community-docs.easemob.com/uniapp/api/index.html) |
| 源码 | [获取源码](https://easemob-community-docs.easemob.com/source.html#uniappx) |
