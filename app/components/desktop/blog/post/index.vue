<script setup lang="ts">
import type {Article} from "~/api/content/article/model";
import {getArticle} from "~/api/content/article";
import {onBeforeUnmount, onMounted, ref} from "vue";
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  FileTextOutlined,
  HomeOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  ReadOutlined,
  ShareAltOutlined
} from "@ant-design/icons-vue";
// 1. 引入css
import '~/plugins/xgplayer/payTip/index.css'
import 'xgplayer/dist/index.min.css'
import 'xgplayer/es/plugins/danmu/index.css'
// 仅引入类型，播放器在视频文章中通过动态 import 加载，文本文章不加载 xgplayer
import type PresetPlayer from "xgplayer";

const props = defineProps<{
  // 文章id
  articleId?: number;
}>();

// 视频组件
let player: PresetPlayer | null = null;

const article = ref<Article>({});
// 后台上传视频后不一定同步开启 isVideo，以 videoUrl 是否为空作为播放依据
const hasVideo = computed(() => !!article.value.videoUrl);
const showCover = computed(
  () => !!article.value.cover && !hasVideo.value
);
// 用背景图渲染封面：图片加载失败时不会出现浏览器的破图图标
const coverStyle = computed(() =>
  article.value.cover
    ? { backgroundImage: `url("${article.value.cover}")` }
    : undefined
);

const {
  categoryName,
  relatedArticles,
  prevArticle,
  nextArticle,
  wordCount,
  readingMinutes,
  formattedDate,
  shareUrl,
  copyShareUrl,
  formatArticleDate
} = useArticleDetail(article);

/**
 * 获取文章内容
 * @param id
 */
const articleResponse = await useAsyncData(
  `read_article_${props.articleId}`,
  async () => getArticle(props.articleId as unknown as number)
);
// 不要在 .then 回调里调用 Nuxt composable：回调执行时 Nuxt 上下文已丢失
article.value = (articleResponse.data.value ?? {}) as Article;
if (import.meta.server && !article.value.id) {
  setResponseStatus(404);
}

let disposed = false;

onMounted(async () => {
  // 只有带视频地址的文章才加载播放器，文本文章不再请求 xgplayer 依赖
  if (!hasVideo.value || !article.value.videoUrl) {
    return;
  }
  try {
    const [Player] = await Promise.all([
      import('xgplayer'),
      import("xgplayer-mp4")
    ])
    if (disposed) {
      return;
    }
    player = new Player.default({
      id: 'video',
      controls: {
        autoHide: true
      },
      fluid: true,
      autoplay: false,
      volume: 0.3,
      url: article.value.videoUrl,
      poster: article.value.videoCover || article.value.cover,
      playsinline: true,
      height: '100%',
      width: '100%'
    })
  } catch (e) {
    console.warn('视频播放器加载失败', e);
  }
})

onBeforeUnmount(() => {
  disposed = true;
  player?.destroy();
  player = null;
});

useArticleSeo({article});

useHead({
  meta: [
    {
      name: 'referrer', content: 'no-referrer'
    }
  ],
})
</script>

