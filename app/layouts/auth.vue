<script setup lang="ts">
import { NConfigProvider, lightTheme, darkTheme, zhCN, dateZhCN } from 'naive-ui';
import { theme as antdTheme } from 'ant-design-vue';
import antZhCN from 'ant-design-vue/es/locale/zh_CN';
import type { StoreSetting } from '~/api/settings/store-setting/model';
import { useSettingStore } from '~/store/useSettingStore';
import { useResellerSiteStore } from '~/store/useResellerSiteStore';
import { useDarkModeStore } from '~/store/useDarkModeStore';

const setting = useSettingStore().setting as StoreSetting | null;
const resellerSiteStore = useResellerSiteStore();
const darkModeStore = useDarkModeStore();
const { $isMobile } = useNuxtApp();
const router = useRouter();

const isMobile = $isMobile();
const goBack = () => {
  if (typeof window !== 'undefined' && window.history.length > 1) {
    router.back();
    return;
  }
  navigateTo('/');
};
const year = new Date().getFullYear();
const isDark = computed(() => darkModeStore.isDark);
const primaryColor = computed(() => resellerSiteStore.themeColor || '#F56C6C');
const naiveTheme = computed(() => (isDark.value ? darkTheme : lightTheme));
const brandIcon = computed(
  () => setting?.websiteIcon || setting?.favicon || '/favicon.svg'
);
const authPageEyebrow = computed(
  () => setting?.authPageEyebrow?.trim() || ''
);
const authPageTitle = computed(
  () =>
    setting?.authPageTitle?.trim()
    || setting?.websiteName
    || '数字商品，即刻到手'
);
const authPageSubtitle = computed(
  () => setting?.authPageSubtitle?.trim() || setting?.description || ''
);
const authPageTags = computed(() => {
  const raw = String(setting?.authPageTags ?? '').trim();
  if (!raw) {
    return [];
  }
  return raw
    .split(/[\n,，]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);
});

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

const withAlpha = (hex: string, alpha: number) => {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) {
    return `rgba(245, 108, 108, ${alpha})`;
  }
  const value = parseInt(match[1], 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
};

const themeOverrides = computed(() => {
  const primary = primaryColor.value;
  const inputBg = isDark.value ? '#1e1f22' : '#f7f8fa';
  const inputFocusBg = isDark.value ? '#242528' : '#ffffff';
  const border = isDark.value ? '#3c3f41' : '#e5e7eb';
  const text = isDark.value ? '#dfe1e5' : '#1f2225';
  const focusShadow = `0 0 0 3px ${withAlpha(primary, 0.16)}`;
  return {
    common: {
      primaryColor: primary,
      primaryColorHover: '#F78989',
      primaryColorPressed: '#D94F4F',
      primaryColorSuppl: '#F78989',
      borderRadius: '8px',
      ...(isDark.value
        ? {
            bodyColor: '#1e1f22',
            cardColor: '#2b2b2b',
            modalColor: '#3c3f41',
            inputColor: '#1e1f22',
            actionColor: '#313335',
            borderColor: '#45494a',
            dividerColor: '#3c3f41',
            textColorBase: '#a9b7c6',
            textColor1: '#dfe1e5',
            textColor2: '#a9b7c6',
            textColor3: '#808080',
            placeholderColor: '#6e7681'
          }
        : {})
    },
    Input: {
      heightLarge: '46px',
      borderRadius: '10px',
      color: inputBg,
      colorFocus: inputFocusBg,
      border: `1px solid ${border}`,
      borderHover: `1px solid ${withAlpha(primary, 0.6)}`,
      borderFocus: `1px solid ${primary}`,
      boxShadowFocus: focusShadow,
      caretColor: primary,
      textColor: text,
      placeholderColor: isDark.value ? '#6e7681' : '#98a2b3'
    },
    InternalSelection: {
      heightLarge: '46px',
      borderRadius: '10px',
      color: inputBg,
      colorActive: inputFocusBg,
      border: `1px solid ${border}`,
      borderHover: `1px solid ${withAlpha(primary, 0.6)}`,
      borderActive: `1px solid ${primary}`,
      borderFocus: `1px solid ${primary}`,
      boxShadowFocus: focusShadow,
      boxShadowActive: focusShadow,
      textColor: text,
      placeholderColor: isDark.value ? '#6e7681' : '#98a2b3'
    },
    Button: {
      textColor: primary,
      heightLarge: '46px',
      borderRadiusLarge: '10px'
    }
  };
});

