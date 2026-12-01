---
title: 聊天页
---

# 聊天页

`em-chat-page` 是单聊与群聊共用的聊天整页组件。进入页面即完成会话进入、历史消息拉取、滚动到底部与未读清零，并内置引用、撤回、编辑、置顶、失败重发、@提及、群公告、键盘避让和草稿等能力。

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
import { CONVERSATION_TYPE, useTheme } from '@/uni_modules/easemob-uikit-uni/libs'
import type { ConversationTypeValue } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
const conversationId = ref('')
const chatType = ref<ConversationTypeValue>(CONVERSATION_TYPE.SINGLE_CHAT)

onLoad((query) => {
  conversationId.value = (query?.['conversationId'] ?? '') as string
  chatType.value = query?.['chatType'] === CONVERSATION_TYPE.GROUP_CHAT
    ? CONVERSATION_TYPE.GROUP_CHAT
    : CONVERSATION_TYPE.SINGLE_CHAT
})

function onOpenInfo(id: string) {
  uni.navigateTo({ url: `/pages/chat-info/chat-info?conversationId=${id}&chatType=${chatType.value}` })
}

function onBack() {
  // 默认 autoBack=true，组件已自行 navigateBack
}
</script>
```

`conversationId` 与 `chatType` 均为必填。`chatType` 只接受 `singleChat` 与 `groupChat`，其它值按单聊处理；单聊专属能力（对方正在输入、单聊已读回执）与群聊专属能力（群成员数、群公告、@提及、群已读回执）按该参数分流。

## 页面结构

| 区域 | 组成 | 说明 |
| :--- | :--- | :--- |
| 导航栏 | `em-nav-bar` | 标题默认取对端昵称或群名，可用 `title` 覆盖；右侧详情入口受 `showAction` 控制 |
| 连接状态条 | `em-connection-banner` | 展示重连、断开、被踢状态 |
| 业务横幅 | `#banner` 插槽 | 固定在导航栏与群公告条之间，不随消息滚动 |
| 群公告条 | 内置 | 仅群聊且公告非空时显示，超出一行可展开全文 |
| 置顶消息条 | `em-pinned-bar` | 会话内存在置顶消息且消息菜单包含置顶项时显示，支持展开、定位和取消置顶 |
| 消息列表 | `scroll-view` | 自上而下加载历史消息；消息间隔超过阈值时插入时间分隔，阈值由 `timeDividerInterval` 配置 |
| 输入栏 | `em-chat-inputbar` | 文本、语音、表情、图片、拍摄、视频、文件，以及引用条与快捷回复 |
| 消息气泡 | `em-*-message` | 文本、图片、语音、视频、文件与复合消息各由独立组件渲染 |
| 水印 | `em-watermark` | 覆盖导航栏到消息列表区域，不含输入栏与弹层 |

## 消息类型

| 类型 | 常量 | 发送入口 | 说明 |
| :--- | :--- | :--- | :--- |
| 文本 | `text` | `EmKit.sendText()` | 支持引用、@提及与业务扩展字段 |
| 图片 | `image` | `EmKit.sendImage()` | 发送中显示上传进度蒙层 |
| 语音 | `audio` | `EmKit.sendAudio()` | 录制有最长时长限制，超时自动结束；播放全局互斥 |
| 视频 | `video` | `EmKit.sendVideo()` | 内置全屏播放器 |
| 文件 | `file` | `EmKit.sendFile()` | 需宿主注入附件能力，否则文件入口隐藏 |
| 自定义 | `custom` | `EmKit.sendCustom()` | 卡片类业务消息的统一通道 |
| 复合消息 | `multi_body` | 仅接收展示 | 一个气泡内多分段有序排列，不提供发送入口 |
| 本地通知 | `notice` | `EmKit.insertLocalNotice()` | 只写入本地消息列表，不发服务端 |

位置消息目前只作为复合消息的分段展示，独立位置消息会显示为不支持的类型占位。

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

