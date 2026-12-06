<script setup lang="ts">
import {getHomeProductPage, getHotPosts} from "~/api/product/product";
import {formatAmount, getShippingTypeName} from "~/utils/common-util";
import type {Product} from "~/api/product/product/model";
import type {ProductDto} from "~/api/product/product/model";

interface RecommendationSource {
  productId?: number;
  name?: string;
  price?: number | string | null;
  coverImage?: string;
  shippingType?: number | null;
  uniqueLink?: string;
}

interface RecommendationItem {
  productId: number;
  name?: string;
  price?: number | string | null;
  coverImage?: string;
  shippingType?: number | null;
  uniqueLink: string;
}

const nuxtApp = useNuxtApp();
const props = withDefaults(
    defineProps<{
      productId?: number;
      classifyId?: number;
      limit?: number;
      compact?: boolean;
    }>(),
    {limit: 4, compact: false}
);

/**
 * 优先取同分类商品；同分类不足时用热门商品补齐，并排除当前商品。
 * 首屏通过 useAsyncData 输出，保证推荐区也支持 SSR。
 */
const loadRecommendations = async (): Promise<RecommendationItem[]> => {
  if (!props.productId) {
    return [];
  }
  const limit = Math.max(1, props.limit);
  const result: RecommendationItem[] = [];
  const seen = new Set<number>();

  const push = (source?: RecommendationSource | null) => {
    if (!source?.productId || source.productId === props.productId) {
      return;
    }
    const uniqueLink = source.uniqueLink?.trim();
    if (!uniqueLink || seen.has(source.productId) || result.length >= limit) {
      return;
    }
    seen.add(source.productId);
    result.push({...source, uniqueLink});
  };

  if (props.classifyId) {
    try {
      const page = await getHomeProductPage({
        classifyId: props.classifyId,
        page: 1,
        pageSize: Math.max(limit * 3, 12)
      });
      (page.list ?? []).forEach((item) => push(item as ProductDto));
    } catch {
      // 分类推荐失败时继续尝试热门商品
    }
  }

  if (result.length < limit) {
    try {
      // 分类请求 await 之后 Nuxt 上下文可能丢失，重新包一层再请求
      const hot = await nuxtApp.runWithContext(() => getHotPosts());
      (hot as Product[]).forEach((item) => push(item));
    } catch {
      // 推荐不是核心数据，失败时不影响商品详情
    }
  }

  return result.slice(0, limit);
};

const {data: recommendationData} = await useAsyncData(
    `product_recommendations_${props.productId ?? 0}_${props.classifyId ?? 0}`,
    loadRecommendations,
    {default: () => []}
);

const recommendations = computed(() => recommendationData.value ?? []);
</script>

<template>
  <n-card
      v-if="recommendations.length"
      title="相关推荐"
      :bordered="false"
      :segmented="{content: true}"
      :header-style="{padding: '13px 20px'}"
      :content-style="compact ? {padding: '14px'} : {padding: '18px 20px'}"
  >
    <div class="recommend-grid" :class="{'is-compact': compact}">
      <nuxt-link
          v-for="item in recommendations"
          :key="item.productId"
          :to="'/product/' + item.uniqueLink"
          class="recommend-card"
      >
        <div class="recommend-card__cover">
          <img
              v-if="item.coverImage"
              :src="item.coverImage"
              :alt="item.name"
              loading="lazy"
          >
          <span v-else class="recommend-card__fallback">
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <rect x="12" y="20" width="40" height="30" rx="6" fill="currentColor" fill-opacity="0.12"/>
              <path d="M12 31h40" stroke="currentColor" stroke-opacity="0.45" stroke-width="2.5"/>
              <path d="M26 20v-4.5c0-2 1.6-3.5 3.5-3.5h5c2 0 3.5 1.6 3.5 3.5V20" stroke="currentColor"
                    stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
          </span>
        </div>
        <div class="recommend-card__body">
          <div class="recommend-card__name" :title="item.name">{{ item.name }}</div>
          <div class="recommend-card__meta">
            <span class="recommend-card__price">
              <small>¥</small>{{ formatAmount(item.price) }}
            </span>
            <span class="recommend-card__shipping">
              {{ getShippingTypeName(item.shippingType) }}
            </span>
          </div>
        </div>
      </nuxt-link>
    </div>
  </n-card>
</template>

<style scoped lang="less">
.recommend-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 15px;

  &.is-compact {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}

.recommend-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--bomaos-background-color);
  color: inherit;
  text-decoration: none;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: color-mix(in srgb, var(--bomaos-color-primary) 28%, transparent);
    box-shadow: 0 10px 24px color-mix(in srgb, var(--bomaos-color-primary) 12%, transparent);

    img {
      transform: scale(1.03);
    }
  }

  &__cover {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 150px;
    padding: 12px;
    box-sizing: border-box;
    background: var(--bomaos-surface-soft);

    img {
      display: block;
      max-width: 82%;
      max-height: 120px;
      object-fit: contain;
      transition: transform 0.25s ease;
    }
  }

  &__fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 80px;
    height: 80px;
    color: var(--bomaos-color-primary);

    svg {
      width: 80px;
      height: 80px;
    }
  }

  &__body {
    padding: 12px 14px 14px;
  }

  &__name {
    overflow: hidden;
    color: var(--bomaos-text-color);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 8px;
  }

  &__price {
    color: var(--bomaos-color-danger);
    font-size: 18px;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;

    small {
      margin-right: 2px;
      font-size: 11px;
      font-weight: 600;
    }
  }

  &__shipping {
    flex: none;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--bomaos-surface-soft);
    color: var(--bomaos-text-color-2);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
  }
}

.recommend-grid.is-compact {
  .recommend-card__cover {
    height: 105px;
    padding: 8px;

    img {
      max-height: 85px;
    }
  }

  .recommend-card__fallback {
    width: 60px;
    height: 60px;

    svg {
      width: 60px;
      height: 60px;
    }
  }

  .recommend-card__body {
    padding: 10px 10px 12px;
  }

  .recommend-card__name {
    font-size: 13px;
  }

  .recommend-card__meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    margin-top: 6px;
  }

  .recommend-card__price {
    font-size: 16px;
  }

  .recommend-card__shipping {
    font-size: 11px;
  }
}
</style>