const vanThemeVars = computed(() => ({
  primaryColor: primaryColor.value,
  rateIconFullColor: primaryColor.value,
  sliderActiveBackground: primaryColor.value,
  buttonPrimaryBackground: primaryColor.value,
  buttonPrimaryBorderColor: primaryColor.value
}));
</script>

<template>
  <n-config-provider
      :theme-overrides="themeOverrides"
      :theme="naiveTheme"
      :locale="zhCN"
      :date-locale="dateZhCN"
  >
    <n-dialog-provider>
      <n-message-provider>
        <van-config-provider
            :theme="isDark ? 'dark' : 'light'"
            :theme-vars="vanThemeVars"
        >
          <a-extract-style>
            <a-config-provider :locale="antZhCN" :theme="themeConfig">
              <NuxtLoadingIndicator />
              <div class="auth-layout" :class="{ 'is-mobile': isMobile }">
                <aside v-if="!isMobile" class="auth-visual">
                  <div class="auth-visual__shade"></div>
                  <div class="auth-visual__glow" aria-hidden="true"></div>

                  <nuxt-link class="auth-brand" to="/">
                    <img class="auth-brand__icon" :src="brandIcon" alt="">
                    <span class="auth-brand__name">{{ setting?.websiteName }}</span>
                  </nuxt-link>

                  <div class="auth-visual__content">
                    <p v-if="authPageEyebrow" class="auth-visual__eyebrow">
                      {{ authPageEyebrow }}
                    </p>
                    <h1 class="auth-visual__title">{{ authPageTitle }}</h1>
                    <p v-if="authPageSubtitle" class="auth-visual__desc">
                      {{ authPageSubtitle }}
                    </p>
                    <div v-if="authPageTags.length" class="auth-visual__tags">
                      <span v-for="tag in authPageTags" :key="tag">{{ tag }}</span>
                    </div>
                  </div>

                  <div class="auth-visual__footer">
                    <span>© {{ year }} {{ setting?.websiteName }}</span>
                    <nuxt-link class="auth-home-link" to="/">返回首页</nuxt-link>
                  </div>
                </aside>

                <div v-if="isMobile" class="auth-sky" aria-hidden="true">
                  <span class="auth-sky__blob"></span>
                  <span class="auth-cloud auth-cloud--1"></span>
                  <span class="auth-cloud auth-cloud--2"></span>
                  <span class="auth-cloud auth-cloud--3"></span>
                </div>
                <header v-if="isMobile" class="auth-mobile-nav">
                  <button
                      type="button"
                      class="auth-back-btn"
                      aria-label="返回"
                      @click="goBack"
                  >
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                          d="M15 18l-6-6 6-6"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </header>
                <main class="auth-panel">
                  <div class="auth-panel__inner">
                    <slot />
                  </div>
                </main>
              </div>
            </a-config-provider>
          </a-extract-style>
        </van-config-provider>
      </n-message-provider>
    </n-dialog-provider>
  </n-config-provider>
</template>

<style scoped lang="less">
.auth-layout {
  display: flex;
  min-height: 100vh;
  background: var(--bomaos-back);
}

/* 左右各占 50%，保证视觉平衡 */
.auth-visual,
.auth-panel {
  flex: 1 1 50%;
  max-width: 50%;
  min-width: 0;
}

.auth-visual {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
  color: #fff;
  background:
      linear-gradient(135deg, rgba(32, 8, 10, 0.86) 0%, rgba(74, 16, 16, 0.42) 52%, rgba(10, 10, 14, 0.82) 100%),
      url('/assets/images/login_banner.jpg') center center / cover no-repeat;
}

.auth-visual__shade {
  position: absolute;
  inset: 0;
  background:
      radial-gradient(circle at 18% 16%, rgba(255, 255, 255, 0.1), transparent 38%),
      linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.32) 100%);
  pointer-events: none;
}

.auth-visual__glow {
  position: absolute;
  right: -120px;
  bottom: -160px;
  width: 440px;
  height: 440px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245, 108, 108, 0.32) 0%, transparent 68%);
  filter: blur(8px);
  pointer-events: none;
}

.auth-brand {
  position: absolute;
  top: 40px;
  left: 48px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: #fff;
  text-decoration: none;
}

.auth-brand__icon {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: contain;
  background: rgba(255, 255, 255, 0.14);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
}

