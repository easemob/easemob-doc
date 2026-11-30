---
title: 集成 UIKit
---

# 集成 UIKit

本文说明把 Uniapp X UIKit 接入宿主工程的工程侧工作：插件放置、easycom、页面注册、样式引入、原生导航、模块与权限、小程序分包。初始化与登录见[初始化](uniappx_initialization.html)。

:::tip
本 UIKit 由社区开发者发起并维护，环信官方收录并在本手册中推荐；维护方式与反馈渠道见[产品概述 · 维护方与支持](uniappx_overview.html#维护方与支持)。版本节奏与升级说明以仓库发布记录为准。
:::

## 选择接入方式

| 方式 | 适用场景 | 说明 |
| :--- | :--- | :--- |
| 插件市场导入 | 常规接入 | 在 DCloud 插件市场导入 `easemob-uikit-uni`，HBuilderX 会写入 `uni_modules/` |
| 拷贝目录 | 需要改源码或锁定版本 | 把仓库中的 `uni_modules/easemob-uikit-uni` 整体复制进宿主的 `uni_modules/` |
| 使用单聊模板 | 只需要一个聊天页 | 仓库 `templates/chat-only` 已含登录恢复、单聊页、小程序 SDK 分包与构建脚本 |

无论哪种方式，`easemob-websdk` 都需要宿主自行安装，且版本与插件要求一致：

```bash
# 版本以插件 package.json 的 peerDependencies 为准
npm install "easemob-websdk@<插件要求的版本>"
```

插件版本与 SDK 版本的对应关系见社区文档站的[更新日志](https://easemob-community-docs.easemob.com/uniapp/guide/changelog.html)。

也可以把本节工作交给 AI 编程工具：UIKit 仓库附带接入技能包，安装后由 Agent 按 `SKILL.md` 完成插件放置、easycom、页面声明与小程序分包。安装方式见[使用 Skills 接入](uniappx_skills.html)。

## 目录与 easycom

原子组件位于 `components/`，插件已内置 easycom 规则，模板里直接写标签即可。页面组件位于 `components/pages/`，需要在宿主 `pages.json` 中补一条 custom 规则：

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

该规则只匹配 `*-page` 形式的组件。`em-create-group-modal` 以及聊天信息页内部的组合件不在 easycom 范围内，需要使用方显式 `import`。

## 只声明要用的页面

UIKit 不会预置页面清单：`pages.json` 声明了哪些页面，就只有哪些页面参与编译。只做会话列表就不要声明聊天页，产物里也不会出现聊天页的组件与依赖。

| 声明的页面 | 带入的组件数（含依赖，去重后） |
| :--- | :--- |
| 仅会话列表 | 16 |
| 会话列表 + 聊天 | 27 |
| 会话列表 + 聊天 + 聊天信息 | 28 |
| 再加入通讯录、好友列表、好友申请、群组 | 33 |

需要注意，运行期开关不能减小包体积：`inputFeatures`、`messageMenuKeys`、`conversationMenuKeys`、`emojiList` 只影响渲染与交互，被关掉的能力仍然在包里。聊天页会把全部消息类型静态引入，当前无法只打包部分消息类型。

原子组件可以深路径导入，不会引入 `libs`、store 与 `EmKit`；只有页面组件与 `EmKit` 门面会引入完整运行时。

按需接入的完整清单与包体积说明见[按需接入与包体积](https://easemob-community-docs.easemob.com/uniapp/guide/on-demand.html)。

## 引入样式

页面需要引入设计变量文件，并在根节点绑定主题类：

```vue
<template>
  <view class="page" :class="themeClass">
    <em-conversation-page @select="onSelect" />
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

- 变量分 `--em-*` 两类：与主题无关的间距、字号、圆角，以及按明暗主题分别定义的颜色。
- 页面根节点必须绑定 `themeClass`，App 端没有 `:root`，漏绑会导致变量取值失败。
- 组件内部样式按页面隔离。跨端覆盖样式优先使用内联变量，不要用后代选择器穿透组件内部。

样式定制的完整规则见[样式定制](https://easemob-community-docs.easemob.com/uniapp/guide/styling.html)。

## 原生导航与页面回弹

聊天页与聊天信息页自带导航栏（含安全区与小程序胶囊避让）。若保留原生导航会出现双标题栏：

```json
{
  "path": "pages/chat/chat",
  "style": {
    "navigationStyle": "custom",
    "disableScroll": true,
    "app-plus": { "titleNView": false }
  }
}
```

- `navigationStyle: "custom"` 对蒸汽端生效；`app-plus.titleNView` 只对经典 App 端生效，写上是为了兼容旧配置。
- `disableScroll` 禁止宿主页面整体回弹，需要逐页设置，写在 `globalStyle` 中无效。
- 需要使用页面级下拉刷新的页面不要开启 `disableScroll`。

## 必需模块与权限

Android 与 iOS 都要在 `manifest.json` 中显式声明 `uni-websocket`。环信 SDK 通过运行时适配对象调用 `connectSocket`，静态摇树可能识别不到；缺失时调试基座可能正常，发行包却无法建立长连接：

```json
{
  "app-android": {
    "distribute": {
      "modules": {
        "uni-websocket": {}
      }
    }
  },
  "app-ios": {
    "distribute": {
      "modules": {
        "uni-websocket": {}
      }
    }
  }
}
```

其它模块（`uni-network`、`uni-getNetworkType`、`uni-fileSystemManager`、`uni-media`、`uni-video`）通常能被自动扫描。若自行裁剪模块或封装原生插件，需要确认最终包里仍包含实际调用的模块，尤其是视频播放依赖的 `uni-video`。

权限声明要点：

- **Android**：相机、麦克风、相册由对应 uni 模块引入，不要重复申请过宽的存储权限；裁剪模块后需在合并后的 `AndroidManifest.xml` 中确认 `CAMERA`、`RECORD_AUDIO` 与相册能力仍然存在。
- **iOS**：在 `privacyDescription` 中声明 `NSCameraUsageDescription`、`NSPhotoLibraryUsageDescription`、`NSMicrophoneUsageDescription`，保存图片或视频到相册时还要声明 `NSPhotoLibraryAddUsageDescription`。用途文案应与实际行为一致。
- **鸿蒙**：权限写在工程根目录 `harmony-configs/entry/src/main/module.json5` 的 `requestPermissions` 中，语音需要 `ohos.permission.MICROPHONE` 并附 `reason`。该文件是整份覆盖，修改时要保留完整的 `module` 配置。

权限只在用户主动使用对应功能时申请；拒绝后该入口不可用，不影响文本收发。

## App 端附件能力

UIKit 不静态内置文件选择器；App 端可用系统 `uni.chooseFile` 实现附件选择，再通过 `EmKit.setAttachmentProvider()` 注册。未注册时「文件」入口自动隐藏，注册后即可选择文件并上传：

```ts
import { EmKit } from '@/uni_modules/easemob-uikit-uni/libs'
import type { EmAttachment, EmAttachmentPickOptions } from '@/uni_modules/easemob-uikit-uni/libs'

EmKit.setAttachmentProvider({
  isAvailable: () => true,
  pick: (options: EmAttachmentPickOptions) => {
    return new Promise<EmAttachment[]>((resolve, reject) => {
      uni.chooseFile({
        count: options.multiple === false ? 1 : 9,
        type: 'all',
        success: (res) => {
          const files = (res.tempFiles ?? []) as Array<{ name?: string, path?: string, size?: number }>
          resolve(files
            .filter(file => file.path != null && file.path !== '')
            .map(file => ({
              path: file.path as string,
              name: file.name ?? (file.path as string),
              size: file.size ?? 0
            })))
        },
        fail: (err) => {
          if ((err as { errCode?: number }).errCode === 1101001) {
            resolve([]) // 用户取消
            return
          }
          reject(new Error('文件选择失败'))
        }
      })
    })
  }
})
```

- `pick` 在用户点击附件入口时调用，取消时 resolve 空数组，失败时 reject。
- 可选的 `resolve(uri)` 用于把外部 URI（分享进入、open-with）转换成可发送附件。
- `isAvailable` 返回 `false` 时文件入口按不可用处理，适合宿主云盘未登录等场景；状态变化后调用 `EmKit.refreshAttachmentAvailability()` 刷新。
- 需要移除 provider 时传 `null`。H5 与微信小程序不需要注入，库内已内置对应实现。

## 微信小程序分包

微信小程序的 `easemob-websdk` 不能打进主包，需要走「页面分包 + SDK 分包」：

- `sub-im` 存放 IM 页面，`sub-sdk` 存放 SDK 产物，两者都是普通分包（`independent: false`）。
- `sub-sdk` 至少要有一个页面，并在登录页通过 `preloadRule` 预下载。
- SDK 由 IIFE 转为 CJS 后，UIKit 用微信原生 `require(path, success, fail)` 异步加载。
- `project.config.json` 与 `project.private.config.json` 中的两个 `ignoreUnusedFiles` 必须为 `false`，否则 SDK 文件会被当作未使用文件剔除。
- 业务代码不要再次静态 `import 'easemob-websdk'`，否则 SDK 会重新回到主包。
- 小程序平台的主包有体积上限，整包大小与分包体积需要留出余量。

推荐直接复用 `templates/chat-only` 的分包配置与脚本（`dev:mp`、`build:mp`、`check:mp`、`watch:mp`），再按业务补充页面。完整步骤与排错见[微信小程序分包接入](https://easemob-community-docs.easemob.com/uniapp/guide/weapp-sdk-subpackage.html)。

## 版本与升级

- 插件版本与 `easemob-websdk` 版本是绑定的，升级任一方前先看更新日志。
- 页面组件的 props 在小版本内保持稳定；跨大版本升级时重点检查必填参数与事件签名。
- 引入新页面后重新检查小程序主包体积，并确认分包配置未被打回主包。

## 延伸阅读

| 主题 | 社区文档站 |
| :--- | :--- |
| 完整接入步骤 | [Quick Start](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html) |
| 按需接入与包体积 | [按需接入与包体积](https://easemob-community-docs.easemob.com/uniapp/guide/on-demand.html) |
| 微信小程序分包 | [微信小程序分包接入](https://easemob-community-docs.easemob.com/uniapp/guide/weapp-sdk-subpackage.html) |
| 平台能力与差异 | [平台能力与差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform.html) |
