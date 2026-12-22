# 添加依赖

本文介绍如何将 Agora Chat SDK 集成到你的 Flutter 项目中。

SDK 支持 Android 和 iOS。本文以 `2.0.0` 为例，介绍如何通过 pub.dev 或本地 SDK 集成。

## 开发环境要求

开发环境需满足以下版本要求：

```yaml
environment:
  sdk: '>=3.3.0 <4.0.0'
  flutter: '>=3.3.0'
```

执行以下命令，创建 Flutter 项目：

```shell
flutter create quick_start
```

## 平台版本与原生依赖

| 平台 | 最低要求 | 原生 SDK |
|---|---|---|
| Android | minSdk 21 | 由插件自动引入的原生 Chat SDK |
| iOS | iOS 13.0 | 由插件通过 CocoaPods 或 SPM 自动引入的原生 Chat SDK |

插件会自动合并 Android 所需的权限，并引入 iOS 原生依赖。使用 iOS 时，请确认所用插件版本支持通过 App ID 初始化，参见[初始化 SDK](initialization.html#初始化-sdk)。

## 方式一：通过 pub.dev 集成

请先确认 pub.dev 已提供 `agora_chat_sdk`、`agora_chat_sdk_interface`、`agora_chat_sdk_android` 和 `agora_chat_sdk_ios` 的 `2.0.0` 版本。若任一包尚未发布，请使用[本地 SDK](#方式二-通过本地-sdk-集成)。四个包均可用时，进入项目目录并安装依赖。

```shell
cd quick_start
flutter pub add agora_chat_sdk:2.0.0
flutter pub get
```

Android 和 iOS 的实现包由主包自动引入，无需手动添加。

## 方式二：通过本地 SDK 集成

解压 Agora Chat Flutter SDK 保留 `agora_chat_sdk`、`agora_chat_sdk_interface`、`agora_chat_sdk_android` 和 `agora_chat_sdk_ios` 四个目录。在项目的 `pubspec.yaml` 中配置本地主包，并覆盖其平台依赖。以下路径以项目和解压后的 SDK 目录同级为例，请按实际位置调整：

```yaml
dependencies:
  flutter:
    sdk: flutter
  agora_chat_sdk:
    path: ../im_flutter_sdk-agora-2.0.0/agora_chat_sdk

dependency_overrides:
  agora_chat_sdk_interface:
    path: ../im_flutter_sdk-agora-2.0.0/agora_chat_sdk_interface
  agora_chat_sdk_android:
    path: ../im_flutter_sdk-agora-2.0.0/agora_chat_sdk_android
  agora_chat_sdk_ios:
    path: ../im_flutter_sdk-agora-2.0.0/agora_chat_sdk_ios
```

执行 `flutter pub get`，完成依赖安装。Android 工程的 `compileSdk` 应至少为 34；iOS 部署目标应至少为 13.0。
