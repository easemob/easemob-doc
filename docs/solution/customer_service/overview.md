# AI 客服 + 人工客服概览

## 开始构建

#### 1. [实现客服消息与访客端接入](/solution/customer_service/quick_start.html)

#### 2. [接入准备](/solution/customer_service/setup_and_access.html)

#### 3. [离线触达与异常处理](/solution/customer_service/offline_and_recovery.html)

#### 4. [会话收尾与满意度](/solution/customer_service/session_lifecycle.html)

## 核心概念

### 场景定义

**AI 客服 + 人工客服**：访客从网站或 App 进入咨询，**由 AI 客服先接待**，AI 无法回答或访客要求时 **转由人工坐席接管**，会话结束后自动收尾并留存记录。业务流程为：**进线 → AI 接待 → 转人工 → 人工接管 → 结束收尾**。

本方案使用一个**群组**承载一个客服会话。访客、AI 机器人账号与坐席账号加入同一群组，通过环信 IM（Easemob IM）长连接收发消息。群组同时记录参与会话的成员。技术架构分为三层：

- **IM 底座（复用环信）**：群组、消息、发送后回调、离线推送、内容审核。不自建消息通道。
- **客服中台（自建服务端）**：账号体系、会话状态机、AI 编排网关、坐席分配与排队、消息落库与审计。
- **三端界面**：Web H5 访客端、Flutter 双端 App 访客端、坐席工作台（Web）。

本期覆盖的平台是 **Web / iOS / Android（经 Flutter）/ 服务端**。没有原生 Android、iOS 客户端方案，也没有小程序与 HarmonyOS 的现成实现；需要这些端时按同一套 SDK 语义另接，不在本文范围。

### 业务闭环

一次完整会话包含以下 8 个步骤，前 3 个步骤由服务端自动处理，无需访客操作：

1. 访客打开咨询窗口，前端向后端申请会话。
2. 服务端用 **授权注册** 保证访客账号存在（首次进线才注册）。
3. 服务端用 REST **创建私有群**，群主是 AI 机器人账号，成员是访客。
4. 服务端签发 **User Token** 给访客端，访客用 SDK 登录并进入这个群。
5. 访客发言，消息经 IM 长连接进入群；IM 触发 **发送后回调**，向客服中台发送请求。
6. 中台验签、幂等去重、按状态决定是否调 AI；AI 回复由 **机器人账号** 发回同群。
7. 命中转人工规则，中台分配坐席、把坐席拉进群、状态切到人工；AI 后续不再发言。
8. 结束会话：先下发满意度评价，收集完成后 **解散群**，全量消息已落库。

### 用户旅程与分工

以下按 8 个步骤说明各参与方的职责：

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

### 术语表

| 术语 | 在本文档中的含义 |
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

## 技术架构

**分层职责**（自上而下：界面 → 中台 → IM 底座 → 外部能力）：

四层之间仅采用以下两种连接方式：

- **IM 长连接**：客户端与环信之间，承载群消息与群事件。
- **HTTP**：客户端与客服中台之间（会话申请、Token、状态查询、满意度提交），以及环信与中台之间（发送后回调）。

中台不直接向客户端推消息，所有“系统提示”都以 **AI 机器人账号** 的身份发进群。这样访客只需要一条长连接，断线重连后的补拉也由 SDK 负责。

![img](/images/solution/customer_service_solution/architecture.png)

## 选择接入方式

本方案提供两条接入路线，**应先选择一条路线，再开始实施**。本文后续章节全部按 **路线 A** 展开；路线 B 只解释边界与接入位置，不做逐步实现。

### 路线 A：基于开源 Demo 二次开发

可复用以下四套示例代码：Spring Boot 服务端、Vue3 Web 访客端、Vue3 坐席工作台、Flutter App。改动集中在配置、品牌、业务字段、AI 提示词与分配策略，保留消息通道和“一客一群”的会话架构。

**一次完整会话的时序**（Web 与 Flutter 共用同一套服务端与回调链路，差异只在客户端 SDK）：

![img](/images/solution/customer_service_solution/conversation_timesequence.png)

各阶段对应的实现章节与官方接口（过程见上图，不再复述）：

