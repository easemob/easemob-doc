# 文档格式规范

本文档用于统一文档站中 Markdown 文档的写法。

## 图片

图片主要用于以下场景：

- 界面操作说明；
- 架构或流程展示；
- 结果示意；
- 产品效果展示。

### 本地图片

文档站中的本地图片通常存放于 `.vuepress/public/images` 目录下。引用时路径以 `/images` 开头。

常见写法如下：

```md
![img](/images/android/sendandreceivemsg.png)
```

或者

```html
<img src="/images/android/sendandreceivemsg.png" />
```

### 外链图片

当图片不在文档仓库内，而在外部可稳定访问的地址上时，可直接使用完整 URL。

示例如下：

```html
<img src="https://raw.githubusercontent.com/StevieJiang/Chatroom-UIkit-Design-Guide/main/Doc%20Image/cruk245.png" width="440" />
```
使用建议：

- 外链图片仅在无法纳入仓库统一管理时使用。
- 优先保证来源稳定，避免使用临时地址。
- 
### 图片居中

若使图片居中，需要使用 div 标记对包裹。

示例如下：

```html
<div style="text-align: center">
  <img src="/images/callkit/android/beginner_guide.png" width="350" />
</div>
```

### 修改图片大小

需要控制图片显示大小时，使用 `width` 属性。

示例如下：

```html
<img src="/images/callkit/android/beginner_guide.png" width="350" />
```

### 图片组与多图展示

同一功能下需要并列展示多个界面状态时，可使用图片组（例如 CallKit 文档），通常使用 `ImageGallery` 和 `ImageItem` 组件展示。

示例如下：

```html
<ImageGallery :columns="2">
  <ImageItem src="/images/callkit/android/1v1_video_caller_invitation.png" title="主叫发起通话邀请" />
  <ImageItem src="/images/callkit/android/1v1_video_ongoing.png" title="通话中" />
</ImageGallery>
```

其中 `columns` 表示每行展示的图片数量。注意单张图不要强行使用 `ImageGallery`。

## 链接

链接分为站内锚点链接、同目录文档链接、跨目录文档链接和外部链接。

### 同一文档内标题链接

用于跳转到当前文档的其他标题。

示例如下：

```md
根据 [创建群组](#创建群组) 时的群组类型 (`EMGroupStyle`) 设置，加入群组的处理逻辑差别如下。
```

使用建议：

- 适合文档中各节的前后引用。
- 锚点文本应与当前页面实际标题一致。

### 同一目录下的其他文档

同目录跳转优先使用相对路径。

示例如下：

```md
如需查看消息相关内容，参见 [消息管理](message_overview.html)。
```

如果要跳转到该文档中的具体标题：

```md
如需查看消息相关内容，参见 [消息管理](message_overview.html#消息存储)。
```

### 不同目录下的文档

1. 跳转到跨目录文档

示例如下：

```md
详见 [创建应用](/product/console/app_create.html)。
```

2. 跳转到跨目录文档中的具体标题：

```md
详见 [服务端发消息 API](/document/server-side/message_single.html#发送文本消息)。
```

### 整篇文档链接

例如，小程序中的（\v4\applet） group_manage.md 文档整篇引用 Web 端的（\v4\web）group_manage.md，需要在小程序的 group_manage.md 文档中添加如下内容即可：

```md
---
{
    pageUri: "/v4/web/group_manage.html",
    title: "创建和管理群组"
}
---
```

### 外部链接

示例如下：

```md
登录 [环信控制台](https://console.easemob.com/user/login)。
```

### 注意

1. 若添加某个文档或同一文档的标题的链接，链接若包含大写的英文单词或字母，在链接中要小写，例如，若添加 push_fcm.html 中的 “步骤四 FCM 推送集成” 的链接，应写为 “#步骤四-fcm-推送集成”
2. 若标题中既有英文单词也有中文，且二者之间有空格，则添加标题链接时，空格应转化为-，例如，标题为 “测试 FCM 推送”，其链接应写为“#测试-fcm-推送”
3. 若标题中存在空格，该标题的链接中，空格应转换为 -。例如，“步骤三 上传推送证书”，其链接应写为“#步骤三-上传推送证书”。

## 列表

列表分为无序列表和有序列表：

- 无序列表：信息之间是并列关系。
- 有序列表：信息之间存在执行顺序关系。

### 无序列表

1. 正文中的无序列表

无序列表用于说明条件、特点、注意事项或并列信息。格式为在各项前添加 - 

