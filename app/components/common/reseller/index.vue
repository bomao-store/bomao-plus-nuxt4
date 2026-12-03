<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMessage } from 'naive-ui';
import { getResellerProfile } from '~/api/reseller';
import type { ResellerProfileSnapshot } from '~/api/reseller/model';
import { resellerProfileStatusMap } from '~/utils/reseller';
import { useSettingStore } from '~/store/useSettingStore';

const message = useMessage();
const token = useCookie('token');
// 在顶层 await 之前调用，保证拿得到 Nuxt 上下文
// useRequestURL 在服务端/客户端都能拿到一致的协议，避免 SSR 水合不一致
const requestUrl = useRequestURL();

const siteInfo = useSettingStore().setting;
const siteName = siteInfo?.websiteName || siteInfo?.description || '';
useHead({
  title: siteName ? `分销中心 - ${siteName}` : '分销中心',
  meta: [
    { name: 'Keywords', content: siteInfo?.keywords || '' },
    { name: 'description', content: siteInfo?.description || '' }
  ]
});

const activeTab = ref('dashboard');
/** 未开通状态下，当前展示的是入口卡片还是申请组件 */
const view = ref<'entry' | 'apply'>('entry');

// 分销资料在 SSR 阶段一并取回，首屏 HTML 即为真实状态
const {
  data: snapshotData,
  pending: loading,
  refresh
} = await useAsyncData(
  'reseller-profile',
  async (): Promise<ResellerProfileSnapshot | null> => {
    // 未登录时不发起请求，交给路由中间件处理跳转
    if (process.server && !token.value) {
      return null;
    }
    try {
      return await getResellerProfile();
    } catch (error: any) {
      if (process.client) {
        message.error(error?.message || '分销信息加载失败');
      }
      return null;
    }
  },
  { default: () => null }
);

const snapshot = computed<ResellerProfileSnapshot | null>(
  () => snapshotData.value ?? null
);

const statusMeta = computed(() => {
  const status = snapshot.value?.profile?.status;
  if (!status) {
    return { label: '未开通', type: 'info' as const };
  }
  return resellerProfileStatusMap[status] || { label: status, type: 'info' as const };
});

const primaryDomain = computed(() => {
  const domains = snapshot.value?.domains || [];
  const primary = domains.find((item) => item.isPrimary === 1 && item.status === 'active');
  return primary || domains.find((item) => item.status === 'active');
});

const storeUrl = computed(() => {
  if (!primaryDomain.value?.domain) {
    return '';
  }
  return `${requestUrl.protocol}//${primaryDomain.value.domain}`;
});

const isActive = computed(() => snapshot.value?.profile?.status === 'active');
const profileStatus = computed(() => snapshot.value?.profile?.status || '');
const isPending = computed(() => profileStatus.value === 'pending_review');
const isRejected = computed(() => profileStatus.value === 'rejected');
const isDisabled = computed(() => profileStatus.value === 'disabled');

const entryMeta = computed(() => {
  if (isPending.value) {
    return {
      title: '申请审核中',
      desc: '平台正在审核你的入驻申请，审核通过后即可绑定域名、配置商品价格。',
      action: '查看申请进度'
    };
  }
  if (isRejected.value) {
    return {
      title: '申请未通过',
      desc:
        snapshot.value?.profile?.rejectReason ||
        '申请未通过，你可以修改资料后重新提交。',
      action: '重新申请'
    };
  }
  if (isDisabled.value) {
    return {
      title: '分销商身份已停用',
      desc: '你的分销商身份已被停用，暂不能经营分销站。如有疑问请联系平台客服。',
      action: '查看开通状态'
    };
  }
  return {
    title: '开通分校，创建你的专属分销站',
    desc: '提交申请并通过平台审核后，即可拥有独立域名、白标站点和专属商品定价能力。',
    action: '开通分校申请'
  };
});

/** 手动刷新分销资料（仅在客户端交互中使用） */
const load = async () => {
  await refresh();
};
</script>

