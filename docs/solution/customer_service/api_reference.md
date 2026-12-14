# API 与问题排查

## 服务端 REST 速查

本方案首版调用以下 7 个服务端接口，不接入其他接口；含用户属性设置的完整清单见 [API 速查（按端分组）](/solution/customer_service/api_reference.html#api-速查-按端分组)：

| 用途 | 方法与路径 | 频率上限 | 关键参数 | 接口文档 |
| --- | --- | --- | --- | --- |
| 换 App Token | `POST /{org}/{app}/token` | 300 次/秒/App Key | `grant_type=client_credentials` | [App Token](/document/server-side/easemob_app_token.html) |
| 换 User Token | `POST /{org}/{app}/token` | 同上（同一接口） | `grant_type=inherit`、`username`、`autoCreateUser` | [User Token](/document/server-side/easemob_user_token.html) |
| 授权注册 | `POST /{org}/{app}/users` | 与其他账号类接口合计 100 次/秒 | 数组体：`username`、`password` | [授权注册](/document/server-side/account_register_authorized_single.html) |
| 建会话群 | `POST /{org}/{app}/chatgroups` | 100 次/秒 | `public`（必填）、`owner`、`members` | [创建群组](/document/server-side/group_create.html) |
| 拉坐席入群 | `POST /{org}/{app}/chatgroups/{group_id}/users` | 100 次/秒 | `usernames`，单次 ≤100 | [批量添加群成员](/document/server-side/group_members_add_batch.html) |
| 发群消息 | `POST /{org}/{app}/messages/chatgroups` | 20 次/秒 + 20 条/秒 + 3 群/次 | `from`、`to`、`type`、`body` | [发送群聊消息](/document/server-side/message_group.html) |
| 解散群 | `DELETE /{org}/{app}/chatgroups/{group_id}` | 100 次/秒 | `group_id` | [解散群组](/document/server-side/group_delete.html) |

请求体上限 5 KB（含扩展字段）。发图片/语音消息前必须先上传文件，不得直接使用业务侧原始地址——服务端发送消息时应遵循此要求。

需要确认以下两项接口行为：REST 发出的消息默认不写入会话列表，坐席工作台依赖会话列表时需在控制台开通“REST 发消息写会话列表”；该接口也不校验 `from` 与群组 ID 是否存在，传错不会报错，调用前需自行校验。

:::tip

请参见环信官方文档站的以下文档：

- [使用环信 App Token 鉴权文档](/document/server-side/easemob_app_token.html) 的 [“调用频率上限”](/document/server-side/easemob_app_token.html#调用频率上限) 一节。
- [发送群聊消息 REST API 文档](/document/server-side/message_group.html) 的 [“限制与校验”](/document/server-side/message_group.html#限制与校验)、[“发送行为与相关说明”](/document/server-side/message_group.html#发送行为与相关说明) 和 [“调用频率上限”](/document/server-side/message_group.html#调用频率上限) 三节。
- [会话/群组/聊天室的控制台文档](/product/console/basic_conversation_group_chatroom.html) 的 [“REST 发消息写会话列表”](/product/console/basic_conversation_group_chatroom.html#rest-发消息写会话列表) 一节。
- [解散群组 REST API 文档](/document/server-side/group_delete.html) 的 [“调用频率上限”](/document/server-side/group_delete.html#调用频率上限) 一节。

:::

## API 速查（按端分组）

7 个服务端接口、频率与关键参数见 [服务端 REST 速查](/solution/customer_service/api_reference.html#服务端-rest-速查)，不重复列表。这里只补 [服务端 REST 速查](/solution/customer_service/api_reference.html#服务端-rest-速查) 未列的“设置用户属性”：`PUT /{org}/{app}/metadata/user/{username}`（表单体），见 [官方文档](/document/server-side/user_attribute_set.html)。

### Web（环信 Web SDK 4.x）

| 能力 | 调用 | 官方文档 |
| --- | --- | --- |
| 初始化 | `new WebIM.connection({ appKey })` | [初始化](/v4/web/initialization.html) |
| 登录 | `conn.open({ user, accessToken })` | [登录](/v4/web/login.html) |
| 退出 | `conn.close()` | [登录](/v4/web/login.html) |
| 监听消息 | `conn.addEventHandler(id, { onTextMessage, onImageMessage, onAudioMessage })` | [接收消息](/v4/web/message_receive.html) |
| 监听群事件 | `conn.addEventHandler(id, { onGroupEvent })`，解散为 `operation === "destroy"` | [群组管理](/v4/web/group_manage.html) |
| 发文本 | `WebIM.message.create({ type:"txt", msg, to, chatType:"groupChat" })` + `conn.send(msg)` | [发送消息](/v4/web/message_send.html) |
| 群信息 | `conn.getGroupInfo({ groupId })` | [群组管理](/v4/web/group_manage.html) |
| 群成员 | `conn.getGroupMembers({ groupId, cursor, limit })` | [群组管理](/v4/web/group_manage.html) |

### Flutter（环信 Flutter SDK 4.x）

| 能力 | 调用 | 官方文档 |
| --- | --- | --- |
| 初始化 | `ChatClient.getInstance.init(ChatOptions.withAppKey(appKey))` | [初始化](/v4/flutter/initialization.html) |
| 登录 | `ChatClient.getInstance.loginWithToken(userId, token)` | [登录](/v4/flutter/login.html) |
| 退出 | `ChatClient.getInstance.logout()` | [登录](/v4/flutter/login.html) |
| 监听消息 | `chatManager.addEventHandler(id, ChatEventHandler(onMessagesReceived: ...))` | [接收消息](/v4/flutter/message_receive.html) |
| 发文本 | `ChatMessage.createTxtSendMessage(targetId: ..., content: ..., chatType: ChatType.GroupChat)` | [发送消息](/v4/flutter/message_send.html) |
| 发图片 | `ChatMessage.createImageSendMessage(targetId: ..., filePath: ..., chatType: ChatType.GroupChat)` | [发送消息](/v4/flutter/message_send.html) |
| 发语音 | `ChatMessage.createVoiceSendMessage(targetId: ..., filePath: ..., duration: ..., chatType: ChatType.GroupChat)` | [发送消息](/v4/flutter/message_send.html) |
| 发送 | `chatManager.sendMessage(msg)` | [发送消息](/v4/flutter/message_send.html) |

## 结束原因与错误码

**结束原因** 见 [状态与异常](/solution/customer_service/offline_and_recovery.html#状态与异常) 的枚举表，本节列出该方案常见的错误：

| 错误 / 码 | 含义 | 客服场景里的典型原因 | 处理方式 |
| --- | --- | --- | --- |
| 401 `unauthorized` | Token 不合法 | App Token 过期、把 User Token 当 App Token 用 | 核对 Token 类型与所属 App，重取 |
| 403 `exceed_limit` | 超限 | 群数量、成员数、用户可加入群数达上限 | 清理无用群，或调整上限 |
| 403 `forbidden_op` | 成员已在群 | 重复拉同一个坐席入群 | 视为成功，不重试 |
| 404 `resource_not_found` / `service_resource_not_found` | 资源不存在 | 群不存在返回前者，用户不存在返回后者 | 先查询会话表状态 |
| 429 `resource_limited` | 用户数量超限 | 注册用户数达到当前版本上限 | 调整版本或联系商务，不得立即重复重试 |
| 14007 | `message is too large` | AI 回复整段作为一条消息发出，超过 5 KB | 分段发送，单条 ≤ 5 KB |
| 509 `MESSAGE_CURRENT_LIMITING` | 单用户发送频率受限 | 客诉高峰期同一账号连发 | 前端做发送节流 |
| 305 `SERVER_SERVICE_RESTRICTED` | 当前 App 或账号的 IM 服务被禁用 | App 被停用、账号被限制 | 控制台检查服务状态；账号问题走解禁或联系商务 |
| 410 `FILE_NOT_FOUND` | 语音文件不存在 | 语音转文字时 `url` 缺失 | 检查消息体 `url` |
| 407 `FILE_INVALID` | 文件 ID 无效 | `url` 里解析不出 `fileId` | 使用 SDK 原始消息体，不自行构造 URL |

## 配额与限制

本节列出可核对的技术限制；这些限制可能调整，上线前应重新确认。

| 项目 | 限制 |
| --- | --- |
| 文本 / 自定义 / 透传消息体 | ≤ 5 KB（请求体与扩展字段合计） |
| 图片 / 语音 / 视频 / 文件附件 | ≤ 10 MB，附件默认存储 7 天 |
| 建群、解散群、加成员 | 各 100 次/秒/App Key |
| 批量加群成员 | 单次 ≤ 100 个用户 ID |
| 发群消息 | 20 次/秒、20 条/秒、单次 ≤ 3 个群 |
| 注册用户、账号类接口 | 合计 100 次/秒/App Key |
| Token（App / User 同一接口） | 300 次/秒/App Key |
| 设置用户属性 | 100 次/秒/App Key；单用户属性 ≤ 2 KB |
| 群名称 / 群描述 / 群扩展 | 255 字符 / 2048 字符 / 8 KB |
| 群主 + 管理员 | 合计 ≤ 100 人（管理员最多 99） |
| 群组总人数 / `maxusers` | 超过 3000 默认不支持离线推送 |
| 离线消息 | 默认 7 天；单聊 500 条、群聊 200 条（每终端用户） |
| 会话列表 | 每终端用户默认 100 条 |
| 多设备登录 | 每端默认 4 个设备同时在线 |
| 单用户群成员自定义属性 | ≤ 4 KB |
| 回调规则 | 每个 App 最多 4 条发送前 + 4 条发送后 |
| 回调失败判定 | 非 200 即失败，重试 1 次；30 秒内累计失败 90 次封禁规则（首次 5 分钟） |
| 回调时延目标 | 99.95% 的请求在 30 秒内送达 |
| 语音转文字 | 文件 ≤ 10 MB、时长 ≤ 60 秒；两接口合计 50 次/秒 |
| 消息翻译 | 单次 ≤ 10,000 字符；复合消息不支持 |

## 常见问题

**同一条消息收到重复 AI 回复**
常见原因是回调重试或两个通道重复触发处理。检查幂等是否以 `msg_id` 为键，且 Redis 与 DB 唯一索引两层都生效。仅使用 Redis 去重不足以满足该要求，因为 Redis 重启可能导致去重键丢失。

**转人工后 AI 继续回复**
AI 发送前未校验会话状态，或状态仅保存在单个实例内存中。会话状态必须保存在共享存储中，并在发送前统一读取。

**坐席发送成功但访客未收到消息**
首先确认访客是否为群成员，再确认访客端是否登录成功。群消息只投递给群成员，游客身份收不到。

**群组解散后的历史消息查询**
群组解散后，服务端群信息与群会话不再存在，但群消息仍然保留，客户端仍可拉取该群漫游消息；留存时长受消息存储时间限制，不能将其作为永久存档。

**满意度评分收集不完整**
常见原因是过早解散群组。正确顺序是“发评价提示 → 收评价 → 解散”，中间留 30 秒窗口，并用定时任务兜底。

**存在回调请求但业务未执行**
可能存在以下三种原因：验签失败被丢、群不属于本方案被过滤、响应体超过 1,000 字符且持续超长（30 秒内累计 90 次会触发回调规则封禁）。应依次检查上述三项。

**服务端图片消息发送失败**
服务端发附件消息必须先调上传文件接口，用上传响应里的 `entities[].uuid`（文件 ID）和 `entities[].share-secret` 构造消息体：`url` 取 `uri + "/" + uuid`，`secret` 取 `share-secret`；图片消息的 `body` 用 `filename`、`secret`、`url`、`size`，不能直接使用业务侧原始图片地址。

**语音转文字结果为空**
先检查时长是否超过 60 秒、文件是否超过 10 MB，再检查文件格式是否受支持。PCM 语音消息不支持直接转，要用本地文件接口并传 `audioParams`。

**消息翻译未生效**
复合消息及其中的文本消息体不支持翻译；另外确认目标语言编码在支持列表里。

**坐席端消息延迟较高**
检查是否同一坐席账号在手机和工作台同时登录。同端多设备登录会导致已有连接被退出，且切换期间消息收发可能不稳定。

## 下一步

- [下载与启动 Demo](/solution/customer_service/downloads.html)
