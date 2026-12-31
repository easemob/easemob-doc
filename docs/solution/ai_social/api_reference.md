# API、状态与配额

可按服务端接口、客户端操作、回复状态、错误码或配额查阅。实际接口与参数以 [官方文档](/solution/ai_social/resources.html) 为准。

## 服务端 REST API

| 用途 | 方法与路径 | 关键限制 |
| --- | --- | --- |
| 换 App Token | `POST /{org}/{app}/token` | `grant_type=client_credentials` |
| 换 User Token | `POST /{org}/{app}/token` | `grant_type=inherit`，用 App Token 鉴权 |
| 注册用户 | `POST /{org}/{app}/users` | 数组；用户名 ≤64 字节 |
| 设置用户属性 | `PUT /{org}/{app}/metadata/user/{username}` | 全部属性 ≤2 KB |
| 发单聊消息 | `POST /{org}/{app}/messages/users` | 100 次/秒、6000 条/分钟、600 人/次 |
| 发群消息 | `POST /{org}/{app}/messages/chatgroups` | 20 次/秒、20 条/秒、3 群/次 |
| 发流式消息 | `POST /{org}/{app}/stream_message/user` | 100 条/秒；30 秒/30 分钟/128 KB |
| 建群 | `POST /{org}/{app}/chatgroups` | 100 次/秒；默认 200 人 |
| 即时推送 | `POST /{org}/{app}/push/async/{target}` | 200 次/秒 |

## 客户端 API

### 初始化与登录

| 端 | 初始化 | 登录 |
| --- | --- | --- |
| Android | `EMClient.getInstance().init(context, EMOptions)` | `loginWithToken(userId, token, EMCallBack)` |
| iOS | `EMClient.shared().initializeSDK(with: options)` | `login(withUsername:token:completion:)` |
| Web | `new WebIM.connection({ appKey })` | `conn.open({ user, accessToken })` |

### 发送消息

| 端 | 发文本 | 发自定义 |
| --- | --- | --- |
| Android | `EMMessage.createTextSendMessage(content, to)` | `EMMessage.createSendMessage(EMMessage.Type.CUSTOM)` + `EMCustomMessageBody(event)` |
| iOS | `EMTextMessageBody(text:)` + `EMChatMessage(conversationID:body:ext:)` | `EMCustomMessageBody(event:customExt:)` |
| Web | `WebIM.message.create({type:"txt", msg, to, chatType})` | `type:"custom"` + `customEvent` + `customExts` |

### 加入与离开语音频道

| 端 | <span style="white-space:nowrap">入会</span> | 离会 |
| --- | --- | --- |
| Android | `engine.joinChannel(token, channel, uid, options)` | `engine.leaveChannel()` |
| iOS | `joinChannel(byToken:channelId:uid:mediaOptions:)` | `leaveChannel(nil)` |
| Web | `client.join(appId, channel, token, uid)` | `client.leave()` |

## 状态与错误码

### AI 回复状态

`RECEIVED` → `CONTEXT_READY` → `GENERATING` → `DONE` / `FAILED`

| 状态 | 含义 | 客户端表现 |
| --- | --- | --- |
| RECEIVED | 回调已入队 | 显示“正在输入” |
| CONTEXT_READY | 上下文与记忆就绪 | 保持输入态 |
| GENERATING | 正在流式下发 | 逐字更新气泡 |
| DONE | 生成完成 | 显示完整消息与反馈按钮 |
| FAILED | 生成失败 | 显示兜底话术与重试 |

### 常见错误与处理方法

| 错误 | 触发 | 处理 |
| --- | --- | --- |
| 14032 | 流式消息总长度超过 128 KB | 截断，改为普通消息分段 |
| 14033 | 分片间隔超过 30 秒 | 主动 `finish`，落完整消息 |
| 14034 | 总时长超过 30 分钟 | 截断并结束 |
| 508 | 消息被内容审核拦截 | 提示用户，记录审核原因 |
| 429 | REST 调用超频 | 退避重试，批量发送 |
| 403 | 发送速率超限 | 降低分片/群发频率 |
| 400 | 参数超限（如接收方 >600） | 拆批 |
| Token 过期 | 客户端登录态失效 | 重新取 Token 后登录 |

## 配额与限制

| 项 | 限制 | 出处 |
| --- | --- | --- |
| 文本/自定义/透传消息体 | 5 KB | [使用限制](https://doc.easemob.com/product/limitation.html#消息大小) |
| 图片/语音/视频/文件附件 | 默认 10 MB | [消息大小](https://doc.easemob.com/product/limitation.html#消息大小) |
| 流式消息 | 仅单聊/群聊；30 秒/片、30 分钟、128 KB | [流式消息](https://doc.easemob.com/document/server-side/message_stream_send_single.html#支持范围与限制) |
| 单聊 REST | 100 次/秒、6000 条/分钟、600 人/次 | [发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html#调用频率上限) |
| 群消息 REST | 20 次/秒、20 条/秒、3 群/次 | [发送群消息](https://doc.easemob.com/document/server-side/message_group.html#调用频率上限) |
| 群组人数 | 默认 200，上限以所购服务版本为准；>3000 默认无离线推送 | [使用限制](https://doc.easemob.com/product/limitation.html#群组-群成员数量) |
| 群主 + 管理员 | ≤100（管理员 ≤99） | [群组/群成员数量](https://doc.easemob.com/product/limitation.html#群组-群成员数量) |
| 群扩展字段 | ≤8 KB | [群组/群成员属性](https://doc.easemob.com/product/limitation.html#群组-群成员属性) |
| 群成员自定义属性 | ≤4 KB/人 | [群组/群成员属性](https://doc.easemob.com/product/limitation.html#群组-群成员属性) |
| 用户属性 | ≤2 KB/用户；App 总量 ≤10 GB | [用户属性](https://doc.easemob.com/v4/android/userprofile.html#使用限制) |
| 会话列表 | 100 条/用户（专业版；旗舰版 500） | [服务端会话列表](https://doc.easemob.com/product/console/basic_conversation_group_chatroom.html#服务端会话列表) |
| 会话标记 | 20 个/会话 | [会话标记](https://doc.easemob.com/product/limitation.html#会话标记) |
| 置顶会话 | 50 个 | [置顶会话](https://doc.easemob.com/product/limitation.html#置顶会话) |
| 离线消息 | 单聊 500 条 / 群聊 200 条，7 天 | [使用限制](https://doc.easemob.com/product/limitation.html#消息存储) |
| 消息撤回 | 默认 2 分钟，最长 7 天 | [使用限制](https://doc.easemob.com/product/limitation.html#消息撤回) |
| 消息编辑 | 默认 10 次 | [使用限制](https://doc.easemob.com/product/limitation.html#编辑消息) |
| Reaction | 20 个/消息 | [使用限制](https://doc.easemob.com/product/limitation.html#消息表情回复-reaction) |
| 语音转文字 | 10 MB / 60 秒；50 次/秒 | [语音转文字](https://doc.easemob.com/value-added/stt/voice_to_text_android.html#使用限制) |
| 翻译 | 10,000 字符/次 | [消息翻译](https://doc.easemob.com/value-added/translation/message_translation_overview.html#使用限制) |
| 对话式 AI 引擎 | 单 App ID 并发 20；中英文 | 控制台开通文档 |
| 对话式 AI 引擎订阅 | 只支持 1 个 `remote_rtc_uid` | 控制台开通文档 |
| RTC Token | 最长 24 小时；频道名 ≤64 字节 | 控制台实时音视频配置 |
