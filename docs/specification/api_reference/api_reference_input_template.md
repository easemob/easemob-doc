# SDK 发版前中英文 API 注释提审规范与模板（双文件方案）

**研发按客户端提交原稿，审校人员直接修改“本版中英文注释”，另存为修订稿后返回。** 研发用 AI 对比原稿和修订稿，决定哪些改动合入源码。研发无需制作跨客户端汇总清单。

适用于 Android、iOS、Web、HarmonyOS（鸿蒙）、Flutter、React Native、Unity 和 Windows SDK。Unity 与 Windows 共用一套 C# API 时，合交一份文档。注释写法遵循[《环信 API Reference 中英文注释写作规范》](api_reference_specification_optimized.md)。

- **研发提审**　[文件命名与交付](#delivery) · [提取变更](#extract) · [复制空白模板](#template) · [Unity/Windows 版本信息](#unity-header) · [Android 示例](#sample)
- **审校人员**　[如何修改和返回](#review) · [选用汇总模板](#summary) · [用 AI 检查跨端一致性](#cross-platform)
- **研发接收**　[判断哪些改动可以导入](#import) · [AI 对比提示词](#compare-prompt) · [AI 导入提示词](#import-prompt)

<a id="delivery"></a>

## 一、研发如何送审，审校人员如何返回

### 按客户端准备原稿

同一名研发负责多个客户端时，按**客户端和 SDK 版本**分别生成 UTF-8 编码的 Markdown 原稿。每份文件保留自己的版本信息、变更清单和详情，API 编号均可从 A01 开始。跨文件引用时带上客户端和版本，例如 `Android 5.0.0 · A01`。

Unity 和 Windows 共用同一套公开声明和注释时，共用一份文档。例如，八个客户端同时提审一个版本，Unity 和 Windows 共用一份，共提交七份原稿。以下版本号仅为命名示例。

| 客户端 | 代码仓库 | 提审原稿文件名示例 |
| --- | --- | --- |
| Android | `emclient-android` | `API_Review_Android_5.0.0_Original.md` |
| iOS | `emclient-ios` | `API_Review_iOS_5.0.0_Original.md` |
| Web | `websdk2` | `API_Review_Web_5.2.0_Original.md` |
| HarmonyOS | `emclient_harmony` | `API_Review_HarmonyOS_1.17.0_Original.md` |
| Flutter | `im_flutter_sdk` | `API_Review_Flutter_4.25.0_Original.md` |
| React Native | `react-native-chat-sdk` | `API_Review_ReactNative_1.6.0_Original.md` |
| Unity / Windows | `emclient-unity` | 同版本用 `API_Review_Unity_Windows_1.4.2_Original.md`，不同版本用 `API_Review_Unity_1.4.2_Windows_1.3.2_Original.md`。 |

只有一端发版时，用该端名称和版本。若 Unity 与 Windows 的目标源码中，同一 API 的公开声明或注释已不同，则分别使用 `API_Review_Unity_1.4.2_Original.md` 和 `API_Review_Windows_1.3.2_Original.md`。仅版本号不同、注释仍共用时无需拆分。

### 一份原稿如何往返

| 交接环节 | 文件名示例 | 操作 |
| --- | --- | --- |
| 研发提交 | `API_Review_Android_5.0.0_Original.md` | 研发从固定提交提取注释，留存原稿不变，将这份文件发给审校人员。 |
| 审校返回 | `API_Review_Android_5.0.0_Reviewed.md` | 审校人员完成修改后，将文件名末尾的 `Original` 改为 `Reviewed`，另存并返回完整修订稿。 |

如需重新提审，研发从新的待发布提交提取原稿，文件名加上轮次，例如 `API_Review_Android_5.0.0_R2_Original.md`。审校人员另存为 `API_Review_Android_5.0.0_R2_Reviewed.md`。已有 API 沿用原编号，新增条目单独编号。研发只对比同一轮的两份文件。

### 多个客户端如何一起交付

单份文件可以直接发送。多份原稿可以放在同一文件夹中，也可以打包成 ZIP。仅提交本次涉及的客户端。无需为未涉及的客户端准备空文件，也无需附汇总表。

以下示例以日期作为批次标识。返回时保留原批次和文件名前缀。各端可以一起返回，也可以分批返回，未收到修订稿的客户端继续等待审校。

```text
API_Review_20261227_Original.zip
├── API_Review_Android_5.0.0_Original.md
├── API_Review_iOS_5.0.0_Original.md
└── API_Review_Unity_1.4.2_Windows_1.3.2_Original.md

API_Review_20261227_Reviewed.zip
├── API_Review_Android_5.0.0_Reviewed.md
├── API_Review_iOS_5.0.0_Reviewed.md
└── API_Review_Unity_1.4.2_Windows_1.3.2_Reviewed.md
```

<a id="review"></a>

### 审校人员只需做三件事

1. 打开每份 `_Original.md`，结合公开声明、行为变化和旧版对照，阅读各条中英文注释。需要跨端对照时，可用[附录四](#cross-platform)从原稿生成[附录三](#summary)中的清单，供自己参考。
2. 只修改 **本版中英文注释** 下的代码块，直接写入最终表述。只改中文时保留完整英文，反之亦然。保留语言标记、注释格式和代码块边界。
3. 使用“另存为”，将文件名末尾的 `_Original.md` 换成 `_Reviewed.md`，其余部分保持不变。返回完整文件，包括未修改的条目。即使全文无需修改，也按此规则另存并返回。

保留版本信息、变更清单、编号、顺序、源码位置、公开声明及旧版对照。无需填写修改原因、审校意见或逐条标记通过。

<a id="extract"></a>

## 二、研发如何准备提审原稿

### 确定提审范围

以**上一正式发布版本**为基线，与本次待发布的固定提交进行比较。首次发布时覆盖全部公开 API。维护分支使用该版本线的上一正式版。不要只比较最后一次提交。

| 本次变更 | 应提交的内容 |
| --- | --- |
| 新增公开 API | 完整声明及中英文注释。新增类须覆盖其新增的公开构造器、方法、属性、字段等，不能只交类注释。 |
| 修改名称、签名、参数或行为 | 记录前后差异和对调用者的影响。即使注释未同步修改，也要列出受影响的 API，标明“注释未更新”或说明原注释为何仍适用。 |
| 仅修改注释 | 只改中文、只改英文、修正链接或调整公开示例均需提交。保留另一种语言的完整原文，便于核对。 |
| 废弃、重命名或移除 | 标明旧名称、替代项和迁移方式。重命名前后放在同一条。已移除项保留旧声明及旧注释，注明“本版已移除”。 |
| 修改公共类型或生成内容 | 枚举值、常量、类型别名、选项字段、返回对象字段、事件数据、错误码表等均须覆盖。公共定义只摘录一次，列出受影响的接口并互相引用。 |

**按可独立审校的公开声明编号。** 每个重载单列一条。方法内的多个参数、返回值和异常合并在该方法下，列出具体改动项。类名或类注释有变动时，单列类级条目。未变化的成员不重复提交。排除私有实现、内部适配层、测试代码及不影响展示的纯格式调整。

### 从代码库提取

1. **固定版本。** 记录仓库、分支、基线标签或提交号、待发布提交号。中英文分开维护时，两种语言分别记录来源和版本，并确认对应同一批公开声明。
2. **找全变更。** 将公开 API 清单与代码差异交叉核对，同时检查文档注释、类型定义、文档生成配置和错误码数据。定义未改但行为有变时，由研发补列。新增而无注释的 API 也要出现在清单中。
3. **按符号配对。** 使用模块、所属类型、完整名称和参数类型定位。同名重载、不同命名空间的类型不得合并。对不同语言分支，按公开签名配对，不按文件行号配对。
4. **提取完整原文。** 复制本版完整公开声明和中英文文档注释，去掉方法体。保留注释标签、链接、列表、示例代码、默认值及废弃标记。同一 API 的中英文注释统一放在一个代码块中。源码中已有双语注释块的，按原顺序整块复制。中英文分开维护的，按公开签名配对后，将两份原文连续放入同一个代码块。保留各语言的来源、原有缩进和换行，方便导入时准确定位。
5. **突出本次变化。** 摘要用一句话说清改了什么。修改项在本版完整原文之后附上旧版有变化的中英文原句，并标出所在参数或段落。签名有变时另附完整旧签名。只改一种语言时，在旧版对照中注明另一种语言未变。不要用差异片段替代本版完整注释。
6. **保留真实状态。** 某种语言缺失时在“待确认事项”中注明缺失的语言，两版签名不一致时并列展示并说明。研发提取原文时不要自行翻译、润色或猜测默认值。补齐后从新提交重新提取。

### 各端只需调整提取来源

| 平台 | 从哪里提取、额外核对什么 |
| --- | --- |
| Android | 从公开 Java 声明提取完整文档注释，保留 `\~chinese`、`\~english` 和废弃标记。按参数类型区分重载。 |
| iOS | 从公开头文件提取两种语言、完整选择子、可空标记、错误输出参数及完成块签名。 |
| HarmonyOS（鸿蒙） | 从公开 ArkTS 声明和对应的英文维护来源提取。核对实际返回类型。找不到英文来源时明确标注。 |
| Flutter | 从 Dart 公开导出项提取连续的 `///` 注释，保留 `~english`、`~chinese` 和各自的 `~end`，同时保留命名参数和默认值。 |
| React Native | 从同一发布版本的英文源码与中文注释分支分别提取，标注两个提交号。对象参数还需检查公开类型字段。 |
| Web | 从公开 JSDoc 提取 `[zh-CN]`、`[en-US]` 和 `@example` 等内容。若错误码有变，附上生成后的中英文变更行及 `api-errors.json` 中对应的操作名。 |
| Unity / Windows | 从目标提交的公开 C# 声明提取 `/** ... */` 完整双语块。保留 `\~chinese`、`\~english`、`@param`、`@return`、链接及废弃标记。核对重载、属性、委托、枚举、可选参数、默认值和回调行为。 |

### Unity/Windows 如何避免重复提取

以 `emclient-unity` 的 `new` 分支目录为例。其他版本按相应提交中的实际目录定位。

| 来源 | 提取或核对方式 |
| --- | --- |
| `AgoraChatSDK/AgoraChat/` | 从主源码提取公开 C# 声明及注释。查看 `SDKClient.cs` 的 `SdkVersion`，核实本次 Unity 对外版本。 |
| `UnityChatDemo/Assets/AgoraChat/AgoraChat/` | 核对主源码对应的镜像文件。相同内容不重复编号，发现差异时先确认发布所用的内容。 |
| `Win_SDK/Distribute/` | 核对 Windows 目标包的版本及构建来源。环信包可参考 `chat_sdk.nuspec`，同时核实实际发布记录。 |
| `AgoraChatSDK/CWrapper/` | 必要时核对平台实现、参数生效范围和回调路径。内部桥接接口不作为公开 C# API 提交。 |
| `backup/` | 排除历史备份。 |

分别比较 Unity、Windows 各自的上一正式版和待发布提交，再合并两端的变更清单。共用声明按完整签名去重。若旧版内容不同，在同一条目下分别标明两个平台的旧版对照。仅一端发生变化时，写明是哪一端发生了什么变化。两端共用的本版中英文注释仍只放一份。

<a id="template"></a>

## 三、可复制的 Markdown 模板

研发复制下方模板，替换花括号内的提示。每个 API 复制一行清单和一个详情条目，同步更新编号与锚点。按清单顺序排列详情。注释内含 Markdown 代码块时，外层围栏要比内部最长的反引号序列更长。

- 新增 API 省略旧版位置和旧版对照。已移除的 API 只保留旧声明、旧注释及迁移说明，标明“本版已移除”，省略“本版中英文注释”。
- 中英文分开维护时，在同一条目内注明两处源码位置，双语注释仍放在同一个代码块中。
- 某端没有公开变更时可省略该文件。若需明确说明该端已核对，在版本信息后注明“本版无公开 API 或中英文注释变更”，省略空清单和详情。

`````markdown
# {平台} SDK {版本} 中英文 API 注释 Review

> **审校说明**　请只修改“本版中英文注释”下的代码块，保留完整的中英文注释、其他内容和文档结构。无需说明修改原因。审校完成后，将文件名末尾的 `_Original.md` 改为 `_Reviewed.md`，另存并返回完整文件。全文无修改时也请另存并返回。

| 项目 | 内容 |
| --- | --- |
| 研发联系人 / 提审日期 | {姓名} / {YYYY-MM-DD} |
| 仓库 / 分支 | `{仓库}` / `{分支}` |
| 比对范围 | `{上一正式版标签或提交}` → `{待发布提交}` |
| 双语来源 | {同一源码块，或在此列出两种语言的来源及比对范围} |
| 变更概况 | 共 {总数} 条。{简述本次变更范围} |

## 变更清单

| 编号 | 公开 API | 变更类型 | 涉及语言 | 改动位置与摘要 |
| --- | --- | --- | --- | --- |
| [A01](#a01) | `{所属类型.名称(参数类型)}` | {新增、修改、仅注释、废弃、重命名或移除} | {中文、英文或双语} | {具体参数、字段或段落及变化} |

## 变更详情

<a id="a01"></a>

### A01 · `{所属类型.名称(参数类型)}`

- 源码位置：`{仓库相对路径}`，本版 L{起止行}，旧版 L{起止行}。
- 适用平台：{仅在适用范围或行为有差异时填写，如“仅 Windows 独立 SDK”或“Unity 与 Windows 均支持，回调线程不同”，其余情况删除此行}
- 行为变化：{改动前后对调用者的影响，或“仅修改注释，行为不变”}
- 待确认事项：{需确认的事实、缺失内容或“无”}

**本版公开声明**

````text
{完整声明，包含实际参数、类型、默认值和返回类型，省略函数体}
````

**本版中英文注释**

````text
{从代码库提取的完整中英文文档注释，保留原有语言标记、顺序和格式}
````

**旧版对照 · {具体改动位置}**

````text
{签名变化时放入旧签名}
{本次改动所涉及的旧版中英文原句}
````
`````

<a id="unity-header"></a>

### Unity/Windows 合交时的版本信息

用下方内容替换通用模板中从标题到版本信息表的部分，后面的变更清单和详情沿用通用模板。两端的版本、基线和待发布提交分别核实。共用提交时可以填写相同的提交号。

```markdown
# Unity 1.4.2 / Windows 1.3.2 SDK 中英文 API 注释 Review

> **审校说明**　请只修改“本版中英文注释”下的代码块，保留完整的中英文注释、其他内容和文档结构。无需说明修改原因。审校完成后，将文件名末尾的 `_Original.md` 改为 `_Reviewed.md`，另存并返回完整文件。全文无修改时也请另存并返回。

| 项目 | 内容 |
| --- | --- |
| 研发联系人 / 提审日期 | {姓名} / {YYYY-MM-DD} |
| 仓库 | `emclient-unity` |
| Unity 版本 / 分支 | 1.4.2 / `{Unity 分支}` |
| Unity 比对范围 | `{Unity 上一正式版标签或提交}` → `{Unity 待发布提交}` |
| Windows 版本 / 分支 | 1.3.2 / `{Windows 分支}` |
| Windows 比对范围 | `{Windows 上一正式版标签或提交}` → `{Windows 待发布提交}` |
| 双语来源 | 同一 C# 文档注释块 |
| 变更概况 | 共 {去重后的条目数} 条。{简述共用变更和平台差异} |
```

<a id="sample"></a>

## 四、Android 提审与对比示例

以下两条取自 `emclient-android` 的同一次历史提交，演示原稿中的变更清单和注释原文。示例末尾用一处模拟修订说明如何核对审校结果。实际发版时填写正式版本、联系人、提审日期及完整比对范围。

### Android SDK · 聊天室会话配置注释 Review

> **审校说明**　请只修改“本版中英文注释”下的代码块，保留完整的中英文注释、其他内容和文档结构。无需说明修改原因。审校完成后，将文件名末尾的 `_Original.md` 改为 `_Reviewed.md`，另存并返回完整文件。全文无修改时也请另存并返回。

| 项目 | 内容 |
| --- | --- |
| 研发联系人 / 提审日期 | 示意稿，略 |
| 仓库 / 分支 | `emclient-android` / `sdk-5.0` 历史提交 |
| 比对范围 | `abacc1383` → `9a1297db0` |
| 双语来源 | 同一 Java 文档注释块 |
| 变更概况 | 共 2 条，均为双语注释修正。方法签名、默认值和实现均未改变。 |

#### 变更清单

| 编号 | 公开 API | 变更类型 | 涉及语言 | 改动位置与摘要 |
| --- | --- | --- | --- | --- |
| [A01](#a01) | `EMOptions.setEnableChatroomConversation(boolean)` | 仅注释 | 双语 | 概述和参数改为说明本地会话列表是否包含聊天室会话，补充不受影响的行为。 |
| [A02](#a02) | `EMOptions.isEnableChatroomConversation()` | 仅注释 | 双语 | 概述和返回值与 A01 同步，说明两个布尔值各自表示的状态。 |

#### 变更详情

<a id="a01"></a>

##### A01 · `EMOptions.setEnableChatroomConversation(boolean)`

- 源码位置：`hyphenatechatsdk/src/com/hyphenate/chat/EMOptions.java`，本版 L1917–1940，旧版 L1917–1936。
- 行为变化：仅修改注释，行为不变。原注释将选项描述为控制是否创建会话。本版说明该选项控制本地会话列表的显示范围，不影响会话创建、存储或消息收发。
- 待确认事项：无。

**本版公开声明**

````java
public void setEnableChatroomConversation(boolean enableChatroomConversation)
````

**本版中英文注释**

````java
/**
 * \~chinese
 * 设置获取本地会话列表时是否包含聊天室会话。
 *
 * 该配置不控制聊天室会话的创建或存储，也不影响聊天室消息的正常收发。
 *
 * 需要在调用 {@link EMClient#init(Context, EMOptions)} 之前进行设置。
 *
 * @param enableChatroomConversation 获取本地会话列表时是否包含聊天室会话：
 * - `true`：是。本地会话列表中包含聊天室会话。
 * - （默认）`false`：否。本地会话列表中不包含聊天室会话。
 *
 * \~english
 * Sets whether to include chatroom conversations in the local conversation list.
 *
 * This configuration neither controls the creation or storage of chatroom conversations, nor does it affect normal chatroom message delivery.
 *
 * This method must be called before {@link EMClient#init(Context, EMOptions)} is called.
 *
 * @param enableChatroomConversation Whether to include chatroom conversations in the local conversation list:
 * - `true`: Yes. Include chatroom conversations.
 * - (Default)`false`: No. Do not include chatroom conversations.
 */
````

**旧版对照 · 概述、调用顺序及 `enableChatroomConversation` 参数**

````text
* 设置是否为聊天室消息创建会话。

* @param enableChatroomConversation 是否为聊天室消息创建会话：
* - `true`：创建。收发聊天室消息时会创建对应的聊天室会话；
* - （默认）`false`：不创建。

* Sets whether to create a conversation for chatroom messages.

* As for the call sequence, this method comes before {@link EMClient#init(Context, EMOptions)}.

* @param enableChatroomConversation Whether to create a conversation for chatroom messages:
* - `true`: A chatroom conversation is created when chatroom messages are sent or received.
* - (Default)`false`: No chatroom conversation is created.
````

<a id="a02"></a>

##### A02 · `EMOptions.isEnableChatroomConversation()`

- 源码位置：`hyphenatechatsdk/src/com/hyphenate/chat/EMOptions.java`，本版 L1948–1963，旧版 L1944–1959。
- 行为变化：仅修改注释，行为不变。本版说明读取的是本地会话列表是否包含聊天室会话的配置值。默认值仍为 `false`。
- 待确认事项：无。

**本版公开声明**

````java
public boolean isEnableChatroomConversation()
````

**本版中英文注释**

````java
/**
 * \~chinese
 * 获取本地会话列表时是否包含聊天室会话。
 *
 * @return 本地会话列表时是否包含聊天室会话：
 * - `true`：是。本地会话列表中包含聊天室会话；
 * - （默认）`false`：否。本地会话列表中不包含聊天室会话。
 *
 * \~english
 * Gets whether to include chatroom conversations in the local conversation list.
 *
 * @return Whether to include chatroom conversations in the local conversation list:
 * - `true`: The conversation list includes chatroom conversations.
 * - (Default)`false`: The conversation list does not include chatroom conversations.
 */
````

**旧版对照 · 概述及 `@return`**

````text
* 获取是否为聊天室消息创建会话。

* @return 是否为聊天室消息创建会话：
* - `true`：创建。收发聊天室消息时会创建对应的聊天室会话；
* - （默认）`false`：不创建。

* Gets whether to create a conversation for chatroom messages.

* @return Whether to create a conversation for chatroom messages:
* - `true`: A chatroom conversation is created when chatroom messages are sent or received.
* - (Default)`false`: No chatroom conversation is created.
````

### 收到修订稿后，研发会看到什么

假设审校人员打开 `_Original.md`，保留 A01 的全部内容，只在 A02 的中文 `@return` 中删去一个多余的“时”，然后另存为 `_Reviewed.md` 并返回。研发用 AI 对比两份文件，得到以下结果。

**共 2 条，修改 1 条，未改 1 条。** A02 仅修改中文，英文和公开声明保持不变。

| 编号 | 位置 | 提审原稿 | 审校修订稿 | 供研发判断 |
| --- | --- | --- | --- | --- |
| A02 | 中文 `@return` 首句 | 本地会话列表时是否包含聊天室会话： | 本地会话列表是否包含聊天室会话： | 删去多余的“时”，未改变返回值含义。 |

这张表由 AI 根据文件差异生成，审校人员无需填写。A01 在本次发版中改过注释，但审校期间没有再次修改，因此不列入本次导入清单。

<a id="import"></a>

## 五、研发如何确认和导入

### 先核对审校期间的修改

收到 `_Reviewed.md` 后，用[附录一](#compare-prompt)将它与研发留存的同一轮 `_Original.md` 做全文对比。**以“本版中英文注释”代码块内的差异作为候选修改。** 其他位置的变化单独列出供研发核实，不导入源码。“旧版对照”只用于了解发版变更。

多份文件按批次、客户端、版本和轮次配对。先去掉文件名末尾的 `_Original.md` 或 `_Reviewed.md`，再核对剩余名称和文件内的版本信息。对于 Unity/Windows 合交稿，核对两个版本和两组提交。未配对的文件单独列出，不影响其他已配对文件的处理。

两份文件内容一致时，无需导入。有修改时，研发逐项判断是否采纳，尤其注意默认值、取值范围、返回值、调用顺序、异常和回调等技术事实。有疑问时，按编号与审校人员确认。没有疑问时，直接指定客户端、版本、编号和采纳范围，无需另填表格。

### 再核对当前源码

使用[附录二](#import-prompt)导入前，按仓库、模块、所属类型和完整签名定位当前声明。行号仅用于辅助定位。先排除签名变化、来源不明和缺失条目，再根据下表处理。

| 核对结果 | 如何处理 |
| --- | --- |
| 修订稿与提审原稿一致 | 跳过。即使当前源码已变化，也保留源码现状。 |
| 修订稿有改动，当前源码仍与提审原稿一致 | 仅导入研发确认的注释修改。 |
| 当前源码已包含研发确认的修改 | 跳过已应用的内容，避免重复修改。 |
| 当前源码另有改动，与原稿和拟导入内容均不一致 | 保留现状，列出三方差异，交由研发判断。 |
| API 已删除、签名变化、重载无法区分或来源无法核实 | 暂停该条，报告原因，不按旧行号写入。 |

中英文分开维护时，按原稿记录的来源分别核实两处注释，用各自的原生格式写回。涉及生成内容时，修改可维护的源文件，按项目流程重新生成并核对结果。导入后检查 Git 差异，确保只改了已确认的注释，保留工作区已有的其他修改。

**按仓库分别导入。** 导入 Unity/Windows 共用注释时，先核对主源码和对应镜像。对同一处改动只作一次采纳决定，同步更新两处对应的注释，分别验证。若任一处已有冲突，先保留两处现状并报告差异。不要把 Windows 独立 SDK 的专属说明套用到所有 Unity 平台。

### 研发自查

**送审前**

- [ ] 已固定基线和待发布提交，覆盖全部公开变更。编号、清单、详情和源码位置一一对应。
- [ ] 每个在用 API 的中英文注释都在同一代码块内。缺失内容或未确认的事实已标出。
- [ ] 已预览 Markdown，检查代码块、链接和表格。已留存原稿，送审时只发送 `_Original.md`。
- [ ] 多端原稿按客户端和版本独立命名。Unity/Windows 合交时，已核实两组版本和比对范围，并合并重复条目。

**导入后**

- [ ] 已逐项核对采纳内容、跳过项和冲突项。语言标记、注释标签、代码示例、链接和双语含义正确。
- [ ] 已检查本次 Git 差异，未误改 API 声明、实现、无关文件或已有本地修改。
- [ ] 各仓库已分别检查。Unity/Windows 共用注释与对应源码镜像一致，平台差异已保留。

<a id="compare-prompt"></a>

## 附录一　AI 对比提示词

可对比一对文件，也可一次处理多个客户端。分批收到修订稿时，提供对应批次的原稿和已收到的修订稿。

```text
请只读对比以下 SDK 注释原稿与修订稿，不修改文件或源码。

提审原稿：{一份或多份 _Original.md 的路径，或所在目录}
审校修订稿：{一份或多份 _Reviewed.md 的路径，或所在目录}

1. 按批次、客户端、SDK 版本和轮次配对。去掉文件名末尾的 _Original.md 或
   _Reviewed.md 后名称必须一致。核对仓库、分支、比对范围及双语来源。
   Unity/Windows 合交稿核实两端各自的版本与提交。排除汇总文件。
   单列重复、缺失、版本不符或配对不明的文件。未返回不等于无修改。继续处理其余有效文件对。
2. 在每个有效文件对内对比全文，按编号匹配，用模块、类型、完整签名和源码路径复核。
   不跨文件匹配 A01 等编号。核对适用平台、平台差异和旧版对照。
   检查清单与详情是否对应，单列新增、缺失、重复、签名变化、代码块损坏及
   “本版中英文注释”代码块之外的改动。这些差异只作提示，不纳入源码导入范围。
3. 逐项对比两份文件中“本版中英文注释”代码块内的内容，不使用“旧版对照”
   作为提审原稿。仅忽略确定不影响文档生成和示例含义的格式差异。
   检查语言标记、标签、链接、列表、示例和双语一致性。
4. 按客户端和版本输出修改概况，再汇总已配对的结果。按原稿的独立编号统计总数、
   未改、已改和无法匹配的数量。已改项分为仅中文、仅英文、双语。
   另列修订稿新增项。Unity/Windows 合交稿中的共用条目只计一次。
5. 按修改位置列出差异表，包含客户端、版本、编号、完整 API 名称、语言、位置、修改前原句、
   修改后原句、是否涉及技术事实。多行内容可用代码块展示。
6. 单列行为、权限、调用时序、线程、参数、单位、默认值、返回值、异常、
   错误码、回调和废弃信息等需要研发核实的变化。无法确认时明确标注。
7. 对已完成核对且无变更的文件对，明确说明无需导入。输出结果后停止，由研发决定采纳范围。
```

<a id="import-prompt"></a>

## 附录二　AI 导入提示词

仅在研发已确认采纳范围后使用。可以精确到客户端、版本、语言、标签或句子，例如“仅 Android 5.0.0 · A02 中文 @return 首句”。

```text
请按以下对应关系，将研发已确认的注释修订分别导入相应 SDK 的本地代码库。

文件对：{每组列出批次、客户端、版本、轮次、原稿及修订稿的路径}
目标仓库：{为每组指定本地仓库路径和分支。中英文分开维护时列出两处来源}
采纳范围：{每组列出确认采纳的编号和位置，或明确说明采纳该组全部已核实的修订}

1. 逐组核对文件名、版本、比对范围、目标仓库、当前分支和工作区已有改动。
   不按文件顺序或相同编号跨仓库套用修改，不自行切换分支。
   若配对、目标或采纳范围不明确，跳过并报告该组。继续处理其他有效组。
2. 使用原稿的 API 编号、源码路径、所属类型及完整签名定位当前声明。
   仅从“本版中英文注释”代码块中提取研发确认采纳的差异。
   不将标题、Markdown 围栏、旧版对照、待确认事项写入源码。
3. 针对每条 API 对比提审原稿、修订稿和当前源码。未变或已经应用的内容跳过。
   若源码仍与原稿一致，仅应用确认的改动。若源码另有修改、API 已移除、
   签名变化、来源不明或条目异常，跳过该条，列出冲突，不覆盖现有内容。
4. 中英文分别维护时先核对两个来源，再将对应语言写回各自位置。
   保留原有注释语法、缩进、换行、语言标记和未采纳的原文。
   不修改公开声明或实现，不直接覆盖生成文件，不补写未经确认的内容。
   Unity/Windows 共用条目按同一处修改处理。先核实目标版本、适用平台、主源码及镜像，
   再同步更新 AgoraChatSDK/AgoraChat/ 与 UnityChatDemo/Assets/AgoraChat/AgoraChat/
   中对应的文档注释。任一处存在冲突时，两处都跳过并报告。不要改动备份或打包文件。
5. 分仓库对比导入前后的工作区差异，检查 Git diff、标签、链接、示例、双语和镜像一致性。
   按项目实际条件执行必要的文档检查。说明已执行和未能执行的检查。
6. 按仓库、客户端、版本和编号报告已应用、已存在、未修改及冲突项，列出变更文件和需研发判断的问题。
   仅修改本地工作区，不自动暂存、提交、推送或创建 PR。
```

