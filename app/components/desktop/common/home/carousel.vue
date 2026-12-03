<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useHomeCarousel } from '~/composables/useHomeCarousel';

const { items: carouselItems } = useHomeCarousel();

/*
 * 服务端渲染时先关闭 loop：
 * Naive Carousel 的 loop 会在首尾各复制一张 slide，但 SSR 阶段还拿不到
 * slide 宽度，初始 transform 只能为 0，于是首屏会先显示被 prepend 的
 * 最后一张，水合后才跳回第一张。关闭 loop 可保证首屏就是第一张，
 * 挂载后再开启以保留无限轮播。
 */
const loopEnabled = ref(false);
onMounted(() => {
  loopEnabled.value = true;
});

// 轮播图当前索引
const carouselActiveIndex = ref(0);

// 轮播图引用
const carousel = ref<any>(null);

// 轮播图切换处理函数
const handleCarouselChange = (currentIndex: number) => {
  carouselActiveIndex.value = currentIndex;
};

// 点击指示点切换轮播图
const handleDotClick = (index: number) => {
  carouselActiveIndex.value = index;
  // 通过ref调用轮播图的to方法切换幻灯片
  if (carousel.value) {
    carousel.value.to(index);
  }
};

// 数据变化后避免索引越界
watch(carouselItems, (items) => {
  if (carouselActiveIndex.value >= items.length) {
    carouselActiveIndex.value = 0;
  }
});
</script>

<template>
  <div v-if="carouselItems.length" class="carousel-card">
    <div class="carousel-copy">
      <div class="stack_stack__iZkUS stack customer-carousel_carouselWrapper__CdXaC" data-version="v1"
           style="--stack-flex: initial; --stack-direction: column; --stack-align: stretch; --stack-justify: flex-start; --stack-padding: 0px; --stack-gap: 0px;">
          <n-carousel
              ref="carousel"
              draggable
              autoplay
              :loop="loopEnabled"
              :interval="5000"
              style="border-radius: 8px;"
              @update:current-index="handleCarouselChange"
              :show-dots="false"
          >
            <div
                v-for="(item, index) in carouselItems"
                :key="item.id ?? index"
                class="flex h-full"
                style="cursor: pointer;"
            >
              <div class="m-auto text-center dark:text-white">
                <p class="text-body">{{ item.subtitle }}</p>
                <h2 class="display-4" style="margin-bottom: 15px">{{ item.title }}</h2>
                <h3 style="margin-bottom: 35px; color: var(--bomaos-text-color-3)">{{ item.info }}</h3>
                <a class="doro-rebate" :href="item.link || '#'">
                  <span style="vertical-align:middle;">立即购买</span>
                  <svg style="vertical-align:middle;margin-left:5px;" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="63708" width="20" height="20"><path d="M524.501333 225.834667a42.666667 42.666667 0 0 1 60.330667 0l256 256a42.666667 42.666667 0 0 1 0 60.330666l-256 256a42.666667 42.666667 0 1 1-60.330667-60.330666L707.669333 554.666667H213.333333a42.666667 42.666667 0 1 1 0-85.333334h494.336l-183.168-183.168a42.666667 42.666667 0 0 1 0-60.330666z" fill="#fff" p-id="63709" data-v-af122115=""></path></svg>
                </a>
              </div>
            </div>
          </n-carousel>
        </div>
    </div>

    <div class="product-image-showcase">
          <transition name="showcase-slide">
            <img
                :key="carouselActiveIndex"
                :src="carouselItems[carouselActiveIndex]?.image"
                :alt="carouselItems[carouselActiveIndex]?.title || ''"
                class="product-showcase-image"
            />
          </transition>
        </div>

    <!-- 斜切品牌光带：随轮播切换重新挂载，触发扫光 -->
    <div
        :key="'accent-' + carouselActiveIndex"
        class="diagonal-accent"
        aria-hidden="true"
    />

    <!-- 轮播指示点 -->
    <div class="carousel-dots-container">
      <div class="n-carousel__dots n-carousel__dots--line">
        <div
            class="n-carousel__dot"
            v-for="index of carouselItems.length"
            :key="index"
            :class="{ ['n-carousel__dot--active']: carouselActiveIndex === index - 1 }"
            @click="handleDotClick(index - 1)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.customer-carousel_carouselWrapper__CdXaC {
  --fade-out-px: 128px;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, white var(--fade-out-px), white calc(100% - var(--fade-out-px)), transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0, white var(--fade-out-px), white calc(100% - var(--fade-out-px)), transparent 100%);
  width: 100%;
  height: 100%;

  .customer-carousel_carousel__sYYFB {
    --copies: 3;
    --gap: 56px;
    width: 100%;
    position: relative;
    display: grid;
    place-items: center;
    overflow: hidden;
    left: 0;
    top: 0;

    .customer-carousel_track__ah5pV {
      will-change: transform;
      width: 100%;
      z-index: -2;
      animation: customer-carousel_scroll____eGr linear infinite;
      display: flex;
      gap: 56px;

      .customer-carousel_slides__i7hEv {
        margin-top: 0;
        display: inline-flex;
        justify-content: space-between;
        gap: 56px;

        li {
          width: 160px;
          list-style: none;
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;

          &>* {
            animation: customer-carousel_mount-li__apFfU 1s ease-in-out forwards;
          }
        }
      }
    }
  }
}

