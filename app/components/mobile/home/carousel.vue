<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useHomeCarousel } from '~/composables/useHomeCarousel';

const { items } = useHomeCarousel();

const carousel = ref<any>(null);
const activeIndex = ref(0);

/*
 * 与桌面端一致：SSR 阶段先关闭 loop，避免 Naive Carousel 在首尾插入的
 * 克隆 slide 导致首屏先显示最后一张，挂载后再开启无限轮播。
 */
const loopEnabled = ref(false);
onMounted(() => {
  loopEnabled.value = true;
});

const handleChange = (index: number) => {
  activeIndex.value = index;
};

const goTo = (index: number) => {
  activeIndex.value = index;
  carousel.value?.to(index);
};

watch(items, (list) => {
  if (activeIndex.value >= list.length) {
    activeIndex.value = 0;
  }
});
</script>

<template>
  <div v-if="items.length" class="m-carousel-card">
    <n-carousel
        ref="carousel"
        draggable
        autoplay
        :interval="5000"
        :loop="loopEnabled"
        :show-dots="false"
        @update:current-index="handleChange"
    >
      <nuxt-link
          v-for="(item, index) in items"
          :key="item.id ?? index"
          :to="item.link || '/'"
          class="m-slide"
      >
        <img
            v-if="item.image"
            class="m-slide-bg"
            :src="item.image"
            :alt="item.title || ''"
            decoding="async"
        >
        <div class="m-slide-shade" aria-hidden="true" />
        <div class="m-slide-body">
          <p v-if="item.subtitle" class="m-subtitle">{{ item.subtitle }}</p>
          <h2 class="m-title">{{ item.title }}</h2>
          <p v-if="item.info" class="m-info">{{ item.info }}</p>
          <span class="m-cta">
            立即购买
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        </div>
      </nuxt-link>
    </n-carousel>

    <div v-if="items.length > 1" class="m-dots" role="tablist" aria-label="轮播图切换">
      <button
          v-for="index in items.length"
          :key="index"
          type="button"
          class="m-dot"
          :class="{ 'is-active': activeIndex === index - 1 }"
          :aria-label="`第 ${index} 张`"
          @click.prevent.stop="goTo(index - 1)"
      />
    </div>
  </div>
</template>

<style scoped lang="less">
.m-carousel-card {
  position: relative;
  width: 100%;
  aspect-ratio: 1.75 / 1;
  min-height: 230px;
  overflow: hidden;
  /* 与首页渐变导航衔接，图片加载前也有完整顶部色块 */
  background: linear-gradient(180deg, #8A2B2B 0%, #3B1010 100%);

  :deep(.n-carousel) {
    height: 100%;
  }

  :deep(.n-carousel__slide) {
    height: 100%;
  }
}

.m-slide {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.m-slide-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.m-slide-shade {
  position: absolute;
  inset: 0;
  background:
      linear-gradient(180deg, rgba(58, 12, 12, 0.55) 0%, rgba(58, 12, 12, 0) 38%),
      linear-gradient(
          90deg,
          rgba(14, 11, 20, 0.8) 0%,
          rgba(14, 11, 20, 0.45) 48%,
          rgba(14, 11, 20, 0.08) 100%
      );
}

.m-slide-body {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16px;
  color: #fff;
  z-index: 1;
}

.m-subtitle {
  margin: 0 0 4px;
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.82);
}

.m-title {
  margin: 0;
  font-size: 21px;
  line-height: 1.25;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.m-info {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.82);
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.m-cta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 10px;
  height: 30px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;

  svg {
    width: 15px;
    height: 15px;
  }
}

.m-dots {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 5px;
}

.m-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  transition: width 0.25s, background-color 0.25s;

  &.is-active {
    width: 16px;
    background: #fff;
  }
}
</style>
