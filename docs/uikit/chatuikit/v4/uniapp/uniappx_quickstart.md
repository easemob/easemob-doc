---
title: 快速开始
---

# 快速开始

本文从空工程开始，完成插件安装、页面配置、初始化、登录，直到会话列表与聊天页可以收发消息。目标读者是已有一个 uni-app x（Vue 3、蒸汽模式）工程的开发者；具体版本号与环境要求以社区文档站为准。

> **支持范围**：仅支持 uni-app x 蒸汽模式。经典 uni-app 与 vdom 模式不在支持范围，差异见[产品概述](uniappx_overview.html)。

:::tip
本 UIKit 由社区开发者发起并维护，环信官方收录并在本手册中推荐。维护方式与反馈渠道见[产品概述 · 维护方与支持](uniappx_overview.html#维护方与支持)。
:::

如果希望由 AI 编程工具代做本文步骤，可先安装仓库的接入技能包，再由 Agent 按技能执行，见[使用 Skills 接入](uniappx_skills.html)。

## 前置条件

| 项 | 要求 |
| :--- | :--- |
| 开发工具 | HBuilderX + uni-app x，需支持蒸汽模式 |
| 环信 | 已创建 App Key，并能从业务服务端签发用户 Token |
| 端 | Android、iOS、鸿蒙、H5 与微信小程序均可；各端最低系统见[设备与端差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform-devices.html) |

工具链、SDK 与各端的版本要求会随插件迭代调整，开始前请先核对社区文档站的[前置条件](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html)。

App Key 可以放在前端，**用户 Token 必须由业务服务端签发**，不要把 App Secret 或长期 Token 写进代码和仓库。

## 安装插件与 SDK

```bash
cd your-uniapp-x-project
# 版本以插件 package.json 的 peerDependencies 为准
npm install "easemob-websdk@<插件要求的版本>"
```

把 `easemob-uikit-uni/` 放进宿主工程的 `uni_modules/` 目录：可以从插件市场导入，也可以直接拷贝仓库中的 `uni_modules/easemob-uikit-uni`。

`easemob-websdk` 是 peer 依赖，需要精确锁版。插件版本与 SDK 版本的对应关系见插件 `package.json` 的 `peerDependencies`，也可以查看社区文档站的[更新日志](https://easemob-community-docs.easemob.com/uniapp/guide/changelog.html)。升级前先看更新日志与对应版本的发布说明。

## 配置 pages.json

页面级组件位于 `components/pages/`，默认 easycom 不会扫描到，需要补一条 custom 规则：

```json
{
  "easycom": {
    "autoscan": true,
    "custom": {
      "^em-([a-z-]+)-page$": "@/uni_modules/easemob-uikit-uni/components/pages/em-$1-page/em-$1-page.vue"
    }
  }
}
```

原子组件（`em-avatar`、`em-text` 等）走插件内置 easycom，零配置。

聊天页与聊天信息页自带导航栏，宿主要关闭原生导航，并禁止页面整体回弹：

```json
{
  "path": "pages/chat/chat",
  "style": {
    "navigationStyle": "custom",
    "disableScroll": true
  }
}
```

- `disableScroll` 需要逐页设置，写在 `globalStyle` 中无效。鸿蒙深色页面如果没有关闭该行为，上下拖动时可能露出白色窗口底色。
- 需要使用页面级下拉刷新的页面不要开启 `disableScroll`。

## 设置页面高度

页面白屏与输入栏消失最常见的原因是根节点没有确定高度。会话页与聊天页的根节点必须撑满页面，并保证父级 flex 链完整：

```css
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
```

聊天页内部的消息区是 `flex: 1` 且高度为 0 的滚动容器，根节点没有高度时会被内容压成 0，表现为整页空白。

## 初始化

`initTheme()` 要早于首屏；`EmKit.init()` 是同步的，内部会异步加载 SDK 并注册 Manager。登录、同步会话等业务调用会自动等待就绪。

```vue
<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'
import { EmKit, initTheme } from '@/uni_modules/easemob-uikit-uni/libs'

onLaunch(() => {
  initTheme()

  EmKit.init({
    appkey: 'your-appkey',
    // Token 约 80% 生命周期时触发，返回新 Token，UIKit 自动续期
    onTokenWillExpire: async () => {
      const res = await uni.request({
        url: 'https://your-api.example.com/im/token',
        method: 'POST'
      })
      return (res.data as Record<string, string>).token
    },
    // SDK 已因 Token 过期断开：这里跳登录页
    onTokenExpired: () => {
      uni.reLaunch({ url: '/pages/login/login' })
    }
  })
})
</script>
```

- `EmKit.init()` 每个应用进程只生效一次，`appkey` 固定。登出后直接重新登录，不要再次初始化；切换 appkey 需要重启应用进程。
- 需要展示「正在加载消息服务」占位态时，先 `await EmKit.whenReady()`。
- 判断未登录请使用 `EmKit.state.userId === ''`，不要用 `status !== 'online'`：断网重连期间状态会短暂离开 `online`。

## 登录

登录页从业务服务端拿到用户 ID 与 Token 后调用登录，成功后进入会话列表：

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

async function login(userId: string, token: string) {
  try {
    await EmKit.login({ userId, token })
    uni.reLaunch({ url: '/pages/conversation/conversation' })
  } catch (e) {
    uni.showToast({ title: '登录失败，请重试', icon: 'none' })
  }
}

async function logout() {
  await EmKit.logout()
  uni.reLaunch({ url: '/pages/login/login' })
}
```

用户 ID 中的大写字母会被转为小写。不要把 Token 明文写入本地存储，生产环境建议使用平台安全存储或每次启动重新换取。

## 会话列表页

```vue
<template>
  <view class="page" :class="themeClass">
    <em-conversation-page @select="onSelect" />
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { EmKit, useTheme } from '@/uni_modules/easemob-uikit-uni/libs'
import type { ConversationTypeValue } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()

function ensureLogin(): boolean {
  if (EmKit.state.userId === '') {
    uni.reLaunch({ url: '/pages/login/login' })
    return false
  }
  return true
}

onLoad(() => {
  ensureLogin()
})

onShow(() => {
  // 从聊天页或二级页返回时补一次同步
  if (ensureLogin()) EmKit.syncConversations().catch(() => {})
})

function onSelect(conversationId: string, chatType: ConversationTypeValue) {
  uni.navigateTo({
    url: `/pages/chat/chat?conversationId=${conversationId}&chatType=${chatType}`
  })
}
</script>

<style>
@import '@/uni_modules/easemob-uikit-uni/libs/style/variables.css';

.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--em-conversation-list-bg);
}
</style>
```

会话列表页默认在挂载后自动拉取会话快照（`auto-sync` 默认 `true`），从聊天页返回后的刷新仍需宿主在 `onShow` 中调用。

## 聊天页

```vue
<template>
  <view class="page" :class="themeClass">
    <em-chat-page
      v-if="conversationId !== ''"
      :conversation-id="conversationId"
      :chat-type="chatType"
      @open-info="onOpenInfo"
      @back="onBack"
    />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { CONVERSATION_TYPE, EmKit, useTheme } from '@/uni_modules/easemob-uikit-uni/libs'
