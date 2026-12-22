# Agora Chat Web 快速开始

本文介绍如何集成 Agora Chat Web SDK 2.0.0，并在两个浏览器窗口中验证单聊文本消息的收发。示例中，`alice` 向 `bob` 发送一条文本消息 `Hello`。

## 实现原理

下图展示客户端发送和接收一对一文本消息的工作流程。

![Agora Chat 单聊文本消息收发流程](../image/web/get-started-sdk-understand.png)

## 前提条件

- 注册 [Agora 开发者账号](https://docs.agora.io/en/introduction/account#sign-up-for-an-agora-account)，在 [Agora Console](https://console.agora.io/) 创建项目并[启用 Chat](https://docs.agora.io/en/realtime-media/im/get-started/enable#enable-chat)，获取项目的 [App ID](https://docs.agora.io/en/introduction/account#get-the-app-id-and-app-certificate)。
- 安装 [Node.js](https://nodejs.org/) 和 npm。本示例使用的 `webpack-dev-server` 要求 Node.js 18.12.0 或更高版本，建议使用仍在维护的 LTS 版本。
- 使用 Chrome、Firefox、Safari 或 Microsoft Edge 等现代浏览器。

## 实现流程

### 步骤 1：创建项目并配置依赖

新建 `AgoraChat_quickstart` 目录，在该目录下创建 `package.json`，写入以下完整配置。后续步骤中的文件都放在同一目录下。

```json
{
  "name": "agora-chat-quickstart",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start:dev": "webpack serve --mode development",
    "build": "webpack --mode production"
  },
  "dependencies": {
    "agora-chat": "2.0.0"
  },
  "devDependencies": {
    "webpack": "^5.50.0",
    "webpack-cli": "^5.0.0",
    "webpack-dev-server": "^5.0.0"
  }
}
```

### 步骤 2：创建测试用户并生成 Token

在 [Agora Console](https://console.agora.io/) 中选择获取 App ID 的项目，按以下步骤操作。

1. 在 **RTC Services** 页面，点击 **Chat** 卡片上的 **Open Chat Console**。
2. 在 Chat Console 侧边栏点击 **User Management**，然后点击 **Create User**。在 **User ID** 中输入 `alice`，点击 **Save**。重复此步骤创建 `bob`。
3. 在 Chat 的 **Basic Information** 面板中，找到 **Chat User Temp Token**，输入 `alice` 并点击 **Generate**，保存生成的临时用户 Token。重复此步骤为 `bob` 生成并保存 Token。登录时，用户 ID 和 Token 必须一一对应。

默认情况下，两个用户可以直接发送单聊消息。如果项目仅允许好友之间发送消息，请先参考[好友管理](user_relationship.html#好友管理)将 `alice` 和 `bob` 添加为好友，否则发送时可能返回错误码 `221`（`USER_NOT_ON_ROSTER`）。

有关控制台操作，详见 [Register a user](https://docs.agora.io/en/realtime-media/im/get-started/enable#register-a-user) 和 [Generate a user token](https://docs.agora.io/en/realtime-media/im/get-started/enable#generate-a-user-token)。

生产环境中，请在应用服务器实现 [Token 鉴权](https://docs.agora.io/en/realtime-media/im/build/secure-access-and-authentication/authentication)，由服务器向客户端下发用户 Token。请勿在客户端保存 App Certificate。

### 步骤 3：创建用户界面

创建 `index.html`，添加登录、退出登录、发送消息和显示收发结果所需的控件。页面通过 `/bundle.js` 加载 webpack 开发服务器提供的脚本。

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>Agora Chat 单聊</title>
</head>
<body>
  <h1>Agora Chat 单聊</h1>
  <p>
    <label>用户 ID <input id="userID" type="text"></label>
    <label>用户 Token <input id="token" type="password" autocomplete="off"></label>
    <button id="login" type="button">登录</button>
    <button id="logout" type="button" disabled>退出登录</button>
  </p>
  <p>
    <label>对方用户 ID <input id="peerId" type="text"></label>
    <label>消息内容 <input id="peerMessage" type="text"></label>
    <button id="send_peer_message" type="button" disabled>发送</button>
  </p>
  <div id="log" role="log"></div>
  <script src="/bundle.js"></script>
</body>
</html>
```

### 步骤 4：实现登录和单聊消息收发

创建 `index.js`，将 `your-app-id` 替换为步骤 2 中两个用户所属项目的 App ID。

[初始化 SDK](initialization.html) 时注册 `ChatManager`，并在登录前监听连接状态和消息事件。登录成功且连接状态为 `connected` 后，用户即可发送消息。创建单聊文本消息时，将 `conversationId` 设为对方的用户 ID，将 `conversationType` 设为 `singleChat`。

```javascript
import { ChatClient, ChatManager, isSDKError } from 'agora-chat';

const appId = 'your-app-id';
const client = ChatClient.init({
  appId,
  managers: [ChatManager],
});

const userInput = /** @type {HTMLInputElement} */ (document.getElementById('userID'));
const tokenInput = /** @type {HTMLInputElement} */ (document.getElementById('token'));
const peerInput = /** @type {HTMLInputElement} */ (document.getElementById('peerId'));
const messageInput = /** @type {HTMLInputElement} */ (document.getElementById('peerMessage'));
const loginButton = /** @type {HTMLButtonElement} */ (document.getElementById('login'));
const logoutButton = /** @type {HTMLButtonElement} */ (document.getElementById('logout'));
const sendButton = /** @type {HTMLButtonElement} */ (document.getElementById('send_peer_message'));

/** @param {string} text */
function appendLog(text) {
  const line = document.createElement('div');
  line.textContent = text;
  document.getElementById('log')?.append(line);
}

let loggedIn = false;
let busy = false;

function updateControls() {
  loginButton.disabled = busy || loggedIn;
  userInput.disabled = tokenInput.disabled = loginButton.disabled;
  logoutButton.disabled = busy || !loggedIn;
  sendButton.disabled = busy || !loggedIn || client.getConnectionState() !== 'connected';
  peerInput.disabled = messageInput.disabled = busy;
}

// 等待 SDK 返回结果时，防止重复提交或在发送过程中退出登录。
/**
 * @param {string} action
 * @param {() => Promise<void>} task
 */
async function runAction(action, task) {
  if (busy) return;
  busy = true;
  updateControls();
  try {
    await task();
  } catch (error) {
    const detail = isSDKError(error) ? '，错误码 ' + error.code : '';
    appendLog(action + '失败' + detail);
  } finally {
    busy = false;
    updateControls();
  }
}

// 网络暂时中断时保留登录状态，重连成功后恢复发送。
client.addEventHandler('connection', {
  onConnecting: updateControls,
  onConnected: updateControls,
  onDisconnected: ({ reason, errorCode }) => {
    // Token 过期或账号被强制下线时，当前会话已结束。
    if (reason === 'token-expired' || [108, 206, 207, 213, 214, 216, 217].includes(errorCode ?? -1)) {
      loggedIn = false;
      appendLog('登录已失效，请检查账号和 Token 后重新登录。');
    }
    updateControls();
  },
  onReconnectFailed: () => {
    updateControls();
    appendLog('重连失败，请检查网络。恢复网络后若仍无法发送，请退出后重新登录。');
  },
});

// 只显示单聊文本消息。
client.chatManager.addEventHandler('message', {
  onMessage: message => {
    if (message.conversationType === 'singleChat' &&
        message.type === 'text' && 'content' in message.body) {
      appendLog('收到 ' + message.from + ' 的消息：' + message.body.content);
    }
  },
});

loginButton.onclick = () => {
  const userId = userInput.value.trim();
  const token = tokenInput.value.trim();
  if (!userId || !token) {
    appendLog('请输入用户 ID 和用户 Token。');
    return;
  }

  return runAction('登录', async () => {
    await client.login({ userId, token });
    loggedIn = true;
    tokenInput.value = '';
    appendLog(userId + ' 登录成功');
  });
};

logoutButton.onclick = () => runAction('退出登录', async () => {
  await client.logout();
  loggedIn = false;
  appendLog('已退出登录');
});

sendButton.onclick = () => {
  const peerId = peerInput.value.trim();
  const peerMessage = messageInput.value.trim();
  if (!peerId || !peerMessage) {
    appendLog('请输入对方用户 ID 和消息内容。');
    return;
  }

  return runAction('发送', async () => {
    const message = client.chatManager.createTextMessage({
      conversationId: peerId,
      conversationType: 'singleChat',
      content: peerMessage,
    });
    const sent = await client.chatManager.sendMessage(message);
    messageInput.value = '';
    if (sent.type === 'text' && 'content' in sent.body) {
      appendLog('已发送给 ' + peerId + '：' + sent.body.content);
    }
  });
};
```

:::tip
如果使用 TypeScript，可以从 `agora-chat` 引入消息类型 `Message`。

```typescript
import { ChatClient, ChatManager, type Message } from 'agora-chat';
```
:::

### 步骤 5：运行项目

创建 `webpack.config.js`，将 `output.publicPath` 设为 `/`，使开发服务器提供的脚本路径与 `index.html` 中的 `/bundle.js` 一致。

```javascript
const path = require('path');

module.exports = {
  entry: './index.js',
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
    publicPath: '/',
  },
  devServer: {
    static: { directory: __dirname },
    port: 9000,
    open: true,
  },
};
```

在 `AgoraChat_quickstart` 目录下依次运行以下命令。

```bash
npm install
npm run start:dev
```

开发服务器会自动编译项目并打开 [http://localhost:9000](http://localhost:9000)。测试期间请保持终端开启。若需单独生成生产环境的脚本，可运行 `npm run build`，输出文件为 `dist/bundle.js`。

### 步骤 6：验证单聊消息收发

1. 在打开的页面中输入 `alice` 和对应的用户 Token，点击 **登录**，确认页面显示 `alice 登录成功`。
2. 使用另一个浏览器或无痕窗口打开 [http://localhost:9000](http://localhost:9000)，用 `bob` 和对应的用户 Token 登录。确认页面显示 `bob 登录成功`，并保持两个窗口打开。
3. 在 `alice` 的页面中，将 **对方用户 ID** 设为 `bob`，在 **消息内容** 中输入 `Hello`。等 **发送** 按钮可用后，点击该按钮。
4. 对照下表检查两个页面的显示结果。

| 页面 | 预期结果 | 含义 |
| --- | --- | --- |
| `alice` | `已发送给 bob：Hello` | Chat 服务器已接受消息。 |
| `bob` | `收到 alice 的消息：Hello` | `bob` 的当前设备已收到并显示消息。 |

发送成功无法确认对方是否已读。有关送达和已读回执，详见[消息回执](message_receipt.html)。

如果发送失败，页面会保留消息内容。根据页面显示的 [SDK 错误码](error.html) 排查问题后，点击 **发送** 重试。
