import { defineComponent, h, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import SidebarChild from 'vuepress-theme-hope/sidebar/components/SidebarChild.js'
import SidebarGroup from 'vuepress-theme-hope/sidebar/components/SidebarGroup.js'
import { isMatchedSidebarItem } from 'vuepress-theme-hope/sidebar/utils/index.js'
import 'vuepress-theme-hope/sidebar/styles/sidebar-links.scss'

// Parallel trees (Vue / React, vapor / classic, search / translation) are
// siblings under one directory. Theme Hope treats that inherited directory
// prefix as an active match, so every group in the tree looks "matched"; the
// group that actually owns the page has to be detected from its links instead.
const PARALLEL_TREE_PREFIXES = [
  '/uikit/chatuikit/v4/web/',
  '/uikit/chatuikit/v4/uniapp/',
  '/uikit/chatuikit/v5/web/',
  '/uikit/chatuikit/v5/uniapp/',
  '/value-added/search/',
  '/value-added/translation/',
  '/solution/chatroom',
  '/solution/1v1_video',
  '/solution/customer_service',
  '/solution/ai_social',
]

const isLandingPath = (path: string): boolean =>
  path.endsWith('/') &&
  /^\/(?:document|v4|uikit|callkit|product|value-added)\//.test(path)

const isServicePath = (path: string): boolean =>
  path.startsWith('/value-added/search/') ||
  path.startsWith('/value-added/translation/')

/**
 * Groups that start expanded on a route change. The group owning the current
 * page wins; when no group owns it (landing and top-level pages), configured
 * defaults are used. Service pages additionally keep their configured sibling
 * groups open.
 */
export const resolveOpenGroups = (
  config: any[],
  matchedGroupIndex: number,
  servicePage: boolean,
  containsCurrentPage: (item: any) => boolean
): Set<number> => {
  const openGroups = new Set<number>()

  if (matchedGroupIndex >= 0) openGroups.add(matchedGroupIndex)

  if (matchedGroupIndex < 0 || servicePage) {
    config.forEach((item, index) => {
      if (
        item.defaultOpen === true ||
        (servicePage && item.defaultOpen === false && containsCurrentPage(item))
      ) {
        openGroups.add(index)
      }
    })
  }

  return openGroups
}

export default defineComponent({
  name: 'SidebarLinks',
  props: {
    config: { type: Array, required: true },
  },
  setup(props) {
    const route = useRoute()
    // Sibling groups form a single accordion, so they share one open set.
    const openGroups = ref(new Set<number>())
    const containsCurrentPage = (item: any): boolean =>
      item.link?.split('#')[0] === route.path ||
      (item.type === 'group' && item.children.some(containsCurrentPage))

    watch(
      [() => route.path, () => props.config],
      () => {
        const servicePage = isServicePath(route.path)
        const parallelTree = PARALLEL_TREE_PREFIXES.some((prefix) =>
          route.path.startsWith(prefix)
        )
        // Breadcrumb landing pages don't all declare the same frontmatter.
        // Their directory route is the reliable signal for keeping groups closed.
        const matchedGroupIndex = isLandingPath(route.path)
          ? -1
          : props.config.findIndex((item: any) =>
              item.type === 'group' &&
              (parallelTree
                ? containsCurrentPage(item)
                : isMatchedSidebarItem(route, item))
            )

        openGroups.value = resolveOpenGroups(
          props.config,
          matchedGroupIndex,
          servicePage,
          containsCurrentPage
        )
      },
      { immediate: true, flush: 'post' }
    )

    return () => h('ul', { class: 'sidebar-links' }, props.config.map((config: any, index: number) =>
      h('li', config.type === 'group'
        ? h(SidebarGroup, {
            config,
            open: openGroups.value.has(index),
            onToggle: () => {
              // Opening one group collapses the other groups at this level, so
              // parallel trees never stay expanded side by side.
              const next = new Set<number>()
              if (!openGroups.value.has(index)) next.add(index)
              openGroups.value = next
            },
          })
        : h(SidebarChild, {
            // Service navigation lists documents; headings stay in the article TOC.
            config: isServicePath(route.path)
              ? { ...config, children: [] }
              : config,
          }))
    ))
  },
})
