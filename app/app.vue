<script setup lang="ts">
import { Crisp } from "crisp-sdk-web";
import {useSettingStore} from "~/store/useSettingStore";
import {useResellerSiteStore} from "~/store/useResellerSiteStore";
import {useDarkModeStore} from "~/store/useDarkModeStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {getLicensePublicStatus, type PublicLicenseStatus} from "~/api/license";
import {buildCanonicalUrl} from "#shared/utils/seo";

const settingStore = useSettingStore();
const resellerStore = useResellerSiteStore();
const darkModeStore = useDarkModeStore();

await settingStore.fetchSettingInfo();

// 授权端未激活时前台显示全局水印；主控端没有该接口时忽略错误。
const licenseStatus = ref<PublicLicenseStatus>({ licensed: true });
try {
  const publicLicense = await getLicensePublicStatus();
  if (publicLicense) {
    licenseStatus.value = publicLicense;
  }
} catch {
  licenseStatus.value = { licensed: true };
}

const resellerEnabled = computed(
  () => Number(settingStore.setting?.enableReseller ?? 1) !== 0
);
const site = resellerEnabled.value ? await resellerStore.fetchSiteInfo() : null;
const unavailable = computed(
  () => resellerEnabled.value && resellerStore.isUnavailable
);
if (!unavailable.value) {
  if (site?.resolved && site.available !== false) {
    settingStore.applyResellerSite(site);
  }
  // 站点级 Organization / WebSite 结构化数据
  useSiteStructuredData();
}

const setting = computed(() => settingStore.setting as StoreSetting | null);
const settingFailed = computed(() => !unavailable.value && !setting.value);
const retrying = ref(false);
const primaryColor = computed(() => {
  const color = resellerStore.themeColor;
  // themeColor 会写入内联 <style>，只接受 #RRGGBB，避免 CSS 注入
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#409EFF';
});

const retryLoadSetting = async () => {
  if (retrying.value) {
    return;
  }
  retrying.value = true;
  try {
    await settingStore.fetchSettingInfo(true);
    const enabled = Number(settingStore.setting?.enableReseller ?? 1) !== 0;
    const siteInfo = enabled ? await resellerStore.fetchSiteInfo(true) : null;
    if (siteInfo?.resolved && siteInfo.available !== false) {
      settingStore.applyResellerSite(siteInfo);
    }
    if (process.client && setting.value?.enableCrisp == 1) {
      Crisp.configure(setting.value?.crispWebsiteId as string, {
        autoload: false
      });
      Crisp.load();
    }
  } finally {
    retrying.value = false;
  }
};

// 白标主题色写到 <html> 的内联样式上，避免被 html.van-theme-dark 中
// 优先级更高的主色变量覆盖，保证浅色与暗黑模式下都使用分销站点主题色。
const themeColorStyle = computed(() => {
  if (!resellerStore.themeColor) {
    return '';
  }
  const color = primaryColor.value;
  return [
    `--bomaos-color-primary:${color}`,
    `--bomaos-color-primary-border:${color}6b`,
    `--bomaos-color-link:${color}`,
    `--bomaos-color-danger:${color}`
  ].join(';');
});

const { $isMobile } = useNuxtApp();

const route = useRoute();
// 页面可以通过 definePageMeta({ layout: 'auth' }) 指定独立布局；
// 未指定时继续按设备选择桌面/移动默认布局。
const layoutName = computed(() => {
  const metaLayout = route.meta.layout;
  if (typeof metaLayout === 'string' && metaLayout) {
    return metaLayout;
  }
  return $isMobile() ? 'mobile-default' : 'desktop-default';
});
const siteUrl = useSiteUrl();
// 全站 canonical 统一由路由路径生成：自动去掉查询参数（如 ?sid=）和末尾斜杠，
// 商品页的 canonical 也复用这一逻辑，避免出现多个 canonical 标签互相覆盖。
const canonicalUrl = computed(() => buildCanonicalUrl(siteUrl.value, route.path));
// 登录页与用户中心不参与收录（robots.txt 已屏蔽，这里再补 noindex 防止外链导致被索引）
const isPrivatePage = computed(() => {
  const path = route.path;
  return path === '/login'
    || path === '/register'
    || path === '/forgot-password'
    || path === '/user'
    || path.startsWith('/user/');
});