// 参数依次为：会话 ID、会话类型、文本、引用信息、@ 成员、业务扩展
await EmKit.sendText(conversationId, 'singleChat', '你好', undefined, ['userId1'], { orderId: 'A001' })
await EmKit.sendImage(conversationId, 'singleChat', imageFile)
await EmKit.sendAudio(conversationId, 'singleChat', filePath, 6)
await EmKit.sendVideo(conversationId, 'singleChat', videoFile)
await EmKit.sendFile(conversationId, 'singleChat', file)
```

`sendText` 的第 4 个参数是引用信息，第 5 个参数是 @ 的成员 ID 数组，第 6 个参数是业务扩展字段。业务扩展与 UIKit 内部 key 合并时内部 key 优先，不要占用 `msgQuote`、`emQuote`、`em_at_list`。

## 消息操作

| 操作 | 说明 | 入口 |
| :--- | :--- | :--- |
| 复制 | 复制文本类消息内容 | 长按菜单 |
| 引用 | 生成引用信息并带入下一条消息 | 长按菜单、`makeQuote()` |
| 编辑 | 仅文本消息，可编辑次数有上限 | 长按菜单、`modifyTextMessage()` |
| 撤回 | 发送后有时限内可撤回 | 长按菜单、`recallMessage()` |
| 置顶 | 会话内置顶消息，聊天页展示置顶条 | 长按菜单、`pinMessage()` / `unpinMessage()` |
| 下载 | 下载附件到本地 | 长按菜单、`downloadAttachment()` |
| 删除 | 删除本地消息记录 | 长按菜单、`deleteMessage()` / `deleteLocalMessage()` |
| 重发 | 发送失败后重新发送同一条本地消息 | 点击失败消息、`resendMessage()` |

撤回时限、可编辑次数等参数由常量与配置决定，具体数值以社区文档站的[消息类型与常量](https://easemob-community-docs.easemob.com/uniapp/api/types-messages.html)与[配置参考](https://easemob-community-docs.easemob.com/uniapp/guide/config.html)为准。宿主可通过 `EmKit.init()` 的 `recallTimeLimit` 调整撤回时限，通过 `enableReEdit` 控制是否开启编辑能力。

### 引用与 @ 协议

引用消息发送时同时写入两个扩展字段：

| 字段 | 用途 |
| :--- | :--- |
| `ext.msgQuote` | 主协议，字段为 `msgID`、`msgPreview`、`msgSender`、`msgType`，可选 `msgThumbUrl` |
| `ext.emQuote` | 兼容字段，用于与早期 uni 版本互通 |

接收侧优先解析 `msgQuote`，旧消息回落 `emQuote`。使用 `EmKit.makeQuote(message)` 可以从消息生成引用信息，保证两套字段结构一致。

@提及写入 `ext.em_at_list`（被 @ 的用户 ID 数组），与 Vue 版协议互通。发送前会过滤已不在群内的成员；昵称含空格时，气泡内高亮只到第一个空格。

### 已读回执

- 单聊已读回执默认开启（`enableReadReceipt: true`），群聊已读回执默认关闭（`enableGroupReadReceipt: false`）。
- 已读态图标默认不展示（`showReadStatus: false`），开启后自己发送的消息会显示已读标记。
- 群聊回执需要服务端能力，并会产生额外的人数查询；开启后用 `EmKit.refreshGroupReadCounts()` 刷新已读人数。
- 运行时可用 `EmKit.isReadReceiptEnabled()` 与 `EmKit.isGroupReadReceiptEnabled()` 查询当前开关。

## 输入栏

| 能力 | 默认 | 说明 |
| :--- | :--- | :--- |
| 文本发送 | 开启 | `sendOnReturn` 控制回车直接发送还是换行 |
| 语音 | 开启 | 录制有最长时长限制，超时自动结束并按正常语音发送；H5 不支持录制，入口自动隐藏 |
| 表情 | 开启 | 内置表情集，支持整字素退格（emoji 组合字符一次删完） |
| 图片 | 开启 | 相册选择，App 与小程序支持拍摄 |
| 拍摄 | 开启 | H5 退化为选择文件 |
| 视频 | 开启 | 选择后带封面与时长发送 |
| 文件 | 开启 | 仅宿主注入附件能力后可用 |

以上能力均可通过 `inputFeatures` 在全局或单个聊天页关闭。

草稿默认开启，退出会话时保存，重新进入回填；会话列表优先展示草稿摘要。「对方正在输入」仅单聊生效，输入节流与超时时间由 `typingThrottle`、`typingTimeout` 控制。消息间隔超过 `timeDividerInterval` 时插入时间分隔。

## Props

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `conversationId` | `string` | 必填 | 单聊为对端用户 ID，群聊为群 ID |
| `chatType` | `ConversationTypeValue` | 必填 | `singleChat` 或 `groupChat` |
| `title` | `string` | `''` | 导航标题覆盖，空串回落昵称链（单聊昵称 → 用户 ID，群聊群名 → 群 ID） |
| `showNavBar` | `boolean` | `true` | 顶部自绘导航栏显隐；设为 `false` 后连接条与消息区上移占满原区域 |
| `showBack` | `boolean` | `true` | 导航栏返回箭头显隐；聊天页作为根页时可关闭 |
| `showAction` | `boolean` | `true` | 右上角详情入口显隐；设为 `false` 时由宿主完全接管信息页 |
| `autoBack` | `boolean` | `true` | 点击返回时是否由组件执行 `uni.navigateBack`；设为 `false` 时只触发 `back` |
| `showConnectionBanner` | `boolean` | `true` | 连接状态条显隐 |
| `showMemberCount` | `boolean` | `true` | 群成员数副标题显隐，仅群聊生效；与「对方正在输入」两态互斥 |
| `senderNameMode` | `EmSenderNameMode` | `'always'` | 群聊气泡上方发送者昵称行模式，仅群聊生效 |
| `showAnnouncement` | `boolean` | `true` | 群公告条显隐，仅群聊生效 |
| `enableMention` | `boolean` | `true` | @提及链路开关，仅群聊生效 |
| `peerName` / `peerAvatar` | `string` | `''` | 单聊对端业务昵称与头像覆盖，空串不注入 |
| `avatarShape` | `'circle' \| 'square'` | 跟随全局配置 | 当前页面头像形状的局部覆盖 |
| `inputFeatures` | `Partial<EmInputFeatures>` | 跟随全局配置 | 按字段覆盖输入栏功能（语音、表情、图片、拍摄、视频、文件、回车发送） |
| `messageMenuKeys` | `MessageMenuKeyValue[]` | 跟随全局配置 | 传入时整体替换长按菜单项与顺序 |
| `quickReplies` | `EmQuickReply[]` | `[]` | 输入栏上方常用语胶囊条 |
| `quickReplyMode` | `'fill' \| 'send'` | `'fill'` | 常用语点击行为：填入草稿或直接发送 |
| `extraMessageMenus` | `EmMessageMenuExtra[]` | `[]` | 长按菜单追加的业务动作，命中时触发 `message-menu` |
| `watermark` | `string \| EmWatermarkOptions` | 不渲染 | 组件级水印 |
| `customClass` / `customStyle` | `string` | `''` | 追加到根节点的 class / style |

## 事件

| 事件 | 参数 | 说明 |
| :--- | :--- | :--- |
| `back` | 无 | 点击返回箭头；`autoBack` 为 `true` 时组件已执行返回，事件仍会触发 |
| `open-info` | `conversationId: string` | 点击右上角详情入口，由宿主接线跳转聊天信息页 |
| `unauthorized` | 无 | 当前未登录，页面展示登录空态 |
| `send` / `recall` / `delete` | `message: EmMessageItem` | 发送、撤回、删除完成后通知宿主，业务动作已在组件内完成 |
| `mention-click` | `userId: string` | 点击气泡内 @ 片段，默认无行为 |
| `message-menu` | `key: string`、`message: EmMessageItem` | 命中 `extraMessageMenus` 中的业务菜单项 |

## 插槽

| 插槽 | 作用域 | 说明 |
| :--- | :--- | :--- |
| `title` | `{ name, ext, conversationId }` | 整块替换导航栏标题 |
| `banner` | 无 | 导航栏下方的业务横幅，建议高度 44～56px |
| `pinned-bar` | `{ rows, expanded, toggleExpand, locate, unpin }` | 整体接管置顶消息条 |
| `empty` | 无 | 消息为空时的空态 |
| `stream-message` | `{ message }` | 接管 AI 流式消息气泡，见[AI 流式消息](uniappx_ai_stream.html) |
| `image-message` | `{ message, preview, longPress }` | 接管图片气泡 |
| `custom-message` | `{ message }` | 渲染 `sendCustom` 发送的自定义消息 |
| `watermark` | `{ conversationId }` | 整体替换水印层 |
| `input-toolbar` | 无 | 消息列表与输入栏之间的业务入口条，随键盘上移 |
| `input-bar` | 输入栏作用域对象 | 整栏替换默认输入栏 |
| `emoji-panel` | 无 | 只替换表情面板内容区 |

`#input-bar` 与 `#input-toolbar` 是否有内容在组件实例创建时确定，运行期不要动态增删；`#input-bar` 的作用域对象包含输入、发送、录音、面板开合等约 30 个字段，接入前请查阅[聊天页完整契约](https://easemob-community-docs.easemob.com/uniapp/guide/pages-chat.html)。

