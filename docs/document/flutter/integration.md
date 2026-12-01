# 添加依赖

本文介绍如何将环信即时通讯 IM SDK 集成到你的 Flutter 项目中。

SDK 通过 pub.dev 发布（如 `5.1.0`），支持 Android/iOS 平台。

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

Android 所需权限与 iOS 原生依赖均由插件自动合并/引入，无需手动配置。

## 集成方式一：pub.dev 版本号

```shell
cd quick_start
flutter pub add im_flutter_sdk
flutter pub get
```

Android / iOS 的实现包由主包自动引入，无需手动添加。

## 集成方式二：Git tag

也可以通过 GitHub tag 依赖（以仓库实际发布的 tag 为准）。在项目 `pubspec.yaml` 中添加：

```yaml
dependencies:
  im_flutter_sdk:
    git:
      url: "https://github.com/easemob/im_flutter_sdk.git"
      ref: 5.1.0
      path: im_flutter_sdk
```

执行 `flutter pub get` 完成依赖安装。