useHead({
  // 主题 class 在服务端就写入 <html>，避免刷新时先亮后暗
  htmlAttrs: {
    class: computed(() =>
      darkModeStore.isDark ? 'van-theme-dark dark' : 'van-theme-light'
    ),
    style: themeColorStyle
  },
  title: computed(() =>
    unavailable.value ? '分销站点暂不可用' : setting.value?.websiteName || ''
  ),
  link: [
    { rel: 'canonical', href: canonicalUrl },
    { rel: 'icon', type: 'image/svg+xml', href: computed(() => {
        if (resellerStore.isReseller && setting.value?.favicon) {
          return setting.value.favicon
        }
        if (setting.value && setting.value.websiteIcon) {
          return setting.value.websiteIcon
        }
        return '/favicon.svg'
      })
    }
  ],
  meta: computed(() => [
    ...(isPrivatePage.value
      ? [{ name: 'robots', content: 'noindex, nofollow' }]
      : []),
    {
      name: 'keywords',
      content: unavailable.value ? '' : setting.value?.keywords || ''
    },
    {
      name: 'description',
      content: unavailable.value ? '' : setting.value?.description || ''
    }
  ])
});

if (process.client) {
  if (setting.value?.enableCrisp == 1) {
    Crisp.configure(setting.value?.crispWebsiteId as string, {
      autoload: false
    });
    Crisp.load();
  }

  // 从后台标签页切回前台时刷新站点设置，避免 Footer 等区域一直使用旧配置。
  const refreshSettingOnVisible = () => {
    if (document.visibilityState === 'visible') {
      settingStore.fetchSettingInfo(true).catch(() => {});
    }
  };
  onMounted(() => {
    document.addEventListener('visibilitychange', refreshSettingOnVisible);
  });
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', refreshSettingOnVisible);
  });
}
</script>

<template>
  <div v-if="unavailable" class="reseller-unavailable">
    <div class="reseller-unavailable-card">
      <div class="reseller-unavailable-icon">!</div>
      <h1>分销站点暂不可用</h1>
      <p>该分销站点已被停用或尚未开通，请联系站点管理员。</p>
    </div>
  </div>
  <div v-else-if="settingFailed" class="reseller-unavailable">
    <div class="reseller-unavailable-card">
      <div class="reseller-unavailable-icon">!</div>
      <h1>站点信息加载失败</h1>
      <p>请检查网络连接后重试。</p>
      <n-button type="primary" style="margin-top: 18px" :loading="retrying" @click="retryLoadSetting">
        重新加载
      </n-button>
    </div>
  </div>
  <template v-else>
    <NuxtLayout :name="layoutName">
      <nuxt-page />
    </NuxtLayout>
    <LicenseWatermark
      v-if="!licenseStatus.licensed"
      :text="licenseStatus.watermark || '未授权 · 仅供预览'"
    />
  </template>
</template>

<style scoped lang="less">
.reseller-unavailable {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bomaos-back);
  padding: 24px;
}

.reseller-unavailable-card {
  max-width: 420px;
  width: 100%;
  background: var(--bomaos-background-color);
  border-radius: 16px;
  padding: 40px 28px;
  text-align: center;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.06);
}

.reseller-unavailable-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 18px;
  border-radius: 50%;
  background: #fef0f0;
  color: #f56c6c;
  font-size: 26px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.reseller-unavailable h1 {
  font-size: 20px;
  font-weight: 700;
  color: #262626;
}

html.van-theme-dark .reseller-unavailable h1 {
  color: var(--bomaos-gray-10);
}

.reseller-unavailable p {
  margin-top: 10px;
  color: #8c8c8c;
  font-size: 14px;
  line-height: 1.7;
}

html.van-theme-dark .reseller-unavailable p {
  color: var(--bomaos-gray-6);
}
</style>
