<script setup lang="ts">
import {getProductReviews} from "~/api/product/review";
import type {ProductReview, ProductReviewSummary} from "~/api/product/review/model";
import {useSettingStore} from "~/store/useSettingStore";

const props = withDefaults(
    defineProps<{
      productId?: number;
      // 移动端紧凑布局
      compact?: boolean;
      // 父组件 SSR 获取的首页数据，避免父组件和评论组件重复请求
      initialSummary?: ProductReviewSummary | null;
    }>(),
    {compact: false}
);

const settingStore = useSettingStore();
const dayjs = useDayjs();

const enabled = computed(
    () => Number(settingStore.setting?.enableProductReview ?? 1) === 1
);

const pageSize = 5;
const page = ref(1);
const loadingMore = ref(false);

/** 展开状态与内容是否被截断（用于决定是否显示“查看更多”） */
const expanded = reactive<Record<number, boolean>>({});
const overflowing = reactive<Record<number, boolean>>({});
const contentRefs = new Map<number, HTMLElement>();
let contentObserver: ResizeObserver | null = null;

const isExpanded = (id?: number) => Boolean(id && expanded[id]);
const canToggle = (id?: number) => Boolean(id && overflowing[id]);

const measureOverflow = () => {
  contentRefs.forEach((element, id) => {
    if (expanded[id]) {
      return;
    }
    const next = element.scrollHeight > element.clientHeight + 1;
    if (overflowing[id] !== next) {
      overflowing[id] = next;
    }
  });
};

const measureAfterRender = async () => {
  await nextTick();
  measureOverflow();
};

const setContentRef = (id: number | undefined, element: unknown) => {
  if (!id) {
    return;
  }
  if (element instanceof HTMLElement) {
    contentRefs.set(id, element);
    contentObserver?.observe(element);
    measureAfterRender();
    return;
  }
  const previous = contentRefs.get(id);
  if (previous) {
    contentObserver?.unobserve(previous);
  }
  contentRefs.delete(id);
};

const toggleReview = async (id?: number) => {
  if (!id) {
    return;
  }
  expanded[id] = !expanded[id];
  if (!expanded[id]) {
    await measureAfterRender();
  }
};

/** 首屏数据由父组件 SSR 传入，后续“加载更多”只追加下一页，不重复拉全量 */
const initialSummary = props.initialSummary;
const list = ref<ProductReview[]>(initialSummary?.list ?? []);
const count = ref(Number(initialSummary?.count ?? 0));
const averageRating = ref(Number(initialSummary?.averageRating ?? 0));
const ratingCounts = ref<Record<string, number>>(
    initialSummary?.ratingCounts ?? {}
);
const averageText = computed(() => averageRating.value.toFixed(1));
const hasMore = computed(() => list.value.length < count.value);

const loadMore = async () => {
  if (!props.productId || loadingMore.value || !hasMore.value) {
    return;
  }
  loadingMore.value = true;
  try {
    const nextPage = page.value + 1;
    const result = await getProductReviews({
      productId: props.productId,
      page: nextPage,
      limit: pageSize
    });
    const knownIds = new Set(list.value.map((review) => review.id));
    result.list.forEach((review) => {
      if (review.id == null || !knownIds.has(review.id)) {
        list.value.push(review);
      }
    });
    page.value = nextPage;
    count.value = Number(result.count ?? count.value);
    averageRating.value = Number(result.averageRating ?? averageRating.value);
    ratingCounts.value = result.ratingCounts ?? ratingCounts.value;
  } catch (error) {
    message.error((error as Error).message || '评论加载失败');
  } finally {
    loadingMore.value = false;
  }
};

const ratingRows = computed(() =>
    [5, 4, 3, 2, 1].map((rating) => {
      const value = Number(ratingCounts.value[String(rating)] ?? 0);
      return {
        rating,
        count: value,
        percent: count.value > 0 ? Math.round((value / count.value) * 100) : 0
      };
    })
);

const memberInitial = (review: ProductReview) => {
  const name = review.memberName || '';
  return name ? name.substring(0, 1).toUpperCase() : '匿';
};

