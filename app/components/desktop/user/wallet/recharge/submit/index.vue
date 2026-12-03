<script setup lang="ts">
import {type FormInst, NImage} from "naive-ui";
import type {PayConfig} from "~/api/settings/pay-config/model";
import {listPayConfigs} from "~/api/settings/pay-config";
import type {RechargeParam} from "~/api/income/recharge-record/model";
import {createRechargeRecord} from "~/api/income/recharge-record";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import type {PaymentResult} from "~/api/income/orders/model";
import {messageLoading} from "~/utils/message-loading";

const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();

const setting = useSettingStore().setting as StoreSetting;

const emit = defineEmits<{
  (e: 'done', paymentResult: PaymentResult): void
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
}>();

/* 更新visible */
const updateVisible = (value: boolean) => {
  emit('update:visible', value);
};

const paymentActiveType = ref<number>(0)
const payment = ref<PayConfig>({});
const paymentList = ref<PayConfig[]>([]);

/**
 * 获取支付渠道列表
 */
const excludedDrivers = ["balance"];
await useAsyncData("read_pay_config", async () => {
  try {
    return await listPayConfigs();
  } catch (e) {
    // 加载失败时展示空状态提示，避免把错误泄露到渲染层
    return [];
  }
}).then((d) => {
  paymentList.value = (d.data.value ?? []).filter((config) => {
    const isNotExcluded = !excludedDrivers.includes(config.driver);

    // 判断是否开启金额支付
    if (config.isBalance === 1) {
      // 如果是移动设备或平板，过滤支持移动端的配置
      if ($isMobile() || $isTablet()) {
        return isNotExcluded && config.isMobile === 1;
      }
      // 如果是电脑端设备，过滤支持电脑端的配置
      else if ($isDesktop()) {
        return isNotExcluded && config.isDesktop === 1;
      }
    }
    return false;
  });
})

/**
 * 切换支付方式
 * @param value
 */
const onSwitchPayment = (value: PayConfig) => {
  payment.value = value;
  paymentActiveType.value = value.id as number;
  form.money = payment.value.minLimit ?? 1;
  form.paymentType = value.driver as string;

  // 触发表单校验
  validateForm();
}

//
const formRef = ref<FormInst | null>(null)

// 表单数据
const {form, resetFields} = useFormData<RechargeParam>({
  money: undefined,
  paymentType: ''
});

const rules = reactive({
  money: {
    validator: (_rule: any, value: number | null) => {
      const minLimit = payment.value.minLimit ?? 1;
      const maxLimit = payment.value.maxLimit ?? 10000;

      if (value === null || value === undefined) {
        return new Error('请输入充值金额');
      }

      if (value < minLimit) {
        return new Error(`金额不能小于 ${minLimit} 元`);
      } else if (value > maxLimit) {
        return new Error(`金额不能超过 ${maxLimit} 元`);
      }

      return true; // 校验通过
    },
    required: true,
    trigger: ['blur', 'change'], // 在失焦或值变化时触发
  },
  paymentType: {
    type: 'string',
    required: true,
    trigger: ['input'],
    message: '请选择付款方式'
  }
})

// 在切换支付方式或金额变化时触发校验
const validateForm = () => {
  formRef.value?.validate((errors) => {
    if (errors) {
      // console.log('表单校验失败：', errors);
    }
  });
};

const onBlurMoney = () => {
  const minLimit = payment.value.minLimit ?? 1;
  const maxLimit = payment.value.maxLimit ?? 10000;

  if (form.money === undefined || form.money === null) {
    message.warning('请输入充值金额');
    return;
  }

  if (form.money < minLimit) {
    message.warning(`金额不能小于 ${minLimit} 元`);
    return; // 保留用户的输入，不修改值
  } else if (form.money > maxLimit) {
    message.warning(`金额不能超过 ${maxLimit} 元`);
    return; // 保留用户的输入，不修改值
  }
};

/**
 * 提交按钮加载
 */
const submitLoading = ref<boolean>(false);

// 开始前先开启加载
const starLoading = () => {
  submitLoading.value = true;
}

const onSubmit = () => {
  if (submitLoading.value) {
    return;
  }
  submitLoading.value = true;
  formRef.value?.validate((errors) => {
    if (!errors) {
      const hide = messageLoading('正在创建订单...', 0);
      createRechargeRecord(form).then((d) => {
        hide();
        switch (d.paymentType) {
          default:
            message.success('订单创建完成，请尽快完成付款');
            setTimeout(() => {
              submitLoading.value = false;
              updateVisible(false)
              emit('done', d as PaymentResult)
            }, 1000)
            // openUrl(d.paymentUrl as string);
            break;
        }
      }).catch((error) => {
        hide();
        submitLoading.value = false;
        message.error(error.message)
      })
    } else {
      submitLoading.value = false;
    }
  })
}

watch(() => props.visible, (visible) => {
  if (!visible) {
    resetFields();
  }
})
</script>

<template>
  <!-- 底部弹出 -->
  <n-modal
      :show="visible"
      preset="dialog"
      :showIcon="false"
      :closable="true"
      :mask-closable="true"
      :block-scroll="false"
      style="width: 400px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">充值金额</h3>
    <van-divider />
    <div style="margin: 20px">
      <n-alert v-if="paymentList.length === 0" type="warning" style="margin-bottom: 12px">
        暂无可用的支付方式，请稍后重试。
      </n-alert>
      <n-alert :show-icon="false" type="warning">
        金额:人民币 = 1:1，微信支付可能延迟到账。本弹窗输入的金额单位为元，选择数字货币支付后，跳转支付页面将显示按实时汇率计算的数字货币数量，转账时必须按照该数量进行，否则无法自动到账。金额不可提现或转让，请按需充值。
      </n-alert>
      <n-form
          ref="formRef"
          :label-width="80"
          :model="form"
          :rules="rules"
          size="large"
          style="margin-bottom: 25px; margin-top: 20px"
      >
        <n-form-item label="支付方式" path="paymentType">
          <n-row :gutter="[10, 10]">
            <n-col
                :span="12"
                v-for="payment in paymentList"
                :key="payment.id"
            >
              <a-tooltip placement="top" color="green">
                <template #title>
                  <a-space direction="vertical" :size="3">
                    <span>单笔最高: {{ Number(payment.maxLimit ?? 0).toFixed(2) }}</span>
                    <span>最低充值: {{ Number(payment.minLimit ?? 0).toFixed(2) }}</span>
                  </a-space>
                </template>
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
              </a-tooltip>
            </n-col>
          </n-row>
        </n-form-item>
        <n-form-item label="充值金额" path="money">
          <a-input-number
              v-model:value="form.money"
              prefix="￥"
              size="large"
              style="width: 100%"
              placeholder="请输入要充值的金额"
              @blur="onBlurMoney"
          />
        </n-form-item>
        <n-button
            strong
            secondary
            block
            type="primary"
            size="large"
            :loading="submitLoading"
            @click="starLoading"
            v-debounce="onSubmit"
        >
          立即充值
        </n-button>
      </n-form>
    </div>
  </n-modal>
</template>