import type { ConversationTypeValue } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
const conversationId = ref('')
const chatType = ref<ConversationTypeValue>(CONVERSATION_TYPE.SINGLE_CHAT)

onLoad((query) => {
  if (EmKit.state.userId === '') {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  conversationId.value = (query?.['conversationId'] ?? '') as string
  chatType.value = query?.['chatType'] === CONVERSATION_TYPE.GROUP_CHAT
    ? CONVERSATION_TYPE.GROUP_CHAT
    : CONVERSATION_TYPE.SINGLE_CHAT
})

function onOpenInfo(id: string) {
  uni.navigateTo({ url: `/pages/chat-info/chat-info?conversationId=${id}&chatType=${chatType.value}` })
}

function onBack() {
  // 默认 autoBack=true，组件已自行返回；需要拦截退场时传 :auto-back="false" 并在此处理
}
</script>

<style>
@import '@/uni_modules/easemob-uikit-uni/libs/style/variables.css';

.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--em-chat-bg);
}
</style>
```

聊天页进入后会自动完成会话进入、历史消息拉取、滚动到底部、未读清零，并处理已读回执、草稿、键盘避让、引用、撤回与重发。

## 运行到五端

| 端 | 操作 |
| :--- | :--- |
| H5 | 用 HBuilderX 发行到 Web，或参考示例工程执行 `bash scripts/uni.sh build web`，再对 `unpackage/dist/build/web` 做静态伺服。`dev web` 不转换 `.uts` 入口，浏览器会白屏 |
| 微信小程序 | 声明页面后构建 `mp-weixin`，用微信开发者工具导入产物；SDK 需要分包，见[集成 UIKit](uniappx_integration.html) |
| Android / iOS | 用 HBuilderX 运行到真机。两个端都要在 `manifest.json` 的 `distribute.modules` 中显式声明 `uni-websocket`，否则发行包无法建立长连接 |
| 鸿蒙 | 在 HBuilderX 中运行到鸿蒙真机，需要 DevEco Studio 与签名配置 |

H5 的 history 路由需要服务端回退到 `index.html`。微信小程序使用跨分包 `require` 加载 SDK，对基础库版本有要求，接入方式见[微信小程序 SDK 分包](https://easemob-community-docs.easemob.com/uniapp/guide/weapp-sdk-subpackage.html)。

如果引入 `easemob-websdk` 后报 `Identifier "h" has already been declared`，这是 HBuilderX 编译链的已知问题，与 UIKit 业务代码无关。在宿主工程根目录的 `vite.config.ts` 中忽略 `h` 的自动导入即可，受影响的版本范围与更多说明见[常见问题](https://easemob-community-docs.easemob.com/uniapp/guide/faq.html)：

```ts
import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

