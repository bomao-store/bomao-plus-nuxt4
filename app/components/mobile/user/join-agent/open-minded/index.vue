<script setup lang="ts">
import {listPayConfigs} from "~/api/settings/pay-config";
import type {PayConfig} from "~/api/settings/pay-config/model";
import {type FormInst, NImage} from "naive-ui";
import {listAgentPackages} from "~/api/marketing/agent-package";
import type {AgentPackage} from "~/api/marketing/agent-package/model";
import {createAgentOrder} from "~/api/income/agent-orders";
import type {AgentOrders} from "~/api/income/agent-orders/model";
import type {PaymentResult} from "~/api/income/orders/model";
import {useMemberStore} from "~/store/useMemberStore";

const memberStore = useMemberStore()
const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();

const agentPackageList = ref<AgentPackage[]>([]);
const agentPackageActiveType = ref<number>(0);
const paymentList = ref<PayConfig[]>([]);
const paymentActiveType = ref<number>(0);
const agentPackage = ref<AgentPackage>({});

//
const formRef = ref<FormInst | null>(null)

/**
 * 订单提交字段
 */
const { form } = useFormData<AgentOrders>({
  agentId: undefined,
  paymentType: '',
  transactionType: 1
})

await useAsyncData("read_agent_package", async () => listAgentPackages()).then((d) => {
  const packages = (d.data.value ?? []) as AgentPackage[];
  agentPackageList.value = packages;
  agentPackage.value = (packages[0] ?? {}) as AgentPackage;
  agentPackageActiveType.value = packages[0]?.agentId as number;
  form.agentId = packages[0]?.agentId as number;
})

/**
 * 获取支付渠道列表
 */
await useAsyncData("read_pay_config", async () => listPayConfigs()).then((d) => {
  paymentList.value = (d.data.value ?? []).filter((config) => {
    // 先判断是否开启会员支付
    if (config.isMember === 1) {
      // 根据设备类型进一步过滤
      if ($isMobile() || $isTablet()) {
        return config.isMobile === 1; // 过滤支持移动端的配置
      } else if ($isDesktop()) {
        return config.isDesktop === 1; // 过滤支持电脑端的配置
      }
    }
    return false; // 如果设备类型不明确，不显示任何配置
  });

  // 有可用支付渠道时默认选中第一个，避免用户未选择就提交
  const defaultPayment = paymentList.value[0];
  if (!form.paymentType && defaultPayment) {
    paymentActiveType.value = defaultPayment.id as number;
    form.paymentType = defaultPayment.driver as string;
  }
})

/**
 * 切换支付方式
 * @param value
 */
const onSwitchAgentPackage = (value: AgentPackage) => {
  agentPackage.value = value;
  agentPackageActiveType.value = value.agentId as number;
  form.agentId = value.agentId;
}

/**
 * 切换支付方式
 * @param value
 */
const onSwitchPayment = (value: PayConfig) => {
  paymentActiveType.value = value.id as number;
  form.paymentType = value.driver as string;
}

const rules = reactive({
  paymentType: {
    required: true,
    trigger: ['blur', 'input'],
    message: '请选择支付方式'
  },
})

/**
 * 提交按钮加载
 */
const submitLoading = ref<boolean>(false);

// 开始前先开启加载
const starLoading = () => {
  submitLoading.value = true;
}

const showSubmitDialog = ref<boolean>(false);
const paymentResult = ref<PaymentResult>({});

/**
 * 提交订单，并且支付
 */
const onSubmit = () => {
  if (submitLoading.value) {
    return;
  }
  submitLoading.value = true;
  formRef.value?.validate((errors) => {
    if (!errors) {
      showLoadingToast({
        duration: 0,
        forbidClick: true,
        message: '正在创建订单...',
      });
      createAgentOrder(form).then((d) => {
        closeToast();
        submitLoading.value = false;
        switch (d.paymentType) {
          case 'balance':
            memberStore.fetchMemberInfo().finally(() => {
              showNotify({ type: 'success', message: '使用金额支付成功！' });
            })
            break;
          default:
            showNotify({ type: 'success', message: '订单创建完成、正在前往支付' });
            setTimeout(() => {
              showSubmitDialog.value = true;
              paymentResult.value = d;
            }, 1000);
            break;
        }
      }).catch((error) => {
        closeToast();
        submitLoading.value = false;
        showNotify({ type: 'warning', message: error.message });
      })
    } else {
      submitLoading.value = false;
    }
  })
}

