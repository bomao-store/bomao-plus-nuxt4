<script setup lang="ts">
import { computed } from 'vue';
import { useMessage } from 'naive-ui';
import { getResellerOrders } from '~/api/reseller';
import type { ResellerProfileSnapshot } from '~/api/reseller/model';
import {
  formatResellerMoney,
  formatResellerTime,
  orderStatusLabel,
  orderStatusType
} from '~/utils/reseller';

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const emit = defineEmits<{
  (e: 'refresh'): void;
  (e: 'switch-tab', tab: string): void;
}>();

const message = useMessage();

const profile = computed(() => props.snapshot?.profile);
const active = computed(() => profile.value?.status === 'active');
const pending = computed(() => profile.value?.status === 'pending_review');
const rejected = computed(() => profile.value?.status === 'rejected');
const disabled = computed(() => profile.value?.status === 'disabled');

const finance = computed(() => props.snapshot?.finance);

const setupItems = computed(() => [
  {
    key: 'profile',
    tab: 'apply',
    label: '分销资料',
    description: '完成入驻审核',
    done: !!props.snapshot?.setup.profile
  },
  {
    key: 'domain',
    tab: 'domains',
    label: '分销域名',
    description: '绑定并启用域名',
    done: !!props.snapshot?.setup.domain
  },
  {
    key: 'site',
    tab: 'site',
    label: '站点装修',
    description: '设置品牌与公告',
    done: !!props.snapshot?.setup.site
  },
  {
    key: 'products',
    tab: 'products',
    label: '商品定价',
    description: '上架并设置售价',
    done: !!props.snapshot?.setup.products
  },
  {
    key: 'firstOrder',
    tab: 'orders',
    label: '首笔订单',
    description: '等待顾客下单',
    done: !!props.snapshot?.setup.firstOrder
  }
]);

const completedSetup = computed(
  () => setupItems.value.filter((item) => item.done).length
);

const primaryDomain = computed(() => {
  const domains = props.snapshot?.domains || [];
  const primary = domains.find(
    (item) => item.isPrimary === 1 && item.status === 'active'
  );
  return primary || domains.find((item) => item.status === 'active');
});

// 最近订单在 SSR 阶段一并取回，避免首屏空白
const { data: ordersPage, pending: ordersLoading } = await useAsyncData(
  'reseller-dashboard-orders',
  async () => {
    if (!active.value) {
      return null;
    }
    try {
      return await getResellerOrders({ page: 1, limit: 5 });
    } catch (error: any) {
      if (process.client) {
        message.error(error?.message || '订单加载失败');
      }
      return null;
    }
  },
  { default: () => null }
);

const orders = computed(() => ordersPage.value?.list || []);
const stats = computed(() => ordersPage.value?.stats || null);
</script>

