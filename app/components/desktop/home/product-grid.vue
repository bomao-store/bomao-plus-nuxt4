<script setup lang="ts">
import type {Classify} from "~/api/product/classify/model";
import type {ProductDto} from "~/api/product/product/model";
import {listClassifyList} from "~/api/product/classify";
import {getHomeProductPage} from "~/api/product/product";

const PAGE_SIZE = 6;

const route = useRoute();
const router = useRouter();

const readQueryString = (value: unknown) =>
  Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');

const queryClassifyId = computed<number | null>(() => {
  const parsed = Number(readQueryString(route.query.classifyId));
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
});

const queryPage = computed(() => {
  const parsed = Number(readQueryString(route.query.page));
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
});

const queryKeyword = computed(() =>
  readQueryString(route.query.keyword).trim()
);

/* 分类只取轻量列表，商品由分页接口按 page 请求 */
const categoryQuery = await useAsyncData(
  "home-product-categories",
  () => listClassifyList()
);

const categoryData = computed<Classify[]>(
  () => categoryQuery.data.value ?? []
);

const categories = computed<Classify[]>(() =>
  categoryData.value.filter((item) => Number(item.classifyId ?? 0) !== 0)
);

const allCategory = computed(() =>
  categoryData.value.find((item) => Number(item.classifyId ?? 0) === 0)
);

const categoryLoading = computed(
  () => categoryQuery.status.value === "pending" && categories.value.length === 0
);

/* 分类、页码、关键词变化时，key 变化会自动重新请求后端 */
const productKey = computed(
  () =>
    `home-product-page:${queryClassifyId.value ?? "all"}:${queryPage.value}:${queryKeyword.value}`
);

const productQuery = await useAsyncData(
  productKey,
  () =>
    getHomeProductPage({
      page: queryPage.value,
      pageSize: PAGE_SIZE,
      classifyId: queryClassifyId.value ?? undefined,
      name: queryKeyword.value || undefined
    })
);

const products = computed<ProductDto[]>(
  () => productQuery.data.value?.list ?? []
);
const total = computed(() => Number(productQuery.data.value?.count ?? 0));
const allCount = computed(() =>
  Number(allCategory.value?.productCount ?? total.value)
);
const pending = computed(() => productQuery.pending.value);
const pageCount = computed(
  () => Math.max(1, Math.ceil(total.value / PAGE_SIZE))
);
const currentPage = computed(() => queryPage.value);
const activeCategoryId = computed<number | 'all'>(
  () => queryClassifyId.value ?? 'all'
);

/* 搜索输入防抖后写入地址栏，由分页 key 触发请求 */
const keywordInput = ref(queryKeyword.value);

watch(queryKeyword, (value) => {
  if (keywordInput.value.trim() !== value) {
    keywordInput.value = value;
  }
});

const updateQuery = (
  updates: Record<string, string | number | undefined>,
  replace = false
) => {
  const next: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (value != null) {
      next[key] = value as string | string[];
    }
  }
  for (const [key, value] of Object.entries(updates)) {
    const remove =
      value === undefined
      || value === null
      || value === ''
      || (key === 'page' && Number(value) <= 1)
      || (key === 'classifyId' && Number(value) <= 0);
    if (remove) {
      delete next[key];
    } else {
      next[key] = String(value);
    }
  }
  const navigate = replace ? router.replace : router.push;
  navigate({ query: next }).catch(() => {});
};

let searchTimer: ReturnType<typeof setTimeout> | null = null;

const applySearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  const keyword = keywordInput.value.trim();
  if (keyword === queryKeyword.value) {
    return;
  }
  updateQuery({ keyword: keyword || undefined, page: undefined }, true);
};

watch(keywordInput, (value) => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    searchTimer = null;
    const keyword = value.trim();
    if (keyword === queryKeyword.value) {
      return;
    }
    updateQuery({ keyword: keyword || undefined, page: undefined }, true);
  }, 350);
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
});

