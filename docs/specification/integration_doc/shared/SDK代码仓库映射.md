# SDK 代码仓库映射

本表依据研发提供的《SDK代码仓库映射.md》整理。表中分支用于定位代码。核实某次发版时，记录该版本实际采用的标签或提交，尤其要区分开发分支当前内容与已发布构建。仓库名链接指向 GitHub，分支名按原始映射保留。

## SDK 5.x

以下为各端的首选查找位置。

| 客户端 | 代码仓库 | 分支线索 | 还需核对 |
| :--- | :--- | :--- | :--- |
| Android | [emclient-android](https://github.com/easemob/emclient-android) | `sdk-5.0` | [emclient-linux](https://github.com/easemob/emclient-linux) 的 `sdk-5.0`，核对实际依赖提交。 |
| iOS | [emclient-ios](https://github.com/easemob/emclient-ios) | `sdk-5.0` | `emclient-linux` 的 `sdk-5.0`，核对实际依赖提交。 |
| Web | [websdk2](https://github.com/easemob/websdk2) | `dev` | 核对导出类型、实现及浏览器或小程序限制。 |
| Flutter | [im_flutter_sdk](https://github.com/easemob/im_flutter_sdk) | `5.1.0` | 核对 Dart 声明、桥接层、异常和事件映射。 |
| HarmonyOS | [emclient_harmony](https://github.com/easemob/emclient_harmony) | `sdk-5.0` | `emclient-linux` 的 `harmony-5.0`。同名分支可能仅大小写不同，按发布提交确认。 |
| React Native | [react-native-chat-sdk](https://github.com/easemob/react-native-chat-sdk) | `5.1.0` | 核对 TypeScript 声明、桥接层、Promise 和事件映射。 |

Web、Flutter、React Native 按本端公开契约和实际实现核实，按研发映射无需直接查 Linux 仓库。未提供 Unity 和 Windows 独立的 5.x 分支，先核实实际产品版本及依赖，不从文档目录推断。

## SDK 4.x

原始映射为远端仓库。若已有本地副本，先核实远端和版本引用与下表匹配。

| 客户端 | 代码仓库 | 分支 | 定位说明 |
| :--- | :--- | :--- | :--- |
| Android | [emclient-android](https://github.com/easemob/emclient-android) | `chatsdk` | 同步查对应的 Linux 核心版本。 |
| iOS | [emclient-ios](https://github.com/easemob/emclient-ios) | `chatsdk` | 同步查对应的 Linux 核心版本。 |
| Web | [websdk](https://github.com/easemob/websdk) | `IMSDK-4.0-dev` | 注意与 5.x 的 `websdk2` 区分。 |
| HarmonyOS | [emclient_harmony](https://github.com/easemob/emclient_harmony) | `dev` | 同步查对应的 Linux 核心版本。 |
| React Native | [react-native-chat-sdk](https://github.com/easemob/react-native-chat-sdk) | `dev` | 使用该版本导出的类型及事件。 |
| Flutter | [im_flutter_sdk](https://github.com/easemob/im_flutter_sdk) | `flutter2_stable` | 使用该版本 Dart 接口。 |
| Unity | [emclient-unity](https://github.com/easemob/emclient-unity) | `new` | 从 `UnityChatDemo/Assets/AgoraChat/AgoraChat` 查 C# 源码，同时查 Linux 核心版本。 |
| Windows | [emclient-unity](https://github.com/easemob/emclient-unity) | 同 Unity | 按 Unity 的公开接口和底层实现核对，再确认 Windows 的包版本、平台条件和示例。 |

Android、iOS、HarmonyOS、Unity、Windows 需要同时查本端封装与 [Linux 核心仓库](https://github.com/easemob/emclient-linux)。4.x 对应的核心分支未指定，优先查依赖清单、构建记录或研发提供的提交。不要套用 5.x 分支。底层实现用于解释行为，本端可调用的名称、参数和回调以公开封装为准。

## 推送相关仓库

uniapp 推送查 [uniapp-push](https://github.com/easemob/uniapp-push/tree/dev/) 的 `dev` 分支。涉及离线推送或服务端逻辑时，同时阅读 [推送代码库](推送代码库.md)，按实际调用链确认范围。

## 使用前核对

1. 先按仓库远端地址识别项目。示例工作区 `D:\Easemob\Github_Library_Summary\sdk_im` 中，Linux 克隆的候选目录为 `easemob_client_linux/emclient-linux`，其他目录通常与仓库同名。目录名只能作为查找线索。
2. 核对基线和目标引用指向的提交。可使用 `git rev-parse --verify <引用>^{commit}`、`git diff --name-status <基线> <目标>` 和 `git show <目标>:<文件路径>` 只读查看，无需切换正在开发的 SDK 分支。
3. 将端、版本、仓库、提交、文件和关键符号记录在内部核对结果中。若本地配置异常、权限不足或提交缺失，改查可用的同版本资料，并注明仍无法核实的实现细节。
