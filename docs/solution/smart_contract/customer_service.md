# Provide Support and Prevent Fraud

Users start a one-to-one chat with an official support account. The app server assigns an agent and creates support tickets. Combine friend relationship checks, content moderation, and account restrictions to curb support impersonation, attempts to lure users off the platform, and asset fraud.

## Support roles and permissions

Map each support role to its IM account and app permissions.

| Role | IM account | App role or function | Permissions |
| :--- | :--- | :--- | :--- |
| User | Regular account | App user | Start one-to-one chats only with official support accounts |
| First-line agent | Pool of support accounts | Skill group for registration, deposits, trading, or events | Handle conversations, use canned replies, and manage tickets |
| Second-line specialist | Specialist account | Escalated ticket queue | Handle complex issues and complaints |
| Bot | Official bot account | Knowledge base and FAQ | Respond first, route requests, and collect information |
| Risk analyst | Risk management account | Reports and bans | Review conversations and take action on accounts |

## Route conversations to agents

Users can start a one-to-one chat with official support from a floating widget in a group, the in-app support center, or a ticket confirmation. The app server selects a skill group by issue type and assigns the online agent with the lowest workload. If no agent is available, the system creates a ticket and returns its ID.

```java
// Route requests by issue type to an online agent or create a ticket if none is available.
public RouteResult route(long bizUserId, String category) {
    String skillGroup;
    if ("kyc".equals(category) || "deposit".equals(category)) {
        skillGroup = "onboarding";
    } else if ("trade".equals(category) || "position".equals(category)) {
        skillGroup = "trading";
    } else {
        skillGroup = "general";
    }
    Agent agent = agentPool.pickOnline(skillGroup);        // Online agent with the lowest workload
    if (agent == null) {
        long ticketId = ticketService.create(bizUserId, category); // Ticket for offline support
        return new RouteResult(null, ticketId, "All agents are busy. We have created a ticket for you.");
    }
    im.sendSingleMessage(agent.username(), "u_" + bizUserId,
            "Your support agent is " + agent.nickname() + ".");     // Sent by the app server on the agent's behalf
    return new RouteResult(agent, null, "Connected");
}
```

- **Assign agents.** The client always displays the official support account. The app server selects the agent, so users can stay in the same conversation across shift changes.
- **Save tickets.** Use the ticketing system to track progress when an agent is offline, a user closes the app, or follow-up spans multiple days. This keeps progress independent of IM connection status.
- **Transfer to an agent.** Have the bot collect the issue type, user ID, screenshots, and order number before passing them to an agent.

## Fraud prevention checklist

- Enable **Friend relationship check** in the EasyIM Console so only friends can start one-to-one chats from the client. Restrict friend relationships and chat entry points in your app to prevent regular users from messaging each other.
- Hide the options to add friends and start private chats in the client. Show only official support accounts and conversations with them.
- Use consistent verification badges, avatars, and scripts for official support accounts. Keep a fraud warning in the group announcement.
- Configure keyword and external link filters for private keys, seed phrases, verification codes, transfers, airdrops, requests to move support conversations elsewhere, and external groups.
- Make reporting available in group chats, one-to-one chats, and voice rooms. Act on reports within 24 hours.
- Immediately mute and ban accounts that ask users to transfer funds, disclose verification codes, or join external groups.
- Use server APIs to ban and unban users. Record the operator, reason, time, and evidence.

:::tip
The friend relationship check applies only to one-to-one messages sent from the client. The app server can still send official notifications and support replies on behalf of accounts. It must grant this permission only to official accounts.
:::

## Service levels and quality metrics

Track these metrics to evaluate support quality and identify backlogs.

| Metric | How to measure it | Recommended target or action |
| :--- | :--- | :--- |
| First response time | Time from the user's first message to the first reply from a bot or agent | Within 5 seconds for bots and 60 seconds for agents |
| First-contact resolution rate | Issues resolved in the first conversation divided by total conversations | Track each skill group separately |
| Transfer rate | Bot conversations transferred to agents divided by all bot conversations | A high rate indicates a knowledge base or routing issue |
| Satisfaction | Rating at the end of a conversation | Review conversations with ratings below the threshold |
| Fraud prevention | Number of conversations that matched a rule and prompted action | Review rule match rates weekly |
| Ticket backlog | Number of overdue tickets awaiting action | Set a limit and alerts for each skill group |

For details, see [Send a one-to-one message](https://doc.easyim.ai/rest/message_single.html), [Friend relationship check](https://doc.easyim.ai/product/console/basic_user.html), and [Ban a user](https://doc.easyim.ai/rest/account_ban.html).

## Review messages and handle violations

For financial applications, you must moderate all text, images, audio, and video in one-to-one chats, group chats, and chat rooms. Pay particular attention to group chats and chat rooms. For setup instructions, see [Enable content moderation](/solution/smart_contract/value_added_services.html#enable-content-moderation).

- Enable content moderation in the EasyIM Console and configure separate rules for one-to-one chats, group chats, and chat rooms.
- Check the message `body` and custom message parameters. Choose from the actions available in the Console.
- When a rule matches, have the app block the message, replace its content, show it only to the sender, or ban the user based on the severity of the violation.
- Store moderation results and actions in the app database. Record the original content, matching rule, operator, and time.

## Keyword filters and mute rules

Adapt the filters and moderation actions to each conversation type.

| Scenario | Policy |
| :--- | :--- |
| Onboarding groups | Block content involving private keys, seed phrases, verification codes, transfers, or external groups. Warn users on the first violation and mute them on the second. |
| Trading groups | Block promises of returns, principal protection, guaranteed profits, and claims of insider information. Use allowlisted moderation templates for instructor scripts. |
| Signal groups | Mute all members. Add only instructors and admins to the allowlist. Send signal cards from the app server. |
| One-to-one support chats | Block requests for verification codes, remote control, or screen sharing, as well as external payment links. |
| Voice rooms | Apply chat room rules to text. Transcribe audio as needed before moderating it. |

## Account bans and appeals

Use the server APIs to ban or unban a user.

```bash
# Ban a user with POST /users/{username}/deactivate
curl -X POST 'https://{host}/your_org/your_app/users/u_10001/deactivate' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'

# Unban a user with POST /users/{username}/activate
curl -X POST 'https://{host}/your_org/your_app/users/u_10001/activate' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'
```

Before banning a user, remove the user from all groups, revoke admin permissions, release any mic seats, and close the user's tickets. Provide an appeal option in the support center and link each appeal ticket to the ban record. After lifting a ban, restore the user's previous tier. Do not automatically add the user back to KOL groups or asset-verified groups.

## Compliance requirements

- Do not promise returns or guarantee principal protection. Avoid phrases such as “guaranteed profits” and “insider information.” Include a risk warning with every trading strategy.
- Use templates for instructor and KOL scripts. Review them before publication and archive live sessions.
- Use segmentation and tags only for operational purposes. Keep users' asset and trading information private.
- Apply your compliance policies to restrict group membership and posting for minors, users in restricted regions, and high-risk users.
- Log all administrative actions, including mutes, removals, bans, and group dissolution. Support log exports for audits.

For details, see [Product features](https://doc.easyim.ai/product/product_function.html), [Ban a user](https://doc.easyim.ai/rest/account_ban.html), [Unban a user](https://doc.easyim.ai/rest/account_unban.html), and [Limits and quotas](https://doc.easyim.ai/product/limitation.html).

## Next steps

- [Enable Value-Added Services](/solution/smart_contract/value_added_services.html)
- [Configure Push Notifications](/solution/smart_contract/push_notifications.html)
