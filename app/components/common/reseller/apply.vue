<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMessage } from 'naive-ui';
import { applyReseller } from '~/api/reseller';
import type { ResellerProfileSnapshot } from '~/api/reseller/model';
import { formatResellerTime } from '~/utils/reseller';

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const emit = defineEmits<{
  (e: 'refresh'): void;
}>();

const message = useMessage();
const reason = ref('');
const submitting = ref(false);

const profile = computed(() => props.snapshot?.profile);
const status = computed(() => profile.value?.status || '');
const active = computed(() => status.value === 'active');
const pending = computed(() => status.value === 'pending_review');
const rejected = computed(() => status.value === 'rejected');
const disabled = computed(() => status.value === 'disabled');
const canApply = computed(
  () => !!props.snapshot?.enabled && !!props.snapshot?.canApply && !pending.value && !active.value && !disabled.value
);

const stateKey = computed(() => {
  if (active.value) return 'active';
  if (pending.value) return 'pending';
  if (rejected.value) return 'rejected';
  if (disabled.value) return 'disabled';
  return 'none';
});

const hero = computed(() => {
  switch (stateKey.value) {
    case 'active':
      return {
        title: '分销商身份已开通',
        desc: '现在可以绑定域名、装修站点并配置商品价格。'
      };
    case 'pending':
      return {
        title: '入驻申请审核中',
        desc: '平台会尽快处理你的申请，审核通过后即可开始经营分销站。'
      };
    case 'rejected':
      return {
        title: '入驻申请未通过',
        desc: '你可以根据审核意见调整申请理由后重新提交。'
      };
    case 'disabled':
      return {
        title: '分销商身份已停用',
        desc: '暂时无法经营分销站，如有疑问请联系平台客服。'
      };
    default:
      return {
        title: '申请成为分销商',
        desc: '提交申请并通过审核后，即可拥有独立域名、白标站点与专属定价能力。'
      };
  }
});

const steps = computed(() => {
  const submitted = !!profile.value;
  return [
    {
      label: '提交申请',
      state: submitted ? 'done' : 'current'
    },
    {
      label: rejected.value ? '审核未通过' : '平台审核',
      state: active.value
        ? 'done'
        : pending.value
          ? 'current'
          : rejected.value
            ? 'failed'
            : 'pending'
    },
    {
      label: '开通分销站',
      state: active.value ? 'done' : 'pending'
    }
  ];
});

const benefits = [
  {
    title: '独立域名与白标站点',
    desc: '展示你自己的品牌形象'
  },
  {
    title: '商品与规格自由定价',
    desc: '赚取平台价与售价之间的差额'
  },
  {
    title: '订单利润自动入账',
    desc: '利润自动结算，支持余额提现'
  },
  {
    title: '统一后台管理',
    desc: '订单、流水与结算一站查看'
  }
];

const submit = async () => {
  if (!canApply.value) {
    return;
  }
  submitting.value = true;
  try {
    await applyReseller(reason.value);
    message.success('申请已提交，请等待平台审核');
    reason.value = '';
    emit('refresh');
  } catch (error: any) {
    message.error(error?.message || '申请提交失败');
  } finally {
    submitting.value = false;
  }
};

const stepClass = (state: string) => {
  if (state === 'done') return 'done';
  if (state === 'current') return 'current';
  if (state === 'failed') return 'failed';
  return 'pending';
};
</script>

