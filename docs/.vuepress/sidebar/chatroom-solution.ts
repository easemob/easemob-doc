export const CHATROOM_SOLUTION_SIDEBAR = [
  { text: "概览", link: "/solution/chatroom_solution.html" },
  {
    text: "快速开始",
    collapsible: true,
    children: [
      { text: "跑通第一个语聊房", link: "/solution/chatroom/quick_start.html" },
    ],
  },
  {
    text: "开发与集成",
    collapsible: true,
    children: [
      { text: "接入准备", link: "/solution/chatroom/setup_and_access.html" },
      { text: "使用 ChatroomUIKit 构建互动界面", link: "/solution/chatroom/integrate_chatroomuikit.html" },
      { text: "自定义 IM 信令接入", link: "/solution/chatroom/implement_im_signaling.html" },
      { text: "参考麦位协议", link: "/solution/chatroom/seat_protocol.html" },
      { text: "实现聊天室消息收发", link: "/solution/chatroom/implement_room_chat.html" },
      { text: "离线召回与异常处理", link: "/solution/chatroom/offline_and_recovery.html" },
      { text: "房间记录与在麦时长", link: "/solution/chatroom/room_records.html" },
    ],
  },
  {
    text: "参考",
    collapsible: true,
    children: [
      { text: "平台支持", link: "/solution/chatroom/supported_platforms.html" },
      { text: "下载", link: "/solution/chatroom/downloads.html" },
    ],
  },
];
