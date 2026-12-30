# 消息表情回复 Reaction

<Toc />

环信即时通讯 IM 提供消息表情回复（下文统称 “Reaction”）功能。用户可以在单聊和群聊中对消息添加、删除表情。表情可以直观地表达情绪，利用 Reaction 可以提升用户的使用体验。同时在群组中，利用 Reaction 可以发起投票，根据不同表情的追加数量确认投票。

:::tip
1. **开通方式**：要使用 Reaction 功能，需在 [环信控制台](https://console.easemob.com/user/login) 开通。具体操作步骤详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。
2. **适用范围**：目前 Reaction 仅适用于单聊和群组。聊天室暂不支持 Reaction 功能。
3. **使用限制**：关于 Reaction 的详细使用限制，详见 [产品使用限制](limitation.html) 文档。
:::

## 技术原理

环信即时通讯 IM SDK 支持你通过调用 API 在项目中实现如下功能：

- `addReaction` 在消息上添加 Reaction；
- `deleteReaction` 删除消息的 Reaction；
- `getReactionList` 获取消息的 Reaction 列表；
- `getReactionDetail` 获取 Reaction 详情；
- `getReactionDetailBatch` 批量查询 Reaction 的添加用户；
- `getHistoryMessages ` 获取漫游消息中的 Reaction。

添加 Reaction：

![](/images/web/web_chat_reaction_add_reaction.png)

查看 Reaction：

![](/images/web/web_group_chat_reaction_detail_another_version.png)

## 前提条件

开始前，请确保满足以下条件：

1. 完成 `4.0.5 及以上版本` SDK 初始化，详见 [快速开始](quickstart.html)。
2. 了解环信即时通讯 IM API 的 [使用限制](/product/limitation.html)。
3. 已在[环信控制台](https://console.easemob.com/user/login)开通 Reaction 功能。

## 实现方法

### 在消息上添加 Reaction

调用 `addReaction` 在消息上添加 Reaction。对于单聊会话，对端用户会收到 `onReactionChange` 事件，而群聊会话中，除操作者之外的其他群组成员均会收到该事件。该事件中的信息包括会话 ID、消息 ID，该消息的 Reaction 列表和 Reaction 操作列表（列明添加者的用户 ID、添加的 Reaction 的 ID 以及明确该操作为添加操作）。

对于同一条 Reaction，一个用户只能添加一次，重复添加会报错误 1101。

示例代码如下：

```javascript
// 添加 Reaction。
conn.addReaction({ messageId: "messageId", reaction: "reaction" });

// 监听 Reaction 更新。
conn.addEventHandler("REACTION", {
  onReactionChange: (reactionMsg) => {
    console.log(reactionMsg);
  },
});
```

### 删除消息的 Reaction

调用 `deleteReaction` 删除消息的 Reaction。对于单聊会话，对端用户会收到 `onReactionChange` 事件，而群聊会话中，除操作者之外的其他群组成员均会收到该事件。该事件中的信息包括会话 ID、消息 ID，该消息的 Reaction 列表和 Reaction 操作列表（列明删除者的用户 ID、删除的 Reaction 的 ID 以及明确该操作为删除操作）。

示例代码如下：

```javascript
// 删除 Reaction。
conn.deleteReaction({ messageId: "messageId", reaction: "reaction" });

// 监听 Reaction 更新。
conn.addEventHandler("REACTION", {
  onReactionChange: (reactionMsg) => {
    console.log(reactionMsg);
  },
});
```

### 获取消息的 Reaction 列表

调用 `getReactionList` 方法可以从服务器获取多条指定消息的 Reaction 概览列表。每条 Reaction 概览包含表情标识、添加该表情的用户总数以及最早添加该表情的三个用户的用户 ID。示例代码如下：

```javascript
conn
  .getReactionList({ chatType: "singleChat", messageId: ["messageId1", "messageId2"] })
  .then((res) => {
    console.log(res);
  });
```

### 获取 Reaction 详情

调用 `getReactionDetail` 方法可以从服务器分页获取指定 Reaction 的详情，包括表情标识、添加该表情的用户总数以及添加该表情的用户 ID 列表。你可以通过分页查询获取完整的用户 ID 列表。示例代码如下：

```javascript
conn
  .getReactionDetail({
    messageId: "messageId",
    reaction: "reaction",
    // cursor：开始获取数据的游标位置。首次调用方法时传 `null` 、空字符串（''）或不传该字段。后续调用传入上一次查询结果的游标 res.data.cursor，若 cursor 的值为空字符串（''），表示当前为最后一页数据。
    cursor: null,
    //pageSize：每页返回的数量。默认为 20，最大为 100。
    pageSize: 20,
  })
  .then((res) => {
    console.log(res);
  });
```

### 批量查询 Reaction 的添加用户

使用环信即时通讯 IM Web SDK 4.27.0 或以上版本时，你可以调用 `getReactionDetailBatch`，一次获取指定单聊或群聊消息下每种表情对应的用户 ID 列表。例如，打开消息的表情面板时，你可以展示每种表情的添加人数和添加者的头像，并高亮当前用户已添加的表情。

每次只能查询一条消息，不支持查询聊天室和消息话题中的消息。

调用时，将下表中的参数放在同一个对象中。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `messageId` | `string` | 是 | 单条消息的服务端 ID，不能为空。 |
| `limit` | `number` | 否 | 每种表情最多返回的用户数，取值为 [1,50] 内的整数。默认为 `50`。 |

以下示例使用已登录的 `conn` 实例，将 `limit` 设为 `2`，每种表情最多返回 2 个用户的 ID，最早添加该表情的用户排在首位。

```javascript
async function loadReactions(conn, messageId) {
  try {
    const { data } = await conn.getReactionDetailBatch({
      messageId,
      limit: 2,
    });
    if (data.length === 0) {
      // 该消息没有表情回复。
      return;
    }
    for (const item of data) {
      const reaction = item.reaction;
      const userCount = item.count;
      const userIds = item.userList;
      const addedBySelf = item.state;
      // 根据表情标识更新对应的用户头像、人数和选中状态。
    }
  } catch (error) {
    console.error("查询失败", error.type, error.message);
  }
}
```

查询成功后，响应的 `data` 字段为数组，每个元素对应一种表情。若消息没有表情回复，则 `data` 为空数组。

`data` 数组中每个对象的字段如下。

| 字段 | 描述 |
| :--- | :--- |
| `reaction` | 表情标识，例如 `clap`。由于各表情的返回顺序不固定，请根据 `reaction` 匹配查询结果。 |
| `count` | 添加该表情的用户总数，不受 `limit` 限制。 |
| `userList` | 添加该表情的用户 ID 列表，按添加时间正序排列，最多返回 `limit` 个用户的 ID。 |
| `state` | 当前登录用户是否已添加该表情。`true` 表示已添加，`false` 表示未添加。如果当前用户添加表情的时间较晚，其用户 ID 可能不在返回的列表中，但此时该值仍为 `true`。 |

:::tip
- 例如，用户 A、B、C、D、E 依次添加了同一种表情。若 `limit` 设为 `2`，则 `count` 为 `5`，`userList` 仅包含最早添加该表情的用户 A 和 B 的 ID。
- 批量查询不支持分页。需要查询某种表情的完整用户 ID 列表时，请调用 `getReactionDetail` 分页获取，详见 [获取 Reaction 详情](#获取-reaction-详情)。
:::

#### 常见错误与排查

若查询失败，可根据 `error.type` 和 `error.message` 排查。其他错误码详见 [错误码](error.html)。

| 错误码 | 可能原因 | 处理建议 |
| :--- | :--- | :--- |
| -3（`Code.REQUEST_PARAMETER_ERROR`） | 消息 ID 为空，或 `limit` 不是 1～50 的整数。 | 确认消息已发送成功或已从服务器同步，并将 `limit` 设为 1～50 的整数。 |
| 505（`Code.SERVICE_NOT_ENABLED`） | 应用未开通 Reaction 功能。 | 在环信控制台检查应用的消息表情回复功能是否已开通。具体操作步骤详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。 |
| 50（`Code.MAX_LIMIT`） | 服务端返回数量超限提示，例如该消息的 Reaction 数量已达上限。 | 核对错误描述和应用的 Reaction 数量限制。调整 `limit` 只会改变返回的用户数。每条消息默认最多支持添加 20 个 Reaction。如需提升此上限，请联系环信商务。 |

### 获取漫游消息中的 Reaction

调用 `getHistoryMessages` 可以获取漫游消息，如果一条消息已添加 Reaction，消息体中会包含 Reaction 概览。

示例代码如下：

```javascript
let options = {
  // 对方的用户 ID 或者群组 ID 或聊天室 ID。
  targetId: "user1",
  // 每页期望获取的消息条数。取值范围为 [1,50]，默认值为 20。
  pageSize: 20,
  // cursor：查询的起始消息 ID。若该参数设置为 `-1`、`null` 或空字符串，从最新消息开始。后续调用传入上一次查询结果的游标 res.data.cursor，若 cursor 的值为空字符串（''），表示当前为最后一页数据。
  cursor: -1,
  // 会话类型：（默认） `singleChat`：单聊；`groupChat`：群聊。
  chatType: "groupChat",
  // 消息搜索方向：（默认）`up`：按服务器收到消息的时间的逆序获取；`down`：按服务器收到消息的时间的正序获取。
  searchDirection: "up",
};
WebIM.conn
  .getHistoryMessages(options)
  .then((res) => {
    // 成功获取历史消息。
    console.log(res);
  })
  .catch((e) => {
    // 获取失败。
  });

```
