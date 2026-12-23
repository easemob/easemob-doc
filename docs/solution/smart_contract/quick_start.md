# Try Group Chat and Voice Rooms

Use two devices or independent clients and two regular user accounts to test group messaging and the retrieval of messages missed while offline. Then join the same voice room to test text chat and audio playback. Replace the sample app credentials, fixed domains, user IDs, group IDs, and tokens with values from your test environment.

For details, see the [EasyIM Console](https://console.easyim.ai/user/login), [Create an app](https://doc.easyim.ai/product/console/app_create.html), [REST API overview](https://doc.easyim.ai/rest/overview.html), and [SDK v5 overview](https://doc.easyim.ai/sdk/v5/).

## Integration steps

### Step 1. Prepare test accounts and credentials

Follow [Integration prerequisites](/solution/smart_contract/setup_and_access.html) to create the app and test accounts and record your fixed domains. Prepare an official operations account, `u_official_ops`, and two regular accounts, `u_10001` and `u_10002`. To test voice rooms, you also need an Agora project and accounts for an instructor and a room moderator.

### Step 2. Obtain login tokens on the server

On the app server, use the Client ID and Client Secret to obtain an app token. Then use it to obtain a user token for an existing test user. Both requests use the same endpoint.

```bash
# 1) Get an app token with POST https://{host}/{org_name}/{app_name}/token
curl -X POST 'https://{host}/your_org/your_app/token' \
  -H 'Content-Type: application/json' \
  -d '{
    "grant_type": "client_credentials",
    "client_id": "YOUR_CLIENT_ID",
    "client_secret": "YOUR_CLIENT_SECRET"
  }'
```

```bash
# 2) Get a user token from the same endpoint with grant_type=inherit.
curl -X POST 'https://{host}/your_org/your_app/token' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "grant_type": "inherit",
    "username": "u_10001",
    "autoCreateUser": false,
    "ttl": 3600
  }'

# Response { "access_token": "YWMt...", "expires_in": 3600, "user": { "username": "u_10001", ... } }
```

:::tip
`autoCreateUser` is required. The `ttl` parameter and the `expires_in` response field normally use seconds. **VIP 5 clusters use milliseconds.** These requests specify the lifetime in seconds. For VIP 5 clusters, use milliseconds to set the lifetime and calculate when the cache expires.
:::

For details, see [Get an app token](https://doc.easyim.ai/rest/easemob_app_token.html), [Get a user token](https://doc.easyim.ai/rest/easemob_user_token.html), [Register a user with authorization](https://doc.easyim.ai/rest/account_register_authorized_single.html), and [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html).

For a Java example of server-side app token caching and refresh, see [Cache and refresh app tokens](/solution/smart_contract/setup_and_access.html#cache-and-refresh-app-tokens).

### Step 3. Create a group and exchange messages

On the app server, use the official operations account to create a public group. This example sets `maxusers` to 3,000, including the owner. Check your [plan limits](/solution/smart_contract/supported_platforms.html#limits-and-quotas) first. Save `data.groupid` from the response in the segmentation table and pass it to both clients as `groupId`.

```bash
# Create an onboarding group on the app server with POST /{org}/{app}/chatgroups
# maxusers includes the owner and defaults to 200. Check the plan limit (Free 100, Professional 300, Flagship 3,000).
curl -X POST 'https://{host}/your_org/your_app/chatgroups' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "groupname": "Onboarding · December 2026, cohort 3",
    "description": "30-day onboarding course. No private transfers or attempts to redirect users off the platform.",
    "public": true,
    "membersonly": false,
    "owner": "u_official_ops",
    "maxusers": 3000
  }'
# Save the group ID from data.groupid in the segmentation table.
```

Log in on each client with its own user token, join the same public group, and send a test message. These examples test client-initiated joins. For automatic group assignment by the app server after registration, see [Create a group and add members](/solution/smart_contract/group_management.html#create-a-group-and-add-members).

::: tabs#code

@tab Android

```kotlin
// Configure fixed domains during initialization, log in, join the group, and send a message.
val options = EMOptions().apply {
    setAppKey("your-org#your-app")
    enableDNSConfig(false)
    setRestServer("https://rest.example.com")
    setWebSocketServer("ws.example.com")
    setWebSocketPort(443)
    setEnableTLSConnection(true)
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken("u_10001", userToken, object : EMCallBack {
    override fun onSuccess() {
        EMClient.getInstance().groupManager().asyncJoinGroup(groupId, object : EMCallBack {
            override fun onSuccess() {
                val message = EMMessage.createTextSendMessage(
                    "You joined the group. Read the announcement to complete KYC.",
                    groupId
                )
                message.setChatType(EMMessage.ChatType.GroupChat)
                EMClient.getInstance().chatManager().sendMessage(message)
            }
            override fun onError(code: Int, error: String?) { }
        })
    }
    override fun onError(code: Int, error: String?) { }
})
```

@tab iOS

```swift
// Configure fixed domains during initialization, log in, join the group, and send a message.
// Import <HyphenateChat/EMOptions+PrivateDeploy.h>. For Swift, expose it through a bridging header.
let options = EMOptions(appkey: "your-org#your-app")
options.enableDnsConfig = false
options.restServer = "https://rest.example.com"
options.webSocketServer = "ws.example.com"
options.webSocketPort = 443
options.enableTLSConnection = true
EMClient.shared().initializeSDK(with: options)

EMClient.shared().login(withUsername: "u_10001", token: userToken) { _, error in
    guard error == nil else { return }
    EMClient.shared().groupManager?.joinPublicGroup(groupId) { _, joinError in
        guard joinError == nil else { return }
        let message = EMChatMessage(
            conversationID: groupId,
            body: EMTextMessageBody(text: "You joined the group. Read the announcement to complete KYC."),
            ext: nil
        )
        message.chatType = .groupChat
        EMClient.shared().chatManager?.send(message, progress: nil) { _, sendError in
            if let sendError {
                print("Failed to send message: \(sendError.errorDescription ?? "")")
            }
        }
    }
}
```

@tab Web

```javascript
// Initialize the SDK, log in, join the group, and send a message.
import { ChatClient, ChatManager, GroupManager, ChatRoomManager } from 'easemob-websdk';

const client = ChatClient.init({
  appKey: 'your-org#your-app',
  serviceConfig: {
    serverUrls: {
      restApiUrl: 'https://rest.example.com',
      wsUrl: 'wss://ws.example.com',
    },
  },
  managers: [ChatManager, GroupManager, ChatRoomManager],
});
client.chatManager.addEventHandler('message', {
  onMessage: (message) => routeMessage(message), // Use conversationType to route messages to a group, support chat, or room.
});
await client.login({ userId: 'u_10001', token: userToken });

await client.groupManager.joinGroup({ groupId: groupId });
const msg = client.chatManager.createTextMessage({
  conversationId: groupId,
  conversationType: 'groupChat',
  content: 'You joined the group. Read the announcement to complete KYC.',
});
await client.chatManager.sendMessage(msg);
```

:::

:::tip
**Verify group messaging.** Test Android, iOS, and Web with `u_10001` and `u_10002`. Run the join code on each client and confirm that they join the same group. When one client sends a message, other online clients should receive it in real time. Take the receiving client offline for 1 minute and send a message from another client during that time. When you reopen the app, message roaming should make the missed message available.
:::

For details, see [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Add a group member](https://doc.easyim.ai/rest/group_member_add_single.html), the group guides for [Android](https://doc.easyim.ai/sdk/v5/android/group_manage.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/group_manage.html), and [Web](https://doc.easyim.ai/sdk/v5/web/group_manage.html), and [Send a group message](https://doc.easyim.ai/rest/message_group.html).

### Step 4. Join a voice room and verify playback

In addition to the two regular accounts and the official operations account, create an instructor account, `u_teacher_01`, and a moderator account, `u_mod_01`. Create the IM chat room only once on the app server. Use `data.id` from the response as `chatroomId`, form the RTC channel name as `room_{chatroomId}`, and issue an RTC token for each participating user.

```bash
# 1) Create a chat room with POST /{org}/{app}/chatrooms
curl -X POST 'https://{host}/your_org/your_app/chatrooms' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Research team evening session · 12-04",
    "description": "Live trading review. No flooding the chat.",
    "owner": "u_teacher_01",
    "maxusers": 10000,
    "members": ["u_mod_01"]
  }'
# Use data.id as chatroomId. Always name the channel room_{chatroomId}.
```

The client joins the IM chat room to receive text and membership events and joins the corresponding RTC channel as an audience member. Before testing playback, have an instructor publish audio in the same channel. See [Manage speaker roles and mic seats](/solution/smart_contract/voice_rooms.html#manage-speaker-roles-and-mic-seats).

::: tabs#code

@tab Android

```kotlin
// 2) Join the chat room from the client and join the RTC channel as an audience member.
EMClient.getInstance().chatroomManager().joinChatRoom(chatroomId, object : EMValueCallBack<EMChatRoom> {
    override fun onSuccess(value: EMChatRoom?) { /* You can now send text in the room. */ }
    override fun onError(code: Int, error: String?) { }
})

val rtc = RtcEngine.create(context, appId, null)
rtc.setChannelProfile(Constants.CHANNEL_PROFILE_LIVE_BROADCASTING)
rtc.joinChannel(rtcToken, "room_$chatroomId", uid, ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE // Listen only
})
```

@tab iOS

```swift
// 2) Join the chat room from the client and join the RTC channel as an audience member.
EMClient.shared().roomManager?.joinChatroom(chatroomId) { _, error in
    if error == nil { /* You can now send text in the room. */ }
}

let rtcKit = AgoraRtcEngineKit.sharedEngine(withAppId: appId, delegate: nil)
rtcKit.setChannelProfile(.liveBroadcasting)
let options = AgoraRtcChannelMediaOptions()
options.clientRoleType = .audience // Listen only
rtcKit.joinChannel(
    byToken: rtcToken,
    channelId: "room_\(chatroomId)",
    uid: uid,
    mediaOptions: options
)
```

@tab Web

```javascript
// 2) Join the chat room from the client and join the RTC channel as an audience member.
// Reuse the client from the previous step. Register ChatRoomManager during initialization.
await client.chatRoomManager.joinChatRoom({ chatRoomId: chatroomId });

const rtcClient = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
// On Web, register the listener before join. Audience members must subscribe to and play remote audio explicitly to hear it.
rtcClient.on('user-published', async (user, mediaType) => {
  if (mediaType !== 'audio') return;
  await rtcClient.subscribe(user, mediaType);
  user.audioTrack.play();
});
await rtcClient.setClientRole('audience'); // Listen only
await rtcClient.join(appId, `room_${chatroomId}`, rtcToken, uid);
```

:::

:::tip
On the app server, map each user to a stable, nonnegative numeric `uid`. Do not generate a random value each time the user joins. Use `UInt` on iOS and `Int` on Android. The app server issues `rtcToken` using the App ID, App Certificate, channel name, and `uid`. The client joins the channel with the corresponding parameters.
:::

For details, see [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html), the chat room guides for [Android](https://doc.easyim.ai/sdk/v5/android/room_manage.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/room_manage.html), and [Web](https://doc.easyim.ai/sdk/v5/web/room_manage.html), and the [Agora RTC API reference](https://docs.agora.io/en/api-reference/api-ref).

## Verify the integration

- The app server can obtain an app token. After logging in with a user token, each client can see the messages it sends.
- The onboarding group exists and the official operations account `u_official_ops` owns it. The `members` array excludes the owner.
- Both regular users have joined the same group. When user A sends a message, user B can receive it in real time. User B can also retrieve missed messages after logging back in.
- The RTC channel name follows the `room_{chatroomId}` pattern. Audience members can hear the instructor and receive in-room text after joining. They do not publish audio by default.
- You have enabled **Friend relationship check** in the EasyIM Console as described in the [Fraud prevention checklist](/solution/smart_contract/customer_service.html#fraud-prevention-checklist). Regular users cannot start one-to-one chats with each other. The app server can send messages on behalf of official support. Before a user can start a one-to-one chat with support from the client, the two accounts must be friends.

For details, see [Limits and quotas](https://doc.easyim.ai/product/limitation.html), [Send a group message](https://doc.easyim.ai/rest/message_group.html), and [Chat rooms on Web](https://doc.easyim.ai/sdk/v5/web/room_manage.html).

## Next steps

- [Integration Prerequisites](/solution/smart_contract/setup_and_access.html)
- [Manage User Groups and Membership](/solution/smart_contract/group_management.html)
- [Build Voice Rooms for Trading and AMAs](/solution/smart_contract/voice_rooms.html)
