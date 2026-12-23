# Smart Contracts Overview

This guide shows how to build in-app communities and provide real-time support for a Web3 digital asset trading platform. Use EasyIM for group chats, chat rooms, and one-to-one conversations with support agents. Use Agora RTC for live audio in trading rooms and ask-me-anything (AMA) sessions.

Your app server can assign users to onboarding groups when they register and adjust their group memberships over the next 30 days based on identity verification (KYC), deposits, and trading history. It also handles trade confirmation and risk controls.

:::tip
This guide applies to the **EasyIM v5 SDKs** for Android, iOS, and Web. Get your app's fixed REST and WebSocket addresses from the [EasyIM Console](https://console.easyim.ai/user/login) and disable DNSConfig. For API details, see the [EasyIM documentation](https://doc.easyim.ai).

This guide covers in-app communities and support workflows on contract trading platforms. It excludes on-chain contract deployment, spot market making, and exchange matching engines.
:::

## Get started

Choose a guide based on the task you want to verify.

| Task | Guide | Expected result |
| :--- | :--- | :--- |
| Test basic communication | [Quick start](/solution/smart_contract/quick_start.html) | Two test users exchange group messages. Audience members hear the instructor and see in-room text. |
| Automate group assignment | [Group assignment and upgrade sequence](/solution/smart_contract/group_management.html#group-assignment-and-upgrade-sequence) · [Integration prerequisites](/solution/smart_contract/setup_and_access.html) | The app server assigns users by cohort and updates tags and group memberships based on user activity. |
| Implement user interactions | [Custom message protocol](/solution/smart_contract/message_cards.html#custom-message-protocol) · [Manage speaker roles and mic seats](/solution/smart_contract/voice_rooms.html#manage-speaker-roles-and-mic-seats) | Users can view copy trading cards, confirm trades, or take a mic seat to ask questions. |
| Verify security and reliability | [Fraud prevention checklist](/solution/smart_contract/customer_service.html#fraud-prevention-checklist) · [Launch checklist](/solution/smart_contract/offline_and_recovery.html#launch-checklist) | Restrict private chats between regular users and check error handling for messaging, audio, and administrative actions. |
| Check APIs and limits | [API reference](/solution/smart_contract/api_reference.html) · [Limits and quotas](/solution/smart_contract/supported_platforms.html#limits-and-quotas) | Verify SDK methods, REST APIs, group capacity, and rate limits. |

## Key concepts

The platform uses the same app user IDs and tags across three types of interaction. Tiered groups maintain long-term memberships. Chat rooms and RTC channels support live events. One-to-one chats with official support and tickets handle inquiries. The app server determines which groups users can join based on registration cohort and activity. The risk management system handles moderation, restrictions on private chats, and bans.

Design safeguards against support impersonation, fake airdrops, and private transfers. Keep trading signals from instructors and content that promises returns available for audit. Operations teams track joins, activity, and conversions for each group. If the plan allows, they create groups in batches of 3,000 members each, including the owner.

### Business scenarios

The following workflows cover onboarding, trading, live events, and support.

| Scenario | Workflow |
| :--- | :--- |
| Group assignment after registration | The app server adds users to an onboarding group with available seats in the current cohort. When the group fills up, it creates a group for the next cohort. |
| 30-day onboarding course | Schedule daily lessons on KYC, deposits, spot trading, and contract trading. Include check-ins, red packets, and daily tasks. |
| Behavior-based tier changes | The app server adjusts group memberships based on KYC, deposit, and trading events. Users who have not converted after 30 days return to the reassignment pool and receive a new assignment at their next login. |
| Private communities for key opinion leaders (KOLs) | Channel partners manage standard, asset-verified, and signal groups, publish announcements and tasks, and view metrics by channel. |
| Live trading rooms and AMAs | Instructors, research teams, or project teams use voice rooms to explain strategies, publish daily reports, or answer questions. Users can send text and gifts and view copy trading cards. |
| 24/7 support | Users contact official support through a floating widget in the group. Bots, agents, or the ticketing system provide multilingual support. By default, regular users cannot message each other privately. |

Copy trading, red packets, and prize draws are optional. See [Trading and activity cards](/solution/smart_contract/message_cards.html).

For details, see [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html), and [Send a one-to-one message](https://doc.easyim.ai/rest/message_single.html).

### Compare interaction patterns

Set latency targets, reconnection policies, and acceptance criteria separately for each type of interaction.

| Aspect | Community (asynchronous) | Live events (synchronous) | Support (one-to-one) |
| :--- | :--- | :--- | :--- |
| Trigger | Registration, tier upgrade, content notification, or group activity | Live session reminder, room entry point, or AMA calendar | In-group widget, ticket, or support entry point |
| Components | IM chat groups or chat rooms and offline push | Chat room and RTC channel | One-to-one IM chat and ticketing system |
| Typical latency | Delivery within seconds, with missed messages available after reconnection | 200–400 ms. Users notice interruptions and echo. | First response within seconds. Tickets can queue. |
| Disconnection handling | Retrieve missed messages after reconnection and fill gaps through message roaming. | Reconnect after brief interruptions. For longer outages, release the mic seat and notify the user. | Retain conversations and persist ticket status. |
| Content | Text, images, voice, video, and custom cards | Audio tracks, in-room text, and animated gifts | Text, images, voice, files, and ticket cards |
| Key metrics | Join rate, group activity, content reach, and conversion rate | Room entry rate, time in room, mic seat success rate, and interruption rate | First response time, resolution rate, satisfaction, and fraud attempts blocked |
| Common issues | User has not joined, is muted, or encounters a moderation block or a full group. | Mic seat conflicts, missing permissions, or stream interruptions on unstable networks | Offline agents, undelivered messages, or impersonators directing users off the platform |

For details, see [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Send a group message](https://doc.easyim.ai/rest/message_group.html), [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html), and the [Agora RTC API reference](https://docs.agora.io/en/api-reference/api-ref).

## Use cases and implementation guides

Choose features based on your use case. You can integrate and verify each feature independently.

| Use case | User need | Key features | Implementation guide |
| :--- | :--- | :--- | :--- |
| Group assignment after registration | Get guidance immediately after registering | Automatic group creation and assignment, welcome messages | [Create a group and add members](/solution/smart_contract/group_management.html#create-a-group-and-add-members) |
| 30-day onboarding course | Find the next task based on progress | Group announcements, task cards, and check-in red packets | [Evaluate conversion](/solution/smart_contract/group_management.html#evaluate-conversion-and-remove-members) · [Message protocol](/solution/smart_contract/message_cards.html#custom-message-protocol) |
| Dedicated KYC support | Get relevant guidance after verification | Segmentation tags, automatic group transfers, and exclusive content | [Group types](/solution/smart_contract/group_management.html#group-types-and-membership-rules) · [Evaluate conversion](/solution/smart_contract/group_management.html#evaluate-conversion-and-remove-members) |
| Trading groups | Receive market updates, strategies, and risk alerts | Daily research reports, trading cards, and bulk messaging | [Target messages by user segment](/solution/smart_contract/message_cards.html#target-messages-by-user-segment) |
| Users who have not converted | Leave completed courses and join a new cohort at the next login | Scheduled checks, destruction of empty groups, and reassignment | [Evaluate conversion and remove members](/solution/smart_contract/group_management.html#evaluate-conversion-and-remove-members) |
| KOL groups | Migrate a community and view channel metrics | Group creation, QR codes or links, group management, and dashboards | [Manage KOL groups](/solution/smart_contract/group_management.html#manage-kol-groups) |
| Asset-verified and signal groups | Join based on asset requirements and restrict posting | Asset verification, group tiers, and muting all members | [Manage KOL groups](/solution/smart_contract/group_management.html#manage-kol-groups) · [Mute rules](/solution/smart_contract/customer_service.html#keyword-filters-and-mute-rules) |
| Live trading rooms and AMAs | Listen to explanations, take a mic seat to ask questions, and view copy trading cards | Voice rooms, mic seats, and in-room text | [Voice rooms](/solution/smart_contract/voice_rooms.html) |
| Copy trading and PnL sharing | Confirm copy trading parameters and share profit and loss on a position | Custom messages, deep links, and app ledgers | [Copy trading workflow](/solution/smart_contract/message_cards.html#copy-trading-workflow) · [Message protocol](/solution/smart_contract/message_cards.html#custom-message-protocol) |
| 24/7 support and fraud prevention | Find official support and report impersonators | One-to-one chats, tickets, bots, and restrictions on private chats | [Support and risk controls](/solution/smart_contract/customer_service.html) |

:::tip
First, test registration, onboarding group membership, and one-to-one support chats. Next, integrate KOL groups and live trading rooms. Finally, add red packets, prize draws, and targeted content notifications as needed.
:::

For details, see [Limits and quotas](https://doc.easyim.ai/product/limitation.html) and [REST API overview](https://doc.easyim.ai/rest/overview.html).

## User journey

From registration through conversion, the segmentation engine updates group memberships in response to app events. Support and risk controls apply throughout the process.

For details, see [Product features](https://doc.easyim.ai/product/product_function.html), [Limits and quotas](https://doc.easyim.ai/product/limitation.html), and the [SDK v5 overview](https://doc.easyim.ai/sdk/v5/).

1. **Create an account.** The app server creates an IM account from the app user ID, stores the initial tags, and issues a user token to the client.
2. **Assign an onboarding group.** The segmentation engine checks group capacity for the current registration cohort and creates a group if necessary. After the user joins, the app server sends a welcome message and a 30-day course schedule on behalf of the official account.
3. **Schedule lessons and tasks.** Send daily KYC instructions, deposit tutorials, spot and contract trading lessons, and information about check-ins, red packets, and prize draws. Users can mention support in the group or submit a ticket through the floating widget.
4. **Update tags.** A scheduled job evaluates KYC, deposit, and trading events and marks users as converted, unconverted, or pending. It also updates group memberships and notification lists.
5. **Adjust group memberships.** Users who convert move to a KYC or trading group. Users who do not convert return to the reassignment pool until their next login. Destroy a cohort group only after it is empty.
6. **Join a channel partner's group.** Users join KOL groups through a QR code or link. If their assets meet the threshold, they can join an asset-verified group. Signal groups mute all members by default. Only admins and instructors on the allowlist can post.
7. **Attend live events.** Users open a live trading room or AMA from a group card or live session reminder. They can listen, take a mic seat to ask questions, and view text and copy trading cards. After the event, they can access the replay and summary in the group.
8. **Get support.** Agents handle inquiries through one-to-one chats and tickets. The risk management system blocks prohibited content, detects support impersonation and attempts to redirect users through external links, and records bans and appeals.

If a user cannot join a group, a mic seat is already taken, or support is offline, show the specific status and reason on the client. This helps prevent repeated join attempts, mic seat requests, and duplicate inquiries.

For details, see [Register a user with authorization](https://doc.easyim.ai/rest/account_register_authorized_single.html), [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Add a group member](https://doc.easyim.ai/rest/group_member_add_single.html), and [Send a group message](https://doc.easyim.ai/rest/message_group.html).

## Architecture

Chat groups, chat rooms, and one-to-one chats share one account system. The diagram shows how EasyIM, Agora RTC, and the app server divide responsibilities for each use case.

<div>
<svg width="100%" viewBox="0 0 940 544" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Responsibilities of EasyIM, Agora RTC, and the app server for Web3 communities, live events, and support">
<text x="209" y="34" text-anchor="middle" style="font:600 10.5px 'JetBrains Mono',monospace;fill:#1464e8;letter-spacing:.4px">IM (EasyIM)</text>
<text x="481" y="34" text-anchor="middle" style="font:600 10.5px 'JetBrains Mono',monospace;fill:#1464e8;letter-spacing:.4px">RTC (Agora)</text>
<text x="742" y="34" text-anchor="middle" style="font:600 10.5px 'JetBrains Mono',monospace;fill:#1464e8;letter-spacing:.4px">App server</text>
<rect x="30" y="52" width="880" height="152" rx="12" style="fill:#ffffff;stroke:#dbe3ee;stroke-width:1.2"/>
<rect x="30" y="52" width="4" height="152" rx="2" fill="#1464e8"/>
<text x="46" y="78" style="font:600 14px 'Noto Sans SC',sans-serif;fill:#0f172a">Community (asynchronous)</text>
<text x="46" y="96" style="font:400 11px 'Noto Sans SC',sans-serif;fill:#64748b">Onboarding · Tier upgrades · Trading activities</text>
<rect x="46" y="108" width="326" height="84" rx="9" style="fill:#eef4ff;stroke:#c9d9f5;stroke-width:1"/>
<text x="60" y="132" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">IM · Chat groups</text>
<text x="60" y="152" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Onboarding / KYC / Trading / KOL / Signal groups</text>
<text x="60" y="170" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Mute all + allowlist · Notices · Automatic tier changes</text>
<rect x="386" y="108" width="190" height="84" rx="9" style="fill:#fbfbfc;stroke:#e6eaf1;stroke-width:1;stroke-dasharray:4 3"/>
<text x="400" y="132" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">RTC · Not used</text>
<text x="400" y="152" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">No media channel</text>
<text x="400" y="170" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Group messages, cards, push</text>
<rect x="590" y="108" width="304" height="84" rx="9" style="fill:#f7f9fc;stroke:#dbe3ee;stroke-width:1"/>
<text x="604" y="132" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">App · Segmentation and ledgers</text>
<text x="604" y="152" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Segmentation · Tagged users · Group mappings</text>
<text x="604" y="170" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Copy trading, red packet, and prize draw ledgers</text>
<rect x="30" y="216" width="880" height="152" rx="12" style="fill:#ffffff;stroke:#dbe3ee;stroke-width:1.2"/>
<rect x="30" y="216" width="4" height="152" rx="2" fill="#0f9d6e"/>
<text x="46" y="242" style="font:600 14px 'Noto Sans SC',sans-serif;fill:#0f172a">Live events (synchronous)</text>
<text x="46" y="260" style="font:400 11px 'Noto Sans SC',sans-serif;fill:#64748b">Live trading rooms · AMAs · Trade reviews</text>
<rect x="46" y="272" width="326" height="84" rx="9" style="fill:#eef4ff;stroke:#c9d9f5;stroke-width:1"/>
<text x="60" y="296" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">IM · Chat rooms</text>
<text x="60" y="316" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">In-room text · Announcements · Joins and departures</text>
<text x="60" y="334" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Open rooms from group cards or live session reminders</text>
<rect x="386" y="272" width="190" height="84" rx="9" style="fill:#f1fbf6;stroke:#c9ecdb;stroke-width:1"/>
<text x="400" y="296" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">RTC · Voice rooms</text>
<text x="400" y="314" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Channel room_{chatroomId}</text>
<text x="400" y="330" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Broadcasters and audience<tspan x="400" dy="13">Poor networks · Echo control</tspan></text>
<rect x="590" y="272" width="304" height="84" rx="9" style="fill:#f7f9fc;stroke:#dbe3ee;stroke-width:1"/>
<text x="604" y="296" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">App · Rooms and mic seats</text>
<text x="604" y="316" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Room creation · Channel names · RTC tokens</text>
<text x="604" y="334" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Mic seat reconciliation · Recording tasks</text>
<rect x="30" y="380" width="880" height="152" rx="12" style="fill:#ffffff;stroke:#dbe3ee;stroke-width:1.2"/>
<rect x="30" y="380" width="4" height="152" rx="2" fill="#b45309"/>
<text x="46" y="406" style="font:600 14px 'Noto Sans SC',sans-serif;fill:#0f172a">Support (one-to-one)</text>
<text x="46" y="424" style="font:400 11px 'Noto Sans SC',sans-serif;fill:#64748b">Support agents · Tickets · Risk controls</text>
<rect x="46" y="436" width="326" height="84" rx="9" style="fill:#eef4ff;stroke:#c9d9f5;stroke-width:1"/>
<text x="60" y="460" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">IM · One-to-one chats</text>
<text x="60" y="480" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">User ↔ Official support · Ticket cards</text>
<text x="60" y="498" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Friend checks prevent private chats between users</text>
<rect x="386" y="436" width="190" height="84" rx="9" style="fill:#fbfbfc;stroke:#e6eaf1;stroke-width:1;stroke-dasharray:4 3"/>
<text x="400" y="460" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">RTC · Not used</text>
<text x="400" y="480" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Text and voice messages</text>
<text x="400" y="498" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">No channel required</text>
<rect x="590" y="436" width="304" height="84" rx="9" style="fill:#f7f9fc;stroke:#dbe3ee;stroke-width:1"/>
<text x="604" y="460" style="font:600 12px 'Noto Sans SC',sans-serif;fill:#334155">App · Support and risk controls</text>
<text x="604" y="480" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Skill-based routing · SLAs · Tickets</text>
<text x="604" y="498" style="font:400 10.5px 'Noto Sans SC',sans-serif;fill:#64748b">Moderation · Ban appeals · Audit trail</text>
</svg>
</div>

| Use case | EasyIM | Agora RTC | App server |
| :--- | :--- | :--- | :--- |
| Tiered communities | Group membership, announcements, muting all members, and allowlists | Not required | Manage segmentation rules, tags, group mappings, and ledgers for copy trading, red packets, and prize draws. Call IM APIs to update memberships. |
| Live trading rooms and AMAs | Chat room membership events, announcements, text, and room entry cards | Carry audio in `room_{chatroomId}`, manage broadcaster and audience roles, and handle unstable networks and echo. | Create rooms, assign channel names, issue RTC tokens, reconcile mic seats, and start recording. |
| Support | One-to-one chats with official support, ticket cards, and friend relationship checks | Not required | Assign agents by skill group, track service-level agreements (SLAs) and tickets, and record moderation actions, bans, and appeals. |

:::tip
The app server issues tokens, determines user tiers, and maintains the ledgers. Clients receive only the user credentials needed to log in and the parameters needed to join a room.
:::

For details, see the initialization guides for [Android](https://doc.easyim.ai/sdk/v5/android/initialization.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/initialization.html), and [Web](https://doc.easyim.ai/sdk/v5/web/initialization.html).

## Feature requirements

Use this checklist to identify required and optional features for the solution.

| Feature | Component | Requirement | Details |
| :--- | :--- | :--- | :--- |
| Tiered groups | IM chat groups | Required | Onboarding, KYC, trading, KOL, and signal groups. Signal groups mute all members and use an allowlist. Plans support 100, 300, or 3,000 members including the owner. You can pay to raise the limit. Groups with more than 3,000 members do not support offline push by default. |
| Chat rooms | IM chat rooms | Required | Use for public events such as AMAs. Regular members automatically leave after more than 2 minutes offline, except for members on the allowlist. |
| One-to-one support | One-to-one IM chat | Required | Users can chat only with official support accounts. Prevent regular users from messaging each other privately. |
| Group management | IM REST APIs and client | Required | Announcements, muting, member removal, blocklists, admins, and join approvals. |
| Custom message cards | IM custom messages | Required | Copy trading, PnL sharing, red packets, prize draws, tasks, and group announcement cards. |
| Voice rooms | Agora RTC | Strongly recommended | Live trading, trade reviews, and AMAs. Audience members listen while instructors take mic seats. |
| Content moderation | Value-added service | Required | Configure text, image, audio, and video moderation separately for one-to-one chats, group chats, and chat rooms. |
| Message translation | Value-added service | Strongly recommended | Multilingual communities and support across languages. |
| Speech to text | Value-added service | Optional | Transcribe spoken trading signals for search and compliance records. |
| Offline push | IM with FCM or APNs | Required | Notify offline users of group messages, support replies, and live sessions. |
| Instant push | Value-added service | Optional | Send campaign notifications and market alerts in bulk. |
| Cloud recording | Agora Cloud Recording | Optional | Provide replays of live trading sessions and AMAs and archive them for compliance. |

For details, see [Product features](https://doc.easyim.ai/product/product_function.html), [Limits and quotas](https://doc.easyim.ai/product/limitation.html), and [Offline push](https://doc.easyim.ai/product/product_offline_push_overview.html).

## Choose a conversation type and audio channel

Choose a chat group, chat room, or one-to-one chat based on membership, conversation size, and offline requirements. For live audio, link an RTC channel to the chat room.

### Groups, chat rooms, and one-to-one chats

Compare membership, capacity, and messaging behavior for each conversation type.

| Factor | Chat group | Chat room | One-to-one chat |
| :--- | :--- | :--- | :--- |
| Use cases | Onboarding, KYC, trading, private KOL, and signal groups | Public AMAs and event rooms | Support, official notifications, and ticket conversations |
| Membership | Persistent, even while offline | Temporary. Members automatically leave after more than 2 minutes offline unless they are on the allowlist. | Persistent conversation between two users |
| Capacity | Plan limits of 100, 300, or 3,000 include the owner. You can pay to increase the limit. If omitted, `maxusers` defaults to 200. Offline push is unavailable by default above 3,000 members. | 10,000 by default. You can request an increase. | Up to 600 recipients per call to the one-to-one messaging API |
| Management | Announcements, muting, blocklists, admins, and join approvals | Announcements, muting, member removal, blocklists, and admins | Friend relationship checks and blocklists |
| Messaging | Offline delivery, message roaming, and multi-device synchronization | High concurrency. The system can discard low-priority messages. | Offline delivery and message roaming |
| Role in this solution | Assign users to tiers and maintain long-term memberships | Share public content and support interaction in large rooms | Provide support and deliver official messages |

### Audio channels

Use Agora RTC voice rooms for live trading sessions, AMAs, and trade reviews.

| Factor | Implementation |
| :--- | :--- |
| Media channel | Use an Agora RTC audio channel named `room_{chatroomId}`. |
| In-room text | Use an IM chat room for announcements, questions, gifts, and copy trading cards. |
| Mic seats | Implement broadcaster and audience roles in your app. Support queues, microphone muting, and speaker rotation. |
| UI | Customize the entire interface to match the exchange's brand and room activities. |
| App server responsibilities | Create rooms, assign channel names, issue RTC tokens, reconcile mic seats, and manage recording tasks. |
| Use cases | Live trading, AMAs, trade reviews, and public classes. |

:::tip
Agora RTC carries audio. The IM chat room manages membership and text messages. The app server maintains the mic seat states associated with the chat room. Link the two channels through `chatroomId`. No separate chat group is required.
:::

**Restrict private chats between users.** After you enable **Friend relationship check** in the EasyIM Console, only friends can send one-to-one messages to each other from the client. Give users access only to official support accounts. Hide options for users to chat privately with one another or add each other as friends. The app server can still send official notifications and support replies on behalf of these accounts.

For details, see [Limits and quotas](https://doc.easyim.ai/product/limitation.html), [Create a chat room](https://doc.easyim.ai/rest/chatroom_create.html), and the [Agora RTC API reference](https://docs.agora.io/en/api-reference/api-ref).

### Components by use case

Choose components based on how each module handles membership and interaction.

| Module | Component | Reason |
| :--- | :--- | :--- |
| Onboarding, KYC, and trading groups | Chat group | Persistent membership, offline delivery, and message roaming support 30-day courses and lasting relationships. |
| Private KOL and asset-verified groups | Chat group | These groups require member lists, admins, join approvals, and an assigned owner. |
| Signal groups | Chat group with all members muted | Read-only broadcasts. Admins and instructors can post once added to the allowlist. |
| Interaction during AMAs and live trading sessions | Chat room | Large public rooms with temporary membership and automatic departure after more than 2 minutes offline, except for allowlisted members. |
| Support and official notifications | One-to-one chat | Direct conversations can become tickets and support friend relationship checks. |
| Audio for live trading, AMAs, and trade reviews | Agora RTC voice room | Large rooms, control over mic seats, and a customizable UI. |

:::tip
Chat groups, chat rooms, one-to-one chats, and RTC channels share the same app user IDs. The app server maps them to IM accounts and RTC `uid` values. You do not need a second set of app accounts.
:::

For details, see [REST API overview](https://doc.easyim.ai/rest/overview.html) and [SDK v5 overview](https://doc.easyim.ai/sdk/v5/).

## Integration roadmap

1. **Define your segmentation model.** Store user tiers, cohorts, tags, and rules for upgrades and reassignment in the app database. See [Group types and membership rules](/solution/smart_contract/group_management.html#group-types-and-membership-rules).
2. **Integrate accounts and authentication.** After a user registers in your app, the app server creates the IM account through the authorized registration API and issues a user token. The client logs in with that token.
3. **Test group messaging.** Create an onboarding group and verify that users can join, send and receive messages, and retrieve messages missed while offline.
4. **Integrate the segmentation engine.** Assign users by cohort, send welcome messages, evaluate conversion over 30 days, and update group memberships.
5. **Configure group management and channel partner groups.** Set up announcements, muting, blocklists, admins, join approvals, and rules for muting all members.
6. **Implement interactive cards.** Define the card protocols for copy trading, PnL, red packets, prize draws, and tasks. Then implement the corresponding app ledgers.
7. **Integrate support and risk controls.** Configure the support account pool, tickets, bots, friend relationship checks, reporting, and bans.
8. **Integrate voice rooms.** Link chat rooms to RTC channels and implement mic seat management and in-room text chat. Finally, configure moderation, translation, and push notifications and complete the [launch checklist](/solution/smart_contract/offline_and_recovery.html#launch-checklist).

:::tip
Define segmentation rules first to avoid repeated client changes when you add groups. Manage app tokens centrally on the app server to prevent credential leaks. Maintain separate ledgers for copy trading and red packets so you can reconcile trades and claims.
:::

For details, see the integration guides for [Android](https://doc.easyim.ai/sdk/v5/android/integration.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/integration.html), and [Web](https://doc.easyim.ai/sdk/v5/web/integration.html) and the [SDK v5 overview](https://doc.easyim.ai/sdk/v5/).

## Next steps

- [Try Group Chat and Voice Rooms](/solution/smart_contract/quick_start.html)
- [Integration Prerequisites](/solution/smart_contract/setup_and_access.html)
- [Handle Network Issues and Prepare for Launch](/solution/smart_contract/offline_and_recovery.html)
