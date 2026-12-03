<template>
  <n-modal
      :show="visible"
      preset="dialog"
      :showIcon="false"
      :closable="true"
      :mask-closable="true"
      :block-scroll="false"
      style="width: 350px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
  >
    <template #default>
      <h3 style="margin-left: 20px; margin-top: 18px;">提现积分</h3>
      <van-divider />
      <div style="margin: 20px">
        <n-alert :show-icon="false" type="warning">
          积分满{{ minWithdraw }}才可提现，提现手续费：{{ setting.withdrawRatio ?? 0 }}%，请认真填写收款信息，提交申请后必须联系客服确认收款选项，否则不处理提现请求。
        </n-alert>
        <n-form
            ref="formRef"
            :label-width="80"
            :model="form"
            :rules="rules"
            size="large"
            style="margin-bottom: 25px; margin-top: 20px"
        >
          <n-form-item label="提现积分" path="money">
            <n-input-number
                v-model:value="form.money"
                :min="0.01"
                :max="maxWithdraw"
                :precision="2"
                size="large"
                style="width: 100%"
                placeholder="请输入要提现的积分"
            >
              <template #prefix>积分</template>
            </n-input-number>
          </n-form-item>
          <div style="margin: -8px 0 14px; color: var(--bomaos-text-color); font-size: 12px;">
            手续费 {{ feePreview.toFixed(2) }}，实际到账 {{ actualPreview.toFixed(2) }}
          </div>
          <n-form-item label="选择收款类型" path="withdrawType">
            <n-select
                v-model:value="form.withdrawType"
                :options="options"
                :render-label="renderLabel"
                placeholder="请选择收款类型"
                size="large"
            />
          </n-form-item>
          <n-form-item
              :label="form.withdrawType === 'usdt' ? 'USDT-TRC20 收款地址' : '支付宝账号'"
              :rule="{
                  required: true,
                  message: form.withdrawType === 'usdt' ? '请输入USDT-TRC20 收款地址' : '请输入收款支付宝帐号',
                  trigger: ['input', 'blur']
                }"
              path="account"
          >
            <n-input
                v-model:value="form.account"
                :placeholder="form.withdrawType === 'usdt' ? '请输入USDT-TRC20 收款地址' : '请输入收款支付宝帐号'"
                size="large"
            />
          </n-form-item>
          <n-form-item v-if="form.withdrawType === 'alipay'" label="支付宝姓名" path="username">
            <n-input
                v-model:value="form.username"
                placeholder="请输入收款支付宝姓名"
                size="large"
            />
          </n-form-item>
          <n-button
              strong
              secondary
              block
              type="primary"
              size="large"
              :loading="submitLoading"
              v-debounce="onSubmit"
          >
            立即提现
          </n-button>
        </n-form>
      </div>
    </template>
  </n-modal>
</template>

<script setup lang="ts">
import {computed, ref, type VNodeChild, watch} from "vue";
import {createWithdraw} from "~/api/member/withdraw-record";
import type {CreateWithdrawParam} from "~/api/member/spread/model";
import {type FormInst, NImage, type SelectOption, useMessage} from "naive-ui";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useMemberStore} from "~/store/useMemberStore";
import {storeToRefs} from "pinia";

const memberStore = useMemberStore()
const {info} = storeToRefs(memberStore)

const setting = useSettingStore().setting || ({} as StoreSetting);
const maxWithdraw = computed(() => Number(info.value?.rebateAmount ?? 0));
const minWithdraw = computed(() => Number(setting.minWithdrawAmount ?? 0));
const feePreview = computed(() => {
  const amount = Number(form.money ?? 0);
  return amount * Number(setting.withdrawRatio ?? 0) / 100;
});
const actualPreview = computed(() => Math.max(0, Number(form.money ?? 0) - feePreview.value));
const message = useMessage();
const loading = ref(false);

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
}>();

const emit = defineEmits<{
  (e: 'done'): void;
  (e: 'update:visible', visible: boolean): void;
}>();

/* 更新visible */
const updateVisible = (value: boolean) => {
  emit('update:visible', value);
};

/* 关闭按钮 */
const beforeClose = () => {
  updateVisible(false);
}

const options = ref<SelectOption[]>([
  {
    label: 'USDT-TRC20',
    value: 'usdt'
  },
  {
    label: '支付宝',
    value: 'alipay'
  },
]);

const renderLabel = (option: SelectOption): VNodeChild => {
  if (option.type === 'group') return option.label + '(Cool!)'
  return [
    h('div', { style: 'display: flex; align-items: center' }, [
          h(
              NImage,
              {
                width: '20px',
                height: '20px',
                fit: "cover",
                previewDisabled: true,
                src: '/assets/images/payment/' + option.value + '.svg'
              }
          ),
          h('div', { style: 'margin-left: 7px;'}, option.label as string)
        ]
    )
  ]
}

//
const formRef = ref<FormInst | null>(null)

const {form, resetFields} = useFormData<CreateWithdrawParam>({
  withdrawType: 'usdt',
  account: '',
  username: '',
  money: undefined
});

const rules = reactive({
  withdrawType: {
    type: 'string',
    required: true,
    trigger: ['blur', 'change'],
    message: '请选择收款类型'
  },
  username: {
    type: 'string',
    required: false,
    trigger: ['blur', 'change'],
    validator: (_rule: unknown, value: string) => {
      if (form.withdrawType === 'alipay' && !String(value ?? '').trim()) {
        return new Error('请输入收款支付宝姓名');
      }
      return true;
    }
  },
  money: {
    type: 'number',
    required: true,
    trigger: ['blur', 'change'],
    message: '请输入提现积分',
    validator: (_rule: unknown, value: number) => {
      const amount = Number(value);
      if (!Number.isFinite(amount) || amount <= 0) {
        return new Error('提现积分必须大于0');
      }
      if (amount < minWithdraw.value) {
        return new Error(`提现积分不能低于${minWithdraw.value}`);
      }
      if (amount > maxWithdraw.value) {
        return new Error('提现积分不能超过可用积分');
      }
      return true;
    }
  }
})

/**
 * 提交按钮加载
 */
const submitLoading = ref<boolean>(false);

const onSubmit = () => {
  if (submitLoading.value) return;
  submitLoading.value = true;
  formRef.value?.validate((errors) => {
    if (!errors) {
      createWithdraw(form).then((res) => {
        memberStore.fetchMemberInfo().finally(() => {
          submitLoading.value = false;
          message.success(res as string);
          updateVisible(false);
          emit('done');
        })
      }).catch((error) => {
        submitLoading.value = false;
        message.warning(error.message);
      })
    } else {
      submitLoading.value = false;
    }
  })
};

/* 监听 重置数据 */
watch(() => props.visible, (visible) => {
  if (visible) {
    resetFields();
    memberStore.fetchMemberInfo().finally(() => {
      if (maxWithdraw.value > 0) {
        form.money = maxWithdraw.value;
      }
    });
  }
})
</script>

<style scoped lang="less">

</style>