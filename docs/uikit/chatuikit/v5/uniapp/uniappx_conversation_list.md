---
title: 会话列表页
---

# 会话列表页

`em-conversation-page` 是会话列表整页组件，内置自绘导航栏、筛选 tab、搜索栏、连接状态条和会话行操作，并把「发起单聊」和「建群」两条入口一并闭环。组件自身不做路由跳转，用户选中会话后通过 `select` 事件交给宿主处理。

```vue
<template>
  <view class="page" :class="themeClass">
    <em-conversation-page @select="onSelect" />
  </view>
</template>

<script setup lang="ts">
import { useTheme } from '@/uni_modules/easemob-uikit-uni/libs'
import type { ConversationTypeValue } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()

function onSelect(conversationId: string, chatType: ConversationTypeValue) {
  uni.navigateTo({
    url: `/pages/chat/chat?conversationId=${conversationId}&chatType=${chatType}`
  })
}
</script>
```

`select` 同时携带 `conversationId` 与 `chatType`，宿主的聊天页必须按这两个参数进入会话，不要只按 ID 推断会话类型。

## 页面结构

| 区域 | 组成 | 说明 |
| :--- | :--- | :--- |
| 导航栏 | `em-nav-bar` | 标题默认取国际化文案，可用 `title` 覆盖；不显示返回箭头，右上角「+」为发起会话入口 |
| 连接状态条 | `em-connection-banner` | 展示重连中、已断开、被踢下线等状态，可用 `showConnectionBanner` 关闭 |
| 筛选 tab | `em-conversation-tabs` | 默认「全部 / 未读 / @我 / 单聊 / 群组」，顺序与显隐可配置 |
| 搜索栏 | `em-search-bar` | 默认显示，按名称、会话 ID 和最后一条消息摘要本地过滤 |
| 会话列表 | `em-conversation-item` | 首屏同步时显示骨架屏；长按会话行弹出置顶、免打扰、删除菜单 |
| 空态 | `em-empty` | 分 tab 使用不同文案；同步失败时在空态内提供「重试」 |
| 水印 | `em-watermark` | 传入 `watermark` 或 `#watermark` 插槽时渲染，覆盖内容区 |

## 能力

### 数据来源与同步

- 登录成功后，SDK 会同步会话、联系人与群数据，UIKit 把会话写入会话 store，列表随之更新。
- 主动刷新使用 `EmKit.syncConversations()`，登录后、从聊天页返回、下拉刷新等时机都可以调用。
- 进入单个会话使用 `EmKit.enterConversation(conversationId, chatType)`，聊天页已内置该调用。
- 会话列表页在 `autoSync` 为 `true`（默认）时会在挂载后自动同步一次；页面级 `onShow` 的刷新仍需宿主调用，组件拿不到页面生命周期。

### 会话操作

| 能力 | 说明 | 入口 |
| :--- | :--- | :--- |
| 置顶 | 置顶会话排在列表最前，置顶区间按置顶时间倒序 | 长按菜单、`EmKit.pinConversation()` |
| 免打扰 | 免打扰会话的未读降级为静默圆点 | 长按菜单、`EmKit.setConversationMuted()` |
| 删除 | 删除会话及其本地记录 | 长按菜单、`EmKit.deleteConversation()` |
| 清空消息 | 只清消息，保留会话 | `EmKit.clearConversationMessages()` |
| 未读清零 | 进入会话后自动清零；会话内继续收消息时按固定间隔合批提交清零请求 | `EmKit.clearConversationUnread()` |
| 草稿 | 退出会话保存草稿，列表优先展示草稿摘要 | 聊天页自动处理，`enableDraft` 可关闭 |
| @我提醒 | 群聊被 @ 时列表显示 @ 标记，摘要前置提醒文案 | 依赖 `ext.em_at_list` 协议 |
| 搜索 | 按会话名称、会话 ID、最后一条消息摘要本地过滤 | 会话列表页搜索栏 |
| 筛选 | 全部 / 未读 / @我 / 单聊 / 群组 | 会话列表页筛选 tab |
| 新建会话 | 发起单聊时本地插入会话，不产生空会话消息 | `EmKit.addConversation()` |

