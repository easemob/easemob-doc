---
title: 平台能力与差异
---

# 平台能力与差异

一套 `em-*` 组件要同时跑在 Android、iOS、鸿蒙、H5 与微信小程序上，平台差异必须收口在库内。这页给出环境要求、逐项能力矩阵、各端注意事项、权限与平台约束，帮你在立项阶段就判断「这个功能在我的端上能不能用」。

:::warning
**仅支持 uni-app x 蒸汽模式（Vapor）**：本插件不提供经典 uni-app（Vue 2 / Vue 3、nvue）与 vdom 模式的兼容。DCloud 官方已停止 nvue 与 5+ 的维护，并计划停止 uni-app App 平台与 uni-app x vdom 平台的维护；蒸汽模式已兼容 js/ts 写法，新项目建议直接使用蒸汽模式。具体时间安排以 DCloud 官方公告为准。
:::

## 环境要求

| 项 | 要求 | 说明 |
| :--- | :--- | :--- |
| HBuilderX | 5.21+（建议 5.26+） | 蒸汽模式（Vapor）的编译与真机运行依赖较新版本 |
| uni-app x | HBuilderX 4.71+，Vue 3 组合式 API | 仅支持蒸汽模式；经典 uni-app 与 vdom 模式不提供兼容 |
| Node.js | 18+ | 仅在 CLI 编译、分包后处理、体积校验时需要 |
| 环信 SDK | `easemob-websdk` 5.2.1（peer 依赖） | 精确锁版；升级前先看更新日志 |
| 渲染模式 | uni-app x 蒸汽模式（`manifest.json` 开 `vapor`） | `.uvue` 页面 + `main.uts` 入口 |
| Android | 6.0+ | 真机与模拟器均可 |
| iOS | 15.0+ | 真机运行需开发者证书 |
| 鸿蒙 | API 20+ | 真机运行需 DevEco Studio 与签名配置 |
| H5 | 现代浏览器（Chrome / Safari） | 移动端布局，未做 PC 宽屏适配 |
| 微信小程序 | 基础库 2.11.2+ | 跨分包 `require` 依赖该基础库；SDK 需分包接入 |

工具链版本、SDK 版本与各端最低系统要求会随插件迭代调整，实际数字以上表为基线、以社区文档站的更新日志与设备差异页为准。

## 能力矩阵

### 消息能力

| 能力 | App（Android / iOS / 鸿蒙） | H5 | 微信小程序 |
| :--- | :--- | :--- | :--- |
| 文本消息收发 | 支持 | 支持 | 支持 |
| 图片：选择与发送 | 支持（相册 / 拍摄） | 支持（浏览器文件选择；「拍摄」退化为选文件） | 支持（相册 / 拍摄） |
| 图片：预览 | 支持（`uni.previewImage`） | 支持 | 支持 |
| 图片：保存/下载 | 支持（保存到系统相册） | 支持（浏览器下载，不写相册） | 支持（保存到系统相册） |
| 语音：录制与发送 | 支持（最长 60 秒，超时自动结束并按正常语音发送） | 不支持（语音入口隐藏） | 支持 |
| 语音：播放 | 支持（全局互斥，播新停旧） | 支持 | 支持 |
| 视频：选择与发送 | 支持（相册） | 支持（浏览器文件选择，宽高/时长依赖浏览器解析） | 支持（相册） |
| 视频：播放/预览 | 支持（内置全屏播放器） | 支持（内置全屏播放器） | 支持（内置全屏播放器） |
| 视频：保存/下载 | 支持（保存到系统相册） | 支持（浏览器下载，不写相册） | 支持（保存到系统相册） |
| 文件：选择与发送 | 支持（需宿主注册附件能力；未注册时「文件」入口隐藏） | 支持（浏览器文件选择） | 支持（从会话选择文件） |
| 文件：下载/打开 | 支持（下载后尝试系统文档预览） | 支持（浏览器下载，不打开文档） | 支持（仅 doc/docx/xls/xlsx/ppt/pptx/pdf） |
| 自定义消息收发 | 支持 | 支持 | 支持 |
| 本地系统提示灰条 | 支持 | 支持 | 支持 |

### 端能力

