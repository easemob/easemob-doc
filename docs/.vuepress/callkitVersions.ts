export const CALL_KIT_PLATFORMS = ['android', 'ios', 'web'] as const
export type CallKitPlatform = typeof CALL_KIT_PLATFORMS[number]
export type CallKitVersion = 'v4' | 'v5'

export const CALL_KIT_V5_PLATFORMS: readonly CallKitPlatform[] = ['android', 'ios']

export const hasCallKitV5 = (platform: string): boolean =>
  CALL_KIT_V5_PLATFORMS.includes(platform as CallKitPlatform)

export const availableCallKitVersion = (
  preferred: CallKitVersion,
  platform: string
): CallKitVersion => preferred === 'v5' && hasCallKitV5(platform) ? 'v5' : 'v4'

export const callKitRoot = (version: CallKitVersion, platform: string): string =>
  `/callkit/${version}/${platform}/`

export const parseCallKitPath = (path: string) => {
  const match = path.match(/^\/callkit\/(v[45])\/([^/]+)(?:\/|$)/)
  if (!match || !CALL_KIT_PLATFORMS.includes(match[2] as CallKitPlatform)) return null
  return { version: match[1] as CallKitVersion, platform: match[2] as CallKitPlatform }
}
