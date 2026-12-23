# Configure Push Notifications

When users are offline, send message notifications through FCM or APNs. Use instant push for campaigns and market alerts. When a user taps a notification, the client opens the corresponding conversation, room, or app page based on the notification type.

## Offline push

When users are offline, you can deliver group message notifications, support replies, and live session reminders through FCM on Android or APNs on iOS.

- Configure the FCM certificate and push channel on Android and the APNs certificate on iOS. EasyIM does not use device vendor push channels for mainland China.
- Include only a summary in the notification. Keep sensitive information about assets, positions, and orders out of the notification area.
- When users tap a notification, use `conversationId` or `roomId` to open the group, support conversation, or room page.
- Groups with more than 3,000 members do not support offline push by default. Prefer instant push or in-app reminders for large groups.

## Campaign notifications

Use [instant push](/solution/smart_contract/value_added_services.html#instant-push) for campaigns, market alerts, and re-engagement. After you enable the service in the EasyIM Console, call the push APIs from the app server. Configure instant push and offline push separately. Neither can replace the other.

- Select recipients by user tag. Send synchronous or asynchronous notifications to one user, send batches to multiple users, or broadcast by tag or to all users.
- Track open and conversion rates after delivery and limit how often you notify the same audience.

## Route users from notifications

Use the notification type to choose the destination when a user taps a notification.

| Notification | Trigger | Destination on tap |
| :--- | :--- | :--- |
| Onboarding welcome or course schedule | The user joins a group | Group conversation |
| Support reply | An agent sends a message | One-to-one support chat |
| Live session reminder | A room is created or a session goes live | Voice room page |
| Signal card | An instructor posts a trading signal | Group conversation and card details |
| Risk notification | A ban, a ban removal, or an appeal decision | Support center or ticket |
| Campaign | Instant push | Campaign page |

For details, see [Offline push overview](https://doc.easyim.ai/product/product_offline_push_overview.html), [FCM on Android](https://doc.easyim.ai/sdk/v5/android/push/push_fcm.html), [APNs on iOS](https://doc.easyim.ai/sdk/v5/ios/push/push_apns.html), and [Product features](https://doc.easyim.ai/product/product_function.html).

## Next steps

- [Enable Value-Added Services](/solution/smart_contract/value_added_services.html)
- [Handle Network Issues and Prepare for Launch](/solution/smart_contract/offline_and_recovery.html)
