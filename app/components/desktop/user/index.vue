<script setup lang="ts">
import {useMemberStore} from "~/store/useMemberStore";
import {useDialog} from 'naive-ui'
import {useFeatureSettings} from "~/composables/useFeatureSettings";
import {useMemberMessages} from "~/composables/useMemberMessages";

const memberStore = useMemberStore();
memberStore.fetchMemberInfo();
const { features } = useFeatureSettings();

const { info } = storeToRefs(useMemberStore());
const dialog = useDialog();
const { unreadCount, refreshUnreadCount } = useMemberMessages();
onMounted(() => {
  if (useCookie('token').value) {
    refreshUnreadCount();
  }
});

/**
 * 退出登录
 */
const onLogout = () => {
  dialog.warning({
    title: '警告',
    content: '您确定要退出登录吗？',
    positiveText: '确定',
    negativeText: '取消',
    style: {width: '350px'},
    blockScroll: false,
    transformOrigin: 'mouse',
    onPositiveClick: () => {
      logout(true);
    }
  })
}
</script>

<template>
  <div class="container">
    <div style="margin: 15px 0; min-height: calc(100vh - 432px)">
      <n-row gutter="15" style="display: block;">
        <n-col :span="7" class="sticky">
          <n-card
              :bordered="false"
              :segmented="{
                  content: true,
                  footer: 'soft'
                }"
              :content-style="{padding: 0}"
          >
            <div class="user-profile">
              <div class="btn-img">
                <span v-if="features.member && info?.isAgent == 1" class="bomaos-vip-icon"></span>
                <div class="van-circle"
                     style="width: 64px; height: 64px; background-color: var(--bomaos-background-color); border-radius: 50%;">
                  <svg viewBox="0 0 1020 1020">
                    <defs>
                      <linearGradient id="van-circle-1" x1="100%" y1="0%" x2="0%" y2="0%">
                        <stop offset="0%" stop-color="#FF3356E0"></stop>
                        <stop offset="100%" stop-color="#FF6780E0"></stop>
                      </linearGradient>
                    </defs>
                    <path class="van-circle__layer" d="M 510 510 m 0, -500 a 500, 500 0 1, 1 0, 1000 a 500, 500 0 1, 1 0, -1000" style="fill: none; stroke-width: 20px;"></path>
                    <path d="M 510 510 m 0, -500 a 500, 500 0 1, 1 0, 1000 a 500, 500 0 1, 1 0, -1000" class="van-circle__hover" stroke="url(#van-circle-1)" style="stroke: url(&quot;#van-circle-1&quot;); stroke-width: 21px; stroke-dasharray: 3140px, 3140px;"></path>
                  </svg>
                  <div class="btn-img-border">
                    <n-avatar
                        round
                        :size="52"
                        object-fit="cover"
                        :src="info?.avatar ?? '/assets/images/avatar.svg'"
                    />
                  </div>
                </div>
              </div>
              <div class="user-profile-info">
                <div class="user-profile-name">
                  <span class="user-profile-name__text">{{ info?.nickName }}</span>
                  <n-tag
                      v-if="features.member"
                      size="small"
                      :type="info?.isAgent == 1 ? 'warning' : 'info'"
                      :bordered="false"
                  >
                    {{ info?.isAgent == 1 ? 'VIP会员' : '基础会员' }}
                  </n-tag>
                </div>
                <p class="user-profile-email">{{ info?.email }}</p>
              </div>
            </div>
            <n-divider style="margin: 0"/>
            <nuxt-link class="nav-item" to="/user/orders" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="bcqdraft"><path id="fill1" d="M12 17C13.8638 17 15.4299 15.7252 15.874 14H22V21H2V14H8.12602C8.57006 15.7252 10.1362 17 12 17Z" fill="transparent" mask="url(#t-icon-draft-overlap-fill1)"/><path id="fill2" d="M12 17C13.8638 17 15.4299 15.7252 15.874 14L20 14V3H4V14L8.12602 14C8.57006 15.7252 10.1362 17 12 17Z" fill="transparent" mask="url(#t-icon-draft-overlap-fill2)"/><path id="stroke1" d="M4 14V3H20V14M15.874 14C15.4299 15.7252 13.8638 17 12 17C10.1362 17 8.57006 15.7252 8.12602 14H2V21H22V14H15.874Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M8 7H16M8 11H12" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    我的订单
                  </n-ellipsis>
                </div>
                <div>
                  <van-icon name="arrow" />
                </div>
              </div>
            </nuxt-link>
            <nuxt-link class="nav-item" to="/user/messages" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6 9.5C6 6.46243 8.46243 4 11.5 4C14.5376 4 17 6.46243 17 9.5V13.2L19 16.5H4L6 13.2V9.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                  <path d="M10 19C10.5 20.1 11 20.5 12 20.5C13 20.5 13.5 20.1 14 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    我的消息
                  </n-ellipsis>
                </div>
                <div style="display: flex; align-items: center; gap: 6px">
                  <n-badge
                      v-if="unreadCount > 0"
                      :value="unreadCount"
                      :max="99"
                      type="error"
                  />
                  <van-icon name="arrow" />
                </div>
              </div>
            </nuxt-link>
            <nuxt-link class="nav-item" to="/user/wallet" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="dkxwallet"><path id="fill1" d="M19 7H3V21H19C20.1045 21 21 20.1046 21 19V9C21 7.89543 20.1045 7 19 7Z" fill="transparent" mask="url(#t-icon-wallet-overlap-fill1)"/><path id="stroke1" d="M19 3H5.00002C3.89546 3 3.00003 3.89542 3.00002 4.99998C3.00001 6.10456 3.89544 7 5.00002 7H18M3 7V6M3 7H19C20.1045 7 21 7.89543 21 9V19C21 20.1046 20.1045 21 19 21H3V7ZM16 14H17" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    我的钱包
                  </n-ellipsis>
                </div>
                <div>
                  <van-icon name="arrow" />
                </div>
              </div>
            </nuxt-link>
            <nuxt-link v-if="features.member" class="nav-item" to="/user/join-agent" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="dipuser-vip"><path id="fill1" d="M16 7.5C16 9.98528 13.9853 12 11.5 12C9.01472 12 7 9.98528 7 7.5C7 5.01472 9.01472 3 11.5 3C13.9853 3 16 5.01472 16 7.5Z" fill="transparent" mask="url(#t-icon-user-vip-overlap-fill1)"/><path id="fill2" d="M21 14.5H15L13.5 17.5L18 22.5L22.5 17.5L21 14.5Z" fill="transparent" mask="url(#t-icon-user-vip-overlap-fill2)"/><path id="stroke1" d="M10 15H8C5.23858 15 3 17.2386 3 20V21H10.0508M16 7.5C16 9.98528 13.9853 12 11.5 12C9.01472 12 7 9.98528 7 7.5C7 5.01472 9.01472 3 11.5 3C13.9853 3 16 5.01472 16 7.5Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M21 14.5H15L13.5 17.5L18 22.5L22.5 17.5L21 14.5Z" stroke-width="2" stroke="currentColor"/></g></svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    我的会员
                  </n-ellipsis>
                </div>
                <div>
                  <van-icon name="arrow" />
                </div>
              </div>
            </nuxt-link>
            <nuxt-link v-if="features.reseller" class="nav-item" to="/user/reseller" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="dettree-square-dot"><g id="detfill1" mask="url(#t-icon-tree-square-dot-overlap-fill1)"><path d="M9.5 3H14.5V8H9.5V3ZM16 16H21V21H16V16ZM3 16H8V21H3V16Z" id="fill1" fill="transparent"/></g><path id="stroke1" d="M12 8V12.3333M12 12.3333H5.5V16M12 12.3333H18.5V16M9.5 3H14.5V8H9.5V3ZM16 16H21V21H16V16ZM3 16H8V21H3V16Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    分销中心
                  </n-ellipsis>
                </div>
                <div>
                  <n-tag type="success" size="small">
                    开店
                  </n-tag>
                </div>
              </div>
            </nuxt-link>
            <nuxt-link v-if="features.apiIntegration" class="nav-item" to="/user/api" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="adcapi" clip-path="url(#clip0_543_8057)"><path id="stroke1" d="M15 5L12 2L9 5M19 15L22 12L19 9M9 19L12 22L15 19M5 8.99999L2 12L5 15M11.998 11.998H12.002V12.002H11.998V11.998Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    API 对接
                  </n-ellipsis>
                </div>
                <div>
                  <n-tag type="info" size="small">
                    开放
                  </n-tag>
                </div>
              </div>
            </nuxt-link>
            <nuxt-link v-if="features.inviteRebate" class="nav-item" to="/user/spread" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="bpigift"><path id="fill1" d="M22 15L22 7L2 7L2 15L22 15Z" fill="transparent" mask="url(#t-icon-gift-overlap-fill1)"/><path id="fill2" d="M22 21L22 15L2 15L2 21L22 21Z" fill="transparent" mask="url(#t-icon-gift-overlap-fill2)"/><path id="stroke1" d="M22 21L2 21M22 21V7L2 7L2 21M22 21V15L2 15L2 21" stroke-linecap="square" stroke-width="2" stroke="currentColor" mask="url(#t-icon-gift-overlap-stroke1)"/><path id="stroke2" d="M12 4C12 5.65685 10.6569 7 9 7C7.34315 7 6 5.65685 6 4C6 2.34315 7.34315 1 9 1C10.6569 1 12 2.34315 12 4ZM12 4C12 5.65685 13.3431 7 15 7C16.6569 7 18 5.65685 18 4C18 2.34315 16.6569 1 15 1C13.3431 1 12 2.34315 12 4ZM8 11L12 7L16 11" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    邀请返利
                  </n-ellipsis>
                </div>
                <div>
                  <n-tag type="warning" size="small">
                    赚钱
                  </n-tag>
                </div>
              </div>
            </nuxt-link>
            <nuxt-link class="nav-item" to="/user/profile" active-class="active">
              <div class="cover">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 12C14.4853 12 16.5 9.98528 16.5 7.5C16.5 5.01472 14.4853 3 12 3C9.51472 3 7.5 5.01472 7.5 7.5C7.5 9.98528 9.51472 12 12 12Z" stroke="currentColor" stroke-width="2"/>
                  <path d="M4 21V19C4 16.2386 6.23858 14 9 14H15C17.7614 14 20 16.2386 20 19V21" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>
                </svg>
              </div>
              <div class="nav-cell__title">
                <div :style="{ fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center'}">
                  <n-ellipsis :line-clamp="1" :tooltip="false">
                    个人资料
                  </n-ellipsis>
                </div>
                <div>
                  <van-icon name="arrow" />
                </div>
              </div>
            </nuxt-link>
            <template #action>
              <div style="width: auto;">
                <n-button strong secondary type="error" block size="large" @click="onLogout">
                  退出登录
                </n-button>
              </div>
            </template>
          </n-card>
        </n-col>
        <n-col :span="17">
          <NuxtPage />
        </n-col>
      </n-row>
    </div>
  </div>
