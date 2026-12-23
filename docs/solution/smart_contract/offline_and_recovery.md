# Handle Network Issues and Prepare for Launch

Check group message rates and chat room message priorities during bursts of trading signals, red packets, and prize draw results. On unstable networks and after reconnection, verify audio subscriptions and mic seat records. Before launch, check authentication, messaging, risk controls, and push settings.

## Handle message spikes

- Trading signals, red packets, and prize draw results can cause traffic spikes. Send group messages from the app server through `POST /messages/chatgroups`. Target up to 3 groups per call and send up to 20 messages per second. Do not send group messages in a loop from the client.
- When a chat room receives more than 20 messages per second, the system discards low-priority messages. Set the priority to `high` for signals and announcements and `normal` for casual chat.
- Groups with more than 3,000 members do not support offline push by default. Use instant push or in-app notification dots for event announcements.
- Select the target audience before sending messages in bulk. Queue failed tasks for retry so they do not block the main workflow.

## Recover audio on unstable networks

- Check microphone permissions and the network type before joining a voice room. On unstable networks, prompt users to switch to listen-only mode.
- Audience members subscribe to audio without publishing it. On Web, listen for `user-published` before calling `join`. In the callback, call `subscribe` and then `play`. Native clients subscribe automatically by default. If a user fails to take a mic seat, roll back the seat assignment in the key-value store.
- After reconnecting, fetch a snapshot of mic seats, compare it with the list of online RTC users, and release seats held by users who are offline.
- If text and audio are out of sync, rely on the audio and use text as a supplement. Send important signals through both cards and announcements at the same time.

## Launch checklist

- The segmentation, group mapping, and cohort tables are in place. You can safely retry tier upgrades and reassignment tasks without duplicating their effects.
- Only the app server issues tokens. Clients hold no app tokens, App Certificates, or Client Secrets.
- An official operations account owns each onboarding group. Each KOL owns their group, and the platform retains an admin role.
- **Friend relationship check** is enabled. Regular users cannot start one-to-one chats with each other. Support accounts can chat normally.
- The app server checks permissions for all group announcement, mute, mute-all, allowlist, blocklist, and admin APIs.
- Copy trading cards contain no keys or executable instructions. Clicking a card opens the trading page, where users must confirm the trade again.
- Red packet and prize draw ledgers enforce idempotency. Repeated claims do not cause duplicate debits.
- Content moderation covers one-to-one chats, group chats, and chat rooms. Actions taken on rule matches are logged.
- Voice rooms use consistent rules for channel names, `uid` values, and RTC tokens. Recovery procedures cover failed recording tasks.
- Offline push and instant push use separate delivery paths. Notifications contain no sensitive asset information.
- You can trace bans, unbans, and appeals from start to finish. All administrative actions are logged.

For details, see [Limits and quotas](https://doc.easyim.ai/product/limitation.html), [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html), and the [SDK v5 overview](https://doc.easyim.ai/sdk/v5/).

## Next steps

- [Supported Platforms and Limits](/solution/smart_contract/supported_platforms.html)
- [Frequently Asked Questions](/solution/smart_contract/faq.html)
