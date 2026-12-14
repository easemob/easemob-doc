# 平台支持

## 支持平台与环境要求

| 端 | 要求 | 说明 |
| --- | --- | --- |
| 服务端 | Java 17、Spring Boot 3、MyBatis-Plus、MySQL、Redis | Demo 既有栈，不建议替换 ORM 与缓存 |
| Web | Node.js + Vue 3 + Element Plus | 环信 Web SDK 按 `4.x` 文档写法，本文所有 Web 代码沿用该分区 |
| App | Flutter 3（iOS / Android） | 环信 Flutter SDK `4.x`；语音转文字需 `4.22.0` 起（Web 端为 `4.21.0` 起） |
| IM | 同 App 下用户 ID 唯一；单端默认 4 个设备同时在线 | 多设备会互踢，坐席工作台建议固定单设备 |

SDK 版本与依赖坐标以仓库 `pom.xml` / `package.json` / `pubspec.yaml` 和官方文档当前版本为准。

:::tip

请参见环信官方文档站的以下文档：

- [产品相关限制文档](/product/limitation.html) 的 [“多设备登录”](/product/limitation.html#多设备登录) 一节。
- [Web 端语音转文字文档](/value-added/stt/voice_to_text_web.html) 的 [“功能说明”](/value-added/stt/voice_to_text_web.html#功能说明) 和 [“前提条件”](/value-added/stt/voice_to_text_web.html#前提条件) 两节（Web 端 4.21.0）。
- [FLutter 端语音转文字文档](/value-added/stt/voice_to_text_flutter.html) 的 [“功能说明”](/value-added/stt/voice_to_text_flutter.html#功能说明) 和 [“前提条件”](/value-added/stt/voice_to_text_flutter.html#前提条件) 两节（Flutter 端 4.22.0）。

:::

## 下一步

- [下载与启动 Demo](/solution/customer_service/downloads.html)
