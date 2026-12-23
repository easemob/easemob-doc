# Build Voice Rooms for Trading and AMAs

Users enter a voice room from a group card or a live session reminder. The IM chat room handles text and membership events, the Agora RTC channel carries audio, and the app server manages mic seats. For your first integration test, follow the [quick start](/solution/smart_contract/quick_start.html) to verify audience playback.

## Room model

Each voice room maps to one IM chat room, one RTC channel, and a set of mic seat states that the app server maintains.

| Component | Rule |
| :--- | :--- |
| Chat room | Create the room with `POST /chatrooms`. Use it for text, gifts, announcements, and membership events. |
| Channel name | Always use `room_{chatroomId}`. Do not generate a second set of IDs. |
| Roles | Audience members (`audience`) only subscribe. Broadcasters (`broadcaster`) publish audio. |
| Mic seats | Use an app key-value store (`seat_0..seat_n`) to record the `userId`, state, and update time. Do not write mic seat states to the chat room's `custom` field. |
| Lifecycle | Create the room when the session starts. Audience members join and can take or leave mic seats. When the session ends, destroy the chat room and clear all mic seats. |

## Create and join a room

The app server generates a `roomId`, creates the chat room, writes the `chatroomId` from the response to the app database, and initializes the mic seats. It then returns `chatroomId`, `channelName`, `rtcToken`, and a snapshot of the mic seats to the client.

```bash
# The default room limit is 10,000 including the owner. You can request an increase. Set maxusers explicitly because the field defaults to 1000.
curl -X POST 'https://{host}/your_org/your_app/chatrooms' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Research team evening session · 12-04",
    "description": "Live trading review. No flooding the chat.",
    "owner": "u_teacher_01",
    "maxusers": 5000,
    "members": ["u_mod_01"]
  }'
```

After joining the IM chat room, audience members join the corresponding RTC channel in listen-only mode. On Web, register the remote audio publication listener before joining the channel. When the event fires, subscribe to the audio and play it.

::: tabs#code

@tab Android

```kotlin
// Join as an audience member to listen without publishing audio.
rtc.setChannelProfile(Constants.CHANNEL_PROFILE_LIVE_BROADCASTING)
rtc.joinChannel(rtcToken, channelName, uid, ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
})
```

@tab iOS

```swift
rtcKit.setChannelProfile(.liveBroadcasting)
let options = AgoraRtcChannelMediaOptions()
options.clientRoleType = .audience
rtcKit.joinChannel(byToken: rtcToken, channelId: channelName, uid: uid, mediaOptions: options)
```

@tab Web

```javascript
// On Web, audience members must explicitly subscribe to remote audio and start playback.
rtcClient.on('user-published', async (user, mediaType) => {
  if (mediaType !== 'audio') return;
  await rtcClient.subscribe(user, mediaType);
  user.audioTrack.play();
});
await rtcClient.setClientRole('audience');
await rtcClient.join(appId, channelName, rtcToken, uid);
```

:::

:::tip
The app server assigns each user a stable numeric `uid` and provides the channel name. If a user cannot join, display a clear error code on the client and limit the number of retries.
:::

## Manage speaker roles and mic seats

Switch RTC roles when users take or leave a mic seat. They do not need to rejoin the channel. Native clients automatically publish audio when switching to the broadcaster role, so mute the microphone before switching and unmute it only after the switch succeeds. When leaving a seat, stop publishing before switching back to the audience role. The iOS example shows only how to take a mic seat.

::: tabs#code

@tab Android

```kotlin
// Take a mic seat. Mute first, then switch to broadcaster and publish audio.
rtc.muteLocalAudioStream(true)
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_BROADCASTER
    publishMicrophoneTrack = true
})
rtc.muteLocalAudioStream(false)

// Leave a mic seat. Stop publishing first, then switch back to the audience role.
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
    publishMicrophoneTrack = false
})
```

@tab iOS

```swift
rtcKit.muteLocalAudioStream(true)
let onMic = AgoraRtcChannelMediaOptions()
onMic.clientRoleType = .broadcaster
onMic.publishMicrophoneTrack = true
rtcKit.updateChannel(with: onMic)
rtcKit.muteLocalAudioStream(false)
```

@tab Web

```javascript
// Take a mic seat. Create a microphone track, switch to host, and call publish.
const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
await rtcClient.setClientRole('host');
await rtcClient.publish([micTrack]);

// Leave a mic seat. Call unpublish, close the track, and switch back to audience.
await rtcClient.unpublish([micTrack]);
micTrack.close();
await rtcClient.setClientRole('audience');
```

:::

Only one broadcaster can occupy a mic seat at a time. The app server locks the seat before a user takes it and writes the assignment to the key-value store on success. If the role switch fails, roll back the seat state in the store. After reconnection, compare the seat snapshot with the list of online RTC users and release seats held by users who are offline.

## Moderate room messages

- Send in-room text through the chat room. On Android and iOS, set `chatType` to the chat room type. On Web, pass `conversationType: 'chatRoom'`. Do not send in-room messages to a chat group.
- When traffic exceeds 20 messages per second in a chat room, the system discards low-priority messages first. Use `priority: 'high'` for trading signals and `normal` for regular messages. **The system can still discard messages** marked `high`. For important signals, also use a group announcement or confirm delivery with a server receipt.
- Use the chat room management APIs to mute or remove members or add them to the blocklist. Add instructors and admins to the allowlist.
- Prohibit external links and QR codes in the room. Apply stricter moderation rules than in standard groups.

This request mutes a chat room member.

```bash
# To mute chat room members, set mute_duration in milliseconds. Use 0 to unmute or -1 to mute indefinitely.
curl -X POST 'https://{host}/your_org/your_app/chatrooms/998877/mute' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{ "usernames": ["u_spam_01"], "mute_duration": 600000 }'
```

## Record and replay sessions

We recommend enabling Agora Cloud Recording for live trading sessions and AMAs so users can replay sessions and you can archive them for compliance. Start recording from the app server using the same channel name and `uid` rules as the live session. Store files in object storage and link to the replay from the group announcement and content center. If recording fails, log the task status and take corrective action without interrupting the live session.

For details, see [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html), [Send chat room messages (message discard rules)](https://doc.easyim.ai/rest/message_chatroom.html#chat-room-message-discard-logic), the chat room guides for [Android](https://doc.easyim.ai/sdk/v5/android/room_manage.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/room_manage.html), and [Web](https://doc.easyim.ai/sdk/v5/web/room_manage.html), [Mute chat room members](https://doc.easyim.ai/rest/chatroom_member_mute.html), [Destroy a chat room](https://doc.easyim.ai/rest/chatroom_delete.html), and the [Agora RTC API reference](https://docs.agora.io/en/api-reference/api-ref).

## Next steps

- [Handle Network Issues and Prepare for Launch](/solution/smart_contract/offline_and_recovery.html)
- [Enable Value-Added Services](/solution/smart_contract/value_added_services.html)
