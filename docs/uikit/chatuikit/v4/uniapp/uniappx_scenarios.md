---
title: 多场景接入
---

# 多场景接入

不做会话列表，从业务入口直接进入 1v1 会话（或多客服群聊），并把订单号、病例、职位、商品这类业务上下文带进聊天页；同时按业务需要改标题、加固定业务条、加卡片消息、加常用话术和长按动作。这是客服、医疗、招聘、二手交易等场景的典型接入方式。

## 接入模型

四个场景共享同一模型：宿主服务端为终端用户签发环信 token，客户端完成初始化与登录后，业务页直接 `navigateTo` 到含 `em-chat-page` 的自建页面。

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

// 1) 应用启动时初始化（appkey 只在 init 传一次）
EmKit.init({ appkey: 'your-appkey', primaryColor: '#009EFF' })

// 2) 拿到服务端签发的 userId + token 后登录
await EmKit.login({ userId: 'user-123', token: 'server-signed-token' })

// 3) 业务入口直进聊天页（对端 = 客服 / 医生 / HR / 卖家 userId）
uni.navigateTo({ url: '/sub-im/pages/chat/chat?conversationId=peer-user-id&chatType=singleChat' })
```

两个接入细节：

- **就绪门**：`EmKit.init` 返回后，SDK 模块可能仍在异步加载（微信小程序分包）。渲染聊天 UI 前可先 `await EmKit.whenReady()` 出加载态；`em-chat-page` 自身也有就绪门，历史与发送方法会等待就绪。
- **easycom**：页面级组件需要宿主 `pages.json` 配一条 custom 规则；原子组件（`em-avatar`、`em-badge` 等）走插件内置 easycom，零配置。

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

聊天页自带 `em-nav-bar`，页面样式需关闭原生导航（`navigationStyle: "custom"`，App 再加 `app-plus.titleNView: false`），否则出现双标题栏。页面根节点给 `height: 100%` 与 flex 链。

## 聊天页封装模板

自建页面只做路由参数解包与事件接线，聊天能力全部由 `em-chat-page` 提供：

```vue
<!-- pages/chat/chat.uvue -->
<template>
  <view class="page" :class="themeClass">
    <em-chat-page
      v-if="conversationId !== ''"
      :conversation-id="conversationId"
      :chat-type="chatType"
      :title="bannerTitle"
      :show-action="false"
      @send="onSend"
    >
      <!-- 固定业务条：不随消息滚动（医疗病情摘要 / 招聘职位 / 交易商品） -->
      <template #banner>
        <view class="biz-banner">
          <text class="biz-banner__title">{{ bannerTitle }}</text>
          <text class="biz-banner__desc">{{ bannerDesc }}</text>
        </view>
      </template>
    </em-chat-page>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { EmKit, CONVERSATION_TYPE, useTheme } from '@/uni_modules/easemob-uikit-uni/libs'
import type { ConversationTypeValue, EmMessageItem } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
const conversationId = ref('')
const chatType = ref<ConversationTypeValue>(CONVERSATION_TYPE.SINGLE_CHAT)
const bannerTitle = ref('在线客服')
const bannerDesc = ref('服务单号 SO-20261020-001')