### 排序与展示回落

- 排序：置顶会话优先，非置顶会话按最后消息时间倒序；置顶区间内按置顶时间倒序。
- 名称回落：单聊取用户资料昵称、SDK 会话名、会话 ID；群聊取群数据层群名，缺失时回落 SDK 群名或群 ID。
- 头像回落：优先用户或群资料头像，缺失时由 `em-avatar` 生成文字占位。
- 时间：草稿时间与最后消息时间取较大值，按今天、昨天、本周、今年、更早五档格式化。
- 未读：普通会话展示数字徽标（`99+` 截断），免打扰会话展示静默圆点。

不要直接使用 SDK 会话快照的顺序渲染列表：快照会因资料刷新、最近访问等非消息因素重排，容易出现「进出会话后置顶顺序变了」。

### 未读与角标

```ts
import { useUnreadCounts, useConversationUnreadCount, useTabBarBadge } from '@/uni_modules/easemob-uikit-uni/libs'

const { conversationUnread, contactRequestUnread } = useUnreadCounts()
const unreadOfCurrent = useConversationUnreadCount(conversationId)

// 原生 tabBar 角标：pages.json 中的页面路径
const badge = useTabBarBadge({ tabBarPages: ['pages/conversation/conversation'] })
badge.sync()
```

`EmKit.conversationUnreadCount` 与 `EmKit.contactRequestUnreadCount` 提供非响应式快照，适合在事件回调里读取。未读数变化后需要同步 tabBar 角标时调用 `useTabBarBadge().sync()` 或 `syncTabBarBadges()`。

## Props

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `''` | 导航标题，空串回落国际化文案 |
| `showSearch` | `boolean` | `true` | 搜索栏显隐 |
| `showTabs` | `boolean` | `true` | 筛选 tab 栏显隐；设为 `false` 时无论 `tabs` 传什么都渲染不出 tab |
| `tabs` | `ConversationTabKeyValue[]` | 全部五项 | 筛选 tab 及顺序，传空数组等同隐藏 tab 栏 |
| `emptyText` | `string` | `''` | 空态文案，空串回落对应 tab 的默认文案；搜索无结果时始终使用搜索空态文案 |
| `autoSync` | `boolean` | `true` | 首次挂载自动拉取会话快照；设为 `false` 后由宿主自行控制同步时机 |
| `showConnectionBanner` | `boolean` | `true` | 顶部连接状态条显隐 |
| `avatarShape` | `'circle' \| 'square'` | 跟随全局配置 | 当前页面会话头像形状的局部覆盖 |
| `watermark` | `string \| EmWatermarkOptions` | 不渲染 | 组件级水印：字符串为文案，对象可调样式 |
| `customClass` / `customStyle` | `string` | `''` | 追加到根节点的 class / style |

## 事件

| 事件 | 参数 | 触发时机 |
| :--- | :--- | :--- |
| `select` | `conversationId: string`、`chatType: ConversationTypeValue` | 点击会话行；通过「+」新发起的单聊与新建的群聊也走该事件 |

## 插槽

| 插槽 | 作用域 | 说明 |
| :--- | :--- | :--- |
| `empty` | 无 | 整体替换空态区域，替换后不再显示内置的重试按钮 |
| `title-extra` | `{ item, name, ext }` | 会话标题右侧扩展位，可放业务标签或徽标 |
| `watermark` | `{ keyword }` | 整体替换水印层 |

## 自定义会话列表

会话列表页提供「开关 → 插槽 → 全局配置 → 样式变量」四层定制能力，多数需求不需要改组件源码。若四层都不满足，可以只用原子组件自行组装列表。