const selectCategory = (id?: number) => {
  updateQuery({ classifyId: id ?? undefined, page: undefined });
};

const selectAll = () => {
  updateQuery({ classifyId: undefined, page: undefined });
};

const goToPage = (value: number) => {
  const target = Math.min(Math.max(1, value), pageCount.value);
  if (target === currentPage.value) {
    return;
  }
  updateQuery({ page: target > 1 ? target : undefined });
};

type PageItem = number | 'prev-ellipsis' | 'next-ellipsis';

const pageItems = computed<PageItem[]>(() => {
  const count = pageCount.value;
  const current = currentPage.value;
  if (count <= 7) {
    return Array.from({length: count}, (_, index) => index + 1);
  }
  const items: PageItem[] = [1];
  if (current > 4) {
    items.push('prev-ellipsis');
  }
  const start = Math.max(2, current - 1);
  const end = Math.min(count - 1, current + 1);
  for (let index = start; index <= end; index += 1) {
    items.push(index);
  }
  if (current < count - 3) {
    items.push('next-ellipsis');
  }
  items.push(count);
  return items;
});

watch([total, currentPage], () => {
  if (total.value === 0) {
    return;
  }
  const maxPage = Math.max(1, Math.ceil(total.value / PAGE_SIZE));
  if (currentPage.value > maxPage) {
    updateQuery({page: maxPage > 1 ? maxPage : undefined}, true);
  }
});

const priceOf = (product: ProductDto) => {
  const count = product.skuCount ?? product.categoryCount ?? 0;
  if (
    count > 1
    && product.minPrice != null
    && product.maxPrice != null
    && Number(product.minPrice).toFixed(2) !== Number(product.maxPrice).toFixed(2)
  ) {
    return {
      amount: Number(product.minPrice).toFixed(2),
      suffix: ' 起'
    };
  }
  return {
    amount: Number(product.price ?? product.minPrice ?? 0).toFixed(2),
    suffix: ''
  };
};

const imageOf = (product: ProductDto) => product.coverImage || '';

const productLink = (product: ProductDto) =>
  product.uniqueLink ? `/product/${product.uniqueLink}` : '/';
</script>

