<script setup lang="ts">
import { computed, h, reactive, ref } from 'vue';
import { NTag, useMessage } from 'naive-ui';
import {
  applyResellerWithdraw,
  getResellerFinance,
  getResellerLedger,
  getResellerWithdraws
} from '~/api/reseller';
import type {
  ResellerFinanceSummary,
  ResellerLedgerEntry,
  ResellerProfileSnapshot,
  ResellerWithdrawRequest
} from '~/api/reseller/model';
import {
  formatResellerMoney,
  formatResellerTime,
  resellerLedgerStatusMap,
  resellerLedgerTypeMap,
  resellerWithdrawStatusMap
} from '~/utils/reseller';

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const emit = defineEmits<{
  (e: 'refresh'): void;
}>();

const message = useMessage();
const active = computed(() => props.snapshot?.profile?.status === 'active');
const settlementFrozen = computed(
  () => props.snapshot?.profile?.settlementStatus === 'frozen'
);
const loading = ref(false);
const finance = ref<ResellerFinanceSummary | null>(null);
const ledger = ref<ResellerLedgerEntry[]>([]);
const ledgerTotal = ref(0);
const ledgerPage = ref(1);
const ledgerLimit = ref(8);
const withdraws = ref<ResellerWithdrawRequest[]>([]);
const withdrawTotal = ref(0);
const withdrawPage = ref(1);
const withdrawLimit = ref(8);
const submitting = ref(false);

const form = reactive({
  amount: null as number | null,
  channel: 'alipay',
  account: ''
});

const channelOptions = [
  { label: '支付宝', value: 'alipay' },
  { label: 'USDT', value: 'usdt' },
  { label: '银行卡', value: 'bank' }
];

const ledgerColumns = computed(() => [
  {
    title: '类型',
    key: 'type',
    width: 110,
    render: (row: ResellerLedgerEntry) =>
      resellerLedgerTypeMap[row.type || ''] || row.type
  },
  {
    title: '金额',
    key: 'amount',
    width: 110,
    align: 'right' as const,
    render: (row: ResellerLedgerEntry) =>
      h(
        'span',
        {
          style: {
            color: Number(row.amount) < 0 ? '#ff4d4f' : '#52c41a',
            fontWeight: 600
          }
        },
        `¥${formatResellerMoney(row.amount)}`
      )
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    align: 'center' as const,
    render: (row: ResellerLedgerEntry) =>
      h(
        NTag,
        { size: 'small' },
        {
          default: () =>
            resellerLedgerStatusMap[row.status || ''] || row.status || '-'
        }
      )
  },
  {
    title: '订单号',
    key: 'orderId',
    minWidth: 160,
    render: (row: ResellerLedgerEntry) => row.orderId || '-'
  },
  {
    title: '时间',
    key: 'createTime',
    width: 160,
    render: (row: ResellerLedgerEntry) => formatResellerTime(row.createTime)
  }
]);

const withdrawColumns = computed(() => [
  {
    title: '金额',
    key: 'amount',
    width: 110,
    align: 'right' as const,
    render: (row: ResellerWithdrawRequest) =>
      `¥${formatResellerMoney(row.amount)}`
  },
  {
    title: '方式',
    key: 'channel',
    width: 90,
    render: (row: ResellerWithdrawRequest) =>
      channelOptions.find((item) => item.value === row.channel)?.label ||
      row.channel
  },
  {
    title: '收款账户',
    key: 'account',
    minWidth: 170
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    align: 'center' as const,
    render: (row: ResellerWithdrawRequest) =>
      h(
        NTag,
        {
          size: 'small',
          type: resellerWithdrawStatusMap[row.status || '']?.type || 'default'
        },
        {
          default: () =>
            resellerWithdrawStatusMap[row.status || '']?.label || row.status
        }
      )
  },
  {
    title: '申请时间',
    key: 'createTime',
    width: 160,
    render: (row: ResellerWithdrawRequest) =>
      formatResellerTime(row.createTime)
  }
]);

const withdrawEnabled = computed(
  () =>
    active.value &&
    !settlementFrozen.value &&
    (finance.value?.withdrawEnabled ??
      Number(finance.value?.availableAmount || 0) > 0)
);

// 各请求独立编号，避免快速翻页时旧响应覆盖新数据
let financeSeq = 0;
let ledgerSeq = 0;
let withdrawSeq = 0;

