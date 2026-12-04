# AI 客服 + 人工客服解决方案

## 场景名称

先用一句话对齐“做什么”，再决定接哪些能力。

### 场景定义

**AI 客服 + 人工客服**：访客从网站或 App 进入咨询，**AI 客服先接**，答不上或访客要求时 **转真人坐席接管**，会话结束后自动收尾并留存记录。一句话说清业务闭环：**进线 → AI 接待 → 转人工 → 人工接管 → 结束收尾**。

这套方案把“会话”做成一个 **群组**：一个访客、一个 AI 机器人账号、若干个坐席账号，都在同一个群里。消息走环信 IM（Easemob IM）长连接，群组既是消息通道，也是“谁在这个会话里”的成员账本。技术上分三层：

- **IM 底座（复用环信）**：群组、消息、发送后回调、离线推送、内容审核。不自建消息通道。
- **客服中台（自建服务端）**：账号体系、会话状态机、AI 编排网关、坐席分配与排队、消息落库与审计。
- **三端界面**：Web H5 访客端、Flutter 双端 App 访客端、坐席工作台（Web）。

本期覆盖的平台是 **Web / iOS / Android（经 Flutter）/ 服务端**。没有原生 Android、iOS 客户端方案，也没有小程序与 HarmonyOS 的现成实现；需要这些端时按同一套 SDK 语义另接，不在本文范围。

### 业务形态与常见变体

| 形态 | 典型业务 | 关键差异 |
| --- | --- | --- |
| 售前咨询（主案例） | 电商、SaaS 官网 | 访客匿名、问题开放、要转化；AI 答得好不好直接影响留资 |
| 售后工单 | 订单、退换、物流 | 强依赖截图与订单号；结论要给明确时限 |
| 金融合规咨询 | 理财、保险、信贷 | 对话全量留痕、敏感词强拦截、坐席需双人复核 |
| 教育培训报名 | 课程咨询、试听预约 | 高峰集中（晚 8 点），排队与批量通知压力大 |
| 内部员工服务 | IT/HR 答疑台 | 访客是有身份的员工，账号可实名，不需要匿名建号 |
| 不在本文范围 | 语音电话客服、呼叫中心 | 需要 PSTN / 语音网关与录音合规，本文不覆盖，请另评估 |