## 自定义聊天页

聊天页把可裁剪的区块都做成了开关与插槽：先尝试用 props 关掉不需要的部分，再用插槽替换局部，最后才考虑整栏或整页自绘。

| 层次 | 适用需求 | 入口 |
| :--- | :--- | :--- |
| 开关 | 去掉导航栏、详情入口、群公告、@提及、成员数副标题 | `em-chat-page` 的 props |
| 输入栏配置 | 关闭语音、拍摄、视频、文件、回车发送，调整长按菜单与常用语 | `inputFeatures`、`messageMenuKeys`、`quickReplies` |
| 插槽 | 业务横幅、输入栏上方的业务入口条、标题、空态、单条消息渲染 | `#banner`、`#input-toolbar`、`#title`、`#empty` 等 |
| 整栏自绘 | 输入栏完全换成业务自己的交互 | `#input-bar` |
| 自定义消息 | 卡片、订单、处方等业务消息 | `EmKit.sendCustom()` + `#custom-message` |
| 样式变量 | 气泡颜色、圆角、间距、页面背景 | `--em-*` CSS 变量 |

### 隐藏页面区块

```vue
<em-chat-page
  :conversation-id="conversationId"
  :chat-type="chatType"
  :show-nav-bar="false"
  :show-announcement="false"
  :enable-mention="false"
  :show-member-count="false"
  @open-info="onOpenInfo"
/>
```

