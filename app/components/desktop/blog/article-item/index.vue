<script setup lang="ts">
import type {ArticleDto} from "~/api/content/article/model";

const dayjs = useDayjs();

const props = defineProps<{
  // 弹窗是否打开
  article?: ArticleDto;
}>();
</script>

<template>
  <nuxt-link
      class="van-cell clickable"
      :style="{padding: '20px'}"
      :to="'/post/' + article?.id"
  >
    <div style="margin-right: 15px; display: inherit;">
      <van-image
          width="100px"
          :height="80"
          round
          fit="cover"
          style="border-radius: 5px; background-color: var(--bomaos-color-3); display: block;"
          :src="article?.cover as string"
          :lazy-load="true"
      >
        <template v-slot:loading>
          <van-loading type="spinner" size="40" />
        </template>
      </van-image>
    </div>
    <div class="van-cell__title">
      <div class="title">
            <span :style="{ fontSize: '18px'}">
              <n-ellipsis :line-clamp="2" :tooltip="false">
                {{ article.title }}
              </n-ellipsis>
            </span>
        <div style="margin-top: 2px; color: var(--bomaos-text-color-2); line-height: 1.5;">
          <n-ellipsis :line-clamp="1" :tooltip="false">
            {{ article.summary }}
          </n-ellipsis>
        </div>
      </div>
      <div class="van-cell__label" style="margin-top: 5px">
        <n-space :size="0">
          <div style="font-size: 12px">{{ dayjs(article.createTime).fromNow() }}</div>
          <n-divider vertical />
          <div style="font-size: 12px; display: flex; align-items: center;">
            <eye-outlined />
            <span style="margin-left: 5px">{{ article.seeNumber }}</span>
          </div>
        </n-space>
      </div>
    </div>
  </nuxt-link>
</template>

<style scoped lang="less">
.van-cell {
  position: relative;
  display: flex;
  box-sizing: border-box;
  width: 100%;
  padding: 20px;
  overflow: hidden;
  color: var(--bomaos-background);
  font-size: 14px;
  line-height: 24px;
  border-bottom: var(--bomaos-border-color);

  &:nth-last-child(1) {
    border-bottom: 0 solid transparent;
  }

  &:hover {
    background-color: var(--bomaos-gray-1);
  }
}

.van-cell--clickable {
  cursor: pointer;
}

.van-cell__title, .van-cell__value {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  .title {
    display: flex;
    flex-direction: column;
    span {
      span{
        font-weight: 600;
        font-size: 16px;
      }
    }
  }
}

.van-cell__label {
  margin-top: 0;
  color: var(--bomaos-gray-7);
  font-size: 12px;
  line-height: 18px;
}

.van-cell__value {
  position: relative;
  overflow: hidden;
  color: var(--bomaos-gray-7);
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

.van-cell__left-icon, .van-cell__right-icon {
  height: 24px;
  font-size: 16px;
  line-height: 24px;
}

.van-cell__right-icon {
  margin-left: 4px;
  color: var(--bomaos-gray-6);
}

/* 深色主题下正文使用浅色文字（浅色主题仍用原来的黑色） */
html.van-theme-dark .van-cell {
  color: var(--bomaos-gray-8);
}

</style>