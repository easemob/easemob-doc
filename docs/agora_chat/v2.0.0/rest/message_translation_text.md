# Translating text messages

## Feature description

This method translates the content of a text message into one or more target languages. It supports only text messages.

## Feature activation

Translation is not enabled by default. To use this feature, you need to subscribe to the **Pro** or **Enterprise** [pricing plan](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and enable it in [Agora Console](https://console.agora.io/). Add-on fees are incurred if you use this feature. See [Pricing](https://docs.agora.io/en/realtime-media/im/build/build-core-messaging/en/realtime-media/im/reference/pricing#optional-add-on-fee) for details. 

## Rate limit

100 requests per second per App ID

## HTTP request

```http
POST https://{host}/app-id/{app_id}/translate

```

For other parameters and detailed descriptions, see [Common parameters](#param).

### Request header

| Parameter       | Type   | Description                                                  | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `Content-Type`  | String | The content type. Set it to `application/json`.              | Yes      |
| `Accept`        | String | The content type. Set it to `application/json`.              | Yes      |
| `Authorization` | String | The authentication token of the user or administrator, in the format of `Bearer ${token}`, where `Bearer` is a fixed character, followed by an English space, and then the obtained token value. | Yes      |

### Request body

| Parameter | Type | Description | Required |
| :-------------- | :----- | --------------------------------- | :------- |
| `from` | String | 源语言的语言代码。你可以调用 [获取翻译语言列表](message_translation_language_list.html) 获取源语言的语言代码。 | No |
| `text` | String | 需要翻译的文本。最多可传入 10,000 个字符。计算方法：需要翻译的文本字符数 x 目标翻译语言的数量，即 `text` 中的字符数 x `to` 中的目标语言数量。例如，你对 `text` 传入了 500 个字符，`to` 中传入了 4 种目标语言代码，则 `text` 中的文本字符数算作 2000。 | Yes |
| `to` | Array | 目标语言的代码。你可以调用 [获取翻译语言列表](message_translation_language_list.html) 获取目标语言的语言代码。 | Yes |

## HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中包含以下字段：

| Parameter | Type | Description |
| :-------------- | :----- | :------- |
| `translations` | JSON Array | 翻译结果。 |
| - `text` | String | 翻译后的文本。 |
| - `to` | String | 翻译目标语言的代码。 |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](../http-status-codes) for possible causes.

### Error codes

| HTTP 状态码 | 错误提示 | 可能原因 | 处理建议 |
| :--------- | :---------------------- | :-------- | :---------- |
| 400 | An input text is missing or invalid | 请求中的 `text` 参数未传入或传入的内容无效。 | 请求中的 `text` 参数必传，且需要传入有效字符。 |
| 400 | The target language is missing or invalid | 请求中的 `to` 参数未传入或传入的内容无效。 | 请求中的 `to` 参数必传且传入有效内容。 |
| 400 | The input text is too long | 请求中的 `text` 参数传入的内容太长。 | 请求中的 `text` 参数最多可传入 10,000 个字符。计算方法：需要翻译的文本字符数 x 目标翻译语言的数量，即 `text` 中的字符数 x `to` 中的目标语言数量。例如，你对 `text` 传入了 500 个字符，`to` 中传入了 4 种目标语言代码，则 `text` 中的文本字符数算作 2000。 |
| 400 | The request has reached the maximum limit | 调用频率超过限制 | 降低调用频率。如需提高频率上限，Contact [support@agora.io](mailto:support@agora.io)。 |
| 400 | InternalTranslateFailedException | Microsoft Azure 翻译服务出错。 |  |
| 503 | service not open | 翻译服务未开通。 | 使用翻译服务前需要在 [Agora Console](https://console.agora.io/) 开启。 |

## Example

### Request example

```shell
curl -X POST "https://XXXX/app-id/{app_id}/translate"  \
-H 'Content-Type: application/json'   \
-H "Accept: application/json" \
-H "Authorization: Bearer <YourAppToken>"   \
-d '{
  "from": "zh-Hans",
  "text": "学习",
  "to": [
    "en",
    "zh-Hant"
  ]
}'
```

### Response example

```json
[
  {
    "translations": [
      {
        "text": "study",
        "to": "en"
      },
      {
        "text": "學習",
        "to": "zh-Hant"
      }
    ]
  }
]
```
