<script setup lang="ts">
import { computed } from 'vue';
import { useSettingStore } from '~/store/useSettingStore';
import { resolveHomeReviews } from '~/utils/home-reviews';

const settingStore = useSettingStore();

const services = computed(() =>
  parseJsonArray<{ name?: string; summary?: string; icon?: string }>(
    settingStore.setting?.storeServiceConfig
  ).slice(0, 4)
);

const isSafeImageUrl = (value?: string) => {
  const url = String(value ?? '').trim();
  return /^https?:\/\//i.test(url) || url.startsWith('/');
};

const workTime = computed(() =>
  parseJsonObject<{ operatingHours?: string; weekends?: string; description?: string }>(
    settingStore.setting?.workTimeConfig
  )
);

const workTimeLines = computed(() =>
  [workTime.value.operatingHours, workTime.value.weekends, workTime.value.description]
    .filter((line): line is string => !!line?.trim())
);

const customerServices = computed(() =>
  parseJsonArray<{ label?: string; name?: string; url?: string }>(
    settingStore.setting?.customerServiceConfig
  )
);

const isSafeHref = (url?: string) => /^(https?:|mailto:|tel:)/i.test(String(url ?? '').trim());

const icpNumber = computed(() =>
  String(settingStore.setting?.icpNumber ?? '').trim()
);
const policeNumber = computed(() =>
  String(settingStore.setting?.policeNumber ?? '').trim()
);
const icpHref = computed(() => {
  const url = String(settingStore.setting?.icpLink ?? '').trim();
  return /^https?:\/\//i.test(url) ? url : 'https://beian.miit.gov.cn/';
});
const policeHref = computed(() => {
  const url = String(settingStore.setting?.policeLink ?? '').trim();
  return /^https?:\/\//i.test(url) ? url : 'https://beian.mps.gov.cn/';
});
const hasCopyright = computed(
  () =>
    !!(
      settingStore.setting?.websiteName
      || icpNumber.value
      || policeNumber.value
    )
);

const getRatingStars = (rating: number) =>
  Array.from({ length: 5 }, (_, index) => index < rating);

const reviews = computed(() =>
  resolveHomeReviews(settingStore.setting?.homeReviewConfig)
);

const year = new Date().getFullYear();
</script>

<template>
  <div class="m-home-extra">
    <!-- 服务保障 -->
    <section v-if="services.length" class="m-panel">
      <h2 class="m-panel-title">服务保障</h2>
      <div class="m-service-grid">
        <div v-for="(item, index) in services" :key="index" class="m-service">
          <img
            v-if="isSafeImageUrl(item.icon)"
            class="m-service-icon-img"
            :src="item.icon"
            :alt="item.name || ''"
          />
          <span v-else class="m-service-icon" aria-hidden="true">
            <svg v-if="index === 0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4Zm-1.2 13.2-3-3 1.4-1.4 1.6 1.6 3.9-3.9 1.4 1.4-5.3 5.3Z"/>
            </svg>
            <svg v-else-if="index === 1" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>
            </svg>
            <svg v-else-if="index === 2" viewBox="0 0 24 24" fill="currentColor">
              <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2Zm2 5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="currentColor">
              <path d="m12 2 2.9 6.2 6.6.9-4.8 4.7 1.2 6.6L12 17.3l-5.9 3.1 1.2-6.6-4.8-4.7 6.6-.9L12 2Z"/>
            </svg>
          </span>
          <div class="m-service-text">
            <h3>{{ item.name }}</h3>
            <p>{{ item.summary }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 客户评价 -->
    <section
        v-if="settingStore.setting?.showHomeReviews !== 0 && reviews.length"
        class="m-panel"
    >
      <h2 class="m-panel-title">客户的评价</h2>
      <div class="m-review-track">
        <article v-for="review in reviews" :key="review.id" class="m-review-card">
          <header class="m-review-head">
            <img
                class="m-review-avatar"
                :src="review.avatar || '/assets/images/avatars/avatar1.jpeg'"
                :alt="review.username"
            >
            <div class="m-review-user">
              <h3>{{ review.username }}</h3>
              <div class="m-review-stars" aria-hidden="true">
                <span
                    v-for="(filled, index) in getRatingStars(review.rating)"
                    :key="index"
                    :class="{ 'is-filled': filled }"
                >★</span>
              </div>
            </div>
            <span v-if="review.date" class="m-review-date">{{ review.date }}</span>
          </header>
          <p class="m-review-comment">{{ review.comment }}</p>
        </article>
      </div>
    </section>

    <!-- 帮助与支持 -->
    <section class="m-panel">
      <h2 class="m-panel-title">帮助与支持</h2>
      <div class="m-help-links">
        <nuxt-link to="/blog" class="m-help-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15Z"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          帮助中心
          <span class="m-help-arrow">›</span>
        </nuxt-link>
        <nuxt-link to="/user/orders" class="m-help-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6ZM3 6h18M16 10a4 4 0 0 1-8 0"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          我的订单
          <span class="m-help-arrow">›</span>
        </nuxt-link>
      </div>

      <div v-if="workTimeLines.length" class="m-info-block">
        <h3 class="m-info-title">客服在线时间</h3>
        <p v-for="line in workTimeLines" :key="line" class="m-info-line">{{ line }}</p>
      </div>

      <div v-if="customerServices.length" class="m-info-block">
        <h3 class="m-info-title">联系我们</h3>
        <div v-for="(item, index) in customerServices" :key="index" class="m-contact-row">
          <span class="m-contact-label">{{ item.label || '客服' }}</span>
          <a
              v-if="isSafeHref(item.url)"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
          >{{ item.name || item.url }}</a>
          <span v-else>{{ item.name || '-' }}</span>
        </div>
      </div>
    </section>

    <p v-if="hasCopyright" class="m-copyright">
      <template v-if="icpNumber">
        <a :href="icpHref" target="_blank" rel="noopener noreferrer">{{ icpNumber }}</a>
        <span v-if="policeNumber" class="m-filing-sep">|</span>
      </template>
      <a v-if="policeNumber" :href="policeHref" target="_blank" rel="noopener noreferrer">
        {{ policeNumber }}
      </a>
      <span v-if="settingStore.setting?.websiteName">
        © {{ year }} {{ settingStore.setting.websiteName }}
      </span>
    </p>
  </div>
</template>

<style scoped lang="less">
.m-panel {
  background: var(--bomaos-background-color);
  padding: 16px;

  /* 各区块之间加分隔线，最后一个区块不需要 */
  &:not(:last-of-type) {
    border-bottom: var(--bomaos-border-color);
  }
}

.m-panel-title {
  position: relative;
  margin: 0 0 14px;
  padding-left: 10px;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--bomaos-gray-8);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 4px;
    height: 16px;
    border-radius: 2px;
    transform: translateY(-50%);
    background: var(--bomaos-color-primary);
  }
}

