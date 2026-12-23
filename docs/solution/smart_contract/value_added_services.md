# Enable Value-Added Services

After enabling these services in the EasyIM Console, implement the client display, server API calls, and moderation actions you need. Integrate instant push separately from message notifications for offline apps. See [Push notifications and routing](/solution/smart_contract/push_notifications.html).

For details, see [Product features](https://doc.easyim.ai/product/product_function.html) and [Manage apps](https://doc.easyim.ai/product/console/app_manage.html).

## Service requirements

Check which services your use case requires and where to enable them.

| Service | Where to enable it | Integration tasks | When to use it | Requirement |
| :--- | :--- | :--- | :--- | :--- |
| Content moderation | EasyIM Console > Applications > Value-Added Services or Plans | Configure rules in the Console and implement moderation actions in your app. | When sending one-to-one, group, or chat room messages | Required |
| Message translation | EasyIM Console > Applications > Value-Added Services | Select languages and display translations on the client. | When reading text messages | Strongly recommended |
| Speech to text | EasyIM Console > Applications > Value-Added Services | Request transcription and display the result on the client. | When transcribing voice messages or local files | Optional |
| Instant push | EasyIM Console > Applications > Value-Added Services | Call the APIs from the app server as described in the activation documentation. | For campaigns, market alerts, and re-engagement | Optional |

:::tip
Console menus and plan names may change. Check the Console for the current activation options, available quotas, and API documentation.
:::

## Enable content moderation

Configure separate rules for one-to-one chats, group chats, and chat rooms. Prioritize attempts to lure users off the platform and defraud them of their assets.

- **Coverage.** Moderate text, images, audio, and video. Configure message types and actions to suit your app.
- **Setup order.** Enable basic moderation first. Then configure stricter rules separately for onboarding, trading, and signal groups.
- **Actions by severity.** Implement an action in your app for each level. You can block delivery, replace displayed content, show a message only to the sender, mute the sender, or ban the sender.
- **Audit trail.** Store the matching rule, original content, sender, group or room, outcome, operator, and time in the app database.
- **Callbacks.** You can receive moderation results on the app server through callbacks for use in tickets, alerts, and appeals.
- **Review.** Each week, sample messages to identify false positives and missed violations. Adjust keywords and thresholds accordingly.

:::tip
You must block content involving private keys, seed phrases, verification codes, transfers, or support impersonation at send time. Deleting a message later cannot prevent users from seeing fraudulent content.
:::

For details, see [Product features](https://doc.easyim.ai/product/product_function.html).

## Message translation

Multilingual communities and support teams can translate text messages from users on demand.

- You can translate only **one text message at a time**. Messages with multiple bodies, images, voice messages, and cards are not supported.
- Specify a source language and multiple target languages to receive translations for all target languages in one response.
- The client decides whether to translate based on the message language and the user's language. Display the result without writing it back to the original message.
- With the Web SDK v5, pass `targetLanguages` when sending a message to request translation. The recipient reads `body.translations`. You can also call `translateMessage()` to request a translation explicitly.
- Maintain multilingual templates for group announcements, trading signal descriptions, and canned support replies to reduce reliance on real-time translation.

:::tip
Enable message translation in the EasyIM Console before use. For Android and iOS methods and server APIs, see the official documentation for the corresponding platform.
:::

For details, see [Product features](https://doc.easyim.ai/product/product_function.html), [Send messages with translation on Web](https://doc.easyim.ai/sdk/v5/web/message_send.html), and [Receive translation results on Web](https://doc.easyim.ai/sdk/v5/web/message_receive.html).

## Speech to text

Use speech to text to transcribe instructors' voice messages, make recorded support messages searchable, and help users with hearing loss read audio content.

- You can transcribe voice messages that have already been sent and local audio files.
- For local audio files, you can configure the format, sample rate, bit depth, and number of channels.
- The transcript persists in the voice message body. The client reads it for display or search.
- Use transcripts only to assist with display and search. Retain the original audio and moderation records as the authoritative records for compliance.

:::tip
Live trading rooms use real-time audio streams. Voice message transcription cannot generate live captions directly. Evaluate real-time transcription separately.
:::

For details, see [Product features](https://doc.easyim.ai/product/product_function.html).

## Instant push

Follow these guidelines when configuring instant push for campaigns, market alerts, and re-engagement.

- Send synchronous or asynchronous notifications to one user, send batches to multiple users, or broadcast by tag or to all users.
- Select users by tag before sending. Track open and conversion rates afterward. Send no more than 2 notifications per week to the same audience.
- Include only a summary and a call to action. Keep sensitive information such as assets, positions, and order numbers out of the notification area.
- Use instant push for campaign notifications. To deliver message notifications after the app exits, you still need [offline push](/solution/smart_contract/push_notifications.html#offline-push).

:::tip
For instant push API paths, rate limits, and field restrictions, see the official documentation available in the Console after activation.
:::

For details, see [Product features](https://doc.easyim.ai/product/product_function.html).

## Next steps

- [Handle Network Issues and Prepare for Launch](/solution/smart_contract/offline_and_recovery.html)
- [Supported Platforms and Limits](/solution/smart_contract/supported_platforms.html)
