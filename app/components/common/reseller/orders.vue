<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { NButton, NTag, useMessage } from 'naive-ui';
import {
  getResellerOrderDetail,
  getResellerOrders
} from '~/api/reseller';
import type {
  ResellerLedgerEntry,
  ResellerOrder,
  ResellerOrderStats,
  ResellerProfileSnapshot
} from '~/api/reseller/model';
import {
  formatResellerMoney,
  formatResellerTime,
  orderStatusLabel,
  orderStatusType,
  resellerLedgerStatusMap,
  resellerLedgerTypeMap
} from '~/utils/reseller';

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const message = useMessage();
const active = computed(() => props.snapshot?.profile?.status === 'active');
const loading = ref(false);
const rows = ref<ResellerOrder[]>([]);
const total = ref(0);
const page = ref(1);
const limit = ref(10);
const status = ref<number | undefined>(void 0);
const orderId = ref('');
const stats = ref<ResellerOrderStats | null>(null);
const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref<{ snapshot: ResellerOrder; ledger: ResellerLedgerEntry[] } | null>(null);

const statusOptions = [
  { label: '未支付', value: 0 },
  { label: '已支付', value: 1 },
  { label: '等待发货', value: 2 },
  { label: '已发货', value: 3 },
  { label: '已退款', value: 1000 },
  { label: '部分退款', value: 1001 }
];

const columns = computed(() => [
  {
    title: '订单号',
    key: 'orderId',
    minWidth: 170,
    render: (row: ResellerOrder) =>
      h('div', [
        h('div', { style: 'font-size:12px;color:var(--bomaos-gray-8)' }, row.orderId),
        h('div', { style: 'font-size:12px;color:#999' }, row.domain || '-')
      ])
  },
  {
    title: '商品',
    key: 'productName',
    minWidth: 160,
    render: (row: ResellerOrder) =>
      h('div', [
        h('div', row.productName || '-'),
        (row.skuName || row.categoryName)
          ? h('div', { style: 'font-size:12px;color:#999' }, row.skuName || row.categoryName)
          : null
      ])
  },
  {
    title: '买家',
    key: 'buyerEmail',
    minWidth: 150,
    render: (row: ResellerOrder) =>
      h('div', [
        h('div', row.buyerNickName || '-'),
        h('div', { style: 'font-size:12px;color:#999' }, row.buyerEmail || '-')
      ])
  },
  {
    title: '售价',
    key: 'resellerAmount',
    width: 110,
    align: 'right' as const,
    render: (row: ResellerOrder) => `¥${formatResellerMoney(row.resellerAmount)}`
  },
  {
    title: '利润',
    key: 'profitAmount',
    width: 110,
    align: 'right' as const,
    render: (row: ResellerOrder) =>
      h(
        'span',
        {
          style:
            row.profitEligible === 1
              ? 'color:#52c41a;font-weight:600'
              : 'color:#bbb'
        },
        row.profitEligible === 1
          ? `¥${formatResellerMoney(row.profitAmount)}`
          : '不可结算'
      )
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    align: 'center' as const,
    render: (row: ResellerOrder) =>
      h(
        NTag,
        { size: 'small', type: orderStatusType(row.orderStatus) },
        { default: () => orderStatusLabel(row.orderStatus) }
      )
  },
  {
    title: '下单时间',
    key: 'createTime',
    width: 160,
    render: (row: ResellerOrder) =>
      formatResellerTime(row.orderCreateTime || row.createTime)
  },
  {
    title: '操作',
    key: 'action',
    width: 80,
    align: 'center' as const,
    render: (row: ResellerOrder) =>
      h(
        NButton,
        { text: true, type: 'primary', onClick: () => openDetail(row) },
        { default: () => '详情' }
      )
  }
]);

// 只接受最后一次请求的结果，避免快速搜索/翻页时旧响应覆盖新数据
let loadSeq = 0;

const load = async () => {
  if (!active.value) {
    return;
  }
  const seq = ++loadSeq;
  loading.value = true;
  try {
    const data = await getResellerOrders({
      page: page.value,
      limit: limit.value,
      status: status.value,
      orderId: orderId.value.trim() || void 0
    });
    if (seq !== loadSeq) {
      return;
    }
    rows.value = data.list || [];
    total.value = data.count || 0;
    stats.value = data.stats || null;
  } catch (error: any) {
    if (seq === loadSeq) {
      message.error(error?.message || '订单加载失败');
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false;
    }
  }
};