@keyframes customer-carousel_mount-li__apFfU {
  0% {
    opacity: 0
  }

  to {
    opacity: 1
  }
}

@keyframes customer-carousel_scroll____eGr {
  0% {
    transform: translateZ(0)
  }

  to {
    transform: translate3d(calc(100% / var(--copies) * -1),0,0)
  }
}

.doro-rebate {
  backdrop-filter: blur(8px);
  background-color: var(--bomaos-background-3);
  border: 1px solid hsla(0, 0%, 39%, 0.34);
  border-radius: 9999px;
  color: var(--bomaos-white);
  padding: 0 20px;
  line-height: 38px;
  font-size: 14px;
  display: inline-block;
  text-align: center;
  font-weight: 600;
  white-space: nowrap;
  transition: color .25s, border-color .25s, background-color .25s;
  cursor: pointer;
}
.flex {
  display: flex;
}

.h-full {
  height: 100%;
}

.m-auto {
  margin: auto;
}
.text-center {
  text-align: center;
}

.text-xl {
  font-size: 1.25rem;
  line-height: 1.75rem;
}

.n-carousel {
  position: relative;
  width: 100%;
  height: 100%;
  touch-action: pan-y;
  overflow: hidden;
}

.n-carousel .n-carousel__slides {
  display: flex;
  width: 100%;
  height: 100%;
  transition-timing-function: cubic-bezier(.4, 0, .2, 1);
  transition-property: transform;
}

.n-carousel .n-carousel__slides .n-carousel__slide {
  flex-shrink: 0;
  position: relative;
  width: 100%;
  height: 100%;
  outline: none;
  overflow: hidden;
}

.n-carousel .n-carousel__dots {
  position: absolute;
  display: flex;
  flex-wrap: nowrap;
}

.n-carousel.n-carousel--bottom .n-carousel__dots {
  transform: translateX(-50%);
  bottom: 0px;
  left: 50%;
}

.n-carousel .n-carousel__dots.n-carousel__dots--line .n-carousel__dot {
  border-radius: 9999px;
  width: 16px;
  height: 4px;
  background-color: rgba(87, 76, 76, 0.3);
  cursor: pointer;
  transition: width .3s cubic-bezier(.4, 0, .2, 1), box-shadow .3s cubic-bezier(.4, 0, .2, 1), background-color .3s cubic-bezier(.4, 0, .2, 1);
  outline: none;
}

.n-carousel.n-carousel--bottom .n-carousel__dots.n-carousel__dots--line .n-carousel__dot {
  margin: 0 4px;
}

.n-carousel__dots .n-carousel__dot--active {
  background-color: rgba(0,0,0,.8)!important;
}

/* 轮播图内文本样式 */
.text-body {
  font-size: 16px;
  color: rgba(0, 0, 0, 0.6);
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 500;
}

html.van-theme-dark .text-body {
  color: var(--bomaos-gray-7);
}

.display-4 {
  font-size: 32px;
  font-weight: 700;
  color: var(--bomaos-gray-8);
  margin-bottom: 20px;
  line-height: 1.2;
}

