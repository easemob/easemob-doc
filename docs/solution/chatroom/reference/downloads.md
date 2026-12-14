---
headerDepth: 0
---

# 下载

从官方入口获取与项目环境匹配的 SDK 和示例。ChatroomUIKit 提供消息互动界面，不是包含房间服务、麦位仲裁和 RTC 的完整语聊房交付工程。

## 获取 ChatroomUIKit

| 平台 | 概述 | 集成与示例入口 |
| --- | --- | --- |
| Android | [组件介绍](/uikit/chatroomuikit/android/roomuikit_overview.html) | [快速开始](/uikit/chatroomuikit/android/roomuikit_quickstart.html) |
| iOS | [组件介绍](/uikit/chatroomuikit/ios/roomuikit_overview.html) | [快速开始](/uikit/chatroomuikit/ios/roomuikit_quickstart.html) |
| Web | [组件介绍](/uikit/chatroomuikit/web/roomuikit_overview.html) | [快速开始](/uikit/chatroomuikit/web/roomuikit_quickstart.html) |
| Flutter | [组件介绍](/uikit/chatroomuikit/flutter/roomuikit_overview.html) | [组件快速开始](/uikit/chatroomuikit/flutter/roomuikit_quickstart.html) |
| React Native | [组件介绍](/uikit/chatroomuikit/react-native/roomuikit_overview.html) | [组件快速开始](/uikit/chatroomuikit/react-native/roomuikit_quickstart.html) |

Android、iOS、Web 在本方案中的接入流程见 [使用 ChatroomUIKit 构建互动界面](/solution/chatroom/build/integrate-chatroomuikit.html)。Flutter、React Native 链接只提供组件资料，不表示本方案已验证这些平台的全部语聊能力。

## 获取 IM 和 RTC SDK

| 平台 | 环信 IM SDK 接入 | RTC SDK |
| --- | --- | --- |
| Android | [集成文档](/document/android/integration.html) | [声网 SDK 下载入口](https://docs.shengwang.cn/reference/sdks) |
| iOS | [集成文档](/document/ios/integration.html) | [声网 SDK 下载入口](https://docs.shengwang.cn/reference/sdks) |
| Web | [集成文档](/document/web/integration.html) | [声网 SDK 下载入口](https://docs.shengwang.cn/reference/sdks) |
| HarmonyOS | [集成文档](/document/harmonyos/integration.html) | [声网 SDK 下载入口](https://docs.shengwang.cn/reference/sdks) |

RTC 服务在环信控制台开通，App ID 与鉴权密钥按 [接入准备](/solution/chatroom/build/setup-and-access.html) 获取；客户端使用声网官方 RTC SDK。语聊房可选纯音频版，并核对各端 API 及版本对应关系。

RTC API 入口：[Android](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)、[iOS](https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview)、[HarmonyOS](https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview)、[Web](https://docs.shengwang.cn/api-reference/api)。

服务端鉴权和建房参考代码保存在 [接入准备](/solution/chatroom/build/setup-and-access.html)，麦位接口由业务服务端自行实现。选择版本后，先按 [快速开始](/solution/chatroom/get-started/quick-start.html) 做双端验证，再接入 [参考麦位协议](/solution/chatroom/build/seat-protocol.html)。
