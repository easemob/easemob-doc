---
title: 常见问题
---

# 常见问题

以下问题按接入阶段分组。排查前建议先确认三方版本是否匹配：插件版本、`easemob-websdk` 版本与 HBuilderX 版本，对应关系见插件 `package.json` 的 `peerDependencies` 与社区文档站的[更新日志](https://easemob-community-docs.easemob.com/uniapp/guide/changelog.html)。日志可用 `EmKit.exportLogs()` 导出，统一带 `[emkit:<模块>]` 前缀。

## 初始化与登录

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 登录后被立刻踢回登录页 | 用 `status !== 'online'` 判断未登录，断网重连时状态会短暂离开 `online` | 改为判断 `EmKit.state.userId === ''` |
| Token 过期后无法自动恢复 | 没有实现续期回调 | 初始化时传 `onTokenWillExpire`，返回服务端换到的新 Token；过期回调 `onTokenExpired` 跳登录页 |
| 重复初始化后配置不生效 | 每个进程只创建一次 client，重复 `init` 不会重放配置 | 运行期改配置用 `setConfig`；切换 App Key 重启进程 |
| 登出再登录失败 | 登出后错误地再次 `init` | 登出后直接 `login`，不要重复初始化 |
| 发送消息报未登录或超时 | 未登录或网络不可用，库内会在等待连接超时后返回错误 | 检查 `EmKit.state.userId`、连接状态与网络 |

## 页面与布局

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 页面白屏、输入栏消失 | 根节点没有确定高度，或父级 flex 链断裂 | 页面根节点设置 `height: 100%` 与列向 flex，并补 `min-height: 0` |
| 出现双标题栏 | 页面组件自带导航栏，宿主没有关闭原生导航 | 页面 `style` 设置 `navigationStyle: "custom"` |
| 鸿蒙深色页面上下拖动露白边 | 宿主页面整体回弹，露出窗口默认底色 | 逐页设置 `disableScroll: true`，不要写在 `globalStyle` |
| App 整页白屏且控制台无报错 | 蒸汽端不冒泡组件初始化期的引用错误 | 核对近期改动的组件与模板中使用的变量名，页面 props 在脚本内要写 `props.xxx` |
| 自绘弹层偶发不出现、整页点击被吞 | 打开时才创建视觉节点，命中区没有同步建立 | 弹层常驻挂载，开合只改根节点样式 |
| App 多行输入框高度异常 | 原生 `textarea` 的 `flex: 1` 不生效，且与 `auto-height` 混用 | 由外层容器承担尺寸与装饰，固定行高并显式设高 |

## 消息与媒体

文件消息的发送（上传）与下载在 App、H5 与微信小程序都已支持。App 端的文件选择由系统文件选择器 `uni.chooseFile` 提供，UIKit 通过宿主注册的附件能力接入，Demo 已内置可直接对照；收到附件后长按气泡选择「下载」即可保存或打开。

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| H5 没有语音入口 | H5 不支持录音，能力矩阵中已关闭 | 属预期行为；需要语音请使用 App 或微信小程序 |
| App 看不到文件入口 | 宿主尚未注册附件能力；UIKit 不静态内置文件选择器 | 按[集成 UIKit · App 端附件能力](uniappx_integration.html#app-端附件能力)用 `EmKit.setAttachmentProvider()` 注入 `pick`，在其中调用系统 `uni.chooseFile`；注册后入口出现，即可选择文件并上传 |
| App 视频点开黑屏 | 自定义基座缺少 `uni-video` 模块，`<video>` 被降级为普通节点 | 重打基座，或在 `distribute.modules` 显式声明 `uni-video` |
| Android 图库为空白、视频选择失败 | 权限只授予部分媒体类型 | 引导用户在系统设置中补齐图片与视频权限后重启应用 |
| 文件下载后在 App 内打不开 | 系统没有能打开该类型的应用 | App 会对 doc/docx/xls/xlsx/ppt/pptx/pdf 指定类型，其余类型交给系统尝试；仍打不开说明缺少对应应用，属预期行为 |

## 小程序与鸿蒙

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 小程序主包超过 1.5MB | SDK 被静态引入主包 | 把 SDK 移到 `sub-sdk` 分包，业务不要再次静态 `import 'easemob-websdk'` |
| 报 `module 'sub-sdk/im-sdk.js' is not defined` | 分包未声明、预下载缺失，或 `ignoreUnusedFiles` 配置覆盖导致 SDK 文件被剔除 | 重新构建并单独复查产物，确认两个 ignore 配置为 `false` |
| 小程序下载失败 | `downloadFile` 域名未加入合法域名白名单 | 在微信公众平台配置对应下载域名 |
| 鸿蒙会话列表显示「加载失败」 | SDK 日志级别为 `DEBUG`，ArkTS 不支持对二进制帧做对象遍历 | 保持默认 `WARN`，需要 SDK 原始日志时换端复现 |

## 编译与工具

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| HBuilderX 报 `Identifier "h" has already been declared` | 编译链已知问题，不是 UIKit 业务代码，受影响版本见[社区 FAQ](https://easemob-community-docs.easemob.com/uniapp/guide/faq.html) | 在宿主 `vite.config.ts` 中配置 `autoImportOptions: { ignore: ['h'] }` |
| App 编译通过但发行包连不上 | 缺少 `uni-websocket` 模块，静态摇树没有收集到 | 在 `app-android` / `app-ios` 的 `distribute.modules` 中显式声明并重打发行包 |
| H5 运行白屏 | `dev web` 不转换 `.uts` 入口 | 使用 `build web` 后对产物做静态伺服 |

如果问题不在以上范围，导出日志并说明端、系统版本、机型、UIKit 版本与复现步骤，再提交反馈。更多设备与端差异见[平台能力与差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform.html)与[设备与端差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform-devices.html)。

## 支持与反馈

Uniapp X UIKit 由社区开发者发起并维护，环信官方收录推荐。反馈前可以先确认问题归属，交给对应的维护者能更快得到解决：

| 问题类型 | 反馈渠道 |
| :--- | :--- |
| UIKit 组件、页面、API 的使用问题与缺陷 | [GitHub Issues](https://github.com/Easemob-Community/easemob-uikit-uniapp/issues) |
| 文档错误或缺失 | 通过 GitHub Issues 指出页面与问题，或直接提交 PR |
| 安全漏洞 | 通过 GitHub Security Advisory 私下报告，不要公开提交细节 |
| `easemob-websdk`、IM 服务端接口、账号与应用配置 | 环信官方支持渠道 |
| 功能建议与使用经验 | GitHub Discussions 或 Issue，由社区维护者评估 |

社区维护者会及时跟进并回复。提交 Issue 时附上最小复现工程、端与系统版本、UIKit 与 SDK 版本、日志与截图，可以显著提高处理效率。

## 延伸阅读

| 主题 | 社区文档站 |
| :--- | :--- |
| 完整常见问题 | [常见问题](https://easemob-community-docs.easemob.com/uniapp/guide/faq.html) |
| 接入排错技能包 | [接入排错](https://easemob-community-docs.easemob.com/uniapp/guide/skills-troubleshooting.html) |
| 平台能力与差异 | [平台能力与差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform.html) |
