# 添加依赖

本文介绍如何将环信即时通讯 IM SDK 集成到你的 Flutter 项目中。

SDK 支持 Android 和 iOS，可通过 pub.dev 或 Git tag 引入，版本号示例为 `5.1.0`。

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
| Android | minSdk 21 | HyphenateChat（随插件自动引入） |
| iOS | iOS 13.0 | HyphenateChat（通过 CocoaPods 或 SPM 自动引入） |

插件会自动合并 Android 所需的权限，并引入 iOS 原生依赖，无需手动配置。

## 方式一：通过 pub.dev 集成

执行以下命令，进入项目目录并安装 SDK 依赖：

```shell
cd quick_start
flutter pub add im_flutter_sdk
flutter pub get
```

Android 和 iOS 的实现包由主包自动引入，无需手动添加。

## 方式二：通过 Git tag 集成

在项目的 `pubspec.yaml` 文件中添加以下依赖，并将 `ref` 设置为仓库中已发布的 tag：

```yaml
dependencies:
  im_flutter_sdk:
    git:
      url: "https://github.com/easemob/im_flutter_sdk.git"
      ref: 5.1.0
      path: im_flutter_sdk
```

执行 `flutter pub get`，完成依赖安装。