/* 服务保障 */
.m-service-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.m-service {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}

.m-service-icon {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--bomaos-color-2);
  color: var(--bomaos-color-primary);

  svg {
    width: 19px;
    height: 19px;
  }
}

.m-service-icon-img {
  display: block;
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  object-fit: contain;
}

.m-service-text {
  min-width: 0;

  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--bomaos-gray-8);
  }

  p {
    margin: 3px 0 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--bomaos-gray-6);
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
}

/* 客户评价 */
.m-review-track {
  display: flex;
  gap: 10px;
  padding: 0 16px 4px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.m-review-card {
  flex: 0 0 84%;
  scroll-snap-align: start;
  box-sizing: border-box;
  padding: 12px;
  border-radius: 10px;
  background: var(--bomaos-surface-soft);
}

.m-review-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.m-review-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  flex: 0 0 auto;
  background: var(--bomaos-gray-3);
}

.m-review-user {
  min-width: 0;
  flex: 1;

  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--bomaos-gray-8);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.m-review-stars {
  display: flex;
  gap: 1px;
  margin-top: 1px;
  font-size: 12px;
  line-height: 1;
  color: var(--bomaos-gray-4);

  .is-filled {
    color: var(--bomaos-edg-color-7);
  }
}

.m-review-date {
  flex: 0 0 auto;
  align-self: flex-start;
  margin-top: 2px;
  font-size: 11px;
  color: var(--bomaos-gray-6);
}

.m-review-comment {
  margin: 9px 0 0;
  font-size: 13px;
  line-height: 1.62;
  color: var(--bomaos-gray-7);
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}

/* 帮助与支持 */
.m-help-links {
  display: flex;
  gap: 10px;
}

.m-help-link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 7px;
  min-width: 0;
  padding: 12px;
  border: var(--bomaos-border-color);
  border-radius: 9px;
  background: var(--bomaos-surface-soft);
  color: var(--bomaos-gray-8);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.2s ease, border-color 0.2s ease;

  svg {
    flex: 0 0 auto;
    width: 18px;
    height: 18px;
    padding: 6px;
    box-sizing: content-box;
    border-radius: 8px;
    background: var(--bomaos-color-1);
    color: var(--bomaos-color-primary);
  }

  &:active {
    border-color: var(--bomaos-color-primary-border);
    background: var(--bomaos-color-1);
  }
}

.m-help-arrow {
  margin-left: auto;
  color: var(--bomaos-gray-5);
  font-size: 18px;
  line-height: 1;
}

.m-info-block {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--bomaos-active-color);
}

.m-info-title {
  margin: 0 0 5px;
  font-size: 13px;
  font-weight: 600;
  color: var(--bomaos-gray-8);
}

.m-info-line {
  margin: 0;
  font-size: 12px;
  line-height: 1.8;
  color: var(--bomaos-gray-6);
}

.m-contact-row {
  display: flex;
  gap: 10px;
  font-size: 13px;
  line-height: 1.9;
  color: var(--bomaos-gray-7);

  a {
    color: var(--bomaos-color-primary);
    word-break: break-all;
  }
}

.m-contact-label {
  flex: 0 0 64px;
  color: var(--bomaos-gray-6);
}

.m-copyright {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 15px 12px;
  font-size: 12px;
  color: var(--bomaos-gray-6);
  background-color: var(--bomaos-background-2);
  text-align: center;

  a {
    color: var(--bomaos-gray-6);
    text-decoration: none;
  }

  a:hover {
    color: var(--bomaos-color-primary);
  }
}

.m-filing-sep {
  color: var(--bomaos-gray-5);
}

/* 暗黑模式下提高次要文字的对比度，避免帮助信息发灰、发虚 */
html.van-theme-dark {
  .m-info-line,
  .m-contact-label,
  .m-review-date,
  .m-copyright {
    color: var(--bomaos-gray-7);
  }

  .m-help-arrow {
    color: var(--bomaos-gray-6);
  }
}
</style>
