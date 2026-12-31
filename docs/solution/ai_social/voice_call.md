# 实现 AI 语音通话

在 1v1 语音通话中，客户端采集和播放音频，业务服务端管理频道、Token 和智能体。对话式 AI 引擎负责语音识别、模型生成与语音合成。客户端与服务端示例详见 [发起 AI 语音通话](/solution/ai_social/quick_start.html#步骤-5-发起-ai-语音通话)。

## 通话生命周期

![AI 语音通话时序](/images/solution/ai_social/voice_call.png)

AI 语音通话时序：申请频道 → 入会 → 对话 → 挂断归档。

| 阶段 | 客户端 | 服务端 |
| --- | --- | --- |
| <span style="white-space:nowrap">发起</span> | 请求频道与 Token | 生成 `channel`、用户 `uid`、`rtcToken`、AI `uid`、AI Token |
| <span style="white-space:nowrap">入会</span> | `joinChannel` | `POST /join` 创建智能体 |
| <span style="white-space:nowrap">通话</span> | 采集/播放、打断 | 智能体 ASR → LLM → TTS |
| <span style="white-space:nowrap">挂断</span> | 调业务挂断接口；`leaveChannel` | `POST /v2/projects/{appid}/agents/{id}/leave` |
| <span style="white-space:nowrap">归档</span> | 渲染通话记录 | 写一条 `call_record` 自定义消息 |

## 智能体配置

| 字段 | 建议 | 说明 |
| --- | --- | --- |
| `properties.channel` | `ai_call_{userId}_{agentId}` | 与客户端频道一致 |
| `properties.agent_rtc_uid` | 固定段，如 `900000+` | 不能与用户 uid 冲突 |
| `properties.remote_rtc_uids` | 只填当前用户 | 目前只支持一个 |
| `properties.asr.language` | `zh-CN` 或 `en-US` | 只支持中英文 |
| `properties.llm.url` / `api_key` | 业务侧模型服务 | 需兼容 OpenAI 协议 |
| `properties.llm.system_messages` | 角色人设 + 口语化约束 | 与文本人格保持一致 |
| `properties.llm.greeting_message` | 角色开场白 | 用户入会后自动播报 |
| `properties.llm.failure_message` | 兜底话术 | 模型失败时播报 |
| `properties.llm.max_history` | 20–32 | 范围 1–1024，默认 32 |
| `properties.tts.skip_patterns` | `[1,3]` | 跳过中英文圆括号里的动作描述，避免念出“（微笑）” |
| `properties.interruption.enable` | `true` | 允许用户打断 |
| `properties.idle_timeout` | 60–120 秒 | 用户全离开后自动结束；上限 72 小时 |
| `properties.parameters.silence_config` | 可选 | 长时间沉默时播报提示 |

## RTC Token 生成与续期

RTC Token 用 `BuildTokenWithUid` 生成，`channelName` ≤ 64 字节，`uid` 为 1 到 2³²−1，有效期最长 24 小时。Token 快过期时 SDK 会触发 `onTokenPrivilegeWillExpire`，客户端重新向服务端取 Token 并调用 `renewToken`；过期会触发 `onRequestToken`。

AI 智能体的 Token 也要单独生成，`uid` 与 `agent_rtc_uid` 一致，并放进 `/join` 的 `properties.token`。项目开启 App 证书时，这个字段必填。

## 挂断与记录

客户端调用 `leaveChannel` 后，服务端还需释放智能体资源，并将记录写回会话。完整流程如下。

1. 客户端停止采集、`leaveChannel`，并调用业务挂断接口通知服务端。
2. 服务端调 `POST /v2/projects/{appid}/agents/{agent_id}/leave`，确保智能体退出。
3. 业务侧计算通话时长、结束原因，发一条 `call_record` 自定义消息给用户。
4. 若开启字幕，把字幕摘要写进本轮记忆，供下次文本聊天使用。

:::tip
**注意：** 对话式 AI 引擎的 `/join` 成功只代表请求被接受。不要在返回 200 时就开始计通话时长；以 RTC 远端用户加入或首帧音频为准。
:::

## 下一步

如需在群组中引入多个角色，详见 [实现多角色 AI 群聊](/solution/ai_social/group_chat.html)。
