/** Keep the originating platform's documentation sidebar on breadcrumb landing pages. */
import { CHAT_UIKIT_PLATFORMS, CHAT_UIKIT_V5_PLATFORMS } from '../uikitVersions'
import { CALL_KIT_PLATFORMS, CALL_KIT_V5_PLATFORMS } from '../callkitVersions'

const sdkV5 = ['android', 'ios', 'web', 'harmonyos', 'flutter', 'react-native']
const sdkV4 = ['android', 'ios', 'web', 'harmonyos', 'applet', 'flutter', 'react-native']
const sdkLegacy = ['unity', 'windows']
const roomPlatforms = ['android', 'ios', 'web', 'flutter', 'react-native']

const roots = (prefix: string, platforms: string[]): string[] =>
  platforms.map((platform) => `${prefix}${platform}/`)

const sdkV5Roots = roots('/document/', sdkV5)
const sdkV4Roots = [...roots('/v4/', sdkV4), ...roots('/document/', sdkLegacy)]
const chatV4Roots = roots('/uikit/chatuikit/v4/', [...CHAT_UIKIT_PLATFORMS])
const chatV5Roots = roots('/uikit/chatuikit/v5/', [...CHAT_UIKIT_V5_PLATFORMS])
const roomRoots = roots('/uikit/chatroomuikit/', roomPlatforms)
const callV4Roots = roots('/callkit/v4/', [...CALL_KIT_PLATFORMS])
const callV5Roots = roots('/callkit/v5/', [...CALL_KIT_V5_PLATFORMS])
const valueAddedRoots = [
  '/value-added/push',
  '/value-added/moderation',
  '/value-added/translation',
  '/value-added/search',
  '/value-added/stt',
]
const solutionRoots = [
  '/solution/1v1_video/',
  '/solution/chatroom/',
  '/solution/customer_service/',
  '/solution/ai_social/',
]

const landingSidebars: Record<string, { fallback: string; allowed: string[] }> = {
  '/sdk/': { fallback: sdkV5Roots[0], allowed: [...sdkV5Roots, ...sdkV4Roots] },
  '/sdk/v5.html': { fallback: sdkV5Roots[0], allowed: sdkV5Roots },
  '/sdk/v4.html': { fallback: sdkV4Roots[0], allowed: sdkV4Roots },
  '/uikit/': {
    fallback: chatV5Roots[0],
    allowed: [...chatV5Roots, ...chatV4Roots, ...roomRoots],
  },
  '/uikit/chatuikit/': {
    fallback: chatV5Roots[0],
    allowed: [...chatV5Roots, ...chatV4Roots],
  },
  '/uikit/chatuikit/v4.html': { fallback: chatV4Roots[0], allowed: chatV4Roots },
  '/uikit/chatuikit/v5.html': { fallback: chatV5Roots[0], allowed: chatV5Roots },
  '/uikit/chatuikit/v4/': { fallback: chatV4Roots[0], allowed: chatV4Roots },
  '/uikit/chatuikit/v5/': { fallback: chatV5Roots[0], allowed: chatV5Roots },
  '/uikit/chatroomuikit/': { fallback: roomRoots[0], allowed: roomRoots },
  '/callkit/': { fallback: callV5Roots[0], allowed: [...callV5Roots, ...callV4Roots] },
  '/callkit/v5.html': { fallback: callV5Roots[0], allowed: callV5Roots },
  '/callkit/v4.html': { fallback: callV4Roots[0], allowed: callV4Roots },
  '/callkit/v5/': { fallback: callV5Roots[0], allowed: callV5Roots },
  '/callkit/v4/': { fallback: callV4Roots[0], allowed: callV4Roots },
  '/callkit/v2.html': { fallback: '/callkit/v4/web/', allowed: ['/callkit/v4/web/'] },
  '/value-added/': { fallback: valueAddedRoots[0], allowed: valueAddedRoots },
  '/solution/': { fallback: solutionRoots[0], allowed: solutionRoots },
}

const allPlatformRoots = new Set([
  ...sdkV5Roots, ...sdkV4Roots, ...chatV4Roots, ...chatV5Roots,
  ...roomRoots, ...callV4Roots, ...callV5Roots,
])

export const getPlatformSidebarRoot = (path: string): string | null => {
  const match = path.match(/^\/(?:document|v4|uikit\/(?:chatuikit\/v[45]|chatroomuikit)|callkit\/v[45])\/[^/]+\//)
  return match && allPlatformRoots.has(match[0]) ? match[0] : null
}

export const getValueAddedSidebarRoot = (path: string): string | null => {
  const match = path.match(/^\/value-added\/([^/]+)(?:\/|$)/)
  if (!match) return null
  const root = `/value-added/${match[1]}`
  return valueAddedRoots.includes(root) ? root : null
}

export const getSolutionSidebarRoot = (path: string): string | null =>
  solutionRoots.find((root) => path.startsWith(root)) ?? null

export const getLandingSidebarRoot = (path: string, candidate?: unknown): string | null => {
  const config = landingSidebars[path]
  if (!config) return null
  return typeof candidate === 'string' && config.allowed.includes(candidate)
    ? candidate
    : config.fallback
}
