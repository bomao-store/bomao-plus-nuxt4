<script setup lang="ts">
import type {ClassifyDto} from "~/api/product/classify/model";
import {getShippingTypeName, getShippingTypeTagType} from "~/utils/common-util";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import type {FormInst} from "naive-ui";
import {listClassifyDtos} from "~/api/product/classify";

const setting = useSettingStore().setting as StoreSetting;
const route = useRoute();
const gridMode = Number(setting.productListStyle ?? 0) === 1;

// 当前搜索关键词
const searchQuery = ref<string[]>([]);

// 客户端切换回首页时使用 lazy 获取，先渲染页面骨架，避免被接口阻塞。
// 宫格模式由商品分页接口自行取数，不再加载全量分类+商品数据。
const classifyQuery = useAsyncData(
    "read_classify_list",
    () => gridMode ? Promise.resolve([] as ClassifyDto[]) : listClassifyDtos(),
    { lazy: import.meta.client }
);
const classifyList = computed<ClassifyDto[]>(
    () => (classifyQuery.data.value ?? []) as ClassifyDto[]
);

// 根据搜索条件过滤分类和商品
const filteredClassifyList = computed<ClassifyDto[]>(() => {
  const list = classifyList.value;
  if (searchQuery.value.length === 0) {
    return list;
  }
  return list.map((item) => {
    const products = (item.products ?? []).filter((product) => {
      return searchQuery.value.some((query) =>
          (product.name && product.name.toLowerCase().includes(query)) ||
          (product.description && product.description.toLowerCase().includes(query))
      );
    });
    return {
      ...item,
      products
    };
  }).filter((item) => (item.products?.length ?? 0) > 0);
});

// 首次加载且没有任何缓存数据时展示骨架屏
const isLoading = computed(
    () => classifyQuery.status.value === "pending" && classifyList.value.length === 0
);

// 激活项
const currentItem = ref<number>();
// 数据未加载/尚未滚动时，默认高亮第一个可见分类；保证 SSR 与客户端渲染一致
const activeItem = computed(() => {
  const list = filteredClassifyList.value;
  if (currentItem.value !== undefined && list.some((item) => item.classifyId === currentItem.value)) {
    return currentItem.value;
  }
  return list[0]?.classifyId;
});

//
const formRef = ref<FormInst | null>(null)

/**
 * 发起搜索
 */
const onSearch = (name?: string) => {
  const query = name?.trim().toLowerCase() || '';
  searchQuery.value = query.split(/\s+/).filter(Boolean);
};

const checkCurrentItem = () => {
  let found = false;
  for (let item of classifyList.value) {
    const element = document.getElementById(item.classifyId as unknown as string);
    if (element && element.getBoundingClientRect().top <= window.innerHeight / 2) {
      currentItem.value = item.classifyId;
      found = true;
    } else if (found) {
      break;
    }
  }
};

/**
 * 执行平滑跳转到指定位置
 *
 * @param classifyId
 */
const scrollToElement = (classifyId: string) => {
  const element = document.getElementById(classifyId);
  if (element) {
    const elementRect = element.getBoundingClientRect();
    const absoluteElementTop = elementRect.top + window.pageYOffset;
    const middle = absoluteElementTop - (window.innerHeight / 2) + (elementRect.height / 2);
    window.scrollTo({
      top: middle,
      behavior: 'smooth'
    });
  }
};

onMounted(() => {
  window.addEventListener('scroll', checkCurrentItem);
});

onUnmounted(() => {
  window.removeEventListener('scroll', checkCurrentItem);
});

watch(
    classifyList,
    (newList) => {
      if (newList.length > 0 && import.meta.client) {
        nextTick(() => {
          checkCurrentItem(); // 数据加载完成后检查当前项
        });
      }
    },
    { immediate: true }
);

useSeoMeta({
  title: setting.websiteName + ' - ' + setting.description,
  description: setting.description,
  ogTitle: setting.websiteName + ' - ' + setting.description,
  ogDescription: setting.description,
  ogImage: setting.websiteIcon || '/assets/favicon.svg',
  twitterCard: 'summary',
  twitterTitle: setting.websiteName + ' - ' + setting.description,
  twitterDescription: setting.description,
  twitterImage: setting.websiteIcon || '/assets/favicon.svg'
})
</script>

<template>
  <div>
    <div class="container">
      <div style="margin: 15px 0">
