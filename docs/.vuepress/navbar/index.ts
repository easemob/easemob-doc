import { navbar } from 'vuepress-theme-hope'

export const zhNavbar = navbar([
  { text: '产品介绍', link: '/product/introduction.html' },
  {
    text: 'UIKit',
    children: [
      {
        text: '单群聊 UIKit',
        children: [
          {
            text: 'Android',
            icon: '/icon-Android.svg',
            link: '/uikit/chatuikit/v5/android/beginner_guide.html'
          },
          {
            text: 'iOS',
            icon: '/icon-iOS.svg',
            link: '/uikit/chatuikit/v5/ios/beginner_guide.html'
          },
          {
            text: 'Web',
            icon: '/icon-web.svg',
            link: '/uikit/chatuikit/v5/web/beginner_guide.html'
          },
          {
            text: 'HarmonyOS',
            icon: '/icon-harmonyos.svg',
            link: '/uikit/chatuikit/v4/harmonyos/beginner_guide.html'
          },
          {
            text: 'Uniapp',
            icon: '/icon-uni-app.svg',
            link: '/uikit/chatuikit/v5/uniapp/beginner_guide.html'
          },
          {
            text: 'React Native',
            icon: '/icon-ReactNative.svg',
            link: '/uikit/chatuikit/v4/react-native/beginner_guide.html'
          },
          {
            text: 'Flutter',
            icon: '/icon-flutter.svg',
            link: '/uikit/chatuikit/v4/flutter/beginner_guide.html'
          }
        ]
      },
      {
        text: '聊天室 UIKit',
        children: [
          {
            text: 'Android',
            icon: '/icon-Android.svg',
            link: '/uikit/chatroomuikit/android/easemob_mcp_server.html'
          },
          {
            text: 'iOS',
            icon: '/icon-iOS.svg',
            link: '/uikit/chatroomuikit/ios/easemob_mcp_server.html'
          },
          {
            text: 'Web',
            icon: '/icon-web.svg',
            link: '/uikit/chatroomuikit/web/easemob_mcp_server.html'
          },
          {
            text: 'React Native',
            icon: '/icon-ReactNative.svg',
            link: '/uikit/chatroomuikit/react-native/easemob_mcp_server.html'
          },
          {
            text: 'Flutter',
            icon: '/icon-flutter.svg',
            link: '/uikit/chatroomuikit/flutter/easemob_mcp_server.html'
          }
        ]
      }
    ]
  },
  {
    text: 'CallKit',
    children: [
      {
        text: 'Android',
        icon: '/icon-Android.svg',
        link: '/callkit/v5/android/beginner_guide.html'
      },
      {
        text: 'iOS',
        icon: '/icon-iOS.svg',
        link: '/callkit/v5/ios/beginner_guide.html'
      },
      {
        text: 'Web',
        icon: '/icon-web.svg',
        link: '/callkit/v4/web/beginner_guide.html'
      },
    ]
  },
  {
    text: 'SDK',
    children: [
      {
        text: '平台',
        children: [
          {
            text: 'Android',
            icon: '/icon-Android.svg',
            link: '/document/android/beginner_guide.html'
          },
          {
            text: 'iOS',
            icon: '/icon-iOS.svg',
            link: '/document/ios/beginner_guide.html'
          },
          {
            text: 'Web',
            icon: '/icon-web.svg',
            link: '/document/web/beginner_guide.html'
          },
          {
            text: 'HarmonyOS',
            icon: '/icon-harmonyos.svg',
            link: '/document/harmonyos/beginner_guide.html'
          },
          {
            text: 'Windows',
            icon: '/icon-windows.svg',
            link: '/document/windows/beginner_guide.html'
          },
        ]
      },
      {
        text: '框架',
        children: [
          {
            text: 'React Native',
            icon: '/icon-ReactNative.svg',
            link: '/document/react-native/beginner_guide.html'
          },
          {
            text: 'Flutter',
            icon: '/icon-flutter.svg',
            link: '/document/flutter/beginner_guide.html'
          },
          {
            text: 'Unity',
            icon: '/icon-unity.svg',
            link: '/document/unity/beginner_guide.html'
          },
          {
            text: '小程序',
            icon: '/icon-mini-program.svg',
            link: '/document/web/integration.html'
          },
          {
            text: 'uni-app',
            icon: '/icon-uni-app.svg',
            link: '/document/web/integration.html'
          },
        ]
      },
    ]
  },
  { text: '服务端', link: '/document/server-side/overview.html'},

 /* {
    text: 'API 参考',
    children: [
      {
        text: '平台',
        children: [
          {
            text: 'Android',
            icon: '/icon-Android.svg',
            link: 'https://doc.easemob.com/apidoc/android/chat3.0/annotated.html'
          },
          {
            text: 'iOS',
            icon: '/icon-iOS.svg',
            link: 'https://doc.easemob.com/apidoc/ios/chat3.0/annotated.html'
          },
          {
            text: 'Web/小程序',
            icon: '/icon-web.svg',
            link: 'https://doc.easemob.com/jsdoc/index.html'
          },
          {
            text: 'HarmonyOS',
            icon: '/icon-harmonyos.svg',
            link: 'https://doc.easemob.com/apidoc/harmony/chat3.0/classes/ChatClient.ChatClient.html'
          },
          {
            text: 'Windows',
            icon: '/icon-windows.svg',
            link: 'https://doc.easemob.com/apidoc/unity/annotated.html'
          }
        ]
      },
      
      {
        text: '框架',
        children: [
          {
            text: 'React Native',
            icon: '/icon-ReactNative.svg',
            link: 'https://doc.easemob.com/apidoc/rn/modules.html'
          },
          {
            text: 'Flutter',
            icon: '/icon-flutter.svg',
            link: 'https://doc.easemob.com/apidoc/flutter/index.html'
          },
          {
            text: 'Unity',
            icon: '/icon-unity.svg',
            link: 'https://doc.easemob.com/apidoc/unity/annotated.html'
          },
        ]
      },
      {
        text: '服务端',
        children: [
          {
            text: 'Java 1.0',
            icon: '/icon-platform.svg',
            link: 'https://easemob.github.io/easemob-im-server-sdk/'
          },
          {
            text: 'Java 2.0',
            icon: '/icon-platform.svg',
            link: 'https://github.com/easemob/easemob-im-server-sdk/tree/master_java_2.0/src/test/java/com/easemob/im/api'
          },
          {
            text: 'PHP',
            icon: '/icon-platform.svg',
            link: 'https://easemob.github.io/im-php-server-sdk/annotated.html'
          }
        ]
      }
    ]
  },
  */
 /*{
    text: '内容审核',
    link: '/product/moderation_overview.html'
  },
  {
    text: '即时推送',
    link: '/push/push_overview.html'
  },
  */
  {
    text: '增值服务',
      children: [
        { text: '内容审核', link: '/value-added/moderation/moderation_overview.html'},
        { text: '实时音视频', link: '/callkit/v5/android/beginner_guide.html'},
        { text: '即时推送', link: '/value-added/push/push_overview.html'},
        { text: '消息翻译', link: '/value-added/translation/message_translation_overview.html'},
        { text: '服务端消息搜索', link: '/value-added/search/message_search_overview.html'},
        { text: '语音转文字', link: '/value-added/stt/speech_to_text_billing.html'}
      ]
  },
  {
    text: '解决方案',
    children: [
      {
        text: '1v1 视频社交',
        link: '/solution/1v1_video/overview.html'
      },
      {
        text: 'AI/人工客服',
        link: '/solution/customer_service/overview.html'
      },
      {
        text: 'AI 社交',
        link: '/solution/ai_social/overview.html'
      },
      {
        text: '语聊房',
        link: '/solution/chatroom/overview.html'
      }
    ]
  },
  {
    text: '社区文档',
    link: 'https://easemob-community-docs.easemob.com/'
  },
  // {
  //   text: "私有部署",
  //   children: [
  //     {
  //       text: "即时通讯",
  //       link: "/private/im/uc_deploy.html",
  //     },
  //    {
  //      text: "音视频",
  //      link: "/private/media/common_introduction.html",
  //    },
  //  ],
  // },
  //  { text: '历史版本', link: 'https://docs-im.easemob.com/ccim/intro' },
  // { text: '有奖调研', link: 'https://doc.easemob.com/form/wjx.html' }
])
