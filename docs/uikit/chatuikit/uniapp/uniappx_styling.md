---
title: 设计变量与样式定制
---

# 设计变量与样式定制

UIKit 的全部视觉值（颜色、间距、圆角、字号、气泡、文件图标底色等）都以 CSS 自定义属性形式提供，宿主可以按品牌与业务需要覆盖它们，而不必改组件源码。本页说明变量命名、常用变量、覆盖通道与平台限制；完整变量清单以社区文档站为准。

变量定义在 `uni_modules/easemob-uikit-uni/libs/style/variables.css`；主题由根节点上的 `.em-theme-light` / `.em-theme-dark` 两个 class 承载，通过 `useTheme().themeClass` 绑定。

```vue
<template>
  <view class="page" :class="themeClass">
    <em-conversation-page />
  </view>
</template>

<script setup lang="ts">
import { useTheme } from '@/uni_modules/easemob-uikit-uni/libs'

const { themeClass } = useTheme()
</script>

<style>
@import '@/uni_modules/easemob-uikit-uni/libs/style/variables.css';

.page {
  display: flex;
  flex-direction: column;
  height: 100%;
}
</style>
```

主题切换与暗色模式机制见[主题与国际化](uniappx_theme.html)，品牌色初始化参数见配置参考。

## 命名规则

```text
--em-<域>-<属性>[-<档位>]
```

- 前缀恒为 `--em-`；域用短横线分段，全小写（`bubble`、`file-icon`、`conversation-list`）。
- 颜色变量按「语义」命名，不按色值命名：用 `--em-text-secondary`，不要新增 `--em-gray-600`。
- 阶梯类变量用数字档位且与数值同序（`--em-spacing-1` = 4px … `--em-spacing-7` = 48px）。
- 同一语义在明暗两套里同名，值不同。

## 常用变量

### 主色与功能色

| 变量 | 用途 | 亮色 | 暗色 |
| :--- | :--- | :--- | :--- |
| `--em-primary-color` | 品牌主色（选中、链接、@提及、焦点态） | `#33B1FF` | `#33B1FF` |
| `--em-primary-hover` | 主色按下 / 悬停 | `#00A1FF` | `#007ECC` |
| `--em-success-color` | 成功 | `#16A34A` | `#09C26F` |
| `--em-warning-color` | 警告 | `#FFAA19` | `#FFAB00` |
| `--em-danger-color` | 危险 / 错误 | `#FF3355` | `#FF3333` |
| `--em-mention-color` | 气泡内 @提及高亮 | `#33B1FF` | `#33B1FF` |

`--em-primary-color` 是唯一会被 `EmKit.init({ primaryColor })` 改写的变量；其余主色派生值（hover 等）保持不变。

### 文字、背景与边框

| 变量 | 用途 |
| :--- | :--- |
| `--em-text-primary` / `--em-text-secondary` / `--em-text-tertiary` | 正文、次要信息、弱化说明 |
| `--em-text-inverse` | 强调色/彩色底上的文字 |
| `--em-icon-muted` | 弱化图标、输入提示图标 |
| `--em-bg-base` / `--em-bg-secondary` / `--em-bg-tertiary` | 页面基础底、次级容器、三级容器 |
| `--em-bg-elevated` / `--em-bg-hover` / `--em-bg-active` | 浮层、按下态、选中态 |
| `--em-control-bg` / `--em-switch-off-bg` | 控件填充、Switch 关闭态 |
| `--em-border-color` / `--em-border-light` / `--em-divider-color` | 常规边框、浅边框、分割线 |

### 气泡与消息

| 变量 | 用途 |
| :--- | :--- |
| `--em-bubble-bg-other` / `--em-bubble-text-other` | 对方气泡底与文字 |
| `--em-bubble-bg-self` / `--em-bubble-text-self` | 己方气泡底与文字 |
| `--em-bubble-text-self-secondary` | 己方气泡内次要文字 |
| `--em-message-chip-bg` | 时间分隔条、撤回提示等胶囊底 |
| `--em-quote-line-color` | 引用卡竖线 |
| `--em-chat-bg` / `--em-input-bg` / `--em-input-border-color` | 聊天页消息区、输入栏、输入框描边 |
| `--em-conversation-list-bg` | 会话列表底 |