<template>
  <section class="product-grid-shell">
    <aside class="product-sidebar">
      <n-card
          :bordered="false"
          :segmented="{
            content: true,
            footer: 'soft'
          }"
          :header-style="{ padding: '20px' }"
          :content-style="{ padding: 0 }"
          style="max-height: calc(100vh - 114px);"
      >
        <template #header>
          <n-form size="large" style="min-width: 100%;">
            <n-input-group>
              <n-input
                  v-model:value="keywordInput"
                  type="text"
                  size="large"
                  placeholder="搜索您需要的产品"
                  clearable
                  @keyup.enter="applySearch"
              />
            </n-input-group>
          </n-form>
        </template>
        <div v-if="categoryLoading" class="home-side-skeleton">
          <n-skeleton v-for="i in 5" :key="i" text style="margin: 14px 20px;"/>
        </div>
        <div v-else-if="categories.length >= 1">
          <n-scrollbar style="max-height: calc(100vh - 270px);">
            <div
                class="nav-item"
                :class="{active: activeCategoryId === 'all'}"
                @click="selectAll"
            >
              <div class="cover">
                <span class="cover-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" fill="currentColor"/>
                    <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill="currentColor" opacity="0.85"/>
                    <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill="currentColor" opacity="0.85"/>
                    <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" fill="currentColor"/>
                  </svg>
                </span>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center' }">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    全部商品
                  </n-ellipsis>
                </div>
                <div>
                  <n-tag :bordered="true" size="small" type="success">
                    {{ allCount }} 个商品
                  </n-tag>
                </div>
              </div>
            </div>

            <div
                v-for="item in categories"
                :key="item.classifyId"
                class="nav-item"
                :class="{active: activeCategoryId === item.classifyId}"
                @click="selectCategory(item.classifyId)"
            >
              <div class="cover">
                <van-image
                    v-if="item.icon"
                    :width="25"
                    :height="25"
                    round
                    :icon-size="12"
                    fit="cover"
                    style="border-radius: 5px;"
                    :src="item.icon as string"
                    :lazy-load="true"
                >
                  <template v-slot:loading>
                    <van-loading type="spinner" size="12"/>
                  </template>
                </van-image>
                <span v-else class="cover-icon">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="M4.5 8.2 12 4l7.5 4.2v7.6L12 20l-7.5-4.2V8.2Z"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linejoin="round"
                    />
                    <path d="M4.8 8.4 12 12.5l7.2-4.1M12 12.5V20" stroke="currentColor" stroke-width="1.6"
                          stroke-linejoin="round"/>
                  </svg>
                </span>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center' }">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    {{ item.name }}
                  </n-ellipsis>
                </div>
                <div>
                  <n-tag :bordered="true" size="small" type="success">
                    {{ item.productCount ?? 0 }} 个商品
                  </n-tag>
                </div>
              </div>
            </div>
          </n-scrollbar>
        </div>
        <desktop-common-empty v-else description="暂无分类" height="150px" :is-button="false">
          <template #icon>
            <svg width="64" height="41" viewBox="0 0 64 41" xmlns="http://www.w3.org/2000/svg">
              <g transform="translate(0 1)" fill="none" fill-rule="evenodd">
                <ellipse fill="#f5f5f5" cx="32" cy="33" rx="32" ry="7"></ellipse>
                <g fill-rule="nonzero" stroke="#d9d9d9">
                  <path
                      d="M55 12.76L44.854 1.258C44.367.474 43.656 0 42.907 0H21.093c-.749 0-1.46.474-1.947 1.257L9 12.761V22h46v-9.24z">
                  </path>
                  <path
                      d="M41.613 15.931c0-1.605.994-2.93 2.227-2.931H55v18.137C55 33.26 53.68 35 52.05 35h-40.1C10.32 35 9 33.259 9 31.137V13h11.16c1.233 0 2.227 1.323 2.227 2.928v.022c0 1.605 1.005 2.901 2.237 2.901h14.752c1.232 0 2.237-1.308 2.237-2.913v-.007z"
                      fill="#fafafa"></path>
                </g>
              </g>
            </svg>
          </template>
        </desktop-common-empty>
      </n-card>
    </aside>

    <div class="product-grid-main">
      <div v-if="pending && !products.length" class="product-cards">
        <div v-for="i in PAGE_SIZE" :key="i" class="product-card product-card--skeleton">
          <div class="product-card__hero">
            <span class="skeleton-hero"></span>
          </div>
          <div class="product-card__body">
            <span class="skeleton-line skeleton-line--title"></span>
            <span class="skeleton-line"></span>
            <span class="skeleton-line skeleton-line--price"></span>
            <span class="skeleton-button"></span>
          </div>
        </div>
      </div>

      <template v-else-if="products.length">
        <div class="product-cards" :class="{ 'is-loading': pending }">
          <nuxt-link
              v-for="product in products"
              :key="product.productId"
              class="product-card"
              :to="productLink(product)"
          >
            <div class="product-card__hero">
              <img
                  v-if="imageOf(product)"
                  :src="imageOf(product)"
                  :alt="product.name"
                  loading="lazy"
              >
              <span v-else class="product-card__fallback">
                <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <rect x="12" y="20" width="40" height="30" rx="6" fill="currentColor" fill-opacity="0.12"/>
                  <path d="M12 31h40" stroke="currentColor" stroke-opacity="0.45" stroke-width="2.5"/>
                  <path d="M26 20v-4.5c0-2 1.6-3.5 3.5-3.5h5c2 0 3.5 1.6 3.5 3.5V20" stroke="currentColor"
                        stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="round"/>
                  <path d="M32 38v6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
                </svg>
              </span>
            </div>
            <div class="product-card__body">
              <h3 class="product-card__name" :title="product.name">{{ product.name }}</h3>
              <p class="product-card__desc">{{ product.description || '精选商品，即买即用' }}</p>
              <div class="product-card__price">
                <span class="product-card__currency">¥</span>{{ priceOf(product).amount }}<span
                  v-if="priceOf(product).suffix"
                  class="product-card__suffix"
              >{{ priceOf(product).suffix }}</span>
              </div>
              <span class="product-card__buy">立即购买</span>
            </div>
          </nuxt-link>
        </div>

        <nav v-if="pageCount > 1" class="product-pagination" aria-label="商品分页">
          <button
              type="button"
              class="page-btn page-btn--arrow"
              :disabled="currentPage <= 1"
              aria-label="上一页"
              @click="goToPage(currentPage - 1)"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m14.5 6-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                    stroke-linejoin="round"/>
            </svg>
          </button>
          <template v-for="(item, index) in pageItems" :key="`${item}-${index}`">
            <span v-if="typeof item === 'string'" class="page-ellipsis">…</span>
            <button
                v-else
                type="button"
                class="page-btn"
                :class="{active: item === currentPage}"
                @click="goToPage(item)"
            >{{ item }}
            </button>
          </template>
          <button
              type="button"
              class="page-btn page-btn--arrow"
              :disabled="currentPage >= pageCount"
              aria-label="下一页"
              @click="goToPage(currentPage + 1)"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m9.5 6 6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                    stroke-linejoin="round"/>
            </svg>
          </button>
        </nav>
      </template>

      <div v-else class="product-empty">
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect x="10" y="18" width="44" height="32" rx="7" stroke="currentColor" stroke-width="2"/>
          <path d="M10 29h44M25 18v-5h14v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M26 39h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <p>{{ queryKeyword ? '没有找到相关商品' : '暂无商品' }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped lang="less">