<template>
  <div>
    <n-card :bordered="false" :segmented="{
                content: true,
                footer: 'soft'
              }" :header-style="{ padding: '13px 20px' }" :content-style="{ padding: '20px' }" style="margin-bottom: 16px">
      <template #header-extra>
        <div>
          <n-tag :type="statusMeta.type" round size="small">
            {{ statusMeta.label }}
          </n-tag>
          <n-button
              v-if="!loading && snapshot?.opened"
              size="small"
              secondary
              @click="load()"
          >
            刷新
          </n-button>
          <a
              v-if="storeUrl && isActive"
              :href="storeUrl"
              target="_blank"
              rel="noopener"
          >
            <n-button size="small" type="primary" secondary>访问分销站</n-button>
          </a>
        </div>
      </template>
      <template #header>
        <div class="rc-header-main">
          <n-tooltip v-if="view === 'apply' && !isActive" trigger="hover" placement="top">
            <template #trigger>
              <n-button
                quaternary
                circle
                size="small"
                type="primary"
                class="rc-back"
                aria-label="返回"
                @click="view = 'entry'"
              >
                <n-icon size="16">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M19 12H5" />
                    <path d="m12 19-7-7 7-7" />
                  </svg>
                </n-icon>
              </n-button>
            </template>
            返回
          </n-tooltip>
          <span class="rc-header-title">分销中心</span>
        </div>
      </template>
    <n-spin :show="loading">
      <n-alert
        v-if="!loading && snapshot && !snapshot.enabled"
        type="warning"
        :bordered="false"
        style="margin-bottom: 16px"
      >
        分销商功能暂未开放，请联系平台管理员。
      </n-alert>

      <n-tabs v-if="isActive" v-model:value="activeTab" type="line" animated>
        <n-tab-pane name="dashboard" tab="工作台">
          <common-reseller-dashboard
            v-if="activeTab === 'dashboard'"
            :snapshot="snapshot"
            @refresh="load()"
            @switch-tab="(tab: string) => (activeTab = tab)"
          />
        </n-tab-pane>
        <n-tab-pane name="apply" tab="申请入驻">
          <common-reseller-apply
            v-if="activeTab === 'apply'"
            :snapshot="snapshot"
            @refresh="load()"
          />
        </n-tab-pane>
        <n-tab-pane name="domains" tab="分销域名">
          <common-reseller-domains
            v-if="activeTab === 'domains'"
            :snapshot="snapshot"
            @refresh="load()"
          />
        </n-tab-pane>
        <n-tab-pane name="site" tab="站点装修">
          <common-reseller-site-config
            v-if="activeTab === 'site'"
            :snapshot="snapshot"
            @refresh="load()"
          />
        </n-tab-pane>
        <n-tab-pane name="products" tab="商品定价">
          <common-reseller-products
            v-if="activeTab === 'products'"
            :snapshot="snapshot"
          />
        </n-tab-pane>
        <n-tab-pane name="orders" tab="销售订单">
          <common-reseller-orders
            v-if="activeTab === 'orders'"
            :snapshot="snapshot"
          />
        </n-tab-pane>
        <n-tab-pane name="finance" tab="财务提现">
          <common-reseller-finance
            v-if="activeTab === 'finance'"
            :snapshot="snapshot"
            @refresh="load()"
          />
        </n-tab-pane>
      </n-tabs>

      <!-- 未开通：不展示 tabs，只保留开通申请入口，点击后动画切换到申请组件 -->
      <Transition v-else name="rc-panel" mode="out-in">
        <div v-if="view === 'entry'" key="entry" class="rc-entry">
          <div class="rc-entry-icon">
            <n-icon size="28">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4Zm0 4.2 4 2v3.6c0 3.2-1.7 6.5-4 7.8-2.3-1.3-4-4.6-4-7.8V8.2l4-2Z"/>
              </svg>
            </n-icon>
          </div>
          <div class="rc-entry-title">{{ entryMeta.title }}</div>
          <p class="rc-entry-desc">{{ entryMeta.desc }}</p>
          <n-button type="primary" @click="view = 'apply'">
            {{ entryMeta.action }}
          </n-button>
        </div>

        <div v-else key="apply" class="rc-apply-panel">

          <common-reseller-apply
            :snapshot="snapshot"
            @refresh="load()"
          />
        </div>
      </Transition>
    </n-spin>
    </n-card>
  </div>
</template>

<style scoped lang="less">
.reseller-console {
  background: var(--bomaos-background-color);
  border-radius: 10px;
  padding: 22px 24px 28px;
  border: var(--bomaos-border-color);
}

.rc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.rc-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.rc-subtitle {
  color: var(--bomaos-gray-6);
  font-size: 13px;
  margin-top: 4px;
}

.rc-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 未开通时的开通申请入口 */
.rc-entry {
  text-align: center;
  padding: 40px 18px 36px;
  border-radius: 12px;
  border: 1px dashed var(--bomaos-active-color);
  background: linear-gradient(150deg, rgba(245, 108, 108, 0.06), rgba(245, 108, 108, 0.01));
}

.rc-entry-icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 14px;
  border-radius: 16px;
  background: rgba(245, 108, 108, 0.08);
  color: var(--bomaos-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.rc-entry-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.rc-entry-desc {
  color: var(--bomaos-gray-6);
  font-size: 13px;
  line-height: 1.8;
  margin: 8px auto 20px;
  max-width: 560px;
}

.rc-apply-panel {
  position: relative;
}

.rc-header-main {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rc-header-title {
  font-size: 18px;
  font-weight: 600;
  line-height: 1;
  color: var(--bomaos-gray-10);
}

/* 返回按钮：图标按钮 + 悬停左移微动效 */
.rc-back {
  flex: 0 0 auto;
  transition: transform 0.18s ease;

  :deep(.n-icon) {
    transition: transform 0.18s ease;
  }

  &:hover :deep(.n-icon) {
    transform: translateX(-2px);
  }

  &:active {
    transform: scale(0.92);
  }
}

/* 入口卡片 ⇄ 申请组件 切换动画 */
.rc-panel-enter-active,
.rc-panel-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.rc-panel-enter-from {
  opacity: 0;
  transform: translateX(28px);
}

.rc-panel-leave-to {
  opacity: 0;
  transform: translateX(-28px);
}
</style>