| 层次 | 适用需求 | 入口 |
| :--- | :--- | :--- |
| 开关 | 隐藏搜索、隐藏筛选 tab、固定 tab 顺序、关闭首次自动同步 | `em-conversation-page` 的 props |
| 插槽 | 替换空态、在会话标题旁加业务标签、替换水印 | `#empty`、`#title-extra`、`#watermark` |
| 全局配置 | 调整长按菜单、头像形状、草稿、主色等 | `EmKit.init()` 或 `setConfig()` |
| 样式变量 | 改背景、字号、气泡与主题色 | `--em-*` CSS 变量 |
| 原子组件 | 完全自绘列表结构与交互 | `em-search-bar`、`em-conversation-tabs`、`em-conversation-item` |

### 调整页面结构

只保留搜索与列表，隐藏筛选 tab：

```vue
<em-conversation-page :show-tabs="false" @select="onSelect" />
```

自定义 tab 及顺序，例如只保留「未读」和「群聊」：

```ts
import { CONVERSATION_TAB_KEY } from '@/uni_modules/easemob-uikit-uni/libs'

const tabs = [CONVERSATION_TAB_KEY.UNREAD, CONVERSATION_TAB_KEY.GROUP]
```

```vue
<em-conversation-page :tabs="tabs" empty-text="暂无相关会话" @select="onSelect" />
```

自行控制同步时机（例如登录页完成后再同步）：

```vue
<em-conversation-page :auto-sync="false" @select="onSelect" />
```

```ts
import { onShow } from '@dcloudio/uni-app'
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'

onShow(() => {
  EmKit.syncConversations().catch(() => {})
})
```

### 使用插槽扩展

在会话名称右侧展示业务标签。标签数据通过 `EmKit.setConversationPresentation()` 注入，再由 `#title-extra` 的自绘内容渲染：

```vue
<em-conversation-page @select="onSelect">
  <template #title-extra="{ ext }">
    <text v-if="ext?.tag" class="conv-tag">{{ ext.tag }}</text>
  </template>
</em-conversation-page>
```

整体替换空态（替换后不再显示内置「重试」按钮，需要时自行实现）：

```vue
<em-conversation-page @select="onSelect">
  <template #empty>
    <view class="conv-empty">
      <text>还没有会话，去通讯录选择一位同事开始聊天</text>
    </view>
  </template>
</em-conversation-page>
```

### 调整全局配置

会话长按菜单项与顺序由 `conversationMenuKeys` 控制，可在初始化时传入，也可在运行期用 `setConfig` 修改：

```ts
import { EmKit, setConfig } from '@/uni_modules/easemob-uikit-uni/libs'

EmKit.init({
  appkey: 'your-appkey',
  conversationMenuKeys: ['pin', 'delete'],
  avatarShape: 'square',
  primaryColor: '#007aff'
})

// 运行期修改（不持久化，重启后回到初始化配置）
setConfig({ conversationMenuKeys: ['delete'] })
```

可用的会话菜单项为 `pin`、`mute`、`delete`。全局主色 `primaryColor` 会写入 `--em-primary-color`，影响 tab 激活态、未读徽标、自己发送的气泡等所有主色位置。

### 覆盖样式变量

先引入变量文件，再把要覆盖的 `--em-*` 变量以内联样式绑定到组件外层的包裹节点上。变量按明暗主题分别定义在 `.em-theme-light` / `.em-theme-dark`，页面根节点必须绑定 `useTheme().themeClass`；变量绑在内层节点，不要与 `themeClass` 写在同一个节点上。

```vue
<template>
  <view class="page" :class="themeClass">
    <view class="stage" :style="brandVars">
      <em-conversation-page @select="onSelect" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { useTheme } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
const brandVars = '--em-conversation-list-bg: #f7f8fa; --em-badge-bg: #ff6b00; --em-divider-color: #eceef2;'
</script>

<style>
@import '@/uni_modules/easemob-uikit-uni/libs/style/variables.css';

.page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.stage {
  flex: 1;
  min-height: 0;
}
</style>
```

