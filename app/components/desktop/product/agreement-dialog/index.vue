<script setup lang="ts">
import {ref, watch} from 'vue';
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";

const setting = useSettingStore().setting as StoreSetting;
if (!setting) {
  useSettingStore().fetchSettingInfo()
}

const emit = defineEmits<{
  (e: 'done', checked: boolean): void;
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  visible: boolean;
  checked: boolean;
}>();

// 控制倒计时
const countdown = ref(5);
const isCountdownActive = ref(false);
let countdownInterval: NodeJS.Timer | null = null;

// 更新 visible
const updateVisible = (value: boolean) => {
  emit('update:visible', value);
};

// 启动倒计时
const startCountdown = () => {
  countdown.value = 5;  // 每次重新初始化倒计时为5秒
  isCountdownActive.value = true;
  countdownInterval = setInterval(() => {
    if (countdown.value > 0) {
      countdown.value--;
    } else {
      clearInterval(countdownInterval!);
      countdownInterval = null;
    }
  }, 1000);
};

// 完成操作
const onDone = () => {
  emit('done', true);
  emit('update:visible', false);
  clearInterval(countdownInterval!);
  countdownInterval = null;
};

// 关闭操作
const onClose = () => {
  emit('done', false);
  emit('update:visible', false);
  clearInterval(countdownInterval!);
  countdownInterval = null;
};

// 每次 visible 变为 true 时重新启动倒计时
watch(() => props.visible, (newValue) => {
  if (newValue) {
    startCountdown();
  } else {
    // 关闭时清理倒计时
    clearInterval(countdownInterval!);
    countdownInterval = null;
    isCountdownActive.value = false;
  }
});
</script>

<template>
  <n-modal
      :show="visible"
      preset="dialog"
      :showIcon="false"
      :closable="true"
      :mask-closable="false"
      :block-scroll="false"
      style="width: 450px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
      aria-label="售后协议"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">售后协议</h3>
    <van-divider />
    <div style="margin: 20px">
      <n-scrollbar style="max-height: 450px">
        <common-view-md :content="setting.agreementContent as string" />
      </n-scrollbar>
      <a-divider style="margin-bottom: 20px"/>
      <div class="bomaos-row">
        <n-button
            strong
            secondary
            block
            size="large"
            type="primary"
            style="flex-shrink: inherit"
            @click="onDone"
            :disabled="isCountdownActive && countdown > 0"
        >
          我同意
          <span v-if="isCountdownActive && countdown > 0"> (倒计时 {{ countdown }} 秒)</span>
        </n-button>
        <n-button
            block
            size="large"
            type="default"
            style="flex-shrink: inherit"
            @click="onClose"
        >
          我不同意
        </n-button>
      </div>
    </div>
  </n-modal>
</template>