const search = () => {
  page.value = 1;
  load();
};

const reset = () => {
  status.value = void 0;
  orderId.value = '';
  search();
};

const handlePageChange = (value: number) => {
  page.value = value;
  load();
};

let detailSeq = 0;

const openDetail = async (row: ResellerOrder) => {
  if (!row.orderId) {
    return;
  }
  const seq = ++detailSeq;
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = null;
  try {
    const data = await getResellerOrderDetail(row.orderId);
    if (seq === detailSeq) {
      detail.value = data;
    }
  } catch (error: any) {
    if (seq === detailSeq) {
      message.error(error?.message || '订单详情加载失败');
    }
  } finally {
    if (seq === detailSeq) {
      detailLoading.value = false;
    }
  }
};

const prettyJson = (raw?: string) => {
  if (!raw) {
    return '';
  }
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch (e) {
    return raw;
  }
};

// 首屏订单在 SSR 阶段一并取回（分页/搜索仍走客户端 load）
const { data: initialOrders, pending: initialLoading } = await useAsyncData(
  'reseller-orders',
  async () => {
    if (!active.value) {
      return null;
    }
    try {
      return await getResellerOrders({ page: 1, limit: limit.value });
    } catch (error: any) {
      if (process.client) {
        message.error(error?.message || '订单加载失败');
      }
      return null;
    }
  },
  { default: () => null }
);

if (initialOrders.value) {
  rows.value = initialOrders.value.list || [];
  total.value = initialOrders.value.count || 0;
  stats.value = initialOrders.value.stats || null;
}

const busy = computed(() => loading.value || initialLoading.value);
</script>

