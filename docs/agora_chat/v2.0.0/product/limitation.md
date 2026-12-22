# 产品相关限制

本文简要介绍 Agora Chat 的 limits for users, messages, groups, chat rooms, and server-side API calls.

## 消息相关

### 消息大小

对于不同的消息类型，消息长度限制如下：

| 消息类型       | 消息长度限制            |
| :------------- | :----------------------------------- |
| 文本消息       | 5 KB。                                 |
| 图片消息       | 图片默认不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。图片消息大小限制为 5 KB。      |
| 语音消息       | 音频文件默认不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。语音消息大小限制为 5 KB。  |
| 视频消息       | 视频文件默认不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。视频消息大小限制为 5 KB。  |
| 文件消息       | 附件大小默认不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。文件消息大小限制为 5 KB。  |
| 透传消息       | 5 KB。                                 |
| 自定义消息     | 5 KB。                                 |
| 合并消息       | 5 KB。                                 |
| 定向消息       | 5 KB。                                 |

:::tip
默认情况下，消息附件，例如图片、音频、视频和其他文件不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。附件其他限制详见 [消息存储](#消息存储)。
:::

### 消息存储

- **历史消息**：在服务器上的存储时间与你订阅的套餐包有关，详见 [Agora Chat 套餐包功能详情](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details)。。你可以 Contact [support@agora.io](mailto:support@agora.io) 上调消息存储时间。
- **聊天记录文件**：可从服务端获取用户的聊天记录文件。
  - 单次请求获取从指定起始时间开始一小时内的发送的聊天记录文件。
  - 你最多可以获取最近 3 天的聊天记录。若要提升该限制，你需要 Contact [support@agora.io](mailto:support@agora.io) 。
  - 查询历史消息记录时存在一定延时，无法实时获取。
- **消息附件/文件**：
  - 附件大小：消息附件（图片、音频、视频和其他文件）默认不能超过 10 MB，最大可提升至 200 MB。
  - 存储时间：消息附件（图片、音频、视频及其他文件）默认存储 7 天。如需延长，请 Contact [support@agora.io](mailto:support@agora.io) 。消息附件大小及存储时间限制与群组共享文件保持一致。若其中一个存储时间上限被调高，另一个将自动同步调整，反之亦然。
  - 存储大小：默认提供 1 TB 存储空间，用于图片、语音、文件等附件。若预计存储需求较大，你可以 [将附件上传至自有服务器](/document/android/message_send.html#上传消息附件至自有服务器)，或 Contact sales 提升空间上限。// TODO：需要写吗？
  - 流量大小：每月每 1 万 DAU 默认包含 100 GB 流量（适用于图片、语音、文件等附件）。超出后附件下载速度可能受限。若预计流量需求较大，你可以 [将附件上传至自有服务器](/android/message_send.html#上传消息附件至自有服务器)，或 Contact [support@agora.io](mailto:support@agora.io) 提升流量上限。// TODO：需要写吗？
- **离线消息**：对于单聊和群聊，离线消息默认保存 7 天。对于每个终端用户，所有的单聊会话可存储 500 条离线消息，所有的群聊会话可存储 200 条离线消息。若超过存储天数和条数的上限，最新的离线消息会挤掉最早的。如需提升上限，可 Contact [support@agora.io](mailto:support@agora.io)。
- **各类事件通知**：事件通知的存储时间与消息的存储一致。

### 复合消息

- 支持在一条消息中按顺序组合 2-20 个消息体。
- 可组合文本、图片、语音、视频、文件、位置和自定义消息体；不支持组合透传、合并、流式或其他复合消息。
- 不支持编辑消息体或扩展字段，也不支持消息翻译；其中的文本消息体不触发自动翻译。

### 流式消息

发送 **一条文本类型的流式消息** 时，必须遵守以下规则：

- **分片发送间隔**：相邻分片的发送间隔不能超过 30 秒，超时则返回 [错误 14033](message_stream_send_single.html#错误码) 并终止流式消息。
- **总传输时长**：所有分片的总传输时长不能超过 30 分钟，超时再发送分片则返回 [错误 14034](message_stream_send_single.html#错误码)。
- **总长度**：所有分片的文本内容总长度不能超过 128 KB，超限则返回 [错误 14032](message_stream_send_single.html#错误码) 并终止流式消息。

### 消息撤回

-对于客户端消息，消息发送方默认可撤回发送后 2 分钟内的消息。对于通过 RESTful API 发送的消息，消息发送方可撤回发送后 7 天内的消息。
- You can extend it to up to 7 days in [Agora Console](https://console.agora.io/). On the **RTC Services** page, click **Open Chat Console** on the **Chat** card, click **Message Recall**, then edit **Client of message recall**.

:::tip
除了透传消息，其他各类型的消息都支持撤回。
:::

### 消息回执

- 单聊会话支持消息送达回执、会话已读回执和消息已读回执。
- 群聊会话只支持消息已读回执。

群消息已读回执特性的使用限制如下表所示：

| 使用限制       | 默认设置   | 说明                                                         |
| :--------- | :----- | :------- |
| 功能开通       | 关闭       | 使用前需 Contact [support@agora.io](mailto:support@agora.io)开通 **群聊消息已读回执**。|
| 使用权限       | 所有群成员 | 默认情况下，所有群成员发送消息时均可要求已读回执。若只允许群主和群管理员要求已读回执，请 Contact [support@agora.io](mailto:support@agora.io) 调整配置。 |
| 已读回执有效期 | 3 天       | 群消息已读回执的有效期为 3 天。消息发送时间超过 3 天后，服务器不再记录阅读该消息的群成员，也不会再发送该消息的已读回执。 |
| 群规模         | 200 人     | 该功能最多支持 200 人的群组。群成员数量超过 200 后，群消息不会返回已读回执，该上限目前无法提升。 |
| 查看已读人数   | 消息发送方 | 默认仅消息发送方可以查看群消息的已读人数。如需允许所有群成员查看，请 Contact [support@agora.io](mailto:support@agora.io) 开通。 |

### 编辑消息

该功能适用于单聊、群聊和聊天室，支持范围如下：

- 文本消息和自定义消息：支持修改消息体和扩展字段。
- 文件、视频、音频、图片、位置及合并转发消息：仅支持修改扩展字段，不支持修改消息体。
- 透传消息和复合消息：不支持编辑消息体或扩展字段。

一条消息默认最多可编辑 10 次。

### 转发消息

合并转发支持嵌套，最多支持 10 层嵌套，每层最多 300 条消息。

### 定向消息

- 适用于群组或聊天室会话。
- 最多可向 20 个成员发送定向消息。
- 适用于文本消息、图片消息和音视频消息等全类型消息。
- 对于单聊会话，只有消息发送方才能对消息进行修改。
- 对于群聊会话，普通群成员只能修改自己发送的消息。群主和群管理员除了可以修改自己发送的消息，还可以修改普通群成员发送的消息。

### 置顶消息

单个会话默认可置顶 20 条消息。你可以 Contact [support@agora.io](mailto:support@agora.io) 提升该上限，最大可调整至 100。

### 消息仅投递在线用户

该功能只支持单聊和群组聊天，不支持聊天室。

### 消息表情回复（Reaction）

- **表情计数原则**：对于同一条消息，多个用户添加相同的 Reaction（例如均添加“👍”）时，SDK 将其视为同一种 Reaction 展示，并按添加该 Reaction 的用户数量计数；多个用户添加不同的 Reaction（例如“👍”和“❤️”）时，分别作为不同的 Reaction 计数和展示。
- **用户添加限制**：同一用户对同一 Reaction 仅可添加一次，重复添加将返回错误码 1301。
- **数量限制**：每条消息默认最多支持添加 20 个 Reaction。如需提升此上限，请 Contact [support@agora.io](mailto:support@agora.io) 。
- **表情 ID 规范**：
  - 表情 ID 长度不得超过 128 个字符。
  - 字符集类型无限制，但服务端与客户端的设置必须保持一致。
  - 若使用特殊字符，请在获取和删除 Reaction 时进行 URL 编码。
- **存储时间**：
  - 对于 Starter and Pro plans，Reaction 的默认存储时间为 7 天。// TODO：是这样吗？
  - 如需调整，请 Contact [support@agora.io](mailto:support@agora.io) 。建议将 Reaction 存储时长与对应消息的存储时长保持一致。

## 会话

### 会话列表

对于每个终端用户，服务器默认存储 100 条会话。若提升该上限，需 Contact [support@agora.io](mailto:support@agora.io) 。如果你的会话条数超过了上限，新会话会覆盖之前的不活跃会话。

### 置顶会话

你最多可以置顶 50 个会话。

### 会话标记

- 支持对单聊和群组会话添加标记，不支持为聊天室聊天添加会话标记。
- 一个会话最多可添加 20 个标记。
- 每次最多可为 20 个会话添加标记。
- 每次最多可移除 20 个会话的同一标记。

## 群组/聊天室

### 群组/群成员数量

- 群组总数、单个群的成员数和用户可加入的群组数取决于套餐版本，详见 [Chat 套餐包功能详情](product_package_feature.html)。
- 对于单个群组，群主加管理员数量不能超过 100，即管理员最多可添加 99 个。
- 群组总人数若超过 3000，默认不再支持离线推送，若希望使用该功能，请 Contact [support@agora.io](mailto:support@agora.io) 开通。

### 群组共享文件

- 单个群组共享文件大小默认不能超过 10 MB，最大可在 [Agora Console](https://console.agora.io/) 上提升至 200 MB。如果需要提升限制，请 Contact [support@agora.io](mailto:support@agora.io)。
  该限制与消息附件的相同。如果消息附件的长度进行了上调，群组共享文件大小也会随之自动调整，反之亦然。
- 单个群组最多上传 10,000 个共享文件。
- 群组共享文件在服务器的存储时间与消息附件相同，即默认为 7 天。如果需要提升限制，请 Contact [support@agora.io](mailto:support@agora.io) 。
  如果消息附件在服务器上的存储时间进行了上调，群组共享文件的存储时间也会随之自动调整，反之亦然。

### 消息话题

单个 app 下的消息话题总数默认为 10 万，如需调整请 Contact [support@agora.io](mailto:support@agora.io) 。

### 聊天室成员

- 聊天室成员数上限（包括聊天室所有者）取决于套餐版本，详见 [Chat 套餐包功能详情](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details#chatroom)。
- 聊天室创建者和管理员的数量之和不能超过 100，即管理员最多可添加 99 个。
- 聊天室中的成员（除了聊天室白名单中的成员）离线超过 2 分钟会自动退出聊天室。

### 聊天室自定义属性（key-value）

每个聊天室最多支持 100 个自定义属性，每个应用的聊天室自定义属性总大小不超过 10 GB。

## 用户相关

### 用户属性

- 默认单个用户的属性总长不得超过 2 KB。
- 默认单个 app 下所有用户的属性总长度不得超过 10 GB。

### 用户关系

- 单个 App Key 下的每个用户的好友数量上限与套餐包版本相关，详见 [Chat 套餐包功能详情](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details#chatroom)。
- 每个用户的黑名单最多可存 500 个用户。

### 在线状态订阅

- 订阅时长最长为 30 天，过期需重新订阅。如果未过期的情况下重复订阅，新设置的有效期会覆盖之前的有效期。
- 每次调用接口最多只能订阅 100 个账号，若数量较大需多次调用。
- 每个用户 ID 订阅的用户数不超过 3000。
- 每个用户最多可被 3000 个用户订阅。

### 多设备登录

- 多端登录时，Agora Chat 每端默认最多支持 4 个设备同时在线。如需提升上限，可 Contact [support@agora.io](mailto:support@agora.io) 。

- 自定义设置登录设备的平台时，设备平台的取值范围为 [1,100]，设备数量的取值范围为 [0,4]。

## REST API 调用频率限制

关于 REST API 的调用频率限制，详见 [REST API 调用频率限制](https://docs.agora.io/en/api-reference/api-ref/im#features)。