/** 展示当前评论对应的已购商品 / 规格 / 数量 */
const purchaseText = (review: ProductReview) => {
  const product = (review.productName || '').trim();
  const sku = (review.skuName || '').trim();
  const spec = (review.specText || '').trim();
  const skuIsProduct = Boolean(sku && product && sku === product);
  const parts: string[] = [];
  if (sku && !skuIsProduct && spec && sku !== spec) {
    parts.push(sku, spec);
  } else if (spec) {
    parts.push(spec);
  } else if (sku) {
    parts.push(sku);
  } else if (product) {
    parts.push(product);
  }
  if (!parts.length) {
    return '';
  }
  const quantity = Number(review.quantity ?? 0);
  return `已购：${parts.join(' / ')}${quantity > 0 ? ` × ${quantity}` : ''}`;
};

const formatDate = (value?: string) => {
  if (!value) return '';
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : String(value);
};

watch(() => list.value.length, measureAfterRender, {flush: 'post'});

onMounted(() => {
  if (typeof ResizeObserver !== 'undefined') {
    contentObserver = new ResizeObserver(() => measureOverflow());
    contentRefs.forEach((element) => contentObserver?.observe(element));
  }
  measureAfterRender();
});

onBeforeUnmount(() => {
  contentObserver?.disconnect();
  contentObserver = null;
});
</script>

<template>
  <div v-if="enabled" class="product-reviews" :class="{'is-compact': compact}">
    <div v-if="list.length" class="pr-layout">
        <aside class="pr-summary">
          <div class="pr-summary__score">
            <div class="pr-score">{{ averageText }}</div>
            <n-rate
                readonly
                allow-half
                :value="averageRating"
                size="small"
                class="pr-summary__rate"
            />
            <div class="pr-count">共 {{ count }} 条评价</div>
          </div>
          <div class="pr-bars">
            <div v-for="row in ratingRows" :key="row.rating" class="pr-bar">
              <span class="pr-bar__label">{{ row.rating }} 星</span>
              <span class="pr-bar__track">
                <span class="pr-bar__fill" :style="{width: row.percent + '%'}"/>
              </span>
              <span class="pr-bar__count">{{ row.count }}</span>
            </div>
          </div>
        </aside>

        <div class="pr-main">
          <article
              v-for="review in list"
              :key="review.id"
              class="pr-item"
          >
            <n-avatar
                round
                :size="compact ? 34 : 38"
                :src="review.memberAvatar || undefined"
                fallback-src="/assets/images/avatar.svg"
                class="pr-item__avatar"
            >
              <template v-if="!review.memberAvatar">{{ memberInitial(review) }}</template>
            </n-avatar>
            <div class="pr-item__body">
              <header class="pr-item__head">
                <div class="pr-item__meta">
                  <div class="pr-item__name">{{ review.memberName || '匿名用户' }}</div>
                  <div class="pr-item__date">{{ formatDate(review.createTime) }}</div>
                  <div
                      v-if="purchaseText(review)"
                      class="pr-item__purchase"
                      :title="purchaseText(review)"
                  >
                    {{ purchaseText(review) }}
                  </div>
                </div>
                <n-rate
                    readonly
                    :value="Number(review.rating ?? 0)"
                    size="small"
                    class="pr-item__rate"
                />
              </header>
              <p
                  :ref="(element) => setContentRef(review.id, element)"
                  class="pr-item__content"
                  :class="{'is-expanded': isExpanded(review.id)}"
              >
                {{ review.content }}
              </p>
              <button
                  v-if="canToggle(review.id)"
                  type="button"
                  class="pr-item__toggle"
                  :aria-expanded="isExpanded(review.id)"
                  @click="toggleReview(review.id)"
              >
                {{ isExpanded(review.id) ? '收起' : '查看更多' }}
              </button>
              <div v-if="review.images?.length" class="pr-item__images">
                <n-image-group>
                  <n-image
                      v-for="(image, index) in review.images"
                      :key="index"
                      :src="image"
                      width="88"
                      height="88"
                      object-fit="cover"
                      class="pr-item__image"
                  />
                </n-image-group>
              </div>
            </div>
          </article>

          <div v-if="hasMore" class="pr-load-more">
            <n-button
                secondary
                type="primary"
                :loading="loadingMore"
                @click="loadMore"
            >
              加载更多评论
            </n-button>
          </div>
        </div>
      </div>
      <n-empty
          v-else
          description="暂无评价，完成交易后即可发表评价"
          size="small"
          class="pr-empty"
      />
  </div>