`showNavBar` 为 `false` 时，连接条与消息区上移占满原导航区域，适合宿主已有全局导航的场景；`showAction` 为 `false` 时隐藏右上角详情入口，由宿主自行提供会话设置入口；`autoBack` 为 `false` 时组件只触发 `back`，由宿主决定退场动画或拦截。

### 调整输入栏与长按菜单

页面级 `inputFeatures` 按字段覆盖全局配置，只影响当前聊天页：

```vue
<em-chat-page
  :conversation-id="conversationId"
  :chat-type="chatType"
  :input-features="{ voice: false, camera: false, video: false, sendOnReturn: true }"
/>
```

可配置字段为 `voice`、`emoji`、`image`、`camera`、`video`、`file`、`sendOnReturn`。关闭「文件」时该入口隐藏；未注册附件能力时文件入口默认也不可用。

调整长按菜单，只保留复制、引用与删除：

```ts
const messageMenuKeys = ['copy', 'quote', 'delete']
```

```vue
<em-chat-page :conversation-id="conversationId" :chat-type="chatType" :message-menu-keys="messageMenuKeys" />
```

菜单可用项为 `copy`、`quote`、`edit`、`pin`、`download`、`recall`、`resend`、`delete`。置顶条仅在菜单包含 `pin` 时出现。

### 使用插槽扩展

在消息列表与输入栏之间加入业务入口条（跟随键盘上移，不占输入栏高度）：

```vue
<em-chat-page :conversation-id="conversationId" :chat-type="chatType">
  <template #input-toolbar>
    <view class="composer-bar">
      <text class="composer-item" @click="sendOrderCard">发送订单</text>
      <text class="composer-item" @click="sendQuickPhrase">常用语</text>
    </view>
  </template>
</em-chat-page>
```

在导航栏下方加入不随消息滚动的业务横幅：

```vue
<em-chat-page :conversation-id="conversationId" :chat-type="chatType">
  <template #banner>
    <view class="case-banner">订单 #20241126001 · 运输中</view>
  </template>
</em-chat-page>
```

`#banner` 建议高度 44～56px，不超过视口高度的四分之一。`#title` 可整块替换导航标题，作用域含 `name`、`ext`、`conversationId`。插槽内容的有无在组件实例创建时确定，不要在运行期动态增删插槽。

### 整栏自绘输入栏

