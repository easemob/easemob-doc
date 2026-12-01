---
title: 更新日志
---

# 更新日志

Uniapp X UIKit 按插件版本迭代，版本号、发布日期与变更内容会持续变化，因此本页不再逐条转写过期的版本记录，统一索引到社区文档站维护的更新日志。

| 内容 | 位置 |
| :--- | :--- |
| 版本记录、发布说明与已知问题 | [Uniapp X UIKit 更新日志](https://easemob-community-docs.easemob.com/uniapp/guide/changelog.html) |
| 插件与 `easemob-websdk` 的版本对应关系 | 同上；也可直接查看插件 `uni_modules/easemob-uikit-uni/package.json` 中的 `peerDependencies` |
| 工具链要求（HBuilderX、uni-app x） | [快速开始 · 前置条件](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html) |

## 升级前检查

- **版本绑定**：插件版本与 `easemob-websdk` 版本绑定。升级插件时，按插件 `package.json` 的 `peerDependencies` 同步调整 SDK 版本，并先阅读对应版本的更新日志。
- **工具链**：插件版本与 HBuilderX、uni-app x 的版本存在对应关系，跨版本升级前先确认环境要求。
- **小程序分包**：升级后重新验证微信小程序的主包体积与分包配置，确认 SDK 仍在 `sub-sdk` 分包内。
- **业务扩展**：自定义过消息菜单、输入栏能力或样式变量的项目，升级后检查相关配置项是否仍然生效。

Uniapp X UIKit 由社区开发者发起并维护，环信官方收录并在本手册中推荐。维护方式与反馈渠道见[产品概述 · 维护方与支持](uniappx_overview.html#维护方与支持)与[常见问题 · 支持与反馈](uniappx_faq.html#支持与反馈)。
