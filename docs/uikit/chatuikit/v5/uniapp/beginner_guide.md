# 入门指引

环信单群聊 UIKit 是基于环信即时通讯 IM SDK 开发的一款即时通讯 UI 组件库。Uniapp 平台提供两套 UIKit，请根据项目使用的框架选择对应版本。

## 选择 UIKit 版本

| 产品 | 适用项目 | 主要入口 |
| :--- | :--- | :--- |
| [Uniapp X UIKit（蒸汽模式，社区维护）](uniappx_overview.html) | 基于 uni-app x 新建的项目，或需要蒸汽模式渲染能力的项目。 | - [产品概述](uniappx_overview.html)<br>- [快速开始](uniappx_quickstart.html)<br>- [页面](uniappx_conversation_list.html) · [组件](uniappx_components.html)<br>- [Demo](demo_uniappx.html) |
| [Uniapp UIKit](chatuikit_overview.html) | 基于 uni-app 和 Vue 3 的现有项目。 | - [产品概述](chatuikit_overview.html)<br>- [集成 UIKit](chatuikit_integrated.html)<br>- [快速开始](chatuikit_quickstart.html)<br>- [Demo](demo_uniapp.html)<br>- [源码](https://github.com/easemob/easemob-uikit-uniapp) |

两套 UIKit 的组件 API 和功能配置分别维护，请使用所选版本对应的文档。

Uniapp X UIKit 由社区开发者发起并持续迭代，在 uni-app x 蒸汽模式上的完成度获得了认可，已被环信官方收录进本手册推荐；维护方式与反馈渠道见[产品概述 · 维护方与支持](uniappx_overview.html#维护方与支持)。

## 蒸汽模式与传统模式（VDOM）的差异

> DCloud 官方将蒸汽模式之前的模式称为 **VDOM 模式**，本节简称“传统模式”。本节比较的是 uni-app x 的两种模式，不涉及旧版 uni-app 的 WebView 渲染。

蒸汽模式（Vapor）是 Vue 3 去除虚拟 DOM 的渲染方案。传统模式在运行时先创建 VNode Tree，再创建和更新真实节点；蒸汽模式通过编译器把 `template` 和 `style` 直接编译为原生渲染代码，减少 VNode 创建和 diff 开销，并配套使用 DCloud 全新的原生渲染引擎。

| 对比项 | 传统模式（VDOM） | 蒸汽模式（Vapor） |
| :--- | :--- | :--- |
| 核心机制 | 运行时创建 VNode Tree，再创建或更新真实节点 | 编译期生成高效渲染代码，不创建虚拟 DOM |
| 渲染引擎 | 第一代渲染引擎，受 VDOM 和渲染能力限制 | 基于原生渲染管线的新渲染引擎，官方测试渲染性能超过原生 UI 框架 |
| 逻辑层语言 | UTS，可编译为 Kotlin、Swift、ArkTS、JS | JS/TS；UTS 代码可通过 uts2js 运行在 JS 引擎，UTS 主要用于开发原生插件 |
| 视图层 | 运行时进行 VNode 创建和更新 | `template`、`style` 直接编译为机器码或字节码 |
| Vue 语法 | 支持选项式和组合式 API | 仅支持组合式 API（`setup`），不支持选项式和 `mixin` |
| CSS | 支持范围相对完整 | 运行时仅支持简单 class 选择器和分组选择器，仅支持样式隔离策略 2.0 |
| 平台范围 | App、Web、小程序等 | 主要面向 App；编译到 Web 时目前仍以 VDOM 模式运行，小程序没有蒸汽模式概念 |
| 最低系统版本 | Android 5.0+（VDOM 默认 target 32） | Android 6.0+（target 36）、iOS 15+、HarmonyOS API 20+ |
| HBuilderX 版本 | 无蒸汽模式专属版本要求 | HarmonyOS 5.0+、iOS 5.11+、Android 5.21+ |

> 性能数据来自 DCloud 官方特定测试场景。官方 4050 个 view/text 测试中，蒸汽模式渲染耗时约为原生 UI 的 1/2 至 1/3；官方长列表测试中，帧率约为原生的 2 至 4 倍。实际表现受设备、系统和业务场景影响。

### 对 UIKit 接入的影响

- 新建项目可直接选择蒸汽模式；已有 VDOM 项目迁移时，需要将选项式代码改为 `setup`，移除 `mixin`，简化复杂 CSS 选择器，并启用样式隔离策略 2.0。
- 蒸汽模式下 Android 页面不能直接调用原生 API，相关调用需要放到 UTS 插件中。
- 如果业务同时发布 Web 或小程序，需注意 Web 端目前仍以 VDOM 模式运行，小程序没有蒸汽模式概念，不能直接套用 App 端的性能结论。
- 接入前请确认目标设备满足最低系统版本，并使用支持蒸汽模式的 HBuilderX 版本。

更多细节请参考 DCloud 官方文档：[uni-app x 简介](https://doc.dcloud.net.cn/uni-app-x/)、[蒸汽模式](https://doc.dcloud.net.cn/uni-app-x/app-vapor.html)。

## 集成流程

<div style="text-align: center">
  <img src="/images/uikit/chatuikit/uniapp/beginner_guide.png" width="350"/>
</div>

## 集成步骤

| 步骤            | 描述 | 
| :-------------- | :----- | 
| [注册账号](/product/console/account_register.html#注册账号)         | 使用环信产品前，你首先需要在 [环信控制台](https://console.easemob.com/user/login)[注册账号](/product/console/account_register.html#注册账号)。<br/>环信账号是开发者在环信控制台的唯一身份标识，开发者利用账号登录控制台，对应用进行配置和管理。开发者在将自身应用与环信即时通讯 IM 对接时，需注册 IM 账号与自身应用中的账号映射。 |
| [创建应用](/product/console/app_create.html)<br/><br/>[获取 App Key](/product/console/app_manage.html#获取应用凭证)         | 1. 要接入即时通讯 IM 服务，你必须首先在环信控制台 [创建应用](/product/console/app_create.html)。<br/> 2. 环信会给创建的应用分配 App Key，作为应用的唯一标识。你需要 [获取应用的 App Key](/product/console/app_manage.html#获取应用凭证)，集成 SDK 时传入 App Key。  |
| [创建用户](/product/console/operation_user.html#创建用户) <br/><br/>[实现获取 Token](/document/server-side/easemob_app_token.html)        | - **创建用户**：你可以 [调用 REST API 创建用户](/document/server-side/account_register_open.html)，也可以在 [环信控制台](https://console.easemob.com/user/login) 创建用户。详见 [创建测试用户](/product/console/operation_user.html#创建用户)。<br/> - **实现获取 Token**：在你的应用服务器集成 [获取 App Token API](/document/server-side/easemob_app_token.html) 和 [获取用户 Token API](/document/server-side/easemob_user_token.html) 实现获取 Token 的业务逻辑，你的应用可以调用自身服务端，从环信服务器获取 Token。   |
| [集成 UIKit](chatuikit_integrated.html#项目集成)  | 将单群聊 UIKit 集成到你的应用：<br/> - 创建项目<br/> - 下载 UIKit 源码<br/> - 添加依赖<br/> - 初始化并设置通用样式<br/> - 配置路由<br/> - 运行 Demo |
| [自定义页面](chatuikit_integrated.html#自定义开发)        | - **自定义开发**：单群聊 UIKit 内置了 Store 模块，你可以通过阅读 `ChatUIKit/Store` 模块源码，进行自定义开发。<br/> - **隐藏 UIKit 功能**：调用 `ChatUIKit.hideFeature` 方法隐藏。你可以在 `ChatUIKit/configType.ts` 文件查看所有可隐藏的功能。|

后续开发中，请按所选 UIKit 版本查阅对应的产品概述、快速开始和自定义文档。