<template>
  <div class="ra">
    <!-- 状态概览 -->
    <n-card :bordered="false" class="ra-hero">
      <div class="ra-hero-head">
        <div class="ra-hero-icon">
          <n-icon size="26">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4Zm0 4.2 4 2v3.6c0 3.2-1.7 6.5-4 7.8-2.3-1.3-4-4.6-4-7.8V8.2l4-2Z"
              />
            </svg>
          </n-icon>
        </div>
        <div class="ra-hero-text">
          <div class="ra-hero-title">{{ hero.title }}</div>
          <p class="ra-hero-desc">{{ hero.desc }}</p>
        </div>
        <span v-if="profile?.reviewedAt" class="ra-hero-meta">
          审核时间：{{ formatResellerTime(profile.reviewedAt) }}
        </span>
      </div>

      <div class="ra-steps">
        <template v-for="(step, index) in steps" :key="index">
          <div class="ra-step" :class="stepClass(step.state)">
            <div class="ra-step-node">
              {{ step.state === 'done' ? '✓' : step.state === 'failed' ? '×' : index + 1 }}
            </div>
            <div class="ra-step-label">{{ step.label }}</div>
          </div>
          <div
            v-if="index < steps.length - 1"
            class="ra-step-line"
            :class="{ done: step.state === 'done' }"
          ></div>
        </template>
      </div>
    </n-card>

    <!-- 分销商权益：仅在可提交申请时展示 -->
    <div v-if="canApply" class="ra-benefits">
      <div v-for="(item, index) in benefits" :key="index" class="ra-benefit">
        <span class="ra-check">✓</span>
        <div class="ra-benefit-text">
          <div class="ra-benefit-title">{{ item.title }}</div>
          <div class="ra-benefit-desc">{{ item.desc }}</div>
        </div>
      </div>
    </div>

    <n-alert
      v-if="rejected && profile?.rejectReason"
      type="error"
      :bordered="false"
      title="审核未通过"
      style="margin-bottom: 16px; border-radius: 10px"
    >
      {{ profile.rejectReason }}
    </n-alert>

    <!-- 申请 / 状态详情 -->
    <n-card :bordered="false" class="ra-card">
      <template v-if="active">
        <div class="ra-state">
          <div class="ra-state-icon success">✓</div>
          <div class="ra-state-title">分销商身份已开通</div>
          <p class="ra-state-desc">
            现在可以绑定域名、装修站点并配置商品价格。
          </p>
        </div>
      </template>

      <template v-else-if="pending">
        <div class="ra-state">
          <div class="ra-state-icon pending">⋯</div>
          <div class="ra-state-title">申请审核中</div>
          <p class="ra-state-desc">
            平台会尽快处理你的申请，审核通过后即可开始经营。
          </p>
        </div>
        <div v-if="profile?.applyReason" class="ra-reason">
          <div class="ra-reason-label">申请理由</div>
          <div class="ra-reason-text">{{ profile.applyReason }}</div>
        </div>
      </template>

      <template v-else-if="disabled">
        <div class="ra-state">
          <div class="ra-state-icon failed">!</div>
          <div class="ra-state-title">分销商身份已停用</div>
          <p class="ra-state-desc">
            你的分销商身份已被停用，暂不能提交新的申请。如有疑问请联系平台客服。
          </p>
        </div>
      </template>

      <template v-else-if="canApply">
        <div class="ra-card-head">
          <div>
            <div class="ra-card-title">
              {{ rejected ? '重新提交申请' : '申请成为分销商' }}
            </div>
            <div class="ra-card-sub">请填写申请理由，便于平台了解你的经营计划</div>
          </div>
          <n-tag v-if="rejected" type="error" round size="small">已驳回</n-tag>
        </div>
        <n-input
          v-model:value="reason"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-count
          placeholder="例如：我有稳定的客户渠道，希望开设独立分销站销售平台商品。"
          :disabled="submitting"
        />
        <div class="ra-actions">
          <span class="ra-actions-tip">提交后将进入平台审核</span>
          <n-button
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="submit"
          >
            提交申请
          </n-button>
        </div>
      </template>

      <template v-else>
        <n-empty description="当前暂不能提交分销商申请" />
      </template>
    </n-card>
  </div>
</template>

<style scoped lang="less">
.ra {
  --ra-soft: rgba(245, 108, 108, 0.08);
  --ra-soft-strong: rgba(245, 108, 108, 0.12);
}

/* 状态概览 */
.ra-hero {
  border-radius: 12px;
  margin-bottom: 16px;
  background: linear-gradient(
    120deg,
    rgba(245, 108, 108, 0.07),
    rgba(245, 108, 108, 0.015)
  );
}

.ra-hero-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.ra-hero-icon {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 16px;
  background: var(--ra-soft);
  color: var(--bomaos-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ra-hero-text {
  flex: 1;
  min-width: 0;
}

.ra-hero-title {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--bomaos-gray-10);
}

.ra-hero-desc {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--bomaos-gray-6);
}

