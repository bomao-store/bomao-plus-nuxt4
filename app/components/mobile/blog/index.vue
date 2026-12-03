<script setup lang="ts">
import type {CategoryArticleDto} from "~/api/content/article-category/model";
import {listArticles} from "~/api/content/article";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useSettingStore} from "~/store/useSettingStore";

const setting = useSettingStore().setting as StoreSetting;

const active = ref(0);
const CategoryArticleList = ref<CategoryArticleDto[]>([]);

await useAsyncData("read_article_list", async () => listArticles()).then((d) => {
  CategoryArticleList.value = (d.data.value ?? []) as CategoryArticleDto[];
})

/*
 * 为什么不用 van-tabs：
 * Vant 的 Tabs 依赖子组件在 setup 阶段注册，而 SSR 是单次渲染，
 * 服务端 HTML 里拿不到 tab 标题和内容，刷新时会先白屏再在客户端补出来。
 * Naive UI 的 n-tabs 支持 SSR，配合 display-directive="show"
 * 可以把所有分类内容都输出到服务端 HTML 中。
 */

/* 兼容原 Vant tabs 的左右滑动切换 */
let touchStartX = 0;
let touchStartY = 0;
let swipeTracking = false;
const SWIPE_THRESHOLD = 60;

const onTouchStart = (event: TouchEvent) => {
  // 在标签栏上滑动不切换，交给标签栏自身滚动
  swipeTracking = !(event.target as HTMLElement | null)?.closest('.n-tabs-nav');
  const touch = event.touches[0];
  if (!swipeTracking || !touch) {
    return;
  }
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
};

const onTouchEnd = (event: TouchEvent) => {
  if (!swipeTracking) {
    return;
  }
  swipeTracking = false;
  const touch = event.changedTouches[0];
  if (!touch) {
    return;
  }
  const deltaX = touch.clientX - touchStartX;
  const deltaY = touch.clientY - touchStartY;
  // 只处理明显的水平滑动，避免影响纵向滚动
  if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) {
    return;
  }
  const max = CategoryArticleList.value.length - 1;
  if (deltaX < 0 && active.value < max) {
    active.value += 1;
  } else if (deltaX > 0 && active.value > 0) {
    active.value -= 1;
  }
};

const tabsStyle = {
  '--n-tab-font-size': '17px',
  '--n-tab-gap': '16px',
  '--n-tab-padding': '16px 0',
  '--n-tab-font-weight-active': '600',
  '--n-tab-text-color': 'var(--bomaos-gray-7)',
  '--n-tab-text-color-active': 'var(--bomaos-color-primary)',
  '--n-tab-text-color-hover': 'var(--bomaos-color-primary)',
  '--n-bar-color': 'var(--bomaos-color-primary)',
  '--n-pane-padding-top': '0px'
};

useHead({
  title: '我的帮助 - ' + setting.websiteName,
  meta: [
    { name: 'Keywords', content: setting.keywords },
    { name: 'description', content: setting.description },
  ],
})
</script>

<template>
  <div>
    <n-card :bordered="false" :content-style="{padding: '20px'}" style="border-bottom: var(--bomaos-border-color);">
      <common-view-md :content="setting.helpDescription as string" />
    </n-card>
    <div
        class="blog-tabs-sticky"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
    >
      <n-tabs
          v-model:value="active"
          type="line"
          :bar-width="20"
          :tabs-padding="12"
          :center-active-tab="true"
          :style="tabsStyle"
      >
        <n-tab-pane
            v-for="(item, index) in CategoryArticleList"
            :key="item.id ?? index"
            :name="index"
            :tab="item.name"
            display-directive="show"
        >
          <div style="margin: 15px">
            <n-card
                :bordered="false"
                :segmented="{
                    content: true,
                    footer: 'soft'
                  }"
                :content-style="{padding: 0}"
            >
              <mobile-blog-article-item v-for="article in item.articleDtoList" :key="article.id" :article="article"/>
            </n-card>
          </div>
        </n-tab-pane>
      </n-tabs>
    </div>
  </div>
</template>

<style scoped lang="less">
.bomaos_article_header {
  padding: 25px 20px;
  background-color: var(--bomaos-color-primary);
}

/*
 * 页面滚动发生在 n-layout 的内容容器里（顶部从 header 下方 66px 开始），
 * 所以 sticky 的 top 取 0，就能贴在站点头部下方。
 * 注意 sticky 只能加在标签栏上：外层包裹了 n-tabs 的全部面板，
 * 容器太高会被 sticky 的包含块限制住，反而粘不住。
 */
.blog-tabs-sticky {
  :deep(.n-tabs-nav) {
    position: sticky;
    top: 0;
    z-index: 10;
    background: var(--bomaos-background-color);
  }

  :deep(.n-tabs-bar) {
    height: 3px;
    border-radius: 3px;
  }
}
</style>