<!--        <n-card :bordered="false" :content-style="{padding: '20px'}">-->
<!--          <common-view-md :content="setting.placard as string" />-->
<!--        </n-card>-->
        <div style="margin-bottom: 15px">
          <n-card
              v-if="setting.homeCarouselMode === 1"
              :bordered="false"
              :content-style="{ padding: '20px' }"
          >
            <common-view-md
                v-if="setting.placard"
                :content="setting.placard as string"
            />
            <n-empty v-else description="首页公告暂未配置" />
          </n-card>
          <desktop-common-home-carousel v-else />
        </div>
        <n-row v-if="!gridMode" gutter="15" style="display: block;">
          <n-col :span="7" class="sticky">
            <n-card :bordered="false" :segmented="{
            content: true,
            footer: 'soft'
          }" :header-style="{ padding: '20px' }" :content-style="{ padding: 0 }"
                    style="max-height: calc(100vh - 114px);">
              <template #header>
                <n-form ref="formRef" size="large" style="min-width: 100%;">
                  <n-input-group>
                    <n-input @input="onSearch" type="text" size="large" placeholder="搜索您需要的产品" clearable />
                  </n-input-group>
                </n-form>
              </template>
              <div v-if="isLoading" class="home-side-skeleton">
                <n-skeleton v-for="i in 5" :key="i" text style="margin: 14px 20px;" />
              </div>
              <div v-else-if="filteredClassifyList.length >= 1">
                <n-scrollbar style="max-height: calc(100vh - 270px);">
                  <div v-for="item in filteredClassifyList" :key="item.classifyId" class="nav-item"
                       :class="{ active: activeItem === item.classifyId, disabled: activeItem === item.classifyId }"
                       @click.prevent="activeItem !== item.classifyId && scrollToElement(item.classifyId as unknown as string)">
                    <div class="cover">
                      <van-image :width="25" :height="25" round :icon-size="12" fit="cover" style="border-radius: 5px"
                                 :src="item.icon as string" :lazy-load="true">
                        <template v-slot:loading>
                          <van-loading type="spinner" size="12" />
                        </template>
                      </van-image>
                    </div>
                    <div class="nav-cell__title">
                      <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center' }">
                        <n-ellipsis :line-clamp="1" :tooltip="false">
                          {{ item.name }}
                        </n-ellipsis>
                      </div>
                      <div>
                        <n-tag :bordered="true" size="small" type="success">
                          {{ item.productCount }} 个商品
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
          </n-col>
          <n-col :span="17">
            <div v-if="isLoading" class="home-main-skeleton">
              <n-card v-for="i in 2" :key="i" :bordered="false" style="margin-bottom: 15px;">
                <n-skeleton text :repeat="4" style="margin: 20px;" />
              </n-card>
            </div>
            <div v-else-if="filteredClassifyList.length >= 1">
              <n-card v-for="item in filteredClassifyList" :id="item.classifyId" :key="item.classifyId" :title="item.name"
                      :bordered="false" :segmented="{
                content: true,
                footer: 'soft'
              }" :header-style="{ padding: '13px 20px' }" :content-style="{ padding: 0 }">
                <template #header-extra>
                  <n-tag :bordered="true" size="small" type="success">
                    {{ item.productCount }} 个商品
                  </n-tag>
                </template>
                <nuxt-link class="bomaos-cell clickable" :style="{ padding: '20px' }" v-for="product in item.products"
                           :key="product.productId" :to="'/product/' + product.uniqueLink">
                  <div style="margin-right: 15px; display: inherit;">
                    <van-image :width="85" :height="85" round fit="cover"
                               style="border-radius: 5px; background-color: rgba(0, 0, 0, 0.05); display: block;"
                               :src="product.coverImage as string" :lazy-load="true">
                      <template v-slot:loading>
                        <van-loading type="spinner" size="40" />
                      </template>
                    </van-image>
                  </div>
                  <div class="bomaos-cell__title">
                    <div class="title">
                    <span class="name" :style="{ fontSize: '18px' }">
                      <n-ellipsis :line-clamp="2" :tooltip="false">
                        <n-highlight :text="product.name" :patterns="searchQuery" />
                      </n-ellipsis>
                    </span>
                      <div style="margin-top: 2px; color: #999; line-height: 1.5;">
                        <n-ellipsis :line-clamp="1" :tooltip="false">
                          <n-highlight :text="product.description" :patterns="searchQuery" />
                        </n-ellipsis>
                      </div>
                    </div>
                    <div class="bomaos-cell__label" style="margin-top: 5px">
                      <n-space :size="0" style="align-items: center;">
                        <div class="action">
                          <span style="margin-right: 5px;">价格:</span>
                          <span style="color: var(--bomaos-color-danger); font-weight: bold">
                          {{ (product.skuCount ?? product.categoryCount ?? 0) <= 1
                              ? Number(product.price ?? 0).toFixed(2)
                              : (product.skuCount ?? product.categoryCount ?? 0) >= 2
                                  ? (product.minPrice != null && product.maxPrice != null && Number(product.minPrice).toFixed(2) === Number(product.maxPrice).toFixed(2)
                                      ? Number(product.minPrice).toFixed(2)
                                      : product.minPrice != null && product.maxPrice != null
                                          ? Number(product.minPrice).toFixed(2) + ' ~ ' + Number(product.maxPrice).toFixed(2)
                                          : Number(product.price ?? 0).toFixed(2))
                                  : Number(product.price ?? product.minPrice ?? 0).toFixed(2)
                            }}
                        </span>
                        </div>
                        <n-divider vertical />
                        <div class="action">
                          <n-tag size="small" :bordered="false" :type="getShippingTypeTagType(product.shippingType)">
                            {{ getShippingTypeName(product.shippingType) }}
                          </n-tag>
                        </div>
                        <n-divider vertical />
                        <div class="action">
                          <span>库存: </span>
                          <span style="margin-left: 5px; color: var(--bomaos-color-primary)">{{ product.unusedCount
                            }}</span>
                        </div>
                      </n-space>
                    </div>
                  </div>
                </nuxt-link>
              </n-card>
            </div>
            <desktop-common-empty v-else description="暂无商品" height="350px" :is-button="false">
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
          </n-col>
        </n-row>
        <desktop-home-product-grid v-else />
      </div>
    </div>
    <desktop-common-home-feature v-if="setting.showHomeReviews !== 0" />
  </div>
