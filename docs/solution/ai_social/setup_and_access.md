# 接入准备

在集成 AI 单聊、语音通话和群聊之前，先确定各组件的职责，建立账号与 Token 服务，并配置客户端生命周期。所需凭证和版本详见 [快速开始](/solution/ai_social/quick_start.html)。

## 集成顺序

| 顺序 | 接入内容 | 作用 |
| --- | --- | --- |
| 1 | 账号体系与 Token 服务 | 建立稳定身份，避免后续依赖临时账号 |
| 2 | 角色账号与资料 | 在会话列表中展示角色身份和资料 |
| 3 | 单聊收发与回调 | 建立 AI 回复的主要通道 |
| 4 | 流式消息 | 逐字呈现长回复，缩短用户等待时间 |
| 5 | 自定义消息与关系记忆 | 保持角色人格与记忆的一致性 |
| 6 | 语音通话 | 在完成单聊消息和记忆管理后，接入独立的语音媒体通道 |
| 7 | 多角色群聊 | 处理多人 @ 消息和角色之间的接续对话 |
| 8 | 推送、审核、翻译、转写 | 完善内容治理和用户召回 |

## 通用基础能力

单聊、语音通话和群聊共用业务用户与角色资料。先建立账号映射和 Token 服务，再根据实际场景接入消息、会话和通知能力。下表可用于查找各项能力的实现及验证方法。

| 能力 | 需要解决的问题 | 实现与验证 |
| --- | --- | --- |
| 账号与鉴权 | 如何区分真人用户和 AI 角色，并在登录或通话期间更新凭证？ | [IM 账号与鉴权](#步骤-2-配置账号与鉴权)、[RTC Token 生成与续期](/solution/ai_social/voice_call.html#rtc-token-生成与续期) |
| 消息收发与回调 | 如何触发 AI 回复，避免重复回调导致同一条消息被回复两次？ | [选择消息回调](/solution/ai_social/private_chat.html#选择消息回调)、[幂等与去重](/solution/ai_social/private_chat.html#幂等与去重) |
| 会话与漫游 | 用户切换设备或断线重连后，如何同步未读状态并补齐消息？ | [多端状态同步](/solution/ai_social/conversation_and_push.html#多端状态同步)、[断线与重连](/solution/ai_social/conversation_and_push.html#断线与重连) |
| 消息推送 | 如何区分离线新消息提醒和角色主动召回？ | [离线推送](/solution/ai_social/conversation_and_push.html#离线推送)、[即时推送](/solution/ai_social/conversation_and_push.html#即时推送) |
| 服务端接口 | 注册账号、发送消息和创建群组分别调用哪些接口？ | [服务端 REST API](/solution/ai_social/api_reference.html#服务端-rest-api)、[配额与限制](/solution/ai_social/api_reference.html#配额与限制) |
| 质量与安全 | 上线前如何验证弱网恢复、回调验签、权限和内容审核？ | [质量、安全与上线检查](/solution/ai_social/launch_checklist.html) |

## 准备步骤

### 步骤 1 确认组件职责与集成范围

本方案采用 **IM V4 + RTC + 对话式 AI 引擎**。

- **IM 负责**：账号、单聊、群组、消息、回调、会话列表、漫游、离线推送。
- **RTC 负责**：1v1 语音与多人语音的音频通道。
- **对话式 AI 引擎负责**：1v1 语音里的 ASR、LLM 编排、TTS、打断与挂断。
- **App Server 负责**：角色人格、上下文、记忆、生成任务、审核策略、推送路由、权限与风控。

CallKit（真人呼叫）、数字人视频和支付结算不在本方案范围内。如需扩展这些能力，请单独参阅相应产品文档。

### 步骤 2 配置账号与鉴权

#### 账号命名

| 账号类型 | 命名建议 | 说明 |
| --- | --- | --- |
| 真人用户 | `u_{业务用户ID}` | 与业务库一一对应，不使用手机号/邮箱 |
| AI 角色配对 | `bot_{roleId}_{userId}` | 用户与角色的 1v1 配对账号，例如 `bot_lin_001_u10001` |
| 系统通知 | `sys_notice` | 只发不收，用于升级、活动、审核结果 |
| 测试账号 | `t_{场景}_{序号}` | 与正式环境隔离 |

用户名只支持小写字母、数字、下划线、短横线和点，长度不超过 64 字节；在同一个 App 下唯一。批量创建账号请使用 [授权注册](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)，请求体是数组。复合命名 `bot_{roleId}_{userId}` 须整体控制在 64 字节内；roleId / userId 过长时改用短 ID 或哈希后缀。

#### Token 服务

Client Secret 仅保存在服务端。建议按以下流程获取和更新用户 Token。

1. 客户端带业务登录态请求业务服务端。
2. 服务端校验业务登录态，按 `username` 调 [获取用户 Token](https://doc.easemob.com/document/server-side/easemob_user_token.html)，`grant_type=inherit`，`autoCreateUser=false`。
3. 服务端把 `access_token` 与过期时间返回客户端。
4. 客户端在 Token 过期前或收到 `onTokenWillExpire` / `tokenWillExpire` 时重新获取。

```javascript
// 示例：Node.js 用户 Token 服务；App Token 需缓存
async function issueUserToken(username) {
  const appToken = await getAppToken(); // 带缓存的 client_credentials
  const r = await fetch(`https://${HOST}/${ORG}/${APP}/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${appToken}`
    },
    body: JSON.stringify({
      grant_type: "inherit",
      username,
      autoCreateUser: false,
      ttl: 3600
    })
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
```

App Token 与 User Token 走同一个 `/token` 接口，只是 `grant_type` 不同。请勿将 App Token 下发到客户端；它代表应用管理权限。

### 步骤 3 管理客户端 IM 连接

#### 生命周期

| 时机 | 动作 | 注意 |
| --- | --- | --- |
| App 启动 | 初始化 SDK | 主进程初始化；不要在子进程重复初始化 |
| 初始化 SDK 后 | 注册消息监听、连接监听 | 只注册一次；不要等登录成功才注册，否则重连、切换账号会漏事件 |
| 前后台切换 | 保持长连接；按需开启后台推送模式 | 后台断连策略详见 [离线推送概述](https://doc.easemob.com/v4/android/push/push_overview.html) |
| Token 将过期 | 重新取 Token 并更新 | 不要等过期后再登录 |
| 被踢下线 | 清理本地态，提示重新登录 | 多端互踢策略要产品确认 |
| 退出登录 | 清理本地态与会话缓存；保留监听注册 | 监听只注册一次；移除后下次登录会漏事件 |

## 下一步

继续 [实现 AI 单聊与关系记忆](/solution/ai_social/private_chat.html)，并配置 [会话同步、断线重连与推送](/solution/ai_social/conversation_and_push.html)。