.product-grid-shell {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
  box-sizing: border-box;
}

/* 左侧分类 */
.product-sidebar {
  position: sticky;
  top: 84px;
  box-sizing: border-box;
  min-width: 0;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 15px 20px;
  color: var(--bomaos-color-dark);
  border-bottom: var(--bomaos-border-color);

  &:nth-last-child(1) {
    border-bottom: 0 solid transparent;
  }

  &:hover,
  &.active {
    transition: background-color 0.3s, color 0.3s;
  }

  &:hover {
    background-color: #f5f5f561;
  }

  &.active {
    background-color: #f5f5f561;
    color: var(--bomaos-color-primary);
    /* 激活项的样式 */

    &:before {
      transition: top 0.3s ease-in-out;
      position: absolute;
      left: 11px;
      top: 50%;
      transform: translate(-50%, -50%);
      height: 30%;
      border-inline-start: 3px solid var(--bomaos-color-primary);
      border-radius: 999px;
      content: " ";
    }
  }

  .cover {
    display: flex;
    flex: none;
    align-items: center;
    width: 25px;
  }

  .nav-cell__title {
    margin-left: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-width: 0;

    > div:first-child {
      flex: 1;
      min-width: 0;
    }

    > div:last-child {
      flex: none;
    }
  }
}

.cover-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 25px;
  height: 25px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--bomaos-color-primary) 10%, transparent);
  color: var(--bomaos-color-primary);

  svg {
    width: 15px;
    height: 15px;
  }
}

/* 右侧商品区 */
.product-grid-main {
  min-width: 0;
}

.product-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  transition: opacity 0.2s ease;

  &.is-loading {
    opacity: 0.55;
    pointer-events: none;
  }
}