const loadFinance = async () => {
  if (!active.value) {
    return;
  }
  const seq = ++financeSeq;
  loading.value = true;
  try {
    const data = await getResellerFinance();
    if (seq === financeSeq) {
      finance.value = data.finance;
    }
  } catch (error: any) {
    if (seq === financeSeq) {
      message.error(error?.message || '财务数据加载失败');
    }
  } finally {
    if (seq === financeSeq) {
      loading.value = false;
    }
  }
};

const loadLedger = async () => {
  const seq = ++ledgerSeq;
  try {
    const data = await getResellerLedger({
      page: ledgerPage.value,
      limit: ledgerLimit.value
    });
    if (seq !== ledgerSeq) {
      return;
    }
    ledger.value = data.list || [];
    ledgerTotal.value = data.count || 0;
  } catch (error: any) {
    if (seq === ledgerSeq) {
      message.error(error?.message || '流水加载失败');
    }
  }
};

const loadWithdraws = async () => {
  const seq = ++withdrawSeq;
  try {
    const data = await getResellerWithdraws({
      page: withdrawPage.value,
      limit: withdrawLimit.value
    });
    if (seq !== withdrawSeq) {
      return;
    }
    withdraws.value = data.list || [];
    withdrawTotal.value = data.count || 0;
  } catch (error: any) {
    if (seq === withdrawSeq) {
      message.error(error?.message || '提现记录加载失败');
    }
  }
};

const submit = async () => {
  if (!withdrawEnabled.value) {
    return;
  }
  const amount = Number(form.amount || 0);
  if (!amount || amount <= 0) {
    message.warning('请输入提现金额');
    return;
  }
  if (amount > Number(finance.value?.availableAmount || 0)) {
    message.warning('提现金额超过可用余额');
    return;
  }
  if (!form.account.trim()) {
    message.warning('请输入收款账户');
    return;
  }
  submitting.value = true;
  try {
    await applyResellerWithdraw({
      amount,
      channel: form.channel,
      account: form.account.trim()
    });
    message.success('提现申请已提交');
    form.amount = null;
    form.account = '';
    await Promise.all([loadFinance(), loadWithdraws(), loadLedger()]);
    emit('refresh');
  } catch (error: any) {
    message.error(error?.message || '提现申请失败');
  } finally {
    submitting.value = false;
  }
};

const fillAll = () => {
  form.amount = Number(finance.value?.availableAmount || 0);
};

// 财务概览、流水与提现记录在 SSR 阶段并行取回
const [financeFetch, ledgerFetch, withdrawFetch] = await Promise.all([
  useAsyncData(
    'reseller-finance-summary',
    async (): Promise<ResellerFinanceSummary | null> => {
      if (!active.value) {
        return null;
      }
      try {
        const data = await getResellerFinance();
        return data.finance;
      } catch (error: any) {
        if (process.client) {
          message.error(error?.message || '财务数据加载失败');
        }
        return null;
      }
    },
    { default: () => null }
  ),
  useAsyncData(
    'reseller-ledger',
    async () => {
      if (!active.value) {
        return null;
      }
      try {
        return await getResellerLedger({
          page: ledgerPage.value,
          limit: ledgerLimit.value
        });
      } catch (error: any) {
        if (process.client) {
          message.error(error?.message || '流水加载失败');
        }
        return null;
      }
    },
    { default: () => null }
  ),
  useAsyncData(
    'reseller-withdraws',
    async () => {
      if (!active.value) {
        return null;
      }
      try {
        return await getResellerWithdraws({
          page: withdrawPage.value,
          limit: withdrawLimit.value
        });
      } catch (error: any) {
        if (process.client) {
          message.error(error?.message || '提现记录加载失败');
        }
        return null;
      }
    },
    { default: () => null }
  )
]);

if (financeFetch.data.value) {
  finance.value = financeFetch.data.value;
}
if (ledgerFetch.data.value) {
  ledger.value = ledgerFetch.data.value.list || [];
  ledgerTotal.value = ledgerFetch.data.value.count || 0;
}
if (withdrawFetch.data.value) {
  withdraws.value = withdrawFetch.data.value.list || [];
  withdrawTotal.value = withdrawFetch.data.value.count || 0;
}

const busy = computed(
  () =>
    loading.value ||
    financeFetch.pending.value ||
    ledgerFetch.pending.value ||
    withdrawFetch.pending.value
);
</script>

