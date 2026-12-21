# 添加依赖

本文介绍如何将 Agora Chat SDK 集成到你的 React Native 项目中。

## 开发环境需求

React Native SDK 仅支持 React Native 新架构。以下以 SDK 示例项目使用的 React Native 0.83.10 为集成基准，不代表所有 React Native 版本的最低环境要求。

- React Native 0.83.10，使用新架构。
- 推荐 Node.js 24 LTS。
- 使用 Yarn 管理项目依赖。

对于 Android 平台：

- Android Studio 及 Android SDK、NDK、CMake 构建工具，版本与所选 React Native 工程匹配。
- JDK 17 及以上。
- 本示例工程的 `minSdkVersion` 为 `24`，`compileSdkVersion` 和 `targetSdkVersion` 为 `36`，运行设备或模拟器为 Android 7.0（API 24）及以上。

对于 iOS 平台：

- macOS、Xcode 及命令行工具，版本满足所选 React Native 版本的构建要求。
- Ruby、Bundler 和 CocoaPods，用于安装 React Native 原生模块及其依赖。
- 本示例工程的 iOS 部署目标为 `15.1`，运行设备或模拟器为 iOS 15.1 及以上。

配置开发或者运行环境如果遇到问题，请参考 [React Native 开发环境配置](https://reactnative.dev/docs/0.83/set-up-your-environment)。已有工程需确认已启用新架构；React Native 0.82 起仅支持新架构。

## 添加 SDK 至项目

以本地交付包为例，将解压后的 `react-native-agora-chat-2.0.0` 目录放入项目根目录下的 `vendor` 目录。确认 `vendor/react-native-agora-chat-2.0.0/package.json` 中的 `name` 为 `react-native-agora-chat`、`version` 为 `2.0.0`，然后在项目根目录执行以下命令：

```sh
yarn add "file:./vendor/react-native-agora-chat-2.0.0"
```

如果你使用的 npm 源已发布该版本，也可直接执行 `yarn add react-native-agora-chat@2.0.0`。两种安装方式任选其一。安装后，执行 `node -p "require('react-native-agora-chat/package.json').version"`，确认输出为 `2.0.0`。

SDK 通过 React Native 自动链接集成原生模块，无需手动复制 Android 原生 SDK 或 iOS framework。添加或更新 SDK 后，需要重新编译原生工程，仅刷新 JavaScript 代码不能完成原生依赖更新。

### iOS 原生依赖

在项目根目录执行以下命令，默认通过 CocoaPods 安装 `HyphenateChat`：

```sh
bundle install
cd ios && bundle exec pod install && cd ..
```

如果宿主工程提供 `spm_dependency` 并使用动态框架，推荐通过 Swift Package Manager（SPM）集成 `HyphenateChat`。此时将第二条命令改为 `cd ios && USE_FRAMEWORKS=dynamic bundle exec pod install && cd ..`。具体条件见 [iOS 集成方式选择](migration_guide.html#ios-集成方式选择)。

## 添加权限

根据场景需要配置相应的设备权限。仅发送和接收文本消息时，需要网络访问能力，不需要相机、麦克风或定位权限。

对于 iOS 平台，访问网络不需要申请运行时权限。拍摄、录音等功能需由应用在 `Info.plist` 中配置用途说明，并在使用时申请对应权限。

对于 Android 平台，SDK 自带的 `AndroidManifest.xml` 已声明网络等权限，构建时会合并到应用的清单中。请确认合并后的清单包含以下网络权限：

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- 访问网络权限 -->
    <uses-permission android:name="android.permission.INTERNET" />
    <!-- 获取网络状态 -->
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
</manifest>
```

拍照、录音、读取附件或定位等功能还需根据 Android 系统版本，由应用配置并申请对应权限；清单中声明权限不等于已获得运行时授权。

### 防止代码混淆

如果 Android 发布构建开启代码混淆，在 `android/app/proguard-rules.pro` 中添加如下规则，防止混淆 SDK 的代码：

```proguard
-keep class com.hyphenate.** {*;}
-dontwarn com.hyphenate.**
```

完成依赖集成后，可参考 [快速开始](quickstart.html) 实现单聊消息的发送和接收。