.product-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border-radius: 5px;
  background: #fff;
  color: inherit;
  text-decoration: none;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;

  &:hover {
    transform: translateY(-4px);

    .product-card__hero img {
      transform: translateY(-2px) scale(1.04);
    }

    .product-card__buy {
      background: linear-gradient(
          180deg,
          color-mix(in srgb, var(--bomaos-color-primary) 90%, #ffffff),
          color-mix(in srgb, var(--bomaos-color-primary) 86%, #000000)
      );
      box-shadow: 0 8px 18px color-mix(in srgb, var(--bomaos-color-primary) 36%, transparent);
    }
  }
}

.product-card__hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 160px;
  padding: 16px 24px;

  img {
    display: block;
    max-width: 78%;
    max-height: 122px;
    object-fit: contain;
    filter: drop-shadow(0 10px 18px color-mix(in srgb, var(--bomaos-color-primary) 18%, transparent));
    transition: transform 0.25s ease;
  }
}

.product-card__fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96px;
  height: 96px;
  color: var(--bomaos-color-primary);

  svg {
    width: 96px;
    height: 96px;
    filter: drop-shadow(0 10px 16px color-mix(in srgb, var(--bomaos-color-primary) 14%, transparent));
  }
}

.product-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  padding: 14px 14px 18px;
  background: #fff;
  text-align: center;
}

.product-card__name {
  width: 100%;
  margin: 0 0 6px;
  overflow: hidden;
  color: #1f2a44;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.product-card__desc {
  width: 100%;
  min-height: 18px;
  margin: 0 0 10px;
  overflow: hidden;
  color: #8a96ad;
  font-size: 12.5px;
  line-height: 1.5;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.product-card__price {
  display: flex;
  align-items: baseline;
  justify-content: center;
  margin: auto 0 10px;
  color: var(--bomaos-color-danger);
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}

.product-card__currency {
  margin-right: 2px;
  font-size: 13px;
  font-weight: 600;
}

.product-card__suffix {
  margin-left: 3px;
  color: color-mix(in srgb, var(--bomaos-color-danger) 58%, #ffffff);
  font-size: 11.5px;
  font-weight: 500;
}

.product-card__buy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-width: 118px;
  height: 34px;
  padding: 0 22px;
  border-radius: 999px;
  background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--bomaos-color-primary) 82%, #ffffff) 0%,
      var(--bomaos-color-primary) 100%
  );
  box-shadow: 0 6px 14px color-mix(in srgb, var(--bomaos-color-primary) 28%, transparent);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
  transition: background 0.2s, box-shadow 0.2s;
}

/* 分页 */
.product-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 22px 0 4px;
}

.page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid #e6e8ee;
  border-radius: 6px;
  background: #fff;
  color: #5b6b86;
  font-size: 13px;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s, box-shadow 0.2s;

  &:hover:not(:disabled) {
    border-color: var(--bomaos-color-primary);
    color: var(--bomaos-color-primary);
  }

  &.active {
    border-color: var(--bomaos-color-primary);
    background: var(--bomaos-color-primary);
    box-shadow: 0 6px 14px color-mix(in srgb, var(--bomaos-color-primary) 28%, transparent);
    color: #fff;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.42;
  }
}

.page-btn--arrow svg {
  width: 16px;
  height: 16px;
}

.page-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  color: #94a2b8;
  font-size: 13px;
  user-select: none;
}

