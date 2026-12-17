# 转发消息

## 功能说明

转发消息是指将当前会话中发送成功或接收到的消息转发至其他会话。例如，用户 A 向用户 B 发送一条消息后，用户 B 可以将该消息转发给用户 C、群组或聊天室。

环信即时通讯 IM Android SDK 支持以下转发方式：

- **转发单条消息**：基于原消息对象创建一条新消息，复用原消息的消息体和扩展字段，再将其发送至目标单聊、群聊、聊天室或消息话题。该方式支持文本、图片、语音、视频、文件、位置、透传、自定义及合并消息等消息类型；自 SDK 5.2.1 起，转发复合消息时需保留完整的有序消息体列表。
- **转发多条消息**：将多条消息合并为一条合并消息，再发送至目标会话。接收方可以展开合并消息，查看其中包含的消息内容。详见 [发送合并消息](message_send.html#发送合并消息)。

转发操作会生成并发送一条新消息，新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。对于附件消息，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件；若原附件已因超过存储期限而从服务器删除，接收方将无法下载该附件。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化，详见[快速开始](quickstart.html)。
- 了解环信即时通讯 IM 的使用限制，详见[使用限制](/product/limitation.html)。

## 转发单条消息

自 SDK 5.2.1 起，支持转发复合消息。转发时需创建独立的新消息，并按消息体结构选择创建方法。普通单消息体消息与复合消息的流程如下。

#### 转发普通单消息体消息

1. 调用 `EMChatManager#getMessage` 根据消息 ID 获取原消息。若返回 `null` 或消息体为空，应先获取完整消息，再继续转发。
2. 调用 `EMMessage#createSendMessage`，传入原消息的 `getType()`，再通过 `setBody` 设置原消息的 `getBody()`，创建包含相同内容的新消息。
3. 调用 `setTo` 设置目标 ID，并通过 `setChatType` 设置目标会话类型。
4. 如需保留业务扩展字段，通过 `ext()` 读取原消息的扩展，再调用新消息的 `setAttribute` 逐一设置。只保留适用于目标会话且为 SDK 支持类型的字段。
5. 调用 `setMessageStatusCallback` 设置发送状态回调，再调用 `EMChatManager#sendMessage` 发送新消息，通过 `onSuccess`、`onError` 获取最终结果。

#### 转发复合消息

1. 调用 `EMChatManager#getMessage` 获取原消息，确认 `getContentType()` 为 `EMMessage.Type.MULTIBODY`，并通过 `getBodies()` 获取完整、有序的消息体列表。
2. 调用 `EMMessage#createMultiBodySendMessage`，传入目标 ID 和完整的消息体列表，保留全部内容及其排列顺序。仅复制 `getBody()` 会丢失后续消息体。
3. 设置新消息的目标会话类型，按需复制业务扩展字段，并设置发送状态回调；设置方式与普通单消息体消息相同。
4. 调用 `EMChatManager#sendMessage` 发送新消息，通过发送状态回调获取最终结果。

:::tip 
合并消息也可以作为单条消息直接转发。 
:::

单条消息可以转发至单聊、群聊、聊天室或消息话题，支持文本、图片、音频、视频、文件、位置、自定义和合并消息等类型。转发到消息话题时，目标 ID 使用话题 ID，会话类型设置为 `EMMessage.ChatType.GroupChat`，并调用 `setIsChatThreadMessage(true)`。

两种流程均应创建新消息，由 SDK 生成新的消息 ID 并管理发送状态，不要直接复用原消息对象或复制其 ID、发送状态、接收方。`sendMessage` 的调用不代替最终发送结果回调，详见 [发送过程回调](message_send.html#发送过程回调)。

转发图片、语音、视频或文件等附件消息时，可复用仍然有效的服务端附件地址，无需重新上传对应附件。如果原附件因超过存储期限已从服务器删除，转发后的消息仍可能包含原附件地址，但接收方将无法下载该附件。

```java
// messageId 为要转发的消息 ID。
String messageId = "messageId";
EMMessage targetMessage = EMClient.getInstance()
        .chatManager()
        .getMessage(messageId);

if (targetMessage == null || targetMessage.getBodies().isEmpty()) {
    return;
}

// 单聊传入对端用户 ID，群聊传入群组 ID，聊天室传入聊天室 ID。
String to = "conversationId";

// 创建新消息。复合消息需复制完整列表，不能只使用 getBody()。
EMMessage newMessage;
if (targetMessage.getType() == EMMessage.Type.MULTIBODY) {
    newMessage = EMMessage.createMultiBodySendMessage(to, targetMessage.getBodies());
} else {
    newMessage = EMMessage.createSendMessage(targetMessage.getType());
    newMessage.setTo(to);
    newMessage.setBody(targetMessage.getBody());
}
if (newMessage == null) {
    return;
}

// 默认为单聊。转发到群聊或聊天室时，分别设置为 GroupChat 或 ChatRoom。
newMessage.setChatType(EMMessage.ChatType.GroupChat);

// 转发到消息话题时，将 to 设置为话题 ID，并标记为话题消息。
// newMessage.setIsChatThreadMessage(true);

// 将原消息中 SDK 支持类型的扩展字段复制到新消息。
Map<String, Object> ext = targetMessage.ext();
if (ext != null) {
    for (Map.Entry<String, Object> entry : ext.entrySet()) {
        String key = entry.getKey();
        Object value = entry.getValue();

        if (value instanceof Long) {
            newMessage.setAttribute(key, (Long) value);
        } else if (value instanceof Integer) {
            newMessage.setAttribute(key, (Integer) value);
        } else if (value instanceof String) {
            newMessage.setAttribute(key, (String) value);
        } else if (value instanceof Boolean) {
            newMessage.setAttribute(key, (Boolean) value);
        } else if (value instanceof Double) {
            newMessage.setAttribute(key, (Double) value);
        } else if (value instanceof Float) {
            newMessage.setAttribute(key, (Float) value);
        } else if (value instanceof JSONArray) {
            newMessage.setAttribute(key, (JSONArray) value);
        } else if (value instanceof JSONObject) {
            newMessage.setAttribute(key, (JSONObject) value);
        }
    }
}

newMessage.setMessageStatusCallback(new EMCallBack() {
    @Override
    public void onSuccess() {
        // 转发成功。
    }

    @Override
    public void onError(int code, String error) {
        // 转发失败，根据错误码和错误描述处理。
    }

    @Override
    public void onProgress(int progress, String status) {
        // 附件上传进度，不代表整条消息已发送成功。
    }
});
EMClient.getInstance().chatManager().sendMessage(newMessage);
```

## 转发多条消息

对于转发多条消息，环信即时通讯 IM 支持将多条消息合并在一起进行转发，详见 [发送合并消息](message_send.html#发送合并消息)。

## 注意事项

- 转发消息本质上是一条新消息。转发后生成的新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。
- SDK 接收到单条转发消息时，返回的仍是标准 `EMMessage` 对象，不会自动标记该消息是否由转发产生。若业务需要区分普通消息和转发消息，建议在转发时通过 `ext` 添加自定义标记，并在接收时自行解析。
- 单条转发会重新创建并发送一条消息。虽然新消息通常复用原消息的消息体和扩展字段，但其消息元数据已发生变化，因此不应将其视为原消息本身。
- 转发附件消息时，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件。若原附件因超过存储期限已被服务端删除，接收方仍可能收到转发消息，但无法下载对应附件。
- 接收合并消息时，消息类型为 `EMMessage.Type.COMBINE`。如需查看其中包含的消息内容，需调用 `EMChatManager#downloadAndParseCombineMessage` 下载并解析。
- 若消息被转发至消息话题，可通过 `EMMessage#isChatThreadMessage()` 判断其是否为消息话题消息；如需进一步获取会话 ID 和会话类型，可调用 `EMMessage#conversationId()` 和 `EMMessage#getChatType()`。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`getMessage`](#转发单条消息) | `EMChatManager` | 根据消息 ID 获取本地消息。 |
| [`createSendMessage`](#转发单条消息) | `EMMessage` | 创建指定类型的发送消息。 |
| [`createMultiBodySendMessage`](#转发单条消息) | `EMMessage` | 按完整有序消息体列表创建复合转发消息。 |
| [`getBodies`](#转发单条消息) | `EMMessage` | 获取原消息的全部有序消息体。 |
| [`ext`](#转发单条消息) | `EMMessage` | 获取原消息的扩展字段。 |
| [`sendMessage`](#转发单条消息) | `EMChatManager` | 发送转发消息。 |