示例如下：

```md
开始前，请确保完成以下操作：
- 有效的开发者账号
- 已创建应用
- 已获取 App Key
```

2. 表格中的无序列表

表格中的无序列表格式，需要在各项前添加 <br/> -。

```md

| 参数| 类型| 是否必需| 描述                   |
| :--------- | :----- | :------- | :-------- ------------------ |
| `username` | String | 是       | 用户 ID，长度不可超过 64 个字节长度。不可设置为空。支持以下字符集：<br/> - 26 个小写英文字母 a-z；<br/> - 26 个大写英文字母 A-Z；<br/> - 10 个数字 0-9；<br/> - “_”, “-”, “.”。 |

```

### 有序列表

有序列表用于操作流程、配置步骤、集成步骤等存在明确先后顺序的内容。
示例如下：

```md
你可以按照如下步骤获取应用的 App Key：

1. 登录控制台。
2. 创建应用。
3. 获取 App Key。
```

## 代码块

### 基本规则

- 所有代码示例使用 fenced code block。
- 必须标注语言类型，便于高亮。
- 示例代码以“可理解、可复用”为目标，不必为了完整而加入大量无关代码。
- 占位值使用明确写法，如 `Your appkey`、`<YourAppToken>`、`{app_name}`。

示例如下：

```java
EMOptions options = new EMOptions();
options.setAppKey("Your appkey");
EMClient.getInstance().init(context, options);
```

### 常用语言标记

客户端/服务端文档中常见的代码语言如下：

| 平台或场景 | 代码语言 |
| :-- | :-- |
| Android | `java` |
| iOS | `swift` / `objectivec` |
| Web | `javascript` |
| HarmonyOS | `typescript` |
| Flutter | `dart` |
| 小程序 | `javascript` |
| React Native | `typescript` |
| Unity | `csharp` |
| Windows | `csharp` |
| 服务端 RESTful API | 请求 URL 常用 `http`，请求示例常用 `shell`，响应示例常用 `json` |

### 占位值写法

占位值应清楚表达“这里需要替换”，常见写法包括：

- `<YourAppToken>`
- `{app_name}`

使用建议：

- 不要使用含义不清的占位值，如 `xxx`、`123`、`test`。
- 占位值风格在同一篇文档中尽量统一。

### 多语言代码示例

同一功能需要展示多种语言实现时，使用选项卡。

格式如下：

```md
::: tabs#code

@tab Java

```java
// code here
```

@tab Kotlin

```kotlin
// code here
```

:::
```

示例如下：

