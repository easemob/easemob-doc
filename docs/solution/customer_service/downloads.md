# 下载与启动 Demo

## 获取并启动示例项目

以下列出四个仓库的职责与启动前提。**启动命令以各仓库 README 为准**——本文不复制命令，避免与仓库版本漂移。

| 仓库 | 职责 | 启动前提 | 必需配置项 |
| --- | --- | --- | --- |
| `easemob-customer-service`（Spring Boot） | 账号、建群、AI 编排、分配、回调、落库 | Java 17、MySQL、Redis | App Key / Client ID / Client Secret / REST 域名 / 回调 Secret / 各家 AI 的 Key |
| `easemob-customer-web`（Vue3） | Web 访客端 | Node.js、后端地址 | 后端 API 地址、App Key |
| `easemob-customer-console`（Vue3） | 坐席工作台 + 运营配置 | Node.js、后端地址 | 后端 API 地址、App Key |
| `easemob-customer-app`（Flutter） | iOS/Android 访客端 | Flutter 3、Xcode / Android SDK | 后端 API 地址、App Key |

启动顺序为：**服务端（创建数据库表并初始化 Redis）→ 控制台（注册坐席与 AI 账号）→ 访客端**。未完成账号注册就启动访客端，会导致登录失败。

四个仓库的地址（GitHub 组织 `Easemob-Community`）：

- 服务端 https://github.com/Easemob-Community/easemob-customer-service
- Web 访客端 https://github.com/Easemob-Community/easemob-customer-web
- 管理控制台 https://github.com/Easemob-Community/easemob-customer-console
- 移动端 https://github.com/Easemob-Community/easemob-customer-app

## 下一步

- [实现客服消息与访客端接入](/solution/customer_service/quick_start.html)
- [基于 Demo 集成客服](/solution/customer_service/integrate_demo.html)