| 能力 | App | H5 | 微信小程序 |
| :--- | :--- | :--- | :--- |
| 主题跟随系统 | 支持（读系统深浅色并监听变化） | 支持（`prefers-color-scheme`） | 支持（宿主主题 `hostTheme`） |
| 软键盘避让 | 支持（监听键盘高度，输入栏按实际遮挡高度上推） | 由浏览器自行处理 | 支持（同上推口径） |
| 顶部安全区 | 支持（`safeAreaInsets.top`，自绘导航栏） | 支持（`safeAreaInsets` 可能缺失，按 0 处理） | 支持 + 右上角胶囊避让 |
| 底部安全区 | 支持（Home 指示条） | 支持（移动浏览器） | 支持 |
| 页面可见性判定 | 恒为可见 | 读 `document.visibilityState`，切后台不自动清未读/发已读回执 | 恒为可见 |
| SDK 引入方式 | 静态打包 | 静态打包 | 独立分包 + 运行时跨分包加载 |
| 小程序胶囊避让 | 不适用 | 不适用 | 内置（按胶囊矩形预留右侧空间） |

### 能力开关 PLATFORM_CAPABILITIES

库内对外暴露一个只读能力快照，宿主可据此隐藏或改写自己的入口，避免「点一下只弹不支持」：

```ts
import { PLATFORM_CAPABILITIES } from '@/uni_modules/easemob-uikit-uni/libs'

const canPreviewVideo = PLATFORM_CAPABILITIES.videoPreview // 全端为 true
const canPickFile = PLATFORM_CAPABILITIES.filePick         // 表示“内置选择器”：小程序与 H5 为 true，App 为 false
const canOpenFile = PLATFORM_CAPABILITIES.fileOpen         // 全端为 false
```

| 字段 | 类型 | 取值 | 说明 |
| :--- | :--- | :--- | :--- |
| `videoPreview` | `boolean` | 全端 `true` | 视频播放入口与点击播放（内置全屏播放器） |
| `filePick` | `boolean` | 小程序、H5 `true`；App `false` | 是否有内置文件选择器；App 端注册附件能力后入口由 `EmKit.canPickAttachment` 变为 `true` |
| `fileOpen` | `boolean` | 全端 `false` | 文件单击打开/下载开关（当前版本不提供）；长按菜单的「下载」不读该开关 |

App 端判断「能否发文件」请用 `EmKit.canPickAttachment`（或响应式的 `canPickAttachment()`），不要只看 `PLATFORM_CAPABILITIES.filePick`。

其余差异（键盘、安全区、主题跟随、分包加载）不是布尔开关，而是平台分支内置行为，宿主无需判断。

## 各端注意事项

### Android / iOS

- **自绘导航栏**：聊天页、会话页、详情页统一用 `em-nav-bar`（安全区 + 44px 内容行），页面需在 `pages.json` 配 `navigationStyle: "custom"`，否则会出现双标题栏。
- **键盘避让**：`em-chat-inputbar` 关闭系统默认上推（`adjust-position="false"`），按键盘高度自行设置 `margin-bottom`；iOS、鸿蒙与 Android 的上报值口径不同（iOS/鸿蒙含底部安全区），库内已分别换算，宿主不需要再叠加偏移。
- **CSS 是子集**：App 端只支持 class 选择器，不支持伪元素与 CSS 动画（`@keyframes` 不执行），库内动画改用 JS 定时器。
- **宽度链用 rpx**：多行文本气泡在 App 端使用固定 `rpx` 宽度，避免百分比 `max-width` 造成的行尾裁字。
- **视频组件与基座**：`<video>` 属于内置模块 `uni-video`，会参与模块摇树。自定义基座若是在接入视频组件之前打的，组件会被降级成普通 `<view>`，表现为点开播放器后全屏黑屏；接入视频后重新打一次自定义基座，或在发行配置中显式声明 `"uni-video": {}`。
- **IM 长连接**：Android、iOS 都要在 `manifest.json` 的 `distribute.modules` 显式声明 `"uni-websocket": {}`。SDK 通过运行时适配对象调用 `connectSocket`，静态摇树可能漏掉；缺失时发行包无法建立长连接。
- **文件发送**：UIKit 不静态内置文件选择器；App 端由宿主用系统 `uni.chooseFile` 接入附件能力，并通过 `EmKit.setAttachmentProvider()` 注册选择能力，输入栏「文件」格才会出现；未注册时入口保持隐藏。

