<script setup lang="ts">
import type {Product} from '~/api/product/product/model'
import type {ProductSku} from '~/api/product/sku/model'

const props = defineProps<{
  product: Product
  category?: ProductSku | null
}>()

const minPurchaseQuantity = computed(() => (props.product?.specGroups?.length ?? 0) > 0
  ? props.category?.minPurchaseQuantity
  : props.product?.minPurchaseQuantity)

const displayUpdateTime = computed(() => {
  const value = props.product?.updateTime
  if (!value) return ''
  return String(value).replace('T', ' ').slice(0, 16)
})
</script>

<template>
  <n-card
      v-if="product?.productId"
      :bordered="false"
      :segmented="{
        content: true
      }"
      :header-style="{padding: '15px 20px'}"
      :content-style="{padding: '0'}"
  >
    <template #header>
      <h2 class="section-title">商品参数</h2>
    </template>
    <div class="spec-grid">
      <div class="spec-item">
        <span class="spec-item__label">商品编号</span>
        <span class="spec-item__value">{{ product.uniqueLink || product.productId }}</span>
      </div>
      <div v-if="product.classifyName" class="spec-item">
        <span class="spec-item__label">商品分类</span>
        <span class="spec-item__value">{{ product.classifyName }}</span>
      </div>
      <div v-if="minPurchaseQuantity" class="spec-item">
        <span class="spec-item__label">最低购买数量</span>
        <span class="spec-item__value">{{ minPurchaseQuantity }}</span>
      </div>
      <div v-if="product.salesVolume" class="spec-item">
        <span class="spec-item__label">销量</span>
        <span class="spec-item__value">{{ product.salesVolume }}</span>
      </div>
      <div v-if="displayUpdateTime" class="spec-item">
        <span class="spec-item__label">更新时间</span>
        <span class="spec-item__value">{{ displayUpdateTime }}</span>
      </div>
    </div>
  </n-card>
</template>

<style scoped lang="less">
.section-title {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
  line-height: 1.5;
}

.spec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 20px;
}

.spec-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 12px 14px;
  border: var(--bomaos-border-color);
  border-radius: 8px;
  background: var(--bomaos-surface-soft);
}

.spec-item__label {
  font-size: 12px;
  line-height: 1.5;
  color: var(--bomaos-text-color-2);
}

.spec-item__value {
  font-size: 14px;
  line-height: 1.5;
  color: var(--bomaos-color-dark);
  word-break: break-all;
}
</style>
