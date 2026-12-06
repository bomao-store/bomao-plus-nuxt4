<script setup lang="ts">
import type { StoreSetting } from '~/api/settings/store-setting/model';
import { useSettingStore } from '~/store/useSettingStore';

definePageMeta({ layout: 'auth' });

type AuthMode = 'login' | 'register' | 'forgot' | 'activate';

const route = useRoute();
const { $isMobile } = useNuxtApp();
const isMobile = $isMobile();
const settingStore = useSettingStore();
const setting = computed(() => settingStore.setting as StoreSetting | null);
const brandIcon = computed(
  () => setting.value?.websiteIcon || setting.value?.favicon || '/favicon.svg'
);

const activationEnabled = computed(
  () => Number(setting.value?.enableLegacyAccountActivation ?? 0) === 1
);

const mode = computed<AuthMode>(() => {
  const value = String(route.query.mode ?? '');
  if (value === 'activate') {
    return activationEnabled.value ? 'activate' : 'login';
  }
  return value === 'register' || value === 'forgot' ? value : 'login';
});

// 设置项在后台修改后，进入登录/注册页或切换模式时重新拉取，
// 避免使用应用启动时缓存的旧配置（例如注册邮箱验证开关）。
const refreshSetting = () => {
  settingStore.fetchSettingInfo(true).catch(() => {});
};
const refreshOnVisible = () => {
  if (document.visibilityState === 'visible') {
    refreshSetting();
  }
};
onMounted(() => {
  refreshSetting();
  document.addEventListener('visibilitychange', refreshOnVisible);
});
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', refreshOnVisible);
});
watch(mode, refreshSetting);

const heading = computed(() => {
  switch (mode.value) {
    case 'register':
      return {
        title: '创建账号',
        desc: '注册后即可自助下单，卡密自动发货'
      };
    case 'forgot':
      return {
        title: '找回密码',
        desc: '通过邮箱验证码重置你的登录密码'
      };
    case 'activate':
      return {
        title: '激活账号',
        desc: '老用户首次设置密码，设置完成后即可登录'
      };
    default:
      return {
        title: '欢迎回来',
        desc: '登录后查看订单、卡密与账户余额'
      };
  }
});

/** 移动端大标题使用登录页主标题，第二行/逗号后的部分高亮 */
const mobileTitle = computed(() => {
  const raw = String(
    setting.value?.authPageTitle || setting.value?.websiteName || '欢迎回来'
  ).trim();
  const lines = raw
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    return { lead: lines[0], highlight: lines.slice(1).join(' ') };
  }
  const parts = raw
    .split(/[，,]/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return { lead: `${parts[0]}，`, highlight: parts.slice(1).join('，') };
  }
  return { lead: raw, highlight: '' };
});

</script>

<template>
  <div class="auth-page" :class="{ 'is-mobile': isMobile }">
    <div class="auth-content">
      <template v-if="isMobile">
        <div class="auth-mobile-hero">
          <div class="auth-mobile-brand">
            <img :src="brandIcon" alt="">
            <span>{{ setting?.websiteName }}</span>
          </div>
          <p class="auth-mobile-subtitle">{{ heading.desc }}</p>
        </div>
      </template>

      <template v-else>
        <div class="auth-brand-head">
          <img class="auth-brand-head__icon" :src="brandIcon" alt="">
          <strong class="auth-brand-head__name">{{ setting?.websiteName }}</strong>
        </div>

        <div class="auth-heading">
          <h1>{{ heading.title }}</h1>
          <p>{{ heading.desc }}</p>
        </div>
      </template>

      <div class="auth-body">
        <template v-if="mode === 'login'">
          <desktop-login v-if="!isMobile" embedded />
          <mobile-login v-else />
        </template>
        <template v-else-if="mode === 'register'">
          <desktop-register v-if="!isMobile" embedded />
          <mobile-register v-else />
        </template>
        <template v-else-if="mode === 'forgot'">
          <desktop-forgot-password v-if="!isMobile" embedded />
          <mobile-forgot-password v-else />
        </template>
        <template v-else>
          <desktop-forgot-password v-if="!isMobile" embedded activation />
          <mobile-forgot-password v-else activation />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.auth-page {
  display: flex;
  justify-content: center;
  width: 100%;
}

.auth-content {
  width: 100%;
  min-width: 0;
  max-width: 350px;
  animation: auth-content-in 0.45s ease both;
}

.auth-brand-head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 26px;
}

.auth-brand-head__icon {
  flex: none;
  width: auto;
  height: 42px;
  max-width: 64px;
  object-fit: contain;
}

