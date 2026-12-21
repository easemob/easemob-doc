# 会话列表

## 功能说明

- **本地会话列表：** 对于单聊、群组聊天和聊天室会话，用户收发消息时，SDK 会在本地创建或更新对应会话，并将其维护在本地会话列表缓存中。应用可从本地内存或数据库读取会话列表，用于展示会话名称、头像、最后一条消息、未读数、置顶状态和会话标记等信息。
- **服务端与本地数据：** Chat server 和 SDK 本地均可维护会话列表数据：服务端保存当前用户的会话状态，SDK 本地缓存用于客户端快速读取和展示会话列表。完成 SDK 初始化并成功登录后，SDK 会自动维护本地会话列表；会话同步、收发消息、删除会话、清空未读数、设置或取消置顶、添加或移除会话标记等操作均可能更新本地列表。
- **同步与变更通知：** SDK 默认在登录后自动同步服务端会话列表。要读取本次同步的数据，请等待会话列表同步成功。当本地会话列表发生变化时，SDK 会通过会话列表更新事件通知应用；同一账号在其他设备上设置或取消会话置顶时，当前设备也可通过多设备事件感知该变更。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化并连接到服务器，详见 [快速开始](quickstart.html)。
- SDK 初始化时已注册 `ChatManager`，能够通过 `client.chatManager` 调用消息和会话相关接口。
- 了解 Agora Chat API 的使用限制，详见 [使用限制](limitation.html)。

:::tip
本地会话列表缓存依赖浏览器本地存储功能，建议在现代浏览器中使用，例如 Chrome、Firefox、Safari 以及使用这些引擎的其他浏览器（例如 Microsoft Edge），**不支持 Internet Explorer（IE）浏览器**。
:::

## 获取会话列表

默认情况下，用户登录成功后，SDK 会自动将服务端会话列表同步到本地。要展示本次登录同步的结果，请在登录前注册同步监听器，等会话列表同步成功后，再调用 `getConversationList` 读取本地会话列表。

### 登录后自动同步会话列表

初始化 SDK 时，`enableSyncData` 默认为 `['conversation']`。以下示例显式开启会话列表同步，并注册用于读取会话的 `ChatManager`。

