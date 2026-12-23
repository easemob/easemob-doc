---
containerClass: solution-api-tables
---

# API Reference

See [Server REST APIs](#server-rest-apis), [Client SDK APIs](#client-sdk-apis), [Membership states](/solution/smart_contract/group_management.html#membership-states-and-exit-conditions), [Limits and quotas](/solution/smart_contract/supported_platforms.html#limits-and-quotas), [FAQ](/solution/smart_contract/faq.html), and the [Glossary](/solution/smart_contract/downloads.html#glossary).

For details, see [REST API overview](https://doc.easyim.ai/rest/overview.html), [Limits and quotas](https://doc.easyim.ai/product/limitation.html), and [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html).

## Server REST APIs

Check the limits for each endpoint before calling it from the app server.

| Task | Method and path | Key limits and requirements | Documentation |
| :--- | :--- | :--- | :--- |
| Get an app token or user token | `POST /token` | 300 calls/s combined | [View](https://doc.easyim.ai/rest/easemob_app_token.html) |
| Register a user with authorization | `POST /users` | The request body is an array. Each element contains only `username` and `password`. | [View](https://doc.easyim.ai/rest/account_register_authorized_single.html) |
| Create a chat group | `POST /chatgroups` | 100 calls/s. If omitted, `maxusers` defaults to 200. Plan limits are 100, 300, or 3,000 members. Exclude the group owner from `members`. | [View](https://doc.easyim.ai/rest/group_create.html) |
| Add a group member | `POST /chatgroups/{id}/users/{username}` | 100 calls/s | [View](https://doc.easyim.ai/rest/group_member_add_single.html) |
| Remove a group member | `DELETE /chatgroups/{id}/users/{username}` | `need_notify` is optional. | [View](https://doc.easyim.ai/rest/group_member_remove_single.html) |
| Destroy a chat group | `DELETE /chatgroups/{id}` | 100 calls/s. Check permissions on the app server first. | [View](https://doc.easyim.ai/rest/group_delete.html) |
| Post a group announcement | `POST /chatgroups/{id}/announcement` | Up to 512 characters | [View](https://doc.easyim.ai/rest/group_announcement_modify.html) |
| Mute group members | `POST /chatgroups/{id}/mute` | Up to 100 members per call. Specify the duration in milliseconds. | [View](https://doc.easyim.ai/rest/group_member_mute.html) |
| Mute all group members | `POST /chatgroups/{id}/ban` | Only users on the allowlist can post. | [View](https://doc.easyim.ai/rest/group_member_mute_all.html) |
| Add a user to the group allowlist | `POST /chatgroups/{id}/white/users/{username}` | Instructors and admins | [View](https://doc.easyim.ai/rest/group_allowlist_add_single.html) |
| Add a user to the group blocklist | `POST /chatgroups/{id}/blocks/users/{username}` | Prevents the user from rejoining. | [View](https://doc.easyim.ai/rest/group_member_blocklist_add_single.html) |
| Add a group admin | `POST /chatgroups/{id}/admin` | Up to 99 admins per group | [View](https://doc.easyim.ai/rest/group_admin_add.html) |
| Send a group message | `POST /messages/chatgroups` | 20 calls/s, 20 messages/s, up to 3 groups per call | [View](https://doc.easyim.ai/rest/message_group.html) |
| Create a chat room | `POST /chatrooms` | 50 calls/s. You can request an increase to the default limit of 10,000 members. | [View](https://doc.easyim.ai/rest/chatroom_create.html) |
| Mute chat room members | `POST /chatrooms/{id}/mute` | Specify the duration in milliseconds. | [View](https://doc.easyim.ai/rest/chatroom_member_mute.html) |
| Destroy a chat room | `DELETE /chatrooms/{id}` | 100 calls/s | [View](https://doc.easyim.ai/rest/chatroom_delete.html) |
| Send a one-to-one message | `POST /messages/users` | 100 calls/s, 6,000 messages/min, up to 600 recipients per call | [View](https://doc.easyim.ai/rest/message_single.html) |
| Ban or unban a user | `POST /users/{username}/deactivate` / `activate` | 100 calls/s across user management APIs | [View](https://doc.easyim.ai/rest/account_ban.html) |

For details, see [REST API overview](https://doc.easyim.ai/rest/overview.html).

## Client SDK APIs

### Initialization

Configure fixed domains before you initialize the SDK on each platform.

| Platform | Initialization method | Documentation |
| :--- | :--- | :--- |
| Android | Before calling `EMClient.getInstance().init(context, EMOptions)`, call `enableDNSConfig(false)` and set the REST and WebSocket addresses. | [View](https://doc.easyim.ai/sdk/v5/android/initialization.html) |
| iOS | Before calling `EMClient.shared().initializeSDK(with: EMOptions)`, set `enableDnsConfig = false` and configure `restServer` and `webSocketServer`. | [View](https://doc.easyim.ai/sdk/v5/ios/initialization.html) |
| Web | `ChatClient.init({ appKey, serviceConfig: { serverUrls }, managers })` | [View](https://doc.easyim.ai/sdk/v5/web/initialization.html) |

### Login

Use the login method for your platform with a user ID and user token.

| Platform | Login method | Documentation |
| :--- | :--- | :--- |
| Android | `loginWithToken(userId, token, EMCallBack)` | [View](https://doc.easyim.ai/sdk/v5/android/login.html) |
| iOS | `login(withUsername:token:completion:)` | [View](https://doc.easyim.ai/sdk/v5/ios/login.html) |
| Web | `client.login({ userId, token })` | [View](https://doc.easyim.ai/sdk/v5/web/login.html) |

### Groups and chat rooms

Use the following SDK methods and message types for group and chat room interactions.

| Task | Android, iOS, and Web | Documentation |
| :--- | :--- | :--- |
| Join a chat group | On Android, use `asyncJoinGroup`. On Web, use `groupManager.joinGroup({ groupId })`. On iOS, accept an invitation or apply to join a public group. To add members directly from the app server, use REST. | [Android](https://doc.easyim.ai/sdk/v5/android/group_manage.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/group_manage.html) · [Web](https://doc.easyim.ai/sdk/v5/web/group_manage.html) |
| Send a group message | On Android, use `setChatType(EMMessage.ChatType.GroupChat)`. On Web, use `conversationType:'groupChat'`. | [Android](https://doc.easyim.ai/sdk/v5/android/message_send.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html) · [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html) |
| Join a chat room | On Android, use `chatroomManager().joinChatRoom(chatroomId, EMValueCallBack)`. On iOS, use `joinChatroom:completion:`. On Web, use `chatRoomManager.joinChatRoom({ chatRoomId })`. | [Android](https://doc.easyim.ai/sdk/v5/android/room_manage.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/room_manage.html) · [Web](https://doc.easyim.ai/sdk/v5/web/room_manage.html) |
| Send a chat room message | On Android, use `setChatType(EMMessage.ChatType.ChatRoom)`. On Web, use `conversationType:'chatRoom'`. | [Android](https://doc.easyim.ai/sdk/v5/android/message_send.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html) · [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html) |
| Create a custom message | On Android, use `EMCustomMessageBody(event)`. On iOS, use `EMCustomMessageBody(event:customExt:)`. On Web, use `createCustomMessage({...})`. | [Android](https://doc.easyim.ai/sdk/v5/android/message_send.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html) · [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html) |

## Related topics

- [Frequently Asked Questions](/solution/smart_contract/faq.html)
- [Official Resources and Glossary](/solution/smart_contract/downloads.html)