.auth-brand-head__name {
  overflow: hidden;
  color: var(--bomaos-gray-10);
  font-size: 28px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.3px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@keyframes auth-content-in {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-content {
    animation: none;
  }
}

.auth-heading {
  margin-bottom: 26px;

  h1 {
    margin: 0;
    color: var(--bomaos-gray-10);
    font-size: 25px;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: 0.2px;
  }

  p {
    margin: 7px 0 0;
    color: var(--bomaos-text-color-2);
    font-size: 13px;
    line-height: 1.6;
  }
}

.auth-body {
  :deep(.n-input__input-el) {
    font-size: 14px;
  }

  :deep(.n-input__prefix) {
    color: var(--bomaos-text-color-3);
    transition: color 0.2s;
  }

  :deep(.n-input.n-input--focus .n-input__prefix) {
    color: var(--bomaos-color-primary);
  }

  :deep(.n-button--primary-type) {
    font-weight: 600;
  }

  :deep(.bomaos-login-group) {
    width: 100% !important;
    max-width: none !important;
    min-height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    background: transparent !important;
  }

  :deep(.logo),
  :deep(.n-divider) {
    display: none !important;
  }
}

/* 移动端：还原天空、圆角药丸输入框与深色主按钮 */
.auth-page.is-mobile {
  .auth-content {
    max-width: none;
    animation: none;
  }

  .auth-mobile-hero {
    padding: 10px 4px 26px;
    text-align: center;
  }

  .auth-mobile-brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 15px;
    color: #232323;
    font-size: 25px;
    font-weight: bold;
    letter-spacing: 1.2px;

    img {
      width: 28px;
      height: 28px;
      object-fit: contain;
    }
  }

  .auth-mobile-title {
    margin: 0;
    color: #101828;
    font-size: 32px;
    font-weight: 800;
    line-height: 1.22;
    letter-spacing: -0.5px;

    span {
      display: block;
    }
  }

  .auth-mobile-title__highlight {
    color: #2f80ed;
  }

  .auth-mobile-subtitle {
    max-width: 320px;
    color: #7a8391;
    font-size: 13px;
    line-height: 1.7;
  }

  .auth-body {
    :deep(.n-form-item-label) {
      display: none;
    }

    :deep(.n-form-item) {
      margin-bottom: 2px;
    }

    :deep(.n-form-item-feedback-wrapper) {
      min-height: 22px;
    }

    :deep(.n-input) {
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      --n-height: 54px !important;
      --n-border-radius: 999px !important;
      --n-color: #ffffff !important;
      --n-color-focus: #ffffff !important;
      --n-border: 1px solid rgba(15, 23, 42, 0.05) !important;
      --n-border-hover: 1px solid #2f80ed !important;
      --n-border-focus: 1px solid #2f80ed !important;
      --n-box-shadow-focus: 0 0 0 3px rgba(47, 128, 237, 0.14) !important;
      --n-caret-color: #2f80ed !important;
      --n-text-color: #1f2937 !important;
      --n-placeholder-color: #98a2b3 !important;
      padding-left: 10px;
      padding-right: 10px;
    }

    :deep(.n-input__input-el) {
      font-size: 15px;
    }

    :deep(.n-input__prefix) {
      color: #98a2b3;
      font-size: 18px;
    }

    :deep(.n-input.n-input--focus .n-input__prefix) {
      color: #2f80ed;
    }

    :deep(.n-button.n-button--primary-type) {
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      height: 54px !important;
      border: none !important;
      border-radius: 999px !important;
      color: #fff !important;
      font-size: 16px !important;
      font-weight: 600 !important;
    }

    :deep(.n-button.n-button--primary-type .n-button__content) {
      color: #fff !important;
    }

    :deep(.login-captcha) {
      height: 54px !important;
      padding: 0 18px !important;
      border: none !important;
      border-radius: 999px !important;
      background: #eaf4ff !important;
      color: #2f80ed !important;
      font-size: 13px !important;
    }

    :deep(.login-links) {
      justify-content: center !important;
      gap: 18px;
      margin-top: 24px;
      padding-top: 18px;
      border-top: 1px solid rgba(15, 23, 42, 0.08);
      color: #667085;
      font-size: 13px;
    }

    :deep(.login-links a) {
      color: #2f80ed;
      font-weight: 600;
    }

    :deep(.auth-remember) {
      display: flex;
      align-items: center;
      padding: 4px 4px 14px;
      color: #667085;
      font-size: 13px;
    }

    :deep(.auth-remember .n-checkbox) {
      --n-size: 20px;
    }
  }
}

:global(html.van-theme-dark .auth-page.is-mobile) {
  .auth-mobile-title {
    color: #eef2f7;
  }

  .auth-mobile-title__highlight {
    color: #6aa7ff;
  }

  .auth-mobile-subtitle,
  .auth-mobile-brand {
    color: #9da9b5;
  }

  .auth-body :deep(.n-input) {
    --n-color: #1e1f22 !important;
    --n-color-focus: #242528 !important;
    --n-border: 1px solid rgba(255, 255, 255, 0.08) !important;
    --n-text-color: #dfe1e5 !important;
  }

  .auth-body :deep(.login-links) {
    border-top-color: rgba(255, 255, 255, 0.1);
  }
}
</style>