export default defineConfig({
  plugins: [uni({ autoImportOptions: { ignore: ['h'] } })]
})
```

## 验证接入结果

| 检查项 | 验证方式 |
| :--- | :--- |
| 初始化与登录 | 使用同一应用下的两个用户分别登录，登录后会话列表不出现登录空态 |
| 连接状态 | 断网后恢复，连接状态条能从重连中回到正常，不需要重新登录 |
| 单聊与群聊 | 两个用户互发消息；群聊前先确认双方都在群内 |
| 消息能力 | 依次发送文本、图片、语音、视频与文件，检查发送中、成功、失败与重发 |
| 会话状态 | 检查未读数、置顶、免打扰、删除与草稿是否符合预期 |
| Token 续期 | 缩短 Token 有效期，确认到期前自动续期，过期后能跳回登录页 |

如果界面有数据但消息收发失败，先检查 App Key、用户 Token、网络与连接状态；如果页面空白，先检查根节点高度与 `disableScroll`。

## 延伸阅读

| 主题 | 社区文档站 |
| :--- | :--- |
| 完整接入步骤与逐端说明 | [Quick Start：从空工程到收发消息](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html) |
| 核心概念与架构 | [核心概念与架构](https://easemob-community-docs.easemob.com/uniapp/guide/concepts.html) |
| 页面指南 | [会话列表页](https://easemob-community-docs.easemob.com/uniapp/guide/pages-conversation.html)、[聊天页](https://easemob-community-docs.easemob.com/uniapp/guide/pages-chat.html) |
| 组件参考 | [组件总览与选型](https://easemob-community-docs.easemob.com/uniapp/guide/components.html) |