const showOpenConfirm = ref<boolean>(false);

const onOpenConfirm = () => {
  showOpenConfirm.value = true;
}
</script>

<template>
  <div class="boniu-card" style="padding: 20px">
    <n-form
        ref="formRef"
        :model="form"
        :rules="rules"
        size="large"
    >
      <n-form-item :show-label="false" path="agentId">
        <n-row :gutter="[10, 10]">
          <n-col
              :span="12"
              v-for="agentPackage in agentPackageList"
              :key="agentPackage.agentId"
          >
            <common-check-item
                :checked="agentPackageActiveType == agentPackage.agentId"
                :on-toggle="() => onSwitchAgentPackage(agentPackage)"
            >
              <div
                  class="combo-btn"
                  style="display: flex; align-items: center; flex-direction: column"
              >
                <span class="name">{{ agentPackage.packageName }}</span>
                <div class="item-price mt-1">
                  <div class="top font-price">
                    <small>¥</small>
                    <span>{{ Number(agentPackage.price ?? 0).toFixed(2) }}</span>
                  </div>
                  <div class="bottom mt-1">
                    <del>¥<span>{{ Number(agentPackage.costPrice ?? 0).toFixed(2) }}</span></del>
                  </div>
                </div>
              </div>
            </common-check-item>
          </n-col>
        </n-row>
      </n-form-item>
      <n-alert
          v-if="paymentList.length === 0"
          type="warning"
          :bordered="false"
          style="margin-bottom: 12px"
      >
        暂无可用支付方式，请稍后刷新页面重试。
      </n-alert>
      <n-form-item label="支付方式" path="paymentType">
        <n-row :gutter="[10, 10]">
          <n-col
              :span="24"
              v-for="payment in paymentList"
              :key="payment.id"
          >
            <common-check-item
                :checked="paymentActiveType == payment.id"
                :on-toggle="() => onSwitchPayment(payment)"
            >
              <div
                  class="payment-btn"
                  style="display: flex; align-items: center; justify-content: center"
              >
                <n-image
                    width="20"
                    height="20"
                    object-fit="contain"
                    :src="getNameAndColor(payment?.driver as string).icon"
                    :preview-disabled="true"
                />
                <span style="margin-left: 8px; font-size: 17px">{{ payment.name }}</span>
              </div>
            </common-check-item>
          </n-col>
        </n-row>
      </n-form-item>
      <div>
        <n-button
            icon-placement="left"
            block
            strong
            secondary
            type="primary"
            size="large"
            :loading="submitLoading"
            @click="onOpenConfirm"
        >
          立即开通
        </n-button>
      </div>
    </n-form>
    <mobile-user-join-agent-submit-dialog
        v-model:visible="showSubmitDialog"
        :payment-result="paymentResult"
        :agent-package="agentPackage"
    />
    <mobile-user-join-agent-open-minded-confirm
        v-model:visible="showOpenConfirm"
        :agent-package="agentPackage"
        @done="onSubmit"
    />
  </div>
</template>

<style scoped lang="less">
.combo-btn {
  text-align: center;

  .pay-plugin-price-icon {
    border: 1px solid var(--bomaos-white);
    position: absolute;
    top: -12px;
    right: -2px;
    -webkit-box-sizing: border-box;
    box-sizing: border-box;
    padding: 2px 6px;
    background: var(--bomaos-color-primary);
    border-radius: 8px;
    font-size: 12px;
    color: var(--bomaos-white);
    line-height: 16px;
    z-index: 20;
  }

  .name {
    font-weight: bold;
    font-size: 14px;
    color: #000;
    margin-bottom: 5px;
  }

  &.selected {
    border: 1px solid var(--bomaos-color-primary);
    color: var(--bomaos-color-primary);
    background: rgba(var(--bomaos-color-primary), 0.16);
  }

  .item-price {
    line-height: 1;
    .top {
      font-weight: bold;
      font-size: 24px;
      color: #000;
      margin-bottom: 5px;

      small {
        font-size: 60%;
        margin-right: 4px;
        color: var(--bomaos-text-color);
      }
    }
    .bottom {
      font-size: 14px;
      color: #848484;
    }
  }
}

/* 深色主题下套餐名称、价格改为浅色 */
html.van-theme-dark .combo-btn {
  .name,
  .item-price .top {
    color: var(--bomaos-gray-10);
  }

  .item-price .bottom {
    color: var(--bomaos-text-color-2);
  }
}
</style>