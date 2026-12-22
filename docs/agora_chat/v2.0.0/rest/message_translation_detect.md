# Detecting the source language of text

## Feature description

This method detects the source language of the text you want to translate. It shares a translation quota with the [text translation API](message_translation_text.html).

## Feature activation

Translation is not enabled by default. To use this feature, you need to subscribe to the **Pro** or **Enterprise** [pricing plan](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and enable it in [Agora Console](https://console.agora.io/). Add-on fees are incurred if you use this feature. See [Pricing](https://docs.agora.io/en/realtime-media/im/build/build-core-messaging/en/realtime-media/im/reference/pricing#optional-add-on-fee) for details. 

## Rate limit

100 requests per second per App ID

## HTTP request

```http
POST https://{host}/app-id/{app_id}/translate/detect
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
| `text` | String | 需要检测语言的文本。 | Yes |

## HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中包含以下字段：

| Parameter | Type | Description |
| :-------------- | :----- | :------- |
| `language` | String | 检测出的文本的源语言。 |
| `score` | Int | 检测出的语言与实际相符的可能性。 |
| `isTranslationSupported` | String | 是否支持翻译该类语言的文本：<br/> - `true`：支持 <br/> - `false`：不支持 |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](../http-status-codes) for possible causes.

### Error codes

| HTTP 状态码 | 错误提示 | 可能原因 | 处理建议 |
| :--------- | :---------------------- | :-------- | :---------- |
| 400 | An input text is missing or invalid | 请求中的 `text` 参数未传入或传入的内容无效。 | 请求中的 `text` 参数必传，且需要传入有效字符。 |
| 400 | The input text is too long | 请求中的 `text` 参数传入的内容太长。 | 请求中的 `text` 参数最多可传入 10,000 个字符。 |
| 400 | The request has reached the maximum limit | 调用频率超过限制 | 降低调用频率。如需提高频率上限，Contact [support@agora.io](mailto:support@agora.io)。 |
| 400 | InternalTranslateFailedException | Microsoft Azure 翻译服务出错。 |  |
| 503 | service not open | 翻译服务未开通。 | 使用翻译服务前需要在 [Agora Console](https://console.agora.io/) 开启。|

## Example

### Request example

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -i -X POST "https://XXXX/app-id/{app_id}/translate/detect"   \
-H 'Content-Type: application/json'  \
-H "Accept: application/json" \
-H "Authorization: Bearer <YourAppToken>"   \
-d '{
  "text": "Hello"
}'
```

### Response example

```json
{
  "language": "zh-Hans",
  "score": 0.98,
  "isTranslationSupported": true
}
```
