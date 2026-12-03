<template>
  <van-popup
      :show="visible"
      closeable
      position="bottom"
      :style="{ height: 'auto' }"
      :before-close="beforeClose"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">划转积分到金额</h3>
    <van-divider />
    <div style="margin: 20px">
      <n-alert :show-icon="false" type="warning">
        积分:金额=1:1，可将任意数量的积分划转为金额，提交划转请求后自动完成。
      </n-alert>
      <n-form
          ref="formRef"
          :label-width="80"
          :model="form"
          :rules="rules"
          size="large"
          style="margin-bottom: 25px; margin-top: 20px"
      >
        <n-form-item label="划转积分" path="money">
          <n-input-number
              v-model:value="form.money"
              :min="0.01"
              :max="maxTransfer"
              :precision="2"
              size="large"
              style="width: 100%"
              placeholder="请输入要划转的积分"
          >
            <template #prefix>
              积分
            </template>
          </n-input-number>
        </n-form-item>
        <van-button
            block
            type="primary"
            loading-text="正在划转中..."
            :loading="submitLoading"
            v-debounce="onSubmit"
        >
          确定划转
        </van-button>
      </n-form>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import {computed, ref, watch} from "vue";
import {showNotify} from "vant";
import {transferMoney} from "@/api/member/spread";
import type {TransferMoneyParam} from "@/api/member/spread/model";
import {storeToRefs} from "pinia";
import type {FormInst} from "naive-ui";
import {useMemberStore} from "~/store/useMemberStore";

const memberStore = useMemberStore()
const {info} = storeToRefs(memberStore)
const maxTransfer = computed(() => Number(info.value?.rebateAmount ?? 0))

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

//
const formRef = ref<FormInst | null>(null)

// 表单数据
const {form, resetFields} = useFormData<TransferMoneyParam>({
  money: undefined
});

const rules = reactive({
  money: {
    type: 'number',
    required: true,
    trigger: ['blur', 'change'],
    message: '请输入要划转的积分',
    validator: (_rule: unknown, value: number) => {
      const amount = Number(value);
      if (!Number.isFinite(amount) || amount <= 0) {
        return new Error('划转积分必须大于0');
      }
      if (amount > maxTransfer.value) {
        return new Error('划转积分不能超过可用积分');
      }
      return true;
    }
  }
})

/**
 * 提交按钮加载
 */
const submitLoading = ref<boolean>(false);

/* 提交需要划转的金额 */
const onSubmit = () => {
  if (submitLoading.value) return;
  submitLoading.value = true;
  formRef.value?.validate((errors) => {
    if (!errors) {
      transferMoney(form).then((res) => {
        memberStore.fetchMemberInfo().finally(() => {
          submitLoading.value = false;
          showNotify({ type: 'success', message: res });
          updateVisible(false);
          emit('done');
        })
      }).catch((error) => {
        submitLoading.value = false;
        showNotify({ type: 'warning', message: error.message });
      })
    } else {
      submitLoading.value = false;
    }
  })
}

/* 监听 重置数据 */
watch(() => props.visible, (visible) => {
  if (visible) {
    form.money = undefined;
  }
})
</script>

<style scoped lang="less">

</style>