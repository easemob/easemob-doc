---
containerClass: solution-api-tables
---

# Manage User Groups and Membership

The app server assigns users to groups based on registration cohort, KYC status, deposits, and trading history. It calls IM APIs to create chat groups, update memberships, and set posting permissions. First, set up account mappings and segmentation tags as described in [Integration prerequisites](/solution/smart_contract/setup_and_access.html).

## Group types and membership rules

Choose a group or room based on the entry criteria, content, and exit rules for each tier.

| Tier | Entry criteria | Components | Recommended size | Main content | Exit criteria |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Onboarding group | New registration or an existing user's first login | Chat group | 3,000 members per group if your plan permits. Start a new cohort when full. | KYC, deposits, introductions to spot and contract trading, and check-in red packets | Conversion or the end of 30 days |
| KYC group | KYC complete and no trades yet | Chat group | Group users by activity level. | Deposit instructions, first-order tasks, and risk education | First trade or the end of 30 days. For users who have deposited but have not traded, see [Evaluate conversion and remove members](#evaluate-conversion-and-remove-members). |
| Trading group | A deposit or trade | Chat group | Group users by trading frequency or assets. | Market reviews, strategy updates, and risk alerts | Move inactive users to a lower tier or remove them after prolonged inactivity. |
| Standard KOL group | QR code or link | Chat group | Set by the channel partner | Channel content, tasks, and red packets | Voluntary departure or removal |
| Asset-verified group | Assets meet the threshold | Private chat group | Small | Advanced strategies and private events | Assets fall below the threshold or the user violates a rule. |
| Signal group | Invitation or successful asset verification | Chat group with all members muted | Medium to large | Read-only signals and announcements | Violation or removal |
| Live trading or AMA room | Group card or live session reminder | Chat room and RTC | Up to 10,000 members per room by default. You can request an increase. | Audio, in-room text, and copy trading cards | Users leave when the session ends. |

## Group assignment and upgrade sequence

The upper half of the diagram shows how the segmentation engine finds the cohort, creates an onboarding group, and adds a member at registration or first login. The lower half shows how a daily job updates group memberships based on KYC, deposits, and trades. Green arrows indicate users who have converted. Orange arrows indicate users who have not converted after 30 days. Users who have taken none of these actions and have been in the group for less than 30 days remain in the onboarding group.

![Group assignment and upgrade sequence. After registration, the app server uses EasyIM to assign an onboarding group. A scheduled check moves the user to a target group or returns them to the reassignment pool.](/images/solution/web3/group_transition_sequence.png)

[View the full-size sequence diagram](/images/solution/web3/group_transition_sequence.png)

:::tip
**Confirm the order of group changes.** The diagram adds the user to the target group before removing them from the onboarding group. The table in [Evaluate conversion and remove members](#evaluate-conversion-and-remove-members) reverses that order. It removes the user from the original group first. If the second operation fails, the user's membership depends on which operation ran first. Agree on a consistent order and retry policy before integration. In either case, record the decision in the app database before calling the IM APIs.

The example capacity of 3,000 includes the group owner and requires a compatible plan. If you omit `maxusers` when creating a group, it defaults to 200. For membership limits and offline push requirements, see [Limits and quotas](/solution/smart_contract/supported_platforms.html#limits-and-quotas).
:::

## Create a group and add members

When a user registers successfully or logs in for the first time, the app server performs these steps.

1. Look for an onboarding group with available seats in the current cohort. If none is available, lock the cohort and check again. Create a group and save its ID only if no group has available seats.
2. Add the user to the target group. Update the member count, user tier, cohort, and channel information.
3. Send a welcome message and a 30-day course schedule card on behalf of the official account. Send them only once and avoid duplicating the group join notification.

This Java example uses `synchronized` to control concurrency within a process. For multiple instances, use a Redis lock to serialize group creation within each cohort so that instances cannot create new groups simultaneously.

```java
// Segmentation engine outline for assigning users at registration
public JoinResult onRegistered(long bizUserId, String source) {
    String username = "u_" + bizUserId;
    String batch = BatchClock.current(); // For example, 2026-12-03
    String groupId = groupRepo.findOpenGroup(batch, 3000); // Group with available seats
    if (groupId == null) {
        synchronized (lockFor(batch)) {
            groupId = groupRepo.findOpenGroup(batch, 3000);
            if (groupId == null) {
                groupId = im.createGroup("Onboarding · " + batch, OFFICIAL_OPS, 3000);
                groupRepo.save(new GroupSlot(batch, groupId, 0));
            }
        }
    }
    im.addMember(groupId, username);           // POST /chatgroups/{id}/users/{username}
    groupRepo.incr(groupId);
    profileRepo.update(bizUserId, "new", batch, source);
    im.sendWelcome(groupId, username);          // Send the welcome message and schedule card from the app server.
    return new JoinResult(groupId, batch);
}
```

When the app server adds a group member, use `need_notify` to control whether the system sends a notification.

```bash
# Add a member with POST /chatgroups/{group_id}/users/{username}?need_notify=
curl -X POST 'https://{host}/your_org/your_app/chatgroups/123456789/users/u_10001?need_notify=true' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'
```

Observe the following constraints.

- **Group ownership.** Use a dedicated official operations account for official groups so that staff departures or account bans do not disrupt management. Only KOL groups have a KOL as their owner.
- **Rate limits.** Add one member per call. Batch calls within the limit of 100 calls per second. Avoid looping through thousands of members in a single transaction.
- **Group capacity.** Use the count in the app database to determine whether a group is full. Reconcile it with the IM member count daily. Include the group owner when calculating available seats.
- **Join notifications.** Setting `need_notify=true` triggers a system notification. Send the welcome message only once from the app server.

## Evaluate conversion and remove members

The segmentation engine runs a scheduled job once a day. Write each decision to the app database before calling the IM APIs. If a call fails, use the stored record to retry the operation idempotently. A deposit or a first trade can move the user into a trading group before day 30.

| Result | Condition | Action |
| :--- | :--- | :--- |
| Converted (KYC) | KYC complete, no deposit or trade yet | Remove the user from the onboarding group, add them to the KYC group, and set the tag to `kyc_done`. |
| Converted (trading) | A deposit or first trade completed | Remove the user from the onboarding or KYC group, add them to the trading group, and set the tag to `trader`. |
| Pending | Fewer than 30 days have passed and the user has not completed KYC, made a deposit, or traded. | Keep the user in the onboarding group and continue sending schedules and tasks. |
| Unconverted | After 30 days, the user has not completed KYC, made a deposit, or traded. | Remove the user from the onboarding group and return them to the reassignment pool. Destroy the cohort group only when it is empty. |

The first request removes one member silently. Setting `need_notify=false` suppresses the system notification for removal. Run the second request to destroy the cohort group only after you confirm that it is empty.

```bash
# Remove a member with DELETE /chatgroups/{group_id}/users/{username}?need_notify=false
curl -X DELETE 'https://{host}/your_org/your_app/chatgroups/123456789/users/u_10001?need_notify=false' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'

# Destroy the empty cohort group with DELETE /chatgroups/{group_id}
curl -X DELETE 'https://{host}/your_org/your_app/chatgroups/123456789' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'
```

:::tip
When an unconverted user next logs in, follow [Create a group and add members](#create-a-group-and-add-members) to assign them to an onboarding group in the current cohort. Do not reuse a destroyed group ID or repeatedly send notifications while the user is in the reassignment pool.
:::

## Membership states and exit conditions

- **Conversion.** New users join an onboarding group, move to a KYC group after completing KYC, and move to a trading group after a deposit or trade. Users who have already deposited or traded can move directly from onboarding to a trading group. After prolonged inactivity, they can move to a lower tier or leave the group.
- **No conversion by the deadline.** Return users to the reassignment pool if they have not completed KYC, made a deposit, or traded after 30 days in the onboarding group. When they next log in, the segmentation engine adds them to an onboarding group in a new cohort.

| State | Entry criteria | Exit criteria | Action on exit |
| :--- | :--- | :--- | :--- |
| Onboarding group | Registration or an existing user's first login | KYC, a deposit or trade, or the end of 30 days | Move to a higher tier or return to the reassignment pool. |
| KYC group | KYC complete | First deposit or trade, or the end of 30 days | Move to a trading group or return to the reassignment pool. |
| Trading group | A deposit or trade | Prolonged inactivity, a violation, or voluntary departure | Move to a lower tier, remove, or ban the user. |
| Reassignment pool | No conversion after 30 days | Next login | Assign the user to an onboarding group in the current cohort. |
| Asset-verified group | Assets meet the threshold | Assets fall below the threshold or the user violates a rule. | Move the user back to a standard group or remove them. |
| Signal group | Invitation or successful asset verification | Violation or voluntary departure | Remove the user and log the action. |
| Banned | Serious violation or fraud | Successful appeal | Restore the previous tier without rejoining advanced groups. |

For details, see [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Add a group member](https://doc.easyim.ai/rest/group_member_add_single.html), [Remove a group member](https://doc.easyim.ai/rest/group_member_remove_single.html), and [Destroy a chat group](https://doc.easyim.ai/rest/group_delete.html).

## Group management APIs

Use the following REST APIs to manage group access and posting permissions.

| Action | API | Key parameters and constraints | Rate limit |
| :--- | :--- | :--- | :--- |
| Update the announcement | `POST /chatgroups/{group_id}/announcement` | `announcement` accepts up to 512 characters. | 100 calls/s |
| Mute members | `POST /chatgroups/{group_id}/mute` | `usernames` accepts up to 100 users per call. Specify `mute_duration` in milliseconds. Use `0` to unmute or `-1` to mute indefinitely. | 100 calls/s |
| Mute all members | `POST /chatgroups/{group_id}/ban` | Only users on the allowlist can post. | 100 calls/s |
| Add to the allowlist | `POST /chatgroups/{group_id}/white/users/{username}` | Add instructors and admins. | 100 calls/s |
| Add to the blocklist | `POST /chatgroups/{group_id}/blocks/users/{username}` | Prevent the user from rejoining. | 100 calls/s |
| Add an admin | `POST /chatgroups/{group_id}/admin` | Pass `newadmin`. Each group can have up to 99 admins. | 100 calls/s |
| Transfer ownership or destroy a group | Update group information or call `DELETE /chatgroups/{group_id}` | Use an app token. The app server must check permissions first. | 100 calls/s |

The following example mutes all members of a signal group and then adds the instructor to the allowlist. The last request mutes one user for 24 hours for flooding the chat.

```bash
# Mute all members of the signal group and add the instructor to the allowlist.
curl -X POST 'https://{host}/your_org/your_app/chatgroups/123456789/ban' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'

curl -X POST 'https://{host}/your_org/your_app/chatgroups/123456789/white/users/u_teacher_01' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'

# Mute one user for 24 hours for flooding the chat.
curl -X POST 'https://{host}/your_org/your_app/chatgroups/123456789/mute' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{ "usernames": ["u_spam_01"], "mute_duration": 86400000 }'
```

:::tip
The client can display management buttons by role. To mute users, remove members, destroy a group, or add an admin, the app server must verify the operator's identity and permissions in the app before calling the REST API. Never authorize an action solely on parameters from the client.
:::

## Manage KOL groups

KOL groups and official groups use the same IM group features. Choose the group type based on admission criteria and content permissions.

| Group tier | How to join | Group settings | Community tools | Risk controls |
| :--- | :--- | :--- | :--- | :--- |
| Standard group | Public QR code or link | Public group with optional approval | Announcements, red packets, tasks, and prize draws | Keyword filters and reporting |
| Asset-verified group | The app server adds users once their assets meet the threshold. | Private group owned by the KOL | Advanced content and private events | Asset verification and periodic reviews |
| Signal group | Invitation or asset verification, plus admin approval | Private group with all members muted | Read-only signals, announcements, and copy trading cards | Allowlist for posting and content moderation |

- **Access.** Point QR codes and links to an app page without exposing the group ID. The app server adds users after they log in and complete any required asset verification.
- **Permissions.** The KOL owns the group. The platform retains admin permissions for risk management. If a KOL breaches the agreement, the platform can remove admins and freeze the group.
- **Metrics.** The app server aggregates registrations, group joins, deposits, and trades by channel. IM provides membership and message events.
- **Channel migration.** Import the member list and tags from the external community first. Then add members in batches to avoid rate limits or a surge in concurrent moderation requests.

For details, see [Create a chat group](https://doc.easyim.ai/rest/group_create.html), [Add a group member](https://doc.easyim.ai/rest/group_member_add_single.html), [Remove a group member](https://doc.easyim.ai/rest/group_member_remove_single.html), [Destroy a chat group](https://doc.easyim.ai/rest/group_delete.html), [Group announcements](https://doc.easyim.ai/rest/group_announcement_modify.html), [Mute group members](https://doc.easyim.ai/rest/group_member_mute.html), [Mute all members](https://doc.easyim.ai/rest/group_member_mute_all.html), [Group allowlist](https://doc.easyim.ai/rest/group_allowlist_add_single.html), [Group blocklist](https://doc.easyim.ai/rest/group_member_blocklist_add_single.html), and [Group admins](https://doc.easyim.ai/rest/group_admin_add.html).

## Next steps

- [Implement Trading and Activity Cards](/solution/smart_contract/message_cards.html)
- [Provide Support and Prevent Fraud](/solution/smart_contract/customer_service.html)
