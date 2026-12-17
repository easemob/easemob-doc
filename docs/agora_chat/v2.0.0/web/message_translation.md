# 消息翻译

## 功能说明

为方便用户在聊天过程中 **翻译文本消息**，Agora Chat SDK 集成了 Microsoft Azure Translation API，支持以下两种方式：

- 按需翻译：接收方收到文本消息后，将消息内容翻译为目标语言。
- 自动翻译：发送方设置目标语言后，SDK 在发送消息前翻译文本，将原文和译文一起发送给接收方。

如下为按需翻译示例：

<img src="../image/ios/translation.png" width="600" >

## 功能开通

Translation is not enabled by default. To use this feature, you need to subscribe to the **Pro** or **Enterprise** [pricing plan](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and enable it in [Agora Console](https://console.agora.io/).

In [Agora Console](https://console.agora.io/), select your project from the **Project** list at the top of the page. In the sidebar, click **RTC Services**, then click **Open Chat Console** on the **Chat** card. In the Chat Console sidebar, click **Features Overview**. Turn on **Translation**.

单次翻译请求最多支持 10,000 个字符。计费字符数按 **源文本字符数 × 目标语言数量** 计算。例如，将 500 个字符翻译为 4 种语言，计费字符数为 2,000。

## 前提条件

- 示例中的 `client` 已完成 [初始化](initialization.html) 并登录成功，已注册 `ChatManager`，通过 `client.chatManager` 调用消息接口。
- 已 [开通消息翻译服务](#功能开通) ，并了解 Agora Chat API 的 [使用限制](limitation.html) 。
- 目标语言使用服务支持的语言编码，语言范围参见 [翻译语言支持](https://learn.microsoft.com/zh-cn/azure/ai-services/translator/language-support) 。

## 获取翻译服务支持的语言

你可以查询翻译服务支持的语言，并从返回结果中选取目标语言编码。无论是按需翻译还是自动翻译，都需要在翻译前确认目标语言受支持。

已知有效语言编码时，无需在每次翻译前重复查询。

调用 `client.chatManager.getSupportedTranslationLanguages()` 查询支持的语言。

```typescript
// client 为已初始化、注册 ChatManager 并登录的 Web SDK 实例。
const languages = await client.chatManager.getSupportedTranslationLanguages();
for (const language of languages) {
  console.log(language.code, language.name, language.nativeName);
}
```

`getSupportedTranslationLanguages()` 直接返回 `ReadonlyArray<TranslationLanguage>`，每项字段如下：

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `code` | `string` | 语言编码，例如 `zh-Hans`。 |
| `name` | `string` | 语言名称。 |
| `nativeName` | `string` | 该语言的本地显示名称。 |

## 按需翻译

收到文本消息后，可按需将原文翻译为目标语言，并使用结果更新展示。

调用 `translateMessage({ message, targetLanguages })`，传入普通文本消息。该方法可用于发送前或收到后的主动翻译；只返回结果，不修改输入消息，也不更新业务消息缓存。

```typescript
import type { Message } from 'agora-chat';

async function translateTextMessage(message: Message): Promise<void> {
  if (message.type !== 'text') return;
  try {
    const result = await client.chatManager.translateMessage({
      message,
      targetLanguages: ['zh-Hans'],
    });
    const translation = result.translations.find(item => item.to === 'zh-Hans');
    console.log('译文:', translation?.text);
  } catch (error) {
    console.error('翻译失败:', error);
  }
}
```

**按需翻译结果**：`translateMessage()` 返回 `MessageTranslationResult`：

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `translations` | `ReadonlyArray<{ to: string; text: string }>` | 译文条目数组。 |
| `detectedLanguage` | `{ language: string; score: number }（可选）` | 识别出的原文语言及置信度。 |

## 设置自动翻译

创建文本消息时设置目标语言，再发送消息。SDK 会先翻译，再将原文与译文一起发送。

创建普通文本消息时设置 `targetLanguages`。不传或传空数组时，不调用翻译服务。译文位于发送结果及相关回调消息的 `body.translations`；原文保留，译文不会回填到调用方传入的原消息对象。

```typescript
import type { TextMessageBody } from 'agora-chat';

const message = client.chatManager.createTextMessage({
  conversationId: 'user2',
  conversationType: 'singleChat',
  content: 'Hello!',
  targetLanguages: ['zh-Hans', 'ja'],
});
try {
  const sent = await client.chatManager.sendMessage(message);
  const body = sent.body as TextMessageBody;
  console.log('原文:', body.content);
  console.log('中文译文:', body.translations?.['zh-Hans']);
} catch (error) {
  console.error('翻译或发送失败:', error);
}
```

**编辑前自动翻译**：编辑普通文本消息时，在 `message.body.targetLanguages` 中设置目标语言；翻译成功后再提交编辑。不传或传空数组时不翻译。

```typescript
try {
  const updated = await client.chatManager.modifyMessage({
    conversationId: 'user2',
    conversationType: 'singleChat',
    messageId: '已发送文本消息的服务端 ID',
    message: {
      type: 'text',
      body: {
        content: 'Updated text',
        targetLanguages: ['zh-Hans'],
      },
      ext: { edited: true },
    },
  });
  console.log('编辑结果:', updated);
} catch (error) {
  console.error('翻译或编辑失败:', error);
}
```

自动翻译失败时，不发送消息或编辑请求。发送失败通过 Promise 拒绝以及已配置的 `onFailed` 回调报告；编辑失败通过 Promise 拒绝报告。

## 接收并展示译文

接收方收到文本消息后，可以读取译文并选择展示语言。没有所需语言的译文时，可回退展示原文。

在 `onMessage` 中读取普通文本消息的 `body.translations`；其他设备收到编辑通知时，可在 `onMessageUpdated` 中更新展示。当前操作设备通过 `modifyMessage()` 的 Promise 处理编辑结果。

```typescript
import type { TextMessageBody } from 'agora-chat';

client.chatManager.addEventHandler('translation-listener', {
  onMessage: message => {
    if (message.type !== 'text') return;
    const body = message.body as TextMessageBody;
    console.log('展示内容:', body.translations?.['zh-Hans'] ?? body.content);
  },
  onMessageUpdated: event => {
    if (event.message.type !== 'text') return;
    const body = event.message.body as TextMessageBody;
    console.log('编辑后展示内容:', body.translations?.['zh-Hans'] ?? body.content);
  },
});
```

**自动翻译消息的译文**：普通文本消息的 `body` 包含以下字段：

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `content` | `string` | 原文。 |
| `targetLanguages` | `string[]（可选）` | 目标语言编码列表。 |
| `translations` | `Record<string, string>（可选）` | 语言编码到译文的映射，例如 `{ "zh-Hans": "你好" }`。 |

按需翻译返回的数组与消息携带的译文映射是两种不同结构，不应混用。

## 注意事项

- 消息翻译适用于普通文本消息。Web SDK 的 [复合消息](message_send.html#发送复合消息) 不支持按需翻译，也不会自动翻译其中的文本分段。
- Web SDK 按需翻译结果由业务侧保存和展示；自动翻译的译文从发送结果、接收消息或编辑结果中获取。
- Web SDK 自动翻译失败会阻止发送或编辑，请处理 Promise 异常并提供重试等交互。
- 如需设置离线推送的展示语言，参见 [设置推送翻译](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/translate-push-notifications) 。

## 常见错误

以下列出与翻译相关的常见错误，更多错误参见 [错误码](error.html) 。服务未开通时，可能返回通用错误码 `505` 或翻译专用错误码 `1111`，应结合 `error.code` 和 `error.message` 判断。

| 错误码 | 错误信息 | 描述 | 可能原因 | 解决方法 |
| :--- | :--- | :--- | :--- | :--- |
| 505 | `SERVICE_NOT_ENABLED` | 相关服务未开通。 | 当前应用未开通所调用的服务；调用翻译接口时，应检查翻译服务是否已开通。 | 根据 error.message 确认未开通的服务，在 [Agora Console](https://console.agora.io/) 开通后重试。 |
| 1110 | `TRANSLATE_PARAM_INVALID` | 翻译参数无效。 | 目标语言不合法、待翻译文本为空，或消息类型不支持翻译。 | 查询并使用有效的目标语言编码，检查文本内容，仅对普通文本消息调用翻译接口。 |
| 1111 | `TRANSLATE_SERVICE_NOT_ENABLED` | 翻译服务未开通。 | 当前应用尚未开通翻译服务。 | 在 [Agora Console](https://console.agora.io/) 开通翻译服务后重试。 |
| 1112 | `TRANSLATE_USAGE_LIMIT` | 翻译服务用量达到上限。 | 当前应用的翻译额度已用尽。 | 等待额度恢复，或 Contact [support@agora.io](mailto:support@agora.io) 提升配额后重试。 |
| 1113 | `TRANSLATE_FAILED` | 翻译服务异常或翻译失败。 | 翻译服务异常或请求处理失败，具体原因需结合返回信息确认。 | 稍后重试；若持续失败，保留错误码、error.message 和 SDK 日志，Contact [support@agora.io](mailto:support@agora.io)。 |

## 接口列表

| API | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| `getSupportedTranslationLanguages` | `ChatManager` | 查询支持的语言。 |
| `translateMessage` | `ChatManager` | 传入 message、targetLanguages，按需翻译普通文本消息。 |
| `createTextMessage / sendMessage` | `ChatManager` | 创建和发送消息，通过 targetLanguages 开启自动翻译。 |
| `modifyMessage` | `ChatManager` | 编辑普通文本消息，可在 body.targetLanguages 中设置目标语言。 |
