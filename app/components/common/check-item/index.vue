<script setup lang="ts">
const props = defineProps<{
  // 是否选中
  checked?: boolean
  // 是否禁用（如商品规格已售罄）
  disabled?: boolean
  tips?: boolean
  tipsText?: string
  onToggle?: () => void // 父组件传入的切换函数
}>()
</script>

<template>
  <div
      class="bomaos-check-card is-bordered"
      :class="{ 'is-checked': checked, 'is-disabled': disabled }"
      style="padding: 10px 15px"
      @click="props.disabled ? undefined : props.onToggle?.()"
  >
    <div v-if="tips" class="tag">{{ tipsText }}</div>
    <slot />
    <div v-if="checked" class="bomaos-check-card-arrow"></div>
  </div>
</template>

<style scoped lang="less">
.bomaos-check-card {
  --bomaos-check-card-radius: 6px;
  --bomaos-check-card-border-color: var(--bomaos-gray-4);
  --bomaos-check-card-hover-border-color: var(--bomaos-color-primary);
  --bomaos-check-card-hover-bg: transparent;
  --bomaos-check-card-active-border-color: var(--bomaos-color-primary);
  --bomaos-check-card-active-bg: var(--bomaos-color-1);
  --bomaos-check-card-disabled-border-color: var(--bomaos-gray-3);
  --bomaos-check-card-disabled-bg: var(--bomaos-gray-3);
  --bomaos-check-card-disabled-opacity: 0.75;
  --bomaos-check-card-arrow-color: var(--bomaos-color-primary);
  --bomaos-check-card-arrow-size: 6px;
  --bomaos-check-card-arrow-radius: 4px;
  --bomaos-check-card-arrow-disabled-color: var(--bomaos-gray-3);
}

.bomaos-check-card {
  box-sizing: border-box;
  transition:
      color 0.2s,
      border-color 0.2s,
      border-width 0.2s,
      box-shadow 0.2s;
  position: relative;
  cursor: pointer;

  .tag {
    background: linear-gradient(-90deg, var(--bg-gradient-to) 0%, var(--bg-gradient-from) 100%);
    padding-left: 6px;
    padding-right: 6px;
    height: 18px;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 5px 0 8px;
    position: absolute;
    left: -3px;
    top: -6px;
    color: var(--bomaos-white);
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
  }
}

.bomaos-check-card.is-bordered {
  border: 1px solid var(--bomaos-check-card-border-color);
  border-radius: var(--bomaos-check-card-radius);
}

.bomaos-check-card .bomaos-check-card-arrow {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 0;
  height: 0;
  border: var(--bomaos-check-card-arrow-size) solid transparent;
  border-top-color: var(--bomaos-check-card-arrow-color);
  border-right-color: var(--bomaos-check-card-arrow-color);
  border-top-right-radius: var(--bomaos-check-card-arrow-radius);
  box-sizing: border-box;
  display: none;
}

.bomaos-check-card.is-checked > .bomaos-check-card-arrow {
  display: block;
}

.bomaos-check-card.is-checked {
  background: var(--bomaos-check-card-active-bg);
}

.bomaos-check-card.is-bordered.is-checked {
  border-color: var(--bomaos-check-card-active-border-color);
}

.bomaos-check-card.is-disabled {
  cursor: not-allowed;
  opacity: var(--bomaos-check-card-disabled-opacity);
  background: var(--bomaos-check-card-disabled-bg);
  border-color: var(--bomaos-check-card-disabled-border-color);
}
</style>