<template>
  <div class="rd">
    <n-alert v-if="disabled" type="error" :bordered="false" style="margin-bottom: 16px">
      分销商身份已被停用，暂时无法经营分销站。如有疑问请联系平台客服。
    </n-alert>

    <template v-if="!active">
      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-hero">
        <div class="rd-hero-icon">
          <n-icon size="28"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4Zm0 4.2 4 2v3.6c0 3.2-1.7 6.5-4 7.8-2.3-1.3-4-4.6-4-7.8V8.2l4-2Z"/></svg></n-icon>
        </div>
        <h3 class="rd-hero-title">
          {{ pending ? '申请审核中' : rejected ? '申请未通过' : '开通分销商，销售你的专属商店' }}
        </h3>
        <p class="rd-hero-desc">
          {{
            pending
              ? '平台正在审核你的入驻申请，审核通过后即可绑定域名、配置商品价格。'
              : rejected
                ? profile?.rejectReason || '申请未通过，你可以修改资料后重新提交。'
                : '审核通过后可拥有独立域名、白标站点和专属商品定价能力。'
          }}
        </p>
        <n-space justify="center" style="margin-top: 18px">
          <n-button
            type="primary"
            @click="emit('switch-tab', 'apply')"
          >
            {{ pending ? '查看申请进度' : rejected ? '重新申请' : '立即申请' }}
          </n-button>
        </n-space>
        <div class="rd-benefits">
          <div class="rd-benefit">
            <span class="rd-dot"></span>独立分销域名与白标站点
          </div>
          <div class="rd-benefit">
            <span class="rd-dot"></span>商品级/SKU级自由定价
          </div>
          <div class="rd-benefit">
            <span class="rd-dot"></span>订单利润自动入账，余额可提现
          </div>
        </div>
      </n-card>
    </template>

    <template v-else>
      <div class="rd-store">
        <div>
          <div class="rd-store-label">我的分销站</div>
          <div class="rd-store-domain">
            {{ primaryDomain?.domain || '尚未绑定生效域名' }}
          </div>
        </div>
        <n-space :size="8">
          <n-tag type="success" round size="small">身份已启用</n-tag>
          <n-tag
            :type="profile?.settlementStatus === 'frozen' ? 'error' : 'info'"
            round
            size="small"
          >
            {{ profile?.settlementStatus === 'frozen' ? '结算冻结' : '正常结算' }}
          </n-tag>
        </n-space>
      </div>

      <div class="rd-metrics">
        <div class="rd-metric">
          <div class="rd-metric-label">累计订单</div>
          <div class="rd-metric-value">{{ stats?.total ?? 0 }}</div>
        </div>
        <div class="rd-metric">
          <div class="rd-metric-label">已支付订单</div>
          <div class="rd-metric-value">{{ stats?.paid ?? 0 }}</div>
        </div>
        <div class="rd-metric">
          <div class="rd-metric-label">可用余额</div>
          <div class="rd-metric-value primary">
            ¥{{ formatResellerMoney(finance?.availableAmount) }}
          </div>
        </div>
        <div class="rd-metric">
          <div class="rd-metric-label">累计利润</div>
          <div class="rd-metric-value">
            ¥{{ formatResellerMoney(finance?.totalProfit) }}
          </div>
        </div>
      </div>

      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
        <div class="rd-card-head">
          <div>
            <div class="rd-card-title">开店清单</div>
            <div class="rd-card-desc">
              完成以下步骤，让分销站从可访问变成可运营
            </div>
          </div>
          <n-tag :type="completedSetup === 5 ? 'success' : 'warning'" round size="small">
            {{ completedSetup }}/5 已完成
          </n-tag>
        </div>
        <div class="rd-checklist">
          <div
            v-for="item in setupItems"
            :key="item.key"
            class="rd-check-item"
            :class="{ done: item.done }"
            @click="emit('switch-tab', item.tab)"
          >
            <div class="rd-check-mark">
              {{ item.done ? '✓' : '·' }}
            </div>
            <div class="rd-check-text">
              <div class="rd-check-label">{{ item.label }}</div>
              <div class="rd-check-desc">{{ item.description }}</div>
            </div>
          </div>
        </div>
      </n-card>

      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
        <div class="rd-card-head">
          <div class="rd-card-title">最近订单</div>
          <n-button text type="primary" @click="emit('switch-tab', 'orders')">
            查看全部
          </n-button>
        </div>
        <n-spin :show="ordersLoading">
          <n-empty
            v-if="!orders.length"
            description="还没有分销订单"
            style="padding: 24px 0"
          />
          <div v-else class="rd-order-list">
            <div v-for="order in orders" :key="order.orderId" class="rd-order-row">
              <div class="rd-order-main">
                <div class="rd-order-id">{{ order.orderId }}</div>
                <div class="rd-order-product">
                  {{ order.productName || '-' }}
                  <span v-if="order.skuName || order.categoryName">（{{ order.skuName || order.categoryName }}）</span>
                </div>
              </div>
              <div class="rd-order-amount">
                ¥{{ formatResellerMoney(order.resellerAmount) }}
              </div>
              <div class="rd-order-profit">
                利润 ¥{{ formatResellerMoney(order.profitAmount) }}
              </div>
              <n-tag :type="orderStatusType(order.orderStatus)" size="small">
                {{ orderStatusLabel(order.orderStatus) }}
              </n-tag>
              <div class="rd-order-time">
                {{ formatResellerTime(order.orderCreateTime || order.createTime) }}
              </div>
            </div>
          </div>
        </n-spin>
      </n-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.rd-hero {
  text-align: center;
  padding: 26px 16px;
  border-radius: 12px;
}

