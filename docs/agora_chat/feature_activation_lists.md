# Android 功能开通分类列表

## 一、需要 Contact [support@agora.io](mailto:support@agora.io) 开通

### 功能及扩展能力开通（14 项）

1. **好友关系检查（禁止非好友发送单聊消息）**：默认允许非好友聊天；若只允许好友聊天，需申请开通检查。依据：[message_send.md](../android/message_send.md) 第 7 行；[user_relationship.md](../android/user_relationship.md) 第 322 行；[error.md](../android/error.md) 第 81 行。
2. **群聊消息已读回执**：默认关闭，需先开通再使用。单聊已读回执无需额外申请。依据：[message_receipt.md](../android/message_receipt.md) 第 18、117、123、133 行。
3. **允许所有群成员查看群消息已读人数**：默认仅消息发送方能查看；扩大查看权限需开通。依据：[message_receipt.md](../android/message_receipt.md) 第 127 行。
4. **仅投递在线用户消息的漫游存储**：默认不支持漫游；如需在其他终端获取这类消息，需开通。依据：[message_deliver_only_online.md](../android/message_deliver_only_online.md) 第 12 行。
5. **群组定向消息漫游**：默认不支持漫游，按需开通。依据：[message_target.md](../android/message_target.md) 第 12 行。
6. **聊天室定向消息漫游**：需同时开通聊天室消息漫游和定向消息漫游。依据：[message_target.md](../android/message_target.md) 第 13 行。
7. **聊天室普通消息漫游**：删除消息文档写明默认关闭，需联系支持开通。历史消息文档同时提供 Console 启用方式，因此也列于第二类，并标注渠道不一致。依据：[message_delete.md](../android/message_delete.md) 第 62 行；[message_retrieve.md](../android/message_retrieve.md) 第 23 行。
8. **单聊历史消息中的送达状态与已读状态**：读取服务端保存的回执状态，默认关闭，仅适用于单聊。此项不同于单聊实时回执的客户端设置。依据：[message_retrieve.md](../android/message_retrieve.md) 第 24 行。
9. **消息附件下载鉴权**：默认关闭；开通后需通过 SDK 的附件下载接口下载附件。依据：[message_receive.md](../android/message_receive.md) 第 541 行。
10. **将成员加入群黑名单时，向其他群成员发送事件通知**：被加入黑名单的成员已有移出通知；默认不通知其他群成员，如需该事件则申请开通。依据：[group_members.md](../android/group_members.md) 第 402 行。
11. **将成员加入聊天室黑名单时，向其他聊天室成员发送事件通知**：被加入黑名单的成员已有移出通知；默认不通知其他成员，如需该事件则申请开通。依据：[room_members.md](../android/room_members.md) 第 49 行。
12. **好友用户属性变更通知**：通过 `ContactListener#onContactInfoUpdate` 接收好友属性变更前需开通。依据：[user_relationship.md](../android/user_relationship.md) 第 22 行；[userprofile.md](../android/userprofile.md) 第 276 行；[userinfo_provider.md](../android/userinfo_provider.md) 第 86 行。
13. **非好友用户属性变更订阅**：需先开通，再调用订阅接口。依据：[userprofile.md](../android/userprofile.md) 第 198、276 行；[userinfo_provider.md](../android/userinfo_provider.md) 第 86 行；[releasenote.md](../android/releasenote.md) 第 43 行。
14. **RESTful 接口发送的消息写入会话列表**：RESTful 消息默认不创建或写入会话；若要写入会话列表，需开通。依据：[conversation_list.md](../android/conversation_list.md) 第 27 行。
15. **空会话不占用会话名额**：[conversation_list.md](../android/conversation_list.md) 第 24 行。若要使空会话不占用会话名额， 联系`support@agora.io。

### 同样需要联系支持的配置与额度调整

以下属于按需配置、续订或扩容，与首次开通分开记录：

- **DNSConfig 中的 TLS 加密**：文档在沙特／菲律宾等地区的登录网络排障说明中要求联系支持开启。依据：[error.md](../android/error.md) 第 82 行。
- **单用户消息发送频率限制**：默认不限制，由支持团队为应用配置限频策略。依据：[message_send.md](../android/message_send.md) 第 45 行；[error.md](../android/error.md) 第 111 行。
- **附件及群共享文件大小上限**： 消息附件或群组共享文件等默认不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。重新选择符合要求的文件，或者 Contact [support@agora.io](mailto:support@agora.io) 提升支持的文件大小。依据：[error.md](../android/error.md) 第 101 行。
- **附件及群共享文件存储时间**：调整存储时间上限需联系支持。依据：[error.md](../android/error.md) 第 103 行。
- **要求群消息已读回执的角色权限**：改为仅群主和管理员可以要求回执，需联系支持调整；与“谁能查看已读人数”是不同权限。依据：[message_receipt.md](../android/message_receipt.md) 第 124 行。
- **群消息已读回执有效时间**：延长有效时间需联系支持。依据：[error.md](../android/error.md) 第 108 行。
- **每个会话可置顶的消息数量**：默认 20 条，提高上限需联系支持，最高 100 条。依据：[message_pin.md](../android/message_pin.md) 第 26 行。
- **每条消息的 Reaction 数量上限**：提高上限需联系支持；这不意味着 Reaction 基础功能需要申请开通。依据：[error.md](../android/error.md) 第 191 行。
- **聊天室成员离线自动退出时间**：调整默认约 2 分钟的退出时间需联系支持。依据：[room_manage.md](../android/room_manage.md) 第 5、177 行。
- **翻译用量**：用量耗尽后，联系支持续订或增加用量；首次开通方式见第二类。依据：[message_translation.md](../android/message_translation.md) 第 135 行；[error.md](../android/error.md) 第 177 行。
- **DAU／MAU 配额**：如需调整配额，联系支持。依据：[error.md](../android/error.md) 第 39 行；[connection.md](../android/connection.md) 第 262 行。

## 二、需要在 Agora Console 上手动开通

### 明确提供 Console 启用方式的功能（2 项）

1. **消息翻译（Translation，含按需翻译和自动翻译）**：默认不启用；需要订阅 **Pro** 或 **Enterprise** 套餐，并在 Agora Console 启用。依据：[message_translation.md](../android/message_translation.md) 第 16、18 行；[error.md](../android/error.md) 第 176 行。当前文档中的英文操作原文为：

   > In [Agora Console](https://console.agora.io/), select your project from the **Project** list at the top of the page. In the sidebar, click **RTC Services**, then click **Open Chat Console** on the **Chat** card. In the Chat Console sidebar, click **Features Overview**. Turn on **Translation**.

2. **聊天室普通消息漫游／历史消息获取（Chatroom Message History Retrieval）**：在 Agora Console 的 **Features Overview** 页面启用。依据：[message_retrieve.md](../android/message_retrieve.md) 第 23 行。该项也出现在第一类，因为 [message_delete.md](../android/message_delete.md) 第 62 行仍要求联系支持开通；当前两处渠道说法不一致，不认定为必须完成两次开通。原文中的英文首句为：

   > To retrieve chat room message history instead, turn on **Chatroom Message History Retrieval** in [Agora Console](https://console.agora.io/).

### 在 Console 配置的相关项目

以下原文描述的是配置操作，不单独计为首次开通功能：

- **消息发送前／发送后回调规则及路由**：在 **Callback** 页面添加回调规则。当前 Android 文档未单独说明首次开通渠道或套餐要求。依据：[message_send.md](../android/message_send.md) 第 912 行。当前文档的英文操作原文为：

  > In [Agora Console](https://console.agora.io/), select your project from the **Project** list at the top of the page. In the sidebar, click **RTC Services**, then click **Open Chat Console** on the **Chat** card. In the Chat Console sidebar, click **Callback**. Add a callback rule for pre-delivery or post-delivery callbacks.

- **消息撤回时长**：在 **Message Recall** 页面修改 **Client of message recall**，最长可设为 7 天；这是时长配置。依据：[message_recall.md](../android/message_recall.md) 第 20 行；[error.md](../android/error.md) 第 106 行。
- **多设备数量上限**：在 **Multi-Device** 页面调整移动端、Web 端、桌面端上限；文档写明基础能力默认支持各类型 4 台设备，可在 Console 调整至最多 10 台。依据：[multi_device.md](../android/multi_device.md) 第 5 行。

## 三、在 Agora Console 启用 Chat 后默认开通

### 明确写明随 Chat 默认启用的功能（3 项）

以下三项均写明适用于所有套餐，并在 Agora Console 启用 Chat 后默认启用，无需再按“联系支持首次开通”处理。英文说明直接摘自当前 Android 文档。

1. **Presence（用户在线状态）**。依据：[presence.md](../android/presence.md) 第 33 行。

   > The presence feature is supported by all types of [Pricing Plans](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and is enabled by default once you have enabled Chat in [Agora Console](https://console.agora.io/).

2. **Reaction（消息表情回复）**。依据：[reaction.md](../android/reaction.md) 第 25 行。

   > The Reaction feature is supported by all types of [Pricing Plans](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and is enabled by default once you have enabled Chat in [Agora Console](https://console.agora.io/).

3. **Thread（消息话题）**，包含话题管理及话题中的消息收发。依据：[thread.md](../android/thread.md) 第 18 行；[thread_message.md](../android/thread_message.md) 第 28 行。

   > The thread feature is supported by all types of [Pricing Plans](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and is enabled by default once you have enabled Chat in [Agora Console](https://console.agora.io/).

### 其他写明默认支持或无需额外开通的能力

以下没有写成“Console 独立开关默认开启”，因此与上面三项区分记录：

- **多设备登录基础能力**：文档写明默认支持同时登录 4 台移动设备、4 台 Web 设备和 4 台桌面设备。数量扩展在 Console 配置，见第二类。依据：[multi_device.md](../android/multi_device.md) 第 5 行。
- **单聊消息已读回执**：默认开启，无需额外申请；发送方仍须调用 `ChatMessage#setIsNeedReadReceipt(true)`，并按文档流程发送回执。依据：[message_receipt.md](../android/message_receipt.md) 第 117、131、133 行。
