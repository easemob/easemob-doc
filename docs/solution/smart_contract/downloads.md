# Official Resources and Glossary

Use these links to access the EasyIM Console, the REST API and client SDK documentation, and Agora resources.

## Console and accounts

Use these resources to configure an app, register users, and obtain tokens.

- [EasyIM Console](https://console.easyim.ai/user/login)
- [Create an app](https://doc.easyim.ai/product/console/app_create.html)
- [Manage apps and credentials](https://doc.easyim.ai/product/console/app_manage.html)
- [Data centers and fixed domains](https://doc.easyim.ai/product/data_center.html)
- [REST API overview](https://doc.easyim.ai/rest/overview.html)
- [SDK v5 overview](https://doc.easyim.ai/sdk/v5/)
- [Get an app token](https://doc.easyim.ai/rest/easemob_app_token.html)
- [Get a user token](https://doc.easyim.ai/rest/easemob_user_token.html)
- [Register a user with authorization](https://doc.easyim.ai/rest/account_register_authorized_single.html)
- [Ban a user](https://doc.easyim.ai/rest/account_ban.html)
- [Unban a user](https://doc.easyim.ai/rest/account_unban.html)
- [Friend relationship check](https://doc.easyim.ai/product/console/basic_user.html)
- [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html)

## Groups, chat rooms, and messaging

These guides cover membership, moderation, and message delivery.

- [Create a chat group](https://doc.easyim.ai/rest/group_create.html)
- [Add a group member](https://doc.easyim.ai/rest/group_member_add_single.html)
- [Remove a group member](https://doc.easyim.ai/rest/group_member_remove_single.html)
- [Destroy a chat group](https://doc.easyim.ai/rest/group_delete.html)
- [Group announcements](https://doc.easyim.ai/rest/group_announcement_modify.html)
- [Mute group members](https://doc.easyim.ai/rest/group_member_mute.html)
- [Mute all group members](https://doc.easyim.ai/rest/group_member_mute_all.html)
- [Group allowlist](https://doc.easyim.ai/rest/group_allowlist_add_single.html)
- [Group blocklist](https://doc.easyim.ai/rest/group_member_blocklist_add_single.html)
- [Group admins](https://doc.easyim.ai/rest/group_admin_add.html)
- [Update group information](https://doc.easyim.ai/rest/group_modify.html)
- [Transfer group ownership](https://doc.easyim.ai/rest/group_owner_transfer.html)
- [Send a group message](https://doc.easyim.ai/rest/message_group.html)
- [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html)
- [Mute chat room members](https://doc.easyim.ai/rest/chatroom_member_mute.html)
- [Destroy a chat room](https://doc.easyim.ai/rest/chatroom_delete.html)
- [Send a chat room message](https://doc.easyim.ai/rest/message_chatroom.html)
- [Send a one-to-one message](https://doc.easyim.ai/rest/message_single.html)
- [Content moderation, translation, transcription, and instant push](https://doc.easyim.ai/product/product_function.html)
- [Offline push overview](https://doc.easyim.ai/product/product_offline_push_overview.html)
- [Usage restrictions](https://doc.easyim.ai/product/limitation.html)

## Client SDKs and RTC

Choose the integration and API guides for your platform.

- [Android SDK initialization](https://doc.easyim.ai/sdk/v5/android/initialization.html)
- [Android SDK login](https://doc.easyim.ai/sdk/v5/android/login.html)
- [Android SDK integration](https://doc.easyim.ai/sdk/v5/android/integration.html)
- [Android group management](https://doc.easyim.ai/sdk/v5/android/group_manage.html)
- [Android chat room management](https://doc.easyim.ai/sdk/v5/android/room_manage.html)
- [Android message sending](https://doc.easyim.ai/sdk/v5/android/message_send.html)
- [iOS SDK initialization](https://doc.easyim.ai/sdk/v5/ios/initialization.html)
- [iOS SDK login](https://doc.easyim.ai/sdk/v5/ios/login.html)
- [iOS SDK integration](https://doc.easyim.ai/sdk/v5/ios/integration.html)
- [iOS group management](https://doc.easyim.ai/sdk/v5/ios/group_manage.html)
- [iOS chat room management](https://doc.easyim.ai/sdk/v5/ios/room_manage.html)
- [iOS message sending](https://doc.easyim.ai/sdk/v5/ios/message_send.html)
- [Web SDK initialization with fixed domains](https://doc.easyim.ai/sdk/v5/web/initialization.html)
- [Web SDK login](https://doc.easyim.ai/sdk/v5/web/login.html)
- [Web SDK integration](https://doc.easyim.ai/sdk/v5/web/integration.html)
- [Web group management](https://doc.easyim.ai/sdk/v5/web/group_manage.html)
- [Web chat room management](https://doc.easyim.ai/sdk/v5/web/room_manage.html)
- [Web message sending](https://doc.easyim.ai/sdk/v5/web/message_send.html)
- [Web message reception and translation](https://doc.easyim.ai/sdk/v5/web/message_receive.html)
- [Android offline push (FCM)](https://doc.easyim.ai/sdk/v5/android/push/push_fcm.html)
- [iOS offline push (APNs)](https://doc.easyim.ai/sdk/v5/ios/push/push_apns.html)
- [Agora RTC API reference](https://docs.agora.io/en/api-reference/api-ref)
- [Download Agora SDKs](https://docs.agora.io/en/api-reference/sdks)

## Glossary

The following terms describe how this solution organizes users, messages, and live events.

| Term | Definition |
| :--- | :--- |
| Tiered community | A community that organizes users into groups based on their stage and value to the platform. |
| Cohort | A set of onboarding groups for users who register within the same time window. The cohort determines group assignment. |
| Reassignment pool | A holding pool for users who have not converted. They receive a new group assignment the next time they log in. |
| Key opinion leader (KOL) | A channel partner or content creator who runs a private community. |
| Asset-verified group | An advanced group that users can join only if their assets meet a specified threshold. |
| Signal group | A read-only broadcast group where all members are muted and only admins and instructors can post. |
| Profit and loss (PnL) | The profit or loss on a position, shown on a performance card. |
| Copy trading | A user places an order after explicitly confirming the trade proposed on a signal card. |
| Mic seat | A speaking position in a voice room that the app manages in a key-value store. |
| Mute all members | A group setting that allows only users on the allowlist to post. |
| Friend relationship check | When enabled, only friends can send one-to-one messages to each other from the client. The app server must still check permissions when sending on a user's behalf. |
| Offline push | A notification that wakes the app through FCM on Android or APNs on iOS when a user is offline. |
| Instant push | A separate channel for sending campaign notifications in bulk, independent of offline push. |

## Related topics

- [Smart Contracts Overview](/solution/smart_contract/overview.html)
- [Try Group Chat and Voice Rooms](/solution/smart_contract/quick_start.html)
