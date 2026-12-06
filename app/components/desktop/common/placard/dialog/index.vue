<script setup lang="ts">
const emit = defineEmits<{
  (e: 'done'): void;
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
  content: string;
}>();

/* 更新visible */
const updateVisible = (value: boolean) => {
  if (!value) {
    // 用户已确认须知，7 天内不再自动弹出（与移动端共用一个 cookie）
    const dialogSeen = useCookie('isDialogMessage', { maxAge: 60 * 60 * 24 * 7 });
    dialogSeen.value = 'true';
  }
  emit('update:visible', value);
};
</script>

<template>
  <n-modal
      :show="visible"
      preset="dialog"
      :showIcon="false"
      :closable="true"
      :mask-closable="false"
      :block-scroll="false"
      style="width: 480px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
      aria-label="购前须知"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">购前须知</h3>
    <van-divider />
    <div style="margin: 20px">
      <n-scrollbar style="max-height: 350px">
        <common-view-md :content="content as string" />
      </n-scrollbar>
      <van-divider style="margin-bottom: 20px"/>
      <div class="bomaos-row">
        <n-button
            block
            size="large"
            type="default"
            style="flex-shrink: inherit; font-weight: 800"
            @click="updateVisible(false)"
        >
          我已查看知晓
        </n-button>
      </div>
    </div>
  </n-modal>
</template>