<script lang="ts" setup>
import { ref, watch, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getLandingSidebarRoot } from './breadcrumbSidebarContext'
import { MENU_PAGE } from './sidebarBreadcrumb'
import { availableChatUIKitVersion, chatUIKitRoot, hasChatUIKitV5, parseChatUIKitPath, type ChatUIKitVersion } from '../uikitVersions'

const PLATFORM_ICON_MAP = {
  android: {
    icon: "/icon-Android.svg",
    activeIcon: "/icon-Android-hover.svg",
  },
  ios: {
    icon: "/icon-iOS.svg",
    activeIcon: "/icon-iOS-hover.svg",
  },
  web: {
    icon: "/icon-web.svg",
    activeIcon: "/icon-web-hover.svg",
  },
  harmonyos: {
    icon : "/icon-harmonyos.svg",
    activeIcon: "/icon-harmonyos-hover.svg",
  },
  windows: {
    icon: "/icon-windows.svg",
    activeIcon: "/icon-windows-hover.svg",
  },
  ["react-native"]: {
    icon: "/icon-ReactNative.svg",
    activeIcon: "/icon-ReactNative-hover.svg",
  },
  flutter: {
    icon: "/icon-flutter.svg",
    activeIcon: "/icon-flutter-hover.png",
  },
  unity: {
    icon: "/icon-unity.svg",
    activeIcon: "/icon-unity-hover.svg",
  },
  uniapp: {
    icon: "/icon-uni-app.svg",
    activeIcon: "/icon-uni-app-hover.svg",
  },
  applet: {
    icon: "/icon-mini-program.svg",
    activeIcon: "/icon-mini-program-hover.svg",
  },
  ["server-side"]: {
    icon: "/icon-platform.svg",
    activeIcon: "/icon-platform-hover.svg",
  },
};

const platformGroups = [
  {
    label: "平台",
    options: [
      {
        value: "android",
        label: "Android",
      },
      {
        value: "ios",
        label: "iOS",
      },
      {
        value: "web",
        label: "Web",
      },
      {
        value: "harmonyos",
        label: "HarmonyOS",
      },
    ],
  },
  {
    label: "框架",
    options: [
      {
        value: "react-native",
        label: "React Native",
      },
      {
        value: "flutter",
        label: "Flutter",
      },
      {
        value: "uniapp",
        label: "Uniapp",
      },
    ],
  },
];

const platform = ref("android");
const kitType = ref("chatuikit");
const version = ref<ChatUIKitVersion>('v5');
const versionLabel = computed(() => version.value === 'v5' ? '5.x' : '4.x');
const canSwitchVersion = computed(() => kitType.value === 'chatuikit' && hasChatUIKitV5(platform.value));
const options = computed(() => kitType.value === 'chatroomuikit'
  ? platformGroups.map(group => ({ ...group, options: group.options.filter(item => !['harmonyos', 'uniapp'].includes(item.value)) }))
  : platformGroups);
const platformIcon = computed(
  () => PLATFORM_ICON_MAP[platform.value]?.icon
);
const route = useRoute();
const router = useRouter();
const getCurrentPath = () =>
  getLandingSidebarRoot(route.path, route.query.sidebar) ??
  (route.path === MENU_PAGE && typeof route.query.sidebar === 'string'
    ? route.query.sidebar
    : route.path)
