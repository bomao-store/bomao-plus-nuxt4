<script setup lang="ts">
import {useMemberStore} from "~/store/useMemberStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useSettingStore} from "~/store/useSettingStore";
import {useResellerSiteStore} from "~/store/useResellerSiteStore";
import {useMemberMessages} from "~/composables/useMemberMessages";

const token = useCookie("token");
const resellerSiteStore = useResellerSiteStore();
const isExternalLink = (url: string) => /^https?:\/\//i.test(url);
const setting = useSettingStore().setting as StoreSetting;
const { info } = storeToRefs(useMemberStore())
const { unreadCount } = useMemberMessages();

const isScrolled = ref(false)

const handleScroll = () => {
  // 判断页面滚动的位置
  if (window.scrollY > 100) {
    isScrolled.value = true
  } else {
    isScrolled.value = false
  }
}

onMounted(() => {
  // 监听滚动事件
  window.addEventListener('scroll', handleScroll)
})

onBeforeUnmount(() => {
  // 清除滚动事件监听
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <header
      :class="{'transparent-header': isScrolled}"
      class="bomaos-header"
  >
    <div class="container main-header">
      <nuxt-link class="common-header--logo" to="/" prefetch style="letter-spacing: 0.2px; flex: 1 1 0%;">
        <img class="icon" width="35" height="35" :src="setting.websiteIcon || '/favicon.svg'"
             :alt="setting.websiteName ? '' : '网站 Logo'">
        <span>{{ setting.websiteName }}</span>
      </nuxt-link>
      <div class="common-header--nav">
        <div class="nav-item hot">
          <nuxt-link to="/" prefetch active-class="bomaos-this">全部商品</nuxt-link>
        </div>
        <n-divider vertical />
        <div class="nav-item">
          <nuxt-link to="/blog" active-class="bomaos-this">
            <span class="acss"></span>
            <div
                class="gradient-text"
                style="font-weight: bold;"
            >
              新闻资讯
            </div>
          </nuxt-link>
        </div>
        <template v-for="(link, index) in resellerSiteStore.navLinks" :key="'res-nav-' + index">
          <n-divider vertical />
          <div class="nav-item">
            <a v-if="isExternalLink(link.url)" :href="link.url" target="_blank" rel="noopener">{{ link.label }}</a>
            <nuxt-link v-else :to="link.url">{{ link.label }}</nuxt-link>
          </div>
        </template>
        <n-divider vertical />
        <div class="nav-item">
          <nuxt-link to="/user/orders" active-class="bomaos-this">我的订单</nuxt-link>
        </div>
      </div>
      <div class="common-header--avatar" style="flex: 1 1 0%;">
        <div v-if="!token && !info" class="login-button">
          <nuxt-link to="/login">登录</nuxt-link>
          <div class="login-button-line"></div>
          <nuxt-link :to="{ path: '/login', query: { mode: 'register' } }">注册</nuxt-link>
        </div>
        <template v-else>
          <nuxt-link
              to="/user/messages"
              class="header-message"
              aria-label="消息中心"
              title="消息中心"
          >
            <n-badge
                :value="unreadCount"
                :max="99"
                :show="unreadCount > 0"
                :offset="[-2, 3]"
            >
              <button class="header-message-button" type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6 9.5C6 6.46243 8.46243 4 11.5 4C14.5376 4 17 6.46243 17 9.5V13.2L19 16.5H4L6 13.2V9.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
                  <path d="M10 19C10.5 20.1 11 20.5 12 20.5C13 20.5 13.5 20.1 14 19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
              </button>
            </n-badge>
          </nuxt-link>
          <nuxt-link to="/user/orders" style="display: flex; align-items: center;">
            <button class="login-button" style="padding-right: 4.8px">
              <div class="login-button-inner">
                个人中心
              </div>
              <div class="login-button-line"></div>
              <n-avatar
                  round
                  :size="23"
                  object-fit="cover"
                  :src="info?.avatar ? info?.avatar : '/assets/images/avatar.svg'"
              />
            </button>
          </nuxt-link>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped lang="less">
.acss {
  position: absolute;
  top: -10px;
  right: -5px;
  transform: translate(-50%, -50%);
  width: 15px;
  height: 15px;
  background: no-repeat center url(https://mdn.alipayobjects.com/huamei_iwk9zp/afts/img/A*RMOpRLHgA9wAAAAAAAAAAAAADgCCAQ/original);
  background-size: cover;
  /* 添加动画 */
  animation: rotate360 3s linear infinite; /* 旋转动画，3秒完成一圈，永久循环 */

  &::before {
    content: '';
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    border-radius: inherit;
    position: absolute;
    background: radial-gradient(circle, var(--bomaos-edg-color-6) 0%, var(--bomaos-edg-color-6) 100%);
    -webkit-filter: blur(12px);
    filter: blur(12px);
  }
}

/* 定义旋转的关键帧 */
@keyframes rotate360 {
  0% {
    transform: rotate(0deg); /* 起始角度为0度 */
  }
  100% {
    transform: rotate(360deg); /* 结束角度为360度 */
  }
}

.gradient-text {
  background: -webkit-linear-gradient(
      0deg,
      var(--bomaos-edg-color-5),
      var(--bomaos-color-primary) 25%,
      var(--bomaos-edg-color-5) 50%,
      var(--bomaos-color-primary) 75%,
      var(--bomaos-edg-color-5)
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-size: 200% 200%; /* 让背景足够大，便于动画移动 */
  animation: gradient-text 3s linear infinite; /* 动画效果 */
}

@keyframes gradient-text {
  0% {
    background-position: 0% 50%; /* 起点 */
  }
  100% {
    background-position: 100% 50%; /* 终点 */
  }
}

.login-button {
  background: var(--bomaos-color-2);
  border: 1px solid var(--bomaos-color-primary-border);
  border-radius: 5px;
  padding: 4.8px 15px;
  color: var(--bomaos-color-primary-text);
  line-height: 24px;
  font-size: 14px;
  font-weight: 400;
  overflow: hidden;
  display: flex;
  cursor: pointer;
  align-items: center;

  a {
    color: inherit;
    text-decoration: none;
  }

  .login-button-line {
    margin: 0 8px;
    background-color: var(--bomaos-color-primary);
    height: 12px;
    width: 1px;
  }
}

.header-message {
  display: flex;
  align-items: center;
  margin-right: 20px;
}

.header-message-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  color: var(--bomaos-color-primary-text);
  cursor: pointer;
  background: var(--bomaos-color-2);
  border: 1px solid var(--bomaos-color-primary-border);
  border-radius: 50%;
  transition: color 0.15s ease, border-color 0.15s ease;

  &:hover {
    color: var(--bomaos-color-primary);
    border-color: var(--bomaos-color-primary);
  }
}

.bomaos-header {
  background: var(--bomaos-background-color);
  border-bottom: var(--bomaos-border-color);

  .main-header {
    display: flex;
    justify-content: space-between;
    padding: 15px 0;

    .common-header--logo {
      height: 100%;
      font-size: 22px;
      font-weight: bold;
      color: var(--bomaos-gray-10);
      margin-right: 10px;
      display: flex;
      align-items: center;
      overflow: hidden;
      position: relative;

      &::before {
        content: "";
        position: absolute;
        width: 150px;
        height: 10px;
        background-color: rgba(255,255,255,.5);
        -webkit-transform: rotate(-45deg);
        transform: rotate(-45deg);
        -webkit-animation: logoLights 1s ease-in 1s infinite;
        animation: logoLights 1s ease-in 1s infinite;
      }

      span {
        margin-left: 10px;
      }

      span, img {
        vertical-align: middle;
      }
    }

    .common-header--nav {
      display: flex;
      align-items: center;

      .nav-item {
        position: relative;
        display: inline-block;
        vertical-align: middle;

        &.hot:before {
          content: "";
          width: 8px;
          height: 8px;
          background: var(--bomaos-edg-color);
          transform: rotate(250deg);
          -webkit-transform: rotate(250deg);
          position: absolute;
          z-index: 1;
          top: -8px;
          right: 11px;
        }

        &.hot:after {
          content: "BUY";
          width: 30px;
          height: 16px;
          line-height: 16px;
          color: var(--bomaos-white);
          font-size: 12px;
          text-align: center;
          position: absolute;
          right: -10px;
          top: -15px;
          transform: scale(0.75);
          border-radius: 10px;
          padding: 0 3px;
          z-index: 2;
          background-image: linear-gradient(90deg, var(--bomaos-edg-color) 0%, var(--bomaos-edg-color-1) 100%);
        }

        &.new:before {
          content: "";
          width: 8px;
          height: 8px;
          background: var(--bomaos-edg-color-2);
          transform: rotate(250deg);
          -webkit-transform: rotate(250deg);
          position: absolute;
          z-index: 1;
          top: -8px;
          right: 11px;
        }

        &.new:after {
          content: "常用";
          width: 30px;
          height: 16px;
          line-height: 16px;
          color: var(--bomaos-white);
          font-size: 12px;
          text-align: center;
          position: absolute;
          right: -10px;
          top: -15px;
          transform: scale(0.75);
          border-radius: 10px;
          padding: 0 3px;
          z-index: 2;
          background-image: linear-gradient(90deg, var(--bomaos-edg-color-2) 0%, var(--bomaos-edg-color-3) 100%);
        }

        :deep(.icon) {
          fill: var(--bomaos-gray-8);
        }

        &>.bomaos-this {
          color: var(--bomaos-color-primary);

          &:after {
            width: 15px;
          }
        }

        a {
          color: var(--bomaos-text-color);
          font-size: 17px;
          font-weight: bold;
          padding: 0 5px;
          position: relative;
          cursor: pointer;
          display: block;
          transition: all .3s;
          -webkit-transition: all .3s;

          &:hover, &>.bomaos-this {
            color: var(--bomaos-color-primary);

            &:after {
              width: 15px;
            }
          }

          &:after {
            content: '';
            position: absolute;
            bottom: -9px;
            left: 0;
            right: 0;
            width: 0;
            margin: 0 auto;
            height: 4px;
            background-color: var(--bomaos-color-primary);
            border-radius: 2px;
            transition: width .2s ease-out;
          }

          .bomaos-this {
            &:after {
              width: 20%;
            }
          }
        }
      }
    }

    .common-header--avatar {
      display: flex;
      align-items: center;
      justify-content: flex-end;

      .mobile-img-border {
        display: flex;
        align-items: center;
      }
    }
  }
}

/* 深色主题下减弱 logo 扫光，避免出现明显的白色斜条 */
html.van-theme-dark .bomaos-header .main-header .common-header--logo::before {
  opacity: 0.12;
}

@keyframes logoLights {
  0% { left: -90px; top: 0; }
  to { left: 90px; top: 0; }
}
</style>