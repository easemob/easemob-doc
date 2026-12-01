---
title: 初始化
---

# 初始化

初始化分两步：先初始化主题，再初始化 UIKit。UIKit 初始化是同步的，内部异步加载 SDK 并注册各 Manager；登录、同步会话等业务调用会自动等待就绪。

```ts
import { EmKit, initTheme } from '@/uni_modules/easemob-uikit-uni/libs'

// App.uvue 的 onLaunch 中
initTheme()

EmKit.init({
  appkey: 'your-appkey',
  onTokenWillExpire: async () => {
    const res = await uni.request({ url: 'https://your-api.example.com/im/token', method: 'POST' })
    return (res.data as Record<string, string>).token
  },
  onTokenExpired: () => {
    uni.reLaunch({ url: '/pages/login/login' })
  }
})
```

## 配置项

### 身份与 SDK

| 配置 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `appkey` | `string` | 必填 | 环信 App Key，初始化后不可更改 |
| `sdkInitOptions` | `EmSdkInitOptions` | 见说明 | 透传给 SDK 的初始化选项；默认同步会话、联系人、群数据 |
| `enableDeviceInfo` | `boolean` | `true` | 是否自动注入设备信息（deviceId、登录扩展信息） |
| `deviceId` | `string` | 自动生成并持久化 | 自定义设备标识；同一进程内需与首次一致 |
| `devicePlatform` | `number` | 不注入 | 自定义操作系统平台标识，取值 1～100 的整数 |
| `sdkLoader` | `() => Promise<unknown>` | 内置跨分包加载 | 仅微信小程序生效，用于自管分包或预下载 |
| `sdkModule` | `unknown` | 无 | 宿主已加载的 SDK 模块，与 `sdkLoader` 二选一 |

### Token 与登录

| 配置 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `onTokenWillExpire` | `() => string \| Promise<string>` | 无 | Token 约 80% 生命周期时触发，返回非空新 Token 后自动续期 |
| `onTokenExpired` | `() => void` | 无 | Token 已过期且连接断开时触发，UIKit 同时把连接状态置为 `closed` |

未实现 `onTokenWillExpire` 时，Token 到期只会输出警告，需要宿主自行调用 `EmKit.renewToken()`。

### UI 行为