/* 空状态 */
.product-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 420px;
  border: 1px dashed color-mix(in srgb, var(--bomaos-color-primary) 24%, #dfe3ea);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.72);
  color: #94a0b6;

  svg {
    width: 64px;
    height: 64px;
    margin-bottom: 10px;
    color: color-mix(in srgb, var(--bomaos-color-primary) 45%, #b7c1d1);
  }

  p {
    margin: 0;
    font-size: 14px;
  }
}

/* 骨架屏 */
.product-card--skeleton {
  pointer-events: none;

  &:hover {
    transform: none;
    box-shadow: 0 6px 20px rgba(30, 40, 60, 0.045);
  }
}

.skeleton-hero,
.skeleton-line,
.skeleton-button {
  display: block;
  border-radius: 8px;
  background: linear-gradient(
      90deg,
      color-mix(in srgb, var(--bomaos-color-primary) 4%, #f4f5f7) 25%,
      color-mix(in srgb, var(--bomaos-color-primary) 9%, #eceef1) 37%,
      color-mix(in srgb, var(--bomaos-color-primary) 4%, #f4f5f7) 63%
  );
  background-size: 400% 100%;
  animation: grid-shimmer 1.4s ease infinite;
}

.skeleton-hero {
  width: 96px;
  height: 96px;
  border-radius: 50%;
}

.skeleton-line {
  width: 82%;
  height: 12px;
  margin-bottom: 10px;

  &--title {
    width: 58%;
    height: 16px;
  }

  &--price {
    width: 40%;
    height: 20px;
    margin-top: 4px;
  }
}

.skeleton-button {
  width: 118px;
  height: 34px;
  border-radius: 999px;
}

@keyframes grid-shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}

/* 响应式 */
@media (max-width: 1120px) {
  .product-grid-shell {
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 14px;
  }

  .product-cards {
    gap: 14px;
  }

  .product-card__hero {
    height: 148px;
  }
}

@media (max-width: 900px) {
  .product-grid-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  .product-sidebar {
    position: static;
  }

  .product-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .product-grid-shell {
    padding: 12px;
  }

  .product-cards {
    grid-template-columns: minmax(0, 1fr);
  }
}

:global(html.van-theme-dark .product-card) {
  background: #2b2b2b;
}

:global(html.van-theme-dark .product-sidebar .nav-item:hover) {
  background: rgba(255, 255, 255, 0.06);
}

:global(html.van-theme-dark .product-sidebar .nav-item.active) {
  background: color-mix(in srgb, var(--bomaos-background) 18%, transparent);
  color: color-mix(in srgb, var(--bomaos-background) 60%, #ffffff);
}

:global(html.van-theme-dark .product-sidebar .nav-item.active::before) {
  border-inline-start-color: color-mix(in srgb, var(--bomaos-background) 60%, #ffffff);
}

:global(html.van-theme-dark .cover-icon) {
  background: color-mix(in srgb, var(--bomaos-color-primary) 18%, transparent);
  color: color-mix(in srgb, var(--bomaos-color-primary) 60%, #ffffff);
}

:global(html.van-theme-dark .product-card__body) {
  background: #2b2b2b;
}

:global(html.van-theme-dark .product-card__name) {
  color: #eef1f5;
}

:global(html.van-theme-dark .product-card__desc) {
  color: #9aa5b5;
}

:global(html.van-theme-dark .page-btn) {
  border-color: #3a414d;
  background: #23262c;
  color: #aeb8c6;
}

:global(html.van-theme-dark .page-btn:hover:not(:disabled)) {
  border-color: var(--bomaos-color-primary);
  color: var(--bomaos-color-primary);
}

:global(html.van-theme-dark .page-btn.active) {
  border-color: var(--bomaos-color-primary);
  background: var(--bomaos-color-primary);
  color: #fff;
}

:global(html.van-theme-dark .product-empty) {
  border-color: color-mix(in srgb, var(--bomaos-color-primary) 30%, #3a414d);
  background: rgba(35, 38, 44, 0.72);
  color: #8b97a8;
}

:global(html.van-theme-dark .skeleton-hero),
:global(html.van-theme-dark .skeleton-line),
:global(html.van-theme-dark .skeleton-button) {
  background: linear-gradient(
      90deg,
      color-mix(in srgb, var(--bomaos-color-primary) 6%, #262a31) 25%,
      color-mix(in srgb, var(--bomaos-color-primary) 12%, #2e333b) 37%,
      color-mix(in srgb, var(--bomaos-color-primary) 6%, #262a31) 63%
  );
  background-size: 400% 100%;
}
</style>
