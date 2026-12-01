# 添加依赖

本文介绍如何将环信即时通讯 IM SDK 集成到你的 Flutter 项目中。

SDK 提供面向不同平台的两条发布线，版本号和分发方式如下：

| 平台 | 发布线 | 版本示例 | 分发方式 |
|---|---|---|---|
| Android / iOS | 官方线 | `4.25.0`、`5.1.0` | 通过 pub.dev 获取 |
| HarmonyOS（鸿蒙） | 鸿蒙线 | `1.16.0-ohos` | 主包通过 Git tag 获取，实现包通过 pub.dev 获取 |

鸿蒙线采用 `X.Y.Z-ohos` 格式的预发布版本号，与鸿蒙原生 SDK `@easemob/chatsdk` 的版本对应。例如，`1.16.0-ohos` 对应 `@easemob/chatsdk` 1.16.0。鸿蒙线主包未发布到 pub.dev，需要通过 Git tag 引入，具体步骤请参见下文。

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
| HarmonyOS | HarmonyOS 5.0.0（API 12） | @easemob/chatsdk（随插件自动引入） |

插件会自动合并 Android 所需的权限，并引入 iOS 原生依赖，无需手动配置。构建 HarmonyOS 应用时，需使用支持鸿蒙的 Flutter 版本，详情请参见 [Flutter 鸿蒙适配文档](https://gitee.com/harmonycommando_flutter/flutter)。

## 方式一：通过 pub.dev 集成（Android 和 iOS）

执行以下命令，进入项目目录并安装 SDK 依赖：

```shell
cd quick_start
flutter pub add im_flutter_sdk
flutter pub get
```

此方式仅适用于 Android 和 iOS。鸿蒙线主包未发布到 pub.dev，因此无法通过 `im_flutter_sdk: X.Y.Z-ohos` 指定鸿蒙线版本。

## 方式二：通过 Git tag 集成（Android、iOS 和 HarmonyOS）

Android、iOS 和 HarmonyOS 均支持通过 Git tag 引入 SDK，其中鸿蒙线主包只能通过此方式引入。在项目的 `pubspec.yaml` 文件中添加以下依赖，并根据目标平台选择仓库中已发布的 tag：

```yaml
dependencies:
  # Android / iOS：使用官方线 tag，如 4.25.0
  # HarmonyOS：使用鸿蒙线 tag，如 1.16.0-ohos
  im_flutter_sdk:
    git:
      url: "https://github.com/easemob/im_flutter_sdk.git"
      ref: 1.16.0-ohos
      path: im_flutter_sdk
```

使用鸿蒙线主包时，主包会自动引入对应版本的鸿蒙实现包 `im_flutter_sdk_ohos` 和接口包 `im_flutter_sdk_interface`，无需手动添加。

执行 `flutter pub get`，完成依赖安装。

## 在同一项目中支持 Android、iOS 和 HarmonyOS

`pubspec.yaml` 不支持为同一依赖按平台指定不同版本。如需在同一项目中支持 Android、iOS 和 HarmonyOS，可通过 Flutter 的联合插件（federated plugin）机制组合依赖。Flutter 会根据各依赖包声明的平台，分别注册对应的平台实现。

```yaml
dependencies:
  im_flutter_sdk: 4.25.0            # pub.dev 官方线，接通 Android / iOS
  im_flutter_sdk_ohos: 1.16.0-ohos  # pub.dev 鸿蒙实现包，接通 HarmonyOS
```

Android 和 iOS 的实现包由主包自动引入，无需手动添加。由于官方线主包未声明支持 HarmonyOS，需手动添加鸿蒙实现包 `im_flutter_sdk_ohos`，以确保鸿蒙平台的插件正常注册。

配置依赖时，请注意以下事项：

- 主包与鸿蒙实现包必须使用匹配的版本：主包使用 `4.25.0`，鸿蒙实现包使用 `1.16.0-ohos`。请勿搭配 `5.x` 主包，否则无法在鸿蒙平台调用 `5.x` 新增的 API。
- 两条发布线的 Dart API 尚未完全兼容：官方线的 Thread 相关 API 尚未在鸿蒙线实现，鸿蒙线新增的 API 也未在官方线提供。因此，三端共用代码只能调用两条发布线均支持的 API。后续版本将逐步统一三端 API。
- 鸿蒙实现包 `im_flutter_sdk_ohos` 已发布到 `pub.dev`，可直接按版本号引入，无需通过 Git 引入。

执行 `flutter pub get`，完成依赖安装。
