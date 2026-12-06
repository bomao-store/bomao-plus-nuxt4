<script setup lang="ts">
import type {OrdersDto} from "~/api/income/orders/model";

const emit = defineEmits<{
  (e: 'done'): void;
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
  data?: OrdersDto;
}>();

/** 是否实物订单 */
const isPhysical = computed(() => props.data?.shippingType === 2);

const modalTitle = computed(
    () => '查看卡密【' + (props.data?.productName ?? '') + '】'
);

/* 更新visible */
const updateVisible = (value: boolean) => {
  emit('update:visible', value);
};
</script>

<template>
  <!-- 实物订单仍使用右侧抽屉查看物流和收货信息 -->
  <n-drawer
      v-if="isPhysical"
      :show="visible"
      :default-width="400"
      placement="right"
      resizable
      mask-closable
      :block-scroll="false"
      @update-show="updateVisible(false)"
  >
    <n-drawer-content
        closable
        :body-content-style="{padding: '20px'}"
    >
      <template #header>
        <n-ellipsis :line-clamp="1" :tooltip="false">
          订单详情【{{ data?.productName }}】
        </n-ellipsis>
      </template>
      <desktop-user-orders-check-content :data="data"/>
    </n-drawer-content>
  </n-drawer>

  <!-- 卡密类订单使用居中弹窗查看 -->
  <n-modal
      v-else
      :show="visible"
      preset="dialog"
      :showIcon="false"
      :closable="true"
      :mask-closable="false"
      :block-scroll="false"
      style="width: 450px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
      aria-label="查看卡密"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">
      {{ modalTitle }}
    </h3>
    <van-divider />
    <div style="margin: 20px">
      <desktop-user-orders-check-content :data="data"/>
    </div>
  </n-modal>
</template>