<template>
  <div class="container">
    <div class="article-page">
      <n-breadcrumb class="article-breadcrumb">
        <n-breadcrumb-item>
          <nuxt-link to="/">首页</nuxt-link>
        </n-breadcrumb-item>
        <n-breadcrumb-item>
          <nuxt-link to="/blog">帮助中心</nuxt-link>
        </n-breadcrumb-item>
        <n-breadcrumb-item v-if="categoryName">{{ categoryName }}</n-breadcrumb-item>
      </n-breadcrumb>

      <template v-if="article.id">
        <n-row gutter="15" style="display: block;">
          <n-col :span="17">
            <n-card class="article-card" :bordered="false" :content-style="{padding: '0'}">
              <div
                  v-if="showCover"
                  class="article-cover"
                  role="img"
                  :aria-label="article.title"
              >
                <read-outlined class="article-cover__deco" />
                <div class="article-cover__image" :style="coverStyle"></div>
              </div>

              <div class="article-head" :class="{ 'has-cover': showCover }">
                <read-outlined v-if="!showCover" class="article-head__deco" />
                <div class="article-chips">
                  <n-tag v-if="categoryName" size="small" :bordered="false" type="error">
                    {{ categoryName }}
                  </n-tag>
                  <n-tag v-if="article.isPinned === 1" size="small" :bordered="false" type="warning">
                    置顶
                  </n-tag>
                  <n-tag v-if="hasVideo" size="small" :bordered="false" type="info">
                    视频
                  </n-tag>
                </div>

                <h1 class="article-title">{{ article.title }}</h1>

                <div class="article-meta">
                  <span v-if="formattedDate" class="article-meta__item">
                    <calendar-outlined />
                    {{ formattedDate }}
                  </span>
                  <span class="article-meta__item">
                    <eye-outlined />
                    {{ article.seeNumber ?? 0 }} 次阅读
                  </span>
                  <span class="article-meta__item">
                    <clock-circle-outlined />
                    约 {{ readingMinutes }} 分钟读完
                  </span>
                  <span class="article-meta__item">
                    <file-text-outlined />
                    {{ wordCount }} 字
                  </span>

                  <n-popover trigger="click" placement="bottom-end" :show-arrow="false">
                    <template #trigger>
                      <n-button
                          class="article-share"
                          quaternary
                          circle
                          size="small"
                          aria-label="分享文章"
                      >
                        <template #icon>
                          <share-alt-outlined />
                        </template>
                      </n-button>
                    </template>
                    <div class="share-panel">
                      <div class="share-panel__title">分享这篇文章</div>
                      <n-qr-code :value="shareUrl" :size="148" :padding="8" />
                      <n-button size="small" type="primary" secondary block @click="copyShareUrl">
                        <template #icon>
                          <link-outlined />
                        </template>
                        复制链接
                      </n-button>
                    </div>
                  </n-popover>
                </div>

                <div v-if="article.summary" class="article-lead">
                  {{ article.summary }}
                </div>
              </div>

              <div v-if="hasVideo" class="article-video">
                <div id="video"></div>
              </div>

              <n-divider class="article-divider" />

              <div class="article-content">
                <common-view-md :content="article.content as string" demote-h1 />
              </div>

              <div class="article-end">
                <n-divider class="article-divider" />
                <div class="article-note">
                  <info-circle-outlined />
                  <span>本文章为原创作品，如转载请注明出处，谢谢您的支持。</span>
                </div>
                <div class="article-actions">
                  <n-button quaternary @click="copyShareUrl">
                    <template #icon>
                      <link-outlined />
                    </template>
                    复制链接
                  </n-button>
                  <nuxt-link to="/blog">
                    <n-button quaternary>
                      <template #icon>
                        <home-outlined />
                      </template>
                      返回帮助中心
                    </n-button>
                  </nuxt-link>
                </div>
              </div>
            </n-card>

            <div
                v-if="prevArticle || nextArticle"
                class="article-turning"
                :class="{ 'is-single-next': nextArticle && !prevArticle }"
            >
              <nuxt-link
                  v-if="prevArticle"
                  class="turning-item"
                  :to="'/post/' + prevArticle.id"
              >
                <span class="turning-label">
                  <arrow-left-outlined />
                  上一篇
                </span>
                <span class="turning-title">{{ prevArticle.title }}</span>
              </nuxt-link>
              <nuxt-link
                  v-if="nextArticle"
                  class="turning-item is-next"
                  :to="'/post/' + nextArticle.id"
              >
                <span class="turning-label">
                  下一篇
                  <arrow-right-outlined />
                </span>
                <span class="turning-title">{{ nextArticle.title }}</span>
              </nuxt-link>
            </div>
          </n-col>

          <n-col :span="7" class="sticky">
            <a-space :size="15" direction="vertical" style="width: 100%">
              <n-card
                  :bordered="false"
                  :segmented="{
                    content: true,
                    footer: 'soft'
                  }"
                  :header-style="{padding: '13px 20px'}"
                  :content-style="{padding: '20px'}"
              >
                <template #header>
                  <div class="aside-card-title">
                    <read-outlined />
                    <span>文章信息</span>
                  </div>
                </template>
                <div class="article-stats">
                  <div class="article-stat">
                    <span class="article-stat__value">{{ article.seeNumber ?? 0 }}</span>
                    <span class="article-stat__label">阅读</span>
                  </div>
                  <div class="article-stat">
                    <span class="article-stat__value">{{ readingMinutes }}</span>
                    <span class="article-stat__label">分钟</span>
                  </div>
                  <div class="article-stat">
                    <span class="article-stat__value">{{ wordCount }}</span>
                    <span class="article-stat__label">字数</span>
                  </div>
                </div>
                <div class="article-info">
                  <div class="article-info__row">
                    <span class="article-info__label">分类</span>
                    <span class="article-info__value">{{ categoryName || '帮助中心' }}</span>
                  </div>
                  <div v-if="formattedDate" class="article-info__row">
                    <span class="article-info__label">发布时间</span>
                    <span class="article-info__value">{{ formattedDate }}</span>
                  </div>
                </div>
              </n-card>

              <n-card
                  v-if="relatedArticles.length"
                  :bordered="false"
                  :segmented="{
                    content: true,
                    footer: 'soft'
                  }"
                  :header-style="{padding: '13px 20px'}"
                  :content-style="{padding: '0'}"
              >
                <template #header>
                  <div class="aside-card-title">
                    <file-text-outlined />
                    <span>相关文章</span>
                  </div>
                </template>
                <template #header-extra>
                  <n-tag :bordered="true" size="small" type="success">
                    {{ relatedArticles.length }} 篇
                  </n-tag>
                </template>
                <nuxt-link
                    v-for="(item, index) in relatedArticles"
                    :key="item.id"
                    class="related-item"
                    :to="'/post/' + item.id"
                >
                  <span class="related-item__index">
                    {{ String(index + 1).padStart(2, '0') }}
                  </span>
                  <div class="related-item__main">
                    <div class="related-item__title">
                      <n-ellipsis :line-clamp="2" :tooltip="false">
                        {{ item.title }}
                      </n-ellipsis>
                    </div>
                    <div class="related-item__meta">
                      <span>{{ formatArticleDate(item.createTime) }}</span>
                      <span class="related-item__dot"></span>
                      <span>{{ item.seeNumber ?? 0 }} 次阅读</span>
                    </div>
                  </div>
                </nuxt-link>
              </n-card>

              <!-- 热门推荐 -->
              <desktop-common-hot-post />
            </a-space>
          </n-col>
        </n-row>
      </template>

      <n-card v-else :bordered="false">
        <n-result
            status="404"
            title="文章不存在或已下架"
            description="该文章可能已被删除，去看看帮助中心的其他内容吧。"
        >
          <template #footer>
            <nuxt-link to="/blog">
              <n-button type="primary">
                返回帮助中心
              </n-button>
            </nuxt-link>
          </template>
        </n-result>
      </n-card>
    </div>
  </div>