watch(
  () => route.fullPath,
  () => {
    const currentPath = getCurrentPath();
    const chat = parseChatUIKitPath(currentPath);
    if (chat) {
      kitType.value = 'chatuikit';
      platform.value = chat.platform;
      version.value = chat.version;
      return;
    }
    const room = currentPath.match(/^\/uikit\/chatroomuikit\/([^/]+)\//);
    if (room) {
      kitType.value = 'chatroomuikit';
      platform.value = room[1];
    }
  },
  { immediate: true }
);

const getRoutePaths = (routes: typeof router.options.routes, parentPath = ''): string[] =>
  routes.flatMap(item => {
    const path = item.path.startsWith('/') ? item.path : `${parentPath.replace(/\/$/, '')}/${item.path}`;
    return [path, ...(item.children ? getRoutePaths(item.children, path) : [])];
  });
const normalizePath = (path: string): string => path.replace(/\.html$/, '').replace(/\/$/, '');

// Keep the current article when it exists on the selected platform.
const onChange = (nextPlatform: string): void => {
  const routes = new Set(getRoutePaths(router.options.routes).map(normalizePath));
  if (kitType.value === 'chatroomuikit') {
    const root = `/uikit/chatroomuikit/${nextPlatform}/`;
    const current = getCurrentPath().replace(/^\/uikit\/chatroomuikit\/[^/]+\//, root);
    router.push(routes.has(normalizePath(current)) ? current : `${root}roomuikit_overview.html`);
    return;
  }
  const targetVersion = availableChatUIKitVersion(version.value, nextPlatform);
  const root = chatUIKitRoot(targetVersion, nextPlatform);
  const current = getCurrentPath().replace(/^\/uikit\/chatuikit\/v[45]\/[^/]+\//, root);
  const candidates = nextPlatform === 'web'
    ? [`${root}vue_overview.html`, `${root}beginner_guide.html`]
    : [current, `${root}beginner_guide.html`, `${root}chatuikit_overview.html`, root];
  const target = candidates.find(candidate => candidate.startsWith(root) && routes.has(normalizePath(candidate)));
  router.push(target ?? `${root}beginner_guide.html`);
};

// Match SDK version switching: enter the selected platform's start page.
const onVersionChange = (nextVersion: ChatUIKitVersion): void => {
  if (nextVersion !== 'v4' && nextVersion !== 'v5') return;
  const targetVersion = availableChatUIKitVersion(nextVersion, platform.value);
  router.push(`${chatUIKitRoot(targetVersion, platform.value)}beginner_guide.html`);
};
</script>

<template>
  <div class="platform-version-switch">
  <el-select class="platform-select" v-model="platform" @change="onChange" placeholder="请选择" placement="bottom-end" popper-class="platform-select-dropdown">
    <template #prefix>
      <img width="20" height="20" :src="platformIcon" />
    </template>
    <el-option-group
      v-for="group in options"
      :key="group.label"
      :label="group.label"
    >
      <el-option
        v-for="item in group.options"
        :key="item.value"
        :label="item.label"
        :value="item.value"
        class="option-content"
      >
        <span class="label-icon">
          <img
            class="default"
            width="20"
            height="20"
            :src="PLATFORM_ICON_MAP[item.value]?.icon"
          />
          <img
            class="active"
            width="20"
            height="20"
            :src="PLATFORM_ICON_MAP[item.value]?.activeIcon"
          />
        </span>
        <span>{{ item.label }}</span>
      </el-option>
    </el-option-group>
  </el-select>
  <el-dropdown v-if="canSwitchVersion" class="version-dropdown" trigger="click" popper-class="version-dropdown-menu" @command="onVersionChange">
    <button type="button" class="version-trigger">
      <span>{{ versionLabel }}</span>
      <i class="version-trigger-arrow" aria-hidden="true" />
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item v-for="item in ['v5', 'v4']" :key="item" :command="item" :class="{ 'is-active-version': item === version }">
          {{ item === 'v5' ? '5.x' : '4.x' }}
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
  <span v-else-if="kitType === 'chatuikit'" class="version-fixed">{{ versionLabel }}</span>
  </div>
</template>

<style lang="scss" scope>
.option-content:hover .default,
.option-content.is-selected .default {
  display: none;
}

.option-content .active {
  display: none;
}

.option-content:hover .active,
.option-content.is-selected .active {
  display: inline-block;
}

.label-icon {
  vertical-align: sub;
  padding-right: 5px;
}

.el-select {
  .el-select__wrapper {
    min-height: 2.125rem;
    .el-select__icon {
      width: 0.88rem;
      height: 0.88rem;
      background: url(/icon-arrow-down.svg) no-repeat center center;
      svg {
        display: none;
      }
    }

    &.is-focused {
      .el-select__icon {
        background-image: url(/icon-arrow-down-hover.svg);
      }
    }
  }
}

.platform-select-dropdown {
  width: 16rem;

  .el-select-group__wrap {
    position: relative;
    padding-bottom: .5rem;
    margin-bottom: .5rem;

    .el-select-group__title {
      display: flex;
      align-items: center;
      height: 2rem;
      padding-left: 1.25rem;
      align-self: stretch;
      color: var(--text-color-light);
      font-size: 0.75rem;
      font-style: normal;
      font-weight: 400;
      line-height: 1.25rem;
    }

    .el-select-group {
      .el-select-dropdown__item {
        height: 2rem;
        padding-left: .75rem;
        color: var(--text-color);
        font-size: 0.875rem;
        font-style: normal;
        font-weight: 400;

        .label-icon {
            padding-right: .62rem;
        }

        &:hover,
        &.is-selected,
        &.is-hovering {
          color: var(--theme-color);
          background-color: transparent;
        }
        &:hover {
          background-color: var(--switch-hover-bg-color);
        }
      }
    }

    &::after {
      content: '';        
      position: absolute; 
      bottom: 0;          
      left: 1.5rem;
      width: calc(100% - 3rem);        
      height: 1px;       
      background-color: var(--border-color); 
    }

    &:last-child {
      padding-bottom: 0;
      margin-bottom: 0;

      &::after {
        display: none;
      }
    }
  }
}
</style>
