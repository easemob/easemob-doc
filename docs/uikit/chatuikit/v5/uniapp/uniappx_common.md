---
title: 通用能力
---

# 通用能力

主题与国际化之外的跨页能力集中在展示信息注入、连接状态、水印、安全区与日志五个方面。页面组件默认已接线，宿主只需在需要时覆盖或读取。

## 展示信息注入

会话名、头像、用户昵称与群资料默认按 SDK 数据回落展示。宿主已有自己的用户体系时，可以注入业务资料，注入值优先于 SDK 数据：

| 方法 | 作用 |
| :--- | :--- |
| `EmKit.setUserPresentation(userId, patch \| null)` | 覆盖用户昵称与头像 |
| `EmKit.setGroupPresentation(groupId, patch \| null)` | 覆盖群名、群头像，并携带业务 `ext` |
| `EmKit.setConversationPresentation(conversationId, patch \| null)` | 覆盖单个会话的展示名、头像与 `ext` |
| `EmKit.ensureUserInfos(userIds)` | 主动拉取一批用户资料 |
| `EmKit.setContactRemark(userId, remark)` | 设置好友备注 |

传 `null` 清除注入值。`ext` 会随会话行、聊天页标题等插槽作用域透出，可用于渲染业务标签。展示回落优先级见[会话列表页 · 排序与展示回落](uniappx_conversation_list.html)与[通讯录与好友](uniappx_contacts.html)。

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

EmKit.setUserPresentation('user-123', { name: '在线客服', avatar: '' })
EmKit.setGroupPresentation('group-456', { name: '项目群 · 华东区', ext: { tag: '内部' } })
```

## 连接状态

`EmKit.state` 提供连接状态、当前用户、重连次数、被踢标记等只读字段。页面组件内的连接状态条已按状态展示，宿主也可以自行读取：

| 字段 | 说明 |
| :--- | :--- |
| `status` | `idle` / `connecting` / `reconnecting` / `online` / `closed` |
| `userId` | 当前登录用户，空串表示未登录 |
| `reason` / `errorCode` | 最近一次连接事件的原因与错误码 |
| `reconnecting` / `reconnectAttempt` | 是否重连中与重连次数 |
| `networkOnline` | 系统网络状态，`null` 表示未知 |
| `kicked` / `kickCode` | 是否被踢下线及错误码 |

判断是否登录请使用 `EmKit.state.userId === ''`，不要判断 `status !== 'online'`：断网重连期间 `status` 会短暂离开 `online`，按状态判断会把在线用户误踢回登录页。

连接状态条由 `em-connection-banner` 渲染，会话列表页与聊天页都通过 `showConnectionBanner` 控制显隐。

## 水印

会话列表、聊天、聊天信息、通讯录、好友列表、群组等页面组件都支持 `watermark`：

- 传字符串显示文字水印；
- 传对象可调字号、透明度、旋转角度与颜色；
- 传空串在运行期关闭；
- 也可以用对应页面的 `#watermark` 插槽完全自绘。

水印只覆盖内容区，不含输入栏与弹层，且不拦截点击。

## 安全区与键盘

- 自绘导航栏已处理顶部安全区与微信小程序胶囊避让；输入栏已处理底部安全区。
- App 与小程序监听键盘高度并上推输入栏与 `#input-toolbar`；H5 由浏览器负责。
- 需要自行布局时可用 `useSafeArea()` 读取 `top` / `bottom`，或用 `getSafeAreaTop()`、`getSafeAreaBottom()` 取快照。

```ts
import { useSafeArea } from '@/uni_modules/easemob-uikit-uni/libs'

const { top, bottom } = useSafeArea()
```

各端的键盘上报口径差异由库内换算，宿主不需要再叠加偏移，详见[平台能力与差异](uniappx_platform.html)。

## 日志与调试

| 配置 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `logLevel` | `info` | `debug` / `info` / `warn` / `error` / `silent`；`silent` 只关闭控制台输出，环形缓冲仍记录 |
| `logPayload` | `false` | 仅在 `debug` 级别下把消息载荷写入日志，生产环境保持关闭 |
| `sdkLogLevel` | `WARN` | SDK 侧日志级别 |
| `sdkConsoleLog` | `true` | 是否输出 SDK 控制台日志 |

排查问题时可用 `EmKit.exportLogs()` 导出日志文本，用 `EmKit.getLogText()` 取当前缓冲，用 `EmKit.clearLogs()` 清空。日志统一带 `[emkit:<模块>]` 前缀，便于过滤。

鸿蒙端请保持默认的 `WARN` 级别：`DEBUG` 级别下 SDK 会对二进制帧执行对象遍历，ArkTS 不支持该操作，会话同步会表现为「加载失败」。

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 状态与只读 Store | [状态与只读 Store](https://easemob-community-docs.easemob.com/uniapp/api/kit-state.html) |
| 日志与调试 API | [日志与调试](https://easemob-community-docs.easemob.com/uniapp/api/kit-logs.html) |
| 配置参考 | [配置参考](https://easemob-community-docs.easemob.com/uniapp/guide/config.html) |
| 主题与国际化 | [主题与国际化](uniappx_theme.html) |
| 设计变量与样式定制 | [设计变量与样式定制](uniappx_styling.html) |
| 常见问题 | [常见问题](uniappx_faq.html) |