### 鸿蒙（HarmonyOS）

- **签名三处一致**：AGC 注册包名、HBuilderX 签名配置、构建产物 `bundleName` 必须完全一致，否则签名失败。
- **安全区**：导航栏顶部安全区读取 `safeAreaInsets.top`（HBuilderX 4.25+ 返回状态栏高度）；全屏弹层同样需要自己补顶部安全区。
- **动画与光标**：CSS 动画不执行；流式打字机光标是静态字符，语音播放波形由 JS 定时器驱动。
- **视频组件**：`<video>` 依赖内置模块 `uni-video`；鸿蒙自定义基座/HAP 同样需要在接入视频后重新打包，否则播放页黑屏。
- **权限声明**：鸿蒙权限必须写进 `harmony-configs/entry/src/main/module.json5` 的 `requestPermissions`；语音需要 `ohos.permission.MICROPHONE`。HBuilderX 会把 `harmony-configs` 下的文件整份覆盖到生成工程，该文件需要包含完整的 `module` 配置。
- **真机联调**：需要 DevEco Studio 与鸿蒙开发者账号；模拟器有额外系统版本要求，以官方文档为准。

### H5

- **不要用 dev 模式验证**：`scripts/uni.sh dev web` 不会转换 `.uts` 入口，浏览器必白屏。H5 验证固定走「`build web` + 静态伺服」。
- **没有键盘高度 API**：uni-app x 的 H5 运行时未实现 `uni.onKeyboardHeightChange`，UIKit 在 H5 不注册该监听，键盘避让交给浏览器。
- **没有原生导航栏/tabBar 样式 API**：H5 无 `setNavigationBarColor` / `setTabBarStyle`，内置导航栏与 tabBar 是普通 DOM，需要宿主用 CSS 同步主题。
- **不录音**：`startRecord` 在 H5 直接抛错，输入栏因此隐藏语音入口；语音消息可以播放。
- **H5 视频播放**：点击视频气泡打开内置全屏播放器；浏览器可能拦截带声音的自动播放，点播放器里的播放键即可。
- **页面可见性**：H5 标签页隐藏时不把当前会话的新消息清未读、不发已读回执，避免用户不在页面上时被误清。

### 微信小程序

- **SDK 必须在分包**：`easemob-websdk` 不进主包，UIKit 通过跨分包 `require` 异步加载；`pages.json` 需要 `sub-sdk` 分包与 `preloadRule` 预下载，见[小程序分包与按需接入](uniappx_packaging.html)。
- **基础库 2.11.2+**：更老的基础库不支持跨分包 `require`，表现为加载失败。宿主应做特性检测与提示，不要静默失败。
- **主包体积**：平台限制 2MB；本仓库的构建门禁按 1.5MB 校验，为业务页面留余量。
- **文件发送**：从微信会话选择文件（`chooseMessageFile`），不能直接读系统文件管理器。
- **胶囊避让**：`em-nav-bar` 按右上角胶囊矩形预留空间，右侧动作按钮落在胶囊左侧。
- **原生 tabBar 图标**：`iconPath` 只接受图片，不能使用字体图标；示例工程用脚本从同一套字形生成 PNG。

## 权限

| 端 | 涉及的权限 | 触发时机 | 拒绝后的表现 |
| :--- | :--- | :--- | :--- |
| Android / iOS / 鸿蒙 | 相机、相册读取、相册写入、麦克风 | 用户主动拍摄/选图、录制语音、保存图片/视频到相册时由系统弹窗申请 | 对应入口不可用；保存到相册被拒绝时提示「请允许访问相册后重试」，文本收发、图片预览等其余能力不受影响 |
| 微信小程序 | 相机、相册读写、录音 | 用户主动使用对应入口时由微信授权弹窗申请 | 同上 |
| H5 | 浏览器文件选择授权；不涉及摄像头/麦克风/相册写入 | 点击「图片/视频/文件」入口或下载附件时 | 不选文件即不上传；下载由浏览器接管 |