</template>

<style scoped lang="less">
.article-page {
  margin: 15px 0;
  min-height: calc(100vh - 432px);
}

.article-breadcrumb {
  margin-bottom: 15px;

  :deep(a) {
    color: var(--bomaos-text-color-2);
    transition: color 0.2s;
  }

  :deep(a:hover) {
    color: var(--bomaos-color-primary);
  }
}

.article-card {
  overflow: hidden;
}

/* 封面：背景图加载失败时显示渐变底色，不会出现破图图标 */
.article-cover {
  position: relative;
  width: 100%;
  height: 260px;
  overflow: hidden;
  background:
    radial-gradient(
      120% 160% at 100% 0%,
      var(--bomaos-color-1) 0%,
      transparent 55%
    ),
    linear-gradient(120deg, var(--bomaos-color-2), var(--bomaos-color-3));
}

.article-cover__deco {
  position: absolute;
  top: 50%;
  left: 50%;
  color: var(--bomaos-color-primary);
  font-size: 96px;
  line-height: 1;
  opacity: 0.08;
  transform: translate(-50%, -50%);
}

.article-cover__image {
  position: absolute;
  inset: 0;
  z-index: 1;
  background-position: center;
  background-repeat: no-repeat;
  background-size: cover;
}

/* 标题区域 */
.article-head {
  position: relative;
  overflow: hidden;
  padding: 26px 32px 22px;
  background: radial-gradient(
    120% 90% at 100% 0%,
    var(--bomaos-color-2) 0%,
    transparent 62%
  );

  &.has-cover {
    background: none;
  }
}

.article-head__deco {
  position: absolute;
  top: 14px;
  right: 24px;
  color: var(--bomaos-color-primary);
  font-size: 128px;
  line-height: 1;
  opacity: 0.06;
  pointer-events: none;
}

.article-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.article-title {
  margin: 0;
  font-size: 27px;
  line-height: 1.4;
  font-weight: 700;
  color: var(--bomaos-color-dark);
  letter-spacing: 0.2px;
}

.article-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 14px;
  font-size: 13px;
  color: var(--bomaos-text-color-2);
}

.article-meta__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  .anticon {
    font-size: 14px;
    color: var(--bomaos-gray-6);
  }
}

.article-share {
  margin-left: auto;
  color: var(--bomaos-text-color-2);
}

/* 摘要 */
.article-lead {
  margin-top: 18px;
  padding: 14px 18px;
  border-left: 3px solid var(--bomaos-color-primary);
  border-radius: 0 6px 6px 0;
  background: var(--bomaos-color-2);
  color: var(--bomaos-text-color-2);
  font-size: 14px;
  line-height: 1.85;
  white-space: pre-wrap;
}