对于每个终端用户，服务器默认保存最新的 100 条会话。超过此数量限制时，新创建的会话将自动覆盖最早的旧会话。当某个会话中的所有消息记录过期后，该会话即被视为 [空会话](conversation_overview.html#会话列表与空会话)。默认情况下，从服务端拉取会话列表时不包含空会话。如需要拉取空会话，需在 SDK 初始化时在 `syncConversationListConfig.includeEmpty` 设置为 `true`。注意，空会话将占用会话拉取名额。若希望拉取会话时不包含空会话，同时避免其占用会话名额，请 Contact [support@agora.io](mailto:support@agora.io)。

:::tip
通过 RESTful 接口发送的消息默认不创建或写入会话。若会话中的最新一条消息通过 RESTful 接口发送，获取会话列表时，该会话中的最新一条消息显示为通过非 RESTful 接口发送的最新消息。若要开通 RESTful 接口发送的消息写入会话列表的功能，需 Contact [support@agora.io](mailto:support@agora.io)。
:::

```typescript
const client = ChatClient.init({
  appId: 'your-app-id',
  managers: [ChatManager],
  enableSyncData: ['conversation'],
  syncConversationListConfig: { includeEmpty: false },
});
```

如需同时同步好友列表和已加入的群组列表，将 `enableSyncData` 设为 `['conversation', 'contact', 'group']`，并同时注册 `ContactManager`、`UserInfoManager` 和 `GroupManager`。将 `enableSyncData` 设为 `[]` 可关闭登录后的自动数据同步。详见 [设置登录后自动同步数据](initialization.html#设置登录后自动同步数据)。

### 监听会话列表同步状态

在调用 `client.login` 前，通过 `client.addEventHandler` 监听 `onSyncDataStart` 和 `onSyncDataFinished`。SDK 分别通知各类数据的同步状态。以下示例只处理 `dataType` 为 `'conversation'` 的事件。

```typescript
client.addEventHandler('conversation-sync-listener', {
  onSyncDataStart: event => {
    if (event.dataType === 'conversation') {
      console.log('会话列表同步开始');
    }
  },
  onSyncDataFinished: event => {
    if (event.dataType !== 'conversation') return;

    if (event.status === 'success') {
      const conversations = client.chatManager.getConversationList();
      console.log('同步后的会话列表', conversations);
    } else {
      console.warn('会话列表同步失败', event.error);
    }
  },
});

await client.login({
  userId: 'your-user-id',
  token: 'your-token',
});
```

`client.login` 成功返回时，会话列表可能仍在同步。请根据 `onSyncDataFinished` 事件中的 `status` 判断本次同步结果。

- `success` 表示同步成功，此时可读取更新后的本地会话列表。
- `failed` 表示同步失败，可通过 `error` 查看原因。此时本地列表可能为空或仍包含上次同步的数据。

不再需要监听同步状态时，调用 `client.removeEventHandler('conversation-sync-listener')` 移除监听器。

### 获取本地所有或筛选的会话

调用 `client.chatManager.getConversationList()` 可一次性读取本地缓存中的全部非空会话。该方法同步返回 `ReadonlyArray<ConversationItem>`，不发起网络请求，也不需要传入分页游标。

你可以传入 `isPinned` 筛选置顶会话，或传入 `mark` 筛选带指定标记的会话。`mark` 的取值为 0 到 19 的整数。同时传入两个条件时，SDK 仅返回同时满足这两个条件的会话。

```typescript
// 获取全部非空会话。
const allConversations = client.chatManager.getConversationList();

// 获取置顶会话。
const pinnedConversations = client.chatManager.getConversationList({
  isPinned: true,
});

// 获取带标记 3 的会话。
const markedConversations = client.chatManager.getConversationList({
  mark: 3,
});
```

会话列表按以下优先级排序。

1. 按置顶时间倒序排列，置顶会话排在非置顶会话之前。
2. 置顶时间相同或均未置顶时，按最后一条消息的时间倒序排列。缺少消息时间时，使用会话更新时间。
3. 上述时间均相同时，使用 `localeCompare` 按会话 ID 升序排列。

`getConversationList` 返回的每一项均为 `ConversationItem`，主要字段如下：

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `conversationId` | String | 会话 ID。单聊为对方用户 ID，群聊为群组 ID，聊天室为聊天室 ID。 |
| `conversationType` | String | 会话类型，取值为 `singleChat`、`groupChat` 或 `chatRoom`。 |
| `unreadCount` | Number | 该会话的未读消息数。 |
| `lastMessage` | `SessionMessageSnippet \| null` | 最后一条消息的摘要。空会话的值为 `null`。 |
| `lastMessageAt` | Number | 最近一条消息的时间戳，单位为毫秒。 |
| `isPinned` | Boolean | 会话是否置顶。 |
| `pinnedTimestamp` | Number | 会话置顶时间戳，单位为毫秒。 |
| `marks` | Array | 会话已应用的标记列表。 |
| `readAt` | Number | 会话已读位置或已读时间戳。 |
| `remindType` | String | 会话的推送通知方式，取值为 `DEFAULT`、`ALL`、`AT` 或 `NONE`。 |
| `conversationName` | String | 会话显示名称。 |
| `conversationAvatar` | String | 会话头像 URL，未提供时为 `undefined`。 |

## 获取会话名称和头像

Web SDK 的会话列表项 `ConversationItem` 中提供 `conversationName` 和 `conversationAvatar`，可用于会话列表展示。

- 单聊会话：分别为对端用户的昵称和头像。
- 群聊会话：分别为群名称和群头像。
- 聊天室会话：会话列表项通常不会自动补全聊天室名称和头像；如需展示聊天室名称或头像，建议业务侧通过聊天室详情接口获取并自行维护展示信息。
- 相关用户、好友或群组信息尚未同步、未加载或不可用时，`conversationName` 可能为会话 ID，`conversationAvatar` 可能为 `undefined`。

```typescript
const conversations = client.chatManager.getConversationList();

conversations.forEach(conversation => {
  const conversationName = conversation.conversationName;
  const conversationAvatar = conversation.conversationAvatar;

  console.log('会话名称:', conversationName);
  console.log('会话头像:', conversationAvatar);
});
```

如需读取本次登录同步后的数据，请等待 [会话列表同步成功](#从服务端获取会话列表)。

## 展示最后一条消息摘要

会话列表通常展示最后一条消息的简短摘要。SDK 提供消息数据，应用需根据消息类型生成展示文案，并按界面需要截断文本。下表中的文案仅为示例，不是 SDK 的固定返回值。

| 消息类型 | 建议的摘要内容 |
| :--- | :--- |
| 文本 | 展示文本内容。 |
| 图片（含 GIF） | 展示“[图片]”；如需区分 GIF，可由应用调整文案。 |
| 语音 | 展示“[语音]”，可附加语音时长。 |
| 视频 | 展示“[视频]”。 |
| 文件 | 展示“[文件]”，可附加文件名。 |
| 位置 | 展示“[位置]”，可附加地点名称或地址。 |
| 自定义 | 根据自定义事件和业务参数生成摘要，无法识别时使用兜底文案。 |
| 合并 | 使用消息体提供的标题或摘要，也可统一展示“[聊天记录]”。 |
| 复合 | 展示“[复合消息]”，或按消息体顺序组合文本与类型标签，例如“你好 [图片]”。 |

透传消息用于业务指令，不作为普通会话摘要展示。

`ConversationItem.lastMessage` 提供最后一条消息的结构化摘要数据，并非可直接展示的字符串。通过 `lastMessage.type` 判断消息类型；普通消息的 `body` 为对象，复合消息的 `body` 为分段数组。`lastMessage` 为 `null` 时，可将展示摘要设为空字符串。以下示例使用固定标签展示非文本消息，并优先使用合并消息自带的摘要：

```typescript
for (const conversation of client.chatManager.getConversationList()) {
  const lastMessage = conversation.lastMessage;
  let summary = '';
  if (lastMessage) {
    const body = lastMessage.body;
    // 复合消息使用分段数组，不能按普通消息直接读取 body.content。
    if (lastMessage.type === 'multi_body' && Array.isArray(body)) {
      summary = '[复合消息]';
    } else if (!Array.isArray(body)) {
      const singleBody = body as Record<string, unknown>;
      switch (lastMessage.type) {
        case 'text':
          summary = typeof singleBody.content === 'string' ? singleBody.content : '';
          break;
        case 'image': summary = '[图片]'; break;
        case 'voice': summary = '[语音]'; break;
        case 'video': summary = '[视频]'; break;
        case 'file': summary = '[文件]'; break;
        case 'location': summary = '[位置]'; break;
        case 'custom': summary = '[自定义消息]'; break;
        case 'combine':
          summary = typeof singleBody.summary === 'string' && singleBody.summary
            ? singleBody.summary : '[聊天记录]';
          break;
        case 'cmd': break;
        default: summary = '[消息]'; break;
      }
    } else {
      summary = '[消息]';
    }
  }
  // 使用 summary 更新当前会话的摘要。
}
```

:::tip
复合消息的 `lastMessage.type` 为 `multi_body`，`lastMessage.body` 直接为分段数组。如需组合各分段的摘要，应按数组顺序读取每个分段的 `type` 及其内容，不要直接读取 `lastMessage.body.content`。各分段字段与读取方式请参见 [接收复合消息](message_receive.html#接收复合消息)。
:::

会话列表更新后，应使用最新会话列表项中的 `lastMessage` 重新生成摘要，监听方式请参见 [监听会话列表更新](#监听会话列表更新)。

## 会话列表数据更新场景

| 场景 | 是否影响服务端会话列表 | 是否影响本地会话列表 | 说明 |
| :--- | :--- | :--- | :--- |
| 登录后的会话同步 | 否 | 是 | 从服务端拉取会话列表并写入本地缓存，不修改服务端数据。 |
| 收发消息 | 是 | 是 | 会更新服务端会话状态，同时更新本地会话的最后一条消息、排序、未读数等信息。 |
| 设置或取消会话置顶 | 是 | 是 | 会同步服务端置顶状态，并更新本地会话的置顶状态。 |
| 添加或移除会话标记 | 是 | 是 | 会同步服务端会话标记，并更新本地会话的 `marks` 字段。 |
| 删除会话 | 是 | 是 | 会删除服务端当前用户侧的会话记录，并同步删除本地会话缓存；是否删除漫游消息取决于 `deleteRoamingMessages`。 |
| 清空单个会话未读数 | 请求成功时影响 | 命中缓存时影响 | 先更新本地 `unreadCount` 和 `readAt`，再请求服务端。命中缓存时，即使服务端请求失败，Promise 也可能成功完成。 |
| 清空全部会话未读数 | 请求成功时影响 | 请求成功后影响 | 先请求服务端，成功后更新本地全部会话。未连接时请求失败。 |

:::tip
表格中的“影响服务端会话列表”指会修改服务端保存的当前用户会话状态，例如，最后消息、置顶状态、会话标记、会话删除状态或未读状态；“影响本地会话列表”指会修改 SDK 本地缓存中的会话列表数据，并可能触发 `onConversationListUpdate`。登录后的会话同步仅从服务端拉取会话列表并更新本地缓存，不会修改服务端会话列表。
:::

## 监听会话列表更新

当会话列表发生变化时，SDK 会触发 `onConversationListUpdate` 事件。该事件可能由会话同步、收发消息、用户资料变化、置顶、标记、删除会话、清零未读数等操作触发。

事件回调中的 `items` 为 SDK 当前完整且已排序的会话列表快照；简单 UI 可直接使用该字段刷新会话列表。如果业务层需要保留自定义本地字段，可结合 `patch` 做增量合并。

```typescript
client.addEventHandler('conversation-listener', {
  onConversationListUpdate: payload => {
    console.log('会话列表更新原因:', payload.reason);
    console.log('当前完整会话列表:', payload.items);
    console.log('本次变化补丁:', payload.patch);
  },
});
```

如果页面销毁或不再需要监听该事件，可以调用 `client.removeEventHandler` 移除对应监听器。

```typescript
client.removeEventHandler('conversation-listener');
```

## 接口最佳实践

| 场景 | 说明 | 推荐做法 |
| :--- | :--- | :--- |
| 会话列表更新 | `getConversationList` 从 SDK 本地会话列表缓存中读取当前已有的非空会话，不发起网络请求。收发消息、会话同步、置顶、标记、删除会话、清零未读数等操作可能更新本地会话列表，并触发 `onConversationListUpdate`。 | 1. 登录后通过 `onSyncDataFinished` 确认会话列表自动同步成功。<br/>2. 展示会话列表时，建议监听 `onConversationListUpdate`，使用事件中的 `items` 刷新 UI。<br/>3. 如需主动读取当前本地非空会话列表，可调用 `getConversationList`。 |
| 会话展示信息 | `ConversationItem` 提供会话列表展示所需的基础字段，例如 `conversationName`、`conversationAvatar`、`lastMessage` 和 `unreadCount`，但不等同于完整用户属性或完整群组详情。 | 1. 会话列表可优先使用 `ConversationItem` 中的展示字段渲染。<br/>2. 如需展示更完整的用户资料或群组信息，可按需调用 [用户属性接口](userprofile.html#从服务端获取用户的所有属性) 或 [群组详情接口](group_attributes.html#获取群组详情)。 |

## 接口列表

| API | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`getConversationList`](#获取本地所有或筛选的会话) | `ChatManager` | 从 SDK 本地会话列表缓存读取会话列表，并支持按置顶状态或会话标记筛选。 |
