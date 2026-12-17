# Android 文档中的功能开通清单

核查日期：2026-12-14。核查范围：`../android/` 中的全部 46 篇 Markdown 文档。

本文按功能合并重复说明，记录当前 Android 文档中的开通方式及出处。来源链接后的行号以核查时的文件为准。这里汇总的是文档现状；对相互冲突或缺少说明的内容标为待核实，不据此认定实际服务策略。

## 开通方式判断

**不是所有功能都写为 Contact [support@agora.io](mailto:support@agora.io)。** 当前文档还有以下说法：

| 文档中的说法 | 涉及功能或场景 | 判断 |
| :--- | :--- | :--- |
| `Contact [support@agora.io](mailto:support@agora.io)` | 好友关系检查、群聊消息已读回执、漫游能力扩展、用户属性变更通知、开通 RESTful 接口发送的消息写入会话列表的功能 | 明确要求联系该邮箱开通，或调整服务端配置。 |
| 在 Agora Console 开通 | 服务端会话列表、用户黑名单、多设备、Presence、Reaction、消息话题等 | 不能统一改写为联系支持邮箱；其中部分又有默认启用的说明，详见待核实项。 |
| 订阅 Pro 或 Enterprise 套餐后在 Agora Console 启用 | 消息翻译 | 套餐条件与控制台启用是首次开通要求；联系支持邮箱用于后续续订或增加用量。 |
| `is enabled by default once you have enabled Chat` | Presence、消息话题 | 写明启用 Chat 后默认启用，同时仍保留“已在 Console 开通”的前提条件。 |
| “开通相应服务” | 更新日志中的非好友用户属性订阅 | 该处未写渠道；对应功能文档明确要求联系支持邮箱。 |
| “联系技术支持” | 消息翻译失败后的排障 | 未写邮箱，且属于排障说明，不是功能开通要求。 |
| 调用 SDK 方法开启 | 用户信息自动管理、单聊送达回执等 | 属于客户端配置，不能当作需要申请开通的服务。 |
| 开通第三方文件存储服务 | 用户头像存储 | 由业务方接入第三方存储，未要求联系 Agora 支持邮箱。 |

全文检索未发现 `Contact sales` 或联系商务的说法。`mailto:support@agora.io` 共出现 38 次，包含首次开通、配置调整、配额扩容和故障排查，不能将这 38 次都计为独立的待开通功能。

## 明确要求联系支持邮箱的功能

本表各项的渠道均为 **Contact [support@agora.io](mailto:support@agora.io)**。聊天室普通消息漫游存在两种渠道说法，单独列在下一表。

| 编号 | 功能 | 需要开通的具体能力或条件 | 文档依据 |
| :--- | :--- | :--- | :--- |
| A01 | 好友关系检查 | 默认允许非好友单聊；若仅允许好友之间发送消息，需开通检查。 | [message_send.md](../android/message_send.md) 第 7 行；[user_relationship.md](../android/user_relationship.md) 第 322 行；[error.md](../android/error.md) 第 81 行。 |
| A02 | 群聊消息已读回执 | 功能默认关闭，需先开通，再为消息设置需要已读回执。单聊已读回执无需额外开通。 | [message_receipt.md](../android/message_receipt.md) 第 18、117、123、133 行。 |
| A03 | 允许所有群成员查看群消息已读人数 | 默认仅消息发送方可查看；扩展查看权限需开通。 | [message_receipt.md](../android/message_receipt.md) 第 127 行。 |
| A04 | 仅投递在线用户消息的漫游存储 | 此类消息默认不支持漫游；需要在其他终端获取时申请开通。 | [message_deliver_only_online.md](../android/message_deliver_only_online.md) 第 12 行。 |
| A05 | 群组定向消息漫游 | 群组定向消息默认不支持漫游，按需开通。 | [message_target.md](../android/message_target.md) 第 12 行。 |
| A06 | 聊天室定向消息漫游 | 需同时开通聊天室消息漫游和定向消息漫游。普通聊天室漫游的开通渠道另有 Console 说法，不能据此认定两个开关相同。 | [message_target.md](../android/message_target.md) 第 13 行；[message_retrieve.md](../android/message_retrieve.md) 第 23 行。 |
| A07 | 单聊历史消息中的送达状态与已读状态 | 读取服务端保存的回执状态，默认关闭，仅适用于单聊；不是单聊实时回执的同一个开通要求。 | [message_retrieve.md](../android/message_retrieve.md) 第 24 行。 |
| A08 | 消息附件下载鉴权 | 默认关闭；开通后必须通过 SDK 的附件下载接口下载附件。 | [message_receive.md](../android/message_receive.md) 第 541 行。 |
| A09 | 向其他群成员通知成员加入群黑名单 | 被加入黑名单的成员已有移出通知；默认不通知其他群成员，如需该事件要开通。 | [group_members.md](../android/group_members.md) 第 402 行。 |
| A10 | 向其他聊天室成员通知成员加入聊天室黑名单 | 被加入黑名单的成员已有移出通知；默认不通知其他成员，如需该事件要开通。 | [room_members.md](../android/room_members.md) 第 49 行。 |
| A11 | 好友用户属性变更通知 | 通过 `ContactListener#onContactInfoUpdate` 接收好友属性变更前需开通；不能把普通用户属性查询也归入该要求。 | [user_relationship.md](../android/user_relationship.md) 第 22 行；[userprofile.md](../android/userprofile.md) 第 276 行；[userinfo_provider.md](../android/userinfo_provider.md) 第 86 行。 |
| A12 | 非好友用户属性变更订阅 | 使用非好友属性变更订阅前需开通，随后再调用订阅接口。 | [userprofile.md](../android/userprofile.md) 第 198、276 行；[userinfo_provider.md](../android/userinfo_provider.md) 第 86 行；[releasenote.md](../android/releasenote.md) 第 43 行。 |

