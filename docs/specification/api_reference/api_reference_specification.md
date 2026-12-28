# 环信 API Reference 中英文注释写作规范

本文适用于环信 Android、iOS、Web、HarmonyOS（鸿蒙）、Flutter、React Native、Unity 和 Windows SDK 的公开 API。**各端共用一套内容要求。每个 API 的中英文注释须准确描述目标版本在相应平台上的行为。** 注释标记、链接语法和文档生成方式见[各端格式要求](#platforms)。Unity 和 Windows 共用 C# API，平台差异见[共用注释的写法](#unity-windows)。

通用示例使用 Android Java，依据 `emclient-android` 的 `sdk-5.0` 分支（提交 `a8861663c`）编写。Unity/Windows 专项示例使用 C#。编写其他端的 API Reference 时，使用该端的公开名称、签名、数据类型和调用方式。

## 注释范围

每个对外发布的 API 都必须有中英文说明。发布前应从公开头文件、导出入口或公开 API 清单逐项核对。部分生成器会隐藏缺少注释的成员，仅检查生成页面容易漏项。

| 对象 | 必须说明的内容 |
| --- | --- |
| 类、接口、协议、结构体、类型别名和 `typedef` | 用途、适用场景、关联类型及必要的生命周期要求。 |
| 构造器、函数、方法及其各个公开重载 | 功能、使用前提、参数、结果、可能的错误和副作用。写明各重载的差异。 |
| 常量、枚举及枚举值、属性和字段 | 含义、可读写性、可选性、有效值、默认值及单位。输入对象和返回对象的公开字段均需覆盖。 |
| 监听器、事件、回调类型及事件数据 | 触发条件、接收方、参数含义、注册和移除方式。 |
| 监听器、事件、公开委托、回调类型及事件数据 | 触发条件、接收方、参数含义及结果。需要注册时，说明注册和移除方式。 |

私有方法、内部适配层、测试辅助代码和未对外导出的实现细节不进入公开 API Reference。按各端工具的可见性设置排除内部成员，同时检查公开注释中是否仍有指向内部类型的链接。

## 注释结构速查

先写概述，再根据接口的实际行为补充下列内容。无需为不适用的项目添加空标签。两种语言使用相同的信息顺序。

| 项目 | 读者需要知道什么 |
| --- | --- |
| [概述](#overview) | 这个 API 做什么？ |
| [前提与关联接口](#prerequisites) | 谁可以调用？何时调用？是否阻塞？是否有对应方法？ |
| [注意事项](#notes) | 调用后有哪些影响？谁会收到通知？ |
| [参数](#parameters) | 必须提供什么？允许传什么值？省略或传空会怎样？ |
| [布尔值](#booleans) | 两个值分别执行什么动作或表示什么状态？默认值是什么？ |
| [分页](#pagination) | 如何请求第一页、继续查询和判断结束？ |
| [返回值](#return-values) | 直接返回什么？如何解释空结果、集合和部分成功？ |
| [异步结果与完成回调](#completion) | 如何取得成功结果、进度和失败信息？ |
| [事件回调](#events) | 什么事件会触发通知？谁会收到通知？参数包含哪些信息？ |
| [异常与错误码](#errors) | 失败如何报告？开发者可以如何处理？ |
| [废弃与迁移](#deprecation) | 应改用哪个 API？调用方式有何变化？ |
| [示例代码](#examples) | 如何按正确顺序调用并处理结果？ |

另见[中英文写作要求](#bilingual)、[各端格式要求](#platforms)、[常用中英文句式](#phrases)和[发布前检查清单](#checklist)。

<a id="bilingual"></a>

## 中英文写作要求

1. **先核对事实。** 以目标版本的公开声明、实现、测试和服务端约定为依据。旧注释或其他端的描述与本端不一致时，先核实差异。不得把尚未确认的默认值、限制或线程行为写成保证。
2. **两种语言传达相同的信息。** 逐项核对参数顺序和大小写、权限、否定条件、默认值、单位、边界、错误码、接收方及替代项。两版的示例执行相同操作，仅翻译说明文字。
3. **名称与代码一致。** API 名、参数名、字段名和常量名保持原拼写。正文中的标识符、字面量和取值范围使用代码格式。可跳转的公开符号使用本端链接语法，重载链接写明参数类型。避免在链接指令外再加反引号，以免链接变成纯文本。
4. **术语保持一致。** 同一概念使用同一译法。区分创建者与当前所有者、联系人关系与好友申请、接收方与操作方。不要把“已提交请求”译为“操作成功”。
5. **句子简洁。** 中文使用中文标点，英文使用英文标点。中文与英文标识符、数字之间留一个半角空格。API 名称及代码内的标点按源码保留。

| 中文 | 英文 |
| --- | --- |
| 群组、群主、群组管理员 | group, group owner, group admin |
| 聊天室、聊天室所有者、聊天室管理员 | chat room, chat room owner, chat room admin |
| 联系人、好友申请 | contact, friend request |
| 黑名单、白名单 | blocklist, allowlist |
| 游标、页码、每页条数 | cursor, page number, page size |
| 错误码、错误信息 | error code, error message |

<a id="platforms"></a>

## 各端格式要求

| 平台 | 双语维护与生成 | 注释格式和检查重点 |
| --- | --- | --- |
| Android | 使用 Java 文档注释。先写 `\~chinese`，再写 `\~english`，由 Doxygen 分语言生成。 | 使用 `@param`、`@return`、`@throws`、`@note`、`@deprecated` 和 `{@link …}`。内部说明按工程配置排除，需要时用成对的 `@cond`、`@endcond`。 |
| iOS | 在公开 Objective-C 头文件中完整保留 `\~chinese` 和 `\~english` 两段，按 Doxygen 配置生成。 | 对照完整选择子和形参名。按项目约定使用 `@result` 等标签。区分 `EMError **` 输出参数与完成块中的错误对象，写清结果和错误的可空性。布尔值使用 `YES`、`NO`。 |
| HarmonyOS（鸿蒙） | 在 ArkTS 源码中维护文档注释。现有流程将 `.ets` 转为 `.ts` 后使用 TypeDoc。发布前确认中英文各自的注释来源和生成入口。 | 使用 `@param`、`@returns`，补充说明可用 `@remarks`。核对 `Promise` 成功值、拒绝原因和 `undefined` 的含义。不要直接移植 Java 回调或空值约定。 |
| Flutter | 使用 `///`。依次写 `~english`、`~end`、一行空注释、`~chinese`、`~end`。语言标记单独占行。通过 `gen-apidoc.sh` 过滤，再由 `dart doc` 生成。 | 使用 Dart 方括号引用、`Param` 参数说明及 `**Return**`、`**Throws**` 段落。核对命名参数、可空类型、默认值及 `Future` 的完成结果。 |
| React Native | 对齐同一发布版本的英文源码和中文注释分支，按各自源码从 `src/index.ts` 生成 TypeDoc。 | 使用 `@param`、`@returns`、`@throws` 和可解析的符号链接。对象参数先说明顶层参数，再写各字段及可选性。切换输出语言后仍要检查正文语言。 |
| Web | 同一 JSDoc 中用 `[zh-CN]` 和 `[en-US]` 区分两种语言。公开类型、字段和方法都要检查。 | 受文档脚本检查的公开方法须含 `@example`、`@returns`，每个顶层形参都要有同名的 `@param`。对象字段在类型定义中逐项说明。错误码表按 [Web 错误码维护](#web-errors)生成。 |
| Unity / Windows | 共用 C# 公开声明及文档注释。使用 `/** ... */`，先写 `\~chinese`，再写 `\~english`。按目标版本的文档生成流程检查两种语言的输出。 | 沿用 `@param`、`@return`、`@note`、`{@link …}` 等项目标记。核对重载、属性、可选参数、默认值、枚举、委托、回调及平台差异。 |

<a id="unity-windows"></a>

### Unity/Windows 共用注释的写法

Unity SDK 和 Windows 独立 SDK 共用 C# API。先核对两端各自的发布版本、公开声明和实际实现。共同行为只写一次。若某项能力、参数或限制仅适用于部分平台，在中英文的对应位置写明适用范围。区分 **Unity 应用运行在 Windows 上** 与 **使用 Windows 独立 SDK** 这两种情况。

- **属性和重载。** 属性说明可读写性、取值含义及修改后的影响。每个公开重载分别说明自己的参数和结果。保留泛型类型、可选参数和默认值，核对 `[Obsolete]` 等特性。
- **回调和线程。** 区分一次调用的完成回调与持续接收通知的监听器。先核实具体回调的分发路径。例如，经当前 C# 回调队列分发时，Unity 由 `UnityHelper.Update()` 在主线程处理，Windows 独立 SDK 使用线程池，不保证回到 UI 线程。不要把这项结论扩展到未经核实的其他回调。
- **平台限制。** 限制整个方法时，在概述或注意事项中说明。只限制某个参数时，把限制写在该参数下，避免让读者误以为整个方法不可用。

**C# 示例 · `SDKClient.Logout`**

以下是依据 `emclient-unity` 的 `new` 分支（提交 `15c64772`）编写的注释示例，省略方法体。两种语言都使用公开形参名 `unbindDeviceToken`。移动平台限制只针对解绑参数。

```csharp
/**
 * \~chinese
 * 异步退出登录。
 *
 * @param unbindDeviceToken 退出时是否解绑设备的推送令牌。仅在 Unity 的 Android 和 iOS 平台生效。
 * - （默认）`true`：解绑。
 * - `false`：保留绑定。
 * @param callback 退出登录的结果回调，详见 {@link CallBack}。可选，默认为 `null`。
 * 退出成功时调用 `Success`，失败时调用 `Error` 并提供错误码和错误描述。
 * 若省略此参数，调用方不会通过该回调收到退出结果。
 *
 * \~english
 * Logs the user out asynchronously.
 *
 * @param unbindDeviceToken Whether to unbind the device's push token on logout.
 * This parameter applies only to Unity apps on Android and iOS.
 * - (Default) `true`: Unbind the token.
 * - `false`: Keep the token bound.
 * @param callback The optional callback for the logout result. See {@link CallBack}.
 * The SDK invokes `Success` on success or `Error` with the error code and description on failure.
 * The default is `null`. If omitted, the caller receives no result through this callback.
 */
public void Logout(bool unbindDeviceToken = true, CallBack callback = null)
```

<a id="overview"></a>

## 概述

首句说明 API 的职责或动作。类的概述说明它管理的对象和主要能力。方法的概述说明执行的操作及其对象。英文方法概述通常用第三人称单数动词开头。事件首句使用[事件回调](#events)的写法。

**Android 示例 · `EMGroupManager`**

```java
/**
 * \~chinese
 * 群组管理类，提供创建群组、解散群组和管理群成员等功能。
 *
 * \~english
 * Provides methods for creating and disbanding groups and managing group members.
 */
```

<a id="prerequisites"></a>

## 前提与关联接口

- 说明调用所需的角色、登录或加入状态、初始化顺序、依赖的配置和适用场景。角色之间是“或”还是“且”要写清楚。
- 区分读取现有对象、查询本地数据库与请求服务器。缓存未命中时，说明返回值及获取最新数据的途径。
- 说明方法是同步还是异步。确认调用会阻塞当前线程时，明确写出。仅在确有配对方法时提供双向链接。
- 对有多个重载的方法，说明省略参数时采用的值和行为。

**Android 示例 · `EMChatRoomManager.fetchChatRoomBlackList`**

`EMChatRoom.getBlacklist()` 读取聊天室对象已有的名单。把分页查询的权限、阻塞行为和异步入口写在执行查询的方法上。

```java
/**
 * \~chinese
 * 分页获取聊天室黑名单。
 *
 * 仅聊天室所有者或管理员可调用此方法。
 * 同步方法，会阻塞当前线程。
 * 异步方法见 {@link #asyncFetchChatRoomBlackList(String, int, int, EMValueCallBack)}。
 *
 * @param chatRoomId 聊天室 ID。
 * @param pageNum    当前页码，从 1 开始。
 * @param pageSize   每页期望获取的成员数。取值范围为 `[1, 50]`。
 * @return 当前页黑名单中的成员 ID 列表。
 * @throws HyphenateException 获取黑名单失败时抛出，错误码见 {@link EMError}。
 *
 * \~english
 * Gets the chat room blocklist with pagination.
 *
 * Only the chat room owner or an admin can call this method.
 * This is a synchronous method and blocks the current thread.
 * For the asynchronous method, see {@link #asyncFetchChatRoomBlackList(String, int, int, EMValueCallBack)}.
 *
 * @param chatRoomId The chat room ID.
 * @param pageNum    The page number, starting from 1.
 * @param pageSize   The requested number of members per page. The range is `[1, 50]`.
 * @return The list of blocked member IDs on the current page.
 * @throws HyphenateException If the SDK fails to get the blocklist. See {@link EMError} for error codes.
 */
```

<a id="notes"></a>

## 注意事项

说明会改变用户状态、数据、权限或其他设备行为的操作。多项影响使用列表，分别指出影响对象、触发时机和恢复条件。按本端工具选择提示标签或普通段落，保留必要的空行，并检查提示内容与后续参数表的显示范围。

**Android 示例 · `EMChatRoomManager.blockChatroomMembers`**

```java
/**
 * \~chinese
 * 将成员加入聊天室黑名单。
 *
 * 仅聊天室所有者或管理员可调用此方法。
 * 同步方法，会阻塞当前线程。
 * 异步方法见 {@link #asyncBlockChatroomMembers(String, List, EMValueCallBack)}。
 *
 * @note
 * - 服务器将这些成员移出聊天室。
 * - 被移出的成员收到 {@link EMChatRoomChangeListener#onRemovedFromChatRoom(int, String, String, String)}
 *   回调，移除原因为 {@link EMChatRoomChangeListener#BE_KICKED}。
 * - 在移出黑名单之前，这些成员无法重新加入聊天室。
 *
 * @param chatRoomId 聊天室 ID。
 * @param members    要加入黑名单的成员 ID 列表。
 * @return 更新后的聊天室对象。
 * @throws HyphenateException 添加失败时抛出，错误码见 {@link EMError}。
 *
 * \~english
 * Adds members to the chat room blocklist.
 *
 * Only the chat room owner or an admin can call this method.
 * This is a synchronous method and blocks the current thread.
 * For the asynchronous method, see {@link #asyncBlockChatroomMembers(String, List, EMValueCallBack)}.
 *
 * @note
 * - The server removes these members from the chat room.
 * - Each removed member receives the {@link EMChatRoomChangeListener#onRemovedFromChatRoom(int, String, String, String)}
 *   callback with the reason {@link EMChatRoomChangeListener#BE_KICKED}.
 * - These members cannot rejoin the chat room until they are removed from the blocklist.
 *
 * @param chatRoomId The chat room ID.
 * @param members    The IDs of the members to add to the blocklist.
 * @return The updated chat room object.
 * @throws HyphenateException If the SDK fails to add the members. See {@link EMError} for error codes.
 */
```

<a id="parameters"></a>

## 参数

按声明顺序逐一说明参数。参数名与签名完全一致，包括大小写。泛型参数也应解释。描述对象参数时，先交代对象用途，再在类型定义中说明各字段，通过链接避免重复。

| 核对项 | 写作要求 |
| --- | --- |
| 是否必传 | 区分调用时能否省略和传入的值能否为空。Java 的固定形参必须提供实参，即使该值允许为 `null`。 |
| 空值语义 | 分别核实未传、`null`、`undefined`、空字符串、空数组是否表示使用默认值、清空、保持原值或参数非法。只写本端支持的情况。 |
| 默认值 | 写明何时使用、由 SDK 还是服务端提供，以及默认行为。对象必须提供时，仍可允许字段使用默认值。 |
| C# 可选参数 | 按公开签名写明省略参数时的取值和实际效果。区分 `bool` 默认值、显式传入 `false` 和允许传入 `null` 的情形。平台限制写在对应参数下，见 [Unity/Windows 示例](#unity-windows)。 |
| 取值限制 | 写清合法范围、是否包含边界、单位及越界处理。字符串说明字符集、长度上限及计量方式。列表说明元素类型和数量限制。 |
| 枚举与组合 | 取值有限时用列表逐项说明。位掩码需写明可否组合、组合方式、互斥项以及未选字段的处理方式。 |

**Android 示例 · `EMGroupManager.createGroup`**

`configs` 必须传入非空对象。使用 `new EMGroupConfigs()` 即可采用字段初始值，其中 `maxUsers` 默认为 `200`。该值是此配置类的初始值，不代表所有应用的群成员上限。

```java
/**
 * \~chinese
 * 创建群组。
 *
 * 同步方法，会阻塞当前线程。
 * 异步方法见 {@link #asyncCreateGroup(String, String, String, String[], String, EMGroupConfigs, EMValueCallBack)}。
 *
 * 创建成功后，SDK 更新内存和本地数据库中的群组信息。其他已登录设备可通过
 * {@link com.hyphenate.EMMultiDeviceListener#onGroupEvent(int, String, List)}
 * 收到 {@link com.hyphenate.EMMultiDeviceListener#GROUP_CREATE} 事件。
 *
 * @param groupName  群组名称。不设置时传 `null`。
 * @param avatar     群头像 URL。不设置时传 `null`。
 * @param desc       群组描述。不设置时传 `null`。
 * @param allMembers 群成员 ID 数组，无需包含群主 ID。不能为 `null`。
 * @param reason     邀请成员入群的说明。不设置时传 `null`。
 * @param configs    群组配置，不能为 `null`。各字段的含义和默认值见 {@link EMGroupConfigs}。
 * @return 创建成功的群组对象。
 * @throws HyphenateException 创建失败时抛出。若 `configs` 为 `null`，错误码为 {@link EMError#INVALID_PARAM}。
 *
 * \~english
 * Creates a group.
 *
 * This is a synchronous method and blocks the current thread.
 * For the asynchronous method, see {@link #asyncCreateGroup(String, String, String, String[], String, EMGroupConfigs, EMValueCallBack)}.
 *
 * On success, the SDK updates the group information in memory and local database.
 * Other devices signed in to the same account can receive the {@link com.hyphenate.EMMultiDeviceListener#GROUP_CREATE}
 * event through {@link com.hyphenate.EMMultiDeviceListener#onGroupEvent(int, String, List)}.
 *
 * @param groupName  The group name. Pass `null` to leave it unset.
 * @param avatar     The group avatar URL. Pass `null` to leave it unset.
 * @param desc       The group description. Pass `null` to leave it unset.
 * @param allMembers An array of group member IDs. The group owner's ID is optional. The array cannot be `null`.
 * @param reason     The invitation message. Pass `null` to leave it unset.
 * @param configs    The group configuration. It cannot be `null`. See {@link EMGroupConfigs} for fields and defaults.
 * @return The newly created group.
 * @throws HyphenateException If group creation fails. If `configs` is `null`, the error code is {@link EMError#INVALID_PARAM}.
 */
```

<a id="booleans"></a>

## 布尔值

用无序列表分别描述两个值，按本端代码的大小写书写，并标出已确认的默认值。动作开关用动词开头，英文使用祈使句。状态判断写明每个值代表的状态。可空布尔量另写未设置时的行为。

**Android 示例 · 动作开关 `EMOptions.setAutoLoadAllConversations`**

```java
/**
 * \~chinese
 * 设置登录成功后是否自动将所有会话加载到内存。
 *
 * 请在调用 {@link EMClient#init(Context, EMOptions)} 前设置。
 *
 * @param autoLoadAllConversations 是否自动加载所有会话。
 * - `true`（默认）：自动加载所有会话。
 * - `false`：不自动加载所有会话。
 *
 * \~english
 * Sets whether to load all conversations into memory automatically after a successful login.
 *
 * Set this option before calling {@link EMClient#init(Context, EMOptions)}.
 *
 * @param autoLoadAllConversations Whether to load all conversations automatically.
 * - `true` (default): Load all conversations automatically.
 * - `false`: Do not load all conversations automatically.
 */
```

**Android 示例 · 状态判断 `EMMessage.isOnlineState`**

```java
/**
 * \~chinese
 * 判断服务器下发消息时接收方是否在线。
 *
 * @note
 * 本地数据库不保存该字段。对于从本地数据库读取的消息或从服务器拉取的漫游消息，
 * 该字段默认为 `true`，不能据此判断接收方当时的在线状态。
 *
 * @return 接收方在消息下发时的在线状态。
 * - `true`：接收方在线，或 SDK 使用了默认值。
 * - `false`：接收方离线。
 *
 * \~english
 * Checks whether the recipient was online when the server delivered the message.
 *
 * @note
 * The local database does not store this field. For messages read from the local database
 * or retrieved from the server as message history, the field defaults to `true` and does
 * not establish whether the recipient was online at delivery.
 *
 * @return The recipient's online status at delivery.
 * - `true`: The recipient was online, or the SDK used the default value.
 * - `false`: The recipient was offline.
 */
```

<a id="pagination"></a>

#### 分页的表达

各端的分页表达需要与下面的中英文描述保持一致，取值范围以及具体传入的指按各端的实际情况。

例如，对于 cursor，各端需要描述，首次调用、后续调用、如果返回的是空字符串，表示已获取到最后一页。

1. 页码分页（pageNumber / pageNum + pageSize）

**中文**

```
@param pageNumber 当前页码，从 1 开始。
@param pageSize   每页返回的群组数量。取值范围为 [1, 50]。
                  如果当前页为最后一页，实际返回的群组数量可能小于该值。
```

**英文**

```
@param pageNumber The page number, starting from 1.
@param pageSize   The number of groups to return per page.
                  The value range is [1, 50].
                  If the current page is the last page, the actual number of groups returned may be less than this value.
```

`pageNum` 与 `pageNumber` 含义相同，直接用相同的描述。

2. 游标分页（limit / pageSize + cursor）

**中文**

```
@param limit  每页返回的聊天室数量。取值范围为 [1, 50]。
@param cursor 查询的起始游标位置。
              首次调用时，传入 null 或空字符串，从第一页开始获取数据。
              后续调用时，传入上一页返回的 cursor，获取下一页数据。
              如果返回的 cursor 为空字符串，表示已获取到最后一页。
```

**英文**

```
@param limit  The number of chat rooms to return per page.
              The value range is [1, 50].
@param cursor The cursor position from which to start retrieving data.
              For the first call, pass null or an empty string to retrieve the first page of data.
              For subsequent calls, pass the cursor returned on the previous page to retrieve the next page of data.
              An empty string returned as the cursor indicates that you
              have reached the last page.
```


<a id="return-values"></a>

## 返回值

先说明调用者直接获得什么，再说明特殊情况。英文可用以 “The” 开头的名词短语描述单一结果。涉及条件、空值或多个字段时，用完整句子说明。

| 返回类型 | 写作要求 |
| --- | --- |
| `void` | 不虚构返回数据。若操作异步完成，在回调或异步结果说明中交代成功和失败。文档工具要求返回标签时写明无返回数据。 |
| 布尔值 | 分项说明两个值及各自含义，见[布尔值](#booleans)。 |
| 整数 | 区分计数、状态和错误码。仅当接口有明确约定时，才分项写 `0` 表示成功、`< 0` 表示失败，并链接可查的错误码。 |
| 对象、字符串、集合 | 说明对象含义、空值与空集合的区别、元素类型、顺序及单位。映射类型分别说明键和值。 |
| 批量操作结果 | 区分全部成功、部分成功和全部失败。指出失败项、原因及重试范围从哪里获取。 |
| C# 属性 | 说明读取时获得的值、可能的空值及默认值。可写属性还要说明可赋的值、何时生效及副作用。只读属性不写设置步骤。 |

**Android 示例 · `EMChatRoomManager.fetchChatRoomMuteList`**

```java
/**
 * \~chinese
 * 分页获取聊天室禁言列表。
 *
 * 仅聊天室所有者或管理员可调用此方法。
 * 同步方法，会阻塞当前线程。
 * 异步方法见 {@link #asyncFetchChatRoomMuteList(String, int, int, EMValueCallBack)}。
 *
 * @param chatRoomId 聊天室 ID。
 * @param pageNum    当前页码，从 1 开始。
 * @param pageSize   每页返回的禁言成员数。取值范围为 `[1, 50]`。
 * @return 当前页禁言成员的映射。键为成员 ID，值为禁言时长，单位为毫秒。
 * @throws HyphenateException 获取禁言列表失败时抛出，错误码见 {@link EMError}。
 *
 * \~english
 * Gets a paginated list of muted chat room members.
 *
 * Only the chat room owner or an admin can call this method.
 * This is a synchronous method and blocks the current thread.
 * For the asynchronous method, see {@link #asyncFetchChatRoomMuteList(String, int, int, EMValueCallBack)}.
 *
 * @param chatRoomId The chat room ID.
 * @param pageNum    The page number, starting from 1.
 * @param pageSize   The number of muted members to return per page. The range is `[1, 50]`.
 * @return A map of muted members on the current page. Each key is a member ID,
 *         and the corresponding value is the mute duration in milliseconds.
 * @throws HyphenateException If the SDK fails to get the mute list. See {@link EMError} for error codes.
 */
```

<a id="completion"></a>

## 异步结果与完成回调

一次调用的完成回调说明本次操作的结果。监听器接收的业务事件另按[事件回调](#events)描述。同一操作会产生两类通知时，分别说明谁收到什么。

- **成功**。写明完成条件，成功后获得的对象、字段或无数据的完成信号。区分请求提交、服务器确认和对端收到消息。
- **失败**。写明错误通过哪个回调、错误对象或异步失败路径传递。说明错误码和错误信息分别对应哪个参数。
- **进度与次数**。有进度通知时说明单位、范围和统计对象。仅在接口明确保证时说明回调次数、顺序和线程。
- **异步返回类型**。对于 `Promise` 或 `Future`，说明成功完成时的值以及失败原因。若成功时无数据，直接说明。对于完成块，列明块内每个参数和可空条件。
- **Unity/Windows 回调**。返回 `void` 的方法如果通过 `CallBack` 或 `ValueCallBack<T>` 报告结果，在回调参数下说明成功、失败和可选回调的省略行为。仅在实际提供时描述进度。对 `ValueCallBack<T>` 说明 `T` 的具体含义。

**Android 示例 · `EMChatRoomManager.joinChatRoom(String, EMValueCallBack)`**

```java
/**
 * \~chinese
 * 加入聊天室。
 *
 * 异步方法。若当前用户已在该聊天室中，SDK 仍会触发成功回调。
 * 退出聊天室见 {@link #leaveChatRoom(String, EMCallBack)}。
 *
 * @param roomId   要加入的聊天室 ID。
 * @param callback 加入结果回调。成功时，SDK 通过 {@link EMValueCallBack#onSuccess(Object)} 传入聊天室对象。
 *                 失败时，SDK 通过 {@link EMValueCallBack#onError(int, String)} 依次传入错误码和错误信息。
 *
 * \~english
 * Joins a chat room.
 *
 * This is an asynchronous method. If the current user is already in the chat room,
 * the SDK still invokes the success callback.
 * To leave the chat room, see {@link #leaveChatRoom(String, EMCallBack)}.
 *
 * @param roomId   The ID of the chat room to join.
 * @param callback The completion callback. On success, the SDK passes the chat room object
 *                 to {@link EMValueCallBack#onSuccess(Object)}. On failure, the SDK passes the error
 *                 code and error message to {@link EMValueCallBack#onError(int, String)}, in that order.
 */
```

<a id="events"></a>

## 事件回调

中文首句采用“……回调。”，英文首句采用 “Triggered when …”。随后说明触发条件、操作方、接收方及事件数据。若平台为事件提供独立标题、触发时机和接收方字段，可将这些内容分别写入对应字段。

在监听器说明中提供注册和移除方式。按需说明重复通知、离线补发、跨设备同步和回调线程。区分关系变化与引起变化的操作，例如“新增联系人”和“好友申请被接受”应分别核实。

**Android 示例 · `EMContactListener.onContactAdded`**

使用 `EMContactManager.setContactListener` 注册监听器，使用 `EMContactManager.removeContactListener` 移除监听器。

```java
/**
 * \~chinese
 * 添加联系人回调。
 *
 * 当前用户的联系人列表中新增一名联系人时，SDK 向当前用户发送此通知。
 *
 * @param username 新增联系人的用户 ID。
 *
 * \~english
 * Triggered when a new contact is added to the current user's contact list.
 *
 * The SDK notifies the current user.
 *
 * @param username The user ID of the new contact.
 */
```

<a id="errors"></a>

## 异常与错误码

说明**什么条件导致失败、从哪里取得错误、调用者可以如何处理**。若多种失败需要采取不同措施，逐项列出。对通用错误提供公开的错误类型或错误码表链接。对已知且影响处理方式的错误，直接说明其触发条件和对应错误码。

| 失败路径 | 说明位置 |
| --- | --- |
| 同步抛出异常 | 在异常标签中写明异常类型、触发条件和错误码来源。 |
| 错误输出参数 | 在对应参数中说明失败时的值、可空性及其与返回值的关系。 |
| 完成回调、完成块 | 说明失败分支的签名、错误码、错误信息及成功数据是否可用。 |
| `Promise` 拒绝或 `Future` 以错误完成 | 说明异步失败的错误类型、原因及处理方式。若调用阶段还会同步抛错，分开描述。 |
| 直接返回错误码或部分失败结果 | 在返回值中列出状态、错误码或失败项的读取方式。只有明确支持重试时才提供重试建议。 |

Android 中，`EMGroupManager.createGroup` 的 `configs` 为 `null` 时，调用方应传入有效配置对象后再调用。`EMChatManager.asyncGetConversationsFromDB` 的游标无效时，应检查传入的游标是否来自上一次查询结果。这两处都涉及 `EMError.INVALID_PARAM`，前者通过异常报告，后者通过失败回调报告。

<a id="web-errors"></a>

### Web 错误码维护

Web 的 API Reference 从结构化数据生成错误码表。维护时按以下顺序检查。

1. 在 `src/rest/api-errors.json` 的 `apis.<operation>.errors` 维护 REST 业务错误。需要在文档中展示的本地校验错误写入同一操作下的 `localErrors.<publicMethod>`。
2. 核对请求操作名、公开方法名和配置键。名称不一致时检查 `scripts/api-error-operation-aliases.js` 中的映射。
3. 不要只修改 JSDoc 的 `@throws` 来维护错误码表。有结构化错误条目时，生成器会移除原有的 `@throws` 行并插入表格。
4. 修改错误码配置或生成脚本后，运行 `npm run docs:api:check` 和 `npm run errors:check`，重新生成受影响的中英文页面。检查错误码、含义、HTTP 状态、处理建议和可重试性。

<a id="deprecation"></a>

## 废弃与迁移

根据目标版本的公开声明和发布记录确认废弃状态。保留原有功能、参数和结果说明，使用本端废弃标记，并提供能定位到具体重载的替代链接。若已明确废弃版本、移除计划或迁移差异，一并写出。没有直接替代项时，说明可行的迁移方式。

中文使用“已废弃，请用……代替。”，英文使用 “Deprecated. Use … instead.”。仅推荐其他用法时，不添加废弃标记。

**Android 示例 · `EMChatManager.downloadAttachment(EMMessage)`**

在原方法声明上保留 `@Deprecated`，并在两种语言的注释中使用 `@deprecated`。替代重载增加了下载状态回调参数。

```java
/**
 * \~chinese
 * 下载消息附件。
 *
 * @param msg 包含待下载附件的消息。
 * @deprecated 已废弃，请用 {@link #downloadAttachment(EMMessage, EMCallBack)} 代替。
 *             新增的回调参数用于接收下载进度和结果。不需要回调时传 `null`。
 *
 * \~english
 * Downloads message attachments.
 *
 * @param msg The message containing the attachments to download.
 * @deprecated Deprecated. Use {@link #downloadAttachment(EMMessage, EMCallBack)} instead.
 *             The additional callback reports download progress and the result.
 *             Pass `null` if no callback is needed.
 */
```

<a id="examples"></a>

## 示例代码

- 示例只演示一个明确的任务。交代初始化、登录、必要的变量和调用顺序。示例中的公开方法、重载和参数应与目标版本一致。
- 处理与任务有关的空结果和失败情形。异步调用应在完成后使用结果。不要放入真实凭据、无关的内部实现或被截断的代码。
- 各端发布的 API Reference 使用本端语言，按本端生成器标注代码块。Web 受检公开方法至少给出一个可运行的最小示例，并保留 `@example`。
- Android 注释内的代码块用三个反引号开始和结束，开始标记后写 `java`。在 Markdown 中展示包含该代码块的完整注释时，外层用四个反引号。检查中英文页面是否均显示正确。

**Android 示例 · 在 `EMChatManager.getConversation(String)` 注释中演示读取未读消息数**

````java
/**
 * \~chinese
 * 按会话 ID 获取会话对象。
 *
 * 登录成功后，可读取已有会话的未读消息数。以下代码中的 `conversationId` 为要查询的会话 ID。
 * ```java
 * EMConversation conversation = EMClient.getInstance().chatManager().getConversation(conversationId);
 * if (conversation != null) {
 *     int unread = conversation.getUnreadMsgCount();
 *     System.out.println(unread);
 * }
 * ```
 *
 * @param id 会话 ID。
 * @return 对应的会话对象。若未找到会话，返回 `null`。
 *
 * \~english
 * Gets a conversation by ID.
 *
 * After signing in, you can check the unread message count of an existing conversation.
 * In this example, `conversationId` is the ID of the conversation to look up.
 * ```java
 * EMConversation conversation = EMClient.getInstance().chatManager().getConversation(conversationId);
 * if (conversation != null) {
 *     int unread = conversation.getUnreadMsgCount();
 *     System.out.println(unread);
 * }
 * ```
 *
 * @param id The conversation ID.
 * @return The conversation with the specified ID, or `null` if no conversation is found.
 */
````

<a id="phrases"></a>

## 常用中英文句式

按实际语义选用。表中涉及具体调用条件、数值和角色的句子仅适用于符合这些条件的 API。写入注释时，将可跳转的名称替换为本端公开链接。

| 使用场景 | 中文 | 英文 |
| --- | --- | --- |
| 方法概述 | 获取聊天室详情。 | Gets the chat room details. |
| 方法概述 | 撤回消息。 | Recalls a message. |
| 权限 | 仅聊天室所有者或管理员可调用此方法。 | Only the chat room owner or an admin can call this method. |
| 同步且阻塞 | 同步方法，会阻塞当前线程。 | This is a synchronous method and blocks the current thread. |
| 异步 | 异步方法。 | This is an asynchronous method. |
| 关联方法 | 异步方法见 `asyncFetchPublicChatRoomsFromServer`。 | For the asynchronous method, see `asyncFetchPublicChatRoomsFromServer`. |
| 参数 | `@param reason` 拒绝理由。 | `@param reason` The reason for declining the request. |
| 页码 | `@param pageNum` 当前页码，从 1 开始。 | `@param pageNum` The page number, starting from 1. |
| 每页条数 | `@param pageSize` 每页获取的聊天室数量。 | `@param pageSize` The number of chat rooms to return per page. |
| 游标 | 首次调用时传 `null`。后续调用时传上一页返回的游标。 | Pass `null` for the first call. For subsequent calls, pass the cursor returned on the previous page. |
| 空结果 | 若未找到会话，返回 `null`。 | Returns `null` if no conversation is found. |
| 完成回调 | 成功时，SDK 通过回调传入聊天室对象。 | On success, the SDK passes the chat room object to the callback. |
| 失败回调 | 失败时，SDK 通过回调传入错误码和错误信息。 | On failure, the SDK passes the error code and error message to the callback. |
| 事件回调 | 取消成员的管理员权限回调。 | Triggered when a member's admin privileges are revoked. |
| 废弃 | 已废弃，请用 `downloadAttachment(EMMessage, EMCallBack)` 代替。 | Deprecated. Use `downloadAttachment(EMMessage, EMCallBack)` instead. |

<a id="checklist"></a>

## 发布前检查清单

- [ ] **覆盖范围**　从当前版本的公开 API 清单反查，两种语言都覆盖新增、变更和仍可用的废弃项。内部成员不出现在公开页面。
- [ ] **双语一致**　逐项核对签名、参数顺序、大小写、角色、否定条件、数值、单位、错误码和事件接收方。无漏译、混入另一种语言的说明或过期参数。
- [ ] **参数与分页**　能判断必传、可空、默认值和越界行为。开发者能据此请求第一页、继续查询并正确停止。
- [ ] **结果与事件**　直接返回、异步完成、进度和业务事件各有明确说明。已核对空结果、部分失败、通知对象和注册方式。
- [ ] **错误与迁移**　能够定位错误的发生条件和处理方式。错误码来源正确，废弃标记与声明一致，替代链接指向可用重载。
- [ ] **示例与链接**　示例在所述前提下可用，两种语言的调用逻辑一致。链接指向公开符号，代码块、列表、注意事项和参数表均正确显示。
- [ ] **Unity/Windows**　分别核对目标版本、公开签名和平台行为。中英文都标明了平台限制，属性、可选参数、默认值、回调结果及线程说明与对应构建一致。
- [ ] **发布产物**　按本端流程分别生成并查看中英文页面，核对正文语言、版本及公开符号清单。记录本次核对的 SDK 版本和两种语言的来源。
