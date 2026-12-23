---
containerClass: solution-api-tables
---

# API Reference

See [Server REST APIs](#server-rest-apis), [Client SDK APIs](#client-sdk-apis), [Membership states](/solution/smart_contract/group_management.html#membership-states-and-exit-conditions), [Limits and quotas](/solution/smart_contract/supported_platforms.html#limits-and-quotas), [FAQ](/solution/smart_contract/faq.html), and the [Glossary](/solution/smart_contract/downloads.html#glossary).

For details, see [REST API overview](https://doc.easyim.ai/rest/overview.html), [Limits and quotas](https://doc.easyim.ai/product/limitation.html), and [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html).

## Server REST APIs

Check the limits for each endpoint before calling it from the app server.

| Task | Method and path | Key limits and requirements |
| :--- | :--- | :--- |
| [Get an app token or user token](https://doc.easyim.ai/rest/easemob_app_token.html) | `POST /token` | 300 calls/s combined |
| [Register a user with authorization](https://doc.easyim.ai/rest/account_register_authorized_single.html) | `POST /users` | The request body is an array. Each element contains only `username` and `password`. |
| [Create a chat group](https://doc.easyim.ai/rest/group_create.html) | `POST /chatgroups` | 100 calls/s. If omitted, `maxusers` defaults to 200. Plan limits are 100, 300, or 3,000 members. Exclude the group owner from `members`. |
| [Add a group member](https://doc.easyim.ai/rest/group_member_add_single.html) | `POST /chatgroups/{id}/users/{username}` | 100 calls/s |
| [Remove a group member](https://doc.easyim.ai/rest/group_member_remove_single.html) | `DELETE /chatgroups/{id}/users/{username}` | `need_notify` is optional. |
| [Destroy a chat group](https://doc.easyim.ai/rest/group_delete.html) | `DELETE /chatgroups/{id}` | 100 calls/s. Check permissions on the app server first. |
| [Post a group announcement](https://doc.easyim.ai/rest/group_announcement_modify.html) | `POST /chatgroups/{id}/announcement` | Up to 512 characters |
| [Mute group members](https://doc.easyim.ai/rest/group_member_mute.html) | `POST /chatgroups/{id}/mute` | Up to 100 members per call. Specify the duration in milliseconds. |
| [Mute all group members](https://doc.easyim.ai/rest/group_member_mute_all.html) | `POST /chatgroups/{id}/ban` | Only users on the allowlist can post. |
| [Add a user to the group allowlist](https://doc.easyim.ai/rest/group_allowlist_add_single.html) | `POST /chatgroups/{id}/white/users/{username}` | Instructors and admins |
| [Add a user to the group blocklist](https://doc.easyim.ai/rest/group_member_blocklist_add_single.html) | `POST /chatgroups/{id}/blocks/users/{username}` | Prevents the user from rejoining. |
| [Add a group admin](https://doc.easyim.ai/rest/group_admin_add.html) | `POST /chatgroups/{id}/admin` | Up to 99 admins per group |
| [Send a group message](https://doc.easyim.ai/rest/message_group.html) | `POST /messages/chatgroups` | 20 calls/s, 20 messages/s, up to 3 groups per call |
| [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html) | `POST /chatrooms` | 50 calls/s. You can request an increase to the default limit of 10,000 members. |
| [Mute chat room members](https://doc.easyim.ai/rest/chatroom_member_mute.html) | `POST /chatrooms/{id}/mute` | Specify the duration in milliseconds. |
| [Destroy a chat room](https://doc.easyim.ai/rest/chatroom_delete.html) | `DELETE /chatrooms/{id}` | 100 calls/s |
| [Send a one-to-one message](https://doc.easyim.ai/rest/message_single.html) | `POST /messages/users` | 100 calls/s, 6,000 messages/min, up to 600 recipients per call |
| [Ban or unban a user](https://doc.easyim.ai/rest/account_ban.html) | `POST /users/{username}/deactivate` / `activate` | 100 calls/s across user management APIs |

For details, see [REST API overview](https://doc.easyim.ai/rest/overview.html).

## Client SDK APIs

### Initialization

Configure fixed domains before you initialize the SDK on each platform.

| Platform | Initialization method |
| :--- | :--- |
| [Android](https://doc.easyim.ai/sdk/v5/android/initialization.html) | Before calling `EMClient.getInstance().init(context, EMOptions)`, call `enableDNSConfig(false)` and set the REST and WebSocket addresses. |
| [iOS](https://doc.easyim.ai/sdk/v5/ios/initialization.html) | Before calling `EMClient.shared().initializeSDK(with: EMOptions)`, set `enableDnsConfig = false` and configure `restServer` and `webSocketServer`. |
| [Web](https://doc.easyim.ai/sdk/v5/web/initialization.html) | `ChatClient.init({ appKey, serviceConfig: { serverUrls }, managers })` |

### Login

Use the login method for your platform with a user ID and user token.

| Platform | Login method |
| :--- | :--- |
| [Android](https://doc.easyim.ai/sdk/v5/android/login.html) | `loginWithToken(userId, token, EMCallBack)` |
| [iOS](https://doc.easyim.ai/sdk/v5/ios/login.html) | `login(withUsername:token:completion:)` |
| [Web](https://doc.easyim.ai/sdk/v5/web/login.html) | `client.login({ userId, token })` |

### Groups and chat rooms

Use the following SDK methods and message types for group and chat room interactions.

| Task | Android, iOS, and Web |
| :--- | :--- |
| Join a chat group<br/>[Android](https://doc.easyim.ai/sdk/v5/android/group_manage.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/group_manage.html) · [Web](https://doc.easyim.ai/sdk/v5/web/group_manage.html) | On Android, use `asyncJoinGroup`. On Web, use `groupManager.joinGroup({ groupId })`. On iOS, accept an invitation or apply to join a public group. To add members directly from the app server, use REST. |
| Send a group message<br/>[Android](https://doc.easyim.ai/sdk/v5/android/message_send.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html) · [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html) | On Android, use `setChatType(EMMessage.ChatType.GroupChat)`. On Web, use `conversationType:'groupChat'`. |
| Join a chat room<br/>[Android](https://doc.easyim.ai/sdk/v5/android/room_manage.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/room_manage.html) · [Web](https://doc.easyim.ai/sdk/v5/web/room_manage.html) | On Android, use `chatroomManager().joinChatRoom(chatroomId, EMValueCallBack)`. On iOS, use `joinChatroom:completion:`. On Web, use `chatRoomManager.joinChatRoom({ chatRoomId })`. |
| Send a chat room message<br/>[Android](https://doc.easyim.ai/sdk/v5/android/message_send.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html) · [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html) | On Android, use `setChatType(EMMessage.ChatType.ChatRoom)`. On Web, use `conversationType:'chatRoom'`. |
| Create a custom message<br/>[Android](https://doc.easyim.ai/sdk/v5/android/message_send.html) · [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html) · [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html) | On Android, use `EMCustomMessageBody(event)`. On iOS, use `EMCustomMessageBody(event:customExt:)`. On Web, use `createCustomMessage({...})`. |

## Related topics

- [Frequently Asked Questions](/solution/smart_contract/faq.html)
- [Official Resources and Glossary](/solution/smart_contract/downloads.html)