</template>

<style scoped lang="less">
.product-reviews {
  color: var(--bomaos-text-color);
}

.pr-layout {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.pr-summary {
  display: flex;
  align-items: center;
  gap: 32px;
  width: 100%;
  box-sizing: border-box;
  padding: 18px 22px;
  border-radius: 10px;
  background: var(--bomaos-surface-soft);
  text-align: left;

  &__score {
    flex: none;
    min-width: 128px;
  }

  &__rate {
    margin-top: 2px;
  }
}

.pr-score {
  font-size: 34px;
  line-height: 1.1;
  font-weight: 700;
  color: var(--bomaos-color-primary);
}

.pr-count {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--bomaos-text-color-2);
}

.pr-bars {
  flex: 1;
  max-width: 560px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.pr-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--bomaos-text-color-2);

  &__label {
    flex: none;
    width: 26px;
    text-align: left;
  }

  &__track {
    flex: 1;
    height: 6px;
    border-radius: 99px;
    background: var(--bomaos-border-color);
    overflow: hidden;
  }

  &__fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: #f0a020;
  }

  &__count {
    flex: none;
    width: 24px;
    text-align: right;
  }
}

.pr-main {
  width: 100%;
  min-width: 0;
}

.pr-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 15px;

  &:first-child {
    padding-top: 0;
  }

  &__avatar {
    flex: none;
    background: var(--bomaos-color-primary);
  }

  &__body {
    flex: 1;
    min-width: 0;
    padding-bottom: 15px;
  }

  // 最后一条评论不显示分割线，也不保留底部留白
  &:not(:last-of-type) {
    .pr-item__body {
      border-bottom: var(--bomaos-border-color);
    }
  }

  &:last-of-type {
    margin-bottom: 0;

    .pr-item__body {
      padding-bottom: 0;
    }
  }

  &__head {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  &__meta {
    flex: 1;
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

  &__date {
    margin-top: 2px;
    font-size: 12px;
    color: var(--bomaos-text-color-2);
  }

  &__purchase {
    display: inline-block;
    max-width: 100%;
    margin-top: 4px;
    padding: 1px 8px;
    border-radius: 4px;
    background: var(--bomaos-surface-soft);
    color: var(--bomaos-text-color-2);
    font-size: 12px;
    line-height: 18px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__rate {
    flex: none;
    margin-top: 2px;
  }

  &__content {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    margin: 12px 0 0;
    overflow: hidden;
    font-size: 14px;
    line-height: 1.75;
    color: var(--bomaos-text-color);
    white-space: pre-wrap;
    word-break: break-word;

    &.is-expanded {
      display: block;
      overflow: visible;
      -webkit-line-clamp: unset;
    }
  }

  &__toggle {
    margin-top: 6px;
    padding: 0;
    border: none;
    background: none;
    color: var(--bomaos-color-primary);
    font-size: 13px;
    line-height: 1.5;
    cursor: pointer;

    &:hover {
      opacity: 0.8;
    }
  }

  &__images {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }

  &__image {
    border-radius: 6px;
    overflow: hidden;
  }
}

.pr-load-more {
  display: flex;
  justify-content: center;
  padding-top: 18px;
}

.pr-empty {
  padding: 36px 0;
}

.product-reviews.is-compact {
  .pr-layout {
    gap: 16px;
  }

  .pr-summary {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding: 16px;
  }

  .pr-summary__score {
    min-width: 0;
  }

  .pr-bars {
    max-width: none;
  }

  .pr-item {
    gap: 10px;
    padding: 14px 0;
  }

  .pr-item__image {
    width: 76px !important;
    height: 76px !important;
  }

}
</style>
