---
containerClass: solution-api-tables
---

# Supported Platforms and Limits

This solution uses the EasyIM v5 SDKs for Android, iOS, and Web and Agora RTC. The following sections distinguish recommended development environments from minimum SDK requirements and plan quotas.

## Development environment and SDK versions

Compare the recommended baseline with the requirements for each platform.

| Platform | Recommended baseline | Requirements and usage |
| :--- | :--- | :--- |
| Android | Android 6.0 or later, IM SDK 5.x (minimum API level 21), RTC audio SDK 4.x | Grant network and audio recording permissions. Configure fixed REST and WebSocket domains. |
| iOS | iOS 12 or later, IM SDK 5.x (minimum iOS 10), RTC audio SDK 4.x | Provide a microphone usage description. Configure fixed domains through `EMOptions+PrivateDeploy`. |
| Web | A modern browser that supports WebRTC, such as Chrome, Edge, Safari, or Firefox | Use HTTPS and pass the fixed domains in `serviceConfig.serverUrls` during initialization. |
| App server | JDK 11 or later or Node.js 18 or later | Cache app tokens, issue user tokens, and run scheduled segmentation tasks. |

:::tip
The examples and APIs in this solution apply to the **EasyIM v5 SDKs** for Android, iOS, and Web. Versions and package names may change. Before you integrate, check the latest [EasyIM Android integration guide](https://doc.easyim.ai/sdk/v5/android/integration.html), [iOS integration guide](https://doc.easyim.ai/sdk/v5/ios/integration.html), [Web integration guide](https://doc.easyim.ai/sdk/v5/web/integration.html), and [Agora SDK downloads](https://docs.agora.io/en/api-reference/sdks).
:::

## Limits and quotas

Check these limits when planning group sizes and message traffic.

| Item | Limit |
| :--- | :--- |
| Group size | The Free, Professional, and Flagship plans support up to 100, 300, and 3,000 members respectively, including the owner. You can pay to increase the limit. If you omit `maxusers` when creating a group, it defaults to 200. Groups with more than 3,000 members do not support offline push by default. You can request activation. |
| Group management | Up to 99 admins per group, 512 characters per announcement, 128 characters per name, 512 characters per description, and 8 KB of extension data. |
| Chat room size | The default limit is 10,000 members, including the owner. You can request an increase. The owner and admins together cannot exceed 100. Names can contain up to 128 characters and descriptions up to 512 characters. |
| Chat room membership | Members automatically leave after more than 2 minutes offline, except for members on the allowlist. |
| Chat room message delivery | When traffic exceeds 20 messages/s in a room, the system discards low-priority messages first. |
| Message body | Up to 5 KB per message body, 10 MB per attachment, and 20 recipients per targeted message. |
| Tokens | 300 calls/s per App Key for app tokens and user tokens combined. |
| Registration | 100 calls/s per App Key across user management and offline push APIs. |
| Chat group creation | 100 calls/s per App Key. |
| Chat room creation | 50 calls/s per App Key. |
| Group messages | 20 calls/s, 20 messages/s, and up to 3 groups per call. |
| One-to-one messages | 100 calls/s, 6,000 messages/min, and up to 600 recipients per call. |
| Chat room messages | 100 calls/s, 100 messages/s, and up to 10 chat rooms per call. By default, the system discards low-priority messages when traffic exceeds 20 messages/s in a room. |

:::tip
Before launch, check the official EasyIM and Agora pages for SDK versions, plan quotas, and concurrency limits. For quotas and APIs for content moderation, translation, transcription, and instant push, check the service activation pages in the Console.
:::

For details, see [Limits and quotas](https://doc.easyim.ai/product/limitation.html), [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html), [Plan comparison (group size limits)](https://doc.easyim.ai/product/product_package_feature.html), and [Send chat room messages (message discard rules)](https://doc.easyim.ai/rest/message_chatroom.html#chat-room-message-discard-logic).

## Related topics

- [API Reference](/solution/smart_contract/api_reference.html)
- [Official Resources and Glossary](/solution/smart_contract/downloads.html)
