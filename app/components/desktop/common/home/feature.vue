<script setup lang="ts">
// 用户评论数据
import {ref} from "vue";
import {resolveHomeReviews} from "~/utils/home-reviews";
import {useSettingStore} from "~/store/useSettingStore";

// 轮播图当前索引
const carouselActiveIndex = ref(0);
// 轮播图引用
const carousel = ref<any>(null);

const settingStore = useSettingStore();
const reviews = computed(() =>
  resolveHomeReviews(settingStore.setting?.homeReviewConfig)
);

// 生成星级评分显示
const getRatingStars = (rating: number) => {
  return Array(5).fill(0).map((_, index) => index < rating);
};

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

// 上一张轮播图
const prevSlide = () => {
  if (carousel.value) {
    carousel.value.prev();
  }
};

// 下一张轮播图
const nextSlide = () => {
  if (carousel.value) {
    carousel.value.next();
  }
};
</script>

<template>
  <!-- Features -->
  <div v-if="reviews.length" class="features-section">
    <div class="container">
      <h2 class="reviews-title">客户的评价</h2>
      <div class="carousel-container">
        <n-carousel
            ref="carousel"
            :slides-per-view="3"
            :space-between="20"
            :loop="true"
            draggable
            autoplay
            @update:current-index="handleCarouselChange"
            :show-dots="false"
            class="reviews-carousel"
        >
          <div v-for="review in reviews" :key="review.id" class="review-card">
            <div class="review-header">
              <div class="user-info">
                <img
                    :src="review.avatar || '/assets/images/avatars/avatar1.jpeg'"
                    :alt="review.username"
                    class="user-avatar"
                >
                <div class="user-details">
                  <h3 class="user-name">{{ review.username }}</h3>
                  <div class="rating">
                      <span
                          v-for="(isFilled, index) in getRatingStars(review.rating)"
                          :key="index"
                          :class="['star', isFilled ? 'filled' : 'empty']"
                      >
                        ★
                      </span>
                  </div>
                </div>
              </div>
              <div v-if="review.date" class="review-date">{{ review.date }}</div>
            </div>
            <p class="review-comment">{{ review.comment }}</p>
          </div>
        </n-carousel>
        
        <!-- 左侧按钮 -->
        <div class="carousel-arrow carousel-arrow-prev" @click="prevSlide">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 19L8 12L15 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        
        <!-- 右侧按钮 -->
        <div class="carousel-arrow carousel-arrow-next" @click="nextSlide">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 5L16 12L9 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
      
      <!-- 轮播指示点 -->
      <div v-if="reviews.length > 3" class="carousel-dots-container">
        <div class="n-carousel__dots n-carousel__dots--line">
          <div
              class="n-carousel__dot"
              v-for="index of (reviews.length - 2)"
              :key="index"
              :class="{ ['n-carousel__dot--active']: carouselActiveIndex === index - 1 }"
              @click="handleDotClick(index - 1)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">

/* Features section */
.features-section {
  background-color: var(--bomaos-background-color);
  padding: 35px 0;
}

.reviews-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--bomaos-gray-8);
  text-align: center;
  margin-bottom: 30px;
}

.reviews-carousel {
  padding: 10px 0;

  /*
   * n-carousel 的 slides-per-view 依赖客户端测量容器宽度后才写入行内宽度。
   * SSR 阶段没有行内宽度，slide 默认 width:100%，会出现“一张卡片占满整行，
   * 水合后才变成三张”的跳动。这里按同样的公式给 CSS 兜底宽度，
   * 水合后 Naive 写入的行内宽度会覆盖它（两者数值一致）。
   */
  :deep(.n-carousel__slide) {
    width: calc((100% - 40px) / 3);
    margin-right: 20px;
  }
}

.review-card {
  background-color: var(--bomaos-gray-2);
  border: 1px solid var(--bomaos-gray-4);
  border-radius: 8px;
  padding: 20px;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.review-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
}

.user-info {
  display: flex;
  align-items: center;
}

.user-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--bomaos-gray-3);
}

.user-details {
  margin-left: 12px;
}

.user-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--bomaos-gray-8);
  margin: 0 0 5px;
}

.rating {
  display: flex;
}

.star {
  color: var(--bomaos-gray-4);
  font-size: 16px;

  &.filled {
    color: var(--bomaos-edg-color-7);
  }
}

.review-date {
  font-size: 12px;
  color: var(--bomaos-gray-6);
}

.review-comment {
  font-size: 14px;
  line-height: 1.6;
  color: var(--bomaos-gray-7);
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  flex-grow: 1;
}

/* 轮播指示点容器 */
.carousel-dots-container {
  display: flex;
  justify-content: center;
  width: 100%;
  margin-top: 25px;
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
    background-color: hsla(0, 0%, 24%, 0.3);
    cursor: pointer;
    transition: width .3s cubic-bezier(.4, 0, .2, 1), box-shadow .3s cubic-bezier(.4, 0, .2, 1), background-color .3s cubic-bezier(.4, 0, .2, 1);
    outline: none;
    margin: 0 4px;

    &.n-carousel__dot--active {
      background-color: var(--bomaos-background-transparent-8) !important;
    }
  }
}

/* 轮播容器样式 */
.carousel-container {
  position: relative;
}

/* 轮播箭头按钮样式 */
.carousel-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  background-color: var(--bomaos-background-color);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  transition: all 0.2s ease;
  
  svg {
    width: 20px;
    height: 20px;
    color: var(--bomaos-gray-7);
  }
  
  &:hover {
    background-color: var(--bomaos-background-3);
    
    svg {
      color: var(--bomaos-white);
    }
  }
}

.carousel-arrow-prev {
  left: -20px;
}

.carousel-arrow-next {
  right: -20px;
}
</style>