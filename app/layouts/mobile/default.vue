<script setup lang="ts">
// themeVars 内的值会被转换成对应 CSS 变量
// 比如 sliderBarHeight 会转换成 `--van-slider-bar-height`
import {NConfigProvider, lightTheme, darkTheme, type LayoutInst, zhCN} from 'naive-ui';
import { theme as antdTheme } from 'ant-design-vue';
import { Crisp } from "crisp-sdk-web";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import antZhCN from "ant-design-vue/es/locale/zh_CN";
import {useResellerSiteStore} from "~/store/useResellerSiteStore";
import {useDarkModeStore} from "~/store/useDarkModeStore";

const setting = useSettingStore().setting as StoreSetting;
const resellerSiteStore = useResellerSiteStore();
const darkModeStore = useDarkModeStore();
const isDark = computed(() => darkModeStore.isDark);
const primaryColor = computed(() => resellerSiteStore.themeColor || '#F56C6C');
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

const contentRef = ref<LayoutInst | null>(null);
const route = useRoute();
const nuxtApp = useNuxtApp();

// 首页使用自己的渐变顶部，不显示公共白色导航。
// 不在路由变化瞬间切换：out-in 过渡时旧页面还在离场，
// 立即增删 header/改变内容区 top 会让旧页面在动画中跳动。
const isHome = ref(route.path === '/');

nuxtApp.hook('page:transition:finish', () => {
  // 离场动画结束、新页面进场之前，再同步首页布局并重置滚动位置
  isHome.value = route.path === '/';
  contentRef.value?.scrollTo({ top: 0, behavior: 'auto' });
});

const themeVars = computed(() => ({
  primaryColor: primaryColor.value,
  rateIconFullColor: primaryColor.value,
  sliderActiveBackground: primaryColor.value,
  buttonPrimaryBackground: primaryColor.value,
  buttonPrimaryBorderColor: primaryColor.value,
}));

/**
 * js 文件下使用这个做类型提示
 * @type import('naive-ui').GlobalThemeOverrides
 */
const themeOverrides = computed(() => {
  const primary = primaryColor.value;
  if (isDark.value) {
    return {
      common: {
        primaryColor: primary,
        primaryColorHover: '#F78989',
        primaryColorPressed: '#D94F4F',
        primaryColorSuppl: '#F78989',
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
})

const handleClick = () => {
  Crisp.chat.open()
}
</script>

<template>
  <div>
    <n-config-provider :theme-overrides="themeOverrides" :theme="naiveTheme">
      <n-dialog-provider>
      <n-message-provider>
      <van-config-provider :theme="isDark ? 'dark' : 'light'" :theme-vars="themeVars">
        <a-extract-style>
          <a-config-provider
              :locale="antZhCN"
              :theme="themeConfig"
          >
            <NuxtLoadingIndicator />
            <n-layout position="absolute">
              <n-layout-header v-if="!isHome" bordered>
                <mobile-common-header/>
              </n-layout-header>
              <n-layout
                  ref="contentRef"
                  position="absolute"
                  :style="{ top: isHome ? '0px' : '66px', bottom: '70px', backgroundColor: 'var(--bomaos-back)' }"
                  :native-scrollbar="true"
              >
                <nuxt-page/>
                <a
                    v-if="setting.enableCrisp == 1"
                    @click="handleClick"
                    style="right:15px;bottom:85px;"
                    class="ant-float-btn ant-float-btn-primary ant-float-btn-circle css-dev-only-do-not-override-u4kgz5"
                    type="button"
                >
                  <span class="ant-badge css-dev-only-do-not-override-u4kgz5">
                    <div class="ant-float-btn-body">
                      <div class="ant-float-btn-content">
                        <div class="ant-float-btn-icon">
                          <span role="img" aria-label="customer-service" class="anticon anticon-customer-service">
                            <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><!-- Icon from All by undefined - undefined --><path fill="currentColor" d="m13.629 20.472l-.542.916c-.483.816-1.69.816-2.174 0l-.542-.916c-.42-.71-.63-1.066-.968-1.262c-.338-.197-.763-.204-1.613-.219c-1.256-.021-2.043-.098-2.703-.372a5 5 0 0 1-2.706-2.706C2 14.995 2 13.83 2 11.5v-1c0-3.273 0-4.91.737-6.112a5 5 0 0 1 1.65-1.651C5.59 2 7.228 2 10.5 2h3c3.273 0 4.91 0 6.113.737a5 5 0 0 1 1.65 1.65C22 5.59 22 7.228 22 10.5v1c0 2.33 0 3.495-.38 4.413a5 5 0 0 1-2.707 2.706c-.66.274-1.447.35-2.703.372c-.85.015-1.275.022-1.613.219c-.338.196-.548.551-.968 1.262"></path></svg>
                          </span>
                        </div>
                      </div>
                    </div>
                  </span>
                </a>
              </n-layout>
              <n-layout-footer
                  bordered
                  position="absolute"
                  style="height: 70px;"
              >
                <mobile-common-tabbar/>
              </n-layout-footer>
            </n-layout>
          </a-config-provider>
        </a-extract-style>
      </van-config-provider>
      </n-message-provider>
      </n-dialog-provider>
    </n-config-provider>
  </div>
</template>

<style scoped lang="less">
.ant-float-btn {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  color: rgba(0, 0, 0, 0.88);
  font-size: 14px;
  line-height: 1.5714285714285714;
  list-style: none;
  font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans',sans-serif,'Apple Color Emoji','Segoe UI Emoji','Segoe UI Symbol','Noto Color Emoji';
  border: none;
  position: fixed;
  cursor: pointer;
  z-index: 99;
  display: block;
  justify-content: center;
  align-items: center;
  width: 40px;
  height: 40px;
  inset-inline-end: 24px;
  inset-block-end: 48px;
  box-shadow: 0 6px 16px 0 rgba(0, 0, 0, 0.08), 0 3px 6px -4px rgba(0, 0, 0, 0.12), 0 9px 28px 8px rgba(0, 0, 0, 0.05);

  .ant-float-btn-body {
    .ant-float-btn-content {
      overflow: hidden;
      text-align: center;
      min-height: 35px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 2px 4px;

      .ant-float-btn-icon {
        color: var(--bomaos-white);
      }

      .ant-float-btn-icon {
        text-align: center;
        margin: auto;
        width: 18px;
        font-size: 18px;
        line-height: 1;
      }
    }
  }

}

.ant-float-btn-primary {
  background-color: var(--bomaos-color-primary);

  .ant-float-btn-body {
    background-color: var(--bomaos-color-primary);
    transition: background-color 0.2s;
  }
}

.ant-float-btn-circle {
  height: 40px;
  border-radius: 50%;

  .ant-float-btn-body {
    border-radius: 50%;
  }
}

.ant-float-btn .ant-badge {
  width: 100%;
  height: 100%;
}

.ant-badge {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  color: rgba(0, 0, 0, 0.88);
  font-size: 14px;
  line-height: 1;
  list-style: none;
  font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans',sans-serif,'Apple Color Emoji','Segoe UI Emoji','Segoe UI Symbol','Noto Color Emoji';
  position: relative;
  display: inline-block;
  width: fit-content;
}
</style>