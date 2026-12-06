<script setup lang="ts">
import { computed } from 'vue';
import { useSettingStore } from '~/store/useSettingStore';
import { parseJsonArray } from '~/utils/safe-json';

const emit = defineEmits<{
  (e: 'done'): void;
  (e: 'update:visible', visible: boolean): void;
}>();

const props = defineProps<{
  // 弹窗是否打开
  visible: boolean;
}>();

const settingStore = useSettingStore();

/* 客服配置来自后台/分销商，可能为空或非法 JSON，统一安全解析 */
const customerServices = computed(() =>
  parseJsonArray<{ label?: string; name?: string; url?: string }>(
    settingStore.setting?.customerServiceConfig
  )
);

const isSafeHref = (url?: string) => {
  const value = String(url ?? '').trim();
  return /^(https?:|mailto:|tel:)/i.test(value);
};

/* 更新visible */
const updateVisible = (value: boolean) => {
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
      style="width: 380px; padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
      :on-update:show="updateVisible"
      :z-index="1000"
      aria-label="联系客服"
  >
    <h3 style="margin-left: 20px; margin-top: 18px;">联系客服</h3>
    <van-divider />
    <div style="margin: 20px">
      <div v-if="customerServices.length" class="cs-list">
        <div
            v-for="(item, index) in customerServices"
            :key="index"
            class="cs-item"
        >
          <span class="cs-label">{{ item.label || '客服' }}</span>
          <a
              v-if="isSafeHref(item.url)"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="cs-link"
          >{{ item.name || item.url }}</a>
          <span v-else class="cs-value">{{ item.name || '-' }}</span>
        </div>
      </div>
      <div v-else class="cs-empty">
        站点暂未配置在线客服，请通过页面底部联系方式联系管理员。
      </div>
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

<style scoped lang="less">
.cs-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cs-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
}

.cs-label {
  width: 70px;
  flex-shrink: 0;
  color: var(--bomaos-gray-6);
}

.cs-link,
.cs-value {
  color: var(--bomaos-gray-10);
  word-break: break-all;
}

.cs-link {
  color: var(--bomaos-color-primary);
}

.cs-empty {
  color: var(--bomaos-gray-6);
  font-size: 14px;
  line-height: 1.7;
}
</style>