`#input-bar` 会完全替换默认输入栏，组件不再渲染内置输入框，但消息列表、键盘避让与面板联动仍由页面负责。作用域对象提供输入值、焦点、语音模式、录音手势、面板开合与发送等约 30 个字段，完整字段表见[聊天页完整契约](https://easemob-community-docs.easemob.com/uniapp/guide/pages-chat.html)。

```vue
<em-chat-page :conversation-id="conversationId" :chat-type="chatType">
  <template #input-bar="scope">
    <view class="my-inputbar">
      <input v-model="scope.input" @confirm="scope.sendText" />
      <button @click="scope.sendText">发送</button>
    </view>
  </template>
</em-chat-page>
```

自绘输入栏需要自行处理录音权限、面板高度、语音与文字切换等细节；仅调整已有输入栏时，优先使用 `#emoji-panel` 或 `inputFeatures`，不要整栏替换。

### 渲染自定义消息

业务消息统一走 `sendCustom`：`params` 只放字符串（随消息下发），结构化数据放 `ext` 由接收方自行解析：

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

await EmKit.sendCustom(conversationId, 'singleChat', 'orderCard', {
  orderId: '20241126001',
  status: 'shipping'
}, {
  order: { title: '冬季外套', price: '¥399', cover: 'https://example.com/cover.png' }
})
```

接收端用 `#custom-message` 按 `customEvent` 渲染，未命中的自定义消息回落到内置占位文案：

```vue
<em-chat-page :conversation-id="conversationId" :chat-type="chatType">
  <template #custom-message="{ message }">
    <view v-if="message.customEvent === 'orderCard'" class="order-card">
      <text>{{ message.customParams?.orderId }}</text>
    </view>
  </template>
</em-chat-page>
```

自定义消息的扩展字段不要占用 UIKit 内部 key：`ext.msgQuote`、`ext.emQuote`（引用协议）与 `ext.em_at_list`（@ 协议）由组件读写，业务写入会被覆盖。

### 追加业务长按菜单

在默认菜单之后追加业务动作，命中时由宿主处理：

```ts
const extraMessageMenus = [
  { key: 'view-order', text: '查看订单', icon: 'list-bullet' }
]
```

```vue
<em-chat-page
  :conversation-id="conversationId"
  :chat-type="chatType"
  :extra-message-menus="extraMessageMenus"
  @message-menu="onMessageMenu"
/>
```

### 覆盖气泡与页面样式

把气泡相关变量以内联样式绑定到聊天页外层包裹节点：

```vue
<template>
  <view class="page" :class="themeClass">
    <view class="stage" :style="bubbleVars">
      <em-chat-page :conversation-id="conversationId" :chat-type="chatType" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { useTheme } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
const bubbleVars = [
  '--em-chat-bg: #f5f6f8',
  '--em-bubble-bg-self: #007aff',
  '--em-bubble-text-self: #ffffff',
  '--em-bubble-bg-other: #ffffff',
  '--em-bubble-radius: 12px',
  '--em-bubble-padding-x: 12px',
  '--em-bubble-padding-y: 8px'
].join(';')
</script>
```

输入栏、面板与弹层不参与气泡变量，需要单独覆盖 `--em-input-bg`、`--em-chat-panel-height` 等变量。App 端按 class 声明变量不可靠，也不要使用后代选择器穿透组件内部。完整变量与覆盖方式见[设计变量与样式定制](uniappx_styling.html)。

## 默认行为与边界

- **进入会话**：组件挂载时调用 `EmKit.enterConversation()` 并加载首页历史消息，滚动到底部；当前会话的未读在进入后清零。
- **导航与退场**：`autoBack` 为 `true`（默认）时组件自行返回；需要拦截退场（表单未保存、埋点）时设为 `false`，只监听 `back` 事件。
- **未登录**：未登录时页面渲染登录空态并触发 `unauthorized`，宿主据此跳转登录页。
- **消息操作**：长按消息弹出菜单，默认包含复制、引用、编辑、置顶、下载、撤回、重发、删除；撤回有时限、编辑有次数上限、置顶条预览有长度截断。
- **发送失败**：点击失败消息弹出重发与删除菜单，重发复用本地消息记录。
- **草稿与输入态**：退出会话时保存草稿，重新进入回填；群聊输入过程中展示 @ 选人面板。
- **群聊差异**：群公告、成员数副标题、发送者昵称行、@提及与群已读回执仅群聊生效；单聊展示「对方正在输入」与已读态。
- **列表刷新**：组件不处理页面级 `onShow`，从聊天信息页返回后的会话状态刷新由宿主自行调用。

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 聊天页完整契约 | [社区文档站 · 聊天页](https://easemob-community-docs.easemob.com/uniapp/guide/pages-chat.html) |
| 消息与扩展协议 | [消息与扩展协议](https://easemob-community-docs.easemob.com/uniapp/guide/messaging.html) |
| 消息类型与常量 | [消息类型与常量](https://easemob-community-docs.easemob.com/uniapp/api/types-messages.html) |
| 发送消息 API | [发送消息](https://easemob-community-docs.easemob.com/uniapp/api/kit-messages.html) |
| AI 流式消息 | [AI 流式消息](uniappx_ai_stream.html) |
| 多场景接入 | [多场景接入](uniappx_scenarios.html) |
| 聊天信息与群资料 | [聊天信息与群资料](uniappx_chat_info.html) |