> `--em-bubble-bg-self` 在亮色下不跟随 `--em-primary-color`（设计上固定为品牌蓝 `#009EFF`）。需要己方气泡随品牌色变化时，同时覆盖这两个变量。

### 状态、徽标与遮罩

| 变量 | 用途 |
| :--- | :--- |
| `--em-badge-bg` / `--em-badge-text` | 未读数 / 红点底与文字（独立于 danger） |
| `--em-empty-icon-color` / `--em-empty-text-color` | 空状态图标与文案 |
| `--em-mask-color` | 弹层遮罩、视频时长胶囊底 |
| `--em-skeleton-bubble-self` | 聊天页首屏骨架的己方气泡 |

### 间距、圆角与排版

| 变量 | 值 | 用途 |
| :--- | :--- | :--- |
| `--em-spacing-1` … `--em-spacing-7` | `4px` … `48px` | 间距阶梯（4/8/12/16/24/32/48） |
| `--em-radius` | `8px` | 通用圆角（卡片、按钮、引用块） |
| `--em-bubble-radius` | `16px` | 气泡圆角（带尖角侧） |
| `--em-bubble-radius-square` | `8px` | 气泡靠头像侧的小圆角 |
| `--em-file-card-radius` | `12px` | 文件卡圆角 |
| `--em-input-radius` | `999px` | 单行输入框胶囊 |
| `--em-font-size-9` … `--em-font-size-20` | `9px` … `20px` | 字号阶梯 |
| `--em-font-weight-regular` / `medium` / `semibold` / `bold` | `400` / `500` / `600` / `700` | 字重 |
| `--em-lineheight-tight` / `normal` / `relaxed` | `1.25` / `1.5` / `1.75` | 行高 |
| `--em-cell-height` | `64px` | 会话/联系人列表行高 |
| `--em-bubble-padding-x` / `--em-bubble-padding-y` | `14px` / `12px` | 文本气泡内边距 |
| `--em-chat-panel-height` | `240px` | 输入栏 emoji / 媒体面板高度 |

