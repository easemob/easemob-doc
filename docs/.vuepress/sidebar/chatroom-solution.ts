export const CHATROOM_SOLUTION_SIDEBAR = [
  { text: "概览", link: "/solution/chatroom_solution.html" },
  {
    text: "快速开始",
    prefix: "/solution/chatroom/get-started/",
    collapsible: true,
    children: [
      { text: "跑通第一个语聊房", link: "/solution/chatroom/get-started/quick-start.html" },
    ],
  },
  {
    text: "开发与集成",
    prefix: "/solution/chatroom/build/",
    collapsible: true,
    children: [
      { text: "接入准备", link: "/solution/chatroom/build/setup-and-access.html" },
      { text: "使用 ChatroomUIKit 构建互动界面", link: "/solution/chatroom/build/integrate-chatroomuikit.html" },
      { text: "自定义 IM 信令接入", link: "/solution/chatroom/build/implement-im-signaling.html" },
      { text: "参考麦位协议", link: "/solution/chatroom/build/seat-protocol.html" },
      { text: "实现聊天室消息收发", link: "/solution/chatroom/build/implement-room-chat.html" },
      { text: "离线召回与异常处理", link: "/solution/chatroom/build/offline-and-recovery.html" },
      { text: "房间记录与在麦时长", link: "/solution/chatroom/build/room-records.html" },
    ],
  },
  {
    text: "参考",
    prefix: "/solution/chatroom/reference/",
    collapsible: true,
    children: [
      { text: "平台支持", link: "/solution/chatroom/reference/supported-platforms.html" },
      { text: "下载", link: "/solution/chatroom/reference/downloads.html" },
    ],
  },
];
