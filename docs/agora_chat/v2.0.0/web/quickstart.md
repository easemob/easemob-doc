# Agora Chat Web 快速开始

本页面介绍如何快速集成 Agora Chat Web SDK，并基于 SDK 实现单聊文本消息的发送和接收。

## 实现原理

下图展示客户端发送和接收一对一文本消息的工作流程。

![Agora Chat 单聊文本消息收发流程](../image/web/sendandreceivemsg.png)

## 环境准备

新建 `AgoraChat_quickstart` 目录。在该目录下运行 `npm init` 命令创建 `package.json` 文件，然后创建以下文件：

- `index.html`：用于设置 Web 应用的用户界面；
- `index.js`：用于实现 SDK 初始化、登录、消息发送和消息接收逻辑。

此时你的目录中包含以下文件：

AgoraChat_quickstart<br>
├─ index.html<br>
├─ index.js<br>
└─ package.json

## 前提条件

- 有效的 [Agora 开发者账号](https://docs.agora.io/en/introduction/account#sign-up-for-an-agora-account)；
- 在 [Agora Console](https://console.agora.io/) 创建项目并 [启用 Chat](https://docs.agora.io/en/realtime-media/im/get-started/enable#enable-chat)，获取项目的 [App ID](https://docs.agora.io/en/introduction/account#get-the-app-id-and-app-certificate)；
- 已安装 [npm](https://www.npmjs.com/get-npm)；
- 使用现代浏览器，如 Chrome、Firefox、Safari，或使用这些浏览器引擎的其他浏览器（例如 Microsoft Edge），不支持 Internet Explorer (IE)。

## 实现流程

本节介绍如何将 Agora Chat Web SDK 集成到项目中。

### 步骤 1：集成 SDK

- 在 `package.json` 的 `dependencies` 字段中加入 `agora-chat` 及对应版本：

```json
{
    "name": "agora-chat-quickstart",
    "version": "1.0.0",
    "private": true,
    "dependencies": {
        "agora-chat": "2.0.0"
    }
}
```

### 步骤 2：创建用户

在 [Agora Console](https://console.agora.io/) 为同一项目创建两个测试用户，并分别生成用户 Token，用于测试单聊消息互发。

On the **RTC Services** page, click **Open Chat Console** on the **Chat** card. In the Chat Console sidebar, click **User Management**, then click **Create User**. Enter a **User ID** and click **Save**.

To generate a temporary user token for testing, in the Chat **Basic Information** panel, under **Chat User Temp Token**, enter a registered user ID, then click **Generate**.

详见 [Register a user](https://docs.agora.io/en/realtime-media/im/get-started/enable#register-a-user) 和 [Generate a user token](https://docs.agora.io/en/realtime-media/im/get-started/enable#generate-a-user-token)。

生产环境中，在应用服务器实现 [Token 鉴权](https://docs.agora.io/en/realtime-media/im/build/secure-access-and-authentication/authentication)，由应用服务器向客户端下发用户 Token，避免在客户端暴露 App Certificate 等敏感凭据。

### 步骤 3：实现用户界面

`index.html` 的内容如下。

`<script src="./dist/bundle.js"></script>` 用于引用 webpack 打包后的 `bundle.js` 文件。webpack 的配置在后续步骤中介绍。

```html
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Agora Chat Examples</title>
</head>

<body>
    <h2 class="left-align">Agora Chat Examples</h2>
    <form id="loginForm">
        <div class="col" style="min-width: 433px; max-width: 443px">
            <div class="card" style="margin-top: 0px; margin-bottom: 0px;">
                <div class="row card-content" style="margin-bottom: 0px; margin-top: 10px;">
                    <div class="input-field">
                        <label>User ID</label>
                        <input type="text" placeholder="User ID" id="userID">
                    </div>
                    <div class="input-field">
                        <label>Token</label>
                        <input type="text" placeholder="Token" id="token">
                    </div>
                    <div class="row">
                        <div>
                            <button type="button" id="login">login</button>
                            <button type="button" id="logout">logout</button>
                        </div>
                    </div>
                    <div class="input-field">
                        <label>Peer user ID</label>
                        <input type="text" placeholder="Peer user ID" id="peerId">
                    </div>
                    <div class="input-field">
                        <label>Peer Message</label>
                        <input type="text" placeholder="Peer message" id="peerMessage">
                        <button type="button" id="send_peer_message" disabled>send</button>
                    </div>
                </div>
            </div>
        </div>
    </form>
    <hr>
    <div id="log"></div>
</body>
<script src="./dist/bundle.js"></script>
</html>
```

### 步骤 4：实现消息收发

`index.js` 的内容如下。本文使用 `import` 方法导入 SDK，并使用 webpack 对 JavaScript 文件进行打包。你需要将代码中的 `your-app-id` 替换为在 [Agora Console](https://console.agora.io/) 获取的项目 App ID。初始化时注册 `ChatManager`，用于创建和发送消息；更多配置见 [初始化文档](initialization.html)。

```javascript
import { ChatClient, ChatManager } from 'agora-chat';

const appId = 'your-app-id';

/** @param {string} text */
const appendLog = text => {
  const log = document.getElementById('log');
  if (log) log.appendChild(document.createElement('div')).append(text);
};

// 初始化 SDK，并注册 ChatManager。相关参数配置详见初始化文档。
const client = ChatClient.init({
  appId,
  managers: [ChatManager],
});

const sendButton = /** @type {HTMLButtonElement} */ (document.getElementById('send_peer_message'));
const loginButton = /** @type {HTMLButtonElement} */ (document.getElementById('login'));
const logoutButton = /** @type {HTMLButtonElement} */ (document.getElementById('logout'));
/** @param {string} id */
function readInput(id) {
  const input = document.getElementById(id);
  return input instanceof HTMLInputElement ? input.value.trim() : '';
}

let loggedIn = false;
function updateSendButton() {
  sendButton.disabled = !loggedIn || client.getConnectionState() !== 'connected';
}

// 同时检查登录结果和连接状态。
client.addEventHandler('connection', {
  onConnecting: () => {
    sendButton.disabled = true;
  },
  onConnected: () => {
    updateSendButton();
    appendLog('Connect success!');
  },
  onReconnectFailed: () => {
    sendButton.disabled = true;
  },
  onDisconnected: () => {
    sendButton.disabled = true;
    appendLog('Disconnected.');
  },
});

// 监听消息。普通消息统一通过 onMessage 回调接收。
client.chatManager.addEventHandler('message', {
  onMessage: message => {
    console.log(message);
    if (message.type === 'text' && 'content' in message.body) {
      appendLog('Message from: ' + message.from + ' Message: ' + message.body.content);
    }
  },
});

// 按钮行为定义。
window.onload = function () {
  // 登录。
  loginButton.onclick = async function () {
    const userId = readInput('userID');
    const token = readInput('token');
    if (!userId || !token) {
      appendLog('Enter a user ID and token.');
      return;
    }
    loggedIn = false;
    updateSendButton();

    try {
      await client.login({
        userId,
        token,
      });
      loggedIn = true;
      updateSendButton();
      appendLog('Login success.');
    } catch (e) {
      console.log('login failed', e);
      appendLog('Login failed.');
    }
  };

  // 登出。
  logoutButton.onclick = async function () {
    sendButton.disabled = true;
    try {
      await client.logout();
      loggedIn = false;
      appendLog('Logout success.');
    } catch (e) {
      console.error('logout failed', e);
      updateSendButton();
      appendLog('Logout failed.');
    }
  };

  // 发送一条单聊文本消息。
  sendButton.onclick = async function () {
    if (!loggedIn || client.getConnectionState() !== 'connected') {
      appendLog('Log in and wait for the connection.');
      return;
    }
    const peerId = readInput('peerId');
    const peerMessage = readInput('peerMessage');
    if (!peerId || !peerMessage) {
      appendLog('Enter a peer user ID and a message.');
      return;
    }

    try {
      const message = client.chatManager.createTextMessage({
        conversationId: peerId,
        conversationType: 'singleChat',
        content: peerMessage,
      });
      await client.chatManager.sendMessage(message);
      appendLog('Message send to: ' + peerId + ' Message: ' + peerMessage);
    } catch (e) {
      console.log('send private text failed', e);
      appendLog('Message send failed.');
    }
  };
};
```

:::tip
对于 TypeScript，可以按需从 `agora-chat` 引入类型声明，例如：

```typescript
import { ChatClient, ChatManager, type Message } from 'agora-chat';
```
:::

### 步骤 5：运行项目

本文使用 webpack 对项目进行打包，并使用 `webpack-dev-server` 运行项目。

1. 在 `package.json` 的 `devDependencies` 字段中添加 `webpack`、`webpack-cli` 和 `webpack-dev-server`，并在 `scripts` 字段中添加 `build` 和 `start:dev` 命令。

```json
{
    "name": "agora-chat-quickstart",
    "version": "1.0.0",
    "private": true,
    "scripts": {
        "build": "webpack --config webpack.config.js",
        "start:dev": "webpack serve --config webpack.config.js"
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

2. 在项目根目录中添加 `webpack.config.js` 文件，用于配置 webpack。文件内容如下：

```javascript
const path = require('path');

module.exports = {
    entry: './index.js',
    mode: 'production',
    output: {
        filename: 'bundle.js',
        path: path.resolve(__dirname, './dist'),
    },
    devServer: {
        static: {
            directory: path.resolve(__dirname, '.'),
        },
        compress: true,
        port: 9000,
        open: true,
    },
};
```

此时你的目录中包含以下文件：

AgoraChat_quickstart<br>
├─ index.html<br>
├─ index.js<br>
├─ package.json<br>
└─ webpack.config.js

3. 在项目根目录运行以下命令，安装依赖项。

```bash
npm install
```

4. 以下两个命令依次执行。先构建项目，完成后再启动开发服务器。

```bash
# 使用 webpack 打包。
npm run build

# 使用 webpack-dev-server 运行项目。
npm run start:dev
```

项目启动后，打开 `http://localhost:9000`，输入第一个测试用户的用户 ID 和 Token，点击 **login** 登录。使用另一个浏览器或无痕窗口，以第二个测试用户登录同一项目。登录成功后，在任一页面输入对端用户 ID 和消息，点击 **send**，在对端页面查看收到的文本消息。开发服务器运行期间保持终端开启。