<template>
  <div>
    <n-alert v-if="!active" type="warning" :bordered="false" style="margin-bottom: 16px">
      分销商身份启用后才能查看分销订单。
    </n-alert>

    <div class="ro-stats">
      <div class="ro-stat">
        <div class="ro-stat-label">全部订单</div>
        <div class="ro-stat-value">{{ stats?.total ?? 0 }}</div>
      </div>
      <div class="ro-stat">
        <div class="ro-stat-label">已支付订单</div>
        <div class="ro-stat-value">{{ stats?.paid ?? 0 }}</div>
      </div>
      <div class="ro-stat">
        <div class="ro-stat-label">订单利润</div>
        <div class="ro-stat-value primary">
          ¥{{ formatResellerMoney(stats?.profit) }}
        </div>
      </div>
    </div>

      <div class="toolbar">
        <n-select
          v-model:value="status"
          :options="statusOptions"
          style="width: 150px"
          placeholder="全部状态"
          clearable
          @update:value="search"
        />
        <n-input
          v-model:value="orderId"
          placeholder="订单号"
          clearable
          style="max-width: 220px"
          @keyup.enter="search"
        />
        <n-button type="primary" secondary @click="search">搜索</n-button>
        <n-button @click="reset">重置</n-button>
      </div>

      <n-spin :show="busy">
        <n-data-table
          :columns="columns"
          :data="rows"
          :bordered="false"
          :single-line="false"
          :row-key="(row: ResellerOrder) => row.orderId as string"
          :pagination="false"
        />
        <n-empty
          v-if="!busy && !rows.length"
          description="暂无分销订单"
          style="padding: 30px 0"
        />
        <div class="pager">
          <n-pagination
            :page="page"
            :page-size="limit"
            :item-count="total"
            @update:page="handlePageChange"
          />
        </div>
      </n-spin>

    <n-modal
      v-model:show="detailVisible"
      preset="card"
      title="分销订单详情"
      style="max-width: 820px"
      :bordered="false"
    >
      <n-spin :show="detailLoading">
        <template v-if="detail">
          <n-descriptions bordered :column="2" size="small" label-placement="left">
            <n-descriptions-item label="订单号">
              {{ detail.snapshot.orderId }}
            </n-descriptions-item>
            <n-descriptions-item label="订单状态">
              <n-tag :type="orderStatusType(detail.snapshot.orderStatus)" size="small">
                {{ orderStatusLabel(detail.snapshot.orderStatus) }}
              </n-tag>
            </n-descriptions-item>
            <n-descriptions-item label="商品">
              {{ detail.snapshot.productName }}
              <span v-if="detail.snapshot.skuName || detail.snapshot.categoryName">
                （{{ detail.snapshot.skuName || detail.snapshot.categoryName }}）
              </span>
            </n-descriptions-item>
            <n-descriptions-item label="数量">
              {{ detail.snapshot.quantity }}
            </n-descriptions-item>
            <n-descriptions-item label="分销域名">
              {{ detail.snapshot.domain }}
            </n-descriptions-item>
            <n-descriptions-item label="买家">
              {{ detail.snapshot.buyerEmail || '-' }}
            </n-descriptions-item>
            <n-descriptions-item label="平台底价">
              ¥{{ formatResellerMoney(detail.snapshot.baseAmount) }}
            </n-descriptions-item>
            <n-descriptions-item label="分销售价">
              ¥{{ formatResellerMoney(detail.snapshot.resellerAmount) }}
            </n-descriptions-item>
            <n-descriptions-item label="订单利润">
              <span
                :style="{
                  color:
                    detail.snapshot.profitEligible === 1 ? '#52c41a' : '#999'
                }"
              >
                ¥{{ formatResellerMoney(detail.snapshot.profitAmount) }}
              </span>
            </n-descriptions-item>
            <n-descriptions-item label="结算资格">
              {{
                detail.snapshot.profitEligible === 1
                  ? '可结算'
                  : detail.snapshot.profitBlockReason === 'self_dealing_owner'
                    ? '自买订单不可结算'
                    : '不可结算'
              }}
            </n-descriptions-item>
            <n-descriptions-item label="定价来源">
              {{ detail.snapshot.pricingMode || '-' }}
              <span v-if="detail.snapshot.ruleSource">
                （{{ detail.snapshot.ruleSource }}）
              </span>
            </n-descriptions-item>
            <n-descriptions-item label="已退款扣减">
              ¥{{ formatResellerMoney(detail.snapshot.refundDeducted) }}
            </n-descriptions-item>
            <n-descriptions-item label="下单时间" :span="2">
              {{
                formatResellerTime(
                  detail.snapshot.orderCreateTime || detail.snapshot.createTime
                )
              }}
            </n-descriptions-item>
          </n-descriptions>

          <div class="section-title">资金流水</div>
          <n-empty
            v-if="!detail.ledger.length"
            description="暂无关联流水"
            style="padding: 18px 0"
          />
          <div v-else class="ledger-list">
            <div
              v-for="entry in detail.ledger"
              :key="entry.id"
              class="ledger-item"
            >
              <div>
                {{ resellerLedgerTypeMap[entry.type || ''] || entry.type }}
                <n-tag size="tiny" style="margin-left: 8px">
                  {{ resellerLedgerStatusMap[entry.status || ''] || entry.status }}
                </n-tag>
              </div>
              <div
                :style="{
                  color: Number(entry.amount) < 0 ? '#ff4d4f' : '#52c41a',
                  fontWeight: 600
                }"
              >
                ¥{{ formatResellerMoney(entry.amount) }}
              </div>
              <div class="ledger-time">
                {{ formatResellerTime(entry.createTime) }}
              </div>
            </div>
          </div>

          <template v-if="detail.snapshot.pricingSnapshot">
            <div class="section-title">定价快照</div>
            <pre class="json-block">{{ prettyJson(detail.snapshot.pricingSnapshot) }}</pre>
          </template>
        </template>
      </n-spin>
    </n-modal>
  </div>
</template>

<style scoped lang="less">
.rd-card {
  border-radius: 12px;
}

.ro-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.ro-stat {
  background: var(--bomaos-surface-soft);
  border-radius: 10px;
  padding: 14px 16px;
}

.ro-stat-label {
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.ro-stat-value {
  font-size: 22px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  margin-top: 6px;

  &.primary {
    color: var(--bomaos-color-primary);
  }
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  border-left: 3px solid var(--bomaos-color-primary);
  padding-left: 8px;
  margin: 18px 0 12px;
}

.ledger-list {
  border: 1px solid var(--bomaos-active-color);
  border-radius: 10px;
  overflow: hidden;
}

.ledger-item {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 14px;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid var(--bomaos-active-color);
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }
}

.ledger-time {
  color: var(--bomaos-gray-5);
  font-size: 12px;
}

.json-block {
  background: #1f1f1f;
  color: #d9d9d9;
  border-radius: 10px;
  padding: 14px;
  font-size: 12px;
  line-height: 1.7;
  max-height: 240px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