## 写为 Console 开通、套餐启用或默认启用的功能

| 编号 | 功能 | 当前文档中的开通方式 | 是否全部要求联系支持邮箱 | 文档依据 |
| :--- | :--- | :--- | :--- | :--- |
| B01 | 服务端会话列表及依赖它的会话置顶、会话标记 | 在 Agora Console 开通服务端会话列表。会话概述还把会话置顶、会话标记列为需开通的增值功能；未提供具体导航路径。 | 否，现有说法为 Console 开通。 | [conversation_mark.md](../android/conversation_mark.md) 第 25 行；[conversation_pin.md](../android/conversation_pin.md) 第 12 行；[conversation_overview.md](../android/conversation_overview.md) 第 15 行。 |
| B02 | 用户黑名单管理 | 在 Agora Console 开通服务；未提供具体开关和导航路径。此项是用户关系黑名单，不是群组或聊天室黑名单事件扩展。 | 否，现有说法为 Console 开通。 | [user_relationship.md](../android/user_relationship.md) 第 6 行。 |
| B03 | 多端多设备登录及多设备未读数同步 | 前提条件要求已在 Agora Console 开通。功能说明又写默认支持各类型 4 台设备，并提供 Console 调整设备数的路径。 | 否；基础功能是否还需单独开通，现有文档未解释清楚。 | [multi_device.md](../android/multi_device.md) 第 5、28 行；[conversation_unread.md](../android/conversation_unread.md) 第 130 行。 |
| B04 | 消息翻译（按需翻译、自动翻译） | 默认不启用；先订阅 **Pro** 或 **Enterprise** 套餐，再在 Agora Console 启用 **Translation**。 | 否；首次启用是套餐加 Console，用量续订或增加才写为联系支持邮箱。 | [message_translation.md](../android/message_translation.md) 第 16、18、135 行；[error.md](../android/error.md) 第 176、177 行。 |
| B05 | 聊天室普通消息漫游／历史消息获取 | 历史消息文档要求在 Agora Console 启用 **Chatroom Message History Retrieval**；删除消息文档却要求联系支持邮箱开通聊天室漫游。 | 两种说法并存，待核实。 | [message_retrieve.md](../android/message_retrieve.md) 第 23 行；[message_delete.md](../android/message_delete.md) 第 62 行。 |
| B06 | Presence 在线状态订阅 | 前提条件要求已在 Console 开通；同文提示又写启用 Chat 后默认启用，适用于所有套餐。 | 否；“单独开通”和“默认启用”的关系待核实。 | [presence.md](../android/presence.md) 第 31、34 行；[error.md](../android/error.md) 第 168 行。 |
| B07 | Reaction 消息表情回复 | 前提条件要求已在 Console 开通；其后的英文默认启用提示实际写的是 **presence**，不能作为 Reaction 默认启用的依据。 | 目前仅能确认存在 Console 开通说法，默认状态待核实。 | [reaction.md](../android/reaction.md) 第 23、26 行。 |
| B08 | 消息话题（Thread） | 前提条件要求已在 Console 开通；同文提示又写启用 Chat 后默认启用，适用于所有套餐。两篇话题文档说法相同。 | 否；是否需要额外手动开通待核实。 | [thread.md](../android/thread.md) 第 16、19 行；[thread_message.md](../android/thread_message.md) 第 25、28 行。 |