App 端发布前需要在打包配置中声明相机、录音与相册用途（Android 权限声明、iOS `privacyDescription`，鸿蒙见上节）；未声明时系统会直接拒绝，表现为「点选图没反应」或「按住说话后提示录音失败」。iOS 在用户拒绝相机授权后，系统仍可能拉起拍摄页并停在纯黑画面；`em-chat-page` 在调起相机前会读 `uni.getAppAuthorizeSetting().cameraAuthorized` 做引导，发布包仍需在 `app-ios.distribute.privacyDescription` 声明 `NSCameraUsageDescription`（相册/麦克风同理），改完需重新云打包或重打自定义基座才生效。

## App 端平台约束

| 约束 | 表现 | 规避方式 |
| :--- | :--- | :--- |
| 只有 class 选择器 | 标签选择器、`*`、复杂组合选择器不可用 | 所有样式挂在 class 上 |
| 无 CSS 继承 | 父节点 `color` / `font-size` 不会下传 | 逐 class 显式声明 |
| 不支持伪元素与 CSS 动画 | `::before` / `::after`、`@keyframes` 不生效 | 用真实节点 + JS 定时器 |
| `calc()` 与 CSS 变量组合受限 | `calc(Npx * var(--x))` 类写法不可靠 | 直接写死 px 值或拆成多个 class |
| 不支持 `color-mix()` | 半透明派生色不可用 | 明暗各写一份字面量 |
| 字体族无效 | webfont 栈不生效 | 使用系统字体 |

其他跨端约束：

- **H5 未做 PC 宽屏**：布局按移动端设计，桌面浏览器建议限制视口宽度。
- **主题必须绑根节点**：App 端没有 `:root`，页面根节点要绑定 `themeClass`，否则明暗变量不下行。
- **App 端 `v-if` 新建分支的浮层会偶发整批不渲染**：弹层/浮层类 UI 常驻挂载，开合只改内联样式。
- **App 端原生组件只保证内容区**：`textarea`、`button` 的 flex 尺寸与背景/圆角等装饰渲染不可靠，由外层包裹节点承担。
- **微信小程序下载域名**：`uni.downloadFile` 受微信公众平台 `downloadFile` 合法域名限制，需要把环信文件服务域名加入白名单。

## 构建与运行

```bash
# 1) 安装 peer 依赖
cd demo && npm install && cd ..

# 2) H5：构建后用静态服务器预览（dev web 会在浏览器白屏，不要用）
bash scripts/uni.sh build web
bash scripts/uni.sh serve 5180

# 3) 微信小程序：构建 + 自动注入 SDK 分包 + 体积门禁
bash scripts/uni.sh build mp-weixin
# 用微信开发者工具导入 demo/unpackage/dist/build/mp-weixin

# 4) 小程序 dev（带分包伴随 watch，改代码后重编译）
bash scripts/uni.sh dev mp-weixin
```

- HBuilderX 不在默认路径时用 `HBUILDERX_PATH` 指向安装目录。
- `serve` 默认端口 5180，可传第二个参数改端口。
- 小程序构建结束后自动跑 `scripts/check-mp-size.mjs`：校验 SDK 精确锁版、分包文件存在、主包无 SDK 残留、主包体积与产物语法。
- App 端推荐在 `manifest.json` 中显式设置 Android `targetSdkVersion` 与 ABI，并配置 `defaultAppTheme: "auto"`；微信小程序和 H5 分别开启 `darkmode`。

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 平台能力与差异完整说明 | [社区文档站 · 平台能力与差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform.html) |
| 设备与端差异 | [社区文档站 · 设备与端差异](https://easemob-community-docs.easemob.com/uniapp/guide/platform-devices.html) |
| 鸿蒙真机运行与签名 | [社区文档站 · 鸿蒙真机运行与签名](https://easemob-community-docs.easemob.com/uniapp/guide/harmony-realdevice-run.html) |
| 小程序分包与按需接入 | [小程序分包与按需接入](uniappx_packaging.html) |
| API 与配置 | [API 总览](https://easemob-community-docs.easemob.com/uniapp/api/) |
