<script lang="ts" setup>
import { ref, watch, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getLandingSidebarRoot } from './breadcrumbSidebarContext'
import { MENU_PAGE } from './sidebarBreadcrumb'
import { availableCallKitVersion, callKitRoot, hasCallKitV5, parseCallKitPath, type CallKitVersion } from '../callkitVersions'

const PLATFORM_ICON_MAP = {
  android: {
    icon: "/icon-Android.svg",
    activeIcon: "/icon-Android-hover.svg"
  },
  ios: {
    icon: "/icon-iOS.svg",
    activeIcon: "/icon-iOS-hover.svg"
  },
  web: {
    icon: "/icon-web.svg",
    activeIcon: "/icon-web-hover.svg"
  },
};

const options = [
  {
    label: "平台",
    options: [
      {
        value: "android",
        label: "Android"
      },
      {
        value: "ios",
        label: "iOS"
      },
      {
        value: "web",
        label: "Web"
      }
    ]
  }
];

const platform = ref("android");
const version = ref<CallKitVersion>('v5');
const versionLabel = computed(() => version.value === 'v5' ? '5.x' : '4.x');
const canSwitchVersion = computed(() => hasCallKitV5(platform.value));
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
    const currentPath = getCurrentPath()
    const callKit = parseCallKitPath(currentPath);
    if (callKit) {
      platform.value = callKit.platform;
      version.value = callKit.version;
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

// 切换平台时保留同名文章；目标平台没有该文章时进入入门指引。
const onChange = (nextPlatform: string): void => {
  const targetVersion = availableCallKitVersion(version.value, nextPlatform);
  const root = callKitRoot(targetVersion, nextPlatform);
  const current = getCurrentPath().replace(/^\/callkit\/v[45]\/[^/]+\//, root);
  const routes = new Set(getRoutePaths(router.options.routes).map(normalizePath));
  router.push(current.startsWith(root) && routes.has(normalizePath(current))
    ? current : `${root}beginner_guide.html`);
};

// 与 SDK 一致，切换版本时进入当前平台的入门页面。
const onVersionChange = (nextVersion: CallKitVersion): void => {
  if (nextVersion !== 'v4' && nextVersion !== 'v5') return;
  const targetVersion = availableCallKitVersion(nextVersion, platform.value);
  router.push(`${callKitRoot(targetVersion, platform.value)}beginner_guide.html`);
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
  <span v-else class="version-fixed">{{ versionLabel }}</span>
  </div>
</template>

<style lang="scss" scope>
.option-content:hover .default {
  display: none;
}

.option-content .active {
  display: none;
}

.option-content:hover .active {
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
