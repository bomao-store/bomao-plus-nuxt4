<script setup lang="ts">
import antZhCN from 'ant-design-vue/es/locale/zh_CN';
import { theme as antdTheme } from 'ant-design-vue';
import { NConfigProvider, lightTheme, darkTheme, zhCN, dateZhCN } from 'naive-ui';
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {Crisp} from "crisp-sdk-web";
import {useCrispStore} from "~/store/useCrispStore";
import {useResellerSiteStore} from "~/store/useResellerSiteStore";
const crispStore = useCrispStore();
const resellerSiteStore = useResellerSiteStore();
const { isDark, toggleTheme } = useThemeToggle();
const primaryColor = computed(() => resellerSiteStore.themeColor || '#409EFF');
const naiveTheme = computed(() => (isDark.value ? darkTheme : lightTheme));

const themeConfig = computed(() => ({
  algorithm: isDark.value ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: primaryColor.value,
    ...(isDark.value
      ? {
          colorBgBase: '#1e1f22',
          colorBgLayout: '#1e1f22',
          colorBgContainer: '#2b2b2b',
          colorBgElevated: '#3c3f41',
          colorBorder: '#45494a',
          colorBorderSecondary: '#3c3f41',
          colorText: '#a9b7c6',
          colorTextSecondary: '#9da9b5',
          colorTextTertiary: '#808080',
          colorFillAlter: '#313335'
        }
      : {})
  }
}));

const setting = useSettingStore().setting as StoreSetting;
const route = useRoute();

/**
 * js 文件下使用这个做类型提示
 * @type import('naive-ui').GlobalThemeOverrides
 */
const themeOverrides = computed(() => {
  const primary = primaryColor.value;
  if (isDark.value) {
    // Naive UI 深色组件颜色向 IDEA Darcula 靠拢
    return {
      common: {
        primaryColor: primary,
        primaryColorHover: '#66B1FF',
        primaryColorPressed: '#3A8EE6',
        primaryColorSuppl: '#66B1FF',
        bodyColor: '#1e1f22',
        cardColor: '#2b2b2b',
        modalColor: '#3c3f41',
        popoverColor: '#3c3f41',
        tableColor: '#2b2b2b',
        inputColor: '#1e1f22',
        actionColor: '#313335',
        hoverColor: 'rgba(255, 255, 255, 0.06)',
        borderColor: '#45494a',
        dividerColor: '#3c3f41',
        textColorBase: '#a9b7c6',
        textColor1: '#dfe1e5',
        textColor2: '#a9b7c6',
        textColor3: '#808080',
        placeholderColor: '#6e7681',
        borderRadius: '5px'
      },
      Button: {
        textColor: primary
      },
      Select: {
        peers: {
          InternalSelection: {
            textColor: primary
          }
        }
      },
      Tag: {
        borderRadius: '5px'
      }
    };
  }
  return {
    common: {
      primaryColor: primary,
      primaryColorHover: primary,
      borderRadius: '5px'
    },
    Button: {
      textColor: primary
    },
    Select: {
      peers: {
        InternalSelection: {
          textColor: primary
        }
      }
    },
    Tag: {
      borderRadius: '5px'
    }
  };
});

const showCrisp = computed(() => crispStore.showCrisp);

const handleClick = (visible: boolean) => {
  if (!visible && !Crisp.chat.isChatOpened()) {
    crispStore.openCrisp()
    Crisp.chat.open();
  } else {
    crispStore.closeCrisp()
    Crisp.chat.close();
  }
}

/**
 * 微信客服
 */
const showWechatDialog = ref<boolean>(false);
const openWechatDialog = () => {
  showWechatDialog.value = true;
}

const visible = ref<boolean>(false);
// 与移动端共用 isDialogMessage cookie：用户确认后 7 天内不再自动弹出
const dialogSeen = useCookie('isDialogMessage');
let dialogTimer: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  if (setting?.isDialogMessage == 1 && route.fullPath === '/' && !dialogSeen.value) {
    dialogTimer = setTimeout(() => {
      visible.value = true;
      dialogTimer = null;
    }, 500)
  }
})

onBeforeUnmount(() => {
  if (dialogTimer) {
    clearTimeout(dialogTimer);
    dialogTimer = null;
  }
})
</script>