<template>
  <div>
    <n-alert v-if="!active" type="warning" :bordered="false" style="margin-bottom: 16px">
      分销商身份启用后才能查看财务与申请提现。
    </n-alert>
    <n-alert
      v-if="active && settlementFrozen"
      type="error"
      :bordered="false"
      style="margin-bottom: 16px"
    >
      你的分销结算已冻结，暂不能申请提现。如有疑问请联系平台。
    </n-alert>

    <n-spin :show="busy">
      <div class="rf-metrics">
        <div class="rf-metric">
          <div class="rf-metric-label">可用余额</div>
          <div class="rf-metric-value primary">
            ¥{{ formatResellerMoney(finance?.availableAmount) }}
          </div>
        </div>
        <div class="rf-metric">
          <div class="rf-metric-label">提现锁定</div>
          <div class="rf-metric-value">
            ¥{{ formatResellerMoney(finance?.lockedAmount) }}
          </div>
        </div>
        <div class="rf-metric">
          <div class="rf-metric-label">累计利润</div>
          <div class="rf-metric-value">
            ¥{{ formatResellerMoney(finance?.totalProfit) }}
          </div>
        </div>
        <div class="rf-metric">
          <div class="rf-metric-label">累计提现</div>
          <div class="rf-metric-value">
            ¥{{ formatResellerMoney(finance?.totalWithdrawn) }}
          </div>
        </div>
      </div>
    </n-spin>

    <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
      <div class="rd-card-title">申请提现</div>
      <div class="rf-withdraw-form">
        <n-form-item label="提现金额">
          <n-input-number
            v-model:value="form.amount"
            :min="0.01"
            :precision="2"
            :disabled="!withdrawEnabled"
            placeholder="请输入金额"
            style="width: 180px"
          >
            <template #prefix>¥</template>
          </n-input-number>
          <n-button text type="primary" style="margin-left: 8px" :disabled="!withdrawEnabled" @click="fillAll">
            全部提现
          </n-button>
        </n-form-item>
        <n-form-item label="提现方式">
          <n-select
            v-model:value="form.channel"
            :options="channelOptions"
            :disabled="!withdrawEnabled"
            style="width: 160px"
          />
        </n-form-item>
        <n-form-item label="收款账户">
          <n-input
            v-model:value="form.account"
            :disabled="!withdrawEnabled"
            placeholder="支付宝账户 / USDT 地址 / 银行卡号"
            style="max-width: 320px"
          />
        </n-form-item>
        <n-button
          type="primary"
          :disabled="!withdrawEnabled"
          :loading="submitting"
          @click="submit"
        >
          提交提现申请
        </n-button>
      </div>
      <div class="rf-tip">
        可提现余额：¥{{ formatResellerMoney(finance?.availableAmount) }}，提现申请提交后由平台审核打款。
      </div>
    </n-card>

    <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
      <div class="rd-card-head">
        <div class="rd-card-title">资金流水</div>
      </div>
      <n-data-table
        :columns="ledgerColumns"
        :data="ledger"
        :bordered="false"
        :single-line="false"
        :row-key="(row: ResellerLedgerEntry) => row.id ?? 0"
        :pagination="false"
      />
      <n-empty v-if="!ledger.length" description="暂无资金流水" style="padding: 24px 0" />
      <div class="pager">
        <n-pagination
          v-model:page="ledgerPage"
          :page-size="ledgerLimit"
          :item-count="ledgerTotal"
          @update:page="loadLedger"
        />
      </div>
    </n-card>

    <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
      <div class="rd-card-head">
        <div class="rd-card-title">提现记录</div>
      </div>
      <n-data-table
        :columns="withdrawColumns"
        :data="withdraws"
        :bordered="false"
        :single-line="false"
        :row-key="(row: ResellerWithdrawRequest) => row.id ?? 0"
        :pagination="false"
      />
      <n-empty v-if="!withdraws.length" description="暂无提现记录" style="padding: 24px 0" />
      <div class="pager">
        <n-pagination
          v-model:page="withdrawPage"
          :page-size="withdrawLimit"
          :item-count="withdrawTotal"
          @update:page="loadWithdraws"
        />
      </div>
    </n-card>
  </div>
</template>

<style scoped lang="less">
.rd-card {
  border-radius: 12px;
  margin-bottom: 16px;
}

.rd-card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  margin-bottom: 14px;
}

.rd-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.rf-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.rf-metric {
  background: var(--bomaos-surface-soft);
  border-radius: 10px;
  padding: 14px 16px;
}

.rf-metric-label {
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.rf-metric-value {
  font-size: 22px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  margin-top: 6px;

  &.primary {
    color: var(--bomaos-color-primary);
  }
}

.rf-withdraw-form {
  display: flex;
  align-items: flex-end;
  gap: 18px;
  flex-wrap: wrap;
}

.rf-tip {
  color: var(--bomaos-gray-5);
  font-size: 12px;
  margin-top: 8px;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
</style>