onLoad((query) => {
  // 只看是否已登录：断网重连中不踢回登录页，SDK 会自行重连
  if (EmKit.state.userId === '') {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  conversationId.value = (query?.['conversationId'] ?? '') as string
  chatType.value = query?.['chatType'] === CONVERSATION_TYPE.GROUP_CHAT
    ? CONVERSATION_TYPE.GROUP_CHAT
    : CONVERSATION_TYPE.SINGLE_CHAT
  // 业务覆盖层不会被后续 SDK 资料同步冲掉
  EmKit.setUserPresentation(conversationId.value, { nickname: '在线客服', avatarUrl: '' })
})

function onSend(message: EmMessageItem): void {
  // 消息已由组件发出，这里只做埋点或业务联动
}
</script>
```

要点：

- `conversationId` / `chatType` 必填；单聊 `singleChat`，群聊 `groupChat`。
- `title` 覆盖导航标题（空串回落默认昵称链：单聊昵称 > userId，群聊群名 > groupId）；`showAction` 默认 `true`，为 `false` 时隐藏右上角详情入口，业务信息页由宿主接管。
- `#banner` 位于 nav-bar 与群公告条之间，高度与样式由宿主自管（建议 44–56px，不超过窗口高度 1/4）。

## 四个业务扩展点

聊天页预留了四个业务扩展点，无需改组件源码：

| 扩展点 | 用途 | 入口 |
| :--- | :--- | :--- |
| 顶部横幅 | 订单状态、病情摘要、职位信息 | `#banner` 插槽 |
| 输入栏上方入口条 | 发送订单卡片、常用语、快捷动作 | `#input-toolbar` 插槽 |
| 长按菜单 | 查看订单、查看处方等业务动作 | `extraMessageMenus` + `@message-menu` |
| 自定义消息 | 卡片、表单、结构化业务消息 | `EmKit.sendCustom()` + `#custom-message` |

### 业务上下文与卡片消息

文本消息携带业务 ext：

```ts
await EmKit.sendText(conversationId, 'singleChat', '请帮我查一下订单', undefined, undefined, {
  orderId: '20241126001',
  source: 'order-detail'
})
```

自定义卡片消息（`params` 只放字符串随消息下发，结构化数据放 `ext`）：

```ts
await EmKit.sendCustom(conversationId, 'singleChat', 'orderCard', {
  orderId: '20241126001'
}, {
  order: { title: '冬季外套', price: '¥399' }
})
```

```vue
<em-chat-page
  :conversation-id="conversationId"
  :chat-type="chatType"
  :extra-message-menus="[{ key: 'view-order', text: '查看订单' }]"
  @message-menu="onMessageMenu"
>
  <template #custom-message="{ message }">
    <view v-if="message.customEvent === 'orderCard'" class="order-card">
      <text>{{ message.customParams?.orderId }}</text>
    </view>
  </template>
</em-chat-page>
```

自定义消息的 `ext` 不要占用 `msgQuote`、`emQuote`、`em_at_list` 三个内部字段。

### 输入栏业务入口

```vue
<em-chat-page :conversation-id="conversationId" :chat-type="chatType">
  <template #input-toolbar>
    <view class="composer-bar">
      <text class="composer-item" @click="sendOrderCard">发送订单</text>
      <text class="composer-item" @click="sendTicket">发工单</text>
      <text class="composer-item" @click="openQuickReplies">常用语</text>
    </view>
  </template>
</em-chat-page>
```

入口条随键盘上移，不占输入栏高度。高频发卡入口建议直接放这里，而不是塞进长按菜单。

### 会话页改造点

不使用会话列表时，业务页自己承担入口展示；需要会话列表时，可以按以下点改造：

| 改造点 | 方式 |
| :--- | :--- |
| 顶部业务条 | `#banner` 插槽 |
| 导航标题与详情入口 | `title` / `showAction` |
| 系统提示消息 | `EmKit.insertLocalNotice()` / `insertGroupNotice()` |
| 快捷回复 | `quickReplies` / `quickReplyMode` |
| 业务长按动作 | `extraMessageMenus` |
| 业务资料注入 | `setUserPresentation` / `setGroupPresentation` / `setConversationPresentation` |

## 四场景配方

| 场景 | 推荐组合 | 多人服务形态 |
| :--- | :--- | :--- |
| 客服 | `title="在线客服"` + `:show-action="false"` + `sendText` ext 带来源/订单 + `sendCustom('serviceTicket' / 'refundReview')` 工单与退款卡 + `quickReplies` 话术 + `insertLocalNotice` 转接提示 + AI 流式回复 | 共享客服账号单聊；需要区分坐席时用群聊 |
| 医疗 | `#banner` 病情摘要 + 图片/文件报告（App 需注册附件能力）+ `sendCustom('medicalCase' / 'prescription')` 病例与处方卡 + 已读回执 + `extraMessageMenus`「查看处方」 | 真群，保留昵称行区分主治与助手 |
| 招聘 | `#banner` 职位条 + 简历文件 + `sendCustom('interviewInvite' / 'phoneExchange')` 邀约与手机号交换卡 + `quickReplies` 常用语 | 单聊即可 |
| 二手交易 | `#banner` 商品条 + `sendCustom('productCard' / 'priceOffer')` + `insertLocalNotice` 交易状态 + `extraMessageMenus`「查看订单」 | 买卖单聊；平台仲裁可用三人群 |

位置消息尚未内置独立类型：把经纬度放进 `sendCustom` 的 `ext`，由宿主卡片渲染。

## 平台边界

| 能力 | H5 移动端 | 微信小程序 | App |
| :--- | :--- | :--- | :--- |
| 图片/拍照 | 可用 | 可用 | 可用 |
| 文件（PDF / 简历）发送 | 可用 | 可用 | 需宿主注册附件 provider 且当前可用；未注册或不可用时入口隐藏 |
| 文件打开 / 下载 | 未接入，文件气泡为纯展示 | 同左 | 同左 |
| 录音与语音消息 | 仅接收播放（录音入口隐藏） | 可用 | 可用 |
| 视频消息 | 可发送与播放（浏览器文件选择） | 可发送与播放（内置全屏播放器） | 同小程序 |
| 软键盘避让 | 浏览器自管 | 输入栏按键盘高度上推 | 输入栏按键盘高度上推 |

平台能力差异由 `PLATFORM_CAPABILITIES`（`videoPreview` / `filePick` / `fileOpen`）集中判定，其中 `filePick` 只表示是否有内置选择器。宿主判断当前能否选择文件应使用 `EmKit.canPickAttachment`（或响应式 `canPickAttachment()`）。

## 示例工程

示例工程的「IM 场景实验室」用同一套 `em-chat-page` 组合出 6 种业务页面：在线客服、医患沟通、二手交易、招聘沟通、家校沟通与兴趣社群，覆盖业务横幅、场景标题、隐藏详情入口、快捷回复、业务长按动作和输入栏业务入口。完整 Demo 与运行方式见[体验 Uniapp X Demo](demo_uniappx.html)。

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 多场景接入完整说明 | [社区文档站 · 多场景接入](https://easemob-community-docs.easemob.com/uniapp/guide/multi-scenario.html) |
| 聊天页 | [聊天页](uniappx_chat.html) |
| 消息与扩展协议 | [消息与扩展协议](https://easemob-community-docs.easemob.com/uniapp/guide/messaging.html) |
| AI 流式消息 | [AI 流式消息](uniappx_ai_stream.html) |
| 设计变量与样式定制 | [设计变量与样式定制](uniappx_styling.html) |
| 平台能力与差异 | [平台能力与差异](uniappx_platform.html) |
