<script setup lang="ts">
import {formatAmount} from "~/utils/common-util";
import {useMemberStore} from "~/store/useMemberStore";
import {useFeatureSettings} from "~/composables/useFeatureSettings";
import {useMemberMessages} from "~/composables/useMemberMessages";

const memberStore = useMemberStore();
memberStore.fetchMemberInfo();

const route = useRoute();
const { info } = storeToRefs(useMemberStore());
const { features } = useFeatureSettings();
const { unreadCount, refreshUnreadCount } = useMemberMessages();

const tabsRef = ref<HTMLElement | null>(null);

/* 当前 tab 可能在小屏上被裁到右侧，切换后滚动到可见区域 */
const scrollActiveTabIntoView = async () => {
  await nextTick();
  const el = tabsRef.value?.querySelector<HTMLElement>('.mine-tab.is-active');
  el?.scrollIntoView({inline: 'center', block: 'nearest'});
};

// 使用原生链接渲染导航：Vant Tabs 的导航无法在 SSR 阶段输出，
// 刷新时会先空白再出现，这里直接输出链接保证服务端 HTML 完整。
// 商店设置关闭的功能不展示对应入口。
const tabs = computed(() => [
  { title: '我的订单', to: '/user/orders' },
  {
    title: unreadCount.value > 0 ? `我的消息(${unreadCount.value})` : '我的消息',
    to: '/user/messages'
  },
  { title: '我的钱包', to: '/user/wallet' },
  ...(features.value.member ? [{ title: '我的会员', to: '/user/join-agent' }] : []),
  ...(features.value.inviteRebate ? [{ title: '邀请返利', to: '/user/spread' }] : []),
  ...(features.value.reseller ? [{ title: '分销中心', to: '/user/reseller' }] : []),
  ...(features.value.apiIntegration ? [{ title: 'API对接', to: '/user/api' }] : []),
  { title: '个人资料', to: '/user/profile' }
]);

const active = computed(() => {
  const index = tabs.value.findIndex((tab) => tab.to === route.path);
  return index >= 0 ? index : 0;
});

watch(active, () => {
  scrollActiveTabIntoView();
});

onMounted(() => {
  scrollActiveTabIntoView();
  if (useCookie('token').value) {
    refreshUnreadCount();
  }
});
</script>

<template>
  <div>
    <div class="mine-header">
      <div class="content">
        <div class="nact-selllist-icon"></div>
        <div class="author">
          <div class="main">
            <div style="width: 60px; height: 60px">
              <van-image
                  round
                  width="60px"
                  height="60px"
                  fit="cover"
                  style="border: 2px solid var(--bomaos-white)fff"
                  :src="info?.avatar ? info.avatar : '/assets/images/avatar.svg'"
              />
            </div>
            <div class="info">
              <div>
                <span>{{ info?.nickName }}</span>
              </div>
              <span class="user-id">{{ info?.email }}</span>
            </div>
          </div>
          <van-icon name="arrow" color="white" size="20"/>
        </div>
        <div class="statistical">
          <div class="bd">
            <dl style="position: relative; display: block; -webkit-box-flex: 1; -webkit-flex: 1; flex: 1;">
              <dt>{{ formatAmount(info?.balance) }}</dt>
              <dd>钱包金额</dd>
            </dl>
            <dl class="dd-box" style="position: relative; display: block; -webkit-box-flex: 1; -webkit-flex: 1; flex: 1;">
              <dt>{{ info?.totalOrdersCount ?? 0 }}</dt>
              <dd>订单数量</dd>
            </dl>
            <dl v-if="features.inviteRebate" class="dd-box" style="position: relative; display: block; -webkit-box-flex: 1; -webkit-flex: 1; flex: 1;">
              <dt>{{ formatAmount(info?.rebateAmount) }}</dt>
              <dd>我的积分</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
    <nav ref="tabsRef" class="mine-tabs" aria-label="个人中心导航">
      <nuxt-link
          v-for="(tab, index) in tabs"
          :key="tab.to"
          :to="tab.to"
          class="mine-tab"
          :class="{ 'is-active': active === index }"
      >
        {{ tab.title }}
      </nuxt-link>
    </nav>
    <NuxtPage />
  </div>
</template>

<style scoped lang="less">
.mine-header {
  background-color: var(--bomaos-background-color);
  box-shadow: 0 -4px 50px #291b4408;
  padding: 15px 0;

  .content {
    position: relative;
    display: flex;
    flex-direction: column;
    border-radius: 8px;
    padding: 15px;
    margin: 0 15px;
    background-color: var(--bomaos-color-primary);

    .nact-selllist-icon {
      background-image: url(/assets/images/user/backer.png);
      position: absolute;
      width: 158px;
      height: 100px;
      background-repeat: no-repeat;
      background-size: cover;
      background-position: center;
      opacity: 0.3;
      z-index: 0;
      right: 0px;
      bottom: 0px;
    }

    .author {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 10px 0 10px;

      .main {
        display: flex;
        align-items: center;

        .info {
          margin-left: 15px;

          div {
            font-weight: bold;
            margin-bottom: 10px;
            span {
              color: var(--bomaos-white);
              font-size: 20px;
            }
          }

          .user-id {
            color: #f1f1f1;
            font-size: 13px;
            text-shadow: 0 1px 1px rgb(92 92 92 / 20%);
          }
        }
      }
    }

    .statistical {
      .bd {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-around;
        text-align: center;
        padding-top: 20px;
        padding-bottom: 10px;

        dt {
          font-size: 18px;
          color: var(--bomaos-white)fff;
          font-weight: 600;
          margin-bottom: 5px;
        }

        dd {
          margin-inline-start: 0;
          font-size: 12px;
          color: var(--bomaos-white)fff;
        }

        .dd-box:after {
          content: " ";
          position: absolute;
          left: 0;
          top: 0;
          width: 1px;
          bottom: 0;
          border-left: 1px solid rgb(0 0 0 / 21%);
          color: rgba(0, 0, 0, 0.1);
          -webkit-transform-origin: 0 0;
          transform-origin: 0 0;
          -webkit-transform: scaleX(0.5);
          transform: scaleX(0.5);
        }
      }
    }
  }
}

/*
 * 不要给标签栏设置 justify-content: center。
 * tab 总宽度超过屏幕时，居中会让左侧溢出部分无法通过横向滚动到达，
 * 导致第一个「我的订单」被裁掉看不见。
 */
.mine-tabs {
  display: flex;
  overflow-x: auto;
  background: var(--bomaos-background-color);
  border-bottom: 1px solid var(--bomaos-active-color);
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.mine-tab {
  flex: 0 0 auto;
  position: relative;
  padding: 16px 14px;
  font-size: 17px;
  line-height: 1.4;
  color: var(--bomaos-gray-7);
  transition: color 0.2s;

  &.is-active {
    color: var(--bomaos-color-primary);
    font-weight: 600;
  }

  &.is-active::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: 4px;
    width: 20px;
    height: 2px;
    border-radius: 2px;
    transform: translateX(-50%);
    background: var(--bomaos-color-primary);
  }
}

/* 深色主题下用户头部卡片用更深的品牌红，保证白色文字对比度 */
html.van-theme-dark .mine-header .content {
  background-color: #9E3B3B;
}
</style>