| 阶段 | 实现章节 | 官方接口 |
| --- | --- | --- |
| 1 进线 | [账号与鉴权](/solution/customer_service/setup_and_access.html#_3-准备账号与鉴权) 和 [会话即群组](/solution/customer_service/integrate_demo.html#_3-建立群组会话) | [授权注册](/document/server-side/account_register_authorized_single.html)、[创建群组](/document/server-side/group_create.html)、[User Token](/document/server-side/easemob_user_token.html) |
| 2 首答 | [AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排) | [发送群聊消息](/document/server-side/message_group.html)、[发送后回调](/document/server-side/callback_postsending.html) |
| 3 追问 | [AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排) | [消息发送回调事件](/document/server-side/callback_message_send.html) |
| 4 转人工 | [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) | [批量添加群组成员](/document/server-side/group_members_add_batch.html) |
| 5 收尾 | [会话收尾与满意度](/solution/customer_service/session_lifecycle.html#结束顺序、评价与归档) | [解散群组](/document/server-side/group_delete.html) |

**路线 A 的五项改造内容**（[Demo 改造要点对照](/solution/customer_service/integrate_demo.html#_2-确认-demo-改造要点) 有逐项对照）：AI 提示词与知识库、坐席分配策略、业务字段与建群标记、三端品牌文案、满意度问卷。其余代码保留 Demo 实现，上线后再迭代。

### 路线 B：接入 IM 并自研客服中台

IM 只提供群组、消息、回调、推送；会话编排、状态机、AI 网关、分配、落库全部自建。适合“已有客服系统，只想替换消息通道”的团队。没有现成中台时，工作量接近重写一套客服系统，因此本文只给架构边界，不展开实现。

![img](/images/solution/customer_service_solution/customer_service_center.png)

| 判断项 | 路线 A（重点） | 路线 B（仅说明） |
| --- | --- | --- |
| 首版开发周期 | 短：改配置、品牌与业务字段 | 长：编排、分配、AI 网关全部自建 |
| 适用情形 | 想快速上线，接受在 Demo 骨架上迭代 | 已有客服中台，只换消息通道 |
| 主要风险 | 改造受既有架构边界约束 | 会话状态一致性要自己兜底 |

**结论：默认选路线 A。** 只有“已有客服系统、只需要替换消息通道与推送”时才走 B；路线 B 的改造点仅在 [Demo 改造要点对照](/solution/customer_service/integrate_demo.html#_2-确认-demo-改造要点) 单列。

**建议策略**：用 A 上线，但把 **AI 编排网关** 和 **分配策略** 写成两个独立模块（不写进控制器）。上线三个月后若需要换掉 Demo 的服务端骨架，这两个模块可以整体搬迁，不需要重做。

<details>
<summary>业务范围与能力清单</summary>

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
主线形态取 **售前咨询 + 售后工单混合的在线客服**：访客匿名进线，AI 先答，转人工后有明确坐席归属。金融、教育、SaaS 三种变体按 [开发与集成](/solution/customer_service/integrate_demo.html) 裁剪模块即可，骨架不变。语音电话客服不在本文范围。
:::

### 核心业务流程

客服窗口包含接待、转接和治理三条机制不同的业务流程。应分别设计这些流程，避免 AI 与人工同时回复。

| 维度 | 接待线（AI 自动应答） | 转接线（人工接管） | 治理线（会话生命周期） |
| --- | --- | --- | --- |
| 触发方式 | 访客发出群消息 | 关键词、按钮、AI 连续失败、排队超时 | 建群、结束、超时回收 |
| 依赖能力 | 发送后回调 + AI 编排网关 | 坐席分配、入群、状态冻结 | 落库、内容审核、满意度、解散群 |
| 时延要求 | 首响 5 秒内可感知“在打字”，15 秒内出首句 | 排队期必须每 30 秒给一次位次更新 | 可异步，但不可丢 |
| 一致性风险 | 回调重试导致重复应答 | 多实例状态不同步导致双答 | 解散后无法再发消息，评价必须先收 |
| 权威状态来源 | 会话状态机（服务端） | 会话状态机 + 坐席在线表 | 服务端定时任务 + 回调事件 |
| 失败代价 | 答错一句，可纠正 | 访客被晾着，直接流失 | 记录缺失，无法审计与复盘 |

:::tip
**会话状态以服务端为准。** AI 是否允许回复由服务端的会话状态字段决定，不能依据客户端状态或 AI 服务提供商状态判断。禁止 AI 回复时，应在发送前校验会话状态。
:::

### 细分场景矩阵

| 序号 | 子场景 | 触发方式 | 是否同步 | 关键能力 | 对应章节 |
| --- | --- | --- | --- | --- | --- |
| 1 | 首次进线，建立会话 | 访客点“在线咨询” | 同步 | REST 建群 + 访客 SDK 登录 | [账号与鉴权](/solution/customer_service/setup_and_access.html#_3-准备账号与鉴权) 和 [会话即群组](/solution/customer_service/integrate_demo.html#_3-建立群组会话) |
| 2 | AI 首答与多轮追问 | 访客发消息 | 异步（秒级） | 发送后回调 + 上下文拼装 | [AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排) |
| 3 | 访客点“转人工” | 按钮或指令 | 同步反馈 + 异步分配 | 状态机流转 + 入队 | [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) |
| 4 | AI 连续答不上 | 连续 2 次低置信/超时 | 异步 | 失败计数 + 自动转接 | [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) |
| 5 | 无空闲坐席，排队 | 分配时坐席满负荷 | 异步 | Redis 队列 + 位次播报 | [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) |
| 6 | 坐席接管中 | 坐席入群并发言 | 同步 | 状态冻结 AI + 坐席并发控制 | [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) |
| 7 | 会话结束 + 满意度 | 坐席点结束 / 访客主动结束 | 同步 | 评价先收，再解散群 | [会话收尾与满意度](/solution/customer_service/session_lifecycle.html#结束顺序、评价与归档) |
| 8 | 坐席下班或全忙超时 | 定时任务 | 异步 | 留言工单 + 离线推送 | [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) 和 [推送与离线触达](/solution/customer_service/offline_and_recovery.html#推送与离线触达) |
| 9 | 违规内容命中 | 审核策略命中 | 异步 | 内容审核（替换/拦截） | [内容审核](/solution/customer_service/implement_messages.html#内容审核) |
| 10 | 历史会话追溯 | 质检/投诉 | 异步 | 落库表 + 群消息留存 | [会话收尾与满意度](/solution/customer_service/session_lifecycle.html#结束顺序、评价与归档) 和 [配额与限制](/solution/customer_service/api_reference.html#配额与限制) |

### 能力清单

| 能力 | 用途 | 是否必接 | 对应章节 |
| --- | --- | --- | --- |
| 群组（会话载体） | 建群、拉坐席、解散 | 必接 | [会话即群组](/solution/customer_service/integrate_demo.html#_3-建立群组会话) 和 [会话收尾与满意度](/solution/customer_service/session_lifecycle.html#结束顺序、评价与归档) |
| 群聊消息 | 访客提问、AI/坐席回复 | 必接 | [AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排) 和 [消息与会话呈现](/solution/customer_service/implement_messages.html#消息与会话呈现) |
| 发送后回调 | 驱动 AI 应答、落库 | 必接 | [AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排) |
| User Token 签发 | 三端登录 | 必接 | [账号与鉴权](/solution/customer_service/setup_and_access.html#_3-准备账号与鉴权) |
| 授权注册 | 访客与坐席账号 | 必接 | [账号与鉴权](/solution/customer_service/setup_and_access.html#_3-准备账号与鉴权) |
| 用户属性 | 昵称头像，坐席工号展示 | 必接 | [账号与鉴权](/solution/customer_service/setup_and_access.html#_3-准备账号与鉴权) |
| 群事件监听 | 群解散兜底提示 | 建议接 | [会话收尾与满意度](/solution/customer_service/session_lifecycle.html#结束顺序、评价与归档) 和 [消息与会话呈现](/solution/customer_service/implement_messages.html#消息与会话呈现) |
| 离线推送 | App 访客收到坐席回复 | 按端选接 | [推送与离线触达](/solution/customer_service/offline_and_recovery.html#推送与离线触达) |
| 内容审核 | 对话合规 | 按行业选接 | [内容审核](/solution/customer_service/implement_messages.html#内容审核) |
| 消息翻译 | 跨语言客服 | 按业务选接 | [消息翻译](/solution/customer_service/implement_messages.html#消息翻译) |
| 语音转文字 | 访客语音留言转文本 | 按业务选接 | [语音转文字](/solution/customer_service/implement_messages.html#语音转文字) |

</details>

## 下一步

- [接入准备](/solution/customer_service/setup_and_access.html)
- [基于 Demo 集成客服](/solution/customer_service/integrate_demo.html)
- [AI 优先接待](/solution/customer_service/ai_reception.html)
