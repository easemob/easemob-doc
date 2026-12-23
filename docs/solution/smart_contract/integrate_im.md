# Integrate the IM SDK

On Android, iOS, and Web, configure fixed domains, initialize the SDK, log in with a user token, and register message listeners. The client routes incoming messages by conversation type.

## Initialize the SDK and sign in

Log in with the [user token issued by the app server](/solution/smart_contract/setup_and_access.html). Replace the domains and App Key in the examples with the values for your app in the EasyIM Console.

::: tabs#code

@tab Android

```kotlin
val options = EMOptions().apply {
    setAppKey("your-org#your-app")
    enableDNSConfig(false)                          // EasyIM requires fixed domains.
    setRestServer("https://rest.example.com")       // REST address on the Overview page in the Console
    setWebSocketServer("ws.example.com")            // Hostname only, without the protocol or path
    setWebSocketPort(443)
    setEnableTLSConnection(true)
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken(userId, token, object : EMCallBack {
    override fun onSuccess() { /* You can now join groups and send messages. */ }
    override fun onError(code: Int, error: String?) { }
})

EMClient.getInstance().chatManager().addMessageListener(object : EMMessageListener {
    override fun onMessageReceived(messages: MutableList<EMMessage>?) {
        messages?.forEach { routeMessage(it) } // groupChat / chatRoom / singleChat
    }
})
```

@tab iOS

```swift
// Import <HyphenateChat/EMOptions+PrivateDeploy.h>. For Swift, expose it through a bridging header.
let options = EMOptions(appkey: "your-org#your-app")
options.enableDnsConfig = false
options.restServer = "https://rest.example.com"
options.webSocketServer = "ws.example.com"
options.webSocketPort = 443
options.enableTLSConnection = true
EMClient.shared().initializeSDK(with: options)

EMClient.shared().login(withUsername: userId, token: token) { _, error in
    if let error = error { print("login failed: \(error.errorDescription ?? "")") }
}

EMClient.shared().chatManager?.add(self, delegateQueue: nil) // Implement EMChatManagerDelegate.messagesDidReceive.
```

@tab Web

```javascript
import { ChatClient, ChatManager } from 'easemob-websdk';

const client = ChatClient.init({
  appKey: 'your-org#your-app',
  serviceConfig: {
    serverUrls: {
      restApiUrl: 'https://rest.example.com',
      wsUrl: 'wss://ws.example.com',
    },
  },
  managers: [ChatManager],
});
client.chatManager.addEventHandler('message', {
  onMessage: (message) => routeMessage(message),
});
await client.login({ userId: 'u_10001', token: userToken });
```

:::

## Route messages by conversation type

Use `conversationType` to route each message to the appropriate page. Use `groupChat` for tiered groups, `chatRoom` for voice rooms, and `singleChat` for support conversations. For custom messages, use `event` to select the card layout and the action it opens.

## Verify multi-device delivery

:::tip
**Verify delivery.** Log in to the same account on all three clients. Send a group message from any client and check that the other two receive it. Disconnect from the network for 30 seconds, reconnect, and check that all messages appear in the correct order.
:::

For details, see the initialization guides for [Android](https://doc.easyim.ai/sdk/v5/android/initialization.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/initialization.html), and [Web](https://doc.easyim.ai/sdk/v5/web/initialization.html) and the message sending guides for [Android](https://doc.easyim.ai/sdk/v5/android/message_send.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/message_send.html), and [Web](https://doc.easyim.ai/sdk/v5/web/message_send.html).

## Next steps

- [Manage User Groups and Membership](/solution/smart_contract/group_management.html)
- [Implement Trading and Activity Cards](/solution/smart_contract/message_cards.html)
- [Provide Support and Prevent Fraud](/solution/smart_contract/customer_service.html)
