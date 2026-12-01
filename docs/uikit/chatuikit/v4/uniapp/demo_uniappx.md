---
title: 体验 Uniapp X Demo
containerClass: uniappx-demo-page
---

# 体验 Uniapp X Demo

社区开发者维护、环信官方收录推荐的 Uniapp X UIKit Demo 是一个完整的 uni-app x 蒸汽模式工程，把 UIKit 的页面、组件与扩展插槽在 Android、iOS、鸿蒙、H5 与微信小程序五个端上跑起来。Demo 覆盖会话列表、聊天、聊天信息、通讯录、好友与群组，并附带场景扩展与样式定制的示例页面。

Demo 与 `templates/chat-only` 单聊模板都属于宿主侧参考实现，可以照抄、也可以整份替换，不属于 UIKit 插件本体。Uniapp X UIKit 由社区开发者发起并维护、环信官方收录推荐，详见[产品概述 · 维护方与支持](uniappx_overview.html#维护方与支持)。

## 扫码体验

:::tip
- H5 建议使用手机扫描二维码打开。
- Android 扫码下载 APK 安装包。
- iOS 请先安装 TestFlight，再通过邀请链接安装。
- HarmonyOS 请使用 HarmonyOS 设备打开华为应用市场的邀请测试链接。
:::

<el-row class="demo-qrcode-row" gutter="12" :style="{ rowGap: '12px' }">
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--h5" icon="/sdk/web.svg" title="H5" qrcode="/images/demo/uniappx_h5.png" :qrcodeSize="140" actionTarget="_blank" actionText="在浏览器中打开" actionLink="https://uniapp-h5.easemob.com/" />
    </el-col>
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--android" icon="/sdk/android.svg" title="Android" qrcode="/images/demo/uniappx_android.png" :qrcodeSize="140" actionTarget="_blank" actionText="下载 Android Demo" actionLink="https://downloadsdk.easesdk.com/uniappx_android/uniappx_android_1.0.7.apk" />
    </el-col>
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--ios" icon="/sdk/iOS.svg" title="iOS" qrcode="/images/demo/uniappx_ios.png" :qrcodeSize="140" actionTarget="_blank" actionText="通过 TestFlight 安装" actionLink="https://testflight.apple.com/join/xbs88Ua3" />
    </el-col>
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--harmonyos" icon="/sdk/harmonyos.svg" title="HarmonyOS" qrcode="/images/demo/uniappx_harmony.png" :qrcodeSize="140" actionTarget="_blank" actionText="通过应用市场安装" actionLink="https://appgallery.huawei.com/link/invite-test-wap?taskId=e21927e4cfe1e67da3e3a467ecca21fe&invitationCode=66MkmFmPOag" />
    </el-col>
</el-row>

## Demo 覆盖的内容

| 模块 | 演示内容 |
| :--- | :--- |
| 主包页面 | 登录、会话、通讯录、我的（含 tabBar 角标） |
| IM 分包页面 | 聊天、聊天信息、好友列表、好友申请、群组、建群 |
| 扩展示例 | 业务横幅、输入栏上方入口条、自定义消息卡片、长按菜单扩展、AI 流式消息 |
| 样式示例 | 设计变量、组件覆盖、明暗主题与主题变量切换 |

Demo 的页面属于宿主侧示例，接线方式可以在宿主工程中照搬；修改 UIKit 能力请以插件目录为准。

## 源码与本地运行

| 项 | 地址或方式 |
| :--- | :--- |
| 源码 | [获取源码](https://easemob-community-docs.easemob.com/source.html#uniappx) |
| 单聊模板 | [chat-only 模板源码](https://easemob-community-docs.easemob.com/source.html#uniappx-chat-only) |
| 运行环境 | HBuilderX + uni-app x（需支持蒸汽模式），Node.js 用于命令行构建；具体版本以社区文档站的[前置条件](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html)为准 |

1. 通过上表「获取源码」进入社区文档站获取仓库地址并克隆仓库，在 `demo/` 目录执行 `npm install`，按插件 `package.json` 的 `peerDependencies` 安装对应版本的 `easemob-websdk`。
2. 用 HBuilderX 打开 `demo/`，在登录配置中填入 App Key，并使用业务服务端签发的用户 ID 与 Token 登录。
3. 选择目标端运行：H5 运行到浏览器，微信小程序运行到微信开发者工具，Android、iOS 与鸿蒙运行到真机。
4. 命令行构建 H5 使用 `bash scripts/uni.sh build web`，构建微信小程序使用 `bash scripts/uni.sh build mp-weixin`。

H5 需要用构建产物做静态伺服，`dev web` 不会转换 `.uts` 入口，浏览器会白屏。鸿蒙真机运行需要 DevEco Studio 与签名配置。

## 相关文档

- [Uniapp X UIKit 产品概述](uniappx_overview.html)
- [Uniapp X UIKit 快速开始](uniappx_quickstart.html)
- [集成 Uniapp X UIKit](uniappx_integration.html)
- [常见问题](uniappx_faq.html)
