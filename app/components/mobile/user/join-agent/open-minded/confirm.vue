<script setup lang="ts">
import type {AgentPackage} from "~/api/marketing/agent-package/model";

const emit = defineEmits<{
  (e: 'done'): void;
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
  agentPackage: AgentPackage;
}>();

/* 更新visible */
const updateVisible = (value: boolean) => {
  emit('update:visible', value);
};

/* 更新visible */
const onDone = () => {
  emit('done')
  emit('update:visible', false);
};

/* 关闭按钮 */
const beforeClose = () => {
  updateVisible(false);
}
</script>

<template>
  <van-popup
      :show="visible"
      position="top"
      closeable
      :close-on-click-overlay="true"
      :before-close="beforeClose"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">开通提示</h3>
    <van-divider />
    <div style="margin: 20px">
      <div style="font-size: 16px; text-align: center">您是否确定开通【{{ agentPackage.packageName }}】会员？</div>
      <van-divider style="margin-bottom: 20px"/>
      <div class="bomaos-row">
        <n-button
            style="flex-shrink: inherit"
            size="large"
            @click="updateVisible(false)"
        >
          取消
        </n-button>
        <n-button
            block
            size="large"
            type="primary"
            style="flex-shrink: inherit"
            @click="onDone"
        >
          确定开通
        </n-button>
      </div>
    </div>
  </van-popup>
</template>

<style scoped lang="less">

</style>