</template>

<style scoped lang="less">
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
    border-bottom: 0px solid transparent;
  }

  &:hover {
    background-color: #f5f5f561;
  }

  &.active {
    background-color: #f5f5f561;
    color: var(--bomaos-color-primary); /* 激活项的样式 */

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
    pointer-events: none; /* 禁止点击 */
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

/*
 * 深色主题下选中项：原来半透明白底 + 浅色文字在深色下会变成
 * 灰底浅色文字，对比度很差；改为品牌色薄底 + 提亮后的品牌色文字。
 */
html.van-theme-dark .nav-item {
  &:hover {
    background-color: rgba(255, 255, 255, 0.06);
  }

  &.active {
    background-color: rgba(64, 158, 255, 0.18);
    background-color: color-mix(in srgb, var(--bomaos-color-primary) 18%, transparent);
    color: #f7b1b1;
    color: color-mix(in srgb, var(--bomaos-color-primary) 60%, #ffffff);
  }
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 22px 20px 18px;
}

.user-profile-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.user-profile-name {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 16px;
  font-weight: 600;

  &__text {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .n-tag {
    flex: none;
  }
}

.user-profile-email {
  margin: 0;
  overflow: hidden;
  color: var(--bomaos-text-color);
  font-size: 13px;
  line-height: 1.5;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.btn-img {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;

  .bomaos-vip-icon {
    width: 32px;
    height: 32px;
    right: -6px;
    top: -8px;
    position: absolute;
    background: url(/assets/images/vip.svg) no-repeat;
    background-size: contain;
    z-index: 0;
    transform: rotate(45deg);
  }
}

.btn-img-border {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  background-size: cover;

  .user-img {
    width: 116px;
    height: 116px;
  }

  .user-img {
    border-radius: 50%;
  }
}

svg:not(:root) {
  overflow: hidden;
}

.btn-img-border :deep(.n-upload .n-upload-trigger > .anticon svg) {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: var(--bomaos-white);
  height: 30px;
  width: 30px;
  display: none;
  z-index: 2;
}

.btn-img-border :deep(.n-upload .n-upload-trigger:hover > .anticon svg) {
  display: block;
}

.btn-img-border :deep(.n-upload .n-upload-trigger:hover:after) {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.3);
  border-radius: 50%;
}

.van-circle {
  display: inline-block;
  height: 64px;
  position: relative;
  text-align: center;
  width: 64px;
  svg {
    height: 100%;
    left: 0;
    position: absolute;
    top: 0;
    width: 100%;
  }
}

.van-circle__layer {
  stroke: #fff;
}

.van-circle__hover {
  fill: none;
  stroke: #1989fa;
  stroke-linecap: round;
}

:deep(.n-tabs .n-tabs-bar) {
  height: 4px;
  bottom: 8px!important;
  border-radius: 4px!important;
}
</style>