> 下表列出配置项与用途。涉及数值的默认值（撤回时限、输入状态节流与超时、时间分隔间隔、流式合批间隔）会随版本调整，以社区文档站的[配置参考](https://easemob-community-docs.easemob.com/uniapp/guide/config.html)为准。

| 配置 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `enableDraft` | `boolean` | `true` | 草稿能力 |
| `enableTyping` | `boolean` | `true` | 单聊「对方正在输入」 |
| `enableReEdit` | `boolean` | `true` | 文本消息编辑能力 |
| `enableGroupNameEdit` | `boolean` | `true` | 群名称编辑入口 |
| `recallTimeLimit` | `number` | 见配置参考 | 撤回时限（毫秒） |
| `typingThrottle` / `typingTimeout` | `number` | 见配置参考 | 输入状态节流与超时（毫秒） |
| `timeDividerInterval` | `number` | 见配置参考 | 消息时间分隔间隔（毫秒） |
| `enableReadReceipt` | `boolean` | `true` | 单聊已读回执 |
| `showReadStatus` | `boolean` | `false` | 已读态图标展示 |
| `enableGroupReadReceipt` | `boolean` | `false` | 群聊已读回执与已读人数 |
| `messageStatus` | `EmMessageStatusPresentation` | 左侧、内置图标 | 发送状态的呈现位置、图标与文案 |
| `enableStreamMessage` | `boolean` | `true` | AI 流式消息 |
| `streamThrottle` | `number` | 见配置参考 | 流式分片合批间隔（毫秒） |

### 输入栏与菜单

| 配置 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `inputFeatures` | `Partial<EmInputFeatures>` | 全部开启 | 语音、表情、图片、拍摄、视频、文件、回车发送，字段级合并 |
| `messageMenuKeys` | `MessageMenuKeyValue[]` | 常用项全开 | 消息长按菜单项与顺序，可用项以类型定义为准 |
| `conversationMenuKeys` | `ConversationMenuKeyValue[]` | 置顶、免打扰、删除 | 会话长按菜单项与顺序 |
| `contactMenuKeys` | `ContactMenuKeyValue[]` | 备注、删除 | 联系人长按菜单项与顺序 |
| `emojiList` | `string[]` | 内置表情集 | 表情面板数据源 |

### 主题、语言与日志

| 配置 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `locale` | `EmLocaleName` | 跟随系统 | 传值时立即切换并持久化 |
| `primaryColor` | `string` | `''` | 品牌主色，写入 `--em-primary-color` |
| `avatarShape` | `'circle' \| 'square'` | `'circle'` | 全局头像形状 |
| `logLevel` | `'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'` | `'info'` | UIKit 日志级别 |
| `logPayload` | `boolean` | `false` | 是否在 `debug` 级别记录消息载荷 |
| `sdkLogLevel` | `'DEBUG' \| 'WARN' \| 'ERROR'` | `'WARN'` | SDK 日志级别 |
| `sdkConsoleLog` | `boolean` | `true` | 是否输出 SDK 控制台日志 |

## 生命周期约束

1. **每个应用进程只初始化一次**：`appkey` 固定，重复调用不会重建 client，也不会重放初始化配置。
2. **登出后重新登录**：调用 `EmKit.logout()` 后直接 `EmKit.login()`，不要再次 `EmKit.init()`。
3. **切换 appkey 必须重启进程**：SDK 没有提供销毁实例的能力。
4. **设备标识保持一致**：同一进程内 `deviceId`、`devicePlatform` 与 `sdkInitOptions` 要与首次传入一致。
5. **未初始化直接调用会失败**：依赖 SDK 的入口在未初始化时会被拒绝，并提示先调用 `EmKit.init()`。
6. **在线前提由库内保证**：发送消息、拉取历史等操作在离线时会等待连接，超时后按未登录或网络超时返回错误。

运行期修改 UI 配置不要再次 `init`，使用 `setConfig`：

```ts
import { setConfig } from '@/uni_modules/easemob-uikit-uni/libs'

setConfig({ inputFeatures: { voice: false }, showReadStatus: true })
```

`setConfig` 只修改内存中的配置，不持久化，重启后回到初始化值。

## 就绪状态

`EmKit.whenReady()` 在 SDK 模块加载完成并完成 client 初始化后 resolve，**不代表已登录或已联网**。需要展示「正在加载消息服务」占位态时等待它：

```ts
await EmKit.whenReady()
```

未初始化就调用会 reject 并提示先调用 `EmKit.init()`。

## 登录与 Token

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

await EmKit.login({ userId: 'user-id', token: 'user-token' })
await EmKit.logout()
```

- 用户 ID 中的大写字母会被统一转为小写。
- 登录成功后 UIKit 会拉取自己的资料、好友与群快照，会话与联系人数据随 SDK 同步写入 store。
- 需要手动续期时调用 `EmKit.renewToken(token)`，返回新的 Token 与过期时间。
- 不要把 Token 明文写入本地存储；生产环境使用平台安全存储或每次启动重新换取。

## 连接状态

`EmKit.state` 是只读的响应式对象：

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `status` | `'idle' \| 'connecting' \| 'reconnecting' \| 'online' \| 'closed'` | 连接状态 |
| `appkey` | `string` | 当前应用 App Key |
| `userId` | `string` | 当前登录用户，空串表示未登录 |
| `reason` | `string` | 最近一次连接事件原因（SDK 原值） |
| `errorCode` | `number` | 最近一次断开或重连失败的错误码 |
| `reconnecting` / `reconnectAttempt` | `boolean` / `number` | 是否重连中与已尝试次数 |
| `networkOnline` | `boolean \| null` | 系统网络状态，`null` 表示未知 |
| `kicked` / `kickCode` | `boolean` / `number` | 是否被踢下线与对应错误码 |

登录判断请使用 `EmKit.state.userId === ''`。被踢下线时 `kicked` 为 `true`，可据此提示并回到登录页。

## 延伸阅读

| 主题 | 社区文档站 |
| :--- | :--- |
| 初始化与生命周期 API | [初始化与生命周期](https://easemob-community-docs.easemob.com/uniapp/api/kit-lifecycle.html) |
| 状态与只读 Store | [状态与只读 Store](https://easemob-community-docs.easemob.com/uniapp/api/kit-state.html) |
| 配置参考 | [配置参考](https://easemob-community-docs.easemob.com/uniapp/guide/config.html) |
| 核心概念与架构 | [核心概念与架构](https://easemob-community-docs.easemob.com/uniapp/guide/concepts.html) |
