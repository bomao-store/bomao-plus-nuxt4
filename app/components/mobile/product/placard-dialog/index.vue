<script setup lang="ts">
import type {Product} from "~/api/product/product/model";

const emit = defineEmits<{
  (e: 'done'): void;
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
  product: Product;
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
      position="bottom"
      closeable
      :close-on-click-overlay="false"
      :before-close="beforeClose"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">商品公告</h3>
    <van-divider />
    <div style="margin: 20px">
      <common-view-md :content="product.placard as string" />
      <a-divider style="margin-bottom: 20px"/>
      <div class="bomaos-row">
        <n-button
            block
            size="large"
            type="primary"
            style="flex-shrink: inherit"
            @click="onDone"
        >
          我知道啦
        </n-button>
      </div>
    </div>
  </van-popup>
</template>

<style scoped lang="less">

</style>