/* 轮播卡片：左文案 50%，右图片绝对定位铺满 */
.carousel-card {
  /* 高度和角度只改这两个变量，斜切跨度会自动联动 */
  --card-height: 320px;
  --diagonal-angle: 35deg;
  /* 水平跨度 = 高度 * tan(35°) */
  --diagonal-run: calc(var(--card-height) * tan(var(--diagonal-angle)));
  /* 半跨度：让斜切以中线为中心左右各偏一半 */
  --diagonal-half: calc(var(--diagonal-run) / 2);

  position: relative;
  height: var(--card-height);
  background: var(--bomaos-background-color);
  border-radius: 5px;
  overflow: hidden;

  /* 左侧极淡的品牌色光晕，避免大面积白底显得空 */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }
}

.carousel-copy {
  position: relative;
  z-index: 2;
  width: 50%;
  height: 100%;
  padding-left: 7.5px;
  padding-right: 20px;
  box-sizing: border-box;
}

/* 产品展示图 */
.product-image-showcase {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  /* 以中线为中心左右各偏移斜切跨度的一半： */
  /* 顶部边界 = 50% + 94.5px，底部边界 = 50% - 94.5px */
  left: calc(50% - var(--diagonal-half));
  z-index: 1;
  overflow: hidden;
  clip-path: polygon(var(--diagonal-run) 0, 100% 0, 100% 100%, 0 100%);
}

.product-showcase-image {
  /* 绝对定位，切换时新旧图片可以同时存在并左右滑动 */
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 斜切品牌光带：沿 35° 分割线，宽度 14px */
.diagonal-accent {
  position: absolute;
  top: 0;
  /* 顶部中心对齐斜切线上边界（50% + 94.5px） */
  left: calc(50% + var(--diagonal-half) - 7px);
  width: 14px;
  height: 100%;
  /* 与分割线同角度向下倾斜，底部正好对齐 50% - 半跨度 */
  transform: skewX(calc(var(--diagonal-angle) * -1));
  transform-origin: top left;
  z-index: 2;
  pointer-events: none;
  overflow: hidden;
  opacity: 0.9;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(245, 108, 108, 0.65) 18%,
    #ff9a9a 50%,
    rgba(245, 108, 108, 0.65) 82%,
    transparent 100%
  );
  filter: drop-shadow(0 0 7px rgba(245, 108, 108, 0.45));

  /* 切换轮播时沿光带从上到下扫过一道高光 */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      transparent 0%,
      rgba(255, 255, 255, 0.85) 48%,
      transparent 100%
    );
    transform: translateY(-100%);
    animation: diagonal-sweep 1.6s ease-out;
  }
}

/* 图片切换：新图从右侧滑入，旧图向左侧滑出 */
.showcase-slide-enter-active,
.showcase-slide-leave-active {
  transition: transform 0.6s cubic-bezier(0.22, 0.61, 0.36, 1);
  will-change: transform;
}

.showcase-slide-enter-from {
  transform: translate3d(100%, 0, 0);
}

.showcase-slide-leave-to {
  transform: translate3d(-100%, 0, 0);
}

@keyframes diagonal-sweep {
  0% {
    transform: translateY(-100%);
    opacity: 0;
  }
  12% {
    opacity: 1;
  }
  88% {
    opacity: 1;
  }
  100% {
    transform: translateY(100%);
    opacity: 0;
  }
}

/* 轮播指示点容器：放在左侧文案区域内，避免压在右侧图片上 */
.carousel-dots-container {
  display: flex;
  justify-content: center;
  width: 50%;
  position: absolute;
  left: 0;
  bottom: 20px;
  z-index: 3;
}

/* 修改现有轮播指示点样式 */
.n-carousel__dots {
  position: relative;
  transform: none;
  display: flex;
  flex-wrap: nowrap;

  &.n-carousel__dots--line .n-carousel__dot {
    border-radius: 9999px;
    width: 16px;
    height: 4px;
    background-color: rgba(0, 0, 0, 0.15);
    cursor: pointer;
    transition: width .3s cubic-bezier(.4, 0, .2, 1), box-shadow .3s cubic-bezier(.4, 0, .2, 1), background-color .3s cubic-bezier(.4, 0, .2, 1);
    outline: none;
    margin: 0 4px;

    &:hover {
      background-color: rgba(0, 0, 0, 0.3);
    }

    &.n-carousel__dot--active {
      background-color: var(--bomaos-color-primary, #F56C6C) !important;
    }
  }
}

/* 尊重系统的减少动态效果设置 */
@media (prefers-reduced-motion: reduce) {
  .diagonal-accent::after {
    animation: none;
  }

  .showcase-slide-enter-active,
  .showcase-slide-leave-active {
    transition: none;
  }
}

</style>