常用变量：`--em-conversation-list-bg`（列表背景）、`--em-primary-color`（主色）、`--em-badge-bg` / `--em-badge-text`（未读徽标）、`--em-text-primary` / `--em-text-secondary`（名称与摘要）、`--em-divider-color`（分隔线）。完整变量表见[设计变量](https://easemob-community-docs.easemob.com/uniapp/guide/design-tokens.html)，覆盖方式与平台限制见[设计变量与样式定制](uniappx_styling.html)。

蒸汽模式下 CSS 只支持 class 与分组选择器，App 端按 class 声明的变量覆盖不可靠，因此优先用内联变量。组件的 `custom-class` 只适合在 H5 与小程序追加页面级类名，`custom-style` 会拼到组件根节点（与 `themeClass` 同节点），需要覆盖主题变量时优先使用上面的包裹节点写法。

### 用原子组件自行组装

如果需要完全不同的列表结构（例如按组织架构分组），可以只保留数据能力，自绘列表。`em-conversation-item` 只负责展示，名称、头像与时间等展示字段由宿主装配：

```vue
<template>
  <view class="page" :class="themeClass">
    <em-search-bar v-model="keyword" placeholder="搜索会话" />
    <scroll-view class="list" scroll-y>
      <em-conversation-item
        v-for="entry in entries"
        :key="entry.item.conversationId"
        :item="entry.item"
        :name="entry.name"
        :avatar="entry.avatar"
        :time-text="entry.timeText"
        :draft="entry.draft"
        :has-at-me="entry.hasAtMe"
        @click="onSelect"
      />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { EmKit, useTheme } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
const keyword = ref('')

const entries = computed(() =>
  EmKit.conversations.items
    .filter(item => item.lastMessageText.includes(keyword.value))
    .map(item => ({
      item,
      name: item.name !== '' ? item.name : item.conversationId,
      avatar: item.avatar,
      timeText: '', // 时间格式化由宿主决定，可参考组件内置的五档规则
      draft: null,
      hasAtMe: false
    }))
)

function onSelect(conversationId: string) {
  uni.navigateTo({ url: `/pages/chat/chat?conversationId=${conversationId}&chatType=singleChat` })
}
</script>
```

自组装时以下能力需要宿主自行补齐：名称与头像回落链、置顶优先排序、未读与草稿展示、长按菜单、空态与首次同步骨架。建议先用页面组件，只替换确实需要改动的部分。

## 默认行为与边界

- 组件在挂载时读取会话 store，不缓存自己的会话副本；删除、置顶、免打扰在组件内完成后即时反映。
- `autoSync` 只负责首次同步，从聊天页或详情页返回时的刷新需要宿主在 `onShow` 中调用 `EmKit.syncConversations()`。
- 搜索只过滤本地已同步会话，不检索服务端历史消息；筛选与搜索可以叠加。
- 删除会话只删本地会话记录与消息，不影响服务端历史；清空消息会保留会话本身。
- 未登录时页面展示登录空态，宿主应跳转登录页；判断登录请用 `EmKit.state.userId === ''`，不要用连接状态。
- 水印只覆盖内容区，不含弹层与 tabBar；点击不拦截。
- 当前版本支持 Android、iOS、鸿蒙、H5 与微信小程序，五端使用同一套布局与交互。

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 会话列表页完整契约 | [社区文档站 · 会话列表页](https://easemob-community-docs.easemob.com/uniapp/guide/pages-conversation.html) |
| 会话 API 与常量 | [会话 API](https://easemob-community-docs.easemob.com/uniapp/api/kit-conversations.html) |
| 会话类型与常量 | [会话类型与常量](https://easemob-community-docs.easemob.com/uniapp/api/types-conversations.html) |
| 消息与扩展协议 | [消息与扩展协议](https://easemob-community-docs.easemob.com/uniapp/guide/messaging.html) |
| 聊天页 | [聊天页](uniappx_chat.html) |
| 组件总览 | [组件总览与选型](uniappx_components.html) |
