# 导入 SDK

本文介绍如何将 Agora Chat Android SDK 集成到 Android 项目。

## 开发环境要求

- Android Studio 与 Gradle 版本应满足项目当前的 Android 构建要求。
- Android SDK API 21 及以上。
- 使用 AndroidX。

## 导入 SDK

将发布包 `libs/agorachat_2.0.0.jar` 复制到应用模块的 `app/libs/` 目录。在应用模块的 `build.gradle` 中添加依赖：

```gradle
dependencies {
    implementation(files("libs/agorachat_2.0.0.jar"))
}
```

将发布包 `libs/` 下各 ABI 目录中的 `libagora-chat-sdk.so`、`libaosl.so` 和 `libcipherdb.so` 复制到应用模块对应的 `app/src/main/jniLibs/<ABI>/` 目录。发布包包含 `arm64-v8a`、`armeabi-v7a`、`x86` 和 `x86_64`；只需打包应用支持的 ABI，但同一 ABI 下的三个库应保持配套。

### 从应用私有目录加载原生库

如果应用需要在运行时从私有目录加载原生库，可在初始化前调用 `ChatOptions#setNativeLibBasePath(String path)`。请先将当前设备 ABI 对应的三个 `.so` 文件放入该目录。未指定路径时，SDK 从标准库路径加载。

```java
String libraryPath = getFilesDir().getAbsolutePath();
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setNativeLibBasePath(libraryPath);
ChatClient.getInstance().init(getApplicationContext(), options);
```

### 添加项目权限

根据场景需要，在 `/app/src/main/AndroidManifest.xml` 文件中添加如下行，获取相应的设备权限：

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="Your Package"
    android:versionCode="100"
    android:versionName="1.0.0">

    <!-- Agora Chat SDK required start -->
    <!-- 允许程序振动，用于本地通知设置振动 -->
    <uses-permission android:name="android.permission.VIBRATE" />
    <!-- 访问网络权限 -->
    <uses-permission android:name="android.permission.INTERNET" />
    <!-- 麦克风权限，用于语音消息时录制语音，不使用录制语音可以移除 -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <!-- 相机权限，用于图片消息时拍摄图片，不使用拍照可以移除 -->
    <uses-permission android:name="android.permission.CAMERA" />
    <!-- 获取运营商信息，用于获取网络状态 -->
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>
    <!-- Android 12 及以下按业务需要申请读取外部存储权限，用于访问外部存储中的附件 -->
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
    <!-- 访问 GPS 定位，用于定位消息，如果不用定位相关可以移除 -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
    <!-- 允许程序在手机屏幕关闭后后台进程仍然运行 -->
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <!-- Agora Chat SDK required end -->

</manifest>
```

### 防止代码混淆

在 `app/proguard-rules.pro` 文件中添加如下行，防止混淆 SDK 的代码：

```java
-keep class io.agora.** {*;}
-dontwarn io.agora.**
```

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`setNativeLibBasePath`](#从应用私有目录加载原生库) | `ChatOptions` | 设置 SDK 原生动态库所在的应用私有目录。 |
| [`init`](#方法三-动态加载-so-库文件) | `ChatClient` | 使用指定配置初始化 Android SDK，并加载所需动态库。 |
