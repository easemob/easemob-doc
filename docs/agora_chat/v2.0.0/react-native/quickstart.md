# 快速开始

<Toc />

本文介绍如何集成 Agora Chat React Native SDK 2.0.0，并在两台设备上验证单聊文本消息的收发。示例中，`alice` 向 `bob` 发送一条 `Hello`，双方可以对照消息 ID 确认收发的是同一条消息。

## 实现原理

发送方登录并连接到 Chat 服务器后，创建并发送单聊文本消息。发送方通过 `onSuccess` 确认发送成功，接收方通过 `onMessagesReceived` 获取消息。

![单聊文本消息收发流程](../image/web/get-started-sdk-understand.png)

## 前提条件

- 在 [Agora Console](https://console.agora.io/) 中创建项目并[启用 Chat](https://docs.agora.io/en/realtime-media/im/get-started/enable#enable-chat)，获取项目的 [App ID](https://docs.agora.io/en/introduction/account#get-the-app-id-and-app-certificate)。
- 安装 Node.js 24 或更高版本、npm 和 Yarn。本示例使用 React Native 0.83.10 和新架构。
- 根据目标平台配置 [开发环境](https://reactnative.dev/docs/0.83/set-up-your-environment)，准备两台能联网的真机或模拟器。两台设备可以使用相同或不同的平台。

| 平台 | 开发环境 | 运行环境 |
| --- | --- | --- |
| Android | 安装 Android Studio、JDK 17 以及与项目匹配的 Android SDK、NDK 和 CMake。 | Android 7.0（API 24）或更高版本 |
| iOS | 在 macOS 上安装 Xcode 及命令行工具、Ruby、Bundler 和 CocoaPods。 | iOS 15.1 或更高版本 |

## 项目设置

### 创建项目并安装 SDK

在终端中运行以下命令，创建 `simple_demo` 项目并添加 Chat SDK。创建项目时先跳过 CocoaPods 安装，以便在添加 Chat SDK 后统一安装 iOS 原生依赖。

```sh
npx @react-native-community/cli@20.0.0 init simple_demo --version 0.83.10 --pm yarn --install-pods false
cd simple_demo
yarn add react-native-agora-chat@2.0.0
```

### 安装 iOS 原生依赖

仅构建 Android 应用时，跳过此步骤。构建 iOS 应用时，在项目根目录下执行以下命令。

```sh
bundle install
cd ios
bundle exec pod install
cd ..
```

如需使用 Swift Package Manager（SPM），请参见 [iOS 集成方式选择](migration_guide.html#ios-集成方式选择)。

## 创建用户

在 [Agora Console](https://console.agora.io/) 中选择与 App ID 对应的项目，为两个测试用户分别生成临时用户 Token。

1. 在 **RTC Services** 页面，点击 **Chat** 卡片上的 **Open Chat Console**。
2. 在 Chat Console 的侧边栏选择 **User Management**，点击 **Create User**。在 **User ID** 中输入 `alice` 并点击 **Save**。重复此步骤创建 `bob`。
3. 在 Chat 的 **Basic Information** 面板中，找到 **Chat User Temp Token**。输入 `alice` 并点击 **Generate**，保存生成的临时用户 Token。重复此步骤为 `bob` 生成并保存 Token。

默认情况下，两个用户可以直接发送单聊消息。如果项目仅允许好友之间发送消息，请先将 `alice` 和 `bob` [添加为好友](user_relationship.html#添加好友)。

有关控制台操作，详见 [Register a user](https://docs.agora.io/en/realtime-media/im/get-started/enable#register-a-user) 和 [Generate a user token](https://docs.agora.io/en/realtime-media/im/get-started/enable#generate-a-user-token)。

## 实现发送和接收单聊消息

在项目根目录下，将 `App.tsx` 重命名为 `App.js`，用以下代码替换文件的全部内容。将 `your-app-id` 替换为两个测试用户所属项目的 App ID。用户 ID 和用户 Token 在应用运行后输入。

- 初始化 SDK 后，先注册连接和消息监听器，再调用 `loginWithToken` 登录。登录成功且连接状态为 `ChatConnectionState.CONNECTED` 时才允许发送。
- 调用 `ChatMessage.createTextMessage` 时，依次传入接收方的用户 ID、消息正文和单聊类型 `ChatMessageChatType.PeerChat`。
- `sendMessage` 返回的 Promise 正常结束只表示请求已提交。示例等待 `onSuccess` 或 `onError` 回调确认结果，并捕获提交请求时的异常。
- 接收方遍历 `onMessagesReceived` 返回的消息数组，只显示单聊文本消息的发送方、正文和消息 ID。

```javascript
import React, { useEffect, useRef, useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  ChatClient,
  ChatConnectionState,
  ChatDisconnectErrorCode as Disconnect,
  ChatMessage,
  ChatMessageChatType,
  ChatMessageType,
  ChatOptions,
} from 'react-native-agora-chat';

const appId = 'your-app-id';
const client = ChatClient.getInstance();
const chatManager = client.chatManager;

// 这些断开原因会结束登录会话。其他断线由 SDK 自动重连。
const logoutCodes = new Set([
  Disconnect.APP_ACTIVE_NUMBER_REACH_LIMIT,
  Disconnect.INVALID_TOKEN,
  Disconnect.INVALID_PARAM,
  Disconnect.USER_AUTHENTICATION_FAILED,
  Disconnect.USER_NOT_FOUND,
  Disconnect.USER_LOGIN_FROM_OTHER_DEVICE,
  Disconnect.USER_REMOVED_FROM_SERVER,
  Disconnect.USER_BIND_ANOTHER_DEVICE,
  Disconnect.USER_LOGIN_TOO_MANY_DEVICES,
  Disconnect.USER_KICKED_BY_CHANGE_PASSWORD,
  Disconnect.USER_KICKED_BY_OTHER_DEVICE,
  Disconnect.USER_DEVICE_CHANGED,
  Disconnect.SERVER_GET_DNSLIST_FAILED,
  Disconnect.SERVER_SERVICE_RESTRICTED,
]);

function errorText(error) {
  const code = error?.code != null ? '（错误码 ' + error.code + '）' : '';
  return (error?.description || error?.message || String(error)) + code;
}

// 仅在 onSuccess 时确认发送成功，同时处理回调错误和请求提交异常。
function sendText(peerId, content) {
  const message = ChatMessage.createTextMessage(
    peerId,
    content,
    ChatMessageChatType.PeerChat,
  );
  return new Promise((resolve, reject) => {
    chatManager
      .sendMessage(message, {
        onSuccess: resolve,
        onError: (_localMsgId, error) => reject(error),
      })
      .catch(reject);
  });
}

export default function App() {
  const [userId, setUserId] = useState('');
  const [token, setToken] = useState('');
  const [peerId, setPeerId] = useState('');
  const [content, setContent] = useState('');
  const [logs, setLogs] = useState([]);
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const initTask = useRef(null);

  function log(text) {
    setLogs(previous => [text, ...previous].slice(0, 10));
  }

  useEffect(() => {
    let active = true;
    const connectionListener = {
      onConnected() {
        setConnected(true);
      },
      onDisconnected(code) {
        setConnected(false);
        if (logoutCodes.has(code)) {
          setLoggedIn(false);
          log('登录已失效，请检查账号后重新登录。错误码 ' + code);
        }
      },
      onTokenWillExpire() {
        log('Token 即将过期，请准备新的用户 Token。');
      },
      onTokenDidExpire() {
        setConnected(false);
        setLoggedIn(false);
        log('Token 已过期，请使用新 Token 登录。');
      },
    };
    const messageListener = {
      onMessagesReceived(messages) {
        for (const message of messages) {
          if (
            message.chatType === ChatMessageChatType.PeerChat &&
            message.contentType === ChatMessageType.TXT
          ) {
            log(
              `收到 ${message.from} 的消息：${message.body.content}（ID ${message.msgId}）`,
            );
          }
        }
      },
    };

    // 复用初始化请求，避免开发模式下重复初始化。
    if (!initTask.current) {
      const options = ChatOptions.withAppId({
        appId,
        disconnectNotifyThreshold: 0,
      });
      initTask.current = client.init(options);
    }
    initTask.current
      .then(() => {
        if (!active) {
          return;
        }
        client.addConnectionListener(connectionListener);
        chatManager.addMessageListener(messageListener);
        setReady(true);
        log('SDK 初始化成功');
      })
      .catch(error => {
        if (active) {
          log('初始化失败：' + errorText(error));
        }
      });

    return () => {
      active = false;
      client.removeConnectionListener(connectionListener);
      chatManager.removeMessageListener(messageListener);
    };
  }, []);

  // 一个操作结束前，禁止重复点击或切换账号。
  async function run(action, task) {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      log(action + '失败：' + errorText(error));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function login() {
    await client.loginWithToken(userId.trim(), token.trim());
    setLoggedIn(true);
    setToken('');
    log(userId.trim() + ' 登录成功');
    // 连接回调和登录结果的到达顺序不固定。
    try {
      const state = await client.getConnectionState();
      setConnected(state === ChatConnectionState.CONNECTED);
    } catch (error) {
      log('查询连接状态失败：' + errorText(error));
    }
  }

  async function logout() {
    await client.logout();
    setLoggedIn(false);
    setConnected(false);
    log('已退出登录');
  }

  async function send() {
    const state = await client.getConnectionState();
    if (state !== ChatConnectionState.CONNECTED) {
      setConnected(false);
      log('连接已断开，请等待重连后再发送。');
      return;
    }
    const target = peerId.trim();
    const sent = await sendText(target, content.trim());
    setContent('');
    log(`已发送给 ${target}：${sent.body.content}（ID ${sent.msgId}）`);
  }

  const online = loggedIn && connected;
  const canLogin =
    ready && !loggedIn && !busy && !!userId.trim() && !!token.trim();
  const canSend = online && !busy && !!peerId.trim() && !!content.trim();

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.form}
        >
          <Text style={styles.title}>Agora Chat 单聊</Text>
          <TextInput
            style={styles.input}
            placeholder="用户 ID"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loggedIn && !busy}
            value={userId}
            onChangeText={setUserId}
          />
          <TextInput
            style={styles.input}
            placeholder="用户 Token"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loggedIn && !busy}
            value={token}
            onChangeText={setToken}
          />
          <Button
            title="登录"
            disabled={!canLogin}
            onPress={() => run('登录', login)}
          />
          <Button
            title="退出登录"
            disabled={!loggedIn || busy}
            onPress={() => run('退出登录', logout)}
          />
          {loggedIn && <Text>{online ? '已连接' : '等待连接'}</Text>}
          <TextInput
            style={styles.input}
            placeholder="对方用户 ID"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
            value={peerId}
            onChangeText={setPeerId}
          />
          <TextInput
            style={styles.input}
            placeholder="消息内容"
            editable={!busy}
            value={content}
            onChangeText={setContent}
          />
          <Button
            title="发送"
            disabled={!canSend}
            onPress={() => run('发送', send)}
          />
          <Text selectable>{logs.join('\n')}</Text>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  form: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold' },
  input: { borderWidth: 1, borderColor: '#888', borderRadius: 6, padding: 10 },
});
```

## 编译和运行项目

在项目根目录下启动 Metro，测试期间保持该终端开启。

```sh
yarn start
```

打开另一个终端，进入 `simple_demo` 目录，根据目标平台运行以下命令。确保两台测试设备都已启动并运行此应用。

**Android**

```sh
yarn android
```

**iOS**

```sh
yarn ios
```

如果两台设备使用同一平台，可用 `yarn android --list-devices` 或 `yarn ios --list-devices` 分别选择设备并运行应用。

## 测试你的 app

1. 两台设备都显示 `SDK 初始化成功` 后，在设备 A 输入 `alice` 和对应的用户 Token，点击 **登录**。在设备 B 使用 `bob` 和对应的用户 Token 登录。
2. 等待两台设备都显示 `已连接`。在设备 A 的 **对方用户 ID** 中输入 `bob`，在 **消息内容** 中输入 `Hello`，点击 **发送**。
3. 查看两个页面的日志。下表中的 `12345` 为示例消息 ID，请核对两端实际显示的 ID 是否一致。

| 设备 | 预期日志 | 含义 |
| --- | --- | --- |
| A（`alice`） | `已发送给 bob：Hello（ID 12345）` | Chat 服务器已接受这条消息。 |
| B（`bob`） | `收到 alice 的消息：Hello（ID 12345）` | 设备 B 已收到并显示同一条消息。 |

发送成功只能确认服务器已接受消息。请在设备 B 上核对正文和消息 ID，确认消息已送达。

如果发送失败，消息输入框会保留原文。请检查接收方用户 ID、网络连接和页面显示的[错误码](error.html)。如果错误码为 `221`，请确认项目是否要求双方先成为好友。排除问题后，再点击 **发送**。

## 更多操作

- 示例将 `disconnectNotifyThreshold` 设为 `0`，以便断线时立即更新按钮状态。网络暂时中断时，SDK 会自动重连。有关断线和异常登出的处理，详见[连接](connection.html)。
- 生产环境中，请通过应用服务器[生成并下发用户 Token](https://docs.agora.io/en/realtime-media/im/build/secure-access-and-authentication/authentication)，切勿将 App Certificate 写入客户端。收到 `onTokenWillExpire` 时，获取新 Token 并调用 `renewToken` 续期。收到 `onTokenDidExpire` 时，使用新的用户 Token 重新[登录](login.html)。