</template>

<style scoped lang="less">
.bg-half {
  border-bottom: 1px solid var(--bomaos-gray-3);
  padding: 20px 0;
  background-color: var(--bomaos-background-color);
}

/* 快捷导航 */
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

  &.disabled {
    pointer-events: none;
    /* 禁止点击 */
  }

  .cover {
    width: 25px;
    display: flex;
    align-items: center;
  }

  .nav-cell__title {
    margin-left: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
}

:deep(.n-card) {
  margin-bottom: 15px;

  &:last-child {
    margin-bottom: 0px;
  }
}

.bomaos-cell {
  position: relative;
  display: flex;
  box-sizing: border-box;
  width: 100%;
  padding: 20px;
  overflow: hidden;
  color: #000000;
  font-size: 14px;
  line-height: 24px;
  border-bottom: 1px solid #f0f0f0;

  &:nth-last-child(1) {
    border-bottom: 0px solid transparent;
  }

  &:hover {
    background-color: #f5f5f561;
  }
}

html.van-theme-dark .bomaos-cell {
  color: var(--bomaos-gray-8);
  border-bottom-color: #45494a;

  &:hover {
    background-color: rgba(255, 255, 255, 0.06);
  }
}

.bomaos-cell--clickable {
  cursor: pointer;
}

.bomaos-cell__title,
.bomaos-cell__value {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  .title {
    display: flex;
    flex-direction: column;

    .name {
      span {
        font-weight: 600;
        font-size: 16px;
      }
    }
  }
}

.bomaos-cell__label {
  margin-top: 0;
  color: var(--bomaos-text-color-2);
  font-size: 12px;
  line-height: 18px;

  .action {
    font-size: 15px;
    display: flex;
    align-items: center;
  }
}

.bomaos-cell__value {
  position: relative;
  overflow: hidden;
  color: var(--bomaos-text-color-2);
  text-align: right;
  vertical-align: middle;
  word-wrap: break-word;
}

.van-icon {
  position: relative;
  display: inline-block;
  font: 14px/1 vant-icon;
  font-size: inherit;
  text-rendering: auto;
  -webkit-font-smoothing: antialiased;
}

.bomaos-cell__left-icon,
.bomaos-cell__right-icon {
  height: 24px;
  font-size: 16px;
  line-height: 24px;
}

.bomaos-cell__right-icon {
  margin-left: 4px;
  color: #969799;
}

/* 深色主题下分类/价格项：去掉浅灰选中底，改为品牌色薄底 + 提亮文字 */
html.van-theme-dark .nav-item {
  &:hover {
    background-color: rgba(255, 255, 255, 0.06);
  }

  &.active {
    background-color: rgba(245, 108, 108, 0.18);
    background-color: color-mix(in srgb, var(--bomaos-color-primary) 18%, transparent);
    color: #f7b1b1;
    color: color-mix(in srgb, var(--bomaos-color-primary) 60%, #ffffff);
  }
}
</style>