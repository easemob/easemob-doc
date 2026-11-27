---
title: 小程序分包与按需接入
---

# 小程序分包与按需接入

接入 UIKit 时最常见的两个疑问：**没用到的页面会不会被打进包里？** **关掉某个功能开关能不能让包变小？** 这页把 UIKit 的产物体积拆开讲清楚，并给出「只接你需要的那部分」和「微信小程序双分包」的做法。

## 结论先看

| 层 | 自动裁剪 | 说明 |
| :--- | :--- | :--- |
| 页面 | 是 | 只有宿主在 `pages.json` 里声明的页面会被编译，未声明的页面不产出 |
| 组件 | 是 | easycom 按模板标签收集；页面里没出现的组件不会进入产物 |
| `libs`（SDK 封装 / store / 领域层） | 否 | `EmKit` 与页面组件都从 `libs` 入口导入，整个模块图进包 |
| 图标字体 | 否 | 单一字体文件承载全部字形，与实际用几个无关 |
| 国际化词条 | 否 | 中文、英文两套完整词条同时打包 |
| `easemob-websdk` | 否 | 小程序端的处理方式是放进独立分包 |

一句话：**「没用到的页面不打包」是自动的，「没用到的功能不打包」不是。** 减体积的杠杆在页面清单，不在配置项。

## 页面清单决定编译范围

UIKit 不在插件包里预置 `pages.json`，页面清单完全由宿主工程决定。少声明一页，那一页的整棵组件子树都不参与编译。

下表是各页面组件实际带进来的 UI 组件数量（含自身依赖；组件会在页面之间复用，所以不能简单相加）：

| 声明的页面 | 页面组件 | 编译的组件数 |
| :--- | :--- | :--- |
| 会话列表 | `em-conversation-page` | 16 |
| 聊天 | `em-chat-page` | 22 |
| 聊天信息 | `em-chat-info-page` | 11 |
| 通讯录 | `em-contact-page` | 4 |
| 好友列表 | `em-contact-list-page` | 13 |
| 好友申请 | `em-contact-requests-page` | 7 |
| 群组 | `em-group-page` | 13 |

几个典型组合（并集去重后的总数，全部组件共 35 个）：

| 接入组合 | 编译的组件数 |
| :--- | :--- |
| 只做会话列表 | 16 |
| 会话 + 聊天 | 27 |
| 会话 + 聊天 + 聊天信息 | 28 |
| 再加通讯录、好友列表、好友申请、群组 | 33 |

### 聊天页会带上全部消息类型

聊天页把文本、图片、语音、视频、文件、@ 提醒、置顶、快捷回复全部静态引入。因此只要声明了聊天页，这些组件都会进包——**即使你用 `inputFeatures` 把它们关掉**。当前版本无法只打包其中某几种消息类型。

## 怎么确认自己没多打包

构建完成后看产物目录，一个组件目录 = 一个真正编译进包的组件：

```bash
ls unpackage/dist/build/mp-weixin/uni_modules/easemob-uikit-uni/components/
```

微信开发者工具的「详情 → 本地代码 → 代码依赖分析」给出的是同一份清单。如果这里出现了你完全不打算用的页面组件，说明 `pages.json` 里还留着对应页面。

仓库根目录还提供一个用量审计脚本，可对任意 uni-app x 工程跑一次：

```bash
node scripts/audit-usage.mjs /path/to/your-project
```

