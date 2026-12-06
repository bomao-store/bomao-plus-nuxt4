<script setup lang="ts">
import type {OrdersDto} from "~/api/income/orders/model";
import {
  createProductReview,
  uploadProductReviewImage
} from "~/api/product/review";

const props = defineProps<{
  show?: boolean;
  order?: OrdersDto | null;
}>();

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'success', order: OrdersDto): void;
}>();

const visible = computed({
  get: () => Boolean(props.show),
  set: (value: boolean) => emit('update:show', value)
});

const rating = ref(5);
const content = ref('');
const images = ref<string[]>([]);
const uploading = ref(false);
const submitLoading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const reset = () => {
  rating.value = 5;
  content.value = '';
  images.value = [];
  uploading.value = false;
  submitLoading.value = false;
};

watch(
    () => props.show,
    (value) => {
      if (value) {
        reset();
      }
    }
);

const openFilePicker = () => {
  if (uploading.value || submitLoading.value) return;
  fileInput.value?.click();
};

const removeImage = (index: number) => {
  images.value.splice(index, 1);
};

const onFiles = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const selected = Array.from(input.files ?? []);
  input.value = '';
  if (!selected.length) return;

  const remaining = 6 - images.value.length;
  if (remaining <= 0) {
    message.warning('最多上传6张图片');
    return;
  }
  const files = selected.slice(0, remaining);
  if (selected.length > remaining) {
    message.warning('最多上传6张图片');
  }

  uploading.value = true;
  try {
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        message.warning(`${file.name} 不是图片文件`);
        continue;
      }
      const data = new FormData();
      data.append('file', file);
      const result = await uploadProductReviewImage(data);
      if (result.url) {
        images.value.push(result.url);
      }
    }
  } catch (error) {
    message.error((error as Error).message || '图片上传失败');
  } finally {
    uploading.value = false;
  }
};

const submit = async () => {
  if (submitLoading.value) return;
  if (!rating.value) {
    message.warning('请选择评分');
    return;
  }
  const text = content.value.trim();
  if (!text) {
    message.warning('请填写评价内容');
    return;
  }
  if (!props.order?.orderId) {
    message.error('订单信息不完整');
    return;
  }
  submitLoading.value = true;
  try {
    const msg = await createProductReview({
      orderId: String(props.order.orderId),
      rating: rating.value,
      content: text,
      images: [...images.value]
    });
    message.success(msg || '评价成功');
    if (props.order) {
      emit('success', props.order);
    }
    visible.value = false;
  } catch (error) {
    message.error((error as Error).message || '评价提交失败');
  } finally {
    submitLoading.value = false;
  }
};
</script>

<template>
  <n-modal
      v-model:show="visible"
      preset="card"
      title="评价商品"
      :bordered="false"
      class="product-review-form-modal"
      style="width: 520px; max-width: calc(100vw - 32px)"
  >
    <div v-if="order" class="rf-product">
      <n-image
          v-if="order.coverImage"
          :src="order.coverImage"
          width="54"
          height="54"
          object-fit="cover"
          class="rf-product__image"
      />
      <div class="rf-product__meta">
        <div class="rf-product__name">{{ order.productName }}</div>
        <div class="rf-product__order">订单号：{{ order.orderId }}</div>
      </div>
    </div>

    <div class="rf-field">
      <div class="rf-label">评分</div>
      <n-rate v-model:value="rating" size="large" />
    </div>

    <div class="rf-field">
      <div class="rf-label">评价内容</div>
      <n-input
          v-model:value="content"
          type="textarea"
          maxlength="1000"
          show-count
          :autosize="{minRows: 4, maxRows: 8}"
          placeholder="分享您的使用体验，帮助其他用户做出选择"
      />
    </div>

    <div class="rf-field">
      <div class="rf-label">上传图片 <span>（选填，最多6张）</span></div>
      <div class="rf-upload">
        <div
            v-for="(image, index) in images"
            :key="image + index"
            class="rf-upload__item"
        >
          <n-image
              :src="image"
              width="74"
              height="74"
              object-fit="cover"
              class="rf-upload__image"
          />
          <button
              type="button"
              class="rf-upload__remove"
              aria-label="删除图片"
              @click="removeImage(index)"
          >
            ×
          </button>
        </div>
        <button
            v-if="images.length < 6"
            type="button"
            class="rf-upload__add"
            :disabled="uploading"
            @click="openFilePicker"
        >
          <span v-if="uploading">上传中</span>
          <span v-else class="rf-upload__plus">+</span>
          <span v-if="!uploading" class="rf-upload__hint">添加图片</span>
        </button>
        <input
            ref="fileInput"
            type="file"
            accept="image/*"
            multiple
            hidden
            @change="onFiles"
        />
      </div>
    </div>

    <template #footer>
      <div class="rf-actions">
        <n-button :disabled="submitLoading" @click="visible = false">取消</n-button>
        <n-button
            type="primary"
            :loading="submitLoading"
            :disabled="uploading"
            @click="submit"
        >
          提交评价
        </n-button>
      </div>
    </template>
  </n-modal>
</template>

<style scoped lang="less">
.rf-product {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  margin-bottom: 18px;
  border-radius: 8px;
  background: var(--bomaos-surface-soft);

  &__image {
    flex: none;
    border-radius: 6px;
    overflow: hidden;
  }

  &__meta {
    min-width: 0;
  }

  &__name {
    font-size: 14px;
    font-weight: 500;
    color: var(--bomaos-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__order {
    margin-top: 4px;
    font-size: 12px;
    color: var(--bomaos-text-color-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.rf-field {
  & + & {
    margin-top: 18px;
  }
}

.rf-label {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--bomaos-text-color);

  span {
    font-size: 12px;
    font-weight: 400;
    color: var(--bomaos-text-color-2);
  }
}

.rf-upload {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;

  &__item {
    position: relative;
    width: 74px;
    height: 74px;
  }

  &__image {
    width: 74px;
    height: 74px;
    border-radius: 6px;
    overflow: hidden;
  }

  &__remove {
    position: absolute;
    top: -6px;
    right: -6px;
    width: 20px;
    height: 20px;
    border: none;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.62);
    color: #fff;
    font-size: 14px;
    line-height: 18px;
    cursor: pointer;
    padding: 0;
  }

  &__add {
    width: 74px;
    height: 74px;
    border: 1px dashed var(--bomaos-border-color);
    border-radius: 6px;
    background: transparent;
    color: var(--bomaos-text-color-2);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.65;
    }
  }

  &__plus {
    font-size: 22px;
    line-height: 1;
    color: var(--bomaos-color-primary);
  }

  &__hint {
    font-size: 11px;
  }
}

.rf-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
