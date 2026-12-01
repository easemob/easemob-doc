# 添加依赖

本文介绍如何将环信即时通讯 IM SDK 集成到你的 Flutter 项目中。

SDK 按平台分为两条发布线，版本号与分发方式不同：

| 平台 | 发布线 | 版本示例 | 分发方式 |
|---|---|---|---|
| Android / iOS | 官方线 | `4.25.0`、`5.1.0` | pub.dev 版本号 |
| HarmonyOS（鸿蒙） | 鸿蒙线 | `1.16.0-ohos` | Git tag（主包）/ pub.dev（实现包） |

鸿蒙线版本号采用 `X.Y.Z-ohos` 预发布形式，跟随鸿蒙原生 SDK `@easemob/chatsdk` 的版本（如 `1.16.0-ohos` 对应 chatsdk 1.16.0）。鸿蒙线主包不在 pub.dev 上，因此鸿蒙平台的集成方式与 Android/iOS 不同，详见下文。

## 开发环境要求

```yaml
environment:
  sdk: '>=3.3.0 <4.0.0'
  flutter: '>=3.3.0'
```

使用命令创建项目：

```shell
flutter create quick_start
```

## 平台要求

| 平台 | 最低要求 | 原生 SDK |
|---|---|---|
| Android | minSdk 21 | HyphenateChat（随插件自动引入） |
| iOS | iOS 13.0 | HyphenateChat（CocoaPods 或 SPM 自动引入，无需额外操作） |
| HarmonyOS | HarmonyOS 5.0.0（API 12） | @easemob/chatsdk（随插件自动引入） |

Android 所需权限与 iOS 原生依赖均由插件自动合并/引入，无需手动配置。鸿蒙平台构建需使用支持鸿蒙的 Flutter，详情请参见 [相关文档](https://gitee.com/harmonycommando_flutter/flutter)。

## 集成方式一：pub.dev 版本号（Android/iOS）

```shell
cd quick_start
flutter pub add im_flutter_sdk
flutter pub get
```

此方式仅适用于 Android/iOS；鸿蒙线主包不在 pub.dev 上，无法通过 `im_flutter_sdk: X.Y.Z-ohos` 的写法解析。

## 集成方式二：Git tag（三平台通用）

三条平台均可通过 GitHub tag 依赖，其中鸿蒙线主包**只能**使用此方式。在项目 `pubspec.yaml` 中添加（以仓库实际发布的 tag 为准）：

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

鸿蒙实现包 `im_flutter_sdk_ohos` 与接口包 `im_flutter_sdk_interface` 由主包按版本号自动引入，无需手动添加。

## 同时支持 Android / iOS / HarmonyOS 三平台

pubspec 不支持同一依赖按平台写不同版本，但可以利用 federated plugin 机制组合依赖：Flutter 按各依赖包声明的平台分别接线，互不影响。

```yaml
dependencies:
  im_flutter_sdk: 4.25.0            # pub.dev 官方线，接通 Android / iOS
  im_flutter_sdk_ohos: 1.16.0-ohos  # pub.dev 鸿蒙实现包，接通 HarmonyOS
```

说明：Android / iOS 的实现包由主包自动引入，无需手动添加；官方线主包未声明鸿蒙平台，因此 `im_flutter_sdk_ohos` 必须手动添加，否则鸿蒙侧插件不会注册。

注意事项：

- 两个版本必须成对搭配：主包使用 `4.25.0`，鸿蒙实现包使用 `1.16.0-ohos`；不要搭配 `5.x` 主包，否则 5.x 新增的 API 在鸿蒙侧无法调用。
- 两条发布线的 Dart API 不兼容：除公共 API 外，平台特有 API 三大平台无法对齐（官方线的 Thread 相关 API 在鸿蒙侧未实现，鸿蒙线新增的 API 在官方线不存在）。三平台共用代码只能使用公共 API 集。SDK 按大统一方向演进，后续将逐步实现三大平台 API 对齐。
- 依赖实现包 `im_flutter_sdk_ohos` 已发布到 pub.dev，无需 Git 方式引入。

执行 `flutter pub get` 完成依赖安装。