.rd-hero-icon {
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

.rd-hero-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.rd-hero-desc {
  color: var(--bomaos-gray-6);
  font-size: 13px;
  line-height: 1.8;
  margin-top: 8px;
}

.rd-benefits {
  display: flex;
  justify-content: center;
  gap: 22px;
  flex-wrap: wrap;
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px dashed var(--bomaos-active-color);
}

.rd-benefit {
  color: var(--bomaos-gray-7);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.rd-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--bomaos-color-primary);
  display: inline-block;
}

.rd-store {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  background: linear-gradient(120deg, rgba(245, 108, 108, 0.08), rgba(245, 108, 108, 0.02));
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 16px;
}

.rd-store-label {
  font-size: 12px;
  color: var(--bomaos-color-primary);
  font-weight: 600;
}

.rd-store-domain {
  font-size: 18px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  margin-top: 4px;
  word-break: break-all;
}

.rd-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.rd-metric {
  background: var(--bomaos-surface-soft);
  border-radius: 10px;
  padding: 14px 16px;
}

.rd-metric-label {
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.rd-metric-value {
  font-size: 22px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  margin-top: 6px;

  &.primary {
    color: var(--bomaos-color-primary);
  }
}

.rd-card {
  border-radius: 12px;
  margin-bottom: 16px;
}

.rd-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.rd-card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.rd-card-desc {
  font-size: 12px;
  color: var(--bomaos-gray-6);
  margin-top: 2px;
}

.rd-checklist {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.rd-check-item {
  display: flex;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--bomaos-active-color);
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;

  &:hover {
    border-color: var(--bomaos-color-primary);
    background: rgba(245, 108, 108, 0.02);
  }

  &.done {
    background: #f6ffed;
    border-color: #b7eb8f;
  }
}

.rd-check-mark {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(245, 108, 108, 0.08);
  color: var(--bomaos-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  flex-shrink: 0;
}

.rd-check-item.done .rd-check-mark {
  background: #52c41a;
  color: #fff;
}

.rd-check-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bomaos-gray-10);
}

.rd-check-desc {
  font-size: 12px;
  color: var(--bomaos-gray-6);
  margin-top: 2px;
}

.rd-order-list {
  display: flex;
  flex-direction: column;
}

.rd-order-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px solid var(--bomaos-active-color);
  flex-wrap: wrap;

  &:last-child {
    border-bottom: none;
  }
}

.rd-order-main {
  flex: 1;
  min-width: 180px;
}

.rd-order-id {
  font-size: 12px;
  color: var(--bomaos-gray-7);
}

.rd-order-product {
  font-size: 13px;
  color: var(--bomaos-gray-10);
  margin-top: 2px;
}

.rd-order-amount {
  font-weight: 600;
  color: var(--bomaos-gray-10);
}

.rd-order-profit {
  font-size: 12px;
  color: #52c41a;
}

.rd-order-time {
  font-size: 12px;
  color: var(--bomaos-gray-5);
}

/* 深色主题下已完成步骤的浅绿底改为柔和半透明 */
html.van-theme-dark .rd-check-item.done {
  background: rgba(82, 196, 26, 0.12);
  border-color: rgba(82, 196, 26, 0.45);
}
</style>