/* 视频 */
.article-video {
  margin: 0 32px 26px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--bomaos-video-placeholder);
  aspect-ratio: 16 / 9;

  #video {
    width: 100%;
    height: 100%;
  }
}

:deep(.xgplayer .xgplayer-poster) {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: 50%;
}

.article-divider {
  margin: 0 !important;
}

/* 正文 */
.article-content {
  padding: 24px 32px 10px;

  :deep(.markdown-body) {
    font-size: 15px;
    line-height: 1.9;
    color: var(--bomaos-text-color);
    word-break: break-word;

    p {
      margin: 12px 0;
    }

    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
      color: var(--bomaos-color-dark);
    }

    h2 {
      margin: 30px 0 14px;
      font-size: 20px;
      line-height: 1.5;
    }

    h3 {
      margin: 24px 0 12px;
      font-size: 17px;
    }

    h4 {
      margin: 20px 0 10px;
      font-size: 15px;
    }

    ul,
    ol {
      margin: 12px 0;
      padding-left: 22px;
    }

    li {
      margin: 6px 0;
    }

    a {
      color: var(--bomaos-color-link);
    }

    a:hover {
      text-decoration: underline;
    }

    img {
      display: block;
      max-width: 100%;
      margin: 18px auto;
      border-radius: 8px;
    }

    blockquote {
      margin: 18px 0;
      border-radius: 0 6px 6px 0;
    }

    table {
      display: table;
      width: 100%;
      margin: 16px 0;
    }

    th,
    td {
      padding: 8px 12px;
    }

    :not(pre) > code {
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--bomaos-color-2);
      color: var(--bomaos-color-primary-text);
      font-size: 0.92em;
    }

    hr {
      margin: 26px 0;
    }
  }
}

/* 文末 */
.article-end {
  padding: 0 32px 26px;
}

.article-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 20px;
  padding: 12px 16px;
  border-radius: 6px;
  background: var(--bomaos-surface-soft);
  color: var(--bomaos-text-color-2);
  font-size: 13px;
  line-height: 1.7;

  .anticon {
    margin-top: 3px;
    color: var(--bomaos-color-primary);
  }
}

.article-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}

/* 上一篇 / 下一篇 */
.article-turning {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  margin-top: 15px;

  &.is-single-next {
    justify-content: flex-end;
  }
}

.turning-item {
  box-sizing: border-box;
  flex: 0 0 calc(50% - 7.5px);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 16px 20px;
  background: var(--bomaos-background-color);
  border-radius: 5px;
  color: var(--bomaos-text-color);
  transition:
    color 0.2s,
    transform 0.2s,
    box-shadow 0.2s;

  &:hover {
    color: var(--bomaos-color-primary);
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
  }

  &.is-next {
    align-items: flex-end;
    text-align: right;
  }
}

.turning-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--bomaos-text-color-2);
}

.turning-title {
  display: -webkit-box;
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
}

/* 侧栏 */
.aside-card-title {
  display: flex;
  align-items: center;
  gap: 6px;

  .anticon {
    color: var(--bomaos-color-primary);
    font-size: 15px;
  }
}

.article-stats {
  display: flex;
  padding-bottom: 16px;
  border-bottom: var(--bomaos-border-color);
}

.article-stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;

  & + & {
    border-left: var(--bomaos-border-color);
  }
}

.article-stat__value {
  font-size: 20px;
  font-weight: 700;
  color: var(--bomaos-color-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.article-stat__label {
  font-size: 12px;
  color: var(--bomaos-text-color-2);
}

.article-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
}

.article-info__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  line-height: 1.5;
}

.article-info__label {
  flex: none;
  color: var(--bomaos-text-color-2);
}

.article-info__value {
  color: var(--bomaos-text-color);
  text-align: right;
  word-break: break-all;
}

/* 本类文章 */
.related-item {
  display: flex;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: var(--bomaos-border-color);
  transition: background-color 0.2s;

  &:last-child {
    border-bottom: 0 solid transparent;
  }

  &:hover {
    background-color: var(--bomaos-gray-1);

    .related-item__title {
      color: var(--bomaos-color-primary);
    }
  }
}

.related-item__index {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--bomaos-color-2);
  color: var(--bomaos-color-primary);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.related-item__main {
  flex: 1;
  min-width: 0;
}

.related-item__title {
  color: var(--bomaos-color-dark);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  transition: color 0.2s;
}

.related-item__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--bomaos-text-color-2);
}

.related-item__dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--bomaos-gray-5);
}

/* 分享面板 */
.share-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 190px;
}

.share-panel__title {
  align-self: flex-start;
  font-size: 13px;
  font-weight: 600;
  color: var(--bomaos-color-dark);
}
</style>
