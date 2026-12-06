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
</script>

<template>
  <n-modal
      :show="visible"
      preset="dialog"
      :showIcon="false"
      :closable="true"
      :mask-closable="false"
      :block-scroll="false"
      style="width: 350px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
      aria-label="商品公告"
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
  </n-modal>
</template>

<style scoped lang="less">

</style>