完整颜色、尺寸、文件图标底色变量见[社区文档站 · 设计变量](https://easemob-community-docs.easemob.com/uniapp/guide/design-tokens.html)。

## 覆盖方式

变量之外还有三条通道：`custom-style`（单实例内联样式）、`custom-class`（单实例类名）与具名插槽（整区替换）。推荐顺序是：**品牌主色用 `primaryColor` → 局部换肤用内联变量 → 单实例微调用 `custom-style` → 整区替换用插槽**。

### 品牌主色：优先用 primaryColor

```ts
EmKit.init({ appkey: 'your-appkey', primaryColor: '#0F8CFF' })
```

`primaryColor` 会写入 `--em-primary-color`：页面级组件把它内联在根节点上（子树继承），H5 同时写到 `documentElement`。这是改品牌色最省事也最稳妥的路径。

需要更完整的品牌适配（例如气泡也换色）时，在页面根节点**内层**追加一个包裹节点绑定内联变量（内联变量不要与 `themeClass` 同节点：App 端同节点的 class 变量会顶掉内联变量）：

```vue
<template>
  <view class="page" :class="themeClass">
    <view class="page__brand" :style="brandStyle">
      <!-- 页面内容 -->
    </view>
  </view>
</template>

<script setup lang="ts">
const brandStyle = '--em-primary-color: #0F8CFF; --em-primary-hover: #0A78DB; --em-bubble-bg-self: #0F8CFF;'
</script>

<style>
.page__brand {
  display: flex;
  flex-direction: column;
  flex: 1;
  height: 0;
}
</style>
```

### 局部覆盖：写自己的 class

:::warning
**App 端注意**：class 方式覆盖变量与主题类（`.em-theme-*`）是同名单类选择器，胜负取决于各组件样式合并后的声明顺序，App（uni-app x）端宿主无法控制该顺序，可能出现覆盖不生效。App 端请改用上一条的内联 `:style` 绑定变量；class 方式在 H5 与微信小程序可用。
:::

覆盖变量不需要 `!important`，只要让自定义 class 与主题类落在同一节点（同名特异性时按声明顺序，后声明的生效）：

```vue
<view class="page" :class="[themeClass, isDark ? 'my-brand--dark' : 'my-brand']">
  <em-conversation-page />
</view>
```

```css
@import '@/uni_modules/easemob-uikit-uni/libs/style/variables.css';

.my-brand {
  --em-primary-color: #0F8CFF;
  --em-bg-secondary: #F5F8FF;
}

.my-brand--dark {
  --em-primary-color: #4DA3FF;
  --em-bg-secondary: #1B2430;
}
```

### 单实例：custom-style 与 custom-class

所有组件都支持 `custom-style`（拼到组件根节点）与 `custom-class`（追加类名）。例如只改某一个聊天气泡：

```vue
<em-chat-page
  :conversation-id="conversationId"
  :chat-type="chatType"
  custom-style="--em-bubble-bg-self: #007aff; --em-bubble-radius: 12px;"
/>
```

`custom-class` 只适合在 H5 与小程序追加页面级类名；App 端需要覆盖主题变量时优先使用内联变量或包裹节点。

### 整区替换：具名插槽

页面组件的 `#banner`、`#input-toolbar`、`#custom-message`、`#empty`、`#watermark` 等插槽可以直接替换一整块 UI，具体作用域见各页面文档：[聊天页](uniappx_chat.html)、[会话列表页](uniappx_conversation_list.html)、[通讯录与好友](uniappx_contacts.html)。

### 聊天气泡定制示例

只改某一个聊天页的气泡颜色、圆角与内边距：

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

输入栏、面板与弹层不参与气泡变量，需要单独覆盖 `--em-input-bg`、`--em-chat-panel-height` 等变量。

## App 端样式限制

| 约束 | 表现 | 规避方式 |
| :--- | :--- | :--- |
| 只有 class 选择器 | 标签选择器、`*`、后代选择器不可用 | 所有样式挂在 class 上，不穿透组件内部 |
| 无 CSS 继承 | 父节点 `color` / `font-size` 不会下传 | 逐 class 显式声明 |
| 不支持伪元素与 CSS 动画 | `::before` / `::after`、`@keyframes` 不生效 | 用真实节点 + JS 定时器 |
| `calc()` 与 CSS 变量组合受限 | `calc(Npx * var(--x))` 类写法不可靠 | 直接写死 px 值或拆成多个 class |
| 不支持 `color-mix()` | 半透明派生色不可用 | 明暗各写一份字面量 |
| 字体族无效 | webfont 栈不生效 | 使用系统字体 |

## 注意事项

- 页面根节点必须绑定 `themeClass`，否则 `--em-*` 变量取不到值，用到它们的 CSS 属性会整条失效。
- 内联变量不要与 `themeClass` 写在同一个节点；在页面内层包裹节点上绑定。
- 文字样式在组件内必须同时给 `textClass` 与 `textStyle`；宿主自绘文本也建议走 `em-text`，避免跨端差异。
- 覆盖变量时按语义改（`--em-text-secondary`），不要新增色值变量；升级插件时语义变量更稳定。
- 图标字体与国际化词条始终全量打包，改样式不会减小包体积；包体积的杠杆在页面清单，见[小程序分包与按需接入](uniappx_packaging.html)。

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 设计变量完整清单 | [社区文档站 · 设计变量](https://easemob-community-docs.easemob.com/uniapp/guide/design-tokens.html) |
| 样式定制完整说明 | [社区文档站 · 样式定制](https://easemob-community-docs.easemob.com/uniapp/guide/styling.html) |
| 主题与国际化 | [主题与国际化](uniappx_theme.html) |
| 组件总览与选型 | [组件总览与选型](uniappx_components.html) |
| 平台能力与差异 | [平台能力与差异](uniappx_platform.html) |
