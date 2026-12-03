<script setup lang="ts">
import {type FormInst} from "naive-ui";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {messageLoading} from "~/utils/message-loading";
import {getCaptcha} from "~/api/system/main";
import type {VoucherParam} from "~/api/marketing/voucher/model";
import {updateExchange} from "~/api/marketing/voucher";
import {useMemberStore} from "~/store/useMemberStore";

const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
const memberStore = useMemberStore()

const setting = useSettingStore().setting as StoreSetting;

const emit = defineEmits<{
  (e: 'done'): void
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

//
const formRef = ref<FormInst | null>(null)

// 表单数据
const {form, resetFields} = useFormData<VoucherParam>({
  exchangeCode: '',
  code: undefined
});

const rules = reactive({
  exchangeCode: {
    type: 'string',
    required: true,
    trigger: ['blur', 'change'],
    message: '请输入卡密信息'
  },
  code: {
    type: 'number',
    required: true,
    trigger: ['blur', 'change'],
    message: '请输入验证码'
  }
})

// 验证码 base64 数据
const captcha = ref('');

/* 获取图形验证码 */
const changeCaptcha = () => {
  // 这里演示的验证码是后端返回base64格式的形式, 如果后端地址直接是图片请参考忘记密码页面
  getCaptcha()
      .then((data) => {
        captcha.value = data?.base64 || '';
        form.code = undefined;
      })
      .catch((e: any) => {
        message.error(e?.message || '验证码加载失败，请重试');
      });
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
      const hide = messageLoading('正在兑换中...', 0);
      updateExchange(form).then((d) => {
        hide();
        submitLoading.value = false;
        memberStore.fetchMemberInfo()
        message.success(d);
        updateVisible(false)
      }).catch((error) => {
        hide();
        submitLoading.value = false;
        message.error(error.message)
        changeCaptcha();
      })
    } else {
      submitLoading.value = false;
    }
  })
}

watch(() => props.visible, (visible) => {
  if (visible) {
    changeCaptcha();
  } else {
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
      style="width: 350px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">卡密兑换</h3>
    <van-divider />
    <div style="margin: 20px">
      <n-alert :show-icon="false" type="warning">
        金额充值卡密仅限于本平台使用，不可提现、转让或用于其他平台。点击右下角按钮可跳转至卡密的官方购买页面，请务必联系客服核对网址的真实性。成功购买卡密后，需返回本页面，在兑换窗口输入卡密来完成余额充值。如遇充值异常或问题，请及时联系客服处理。
      </n-alert>
      <n-form
          ref="formRef"
          :label-width="80"
          :model="form"
          :rules="rules"
          size="large"
          style="margin-bottom: 25px; margin-top: 20px"
      >
        <n-form-item label="卡密信息" path="exchangeCode">
          <n-input
              v-model:value="form.exchangeCode"
              size="large"
              style="width: 100%"
              placeholder="请输入要兑换的卡密信息"
          >
            <template #prefix>
              <code-outlined />
            </template>
          </n-input>
        </n-form-item>
        <n-form-item label="验证码" path="code">
          <div class="login-input-group">
            <n-input-number
                v-model:value="form.code"
                size="large"
                placeholder="请输入验证码"
            >
              <template #prefix>
                <safety-certificate-outlined />
              </template>
            </n-input-number>
            <a-button class="login-captcha" @click="changeCaptcha">
              <img v-if="captcha" :src="captcha" alt="" />
            </a-button>
          </div>
        </n-form-item>
        <div class="bomaos-row">
          <n-button
              strong
              secondary
              block
              type="primary"
              size="large"
              style="flex-shrink: inherit;"
              :loading="submitLoading"
              @click="starLoading"
              v-debounce="onSubmit"
          >
            立即兑换
          </n-button>
          <n-button
              strong
              secondary
              type="default"
              size="large"
              tag="a"
              :href="setting.cardStoreUrl"
              target="_blank"
              style="flex-shrink: inherit;"
          >
            购买卡密
          </n-button>
        </div>
      </n-form>
    </div>
  </n-modal>
</template>

<style lang="less" scoped>
/* 验证码 */
.login-input-group {
  display: flex;
  align-items: center;

  :deep(.ant-input-affix-wrapper) {
    flex: 1;
  }

  .login-captcha {
    width: 102px;
    height: 40px;
    margin-left: 10px;
    padding: 0;

    & > img {
      width: 100%;
      height: 100%;
    }
  }
}
</style>