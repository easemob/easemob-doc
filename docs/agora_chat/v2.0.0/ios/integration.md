# 导入 SDK

本文介绍如何将 Agora Chat iOS SDK 集成到 iOS 项目中。

## 开发环境要求

- Xcode：推荐最新版本。
- 安装 iOS 10.0 或更高版本的 iOS 模拟器或 Apple 设备。
- CocoaPods 1.10.1 或更高版本（使用 CocoaPods 集成时需要）。

## 导入 SDK

选择以下任一方式将 Agora Chat SDK 导入项目。

:::tip

1. Swift Package Manager（SPM）、CocoaPods 和手动集成只需选择一种，避免重复引入 SDK。
2. SDK 最新版本号请参见 [发版说明](releasenote.html)。

:::

### （推荐）方法一：使用 Swift Package Manager 集成

通过 Swift Package Manager 添加 Agora Chat iOS SDK。

1. 在 Xcode 中打开项目，选择 **File > Add Package Dependencies…**。
2. 在搜索框中输入仓库地址：[https://github.com/AgoraIO/AgoraChat_iOS.git](https://github.com/AgoraIO/AgoraChat_iOS.git)。
3. 在 **Dependency Rule** 中选择 **Exact Version**，填入版本号 `2.0.0`，然后点击 **Add Package**。
4. 在包产品选择页面，将 **AgoraChat** 添加到你的 App Target，然后点击 **Add Package**。等待 Xcode 完成依赖解析和下载。

Agora Chat iOS SDK 2.0.0 的最低部署版本为 iOS 10.0，请相应设置 App Target。

### 方法二：使用 CocoaPods 集成

1. 在 Terminal 中进入项目根目录，运行 `pod init`。该命令会在项目根目录生成 `Podfile`。
2. 打开 `Podfile`，配置 iOS 部署目标、App Target 和 SDK 依赖：

```ruby
platform :ios, '10.0'

target 'AgoraChatQuickstart' do
  pod 'AgoraChat', '2.0.0'
end
```

3. 运行 `pod install` 安装 SDK。安装成功后，Terminal 会显示 `Pod installation complete!`，项目根目录会生成 `.xcworkspace` 文件。
4. 后续开发请使用生成的 `.xcworkspace` 文件打开项目，而不是 `.xcodeproj` 文件。

如需更新已安装的 SDK 版本，可运行 `pod update AgoraChat`，随后重新使用 `.xcworkspace` 打开项目。

### 方法三：手动导入 SDK

1. 获取并解压 Agora Chat iOS SDK 2.0.0 发布包。
2. 在 Xcode 中选择应用的 Target，将 **iOS Deployment Target** 设为 iOS 10.0 或更高版本。
3. 将 `AgoraChat.xcframework` 拖入 Xcode 项目，选择要集成 SDK 的应用 Target。
4. 在该 Target 的 **General > Frameworks, Libraries, and Embedded Content** 中确认已添加 `AgoraChat.xcframework`，并将 **Embed** 设为 **Embed & Sign**。
5. 在 Xcode 中选择 **Product > Build**，编译项目，确认 SDK 已成功集成。