它按 `pages.json` 的编译范围给出三类结论：直接使用的组件、被页面组件静态带入的组件，以及从页面清单不可达因而不会编译的组件。脚本随 [GitHub 仓库](https://github.com/Easemob-Community/easemob-uikit-uniapp) 分发，不在插件包内。

## 运行时开关不改变体积

`inputFeatures`、`messageMenuKeys`、`conversationMenuKeys`、`emojiList` 等配置只影响渲染与交互：关掉语音入口后输入栏不再显示麦克风，但语音消息组件与相关代码仍然在包里。

想让它消失，只有两条路：

1. 不声明对应页面（页面级按需）；
2. 不用内置页面组件，改用原子组件自绘。

## 只做一块嵌入 UI 时

如果只需要会话条目、头像、消息气泡这类原子组件，可以不经过 `libs` 入口：

- 原子组件使用深路径导入（如 `@/uni_modules/easemob-uikit-uni/components/em-conversation-item/em-conversation-item.vue`），只依赖自己用到的工具、类型与词条，不引入 store、领域层与 `EmKit`；
- 只有页面组件和 `EmKit` 门面会引入完整的 `libs` 模块图。

也就是说：`em-conversation-item` + 自建数据流，和 `em-conversation-page` + `EmKit`，体积差异主要来自 `libs` 与页面组件本身。选型可对照[组件总览与选型](uniappx_components.html)。

当前版本的边界：不能通过配置让视频消息组件、群组领域代码从产物里消失，只能通过页面清单与自绘控制；图标字体与国际化始终全量，增加/减少用到的图标不改变字体大小。如确需压缩图标字体，可在自己的工程里对 `em-icon` 的样式做子集化替换，插件升级覆盖 `uni_modules` 后需要重新处理。

## 微信小程序双分包

微信小程序需要同时处理两类分包：`sub-im` 承载页面，`sub-sdk` 承载环信 websdk。新工程可以直接使用模板；既有工程复用同一套脚本完成构建后处理和检查。

:::tip
微信基础库需 ≥ 2.11.2。示例工程锁定 `easemob-websdk@5.2.1`，HBuilderX 内置 CLI 与 esbuild 即可完成后处理，无需新增运行时依赖。
:::

### 声明页面和 SDK 分包

在 `pages.json` 中把聊天页等非 tabBar 页面放入普通分包，并为 SDK 保留一个普通分包。两个分包都必须是 `independent: false`，页面路径按实际工程调整：

```json
{
  "pages": [
    { "path": "pages/login/login" }
  ],
  "subPackages": [
    {
      "root": "sub-im",
      "name": "sub-im",
      "independent": false,
      "pages": [
        { "path": "pages/chat/chat", "style": { "navigationStyle": "custom" } }
      ]
    },
    {
      "root": "sub-sdk",
      "name": "sub-sdk",
      "independent": false,
      "pages": [
        { "path": "pages/placeholder/placeholder" }
      ]
    }
  ],
  "preloadRule": {
    "pages/login/login": { "network": "all", "packages": ["sub-sdk"] }
  }
}
```

跳转到聊天页时使用 `/sub-im/pages/chat/chat`，不要继续使用主包旧路径。tabBar 页面留在主包；`sub-im` 只承载需要移出的非 tabBar 页面。每个分包至少声明一个页面，SDK 的加载页不需要跳转。

### 复制统一脚本

把仓库 `skills/em-host-mp-subpackage/scripts/` 下的三个文件复制到宿主 `scripts/`：

- `mp-weixin.mjs`：统一命令编排；
- `prepare-sdk-subpackage.mjs`：SDK 转译、写入和项目配置维护；
- `check-mp-size.mjs`：分包与主包检查。

在宿主 `package.json` 增加：

```json
{
  "scripts": {
    "dev:mp": "node scripts/mp-weixin.mjs dev",
    "build:mp": "node scripts/mp-weixin.mjs build",
    "check:mp": "node scripts/mp-weixin.mjs check",
    "watch:mp": "node scripts/mp-weixin.mjs watch"
  },
  "dependencies": {
    "easemob-websdk": "5.2.1"
  }
}
```

然后执行 `npm install` 和 `npm run build:mp`。HBuilderX 不在默认位置时设置 `HBUILDERX_PATH`；需要单独指定 esbuild 时设置 `ESBUILD_BIN`。

使用 HBuilderX 图形界面编译时，改为在一个终端持续运行 `npm run watch:mp`，再在 HBuilderX 中「运行到微信开发者工具」。watch 会监控 `app.json`、SDK 文件和两层项目配置，发现重编译或配置改写后自动恢复。

### 检查输出

`build:mp` 会依次执行 HBuilderX 编译、SDK 后处理和检查。成功输出应包含：

- `sub-sdk` 普通分包与加载页；
- 已配置 `sub-sdk` 预下载；
- SDK 文件、CJS 导出和必需 Manager 导出；
- 公共/私有配置的两个 ignore 项均为 `false`；
- 主包无 SDK 特征串，跨分包 `require` 存活；
- 主包 ≤ 1.5MB，JS 语法通过。

检查器会打印实际检查的产物目录。单独复查 build 产物用 `npm run check:mp`。开发时打开 `unpackage/dist/dev/mp-weixin`，构建时打开 `unpackage/dist/build/mp-weixin`，不要把两个目录混用。

## 常见问题

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 小程序加载 SDK 失败 | 基础库低于 2.11.2，或 `sub-sdk` 未声明/未预下载 | 升级基础库到 2.11.2+，补齐 `subPackages` 与 `preloadRule` |
| 主包仍然包含 SDK | 使用了旧的 HBuilderX 图形界面构建，未跑后处理 | 用 `npm run build:mp`，或让 `watch:mp` 持续运行后再在 HBuilderX 中编译 |
| 跳转聊天页 404 | 仍使用主包旧路径 | 改为 `/sub-im/pages/chat/chat` |
| 主包体积超限 | 业务页面过多地留在主包 | 把非 tabBar 页面移入 `sub-im`，并按需声明页面 |

## 延伸阅读

| 主题 | 位置 |
| :--- | :--- |
| 按需接入与包体积完整说明 | [社区文档站 · 按需接入与包体积](https://easemob-community-docs.easemob.com/uniapp/guide/on-demand.html) |
| 微信小程序分包完整说明 | [社区文档站 · 微信小程序分包接入](https://easemob-community-docs.easemob.com/uniapp/guide/weapp-sdk-subpackage.html) |
| 组件总览与选型 | [组件总览与选型](uniappx_components.html) |
| 平台能力与差异 | [平台能力与差异](uniappx_platform.html) |
| 集成 UIKit | [集成 UIKit](uniappx_integration.html) |
