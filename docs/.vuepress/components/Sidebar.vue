<script setup>
  import Sidebar from "vuepress-theme-hope/modules/sidebar/components/Sidebar.js";
  import PlatformSwitch from './PlatformSwitch.vue'
  import UIKitSwitch from './UIKitSwitch.vue'
  import CallKitSwitch from './CallKitSwitch.vue'
  import { usePageData } from '@vuepress/client'
  import { useRoute } from 'vue-router'
  import { nextTick, ref, onMounted, watch} from 'vue'

  const pageData = usePageData()
  const route = useRoute()
  const showPlatformSwitch = ref(false)
  const showUIKitSwitch = ref(false)
  const showCallKitSwitch = ref(false)
  let title = ref('')
  let isNull = ref(false)
  const isMounted = ref(false)

  const initSubheading = ()=>{
    nextTick(()=>{
      const subheadingLis = document.querySelectorAll('li.subheading');
      subheadingLis.forEach(li => {
        if (li.classList.contains('subheading')) {
          li.classList.remove('subheading');
        }
      });

      const separatorLis = document.querySelectorAll('li:has(.sidebar-separator)');
      const lastSeparatorLi = separatorLis[separatorLis.length - 1];
      if (lastSeparatorLi) {
        // 选所有后面的兄弟li
        const allNextLis = [];
        let current = lastSeparatorLi.nextElementSibling;
        while (current) {
          allNextLis.push(current);
          current = current.nextElementSibling;
        }
        allNextLis.forEach(li => li.classList.add('subheading'));
      }
      isMounted.value = true
    })
  }

  onMounted(() => {
    initSubheading()
  })

  // Watch the route path itself so the sidebar is recalculated on every
  // client-side navigation (Product, SDK, and REST), not only when the page
  // data ref object is replaced.
  watch(() => route.path, ()=> {
    const pagePath = route.path
    const isSdkDocPath =
      pagePath.indexOf('/sdk/v5/') == 0
    showPlatformSwitch.value = isSdkDocPath
    showUIKitSwitch.value = pagePath.indexOf('/uikit/') == 0
    showCallKitSwitch.value = pagePath.indexOf('/callkit/') == 0

    if(pagePath.indexOf('/product/') == 0) title.value = ''
    else if(pagePath.indexOf('/uikit/') == 0) title.value = 'UIKit'
    else if(pagePath.indexOf('/callkit/') == 0) title.value = 'CallKit'
    else if(pagePath.indexOf('/rest/') == 0) title.value = ''
    else if(pagePath.startsWith('/solution/smart_contract/')) title.value = 'Smart Contracts'
    else if(pagePath === '/solution/') title.value = 'Solutions'
    else if(pagePath.indexOf('/sdk/v5/') == 0) title.value = 'SDK'
    else if(pagePath.indexOf('/value-added/') == 0) title.value = ''
    isNull.value = title.value ? false : true

    if (typeof window !== 'undefined' && isMounted.value) initSubheading();
    
  }, {immediate:true})
</script>
<template>
  <Sidebar :key="route.path">
    <template #top>
      <div class="sidebar-header" :class="{'pt20':isNull}">
        <span class="sidebar-title">{{title}}</span>
        <div v-show="showPlatformSwitch" class="platform-switch">
          <ClientOnly>
            <PlatformSwitch />
          </ClientOnly>
        </div>
        <div v-show="showUIKitSwitch" class="platform-switch">
          <ClientOnly>
            <UIKitSwitch />
          </ClientOnly>
        </div>
        <div v-show="showCallKitSwitch" class="platform-switch">
          <ClientOnly>
            <CallKitSwitch />
          </ClientOnly>
        </div>
      </div>
    </template>
  </Sidebar>
</template>

<style scope>
  .sidebar-header {
    position: sticky;
    top: 0;
    display: flex;
    align-items: center;
    margin-bottom: -2rem;
    padding: 1.25rem;
    background-color: #fff;
    z-index: 100;

    .sidebar-title {
      margin-right: 1rem;
      color:var(--text-color);
      font-weight: 500;
      font-size: 1.375rem;
    }

    .platform-switch {
      flex: 1 1 auto;
      min-width: 0;
    }

    &.pt20 {
      padding: .625rem 1.25rem;
    }
  }
</style>