.ra-hero-meta {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

/* 步骤条 */
.ra-steps {
  display: flex;
  align-items: flex-start;
  margin-top: 24px;
}

.ra-step {
  width: 104px;
  flex-shrink: 0;
  text-align: center;
}

.ra-step-node {
  width: 34px;
  height: 34px;
  margin: 0 auto;
  border-radius: 50%;
  background: var(--bomaos-gray-2);
  border: 1px solid transparent;
  color: var(--bomaos-gray-6);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  transition: background-color 0.25s ease, color 0.25s ease, box-shadow 0.25s ease;
}

.ra-step-label {
  margin-top: 10px;
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.ra-step.done .ra-step-node {
  background: var(--bomaos-color-primary);
  color: #fff;
  box-shadow: 0 0 0 4px var(--ra-soft);
}

.ra-step.done .ra-step-label {
  color: var(--bomaos-gray-8);
  font-weight: 500;
}

.ra-step.current .ra-step-node {
  background: var(--ra-soft-strong);
  border-color: var(--bomaos-color-primary-border);
  color: var(--bomaos-color-primary);
  box-shadow: 0 0 0 4px var(--ra-soft);
}

.ra-step.current .ra-step-label {
  color: var(--bomaos-color-primary);
  font-weight: 600;
}

.ra-step.failed .ra-step-node {
  background: #fff2f0;
  border-color: #ffccc7;
  color: #ff4d4f;
}

.ra-step.failed .ra-step-label {
  color: #ff4d4f;
}

.ra-step-line {
  flex: 1;
  height: 2px;
  margin-top: 17px;
  border-radius: 1px;
  background: var(--bomaos-gray-3);
  transition: background 0.25s ease;

  &.done {
    background: linear-gradient(
      90deg,
      var(--bomaos-color-primary),
      rgba(245, 108, 108, 0.35)
    );
  }
}

/* 分销商权益 */
.ra-benefits {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.ra-benefit {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--bomaos-gray-1);
}

.ra-check {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--ra-soft-strong);
  color: var(--bomaos-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
}

.ra-benefit-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--bomaos-gray-8);
}

.ra-benefit-desc {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--bomaos-gray-6);
}

/* 申请 / 状态卡片 */
.ra-card {
  border-radius: 12px;
  border: var(--bomaos-border-color);
}

.ra-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.ra-card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.ra-card-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.ra-state {
  text-align: center;
  padding: 32px 12px 28px;
}

.ra-state-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 14px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 700;

  &.success {
    background: #f6ffed;
    color: #52c41a;
  }

  &.pending {
    background: #fffbe6;
    color: #faad14;
  }

  &.failed {
    background: #fff2f0;
    color: #ff4d4f;
  }
}

.ra-state-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.ra-state-desc {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--bomaos-gray-6);
}

.ra-reason {
  max-width: 560px;
  margin: 0 auto;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--bomaos-gray-1);
  text-align: left;
}

.ra-reason-label {
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.ra-reason-text {
  font-size: 13px;
  line-height: 1.7;
  color: var(--bomaos-gray-8);
  white-space: pre-wrap;
  word-break: break-word;
}

/* 申请操作 */
.ra-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 16px;
}

.ra-actions-tip {
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

@media (max-width: 768px) {
  .ra-hero-head {
    flex-wrap: wrap;
  }

  .ra-hero-meta {
    width: 100%;
  }

  .ra-benefits {
    grid-template-columns: 1fr;
  }

  .ra-step {
    width: 80px;
  }

  .ra-step-node {
    width: 30px;
    height: 30px;
    font-size: 12px;
  }

  .ra-step-line {
    margin-top: 15px;
  }
}

/* 深色主题下的状态色块 */
html.van-theme-dark .ra {
  --ra-soft: rgba(245, 108, 108, 0.18);
  --ra-soft-strong: rgba(245, 108, 108, 0.28);
}

html.van-theme-dark .ra-step.failed .ra-step-node {
  background: rgba(255, 77, 79, 0.12);
  border-color: rgba(255, 77, 79, 0.4);
  color: #ff7875;
}

html.van-theme-dark .ra-step.failed .ra-step-label {
  color: #ff7875;
}

html.van-theme-dark .ra-state-icon.success {
  background: rgba(82, 196, 26, 0.12);
  color: #73d13d;
}

html.van-theme-dark .ra-state-icon.pending {
  background: rgba(250, 173, 20, 0.12);
  color: #ffc53d;
}

html.van-theme-dark .ra-state-icon.failed {
  background: rgba(255, 77, 79, 0.12);
  color: #ff7875;
}
</style>
