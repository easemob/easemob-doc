export const VIDEO_SOLUTION_SIDEBAR = [
  { text: "概览", link: "/solution/1v1_video/overview.html" },
  {
    text: "快速开始",
    collapsible: true,
    children: [
      { text: "实现首次视频通话", link: "/solution/1v1_video/quick_start.html" },
    ],
  },
  {
    text: "开发与集成",
    collapsible: true,
    children: [
      { text: "接入准备", link: "/solution/1v1_video/setup_and_access.html" },
      { text: "使用 CallKit 实现通话", link: "/solution/1v1_video/integrate_callkit.html" },
      { text: "自定义 IM 信令接入", link: "/solution/1v1_video/implement_im_signaling.html" },
      { text: "参考呼叫协议", link: "/solution/1v1_video/call_protocol.html" },
      { text: "实现私聊消息收发", link: "/solution/1v1_video/implement_private_chat.html" },
      { text: "离线来电与异常处理", link: "/solution/1v1_video/offline_and_recovery.html" },
      { text: "通话记录与时长", link: "/solution/1v1_video/call_records.html" },
    ],
  },
  {
    text: "参考",
    collapsible: true,
    children: [
      { text: "平台支持与接口参考", link: "/solution/1v1_video/supported_platforms.html" },
      { text: "下载与官方文档", link: "/solution/1v1_video/downloads.html" },
    ],
  },
];

export const AI_SOCIAL_SOLUTION_SIDEBAR = [
  { text: "概览", link: "/solution/ai_social/overview.html" },
  {
    text: "快速开始",
    collapsible: true,
    children: [
      { text: "实现首次 AI 回复与语音通话", link: "/solution/ai_social/quick_start.html" },
    ],
  },
  {
    text: "开发与集成",
    collapsible: true,
    children: [
      { text: "接入准备", link: "/solution/ai_social/setup_and_access.html" },
      { text: "实现 AI 单聊与关系记忆", link: "/solution/ai_social/private_chat.html" },
      { text: "实现 AI 语音通话", link: "/solution/ai_social/voice_call.html" },
      { text: "实现多角色 AI 群聊", link: "/solution/ai_social/group_chat.html" },
      { text: "会话同步与推送", link: "/solution/ai_social/conversation_and_push.html" },
      { text: "接入增值服务", link: "/solution/ai_social/value_added.html" },
      { text: "质量、安全与上线检查", link: "/solution/ai_social/launch_checklist.html" },
    ],
  },
  {
    text: "参考",
    collapsible: true,
    children: [
      { text: "API、状态与配额", link: "/solution/ai_social/api_reference.html" },
      { text: "常见问题与排查", link: "/solution/ai_social/faq.html" },
      { text: "官方文档与术语表", link: "/solution/ai_social/resources.html" },
    ],
  },
];

export const CUSTOMER_SERVICE_SOLUTION_SIDEBAR = [
  { text: "概览", link: "/solution/customer_service/overview.html" },
  {
    text: "快速开始",
    collapsible: true,
    children: [
      { text: "实现客服消息与访客端接入", link: "/solution/customer_service/quick_start.html" },
    ],
  },
  {
    text: "开发与集成",
    collapsible: true,
    children: [
      { text: "接入准备", link: "/solution/customer_service/setup_and_access.html" },
      { text: "基于 Demo 集成客服", link: "/solution/customer_service/integrate_demo.html" },
      { text: "AI 优先接待", link: "/solution/customer_service/ai_reception.html" },
      { text: "平滑转人工", link: "/solution/customer_service/handoff_to_agent.html" },
      { text: "会话收尾与满意度", link: "/solution/customer_service/session_lifecycle.html" },
      { text: "实现消息与会话呈现", link: "/solution/customer_service/implement_messages.html" },
      { text: "离线触达与异常处理", link: "/solution/customer_service/offline_and_recovery.html" },
    ],
  },
  {
    text: "参考",
    collapsible: true,
    children: [
      { text: "平台支持", link: "/solution/customer_service/supported_platforms.html" },
      { text: "API 与问题排查", link: "/solution/customer_service/api_reference.html" },
      { text: "下载与启动 Demo", link: "/solution/customer_service/downloads.html" },
    ],
  },
];
