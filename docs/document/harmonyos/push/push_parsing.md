# 解析收到的推送字段

[集成 HarmonyOS 推送](push_harmony.html) 后，用户点击离线推送通知时，你可以从系统传给目标 `UIAbility` 的 `Want` 中获取推送字段，打开对应的单聊或群聊会话。

## 收到的推送字段的含义

| 参数    | 描述           |
| ------- | -------------- |
| `f` | 推送通知的发送方的用户 ID。     |
| `t` | 推送通知的接收方的用户 ID。     |
| `m` | 消息 ID。消息唯一标识符。     |
| `g` | 群组 ID，仅当消息为群组消息时，该字段存在。     |
| `e` | 用户自定义扩展字段。 |

`e` 的内容来自发送方在消息扩展中设置的 `em_push_ext.custom`。例如，发送方设置以下消息扩展：

```json
{
  "em_push_ext": {
    "custom": {
      "key1": "value1",
      "key2": "value2"
    }
  }
}
```

## 解析 HarmonyOS 推送字段

HarmonyOS IM SDK V5.x 的 `PushListener` 用于 [监听 Push Token 上传结果](push_harmony.html#步骤五-监听-push-token-上传结果)。用户点击通知后，应用需要在目标 `UIAbility` 的以下回调中读取 `want.parameters`：

- 系统新建 `UIAbility` 实例时，调用 `onCreate`。
- 系统复用已有的 `UIAbility` 实例时，调用 `onNewWant`。

例如，用户 `6001` 在群组 `1421300621769` 中发送消息，用户 `6006` 点击通知后，`want.parameters` 中包含以下推送字段：

```json
{
  "f": "6001",
  "t": "6006",
  "m": "373360335316321408",
  "g": "1421300621769",
  "e": "{\"key1\":\"value1\",\"key2\":\"value2\"}"
}
```

以下示例在 `EntryAbility` 的两个回调中调用同一个方法解析推送字段，根据 `g` 是否为非空字符串确定会话 ID 和会话类型。如果 `e` 是 JSON 字符串，可通过 `JSON.parse` 获取自定义扩展对象。

```typescript
import { AbilityConstant, UIAbility, Want } from '@kit.AbilityKit';
import { ConversationType } from '@easemob/chatsdk';

export default class EntryAbility extends UIAbility {
  onCreate(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    this.parsePushMessage(want);
  }

  onNewWant(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    this.parsePushMessage(want);
  }

  private parsePushMessage(want: Want): void {
    const params = want.parameters;
    if (!params) {
      return;
    }

    const f = params['f'];
    const t = params['t'];
    const m = params['m'];
    const g = params['g'];
    if (typeof f !== 'string' || !f || typeof t !== 'string' || !t ||
        typeof m !== 'string' || !m) {
      return;
    }

    let e = params['e'];
    if (typeof e === 'string' && e.length > 0) {
      try {
        e = JSON.parse(e) as Object;
      } catch {
        // 解析失败时保留原字符串。
      }
    }

    // 群聊使用群组 ID，单聊使用发送方的用户 ID。
    const isGroupChat = typeof g === 'string' && g.length > 0;
    const conversationId = isGroupChat ? g : f;
    const conversationType = isGroupChat ? ConversationType.GroupChat : ConversationType.Chat;
    // 在此保存会话 ID、会话类型、接收方 t、消息 ID m 和自定义扩展 e，供页面跳转时使用。
  }
}
```

应用冷启动时，可先暂存解析结果，待页面加载完成且 IM 登录成功后再处理。确认 [当前登录用户的 ID](/document/harmonyos/login.html#获取当前登录的用户) 与 `t` 一致后，可将 `conversationId` 和 `conversationType` 传给 `ChatManager#getConversation` [获取指定会话](/document/harmonyos/conversation_list.html#获取指定会话)。

若需定位到具体消息，可在离线消息同步完成后，根据消息 ID（`m`）[获取本地消息](/document/harmonyos/message_retrieve.html#根据消息-id-获取单个本地消息)。