### 已有的英文 Console 操作说明

以下直接摘自本次核查的 Android 文档，不重新翻译导航操作。它们不消除上一表中的冲突。

**多设备数量配置**（[multi_device.md](../android/multi_device.md) 第 5 行）：

> You can increase the limit for each device type to up to 10 in [Agora Console](https://console.agora.io/). On the **RTC Services** page, click **Open Chat Console** on the **Chat** card, click **Multi-Device**, select the limits for **Mobile devices**, **Web devices**, and **Desktop devices**, then click **Save**.

**消息翻译启用**（[message_translation.md](../android/message_translation.md) 第 18 行）：

> In [Agora Console](https://console.agora.io/), select your project from the **Project** list at the top of the page. In the sidebar, click **RTC Services**, then click **Open Chat Console** on the **Chat** card. In the Chat Console sidebar, click **Features Overview**. Turn on **Translation**.

**聊天室历史消息启用**（[message_retrieve.md](../android/message_retrieve.md) 第 23 行的英文首句）：

> To retrieve chat room message history instead, turn on **Chatroom Message History Retrieval** in [Agora Console](https://console.agora.io/).

同段后续导航中的功能名另拼为 `Chatroom Messsage History Retrieval`，与首句拼写不一致，需校对。

## 按需调整的服务端配置和额度

以下属于已有能力的配置或额度调整，不能全部算作首次开通。除最后一项外，原文均要求 Contact [support@agora.io](mailto:support@agora.io)。

| 编号 | 配置或额度 | 文档中的调整条件 | 文档依据 |
| :--- | :--- | :--- | :--- |
| C01 | DNSConfig 中的 TLS 加密 | 文档在沙特／菲律宾等地区登录网络受限的排障说明中要求联系支持开启。 | [error.md](../android/error.md) 第 82 行。 |
| C02 | 单用户发送消息频率限制 | 默认不限制；由支持团队为应用配置限频策略。 | [message_send.md](../android/message_send.md) 第 45 行；[error.md](../android/error.md) 第 111 行。 |
| C03 | 附件及群共享文件大小上限 | 默认 200 MB，提高上限需联系支持。 | [error.md](../android/error.md) 第 101 行。 |
| C04 | 附件及群共享文件存储时间 | 默认 7 天，调整上限需联系支持。 | [error.md](../android/error.md) 第 103 行。 |
| C05 | 要求群消息已读回执的角色权限 | 默认所有群成员可要求回执；改为仅群主和管理员需联系支持。与 A03 的“查看已读人数”权限不同。 | [message_receipt.md](../android/message_receipt.md) 第 124 行。 |
| C06 | 群消息已读回执有效时间 | 错误码说明写可联系支持延长；功能文档只描述默认 3 天。 | [error.md](../android/error.md) 第 108 行；[message_receipt.md](../android/message_receipt.md) 第 125 行。 |
| C07 | 每个会话可置顶的消息数量 | 默认 20 条；提高上限需联系支持，最高 100 条。 | [message_pin.md](../android/message_pin.md) 第 26 行。 |
| C08 | 每条消息的 Reaction 数量上限 | 达到限制后，可联系支持增加上限。 | [error.md](../android/error.md) 第 191 行。 |
| C09 | 聊天室成员离线自动退出时间 | 默认约 2 分钟；调整时间需联系支持。 | [room_manage.md](../android/room_manage.md) 第 5、177 行。 |
| C10 | 翻译用量 | 用量耗尽后联系支持续订或增加用量；区别于 B04 的首次启用。 | [message_translation.md](../android/message_translation.md) 第 135 行；[error.md](../android/error.md) 第 177 行。 |
| C11 | DAU／MAU 配额 | 先检查应用配额；如需调整，联系支持。 | [error.md](../android/error.md) 第 39 行；[connection.md](../android/connection.md) 第 262 行。 |
| C12 | 消息撤回时长 | 在 Agora Console 的 **Message Recall** 页面修改 **Client of message recall**，最长 7 天；该处不是联系支持的说法。 | [message_recall.md](../android/message_recall.md) 第 20 行；[error.md](../android/error.md) 第 106 行。 |

## 其他启用或配置说明

| 项目 | 文档实际要求 | 归类及依据 |
| :--- | :--- | :--- |
| 消息发送前／发送后回调路由 | 在 Agora Console 的 **Callback** 页面添加回调规则；客户端设置 `setWebhookEnv`。 | 当前目录明确的是规则配置流程，没有单独说明“联系支持首次开通”。[message_send.md](../android/message_send.md) 第 890、916、923 行。 |
| 用户信息自动管理与通过消息同步群成员名片 | 初始化前调用 `ChatOptions#setEnableUserInfo(true)`，默认 `false`。 | SDK 本地开关；好友／非好友属性变更通知申请另见 A11、A12。[initialization.md](../android/initialization.md) 第 202 行；[userinfo_provider.md](../android/userinfo_provider.md) 第 13、40、236 行；[group_namecard.md](../android/group_namecard.md) 第 116 行。 |
| 单聊消息送达回执 | 接收方初始化前设置 `ChatOptions#setRequireDeliveryAck(true)`，默认 `false`。 | SDK 本地开关；不等同于 A07 的服务端历史消息状态。[message_receipt.md](../android/message_receipt.md) 第 30、78 行。 |
| 单聊消息已读回执 | 功能无需额外开通，发送方仍需设置 `ChatMessage#setIsNeedReadReceipt(true)`。 | 消息级配置；群聊回执另外要求开通。[message_receipt.md](../android/message_receipt.md) 第 117、131、133 行。 |
| 用户头像文件存储 | “开通第三方文件存储服务”，再上传文件并将 URL 写入用户属性。 | 第三方服务接入；未指定 Agora Console 或支持邮箱。[userprofile.md](../android/userprofile.md) 第 322 行。 |
| 消息置顶功能本身 | “监听消息置顶事件”一节的示例代码后写有“置顶失败时应检查功能是否开通”，但前提条件未说明开通渠道。 | 仅凭当前文档无法确认是否必须额外申请，不能用 C07 的数量扩容渠道代替首次开通渠道。[message_pin.md](../android/message_pin.md#监听消息置顶事件) 第 11、176 行。 |

## 需要核实的说法

1. **聊天室普通消息漫游的开通渠道不一致。** 历史消息文档提供 Console 启用方式，删除消息文档要求联系支持。定向消息还另有双重开通要求，应确认普通漫游与定向漫游的区别。
2. **Presence 的启用条件不明确。** 同一文档既写 Console 开通前提，又写启用 Chat 后默认启用；错误码文档也保留“未开通”的排障说明。
3. **消息话题的启用条件不明确。** 两篇文档同时保留 Console 开通前提与默认启用提示，应说明前提是确认 Chat 已启用，还是额外启用话题。
4. **Reaction 的默认状态提示疑似复制错误。** `reaction.md` 中英文提示的主语是 presence，需要确认并校正文案；本清单不把它当作 Reaction 默认启用的证据。
5. **多设备登录的默认状态与前提条件需解释。** 功能说明写默认支持多设备，前提仍要求在 Console 开通；应区分基础支持、功能开通及数量调整。
6. **服务端会话列表、用户黑名单缺少具体开通入口。** 现有说法是 Console 开通，不能推断为联系支持。
7. **消息置顶缺少首次开通方式。** [message_pin.md 的“监听消息置顶事件”一节](../android/message_pin.md#监听消息置顶事件)在示例代码后（第 176 行）写有：“置顶失败时应检查功能是否开通、消息是否仍在服务端、会话置顶数量及参数是否正确。”原文没有独立的“排障”章节，也未说明首次开通渠道；增加数量上限是另一项配置。
8. **有一处泛称“联系技术支持”。** [message_translation.md](../android/message_translation.md) 第 136 行，错误码 `1113` 的处理建议未写邮箱；这是排障文案，不是新增开通渠道。

本次仅新增此清单，未修改 Android 原文。已按当前文档记录渠道、条件和冲突；未向外部渠道申请开通，也未验证任何项目的实际开通状态。