<template>
  <n-config-provider :theme-overrides="themeOverrides" :theme="naiveTheme" :locale="zhCN" :date-locale="dateZhCN">
    <n-dialog-provider>
      <n-message-provider>
        <a-extract-style>
          <a-config-provider
              :locale="antZhCN"
              :theme="themeConfig"
          >
            <NuxtLoadingIndicator />
            <div class="header-sticky">
              <desktop-common-placard />
              <desktop-common-header />
            </div>
            <main>
              <nuxt-page />
            </main>
            <footer>
              <desktop-common-footer />
              <a-float-button-group type="primary">
                <a-float-button aria-label="微信客服" @click="openWechatDialog">
                  <template #icon>
                    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><!-- Icon from Google Material Icons by Material Design Authors - https://github.com/material-icons/material-icons/blob/master/LICENSE --><path fill="currentColor" d="M15.85 8.14c.39 0 .77.03 1.14.08C16.31 5.25 13.19 3 9.44 3c-4.25 0-7.7 2.88-7.7 6.43c0 2.05 1.15 3.86 2.94 5.04L3.67 16.5l2.76-1.19c.59.21 1.21.38 1.87.47c-.09-.39-.14-.79-.14-1.21c-.01-3.54 3.44-6.43 7.69-6.43M12 5.89a.96.96 0 1 1 0 1.92a.96.96 0 0 1 0-1.92M6.87 7.82a.96.96 0 1 1 0-1.92a.96.96 0 0 1 0 1.92"/><path fill="currentColor" d="M22.26 14.57c0-2.84-2.87-5.14-6.41-5.14s-6.41 2.3-6.41 5.14s2.87 5.14 6.41 5.14c.58 0 1.14-.08 1.67-.2L20.98 21l-1.2-2.4c1.5-.94 2.48-2.38 2.48-4.03m-8.34-.32a.96.96 0 1 1 .96-.96c.01.53-.43.96-.96.96m3.85 0a.96.96 0 1 1 0-1.92a.96.96 0 0 1 0 1.92"/></svg>
                  </template>
                </a-float-button>
                <a-float-button
                    v-if="setting.enableCrisp == 1"
                    type="primary"
                    :aria-label="showCrisp ? '关闭在线客服' : '打开在线客服'"
                    @click="handleClick(showCrisp)"
                >
                  <template #icon>
                    <svg v-if="!showCrisp" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><!-- Icon from All by undefined - undefined --><path fill="currentColor" d="m13.629 20.472l-.542.916c-.483.816-1.69.816-2.174 0l-.542-.916c-.42-.71-.63-1.066-.968-1.262c-.338-.197-.763-.204-1.613-.219c-1.256-.021-2.043-.098-2.703-.372a5 5 0 0 1-2.706-2.706C2 14.995 2 13.83 2 11.5v-1c0-3.273 0-4.91.737-6.112a5 5 0 0 1 1.65-1.651C5.59 2 7.228 2 10.5 2h3c3.273 0 4.91 0 6.113.737a5 5 0 0 1 1.65 1.65C22 5.59 22 7.228 22 10.5v1c0 2.33 0 3.495-.38 4.413a5 5 0 0 1-2.707 2.706c-.66.274-1.447.35-2.703.372c-.85.015-1.275.022-1.613.219c-.338.196-.548.551-.968 1.262"></path></svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><!-- Icon from All by undefined - undefined --><g fill="none" fillRule="evenodd"><path d="m12.593 23.258l-.011.002l-.071.035l-.02.004l-.014-.004l-.071-.035q-.016-.005-.024.005l-.004.01l-.017.428l.005.02l.01.013l.104.074l.015.004l.012-.004l.104-.074l.012-.016l.004-.017l-.017-.427q-.004-.016-.017-.018m.265-.113l-.013.002l-.185.093l-.01.01l-.003.011l.018.43l.005.012l.008.007l.201.093q.019.005.029-.008l.004-.014l-.034-.614q-.005-.018-.02-.022m-.715.002a.02.02 0 0 0-.027.006l-.006.014l-.034.614q.001.018.017.024l.015-.002l.201-.093l.01-.008l.004-.011l.017-.43l-.003-.012l-.01-.01z"></path><path fill="currentColor" d="m12 14.122l5.303 5.303a1.5 1.5 0 0 0 2.122-2.122L14.12 12l5.304-5.303a1.5 1.5 0 1 0-2.122-2.121L12 9.879L6.697 4.576a1.5 1.5 0 1 0-2.122 2.12L9.88 12l-5.304 5.304a1.5 1.5 0 1 0 2.122 2.12z"></path></g></svg>
                  </template>
                </a-float-button>
                <a-float-button
                    type="primary"
                    :tooltip="isDark ? '切换浅色模式' : '切换深色模式'"
                    :aria-label="isDark ? '切换浅色模式' : '切换深色模式'"
                    @click="toggleTheme"
                >
                  <template #icon>
                    <svg v-if="isDark" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>
                  </template>
                </a-float-button>
                <a-back-top :visibility-height="0" aria-label="回到顶部" />
              </a-float-button-group>
            </footer>
            <desktop-common-placard-dialog v-if="setting?.isDialogMessage == 1" v-model:visible="visible" :content="setting.dialogMessage"/>
            <common-wechat-dialog v-model:visible="showWechatDialog" />
          </a-config-provider>
        </a-extract-style>
      </n-message-provider>
    </n-dialog-provider>
  </n-config-provider>
</template>

<style scoped lang="less">
.header-sticky {
  z-index: 11;
  position: -webkit-sticky;
  position: sticky;
  top: 0;
}

@keyframes shake {
  0% {
    transform: translate3d(100%, 100%, 0) scale(0.3);
    opacity: 0;
  }

  5% {
    transform: translate3d(0, 0, 0) scale(1);
    opacity: 1;
  }

  6% {
    transform: rotate(-5deg);
    opacity: 1;
  }

  6.4% {
    transform: rotate(5deg);
    opacity: 1;
  }

  6.8% {
    transform: rotate(-5deg);
    opacity: 1;
  }

  7.2% {
    transform: rotate(5deg);
    opacity: 1;
  }

  7.4% {
    transform: rotate(-5deg);
    opacity: 1;
  }

  7.8% {
    transform: rotate(5deg);
    opacity: 1;
  }

  8.2% {
    transform: rotate(-5deg);
    opacity: 1;
  }

  8.4% {
    transform: rotate(5deg);
    opacity: 1;
  }

  33.33% {
    transform: translate3d(0, 0, 0) scale(1);
    opacity: 1;
  }

  40%, 100% {
    transform: translate3d(100%, 100%, 0) scale(0.3);
    opacity: 0;
  }
}
</style>