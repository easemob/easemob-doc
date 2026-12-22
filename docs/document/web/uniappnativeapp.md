# uni-app 构建移动 App 和小程序

## 概述

本文介绍如何在 uni-app Vue 3 项目中集成环信 Web SDK，并使用 HBuilderX 构建 Android、iOS 和 HarmonyOS NEXT（鸿蒙）原生应用。三个平台共用下文的 SDK 初始化、登录和消息收发示例。

使用 `ChatClient.init()` 创建客户端，按需注册消息、好友、群组等功能管理器（Manager）。各模块的导入方式和使用示例见 [导入 SDK](/document/web/integration.html)。

uni-app 原生 App 中，SDK 通过平台适配层调用 `uni.request`、`uni.connectSocket`、`uni.uploadFile`、文件系统、网络状态和应用前后台等宿主能力。

## 前置条件

开始前，请准备：

- 最新稳定版 HBuilderX；
- DCloud 开发者账号；
- 环信账号以及已经创建的应用，参见 [注册并创建应用](/product/console/app_create.html)；
- 应用的 `appKey`；
- 由业务服务端获取的用户 ID 和用户 Token；
- 用于运行和调试应用的 Android、iOS 或鸿蒙设备。

开发鸿蒙应用还需注册华为开发者账号，并安装与 HBuilderX 版本匹配的 DevEco Studio。真机调试需要 HarmonyOS 5.0.0（API 12）或以上版本。在 HBuilderX 的 **工具 > 设置 > 运行配置 > 鸿蒙运行配置** 中设置 DevEco Studio 的安装路径。版本要求见 [DCloud 鸿蒙开发环境要求](https://uniapp.dcloud.net.cn/tutorial/harmony/runbuild.html#env)。

:::warning
用户 Token 应由业务服务端获取，不要将 App Secret、固定测试 Token 或其他敏感凭证写入前端源码。
:::

## 快速开始

建议按照以下流程完成首次接入：

1. 安装 HBuilderX，并登录 DCloud 开发者账号；
2. 创建 uni-app Vue 3 项目，或打开 SDK 仓库中的 `uniapp-demo/`；
3. 安装 `easemob-websdk`；
4. 使用 `ChatClient.init()` 初始化 SDK，并注册 `ChatManager`；
5. 注册连接和消息事件；
6. 使用用户 ID 和 Token 登录；
7. 在真机上验证消息收发和附件上传；
8. 如需原生离线推送，按 [uni-app 原生离线推送集成](/document/web/push/uniapp_push.html) 配置推送插件，并在自定义基座或正式包中验证 Token 绑定、退出解绑和通知接收；
9. 按目标平台的要求 [打包发布](#打包发布)。

:::tip
uni-app 原生离线推送使用 `easemob-push` UTS 插件。标准运行基座不包含插件原生代码，请使用包含插件的构建包进行真机验证。

鸿蒙端需使用 0.2.0 或以上版本的插件。当前 Web SDK 的 `setNativePush()` 不支持自动绑定鸿蒙通道（`push_type = 9`）。注册 `PushManager` 并完成 IM 登录后，调用 `client.pushManager.uploadPushToken()` 绑定插件获取的 Token。退出登录或切换账号前，由业务服务端解绑。具体步骤见 [接入 HarmonyOS 推送](/document/web/push/uniapp_push_harmony.html)。
:::

## 运行配套 Demo

SDK 仓库中的 `uniapp-demo/` 提供以下功能的示例：

- SDK 初始化、登录和登出；
- 文本、图片、语音、视频、文件、位置、命令和自定义消息收发；
- uni-app 请求、WebSocket、上传、存储、文件和运行时适配；
- 合并消息下载与解析。

首次运行时，在 SDK 仓库根目录依次执行以下命令，分别安装 SDK 和 Demo 的依赖，再构建 SDK 并将其安装到 Demo。

```bash
npm install
npm install --prefix uniapp-demo
npm run build
npm run uniapp-demo:install-sdk
```

使用 HBuilderX 打开 `uniapp-demo/`，选择 **运行 > 运行到手机或模拟器**。

- **Android 和 iOS**：选择对应的真机或模拟器。
- **鸿蒙**：在真机上开启开发者模式和 USB 调试，连接电脑。选择 **运行到鸿蒙**，选中设备并配置调试签名。应用启动后，使用两个测试账号验证消息收发和附件上传。

## 集成 SDK

在已有 uni-app 项目中安装 SDK：

```bash
npm install easemob-websdk
```

通过包根入口导入需要的公开能力：

```typescript
import { ChatClient, ChatManager } from 'easemob-websdk';
```

## 初始化 SDK

### 最小消息能力配置

如果只需验证登录和消息收发，可将 `enableSyncData` 设为空数组，关闭登录后的自动同步。以下示例使用 SDK 默认的服务地址发现机制。

```typescript
import { ChatClient, ChatManager } from 'easemob-websdk';

const client = ChatClient.init({
  appKey: 'your-org#your-app',
  managers: [ChatManager],
  enableSyncData: [],
});
```

`ChatClient` 是单例。同一个进程中重复调用 `ChatClient.init()` 时必须使用相同配置；如果需要修改 `appKey` 或服务地址，应重启应用后重新初始化。

### 数据同步配置

`enableSyncData` 控制登录后自动同步的数据类型，可选值为：

- `conversation`：会话列表；
- `contact`：好友；
- `group`：已加入群组。

未设置 `enableSyncData` 时，SDK 默认同步会话列表。只需要消息收发时，可设置 `enableSyncData: []`。

好友和群组能力还需要注册对应 Manager。例如：

```typescript
import {
  ChatClient,
  ChatManager,
  ContactManager,
  GroupManager,
  UserInfoManager,
} from 'easemob-websdk';

const client = ChatClient.init({
  appKey: 'your-org#your-app',
  managers: [ChatManager, ContactManager, GroupManager, UserInfoManager],
  enableSyncData: ['conversation', 'contact', 'group'],
});
```

## 注册事件

登录前，使用唯一 ID 注册事件处理器，通过 `onMessage` 接收消息。页面或应用销毁时，使用相同 ID 移除事件处理器。

```typescript
client.addEventHandler('uniapp-im', {
  onConnecting: () => {
    console.log('IM 连接中');
  },
  onConnected: () => {
    console.log('IM 已连接');
  },
  onMessage: message => {
    console.log('收到消息', message);
  },
  onDisconnected: event => {
    console.warn('IM 连接断开', event);
  },
  onReconnectFailed: event => {
    console.error('IM 自动重连失败', event);
  },
  onTokenWillExpire: () => {
    // 从业务服务端获取新 Token，然后调用 client.renewToken(...)。
  },
  onTokenExpired: () => {
    // Token 已过期，需要重新获取 Token 并登录。
  },
});

// 页面或应用销毁时调用。
// client.removeEventHandler('uniapp-im');
```

SDK 已通过 uni-app 平台适配层监听网络变化和应用前后台状态，不需要业务代码直接操作底层 WebSocket。

## 登录与登出

```typescript
try {
  await client.login({
    userId: 'user_1',
    token: 'token-returned-by-your-server',
  });
  console.log('登录成功', client.getConnectionState());
} catch (error) {
  console.error('登录失败', error);
}
```

退出登录：

```typescript
await client.logout();
```

登录失败会通过 `login()` 的 Promise 抛出错误；连接变化、断线和重连结果通过事件回调通知。

## 发送消息

### 文本消息

消息能力位于 `client.chatManager`。先创建消息，再发送：

```typescript
const message = client.chatManager.createTextMessage({
  conversationId: 'user_2',
  conversationType: 'singleChat',
  content: 'hello',
});

const sentMessage = await client.chatManager.sendMessage(message);
console.log('发送成功', sentMessage);
```

`conversationType` 可取：

- `singleChat`：单聊，`conversationId` 为对方用户 ID；
- `groupChat`：群聊，`conversationId` 为群组 ID；
- `chatRoom`：聊天室，`conversationId` 为聊天室 ID。

### 图片和文件消息

uni-app 选择文件后，将临时路径及文件信息作为跨端文件对象传给 SDK。附件会在 `sendMessage()` 阶段由 SDK 自动上传，无需业务代码先上传到环信服务器。

```typescript
uni.chooseImage({
  count: 1,
  success: async result => {
    const path = result.tempFilePaths[0];
    const fileInfo = result.tempFiles[0];
    if (!path || !fileInfo) {
      return;
    }

    const message = client.chatManager.createImageMessage({
      conversationId: 'user_2',
      conversationType: 'singleChat',
      filename: path.split('/').pop() || 'image.jpg',
      filetype: 'image/jpeg',
      data: {
        path,
        name: path.split('/').pop() || 'image.jpg',
        type: 'image/jpeg',
        size: fileInfo.size,
      },
    });

    await client.chatManager.sendMessage(message);
  },
});
```

语音、视频和文件消息分别使用 `createVoiceMessage()`、`createVideoMessage()` 和 `createFileMessage()` 创建。不同 uni-app 运行端的文件选择 API 不完全一致，应以目标端实际支持的 `uni.chooseImage`、`uni.chooseVideo`、录音管理器和文件选择能力为准。

## 打包发布

Android 和 iOS 可选择云打包或离线打包。鸿蒙使用 HBuilderX 的 App-Harmony 本地打包功能。

### 打包前检查

打包前确认：

- `manifest.json` 中的应用名称、版本号、应用标识和 Vue 版本；
- App 图标和启动页；
- Android 包名、签名和系统权限；
- iOS Bundle ID、证书、描述文件和系统权限说明；
- 鸿蒙应用在 `manifest.json` 中配置的 `app-harmony.distribute.bundleName` 与华为开发者联盟登记的包名一致，签名证书与应用匹配；
- 相机、麦克风、相册、文件和定位等业务实际使用的权限；
- 生产环境 `appKey`、REST、消息 WebSocket，以及按需使用的数据同步地址；
- 目标平台的网络安全策略允许访问 `https://`、`wss://` 服务；
- Token 由业务服务端获取，前端包内不包含 App Secret；
- 真机已验证登录、断网重连、前后台切换、消息收发和附件上传；如接入原生离线推送，还应验证 Token 绑定、退出解绑和通知接收。

### 云打包

在 HBuilderX 中选择 **发行** > **原生 App-云打包**，根据页面提示完成 Android 或 iOS 配置。

### 离线打包

Android 或 iOS 应用需要修改原生工程、集成原生插件或进行深度定制时，在 HBuilderX 中选择 **发行** > **生成本地打包 App 资源**，再按照 DCloud 对应版本的原生 App 离线打包指南操作。

### 鸿蒙本地打包

如需额外权限，在 `harmony-configs/entry/src/main/module.json5` 的 `module.requestPermissions` 中声明，并保留原有模块配置。配置发布签名后，在 HBuilderX 中选择 **发行 > App-Harmony-本地打包**，生成已签名的 `.app` 发布包。详见 [DCloud 鸿蒙应用运行和发行指南](https://uniapp.dcloud.net.cn/tutorial/harmony/runbuild.html#publish)。

### 发布前验证

安装打包后的应用，并在真机上验证登录、断网重连、前后台切换、消息收发和附件上传等功能。

## 兼容性说明

- uni-app H5、小程序和原生 App 的文件、上传、WebSocket 及文件系统能力存在差异，应分别进行真机验证；
- 各平台应优先使用 `https://` 与 `wss://` 地址，避免系统网络安全策略拦截明文请求；
- 鸿蒙原生应用的条件编译标识为 `APP-HARMONY`。三端共用代码可使用 `APP`。`APP-PLUS` 仅覆盖 Android 和 iOS，`MP-HARMONY` 对应鸿蒙元服务；
- 在鸿蒙端发送合并消息时，SDK 使用 `uni.env.USER_DATA_PATH` 和 `uni.getFileSystemManager()` 写入并清理临时文件。请确认目标版本支持 `writeFile` 和 `unlink`，详见 [DCloud 文件系统 API](https://uniapp.dcloud.net.cn/api/file/getFileSystemManager.html)；
- 不要只依赖 HBuilderX 标准运行基座验证原生插件和权限，发布前应使用自定义基座或正式包验证；
- 文件选择能力在不同平台并不完全一致，必要时使用条件编译提供平台专属实现；
- 应在应用销毁时移除事件处理器，避免页面重复进入后出现重复回调。

## 常见问题

#### 为什么初始化后修改地址没有生效？

`ChatClient` 是单例，重复初始化时配置必须一致。修改 `appKey` 或服务地址后，请重启应用并重新初始化。

#### 为什么固定地址模式下会话同步不可用？

检查 `enableSyncData` 是否包含 `conversation`。未设置该参数时，SDK 默认同步会话列表，设置为空数组则关闭自动同步。使用固定地址时，SDK 根据 `serviceConfig.serverUrls.restApiUrl` 自动生成同步 WebSocket 地址。请确认该地址的 `/ws` 路径可访问。

#### 为什么原生 App 中提示缺少 request、socket 或 upload 能力？

先检查当前运行端是否提供 `uni.request`、`uni.connectSocket` 和 `uni.uploadFile`。如果 SDK 未能自动识别运行环境，可在 `ChatClient.init()` 的配置中传入 `platformAdapterOptions: { runtimeInput: { uni } }`。附件发送还需要对应的文件系统和图片处理能力。

#### 为什么鸿蒙 Demo 启动后一直停留在启动页？

如果 `app-harmony` 编译产物只有 `index.html` 和 `assets`，请检查 `uniapp-demo/` 是否已安装与 uni-app 编译器版本匹配的 `@dcloudio/uni-app-harmony`。安装依赖后重新运行到鸿蒙设备，确认编译器已生成 `app-service.js` 和 `uni_modules/index.generated.ets`。不要手动创建空文件。

#### 为什么附件消息创建成功但发送失败？

检查传入的 `data.path` 是否仍然有效、应用是否具有文件访问权限，以及当前运行端是否支持 `uni.uploadFile`。临时文件可能在应用重启或系统清理后失效，应在选择文件后及时发送。

## 参考

- [环信 SDK 下载页面](https://www.easemob.com/download/im#uni-app)
- [HBuilderX 官网](https://www.dcloud.io/hbuilderx.html)
- [DCloud 开发者中心](https://dev.dcloud.net.cn/)
- [uni-app 文档](https://uniapp.dcloud.net.cn/)
