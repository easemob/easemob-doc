# 消息扩展

## 功能说明

当内置消息字段无法满足业务需求时，你可以通过消息扩展字段携带自定义业务数据，例如被回复消息信息、图文消息展示数据或业务标识等。

通过 `ChatMessage.attributes` 设置扩展字段，可传入 `bool`、`int`、`double`、`String`、`Map` 和 `List` 类型的值。接收方从收到的消息中读取扩展字段。

Android 发送消息时会将扩展字段顶层的 `double` 值转为字符串。跨平台传递小数时，建议双方约定使用字符串编码，接收时用 `double.tryParse` 解析。

## 示例代码

发送端和接收端均需先完成 SDK 初始化和登录。

### 发送扩展字段

发送端创建文本消息并设置扩展字段。`sendMessage` 的 Future 正常完成表示提交成功。如需获取最终发送结果，请在发送前注册 [ChatMessageEvent](message_send.html#发送过程回调)，用发送前保存的本地消息 ID 匹配回调。

```dart
final message = ChatMessage.createTxtSendMessage(
  targetId: targetId,
  content: content,
);

// 增加自定义属性。
message.attributes = {
  'attribute1': 'value',
  'attribute2': true,
};

try {
  // 发送携带扩展字段的消息。
  await ChatClient.getInstance.chatManager.sendMessage(message);
} on ChatError catch (e) {
  // 提交失败，根据 e.code 和 e.description 处理。
}
```

### 接收扩展字段

接收端在消息到达前调用 `registerExtensionHandler()` 注册消息监听器，从 `onMessagesReceived` 回调中的每条消息读取扩展字段。示例中的两个字段分别约定为字符串和布尔值。

```dart
const String extensionHandlerId = 'message_extension_handler';

void registerExtensionHandler() {
  ChatClient.getInstance.chatManager.addEventHandler(
    extensionHandlerId,
    ChatEventHandler(
      onMessagesReceived: (List<ChatMessage> messages) {
        for (final message in messages) {
          final attributes = message.attributes;
          final attribute1 = attributes?['attribute1'];
          final attribute2 = attributes?['attribute2'];
          if (attribute1 is String && attribute2 is bool) {
            print('attribute1=$attribute1, attribute2=$attribute2');
          }
        }
      },
    ),
  );
}

// 页面销毁或不再需要监听时调用。
void removeExtensionHandler() {
  ChatClient.getInstance.chatManager.removeEventHandler(extensionHandlerId);
}
```

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`createTxtSendMessage`](#发送扩展字段) | `ChatMessage` | 创建待发送的文本消息。 |
| [`sendMessage`](#发送扩展字段) | `ChatManager` | 发送携带扩展字段的消息。 |
| [`onMessagesReceived`](#接收扩展字段) | `ChatEventHandler` | 接收消息并读取扩展字段。 |
