# Retrieving the list of supported languages

## Feature description

This method returns the list of languages supported for translation. Agora Chat uses the Microsoft Azure Translator API. Before translating a message, check whether the target language is listed in [Language support for Azure Translator](https://learn.microsoft.com/en-us/azure/ai-services/translator/language-support).

## Feature activation

Translation is not enabled by default. To use this feature, you need to subscribe to the **Pro** or **Enterprise** [pricing plan](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and enable it in [Agora Console](https://console.agora.io/). Add-on fees are incurred if you use this feature. See [Pricing](https://docs.agora.io/en/realtime-media/im/build/build-core-messaging/en/realtime-media/im/reference/pricing#optional-add-on-fee) for details. 

## Rate limit

100 requests per second per App ID

## HTTP request

```http
GET https://{host}/app-id/{app_id}/translate/support/language
```

For other parameters and detailed descriptions, see [Common parameters](#param).

### Request header

| Parameter       | Type   | Description                                                  | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `Content-Type`  | String | The content type. Set it to `application/json`.              | Yes      |
| `Accept`        | String | The content type. Set it to `application/json`.              | Yes      |
| `Authorization` | String | The authentication token of the user or administrator, in the format of `Bearer ${token}`, where `Bearer` is a fixed character, followed by an English space, and then the obtained token value. | Yes      |

## HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中包含以下字段：

| Parameter | Type | Description |
| :-------------- | :----- | :------- |
| `code` | String | 语言代码。 |
| `name` | String | 语言名称。 |
| `nativeName` | String | 语言在其起源地的名称，例如，英语在英国称为 `English`。 |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](../http-status-codes) for possible causes.

### Error codes

| HTTP 状态码 | 错误提示 | 可能原因 | 处理建议 |
| :--------- | :---------------------- | :-------- | :---------- |
| 400 | The request has reached the maximum limit | 调用频率超过限制 | 降低调用频率。如需提高频率上限，Contact [support@agora.io](mailto:support@agora.io)。 |
| 400 | InternalTranslateFailedException | Microsoft Azure 翻译服务出错。 |  |
| 503 | service not open | 翻译服务未开通。 | 使用翻译服务前需要在 [Agora Console](https://console.agora.io/) 开启。 |

## Example

### Request example

```shell
curl -X GET "https://XXXX/app-id/{app_id}/translate/support/language"  \
-H "Content-Type: application/json" \
-H "Accept: application/json" \
-H "Authorization: Bearer <YourAppToken>"
```

### Response example

以下分别是英语、希腊语和马尔代夫语的示例：

```json
  [
    {
      "code": "en",
      "name": "English",
      "nativeName": "English"
    },
    {
      "code": "el",
      "name": "Greek",
      "nativeName": "Ελληνικά"
    },
    {
      "code": "dv",
      "name": "Divehi",
      "nativeName": "ދިވެހިބަސް"
    }
  ]
```