[群组 @ 消息 中发送消息部分](https://doc.easemob.com/document/android/group_@.html#发送消息) 展示 Java 和 Kotlin 两种代码语言，可以用选项卡的方式实现。


发送方 @ 用户发送消息的过程如下示例代码所示。

::: tabs#code

@tab Java

```java
JSONArray atUserList = new JSONArray();
atUserList.put("@User1");
atUserList.put("@User2");
EMMessage msg = EMMessage.createTextSendMessage("@userId 你好", conversationID);
msg.setChatType(EMMessage.ChatType.GroupChat);
// @ 指定用户的消息构造如下。
msg.setAttribute("em_at_list",atUserList);
// 如果要 @ 所有人，ext 可以设置为 ["em_at_list": "ALL"]。
//msg.setAttribute("em_at_list","ALL");
EMClient.getInstance().chatManager().sendMessage(msg);

```

@tab Kotlin

```kotlin
  val atUserList = JSONArray()
  atUserList.put("@User1")
  atUserList.put("@User2")
  val msg = EMMessage.createTextSendMessage("@userId 你好", conversationID)
  msg.chatType = EMMessage.ChatType.GroupChat
  // @ 指定用户的消息构造如下。
  msg.setAttribute("em_at_list", atUserList)
  // 如果要 @ 所有人，ext 可以设置为 ["em_at_list": "ALL"]。
  //msg.setAttribute("em_at_list","ALL");
  EMClient.getInstance().chatManager().sendMessage(msg)

```

:::

### 长代码折叠

当示例代码较长，默认展开会明显影响阅读节奏时，可使用折叠块。

格式如下：

```
::: details app/src/main/res/layout/activity_main.xml 文件中的替换代码

```xml
...
```

适用场景：

- 替换整段 XML、JSON、配置文件；
- 快速开始中的整文件代码；
- 正文只需说明步骤，详细代码作为补充时。

使用建议：

- 短代码不要折叠。
- 折叠标题要明确指出文件名或代码用途，便于用户判断是否需要展开。

## 表格

1. 大多数情况下为 Markdown 表格。
2. 当需要合并单元格、嵌套更复杂结构，或 Markdown 表格无法准确表达时，使用 HTML 表格，例如，推送通知方式中的表格。

HTML 表格示例如下：

<table>
<tbody>
<tr>
<td width="184">
<p><strong>推送通知方式参数</strong></p>
</td>
<td width="420">
<p><strong>描述</strong></p>
</td>
<td width="321">
<p><strong>应用范围</strong></p>
</td>
</tr>
<tr>
<td width="184">
<p>ALL</p>
</td>
<td width="420">
<p>接收所有离线消息的推送通知。</p>
</td>
<td rowspan="3" width="321">
<p>&nbsp;</p>
<p>App 或单聊/群聊会话</p>
</td>
</tr>
<tr>
<td width="184">
<p>MENTION_ONLY</p>
</td>
<td width="420">
<p>仅接收提及某些用户的消息的推送通知。</p>
<p>该参数推荐在群聊中使用。若提及一个或多个用户，需在创建消息时对 ext 字段传 "em_at_list":["user1", "user2" ...]；若提及所有人，对该字段传 "em_at_list":"all"。</p>
</td>
</tr>
<tr>
<td width="184">
<p>NONE</p>
</td>
<td width="420">
<p>不接收离线消息的推送通知。</p>
</td>
</tr>
</tbody>
</table>
<p>&nbsp;</p>

使用建议：

- 能用 Markdown 表格解决时，不要优先写 HTML 表格。
- HTML 表格代码较重，应仅在确有必要时使用。

## 提示、注意与警告

### 正文中的样式

1. 提示

一般情况下，“提示” 用于以下场景中强调对于使用功能 nice to know 的信息：

- 补充前提条件；
- 说明默认行为；
- 说明功能范围、版本要求、数量限制；
- 提供容易忽略但会影响结果的建议。

例如，以下场景中：
- 若一篇集成文档中分章节介绍多个 API，若使用某个 API 需要升级到特定的 SDK 版本、需要在环信控制台或联系商务开通。
- 若一篇集成文档中分章节介绍多个 API，单个 API的默认行为、范围限制、数量限制可以放在“提示”中。例如，最多支持多少成员、哪些平台支持、哪些场景不支持。
- 容易忽略但会影响结果的实现建议。例如，必须在主进程初始化、登录后再做其他操作、建议优先使用某种 UI 展示方式。

“提示”的格式如下所示：

```md
:::tip
需要在主进程中进行初始化。
:::
```

2. 注意

注意适用于对于使用功能 must know 的信息。用户如果忽略或不阅读文档，可能会造成无法正常使用功能、SDK 行为不符预期等可用性问题，例如：

- 会影响正确性、兼容性、配置结果的约束；
- 不遵守会导致行为异常，但通常不涉及严重安全风险的提醒。

示例如下：

```md
:::notice
群聊解散后，所有成员将无法查看历史消息，请提前导出重要记录。
:::
```

3. 警告

警告适用于：

- 高风险操作；
- 可能造成线上故障、无法发消息、无法互通等严重问题；
- 可能给用户带来计费变更的；
- 可能导致数据丢失、隐私泄露、账号风险的行为。

示例如下：

```md
:::warning
确认清除所有聊天记录后，数据将无法找回，请谨慎操作。
:::
```

4. 使用须知

- 提示、注意和警告中不能包含表格和图形。
- 不要滥用提示、注意和警告。过于密集的提示会分散读者的注意力，并打断阅读正文的节奏。
- 应重点突出，简介明了，信息不宜过长。太长的信息难以起到引起读者注意的作用。如果内容过多，请考虑提示格式是否真的必要。
- 有多条注意事项的，整合后放在一个 note 里，而不是分别用 note 包裹。

### 表格中的样式

表格单元格内若需要插入提示、注意或警告，需要添加 `Container` 标记对。

示例如下：

```md
<Container type="notice" title="注意">请确保同一个 app 下，用户 ID 唯一。</Container>
```

## 步骤

集成过程或界面操作流程分步骤进行时，可以添加步骤样式。

常见形式有：

- 二级标题：`## 步骤 1 创建项目`
- 三级标题：`### 步骤 1 创建项目`
- 正文中的步骤：标题下添加步骤

示例如下：

```md
### 步骤 1 创建项目
### 步骤 2 引入 CallKit
### 步骤 3 创建快速开始页面
```

步骤中的描述，若再细分子步骤，使用有序列表继续展开，如 1，2， 3......等。

## 整篇文档引用

若当前文档引用为指定目录的文档，当前文档的格式如下：

```md
---
{
    pageUri: "/document/web/group_manage.html",
    title: "创建和管理群组"
}
---
```

其中 `pageUri` 为引用的文档的相对路径，title 为当前文档的一级标题。

## 代码块折叠

文档中的示例代码比较长，默认需要折叠，用户需要查看时可以点击查看。

折叠采取以下格式： 

```md
::: details + 要展示的文本

::: 
```

例如，[Android 端 CallKit 的快速开始中的步骤三](https://doc.easemob.com/callkit/android/quickstart.html#步骤-3-创建快速开始页面) 中的第二点：

::: details app/src/main/res/layout/activity_main.xml  文件中的替换代码

```xml
<androidx.constraintlayout.widget.ConstraintLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    xmlns:tools="http://schemas.android.com/tools"
    android:id="@+id/main"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:padding="16dp"
    tools:context=".MainActivity">

    <View
        android:id="@+id/statusIndicator"
        android:layout_width="0dp"
        android:layout_height="8dp"
        android:layout_marginTop="16dp"
        android:background="#808080"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toTopOf="parent" />

    <TextView
        android:id="@+id/tvConnectionStatus"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:text="连接状态: 未连接"
        android:textSize="14sp"
        android:textColor="#666666"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toBottomOf="@+id/statusIndicator" />

    <Button
        android:id="@+id/btnLogin"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_marginTop="16dp"
        android:text="登录"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toBottomOf="@+id/tvConnectionStatus" />

    <Button
        android:id="@+id/btnLogout"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:text="登出"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toBottomOf="@+id/btnLogin" />

    <EditText
        android:id="@+id/etPeerId"
        android:layout_width="0dp"
        android:layout_height="50dp"
        android:layout_marginTop="24dp"
        android:hint="对方用户ID"
        android:singleLine="true"
        android:maxLines="1"
        android:imeOptions="actionDone"
        android:inputType="text"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toBottomOf="@+id/btnLogout" />

    <Button
        android:id="@+id/btnSingleVideo"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_marginTop="16dp"
        android:text="发起一对一视频通话"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toBottomOf="@+id/etPeerId" />

    <Button
        android:id="@+id/btnSingleAudio"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:text="发起一对一音频通话"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toBottomOf="@+id/btnSingleVideo" />

</androidx.constraintlayout.widget.ConstraintLayout>
```

:::

## 其他格式

### 界面元素

界面元素，例如，页面名称、按钮名称、字段名称等使用加粗格式。

示例如下：

**创建应用**、**应用管理**。

### 代码元素

代码元素、类名、接口名、参数名、方法名、文件路径、命令、配置项等统一使用反引号括起来。

示例如下：

`EMOptions`、`username`、`npm install`

### 表格中尖括号的替换

表格中若直接写 `<` 和 `>`，容易被解析为 HTML 标签，因此需要转义：

- `<` 写为 `&lt;`
- `>` 写为 `&gt;`


示例如下：

下面的 <ChatUIKitBottomSheetItem> 需要转化为 &lt;ChatUIKitBottomSheetItem&gt;

```md

| 参数              | 描述        |
| :---------------- | :--------- |
| final List&lt;ChatUIKitBottomSheetItem&gt;? morePressActions | 默认 `inputBar` 中提供的 更多按钮菜单项。如不设置会使用默认菜单。自定义`inputBar` 后不生效。|

```

对于类名、方法名和参数名，用 ``将括起来，而无需转移，例如：

```md

| 参数              | 描述        |
| :---------------- | :--------- |
| `final List <ChatUIKitBottomSheetItem>? morePressActions` | 默认 `inputBar` 中提供的 更多按钮菜单项。如不设置会使用默认菜单。自定义`inputBar` 后不生效。|

```

## 推荐用法

- 普通图片用 ![img] 格式，需控宽或居中时用 `<img>`。
- 普通表格优先用 Markdown 表格。
- 多语言代码优先用 `tabs`。
- 长代码优先用 `details` 折叠。
- 表格单元格内多项说明用 `<br/> -`。
- 风险信息按 `tip`、`notice`、`warning` 区分。



