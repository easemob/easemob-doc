# 快速开始

<Toc />

利用环信单群聊 UIKit，你可以轻松实现单群和群聊。本文介绍如何快速实现在单聊会话中发送第一条消息。

## 前提条件

开始前，确保你的开发环境满足如下条件：

- Xcode：推荐最新版本。
- 安装 iOS 14.0 或以上版本的 iOS 模拟器或 Apple 设备。使用 EaseChatUIKit 4.26.0 的 SPM 包时，最低要求为 iOS 15.0；其他版本请以对应 `Package.swift` 为准。
- 已选择 UIKit 集成方式：推荐使用 Swift Package Manager（SPM）；CocoaPods 集成方式即将废弃，仅选择该方式时需安装 CocoaPods 1.14.3 及以上版本。详见 [集成单群聊 UIKit](chatuikit_integrated.html)。
- 已在[环信控制台](https://console.easemob.com/user/login)创建了有效的环信即时通讯 IM 开发者账号，并[获取了 App Key](/product/console/app_manage.html#管理应用)。
- 如果你的网络环境部署了防火墙，请联系环信技术支持设置白名单。

## 实现发送第一条单聊消息

### 第一步 创建项目

[在 Xcode 中创建一个 iOS 平台下的 App](https://developer.apple.com/cn/documentation/xcode/creating_an_xcode_project_for_an_app/)。在 **Choose options for your new project** 对话框中进行以下设置：

- **Product Name**：填入 **EaseChatUIKitQuickStart**。
- **Organization Identifier**：设置为你的标识符。
- **User Interface**：选择 **Storyboard**。
- **Language**：选择你常用的开发语言。

### 第二步 添加 UIKit 依赖

请参见 [添加 UIKit 依赖](chatuikit_integrated.html) 文档，推荐优先使用 SPM。

### 第三步 初始化

你可以在应用加载时或使用 EaseChatUIKit 之前对其进行初始化。

初始化时，需传入 App Key。你可以在 [环信控制台](https://console.easemob.com/user/login) 的 **应用概览** 页面查看 App Key。

```swift
import EaseChatUIKit
    
// 在导入 EaseChatUIKit 库后在 appdelegate.swift 中 'func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplicationLaunchOptionsKey: Any]?) -> Bool' 方法中添加如下代码：
// UIKit 4.10.0 及以上版本      
 let option = ChatOptions(appkey: "ExampleRequiredConfig.appKey")
 option.enableConsoleLog = true
 _ = ChatUIKitClient.shared.setup(option: option)
// UIKit 4.10.0 以下版本
let error = EaseChatUIKitClient.shared.setup(appKey: "Appkey")
```

### 第四步 登录

初始化完成后，需调用 `ChatUIKitClient.shared.login`，使用用户 ID 和用户 Token 登录 EaseChatUIKit。

:::tip
若你已集成了 IM SDK，SDK 的所有用户 ID 均可用于登录 EaseChatUIKit。
:::

在 [环信控制台](https://console.easemob.com/user/login) 创建用户，获取用户 ID 和用户 token。详见 [创建用户文档](/product/console/operation_user.html#创建用户)。

在生产环境中，为了安全考虑，你需要在你的应用服务器集成 [获取 App Token API](/document/server-side/easemob_app_token.html) 和 [获取用户 Token API](/document/server-side/easemob_user_token.html) 实现获取 Token 的业务逻辑，使你的用户从你的应用服务器获取 Token。

- 4.10.0 及以上版本：

```
public final class YourAppUser: NSObject, ChatUserProfileProtocol {

            public func toJsonObject() -> Dictionary<String, Any>? {
        ["ease_chat_uikit_user_info":["nickname":self.nickname,"avatarURL":self.avatarURL,"userId":self.id]]
    }
    
    
    public var id: String = ""
        
    public var nickname: String = ""
    
    public var remark: String = ""
        
    public var selected: Bool = false
    
    public override func setValue(_ value: Any?, forUndefinedKey key: String) {
        
    }

    public var avatarURL: String = "https://accktvpic.oss-cn-beijing.aliyuncs.com/pic/sample_avatar/sample_avatar_1.png"

}
// 使用当前用户对象符合 `ChatUserProfileProtocol` 协议的用户信息登录EaseChatUIKit。
// Token 生成参见快速开始中登录步骤中链接。
 ChatUIKitClient.shared.login(user: YourAppUser(), token: ExampleRequiredConfig.chatToken) { error in 
 }

```

- 4.10.0 以下版本：

```
public final class YourAppUser: NSObject, EaseProfileProtocol {

            public func toJsonObject() -> Dictionary<String, Any>? {
        ["ease_chat_uikit_user_info":["nickname":self.nickname,"avatarURL":self.avatarURL,"userId":self.id]]
    }
    
    
    public var id: String = ""
        
    public var nickname: String = ""
    
    public var remark: String = ""
        
    public var selected: Bool = false
    
    public override func setValue(_ value: Any?, forUndefinedKey key: String) {
        
    }

    public var avatarURL: String = "https://accktvpic.oss-cn-beijing.aliyuncs.com/pic/sample_avatar/sample_avatar_1.png"

}
// 使用当前用户对象符合 `EaseProfileProtocol` 协议的用户信息登录 EaseChatUIKit。
 EaseChatUIKitClient.shared.login(user: YourAppUser(), token: ExampleRequiredConfig.chatToken) { error in 
 }
```

### 第五步 创建聊天页面

登录成功后，你可以按以下步骤创建聊天页面：

1. 在控制台[关闭好友关系检查功能](/product/console/basic_user.html#好友关系检查)，即无需添加好友即可聊天。
2. 调用 `init` 方法将在控制台上创建的用户的用户 ID 传入 `conversationId` 参数，向该用户发送消息。

```swift
 let vc = ComponentsRegister.shared.MessageViewController.init(conversationId: <#创建用户的id#>, chatType: .chat)
//或者 push 或者 present 都可
 vc.modalPresentationStyle = .fullScreen
 ControllerStack.toDestination(vc: vc)
```

### 第六步 发送第一条消息

在聊天页面下方输入消息，然后点击**发送**按钮发送消息。

<ImageGallery>
  <ImageItem src="/images/uikit/chatuikit/ios/message_first.png" title="发送第一条消息" />
</ImageGallery>

## 常见问题

### 沙盒选项问题

当你使用 Xcode 15 创建新工程时，编译时若出现 **Sandbox: rsync.samba(47334) deny(1) file-write-create...** 报错，你需要在 **Target > Build Settings** 中查找 **User Script Sandboxing** 选项，设置为 **NO**。

![img](/images/ios/quickstart_emulator_error.png)

![img](/images/ios/quickstart_error_solve.png)

