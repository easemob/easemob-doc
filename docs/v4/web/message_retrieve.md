# 获取历史消息

<Toc />

通过消息漫游，用户可以在不同设备上从服务端获取已保存的历史消息。若发送方通过 [设置消息控制项](message_control.html) 关闭了某条消息的云端历史存储，服务端查询结果不包含该消息。本地仍可保存这条消息。

本文介绍环信即时通讯 IM SDK 如何从服务器获取历史消息。

## 技术原理

利用环信即时通讯 IM SDK 可从服务器获取历史消息，主要方法如下：

- `getHistoryMessages`：基于 `searchOptions` 参数对象从服务器获取指定会话的消息。

## 前提条件

开始前，请确保已完成 SDK 初始化并连接到服务器，详见 [快速开始](quickstart.html)。

## 实现方法

### 从服务器获取指定会话的消息

你可以调用 `getHistoryMessages` 方法基于 `searchOptions` 参数对象允许用户按消息发送方、消息类型或时间段从服务器分页拉取历史消息。为确保数据可靠，我们建议你每次获取 20 条消息，最大不超过 50。分页查询时，若满足查询条件的消息总数大于 `pageSize` 的数量，则返回 `pageSize` 数量的消息，若小于 `pageSize` 的数量，返回实际条数。消息查询完毕时，返回的消息条数小于 `pageSize` 的数量。

对于群组聊天，你可以通过设置 `searchOptions` 对象中的 `from` 参数拉取群组中单个成员发送的历史消息。

:::tip
1. 若使用该 API，需将 SDK 版本升级至 V4.1.6 版本或以上。
2. **默认可获取单聊和群组聊天的历史消息。若要获取聊天室的历史消息，需联系环信商务。**
3. 自 4.11.0 起，Web V4 获取单聊历史消息时会读取服务端保存的消息送达状态和已读状态。该功能仅适用于单聊，默认关闭，**需联系环信商务开通**。只有收到对应的消息级已读回执或送达回执，才能确定相应状态；若返回消息缺少对应的回执状态字段，应按“未回执／状态未知”处理。
4. 历史消息在服务器上的存储时间与产品的套餐包相关，详见 [IM 套餐包功能详情](/product/product_package_feature.html)。
:::

```javascript
conn.getHistoryMessages({
  // 单聊为对端用户 ID，群组聊天为群组 ID。
  targetId: 'targetId', 
  // 会话类型：单聊、群组聊天和聊天室分别为 `singleChat`、`groupChat` 和 `chatRoom`。
  chatType: 'groupChat', 
  // 每次获取的消息数量，取值范围为 [1,50]，默认值为 `20`。
  pageSize: 20, 
  // 消息搜索方向。
  // （默认）`up` 表示按消息时间戳递减的方向获取，即先获取最新消息。
  // `down` 表示按消息时间戳递增的方向获取，即先获取最老的消息。
  searchDirection: 'up', 
  searchOptions: {
    // 消息发送方的用户 ID。该参数仅用于群组聊天。 
    from: 'message sender userID', 
    // 要获取的消息类型的数组。若不传值，会获取所有类型的消息。
    msgTypes: ['txt'], 
    // 查询的起始时间戳，单位为毫秒。
    startTime: new Date('2023,11,9').getTime(), 
    // 查询的结束时间戳，单位为毫秒。
    endTime: new Date('2023,11,10').getTime(), 
  },
});
```

此外，你可以调用 `getHistoryMessages` 方法从服务器获取指定会话的历史消息。你可以指定消息查询方向，即明确按时间顺序或逆序获取。

为确保数据可靠，我们建议你每次最多获取 50 条消息，可多次获取。

```javascript
let options = {
  // 对方的用户 ID 或者群组 ID 或聊天室 ID。
  targetId: "user1",
  // 每页期望获取的消息条数。取值范围为 [1,50]，默认值为 20。
  pageSize: 20,
  // 查询的起始消息 ID。若该参数设置为 `-1`、`null` 或空字符串（''），从最新消息开始。
  // 后续调用传入上一次查询结果的游标 res.data.cursor，若 cursor 的值为空字符串（''），表示当前为最后一页数据。
  cursor: -1,
  // 会话类型：（默认） `singleChat`：单聊；`groupChat`：群聊；`chatRoom`：聊天室
  chatType: "groupChat",
  // 消息搜索方向。
  // （默认）`up` 表示按消息时间戳递减的方向获取，即先获取最新消息。
  // `down` 表示按消息时间戳递增的方向获取，即先获取最老的消息。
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