:::tip
主线形态取 **售前咨询 + 售后工单混合的在线客服**：访客匿名进线，AI 先答，转人工后有明确坐席归属。金融、教育、SaaS 三种变体按 [开发与集成](#开发与集成) 裁剪模块即可，骨架不变。语音电话客服不在本文范围。
:::

### 场景拆解：三条主线

看起来是“一个聊天窗口”，实际是三条机制完全不同的线。混着设计，最先出问题的总是“AI 和人工同时答”。

| 维度 | 接待线（AI 自动应答） | 转接线（人工接管） | 治理线（会话生命周期） |
| --- | --- | --- | --- |
| 触发方式 | 访客发出群消息 | 关键词、按钮、AI 连续失败、排队超时 | 建群、结束、超时回收 |
| 依赖能力 | 发送后回调 + AI 编排网关 | 坐席分配、入群、状态冻结 | 落库、内容审核、满意度、解散群 |
| 时延要求 | 首响 5 秒内可感知“在打字”，15 秒内出首句 | 排队期必须每 30 秒给一次位次更新 | 可异步，但不可丢 |
| 一致性风险 | 回调重试导致重复应答 | 多实例状态不同步导致双答 | 解散后无法再发消息，评价必须先收 |
| 谁说了算 | 会话状态机（服务端） | 会话状态机 + 坐席在线表 | 服务端定时任务 + 回调事件 |
| 失败代价 | 答错一句，可纠正 | 访客被晾着，直接流失 | 记录缺失，无法审计与复盘 |

:::tip
**一条硬规则贯穿全文：会话状态只认服务端。** AI 是否还能回话，不看客户端、不看 AI 厂家，只看这条会话的状态字段。所有“AI 停止回复”的实现，都是“发送前查状态”，不是“让 AI 自己停”。
:::

### 细分场景矩阵

| 序号 | 子场景 | 触发方式 | 是否同步 | 关键能力 | 对应章节 |
| --- | --- | --- | --- | --- | --- |
| 1 | 首次进线，建立会话 | 访客点“在线咨询” | 同步 | REST 建群 + 访客 SDK 登录 | [账号与鉴权](#账号与鉴权) 和 [会话即群组](#会话即群组) |
| 2 | AI 首答与多轮追问 | 访客发消息 | 异步（秒级） | 发送后回调 + 上下文拼装 | [AI 优先接待](#ai-优先接待) |
| 3 | 访客点“转人工” | 按钮或指令 | 同步反馈 + 异步分配 | 状态机流转 + 入队 | [平滑转人工](#平滑转人工) |
| 4 | AI 连续答不上 | 连续 2 次低置信/超时 | 异步 | 失败计数 + 自动转接 | [平滑转人工](#平滑转人工) |
| 5 | 无空闲坐席，排队 | 分配时坐席满负荷 | 异步 | Redis 队列 + 位次播报 | [平滑转人工](#平滑转人工) |
| 6 | 坐席接管中 | 坐席入群并发言 | 同步 | 状态冻结 AI + 坐席并发控制 | [平滑转人工](#平滑转人工) |
| 7 | 会话结束 + 满意度 | 坐席点结束 / 访客主动结束 | 同步 | 评价先收，再解散群 | [会话收尾与满意度](#会话收尾与满意度) |
| 8 | 坐席下班或全忙超时 | 定时任务 | 异步 | 留言工单 + 离线推送 | [平滑转人工](#平滑转人工) 和 [推送与离线触达](#推送与离线触达) |
| 9 | 违规内容命中 | 审核策略命中 | 异步 | 内容审核（替换/拦截） | [内容审核](#内容审核) |
| 10 | 历史会话追溯 | 质检/投诉 | 异步 | 落库表 + 群消息留存 | [会话收尾与满意度](#会话收尾与满意度) 和 [配额与限制](#配额与限制) |

## 概览

这章解决“整体长什么样”，看完应能画出链路、说清每一段谁负责。

### 业务闭环

一次完整会话共 8 个动作，前 3 个由服务端自动完成，访客无感：

1. 访客打开咨询窗口，前端向后端申请会话。
2. 服务端用 **授权注册** 保证访客账号存在（首次进线才注册）。
3. 服务端用 REST **创建私有群**，群主是 AI 机器人账号，成员是访客。
4. 服务端签发 **User Token** 给访客端，访客用 SDK 登录并进入这个群。
5. 访客发言，消息经 IM 长连接进入群；IM 触发 **发送后回调** 打到客服中台。
6. 中台验签、幂等去重、按状态决定是否调 AI；AI 回复由 **机器人账号** 发回同群。
7. 命中转人工规则，中台分配坐席、把坐席拉进群、状态切到人工；AI 后续不再发言。
8. 结束会话：先下发满意度评价，收集完成后 **解散群**，全量消息已落库。

### 用户旅程与分工

按 8 步旅程看四方分工：

| 步骤 | 访客端 | 服务端 | AI / 坐席 |
| --- | --- | --- | --- |
| 1 进线 | 打开窗口，请求会话（HTTP） | 建号、建群、签发 Token | AI 账号作为群主静默在位 |
| 2 首答 | SDK 登录，发第一条消息 | 收到回调，组装上下文，调 AI | AI 网关按主备顺序调用厂家 |
| 3 追问 | 继续发消息（文本/图片/语音） | 幂等、限流、写入会话消息表 | 每次只带最近 6 轮上下文 |
| 4 转人工 | 点按钮或说“转人工” | 状态切 QUEUING，入队，回位次 | AI 停止应答，不再排队 |
| 5 接管 | 收到“坐席已接入”文本提示 | 分配坐席、拉群、状态切 HUMAN | 坐席在工作台看到会话并发言 |
| 6 结束 | 弹出满意度卡片，提交 | 记录评价，解散群，归档 | 坐席结单，写结束原因 |
| 7 追溯 | 可查看历史记录入口 | 按会话 ID 查询落库消息 | 质检按结束原因抽样 |
| 8 复盘 | 看板 / 报表入口 | 聚合首响、转人工率、满意度 | 复盘 AI 兜底率，迭代提示词与知识库 |

### 技术架构

**分层职责**（自上而下：界面 → 中台 → IM 底座 → 外部能力）：

四层之间只有两种连接方式，不要引入第三种：

- **IM 长连接**：客户端与环信之间，承载群消息与群事件。
- **HTTP**：客户端与客服中台之间（会话申请、Token、状态查询、满意度提交），以及环信与中台之间（发送后回调）。

中台不直接向客户端推消息，所有“系统提示”都以 **AI 机器人账号** 的身份发进群。这样访客只需要一条长连接，断线重连后的补拉也由 SDK 负责。

![img](/images/solution/customer_service_solution/architecture.png)

### 能力清单

| 能力 | 用在哪 | 是否必接 | 对应章节 |
| --- | --- | --- | --- |
| 群组（会话载体） | 建群、拉坐席、解散 | 必接 | [会话即群组](#会话即群组) 和 [会话收尾与满意度](#会话收尾与满意度) |
| 群聊消息 | 访客提问、AI/坐席回复 | 必接 | [AI 优先接待](#ai-优先接待) 和 [消息与会话呈现](#消息与会话呈现) |
| 发送后回调 | 驱动 AI 应答、落库 | 必接 | [AI 优先接待](#ai-优先接待) |
| User Token 签发 | 三端登录 | 必接 | [账号与鉴权](#账号与鉴权) |
| 授权注册 | 访客与坐席账号 | 必接 | [账号与鉴权](#账号与鉴权) |
| 用户属性 | 昵称头像，坐席工号展示 | 必接 | [账号与鉴权](#账号与鉴权) |
| 群事件监听 | 群解散兜底提示 | 建议接 | [会话收尾与满意度](#会话收尾与满意度) 和 [消息与会话呈现](#消息与会话呈现) |
| 离线推送 | App 访客收到坐席回复 | 按端选接 | [推送与离线触达](#推送与离线触达) |
| 内容审核 | 对话合规 | 按行业选接 | [内容审核](#内容审核) |
| 消息翻译 | 跨语言客服 | 按业务选接 | [消息翻译](#消息翻译) |
| 语音转文字 | 访客语音留言转文本 | 按业务选接 | [语音转文字](#语音转文字) |

### 方案选型：重点走路线 A，路线 B 只说明思路

存在两条真实路线，**先选一条，不要两边同时开工**。本文后续章节全部按 **路线 A** 展开；路线 B 只解释边界与接入位置，不做逐步实现。

#### 路线 A（本方案重点）：基于开源 Demo 二次开发

四套现成代码直接复用：Spring Boot 服务端、Vue3 Web 访客端、Vue3 坐席工作台、Flutter App。改动集中在配置、品牌、业务字段、AI 提示词与分配策略，消息通道和“一客一群”的会话骨架不动。

**一次完整会话的时序**（Web 与 Flutter 共用同一套服务端与回调链路，差异只在客户端 SDK）：

![img](/images/solution/customer_service_solution/conversation_timesequence.png)

各阶段对应的实现章节与官方接口（过程见上图，不再复述）：

| 阶段 | 实现章节 | 官方接口 |
| --- | --- | --- |
| 1 进线 | [账号与鉴权](#账号与鉴权) 和 [会话即群组](#会话即群组) | [授权注册](/document/server-side/account_register_authorized_single.html)、[创建群组](/document/server-side/group_create.html)、[User Token](/document/server-side/easemob_user_token.html) |
| 2 首答 | [AI 优先接待](#ai-优先接待) | [发送群聊消息](/document/server-side/message_group.html)、[发送后回调](/document/server-side/callback_postsending.html) |
| 3 追问 | [AI 优先接待](#ai-优先接待) | [消息发送回调事件](/document/server-side/callback_message_send.html) |
| 4 转人工 | [平滑转人工](#平滑转人工) | [批量添加群组成员](/document/server-side/group_members_add_batch.html) |
| 5 收尾 | [会话收尾与满意度](#会话收尾与满意度) | [解散群组](/document/server-side/group_delete.html) |

**路线 A 要改的五处**（[路线落地：选定之后各改哪几处](#路线落地-选定之后各改哪几处) 有逐项对照）：AI 提示词与知识库、坐席分配策略、业务字段与建群标记、三端品牌文案、满意度问卷。其余代码保持 Demo 原样，先上线再迭代。

#### 路线 B（不做重点介绍）：只接 IM，自研客服中台

IM 只提供群组、消息、回调、推送；会话编排、状态机、AI 网关、分配、落库全部自建。适合“已有客服系统，只想替换消息通道”的团队。没有现成中台时，工作量接近重写一套客服系统，因此本文只给架构边界，不展开实现。

![img](/images/solution/customer_service_solution/customer_service_center.png)

| 判断项 | 路线 A（重点） | 路线 B（仅说明） |
| --- | --- | --- |
| 首版周期 | 短：改配置、品牌与业务字段 | 长：编排、分配、AI 网关全部自建 |
| 适用情形 | 想快速上线，接受在 Demo 骨架上迭代 | 已有客服中台，只换消息通道 |
| 主要风险 | 改造受既有架构边界约束 | 会话状态一致性要自己兜底 |

**结论：默认选路线 A。** 只有“已有客服系统、只需要替换消息通道与推送”时才走 B；B 的落点只在 [路线落地：选定之后各改哪几处](#路线落地-选定之后各改哪几处) 单列。

**建议策略**：用 A 上线，但把 **AI 编排网关** 和 **分配策略** 写成两个独立模块（不写进控制器）。上线三个月后若需要换掉 Demo 的服务端骨架，这两个模块可以整体搬迁，不需要重做。

## 快速开始

这章解决“先跑通一条消息”，做完应能在浏览器里看到访客端收到 AI 的回复。

### 准备工作

在环信控制台完成 4 件事，拿到 5 个值。**这 5 个值缺一个都跑不通**：

| 要拿到的值 | 从哪里取 | 用途 |
| --- | --- | --- |
| App Key | 控制台 **应用概览** | 三端 SDK 初始化 |
| Client ID | 控制台 **应用概览** | 换 App Token |
| Client Secret | 控制台 **应用概览** | 换 App Token，只放服务端 |
| REST 域名 | 控制台对应集群 | 所有 REST 请求的 host |
| 回调 Secret | 配置回调规则后由系统生成 | 校验回调签名 |

控制台上的 4 个动作：

1. **创建应用**，记录 App Key、Client ID、Client Secret 与 REST 域名。
2. **把用户注册模式设为“授权注册”**：控制台 **应用管理 → 功能配置 → 基础功能 → 用户**。不设这一步，服务端调注册接口会被拒。
3. **开通消息回调**：**功能配置 → 基础功能 → 消息回调**，添加一条 **发送后回调** 规则，填你的公网回调地址（必须是 IM 能访问到的 HTTP/HTTPS 地址）。每个 App 最多 4 条发送前、4 条发送后规则。消息回调按套餐开通：免费版需先升级，专业版单独购买，旗舰版免费开通；回调不能丢时另开“回调异常缓存”，重试失败的回调可查询、补发。
4. 记录回调规则自动生成的 **secret**，用于验签。

:::tip
来源：[环信官方文档站的消息回调文档](/product/console/basic_webhook.html) 的 [“开通服务”](/product/console/basic_webhook.html#开通服务) 和 [“配置消息回调规则”](/product/console/basic_webhook.html#配置消息回调规则) 两节。
来源：[环信官方文档站的授权注册单个用户 REST API 文档](/document/server-side/account_register_authorized_single.html) 的 [“设置授权注册”](/document/server-side/account_register_authorized_single.html#设置授权注册) 一节。
:::

### 最小闭环：一条消息从服务端发到访客端

先用 curl 跑通，不写业务代码。四步按顺序执行，前一步的输出是后一步的输入。

**第 1 步：取 App Token**（有效期按 `ttl`：普通集群单位为秒，VIP 5 集群单位为毫秒）

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/token' \
  -H 'Content-Type: application/json' \
  -d '{
    "grant_type": "client_credentials",
    "client_id": "<YourClientID>",
    "client_secret": "<YourClientSecret>",
    "ttl": 3600
  }'
```

响应里取 `access_token`。这个 token 只在服务端使用，不得下发到客户端。

:::tip
来源：[环信官方文档站的使用环信 App Token 鉴权文档](/document/server-side/easemob_app_token.html) 的 [“请求 body 参数”](/document/server-side/easemob_app_token.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/easemob_app_token.html#响应-body-字段) 两节。
:::

**第 2 步：注册访客与机器人账号**（请求体是 **数组**，单个用户也按数组提交）

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <AppToken>' \
  -d '[{"username":"v_10001","password":"<随机密码>"},{"username":"bot_cs_01","password":"<随机密码>"}]'
```

用户 ID 只能用 26 个小写字母 `a-z`、数字 `0-9` 与 `_ - .`，长度不超过 64 字节，**不要用手机号、邮箱、UUID**。

:::tip
来源：[环信官方文档站的授权注册单个用户 REST API 文档](/document/server-side/account_register_authorized_single.html) 的 [“请求 body 参数”](/document/server-side/account_register_authorized_single.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/account_register_authorized_single.html#响应-body-字段) 两节。
:::

**第 3 步：建一个会话群**（群主是机器人，成员是访客）

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/chatgroups' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <AppToken>' \
  -d '{
    "groupname": "cs-demo-001",
    "description": "customer service session",
    "public": false,
    "owner": "bot_cs_01",
    "members": ["v_10001"],
    "maxusers": 20,
    "allowinvites": true,
    "invite_need_confirm": false,
    "custom": "{\"scene\":\"cs\",\"sessionId\":\"S001\"}"
  }'
```

响应里取 `data.groupid`。`public` 是 **必填** 字段，漏了会报 `group must contain public field!`。`members` 里不要写群主自己。

:::tip
来源：[环信官方文档站的创建群组 REST API 文档](/document/server-side/group_create.html) 的 [“请求 body 参数”](/document/server-side/group_create.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/group_create.html#响应-body-字段) 两节。
:::

**第 4 步：以机器人身份往群里发一条文本**

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/messages/chatgroups' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <AppToken>' \
  -d '{
    "from": "bot_cs_01",
    "to": ["<groupid>"],
    "type": "txt",
    "body": { "msg": "您好，这里是 AI 客服，请问有什么可以帮您？" }
  }'
```

单次最多发 3 个群，每秒最多 20 次调用、20 条消息。

:::tip
来源：[环信官方文档站的发送群聊消息 REST API 文档](/document/server-side/message_group.html) 的 [“发送文本消息”](/document/server-side/message_group.html#发送文本消息) 和 [“调用频率上限”](/document/server-side/message_group.html#调用频率上限) 两节。
:::

**第 5 步：用 Web SDK 以访客身份登录并收消息**（见 [跑通访客端：Web 与 Flutter](#跑通访客端-web-与-flutter)）。

### 跑通访客端：Web 与 Flutter

访客端只做三件事：初始化、登录、收发群消息。两端 SDK 能力对齐，差别在语言、包名与推送。**同一个访客账号可以在 Web 或 App 任一端登录**，账号与 Token 都由服务端签发。

| 对比项 | Web 访客端 | Flutter 访客端 |
| --- | --- | --- |
| SDK | `easemob-websdk` 4.x | 环信 Flutter SDK 4.x |
| 初始化 | `new WebIM.connection({ appKey })` | `ChatClient.getInstance.init(ChatOptions.withAppKey(appKey))` |
| 登录 | `conn.open({ user, accessToken })` | `loginWithToken(userId, token)` |
| 发群消息 | `WebIM.message.create({ ..., chatType: "groupChat" })` | `createTxtSendMessage(..., chatType: ChatType.GroupChat)` |
| 收消息 | `addEventHandler` 的 `onTextMessage` 等 | `chatManager.addEventHandler` 的 `onMessagesReceived` |
| 群解散 | `onGroupEvent`，`operation === "destroy"` | 群事件回调（[消息与会话呈现](#消息与会话呈现)） |
| 离线推送 | 不需要，页面关闭后靠进页补拉 | 需要，另配厂商通道（[推送与离线触达](#推送与离线触达)） |

**Web：可直接运行的最小页面**

访客端只用三个 SDK 动作：初始化、登录、监听 + 发送。下面这段只有两处必须替换：`appKey` 和登录参数（应由服务端下发，不要写死在页面里）。

```javascript
import WebIM from "easemob-websdk";

// 1. 初始化：只需 appKey
const conn = new WebIM.connection({ appKey: "<YourAppKey>" });

// 2. 先挂监听，再登录，避免登录后到的消息漏掉
conn.addEventHandler("cs", {
  onTextMessage: (message) => {
    console.log("收到文本：", message.from, message.msg);
  },
});

// 3. 登录：user 与 accessToken 都必须由你的服务端签发
conn.open({ user: "v_10001", accessToken: "<UserToken>" })
  .then(() => console.log("登录成功"))
  .catch((reason) => console.error("登录失败", reason));
```

发消息只需把 `chatType` 写成 `groupChat`、`to` 写成群组 ID：

```javascript
const msg = WebIM.message.create({
  type: "txt",
  msg: "我要退货",
  to: "<groupid>",
  chatType: "groupChat",
});
conn.send(msg).then(() => console.log("已发送"));
```

**Flutter：初始化 → 登录 → 发群消息**

```dart
// 1. 初始化（appKey 来自控制台）
await ChatClient.getInstance.init(ChatOptions.withAppKey(appKey));

// 2. 登录：userId 与 token 由服务端下发
await ChatClient.getInstance.loginWithToken(userId, token);

// 3. 发文本：群聊必须显式 chatType，否则默认按单聊发送
final msg = ChatMessage.createTxtSendMessage(
  targetId: groupId,
  content: "我要退货",
  chatType: ChatType.GroupChat,
);
await ChatClient.getInstance.chatManager.sendMessage(msg);
```

两端共同的坑：不登录、或账号不在群里，收不到任何群消息；Flutter 的文本 / 图片 / 语音三个创建方法默认按单聊发送，群聊必须显式传 `ChatType.GroupChat`。

:::tip
来源：[环信官方文档站的 Web SDK 初始化文档](/v4/web/initialization.html) 的 [“初始化 SDK”](/v4/web/initialization.html#初始化-sdk) 一节。<br/>来源：[环信官方文档站的 Web SDK 登录文档](/v4/web/login.html) 的 [“登录方式”](/v4/web/login.html#登录方式) 一节。<br/>来源：[环信官方文档站的 Web SDK 发送消息文档](/v4/web/message_send.html) 的 [“发送文本消息”](/v4/web/message_send.html#发送文本消息) 一节。<br/>来源：[环信官方文档站的 Flutter SDK 初始化文档](/v4/flutter/initialization.html) 的 [“初始化 SDK”](/v4/flutter/initialization.html#初始化-sdk) 一节。<br/>来源：[环信官方文档站的 Flutter SDK 登录文档](/v4/flutter/login.html) 的 [“主动登录”](/v4/flutter/login.html#主动登录) 一节。<br/>来源：[环信官方文档站的 Flutter SDK 发送消息文档](/v4/flutter/message_send.html) 的 [“发送文本消息”](/v4/flutter/message_send.html#发送文本消息) 一节。
:::

### 跑通 Demo 全链路

四个仓库的分工与启动前置如下。**启动命令以各仓库 README 为准**——本文不复制命令，避免与仓库版本漂移。

| 仓库 | 职责 | 启动前置 | 必须配的配置项 |
| --- | --- | --- | --- |
| `easemob-customer-service`（Spring Boot） | 账号、建群、AI 编排、分配、回调、落库 | Java 17、MySQL、Redis | App Key / Client ID / Client Secret / REST 域名 / 回调 Secret / 各家 AI 的 Key |
| `easemob-customer-web`（Vue3） | Web 访客端 | Node.js、后端地址 | 后端 API 地址、App Key |
| `easemob-customer-console`（Vue3） | 坐席工作台 + 运营配置 | Node.js、后端地址 | 后端 API 地址、App Key |
| `easemob-customer-app`（Flutter） | iOS/Android 访客端 | Flutter 3、Xcode / Android SDK | 后端 API 地址、App Key |

启动顺序不能反：**先服务端（它要建表和初始化 Redis）→ 再控制台（注册坐席与 AI 账号）→ 最后访客端**。倒过来启动，访客端登录会因为没有账号而失败。

四仓库地址（GitHub 组织 `Easemob-Community`）：

- 服务端 https://github.com/Easemob-Community/easemob-customer-service
- Web 访客端 https://github.com/Easemob-Community/easemob-customer-web
- 管理控制台 https://github.com/Easemob-Community/easemob-customer-console
- 移动端 https://github.com/Easemob-Community/easemob-customer-app

### 环境与版本要求

| 端 | 要求 | 说明 |
| --- | --- | --- |
| 服务端 | Java 17、Spring Boot 3、MyBatis-Plus、MySQL、Redis | Demo 既有栈，不建议替换 ORM 与缓存 |
| Web | Node.js + Vue 3 + Element Plus | 环信 Web SDK 按 `4.x` 文档写法，本文所有 Web 代码沿用该分区 |
| App | Flutter 3（iOS / Android） | 环信 Flutter SDK `4.x`；语音转文字需 `4.22.0` 起（Web 端为 `4.21.0` 起） |
| IM | 同 App 下用户 ID 唯一；单端默认 4 个设备同时在线 | 多设备会互踢，坐席工作台建议固定单设备 |

SDK 版本与依赖坐标以仓库 `pom.xml` / `package.json` / `pubspec.yaml` 和官方文档当前版本为准。

:::tip
来源：[环信官方文档站的产品相关限制文档](/product/limitation.html) 的 [“多设备登录”](/product/limitation.html#多设备登录) 一节。
来源：[环信官方文档站的 Web 端语音转文字文档](/value-added/stt/voice_to_text_web.html) 的 [“功能说明”](/value-added/stt/voice_to_text_web.html#功能说明) 和 [“前提条件”](/value-added/stt/voice_to_text_web.html#前提条件) 两节（Web 端 4.21.0）。
来源：[环信官方文档站的 FLutter 端语音转文字文档](/value-added/stt/voice_to_text_flutter.html) 的 [“功能说明”](/value-added/stt/voice_to_text_flutter.html#功能说明) 和 [“前提条件”](/value-added/stt/voice_to_text_flutter.html#前提条件) 两节（Flutter 端 4.22.0）。
:::

### 跑通验收

按顺序验收，任何一项不过，先按“先查什么”定位，不要继续往下做。

| 序号 | 验收项 | 怎么确认 | 失败先查什么 |
| --- | --- | --- | --- |
| 1 | 服务端能换到 App Token | 响应含 `access_token`、`expires_in` | Client ID / Secret 是否同属一个 App；REST 域名是否对应集群 |
| 2 | 访客账号已建 | 注册响应 `entities[].username` 与预期一致 | 是否用了大写字母、手机号；是否重复注册返回 400 |
| 3 | 会话群已建 | 响应 `data.groupid` 非空 | `public` 是否传了；`owner` 是否存在 |
| 4 | 群里能收到机器人消息 | Web 端 `onTextMessage` 打印出内容 | 访客是否真是该群成员；是否登录成功 |
| 5 | 回调能打到中台 | 中台日志出现 `msg_id` | 回调地址是否公网可达；是否返回 200；secret 是否正确 |
| 6 | 中台能回一条 | 群里出现 AI 回复，且 `msg_id` 不重复 | 幂等键是否生效；状态是否仍为 AI 接待 |

回调自测不要用会 302 跳转的地址——跳转会被判为非 200，30 秒内累计 90 次失败会封禁规则。

:::tip
来源：[环信官方文档站的发送后回调文档](/document/server-side/callback_postsending.html) 的 [“重试与封禁机制”](/document/server-side/callback_postsending.html#重试与封禁机制) 和 [“回调响应”](/document/server-side/callback_postsending.html#回调响应) 两节。
:::

## 开发与集成

这章解决“按什么顺序接、每段代码怎么写”，看完应能在一个工作日内跑通“AI 接待 → 转人工 → 结束”全链路。

### 实施顺序

顺序不能跳，每一步都依赖前一步的产物：

1. **账号与 Token**（[账号与鉴权](#账号与鉴权)）：没有 User Token，三端登录不了，后面全部无意义。
2. **会话载体**（[会话即群组](#会话即群组)）：先能稳定建群、能查到群，再谈会话逻辑。
3. **消息通道**（[消息与会话呈现](#消息与会话呈现)）：先把“访客发一条、机器人回一条”跑通，确认 `chatType` 与 `to` 没写错。
4. **回调接入**（[AI 优先接待](#ai-优先接待)）：这一步最容易卡住，因为要公网地址 + 验签 + 幂等三件事同时成立。
5. **AI 编排**（[AI 优先接待](#ai-优先接待)）：在回调能稳定触发后再接 AI，否则分不清是回调没到还是 AI 没回。
6. **转人工**（[平滑转人工](#平滑转人工)）：状态机先行，分配策略后行。
7. **收尾与落库**（[会话收尾与满意度](#会话收尾与满意度)）：最后做，因为要等状态机稳定。
8. **推送与增值服务**（[推送与离线触达](#推送与离线触达) 和 [开通即用](#开通即用)）：不影响主链路，可并行。

**不要先做 UI。** 访客端界面做得再漂亮，回调不通就永远只有“发送中”。

各步骤的接口链接不在这里重复，见对应小节与 [官方文档链接清单](#官方文档链接清单) 索引。

### 路线落地：选定之后各改哪几处

路线结论见 [方案选型：重点走路线 A，路线 B 只说明思路](#方案选型-重点走路线-a-路线-b-只说明思路)（默认 A）。**路线 B 的完整实现不在本文范围**，本节只保留改造点对照，用于判断工作量：

| 改造点 | 路线 A：二开 Demo | 路线 B：自研中台 |
| --- | --- | --- |
| 账号 | 复用 Demo 的账号表，补“访客/坐席/机器人”角色字段 | 自建三张表，角色与技能组自己定 |
| 建群 | 复用建群服务，改群名规则与 `custom` 业务标记 | 自写建群编排，含重试与补偿 |
| 回调 | 复用回调控制器，重点改验签与幂等实现 | 自写回调网关 |
| AI 编排 | 替换提示词与知识库接入，保留主备网关骨架 | 从零实现 |
| 分配 | 改策略实现类（平均/熟客/指定） | 从零实现 |
| 收尾 | 补“先评价后解散”的顺序 | 从零实现 |
| 品牌与文案 | 改三端的标题、欢迎语、满意度文案 | 无 |

路线 B 还有一个隐藏代价：Demo 用 MySQL + Redis 双写保证状态一致，B 路线得设计同等约束，否则多实例下必然“AI 和人工同时答”。

### 账号与鉴权

三类账号，一套注册接口，靠 ID 前缀区分角色。**不要给三类账号开不同的注册通道**，否则后期统计与封禁要写三遍。

| 角色 | ID 前缀 | 谁创建 | 登录端 | 备注 |
| --- | --- | --- | --- | --- |
| 访客 | `v_` | 服务端首次进线时授权注册 | Web / Flutter | 匿名，不绑定手机号也能用 |
| 坐席 | `a_` | 控制台新增坐席时注册 | 坐席工作台 | 需要工号、技能组、并发上限 |
| AI 机器人 | `bot_` | 控制台新增 AI 账号时注册 | 不登录客户端 | 由服务端用 REST 代发消息 |

**Token 怎么给客户端**：服务端持 App Token，用 `inherit` 模式换某个用户的 User Token，再下发。`autoCreateUser` 建议显式传 `false`（账号已预注册），true 只在确实要“换 Token 时顺手建号”时用。

```java
// 可直接运行的前提：EasemobProperties 已按控制台值注入；Client Secret 只从环境变量读
@Service
public class EasemobAuthService {

    private final RestTemplate rest;        // 单例 Bean，不要每次 new
    private final EasemobProperties props;
    private volatile String appToken;
    private volatile long appTokenExpireAt;

    public EasemobAuthService(RestTemplate rest, EasemobProperties props) {
        this.rest = rest;
        this.props = props;
    }

    /** App Token：进程内缓存，提前 60 秒刷新 */
    public String appToken() {
        long now = System.currentTimeMillis();
        if (appToken != null && now < appTokenExpireAt - 60_000L) {
            return appToken;
        }
        synchronized (this) {
            if (appToken != null && System.currentTimeMillis() < appTokenExpireAt - 60_000L) {
                return appToken;
            }
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("grant_type", "client_credentials");
            body.put("client_id", props.getClientId());
            body.put("client_secret", props.getClientSecret());
            body.put("ttl", 3600); // 普通集群为秒；VIP 5 集群为毫秒

            ResponseEntity<Map> resp = rest.postForEntity(
                    url("/token"), new HttpEntity<>(body, jsonHeaders()), Map.class);
            Map<?, ?> data = resp.getBody();
            if (data == null || data.get("access_token") == null) {
                throw new IllegalStateException("获取 App Token 失败：" + resp.getStatusCode());
            }
            appToken = String.valueOf(data.get("access_token"));
            long ttlSeconds = Long.parseLong(String.valueOf(data.get("expires_in")));
            appTokenExpireAt = System.currentTimeMillis() + ttlSeconds * 1000L;
            return appToken;
        }
    }

    /** 为指定用户签发 User Token（inherit 模式） */
    public String userToken(String userId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("grant_type", "inherit");
        body.put("username", userId);
        body.put("autoCreateUser", false);
        body.put("ttl", 86400); // 普通集群为秒；VIP 5 集群需按毫秒传入

        ResponseEntity<Map> resp = rest.postForEntity(
                url("/token"), new HttpEntity<>(body, bearer(appToken())), Map.class);
        Map<?, ?> data = resp.getBody();
        if (data == null || data.get("access_token") == null) {
            throw new IllegalStateException("签发 User Token 失败：" + resp.getStatusCode());
        }
        return String.valueOf(data.get("access_token"));
    }

    private String url(String path) {
        return props.getRestHost() + "/" + props.getOrgName() + "/" + props.getAppName() + path;
    }

    private HttpHeaders jsonHeaders() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    private HttpHeaders bearer(String token) {
        HttpHeaders h = jsonHeaders();
        h.setBearerAuth(token);
        return h;
    }
}
```

**边界**：上面这段是可直接运行的骨架，只有 `EasemobProperties` 需要你按控制台值填。**Client Secret 不进客户端、不进 Git、不进日志**。

**顺带把展示名写上**：坐席和机器人需要昵称头像，否则访客端只看到一个 ID。用设置用户属性接口，键名固定为 `nickname` 与 `avatarurl`，才能被客户端读取到：

```bash
curl -X PUT 'https://{host}/{org_name}/{app_name}/metadata/user/a_1001' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -H 'Authorization: Bearer <AppToken>' \
  -d 'nickname=%E5%AE%9F%E8%B7%AF%E5%AE%9E&avatarurl=https%3A%2F%2Fcdn.example.com%2Fa1001.png'
```

单个用户的属性总长不超过 2 KB。

:::tip
来源：[环信官方文档站的使用环信 User Token 鉴权文档](/document/server-side/easemob_user_token.html) 的 [“请求 body 参数”](/document/server-side/easemob_user_token.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/easemob_user_token.html#响应-body-字段) 两节。
来源：[环信官方文档站的服务端设置用户属性文档](/document/server-side/user_attribute_set.html) 的 [“请求 body”](/document/server-side/user_attribute_set.html#请求-body) 和 [“调用频率上限”](/document/server-side/user_attribute_set.html#调用频率上限) 两节。
:::

### 会话即群组

一个会话一个私有群。**群不是“聊天室”也不是“单聊”**，选群的理由只有一个：人工接管时要把坐席拉进来，而单聊无法中途加人。

**群参数怎么定**（判断项逐个对应到接口字段）：

| 字段 | 建议值 | 为什么 |
| --- | --- | --- |
| `public` | `false` | 私有群不可被搜索，避免陌生人撞进会话；此字段必填 |
| `owner` | AI 机器人账号 | 群主恒为机器人，转人工不需要转让群主 |
| `members` | 只有访客 | 坐席后续按需拉入，不预先占位 |
| `maxusers` | 20 | 一客一群，人数不会多；默认值 200 也可用 |
| `allowinvites` | `true` | 私有群下允许成员拉人，便于坐席带助手进群 |
| `invite_need_confirm` | `false` | 官方默认 `true`；本方案关闭二次确认，避免接管被卡住 |
| `custom` | `{"scene":"cs","sessionId":"..."}` | 群上带业务标记，回调里能反查会话；不超过 8 KB |

群名用 `cs-{sessionId}` 而不是访客昵称：群名会出现在成员的多端列表与日志里，**不要把 PII 写进群名**。

```java
@Service
public class SessionGroupService {

    private final RestTemplate rest;
    private final EasemobAuthService auth;
    private final EasemobProperties props;

    /** 建群：返回 groupId。失败按 5xx / 网络异常重试，400 类错误不要重试 */
    public String createSessionGroup(String sessionId, String visitorId, String botId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("groupname", "cs-" + sessionId);
        body.put("description", "customer service session");
        body.put("public", false);
        body.put("owner", botId);
        body.put("members", List.of(visitorId));
        body.put("maxusers", 20);
        body.put("allowinvites", true);
        body.put("invite_need_confirm", false);
        body.put("custom", "{\"scene\":\"cs\",\"sessionId\":\"" + sessionId + "\"}");

        ResponseEntity<Map> resp = rest.postForEntity(
                props.getRestHost() + "/" + props.getOrgName() + "/" + props.getAppName() + "/chatgroups",
                new HttpEntity<>(body, bearer(auth.appToken())), Map.class);

        Map<?, ?> data = resp.getBody();
        Map<?, ?> result = (Map<?, ?>) (data == null ? null : data.get("data"));
        if (result == null || result.get("groupid") == null) {
            throw new IllegalStateException("建群失败：" + resp.getStatusCode());
        }
        return String.valueOf(result.get("groupid"));
    }
}
```

**幂等**：`sessionId` 是唯一键。同一访客重复点击“在线咨询”时，先查会话表，已存在未结束的会话就直接返回原 `groupId`，不要新建。否则一个访客会拥有多个群，坐席看到的会话列表会重复。

:::tip
来源：[环信官方文档站的服务端创建群组文档](/document/server-side/group_create.html) 的 [“请求 body 参数”](/document/server-side/group_create.html#请求-body-参数) 和 [“功能说明”](/document/server-side/group_create.html#功能说明) 两节。
:::

### AI 优先接待

AI 之所以能“自动答”，靠的不是轮询，而是 **发送后回调**：消息进群成功后，环信服务器立刻 POST 到你的中台。中台判断这条消息该不该由 AI 处理，再决定调不调 AI。

**回调的三件事，顺序不能反**：

1. **验签**：`security = MD5(callId + Secret + timestamp)`，小写十六进制。
2. **幂等**：以 `msg_id` 为键去重。回调失败会重试一次，重试也失败就丢弃——**重试与丢弃都会让你看到“同一条消息两次”，或者“根本没收到”**。
3. **快返回**：先落库、入队，立刻回 200。业务处理放异步。响应体不要超过 1,000 字符；持续超长会在 30 秒内累计达到 90 次，同样可能触发回调规则封禁。

```java
@RestController
@RequestMapping("/api/easemob/callback")
public class MessageCallbackController {

    private final CallbackVerifier verifier;
    private final MessageDedup dedup;          // Redis + DB 唯一索引
    private final SessionStateStore stateStore; // 会话状态 + 群号映射
    private final AiDispatchQueue dispatchQueue;

    /** 环信只认 HTTP 200；返回体保持极简 */
    @PostMapping("/message")
    public Map<String, Object> onMessage(@RequestBody CallbackPayload p) {
        if (!verifier.verify(p.callId(), p.timestamp(), p.security())) {
            return Map.of("ret", 1);           // 验签失败也不抛异常，避免重试风暴
        }
        if (!"chat".equals(p.eventType()) && !"chat_offline".equals(p.eventType())) {
            return Map.of("ret", 0);
        }
        if (!"groupchat".equals(p.chatType()) || !stateStore.isCsGroup(p.groupId())) {
            return Map.of("ret", 0);           // 非本方案的群，直接忽略
        }
        if (!dedup.firstTime(p.msgId())) {
            return Map.of("ret", 0);           // 已处理过，直接放过
        }
        dispatchQueue.submit(new InboundMessage(p.groupId(), p.from(), p.msgId(), extractText(p)));
        return Map.of("ret", 0);
    }

    /** 回调 payload 为 { ext, bodies: [...] }；文本取 bodies 中的 msg */
    private String extractText(CallbackPayload p) {
        Map<?, ?> payload = p.payload();
        Object bodies = payload.get("bodies");
        if (!(bodies instanceof List<?> list)) {
            return "";
        }
        for (Object item : list) {
            if (!(item instanceof Map<?, ?> body) || !"txt".equals(body.get("type"))) {
                continue;
            }
            Object msg = body.get("msg");
            return msg == null ? "" : String.valueOf(msg);
        }
        return "";
    }
}
```

回调 `payload` 的结构是 `{ ext, bodies: [...] }`（见官方“消息发送回调事件”的 `payload` 示例），文本消息取 `bodies` 中 `type` 为 `txt` 的那一项的 `msg`；非文本（图片、语音）取空串并走另一条处理分支，不要试图统一转字符串。**注意这几个外层字段是 snake_case**：`chat_type`、`group_id`、`msg_id`；而 `callId`、`eventType`、`securityVersion`、`security` 是 camelCase。Java DTO 需用 `@JsonProperty` 逐个映射，否则 `p.chatType()`、`p.groupId()`、`p.msgId()` 取到的都是 `null`。

:::tip
来源：[环信官方文档站的发送后回调文档](/document/server-side/callback_postsending.html) 的 [“回调示例 · 回调请求”](/document/server-side/callback_postsending.html#回调请求) 和 [“回调响应”](/document/server-side/callback_postsending.html#回调响应) 两节。
来源：[环信官方文档站的消息发送回调事件文档](/document/server-side/callback_message_send.html) 的 [“公共参数”](/document/server-side/callback_message_send.html#公共参数) 和 [“发送单聊消息 · 文本和透传消息”](/document/server-side/callback_message_send.html#文本和透传消息) 两节。
:::

**双通道的必要性**：回调 99.95% 在 30 秒内送达，但极端情况下会重试后丢弃。Demo 因此保留第二条通道——**客户端发送成功后调中台的落库接口**（接口形态以仓库代码为准），服务端以同一个 `msg_id` 做幂等。回调先到就用回调，落库接口先到就用它，两边都到只有一条生效。这条通道还能让 AI 的首响从“等回调”变成“等前端”，把首响预算压到 3 秒内（建议值，按压测调整）。

**AI 网关：多家厂家，主备切换**。不要在业务代码里写 `if (vendor == "A")`，把厂家做成 SPI：

```java
public interface AiVendor {
    String id();
    int weight();                 // 越小越优先
    boolean healthy();
    AiAnswer ask(AiRequest request) throws AiTimeoutException;
}

@Service
public class AiGateway {

    private final List<AiVendor> vendors;   // 按 weight 升序注入

    public AiAnswer reply(AiRequest request) {
        RuntimeException last = null;
        for (AiVendor v : vendors) {
            if (!v.healthy()) continue;     // 熔断中的厂家直接跳过
            try {
                return v.ask(request);
            } catch (AiTimeoutException e) {
                last = e;                   // 超时立刻切下一家，不要重试同一家
            } catch (RuntimeException e) {
                last = e;
            }
        }
        throw new NoAvailableVendorException("所有 AI 厂家不可用", last);
    }
}
```

**主备不是“配两个 Key”**，而是三件事：权重排序、健康探测、超时即切。控制台里每个厂家配 Key、模型、权重，并提供连通性测试——测试按钮要真的打一次最小请求，只校验 Key 格式等于没测。

:::tip
**边界**：`AiVendor` 的 HTTP 调用按各厂家文档的 OpenAI 兼容协议实现（`POST {baseUrl}/chat/completions`，请求体含 `model` 与 `messages`）。端点、模型名、参数以厂家文档与控制台配置为准，本文不写死。Demo 已对接阿里云百炼，并提供 Dify 适配。
:::

**上下文怎么拼**：只带最近 6 轮对话（按一问一答约 12 条）+ 系统提示词 + 当前会话摘要，不要把整段历史塞进提示词。一次追问的调用链是：

1. 访客经 SDK 发消息 → 环信服务端触发“发送后回调”→ 你的回调 URL；
2. 中台验签、按 `msg_id` 幂等、确认会话仍处于 `AI_SERVING`，并把这条消息写入会话消息表；
3. 按群号取最近 6 轮消息，和系统提示词、会话摘要一起拼成 AI 请求的 `messages` 数组，调用 AI 厂家的 `POST {baseUrl}/chat/completions`——这一步走业务侧 HTTPS，不经过环信；
4. AI 返回后，中台用 App Token 调 `POST /{org}/{app}/messages/chatgroups`，把答案作为一条群消息发出；
5. 把答案写入消息表并更新会话摘要，供下一轮使用。

**两个上限别混**：上下文长度受 AI 模型上下文窗口（token）约束，按厂家文档控制；5 KB / 14007 是 **单条 IM 消息体** 的上限，只约束第 4 步发出的答案——答案超长要分段发送，不是靠少带上下文解决。**token 预算怎么做**：调 AI 前用 tokenizer 估算“系统提示词 + 摘要 + 6 轮”的 token 数，控制在模型窗口的 70% 以内（留出输出空间）；超出就从最早一轮开始丢，厂家返回上下文超长错误时截断后重试一次，不要原样重试。

**首响预算**（建议值，按压测调整）：AI 首包 8 秒、总超时 20 秒；超时即按 [平滑转人工](#平滑转人工) 的失败计数逻辑处理，不要无限等待。

**什么时候不该调 AI**（判断放在回调入口，省一次调用）：

| 条件 | 处理 |
| --- | --- |
| 会话状态不是 `AI_SERVING` | 直接丢弃，不调 AI |
| 发送方是坐席或机器人 | 直接丢弃，避免自问自答 |
| 消息类型不是文本 | 走图片/语音专用分支（语音可先转文字，见 [语音转文字](#语音转文字)） |
| 同一 `msg_id` 已处理 | 丢弃 |
| 访客 60 秒内发了 5 条以上 | 合并为一次请求，避免 AI 连发 5 条 |

### 平滑转人工

转人工不是一个按钮，是 **四个触发条件 + 一套分配 + 一次状态冻结**。少做任何一环，都会出现“转过去了但没人接”或“接了但 AI 还在说”。

**触发条件**（任一命中即转）：

| 触发 | 判定方式 | 建议阈值 |
| --- | --- | --- |
| 访客主动要求 | 按钮，或文本命中转人工词表（“转人工”“人工客服”“找真人”） | 词表可在控制台维护 |
| AI 连续答不上 | 连续低置信回答或兜底话术 | 连续 2 次 |
| AI 服务异常 | 网关全厂家失败 / 超时 | 1 次 |
| 访客情绪或敏感词 | 命中审核规则、出现投诉词 | 命中即转 |

**分配策略** 三选一，按技能组配置，不要全局只留一种：

| 策略 | 实现要点 | 适用 |
| --- | --- | --- |
| 平均分配 | 在线坐席按当前负载排序，取负载最小者，同分按接待时间最早 | 通用售后 |
| 熟客优先 | Redis 记 `访客 → 上次坐席`，该坐席在线且未满负荷则优先 | 客单价高、需连续跟进 |
| 指定坐席 | 访客指定工号，或按技能组指定 | VIP、专属顾问 |

```java
@Service
public class AgentAssignService {

    private final AgentPresenceRepository presence;  // 在线状态 + 当前会话数
    private final StringRedisTemplate redis;
    private final int maxConcurrent;                 // 单坐席并发上限，建议 5

    public Optional<String> assign(String visitorId, String skillGroup, Strategy strategy) {
        return switch (strategy) {
            case STICKY -> sticky(visitorId, skillGroup);
            case DESIGNATED -> designated(visitorId, skillGroup);
            case ROUND_ROBIN -> leastLoaded(skillGroup);
        };
    }

    /** 熟客优先：命中上次坐席，且在线、未满负荷、技能组匹配 */
    private Optional<String> sticky(String visitorId, String skillGroup) {
        String last = redis.opsForValue().get("cs:visitor:agent:" + visitorId);
        if (last == null) return leastLoaded(skillGroup);
        return presence.isAvailable(last, skillGroup, maxConcurrent)
                ? Optional.of(last) : leastLoaded(skillGroup);
    }

    /** 平均分配：取活跃会话数最少的在线坐席 */
    private Optional<String> leastLoaded(String skillGroup) {
        return presence.onlineAgents(skillGroup).stream()
                .filter(a -> a.activeSessions() < maxConcurrent)
                .min(Comparator.comparingInt(AgentInfo::activeSessions)
                        .thenComparing(AgentInfo::lastAssignedAt))
                .map(AgentInfo::agentId);
    }
}
```

**坐席入群** 用批量加成员接口，一次最多 100 个用户。返回 403 `forbidden_op` 的条件是“**本次提交的用户全部已在群**”；若只有部分已在群，接口会添加其余用户并在 `data.newmembers` 中返回，不报错。因此“已在群”的 403 不要当失败重试。`need_notify` 默认 `true`；本方案会由机器人另发“坐席已接入”文本，所以拉人时显式传 `false`，避免同一动作出现两条提示：

```java
public void pullAgentIntoGroup(String groupId, String agentId) {
    Map<String, Object> body = Map.of("usernames", List.of(agentId));
    // 由机器人发“坐席已接入”，关闭 IM 系统通知
    rest.postForEntity(
        props.getRestHost() + "/" + props.getOrgName() + "/" + props.getAppName()
            + "/chatgroups/" + groupId + "/users?need_notify=false",
        new HttpEntity<>(body, bearer(auth.appToken())), Map.class);
}
```

**状态冻结**：转人工成功的同一事务里，把会话状态从 `AI_SERVING` 改为 `HUMAN_SERVING`；AI 每次发送前都查这个状态。

**排队**：没有可用坐席时进 Redis 队列，每 30 秒推一次位次（用机器人账号发一条文本，例如“当前排在第 3 位，预计等待 2 分钟”）。排队超过 3 分钟仍无坐席，转留言工单并发起离线推送，别让访客干等。

**坐席侧必须有的三件小事**：会话列表按“排队中优先、等待时长倒序”；每人同时接待上限；离开工位自动置为不可分配（否则分配会把会话派给一个不在的人）。

:::tip
来源：[环信官方文档站的服务端批量添加群组成员文档](/document/server-side/group_members_add_batch.html) 的 [“请求 body 参数”](/document/server-side/group_members_add_batch.html#请求-body-参数) 和 [“错误码”](/document/server-side/group_members_add_batch.html#错误码) 两节。
:::

### 会话收尾与满意度

结束顺序只有一种正确写法：**先收评价，再解散群**。反了就没有地方收评价——群解散后不能往这个群发消息。

| 步骤 | 动作 | 谁做 |
| --- | --- | --- |
| 1 | 坐席点“结束会话”或访客主动结束 | 客户端 |
| 2 | 状态置 `CLOSED`，记录结束原因 | 中台 |
| 3 | 用机器人账号发一条满意度文本 + 打开评价页 | 中台 |
| 4 | 访客提交评分（HTTP，不走 IM） | 访客端 |
| 5 | 解散群 | 中台 |
| 6 | 归档消息、更新坐席负载、写质检抽样 | 中台定时任务 |

```java
public void closeSession(String sessionId, CloseReason reason) {
    Session s = sessionRepo.require(sessionId);
    stateStore.transit(sessionId, s.state(), CsState.CLOSED, reason); // 非法流转直接抛错

    // 1. 先发评价提示（机器人发文本），再给自己留 30 秒窗口
    messageService.sendText(s.botId(), s.groupId(),
            "本次服务已结束，请为坐席评分（1-5 分），感谢反馈。");

    // 2. 延迟解散：给评价留时间窗，定时任务兜底
    dissolveScheduler.schedule(s.groupId(), Duration.ofSeconds(30));
}
```

评价本身不要塞进 IM 群：评分是结构化数据，走中台 HTTP 接口，弱网下可重试，也不会因为群解散而丢失。

**解散后消息还在吗**：在。群组解散后服务端群信息与群会话不存在，但 **群消息仍然存在**（受消息存储时间影响），客户端仍可拉取该群的漫游消息。这正好满足审计与质检——但别把它当成永久存档，存储时长以控制台配置为准。

:::tip
来源：[环信官方文档站的服务端解散群组文档](/document/server-side/group_delete.html) 的 [“功能说明”](/document/server-side/group_delete.html#功能说明) 和 [“请求 URL”](/document/server-side/group_delete.html#请求-url) 两节。
来源：[环信官方文档站的产品相关限制文档](/product/limitation.html) 的 [“消息存储”](/product/limitation.html#消息存储) 一节。
:::

### 状态与异常

状态机只允许下面 5 条正常流转边，另加 1 条“群被外部解散”的兜底边；其余一律拒绝。**拒绝不是抛 500，而是记录一条非法流转日志并保持原状态** ——线上多实例竞争时，日志比异常有用。

![img](/images/solution/customer_service_solution/status_exception.png)

| 当前状态 | 事件 | 目标状态 | 谁触发 | 副作用 |
| --- | --- | --- | --- | --- |
| `AI_SERVING` | 命中转人工条件 | `QUEUING` | 中台 | 入队、AI 停答、推送排队提示 |
| `QUEUING` | 分配到坐席 | `HUMAN_SERVING` | 中台 | 拉坐席入群、写归属、发接入提示 |
| `QUEUING` | 排队超时 | `CLOSED` | 定时任务 | 转留言工单、离线推送 |
| `HUMAN_SERVING` | 坐席/访客结束 | `CLOSED` | 客户端 | 收评价、延迟解散群 |
| `AI_SERVING` | 访客主动结束 | `CLOSED` | 客户端 | 收评价、解散群 |
| 任意 | 群被解散（外部） | `CLOSED` | 回调/巡检 | 清理状态、保留落库记录 |

**结束原因枚举**（写库、做看板、做质检抽样都用这一套，不要各处自定义）：

| 枚举值 | 含义 | 典型触发 |
| --- | --- | --- |
| `VISITOR_CLOSED` | 访客主动结束 | 点了“结束会话” |
| `AGENT_CLOSED` | 坐席结单 | 问题解决，坐席点结束 |
| `AI_TIMEOUT_CLOSED` | AI 超时未答自动结束 | 20 秒无响应且转接失败 |
| `QUEUE_TIMEOUT_CLOSED` | 排队超时转留言 | 3 分钟无坐席 |
| `SYSTEM_DISSOLVED` | 群被外部解散 | 巡检发现群不存在 |
| `RISK_INTERCEPTED` | 风控命中强制结束 | 严重违规内容 |

**重试与超时**，一张表说清，别在代码里各写各的：

| 动作 | 重试策略 | 超时 | 兜底 |
| --- | --- | --- | --- |
| 建群 | 网络异常/5xx 重试 2 次，指数退避 | 3 秒 | 返回“稍后再试”，不建半成品会话 |
| 发群消息 | 不自动重试（重复发送比漏发更糟） | 5 秒 | 记录失败，由坐席手动重发 |
| 调 AI | **不重试同一厂家**，直接切下一家 | 首包 8 秒 | 全失败转人工 |
| 回调处理 | 环信侧自动重试 1 次 | 需在 30 秒内返回 | 业务异步处理，失败进重试队列 |
| 加坐席入群 | 403（已在群）视为成功；5xx 重试 1 次 | 3 秒 | 分配回滚，重新选人 |
| 解散群 | 404（群不存在）视为成功 | 3 秒 | 巡检任务清理状态 |

### 消息与会话呈现

**只用三种消息类型**：文本、图片、语音。会话提示（排队位次、坐席接入、结束通知）全部用 **文本**，由机器人账号发出。

不用自定义消息承载状态：每个端都要单独实现渲染，漏一端就丢提示；文本消息任何版本 SDK 都能显示。要卡片化再单独排期，首版不做。

| 内容 | 消息类型 | 发送方 | 客户端处理 |
| --- | --- | --- | --- |
| 访客提问 / 坐席回复 | 文本 `txt` | 访客 / 坐席 | 直接渲染 |
| 订单截图、证件 | 图片 `img` | 访客 | 点击查看大图 |
| 语音留言 | 语音 `audio` | 访客 | 播放；可选转文字（[语音转文字](#语音转文字)） |
| 排队/接入/结束提示 | 文本 `txt` | 机器人 | 按前缀识别为系统提示，居中弱化显示 |
| 会话结束（兜底） | 群事件 `destroy` | 环信 | 关闭窗口，提示“会话已结束” |

**Web 端**：接收三类消息 + 监听群解散。

```javascript
conn.addEventHandler("cs", {
  onTextMessage: (m) => renderText(m),
  onImageMessage: (m) => renderImage(m.url, m.thumb),
  onAudioMessage: (m) => renderAudio(m.url, m.length),
  onGroupEvent: (e) => {
    if (e.operation === "destroy") closeWindow("会话已结束");
  },
});
```

**Flutter 端**：登录、监听、发文本、发图片、发语音。

```dart
// 登录（token 由服务端下发）
await ChatClient.getInstance.loginWithToken(userId, token);

// 监听消息
ChatClient.getInstance.chatManager.addEventHandler(
  'cs',
  ChatEventHandler(onMessagesReceived: (List<ChatMessage> messages) {
    for (final m in messages) { render(m); }
  }),
);

// 群解散兜底：群主解散后，所有群成员收到该事件
ChatClient.getInstance.groupManager.addEventHandler(
  'cs-group',
  ChatGroupEventHandler(
    onGroupDestroyed: (groupId, groupName) => closeWindow("会话已结束"),
  ),
);

// 文本：群聊必须显式 chatType
final txt = ChatMessage.createTxtSendMessage(
  targetId: groupId, content: text, chatType: ChatType.GroupChat,
);

// 图片：filePath 必须是原生层可访问的路径
final img = ChatMessage.createImageSendMessage(
  targetId: groupId, filePath: path, sendOriginalImage: false,
  chatType: ChatType.GroupChat,
);

// 语音：duration 单位为秒；群聊同样必须显式 chatType
final voice = ChatMessage.createVoiceSendMessage(
  targetId: groupId, filePath: path, duration: seconds,
  chatType: ChatType.GroupChat,
);

await ChatClient.getInstance.chatManager.sendMessage(txt);
```

上线前测一次 **冷启动后直接进群**：漏了登录，界面会一直是空的。

:::tip
来源：[环信官方文档站的 Web SDK 的接收消息文档](/v4/web/message_receive.html) 的 [“接收文本消息”](/v4/web/message_receive.html#接收文本消息) 和 [“接收附件消息”](/v4/web/message_receive.html#接收附件消息) 两节。
来源：[环信官方文档站的 Web SDK 的创建和管理群组及监听群组事件文档](/v4/web/group_manage.html) 的 [“监听群组事件”](/v4/web/group_manage.html#监听群组事件) 一节。
来源：[环信官方文档站的 FLutter 端的发送消息文档](/v4/flutter/message_send.html) 的 [“发送文本消息”](/v4/flutter/message_send.html#发送文本消息)、[“发送图片消息”](/v4/flutter/message_send.html#发送图片消息) 和 [“发送语音消息”](/v4/flutter/message_send.html#发送语音消息) 三节。
来源：[环信官方文档站的 FLutter 端的发送消息文档](/document/flutter/message_send.html) 的 [“发送语音消息”](/document/flutter/message_send.html#发送语音消息) 一节（关键参数：`chatType` 默认单聊，群聊需显式传 `ChatType.GroupChat`）。
来源：[环信官方文档站的 FLutter 端初始化文档](/v4/flutter/initialization.html) 的 [“初始化后设置监听”](/v4/flutter/initialization.html#初始化后设置监听) 一节。
来源：[环信官方文档站的 FLutter 端登录文档](/v4/flutter/login.html) 的 [“主动登录”](/v4/flutter/login.html#主动登录) 一节。
来源：[环信官方文档站的 FLutter 端创建和管理群组及监听群组事件文档](/v4/flutter/group_manage.html) 的 [“监听群组事件”](/v4/flutter/group_manage.html#监听群组事件) 一节（相关事件：`onGroupDestroyed`）。
:::

### 推送与离线触达

Web 端不需要推送：页面开着就有长连接，关了就靠下次进页面补拉。**App 端必须做**，否则访客切到后台就收不到坐席回复。

| 场景 | 是否需要推送 | 做法 |
| --- | --- | --- |
| 访客在 App 内前台 | 不需要 | 长连接直接收 |
| 访客在 App 后台 | 需要 | IM 离线推送：厂商平台申请证书 → 控制台上传 → 集成厂商推送 SDK / APNs |
| 访客已杀进程 | 需要 | 同上，且受厂商通道策略限制 |
| 坐席工作台 | 不需要 | Web，靠页面内提示音 + 未读角标 |

**离线推送是 IM 自带能力，不是增值服务“即时推送”。** 访客离线时，环信按已上传的厂商证书把新消息推到设备，要做的只有三步：① 各厂商开发者平台申请推送证书；② 环信控制台 **消息推送 → 证书管理** 上传；③ 按官方《Android 推送集成》《iOS 推送集成》集成厂商通道并绑定设备 Token。不需要额外订阅。

**一个容易踩的坑**：群组总人数超过 3000 时默认不再支持离线推送。一客一群的场景里人数远达不到，但如果把方案改成“多客一群”，这一点会直接让推送失效。

:::tip
来源：[环信官方文档站的离线推送概述文档](/document/android/push/push_overview.html) 的 [“前提条件 · 厂商推送与控制台配置”](/document/android/push/push_overview.html#厂商推送与控制台配置) 一节。
来源：[环信官方文档站的离线推送概述文档](/document/ios/push/push_overview.html) 的 [“前提条件”](/document/ios/push/push_overview.html#前提条件) 一节。
来源：[环信官方文档站的产品相关限制文档](/product/limitation.html) 的 [“群组”](/product/limitation.html#群组) 和 [“群组/群成员数量”](/product/limitation.html#群组-群成员数量) 两节。
:::

### 服务端 REST 速查

中台真正会调的就这 7 个，其余接口在首版不要接；含用户属性设置的完整清单见 [API 速查（按端分组）](#api-速查-按端分组)：

| 用途 | 方法与路径 | 频率上限 | 关键参数 | 接口文档 |
| --- | --- | --- | --- | --- |
| 换 App Token | `POST /{org}/{app}/token` | 300 次/秒/App Key | `grant_type=client_credentials` | [App Token](/document/server-side/easemob_app_token.html) |
| 换 User Token | `POST /{org}/{app}/token` | 同上（同一接口） | `grant_type=inherit`、`username`、`autoCreateUser` | [User Token](/document/server-side/easemob_user_token.html) |
| 授权注册 | `POST /{org}/{app}/users` | 与其他账号类接口合计 100 次/秒 | 数组体：`username`、`password` | [授权注册](/document/server-side/account_register_authorized_single.html) |
| 建会话群 | `POST /{org}/{app}/chatgroups` | 100 次/秒 | `public`（必填）、`owner`、`members` | [创建群组](/document/server-side/group_create.html) |
| 拉坐席入群 | `POST /{org}/{app}/chatgroups/{group_id}/users` | 100 次/秒 | `usernames`，单次 ≤100 | [批量添加群成员](/document/server-side/group_members_add_batch.html) |
| 发群消息 | `POST /{org}/{app}/messages/chatgroups` | 20 次/秒 + 20 条/秒 + 3 群/次 | `from`、`to`、`type`、`body` | [发送群聊消息](/document/server-side/message_group.html) |
| 解散群 | `DELETE /{org}/{app}/chatgroups/{group_id}` | 100 次/秒 | `group_id` | [解散群组](/document/server-side/group_delete.html) |

请求体上限 5 KB（含扩展字段）。发图片/语音消息前必须先上传文件，不能直接用业务侧的原始地址——这一点在服务端发消息时最常被忽略。

两个容易忽略的行为：REST 发出的消息默认不写入会话列表，坐席工作台依赖会话列表时需在控制台开通“REST 发消息写会话列表”；该接口也不校验 `from` 与群组 ID 是否存在，传错不会报错，调用前需自行校验。

:::tip
来源：[环信官方文档站的使用环信 App Token 鉴权文档](/document/server-side/easemob_app_token.html) 的 [“调用频率上限”](/document/server-side/easemob_app_token.html#调用频率上限) 一节。
来源：[环信官方文档站的发送群聊消息 REST API 文档](/document/server-side/message_group.html) 的 [“限制与校验”](/document/server-side/message_group.html#限制与校验)、[“发送行为与相关说明”](/document/server-side/message_group.html#发送行为与相关说明) 和 [“调用频率上限”](/document/server-side/message_group.html#调用频率上限) 三节。
来源：[环信官方文档站的会话/群组/聊天室的控制台文档](/product/console/basic_conversation_group_chatroom.html) 的 [“REST 发消息写会话列表”](/product/console/basic_conversation_group_chatroom.html#rest-发消息写会话列表) 一节。
来源：[环信官方文档站的解散群组 REST API 文档](/document/server-side/group_delete.html) 的 [“调用频率上限”](/document/server-side/group_delete.html#调用频率上限) 一节。
:::

### 质量与弱网

客服场景的弱网表现，用户只用一句话评价：“有没有人理我”。

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 消息显示“发送中”很久 | 上行弱网，SDK 在重连 | 顶部显示“网络不稳定”，不要弹错误框 |
| 断线后消息缺失 | 本地库与服务端未对齐 | SDK 重连后会自动同步离线消息；首版不要自己写补拉逻辑 |
| 重连后重复消息 | 回调重试 + 多端登录 | 用 `msg_id` 做客户端去重，列表按 ID 排重 |
| 坐席端延迟大 | 坐席多设备登录被互踢 | 工作台固定单设备，禁止手机端同账号登录 |
| AI 首答慢 | 回调延迟或 AI 排队 | 双通道（[AI 优先接待](#ai-优先接待)）+ 网关超时 8 秒切备 |

**弱网自测**：用系统级网络限速（3G / 丢包 20%）跑一遍 4 个动作——登录、发文本、发图片、断网 30 秒后恢复。恢复后能收到断网期间坐席发的消息，就算过关。

### 上线检查清单

- Client Secret 只在服务端，客户端包体与前端代码里 grep 不到
- 回调地址公网可达，且返回 200、响应体 < 1,000 字符
- 回调验签已用真实 secret 跑通一次（不是“先跳过验签”）
- 幂等键是 `msg_id`，Redis 与 DB 唯一索引两层都建了
- 会话状态存在服务端，AI 发送前会查状态
- 转人工后 AI 的发送路径已被拦截（造一次假转接验证）
- 排队位次每 30 秒更新一次，超时转留言
- 结束顺序是“先评价后解散”，不是反过来
- 群名与群描述里没有手机号、订单号等 PII
- 坐席并发上限已配，满负荷时不会再被分配
- App 端离线推送已验证（后台、杀进程两种状态各测一次）
- 日志里不含 App Token、User Token、Client Secret

## 开通即用

这章解决“哪些能力主要靠控制台配置”。四项均为增值服务，开通方式与额度以控制台/商务确认为准；均为按需调用，不写核心业务逻辑。**按需接，不要一次全开**。

### 共性表

| 能力 | 开通位置 | 要写几行代码 | 触发位置 | 是否必做 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台 → 增值服务 → 内容审核 | 0 行 | 消息发送时自动生效 | 金融、教育类建议开 |
| 消息翻译 | 控制台 → 增值服务 → 消息翻译 | 每端 1 处调用 | 收到消息后按需翻译 | 跨语言客服才开 |
| 语音转文字 | 联系环信商务开通 | Web 约 3 行 | 访客发语音后 | 有语音留言才开 |
| 即时推送 | 控制台 → 增值功能 → 消息推送 → 即时推送 | 调推送 REST 接口或控制台建任务 | 工单、排队等 IM 外通知 | 按需；不是 [推送与离线触达](#推送与离线触达) 的 IM 离线推送 |

四个能力都不会改变你的会话状态机。**开通前先确认它对消息体的影响**（例如审核会替换消息内容），否则坐席看到的和访客发的会不一致。

### 内容审核

客服对话是最容易出合规问题的地方：辱骂、广告、涉政、色情。审核的价值不是“拦住”，而是 **留下一条可查的记录**。

**开通**：控制台 **应用管理 → 应用列表 → 管理 → 增值服务 → 内容审核**，在“内容审核”页签按需勾选文本审核、图片审核、音频审核、视频审核、消息举报后开通。

**配置**：开通后在 **增值服务 → 内容审核 → 文本审核**（图片、音视频类似）的“规则配置”页创建规则，选择会话类型并设置 **消息处理** 策略——**通过**、**拦截**、**替换为 `***`**，同时决定拦截后发送方是否收到报错（报错时上报 508）。建议首版用“替换”不用“拦截”：客服场景里直接吞掉访客消息，会被理解成“客服不理我”。注意：语义识别出的违规无法定位敏感词，此时“替换”会按拦截处理。

**验证**：发一条命中词表的文本，确认接收侧看到的是原文还是替换后内容；发送方是否收到 508 取决于“消息拦截后客户端是否报错”的设置。替换内容默认只下发接收方；发送方也要同步看到替换内容，需联系环信商务开通权限，并在初始化 SDK 时设置 `useReplacedMessageContents: true`。

**拦截不进回调**：被拦截的消息不投递，发送后回调与 AI 都拿不到，会话不留痕；合规留痕场景必须用“替换”。

**一个边界**：审核只读取消息内容字段——文本看 `msg`，图片、语音、视频看 `url`；业务信息放 `ext` 不参与审核。因此不要把订单号、手机号塞进正文——既提高误判率，也会被替换掉。

:::tip
来源：[环信官方文档站的开通内容审核服务文档](/value-added/moderation/moderation_enable.html) 的 [“开通流程”](/value-added/moderation/moderation_enable.html#开通流程) 一节。
来源：[环信官方文档站的配置审核规则文档](/value-added/moderation/moderation_rule_config.html) 的 [“添加文本审核规则”](/value-added/moderation/moderation_rule_config.html#添加文本审核规则) 一节中的“消息处理”参数（通过/拦截/替换，拦截后是否报错）。
来源：[环信官方文档站的消息审核机制文档](/value-added/moderation/moderation_mechanism.html) 的 [“消息审核机制”](/value-added/moderation/moderation_mechanism.html#消息审核机制) 一节（文本审 `msg`，附件审 `url`）。
来源：[环信官方文档站的 Web SDK 的发送消息文档](/v4/web/message_send.html) 的 [“发送消息前的内容审核”](/v4/web/message_send.html#发送消息前的内容审核) 一节。
:::

### 消息翻译

跨境电商、海外 SaaS 客服会用上：访客说英语，坐席只看中文。

**开通**：控制台 **增值服务 → 消息翻译**，联系环信商务开通。

**两种用法**，按需选一种，别混着用：

| 方式 | 行为 | 适用 |
| --- | --- | --- |
| 按需翻译 | 收到消息后，接收方主动翻译，译文只在本端展示 | 坐席端“一键翻译”按钮 |
| 自动翻译 | 发送方设定目标语言，发送前翻好，原文与译文一起下发 | 双语客服，双方都能看到原文与译文 |

**限制**：只对普通文本消息生效，复合消息及其中的文本消息体不支持；单次请求最多 10,000 个字符；目标语言必须用服务支持的语言编码，可先调“获取翻译语言列表”确认。

**验证**：用一条中英混排文本，分别验证“按需”与“自动”两条路径的展示差异；再发一条图片消息，确认翻译入口不出现（图片不在翻译范围）。

各端的接口名与参数以《消息翻译 · Web 集成》《消息翻译 · Flutter 集成》页为准，本文不复制签名——翻译接口在 4.x 各端命名并不统一，照抄容易串端。

:::tip
来源：[环信官方文档站的消息翻译文档](/value-added/translation/message_translation_overview.html) 的 [“翻译能力”](/value-added/translation/message_translation_overview.html#翻译能力) 和 [“使用限制”](/value-added/translation/message_translation_overview.html#使用限制) 两节。
:::

### 语音转文字

访客懒得打字时发语音，坐席在忙时听不完。把语音转成文本，坐席扫一眼就能判断优先级。

**开通**：联系环信商务开通；Web SDK 需 `4.21.0` 及以上（Flutter 端为 `4.22.0` 及以上）。

**Web 端**：已发送成功的语音消息，或浏览器里的本地音频文件，都能转。

```javascript
// 语音消息转文字：传入语音消息体（type 必须为 audio，url 中要能解析出 fileId）
const res = await conn.voiceMessageToText({ type: "audio", url: audioUrl });
console.log(res.data.text);

// 本地音频文件转文字：PCM 没有文件头，必须传 audioParams
const res2 = await conn.voiceFileToText(file, {
  format: "pcm", sampleRate: 16000, bitsPerSample: 16, channels: 1,
});
```

**限制**：本地文件不超过 10 MB、时长不超过 60 秒；同一 App Key 下“语音消息转文字”与“语音文件转文字”两个接口 **合计** 每秒 50 次；语音消息支持 AMR / MP3 / WAV / M4A / AAC，不支持直接转 PCM。

**验证**：发一条 30 秒语音，确认返回 `text` 非空；再发一条 70 秒语音，确认返回超时/超限错误而不是空字符串。识别结果不会回写到原消息体，展示需要你自己用返回文本渲染。

:::tip
来源：[环信官方文档站的 Web 端的语音转文字文档](/value-added/stt/voice_to_text_web.html) 的 [“使用限制”](/value-added/stt/voice_to_text_web.html#使用限制)、[“将语音消息转换为文本”](/value-added/stt/voice_to_text_web.html#将语音消息转换为文本) 和 [“将本地语音文件转换为文本”](/value-added/stt/voice_to_text_web.html#将本地语音文件转换为文本) 三节。
来源：[环信官方文档站的 Flutter 端的语音转文字文档](/value-added/stt/voice_to_text_flutter.html) 的 [“功能说明”](/value-added/stt/voice_to_text_flutter.html#功能说明) 和 [“前提条件”](/value-added/stt/voice_to_text_flutter.html#前提条件) 两节（Flutter 端 4.22.0 起）。
:::


### 即时推送（增值服务）

用于 IM 之外的通知触达：排队超时、工单状态、服务到期等。与 [推送与离线触达](#推送与离线触达) 的 IM 离线推送不同，它不进入会话，也不能替代 IM 消息通道；首版可以不开，有站外通知场景再接。

**开通**：控制台 **应用管理 → 增值功能 → 消息推送 → 即时推送 → 立即订阅**。具体额度与计费联系商务确认。

**配置**：厂商推送证书与 IM 离线推送共用，在控制台 **证书管理** 配置；发送走即时推送的 REST 接口，支持按用户、标签或广播推送，也可以直接在控制台创建推送任务。

:::tip
来源：[环信官方文档站的开通服务文档](/value-added/push/push_activate.html) 的 [“开通服务”](/value-added/push/push_activate.html#开通服务) 一节。
来源：[环信官方文档站的即时推送服务介绍文档](/value-added/push/push_overview.html) 的 [“服务简介”](/value-added/push/push_overview.html#服务简介) 和 [“核心功能”](/value-added/push/push_overview.html#核心功能) 两节。
来源：[环信官方文档站的发送推送通知文档](/value-added/push/push_send_notification.html) 的 [“发送推送通知”](/value-added/push/push_send_notification.html#发送推送通知) 一节。
:::


## 参考

这章解决“查得到”，所有条目都能回到官方原页或 Demo 仓库。

### API 速查（按端分组）

7 个服务端接口、频率与关键参数见 [服务端 REST 速查](#服务端-rest-速查)，不重复列表。这里只补 [服务端 REST 速查](#服务端-rest-速查) 未列的“设置用户属性”：`PUT /{org}/{app}/metadata/user/{username}`（表单体），见 [官方文档](/document/server-side/user_attribute_set.html)。

**Web（环信 Web SDK 4.x）**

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

**Flutter（环信 Flutter SDK 4.x）**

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

### 结束原因与错误码

**结束原因** 见 [状态与异常](#状态与异常) 的枚举表，本节只列排障时真会遇到的错误：

| 错误 / 码 | 含义 | 客服场景里的典型原因 | 怎么处理 |
| --- | --- | --- | --- |
| 401 `unauthorized` | Token 不合法 | App Token 过期、把 User Token 当 App Token 用 | 核对 Token 类型与所属 App，重取 |
| 403 `exceed_limit` | 超限 | 群数量、成员数、用户可加入群数达上限 | 清理无用群，或调整上限 |
| 403 `forbidden_op` | 成员已在群 | 重复拉同一个坐席入群 | 视为成功，不重试 |
| 404 `resource_not_found` / `service_resource_not_found` | 资源不存在 | 群不存在返回前者，用户不存在返回后者 | 先查会话表状态 |
| 429 `resource_limited` | 用户数量超限 | 注册用户数达到当前版本上限 | 调整版本或联系商务，不要原地重试 |
| 14007 | `message is too large` | AI 回复整段作为一条消息发出，超过 5 KB | 分段发送，单条 ≤ 5 KB |
| 509 `MESSAGE_CURRENT_LIMITING` | 单用户发送频率受限 | 客诉高峰期同一账号连发 | 前端做发送节流 |
| 305 `SERVER_SERVICE_RESTRICTED` | 当前 App 或账号的 IM 服务被禁用 | App 被停用、账号被限制 | 控制台检查服务状态；账号问题走解禁或联系商务 |
| 410 `FILE_NOT_FOUND` | 语音文件不存在 | 语音转文字时 `url` 缺失 | 检查消息体 `url` |
| 407 `FILE_INVALID` | 文件 ID 无效 | `url` 里解析不出 `fileId` | 用 SDK 原始消息体，不要拼 URL |

### 配额与限制

只列可核对的技术项，全部属会变信息，上线前复核。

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

### 常见问题

**Q：AI 对同一条消息回了两次？**
A：回调重试或双通道都触发了。检查幂等是否以 `msg_id` 为键，且 Redis 与 DB 唯一索引两层都生效。只做 Redis 去重不够——Redis 重启会丢键。

**Q：转了人工，AI 还在回？**
A：AI 发送前没有查会话状态，或者状态只在某个实例的内存里。状态必须落在共享存储，发送前统一读。

**Q：访客收不到消息，但坐席端显示发送成功？**
A：先确认访客是不是该群成员，再确认访客端确实登录成功。群消息只投递给群成员，游客身份收不到。

**Q：群解散后还能查历史吗？**
A：能。群解散后服务端群信息与群会话不存在，但群消息仍然存在，客户端还能拉该群漫游消息；留存时长受消息存储时间限制，不要当永久存档。

**Q：满意度评分总是漏收？**
A：多半是先解散了群。正确顺序是“发评价提示 → 收评价 → 解散”，中间留 30 秒窗口，并用定时任务兜底。

**Q：回调日志有请求，但业务没反应？**
A：三种可能——验签失败被丢、群不属于本方案被过滤、响应体超过 1,000 字符且持续超长（30 秒内累计 90 次会触发回调规则封禁）。先看这三条。

**Q：图片消息在服务端发不出去？**
A：服务端发附件消息必须先调上传文件接口，用上传响应里的 `entities[].uuid`（文件 ID）和 `entities[].share-secret` 构造消息体：`url` 取 `uri + "/" + uuid`，`secret` 取 `share-secret`；图片消息的 `body` 用 `filename`、`secret`、`url`、`size`，直接用业务侧原始图片地址不行。

**Q：语音转文字返回空？**
A：先看时长是否超 60 秒、文件是否超 10 MB，再看格式是否在支持列表里。PCM 语音消息不支持直接转，要用本地文件接口并传 `audioParams`。

**Q：翻译没生效？**
A：复合消息及其中的文本消息体不支持翻译；另外确认目标语言编码在支持列表里。

**Q：坐席端消息延迟很大？**
A：检查是否同一坐席账号在手机和工作台同时登录。同端多设备会互踢，且切换期间消息收发会抖动。

### 官方文档链接清单

每条都可在 `skill-2026/easemob-doc-skill/references` 下检索到，命中位置一并列出，与《来源核对表》对齐。下表行号基于 `doc-index.md`（2026-11-24 快照，仓库提交 `4e25d9d`）；索引刷新后行号会变，以路径检索为准。

| 页面 | 分区 | skill 索引命中 |
| --- | --- | --- |
| [使用环信 App Token 鉴权](/document/server-side/easemob_app_token.html) | 服务端 REST | `doc-index.md:601` |
| [使用环信 User Token 鉴权](/document/server-side/easemob_user_token.html) | 服务端 REST | `doc-index.md:602` |
| [授权注册单个用户](/document/server-side/account_register_authorized_single.html) | 服务端 REST | `doc-index.md:513` |
| [设置用户属性](/document/server-side/user_attribute_set.html) | 服务端 REST | `doc-index.md:736` |
| [发送群聊消息](/document/server-side/message_group.html) | 服务端 REST | `doc-index.md:678` |
| [创建群组](/document/server-side/group_create.html) | 服务端 REST | `doc-index.md:616` |
| [批量添加群组成员](/document/server-side/group_members_add_batch.html) | 服务端 REST | `doc-index.md:635` |
| [解散群组](/document/server-side/group_delete.html) | 服务端 REST | `doc-index.md:617` |
| [发送后回调](/document/server-side/callback_postsending.html) | 服务端 REST | `doc-index.md:548` |
| [消息发送回调事件](/document/server-side/callback_message_send.html) | 服务端 REST | `doc-index.md:544` |
| [消息回调（控制台）](/product/console/basic_webhook.html) | 产品 · 控制台 | `doc-index.md:1044` |
| [会话 / 群组 / 聊天室（控制台）](/product/console/basic_conversation_group_chatroom.html) | 产品 · 控制台 | `doc-index.md:1039` |
| [Web 初始化](/v4/web/initialization.html) | V4 · Web | `doc-index.md:1848` |
| [Web 登录](/v4/web/login.html) | V4 · Web | `doc-index.md:1852` |
| [Web 发送消息](/v4/web/message_send.html) | V4 · Web | `doc-index.md:1864` |
| [Web 接收消息](/v4/web/message_receive.html) | V4 · Web | `doc-index.md:1862` |
| [Web 群组管理](/v4/web/group_manage.html) | V4 · Web | `doc-index.md:1844` |
| [产品限制（消息/群组/多设备）](/product/limitation.html) | 产品 · 限制 | `doc-index.md:959` |
| [Flutter 初始化](/v4/flutter/initialization.html) | V4 · Flutter | `doc-index.md:1556` |
| [Flutter 登录](/v4/flutter/login.html) | V4 · Flutter | `doc-index.md:1559` |
| [Flutter 发送消息](/v4/flutter/message_send.html) | V4 · Flutter | `doc-index.md:1573` |
| [Flutter 接收消息](/v4/flutter/message_receive.html) | V4 · Flutter | `doc-index.md:1570` |
| [Flutter 发送消息（语音 chatType 说明）](/document/flutter/message_send.html) | Flutter | `doc-index.md:244` |
| [Flutter 群组管理](/v4/flutter/group_manage.html) | V4 · Flutter | `doc-index.md:1552` |
| [开通内容审核](/value-added/moderation/moderation_enable.html) | 增值服务 | `doc-index.md:1903` |
| [消息审核机制](/value-added/moderation/moderation_mechanism.html) | 增值服务 | `doc-index.md:1908` |
| [配置审核规则](/value-added/moderation/moderation_rule_config.html) | 增值服务 | `doc-index.md:1913` |
| [消息翻译概述](/value-added/translation/message_translation_overview.html) | 增值服务 | `doc-index.md:1982` |
| [语音转文字（Web）](/value-added/stt/voice_to_text_web.html) | 增值服务 | `doc-index.md:1969` |
| [语音转文字（Flutter）](/value-added/stt/voice_to_text_flutter.html) | 增值服务 | `doc-index.md:1965` |
| [即时推送 开通服务](/value-added/push/push_activate.html) | 增值服务 | `doc-index.md:1923` |
| [即时推送 发送通知](/value-added/push/push_send_notification.html) | 增值服务 | `doc-index.md:1939` |

### 术语表

| 术语 | 在这份文档里的含义 |
| --- | --- |
| 会话 | 一次完整的接待过程，物理形态是一个私有群 |
| 进线 | 访客发起咨询动作 |
| 首响 | 访客发出第一条消息到收到第一句回复的时长 |
| 接管 | 人工坐席进入群并开始回复，AI 停止应答 |
| 技能组 | 决定会话分给哪一类坐席的标签 |
| 冻结 | 状态切换后禁止 AI 再发送的动作 |
| 双通道 | 回调 + 客户端落库接口两条入口，用于提升首响与容错 |
| 幂等键 | 用于去重的唯一标识，本文统一用 `msg_id` |
| 落库 | 把会话消息写入自有数据库，供审计与质检使用 |
