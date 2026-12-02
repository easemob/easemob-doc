export const CHAT_UIKIT_PLATFORMS = [
  'android', 'ios', 'web', 'harmonyos', 'react-native', 'flutter', 'uniapp',
] as const

export type ChatUIKitPlatform = typeof CHAT_UIKIT_PLATFORMS[number]
export type ChatUIKitVersion = 'v4' | 'v5'

export const CHAT_UIKIT_V5_PLATFORMS: readonly ChatUIKitPlatform[] = [
  'android', 'ios', 'uniapp', 'web',
]

export const hasChatUIKitV5 = (platform: string): boolean =>
  CHAT_UIKIT_V5_PLATFORMS.includes(platform as ChatUIKitPlatform)

export const chatUIKitRoot = (version: ChatUIKitVersion, platform: string): string =>
  `/uikit/chatuikit/${version}/${platform}/`

export const parseChatUIKitPath = (path: string) => {
  const match = path.match(/^\/uikit\/chatuikit\/(v[45])\/([^/]+)(?:\/|$)/)
  if (!match || !CHAT_UIKIT_PLATFORMS.includes(match[2] as ChatUIKitPlatform)) return null
  return { version: match[1] as ChatUIKitVersion, platform: match[2] as ChatUIKitPlatform }
}

export const availableChatUIKitVersion = (
  preferred: ChatUIKitVersion,
  platform: string
): ChatUIKitVersion => preferred === 'v5' && hasChatUIKitV5(platform) ? 'v5' : 'v4'