.auth-brand__name {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.auth-visual__content {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 560px;
  margin: auto 0;
  padding: 120px 10% 80px;
}

.auth-visual__eyebrow {
  margin: 0 0 18px;
  color: rgba(255, 255, 255, 0.66);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 3px;
}

.auth-visual__title {
  margin: 0;
  color: #fff;
  font-size: clamp(38px, 4.2vw, 58px);
  font-weight: 800;
  line-height: 1.16;
  letter-spacing: 1px;
  white-space: pre-line;
  text-shadow: 0 8px 30px rgba(0, 0, 0, 0.22);
}

.auth-visual__desc {
  max-width: 440px;
  margin: 22px 0 0;
  color: rgba(255, 255, 255, 0.78);
  font-size: 15px;
  line-height: 1.8;
}

.auth-visual__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 30px;

  span {
    padding: 7px 15px;
    border: 1px solid rgba(255, 255, 255, 0.24);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.09);
    color: rgba(255, 255, 255, 0.88);
    font-size: 12.5px;
    backdrop-filter: blur(6px);
  }
}

.auth-visual__footer {
  position: absolute;
  left: 48px;
  right: 48px;
  bottom: 32px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  color: rgba(255, 255, 255, 0.58);
  font-size: 12.5px;
}

.auth-home-link {
  color: rgba(255, 255, 255, 0.86);
  font-size: 13px;
  text-decoration: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.42);
  padding-bottom: 2px;
  transition: color 0.2s, border-color 0.2s;

  &:hover {
    color: #fff;
    border-bottom-color: #fff;
  }
}

.auth-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
  background:
      radial-gradient(circle at 100% 0%, rgba(245, 108, 108, 0.08), transparent 42%),
      var(--bomaos-back);
}

.auth-panel::before {
  content: '';
  position: absolute;
  top: -140px;
  right: -140px;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245, 108, 108, 0.1) 0%, transparent 70%);
  pointer-events: none;
}

.auth-panel__inner {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  padding: 56px 32px;
}

.auth-layout.is-mobile {
  position: relative;
  flex-direction: column;
  overflow-x: hidden;
  background: linear-gradient(180deg, #e8f5ff 0%, #f6fbff 42%, #f4f6f9 100%);

  .auth-panel {
    flex: 1 1 auto;
    width: 100%;
    max-width: none;
    min-width: 0;
    min-height: 0;
    background: transparent;
  }

  .auth-panel__inner {
    position: relative;
    z-index: 2;
    align-items: flex-start;
    width: 100%;
    min-width: 0;
    padding: 84px 32px 32px;
  }
}

.auth-sky {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 340px;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(
      180deg,
      #e3f3ff 0%,
      #f3faff 62%,
      rgba(243, 250, 255, 0) 100%
  );
}

.auth-sky__blob {
  position: absolute;
  top: -90px;
  right: -70px;
  width: 280px;
  height: 240px;
  border-radius: 50%;
  background: #7fc4f5;
  opacity: 0.55;
  filter: blur(2px);
}

.auth-cloud {
  position: absolute;
  width: 130px;
  height: 54px;
  border-radius: 999px;
  background: #fff;
  filter: blur(2px);
  opacity: 0.92;

  &::before,
  &::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    background: #fff;
  }

  &::before {
    top: -30px;
    left: 18px;
    width: 66px;
    height: 66px;
  }

  &::after {
    top: -20px;
    right: 14px;
    width: 50px;
    height: 50px;
  }
}

.auth-cloud--1 {
  top: 92px;
  right: 6px;
  transform: scale(1.1);
}

.auth-cloud--2 {
  top: 132px;
  right: 120px;
  transform: scale(0.75);
  opacity: 0.8;
}

.auth-cloud--3 {
  top: 58px;
  right: 200px;
  transform: scale(0.55);
  opacity: 0.65;
}

.auth-mobile-nav {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 5;
}

.auth-back-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border: none;
  border-radius: 50%;
  background: #fff;
  color: #101828;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.1);
  cursor: pointer;
  transition: transform 0.2s;

  svg {
    width: 22px;
    height: 22px;
  }

  &:active {
    transform: scale(0.96);
  }
}

:global(html.van-theme-dark .auth-layout.is-mobile) {
  background: linear-gradient(180deg, #151c26 0%, #0f141b 60%, #101418 100%);
}

:global(html.van-theme-dark .auth-sky) {
  opacity: 0.22;
}

:global(html.van-theme-dark .auth-back-btn) {
  background: #2b2b2b;
  color: #dfe1e5;
}

@media (max-width: 1180px) {
  .auth-visual__content {
    padding: 110px 8% 72px;
  }

  .auth-visual__tags {
    gap: 8px;

    span {
      padding: 6px 12px;
    }
  }
}
</style>
