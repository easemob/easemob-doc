# Frequently Asked Questions

Find answers about onboarding groups, restrictions on one-to-one chat, trading security, voice rooms, and multilingual support.

## Should I use a group or a chat room for onboarding?

Use a chat group. Members retain their membership while offline and can retrieve roaming messages when they log back in. This makes groups suitable for a 30-day onboarding course. Chat rooms work well for live events such as AMAs. Regular members automatically leave a chat room after more than 2 minutes offline, except for members on the allowlist.

## How do I create a group for 3,000 members?

Check your plan's membership limit first. The Free, Professional, and Flagship plans support 100, 300, and 3,000 members respectively, including the group owner. If your plan supports 3,000 members, explicitly set `maxusers: 3000` in the creation request. If omitted, `maxusers` defaults to 200. Use the official operations account as the group owner and assign members by registration cohort. Create a new group when the current one fills up to avoid splitting groups later or mixing cohorts.

## What happens to users who have not converted after 30 days?

First, mark users who have not converted as **Unconverted** in the app database and add them to the reassignment pool. Then remove them one at a time (`DELETE /chatgroups/{id}/users/{username}`). Confirm that the group is empty before you destroy it (`DELETE /chatgroups/{id}`). You can retry failed IM operations. Assign users to a new group the next time they log in. Do not reuse the ID of a destroyed group.

## Why restrict direct messaging between users?

Restricting one-to-one chat helps prevent fraud involving support impersonation, fake airdrops, and private transfers. Enable **Friend relationship check** in the EasyIM Console so that only friends can exchange one-to-one messages through the client. In your app, offer access only to official support accounts. Hide the options for regular users to add each other as friends or chat privately. The app server can still send official notifications and replies on behalf of support agents.

## How do I prevent forged cards from triggering trades?

Cards only display information and link to a page. They contain no keys or order instructions. The trading page rechecks the user's login status, risk level, margin, and market conditions. It submits the order only after the user confirms it. Ensure idempotency for each combination of user and `signalId`, and disable expired cards by graying them out. Clicking a card alone cannot execute a trade.

## Why use Agora RTC for voice rooms?

Live trading sessions, AMAs, and trade reviews require large rooms, control over mic seats, and a customizable interface. Agora RTC carries the audio. The IM chat room manages membership and text interactions. Use the same setup for small private meetings so you can manage mic seats, recording, and playback consistently.

## Why are offline notifications missing in large groups?

Offline push is disabled by default for groups with more than 3,000 members. You can request activation. For events, you can use instant push, in-app notification dots, or reminders when a session goes live. You can also split a large group into smaller groups by activity level.

## How do I support a multilingual community?

Use message translation for text and maintain multilingual templates for group announcements, trading signal descriptions, and canned support replies. In voice rooms, use the instructor's language as the primary language and provide transcripts and written summaries. Translation is an aid only. Base compliance reviews on the original content.

For details, see [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Send a group message](https://doc.easyim.ai/rest/message_group.html), [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html), and the [Agora RTC API reference](https://docs.agora.io/en/api-reference/api-ref).

## Related topics

- [Manage User Groups and Membership](/solution/smart_contract/group_management.html)
- [Provide Support and Prevent Fraud](/solution/smart_contract/customer_service.html)
- [Official Resources and Glossary](/solution/smart_contract/downloads.html)
