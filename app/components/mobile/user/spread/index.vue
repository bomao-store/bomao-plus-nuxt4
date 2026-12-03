<script setup lang="ts">
import {formatAmount} from "~/utils/common-util";
import {useMemberStore} from "~/store/useMemberStore";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";

const setting = useSettingStore().setting || ({} as StoreSetting);

const memberStore = useMemberStore();
memberStore.fetchMemberInfo();
const { info } = storeToRefs(memberStore);
const requestURL = useRequestURL();
const active = ref(0);
const recordKey = ref(0);

const tabsStyle = {
  '--n-tab-font-size': '15px',
  '--n-tab-gap': '16px',
  '--n-tab-padding': '12px 0',
  '--n-tab-font-weight-active': '600',
  '--n-tab-text-color': 'var(--bomaos-gray-7)',
  '--n-tab-text-color-active': 'var(--bomaos-color-primary)',
  '--n-tab-text-color-hover': 'var(--bomaos-color-primary)',
  '--n-bar-color': 'var(--bomaos-color-primary)',
  '--n-pane-padding-top': '0px'
};
const refreshRecords = () => {
  recordKey.value += 1;
  memberStore.fetchMemberInfo();
};
const inviteUrl = computed(() => {
  const sid = info.value?.sid;
  if (!sid) return '';
  const url = new URL(requestURL.origin);
  url.searchParams.set('sid', sid);
  return url.toString();
});

const onCopySidUrl = (value: string) => {
  if (!value) {
    showNotify({ type: 'warning', message: '推广链接尚未加载完成' });
    return;
  }
  if (!navigator.clipboard) {
    showNotify({ type: "warning", message: "当前浏览器不支持复制，请手动复制" });
    return;
  }
  navigator.clipboard.writeText(value)
      .then(() => {
        showNotify({ type: 'success', message: '复制成功' });
      })
      .catch(err => {
        showNotify({ type: 'warning', message: '复制失败' });
      });
}

/* 划转积分到金额 */
const showTransfer = ref<boolean>(false);
const submitTransfer = () => {
  showTransfer.value = true;
}

/* 积分提现 */
const showWithdrawal = ref(false);
const submitWithdrawal = ()  => {
  showWithdrawal.value = true;
}

useHead({
  title: '邀请返利 - ' + setting.websiteName,
  meta: [
    { name: 'Keywords', content: setting.keywords },
    { name: 'description', content: setting.description },
  ],
})
</script>

<template>
  <div class="wrapper">
    <van-cell-group :border="false">
      <van-cell center>
        <template #title>
          <div class="left">
            邀请下单返积分{{ info?.rebatePercentage ?? 0 }}%
            <div class="desc">有渠道可联系站长提升积分比例哦</div>
            <div class="url-wrapper" @click="onCopySidUrl(inviteUrl)">{{inviteUrl}}</div>
          </div>
        </template>
        <template #right-icon>
          <div style="border: 1px solid rgb(0 0 0 / 9%); border-radius: 8px; background-color: var(--bomaos-background-color);">
            <n-qr-code :value="inviteUrl" :size="75" :padding="10"/>
          </div>
        </template>
      </van-cell>
    </van-cell-group>
    <div class="detail">
      <van-grid
          :column-num="2"
          :gutter="15"
          :center="false"
      >
        <van-grid-item>
          <template #default>
            <div class="text-content statistics">
              <div class="number">{{ info?.totalOrdersCount ?? 0 }}</div>
              <div class="label">订单总数</div>
            </div>
          </template>
        </van-grid-item>
        <van-grid-item>
          <template #default>
            <div class="text-content statistics">
              <div class="number">{{ formatAmount(info?.rebateAmount) }}</div>
              <div class="label">我的积分</div>
            </div>
          </template>
        </van-grid-item>
      </van-grid>
      <div style="padding: 15px 15px 0">
        <div class="bomaos-row">
          <n-button
              type="primary"
              size="large"
              block
              strong
              secondary
              style="flex-shrink: inherit"
              @click="submitTransfer"
          >
            积分转金额
          </n-button>
          <n-button
              type="success"
              size="large"
              strong
              secondary
              block
              style="flex-shrink: inherit"
              @click="submitWithdrawal"
          >
            提现积分
          </n-button>
        </div>
        <a-divider style="margin: 20px 0"/>
        <common-view-md :content="setting.rebateAnnouncement as string" />
      </div>
    </div>
    <!--
      不用 van-tabs：Vant Tabs 的导航依赖客户端测量，SSR 输出为空，
      刷新时会先白屏再补出来。n-tabs 支持 SSR。
    -->
    <n-tabs
        v-model:value="active"
        type="line"
        :bar-width="20"
        :tabs-padding="12"
        :center-active-tab="true"
        class="spread-tabs"
        :style="tabsStyle"
    >
      <n-tab-pane :name="0" tab="邀请用户">
        <mobile-user-spread-record-member :key="`member-${recordKey}`" />
      </n-tab-pane>
      <n-tab-pane :name="1" tab="返利订单">
        <mobile-user-spread-record-orders :key="`orders-${recordKey}`" />
      </n-tab-pane>
      <n-tab-pane :name="2" tab="积分划转/提现">
        <mobile-user-spread-record-withdraw :key="`withdraw-${recordKey}`" />
      </n-tab-pane>
    </n-tabs>
    <mobile-user-spread-transfer v-model:visible="showTransfer" @done="refreshRecords" />
    <mobile-user-spread-withdraw v-model:visible="showWithdrawal" @done="refreshRecords" />
  </div>
</template>

<style scoped lang="less">
.wrapper :deep(.van-cell-group .van-cell .van-cell__title) .left {
  font-weight: 600;
  font-size: 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
}

.wrapper :deep(.van-cell-group .van-cell) {
  padding: 15px;
}

.wrapper :deep(.van-cell-group .van-cell .van-cell__title) {
  margin-right: 10px;
}

.wrapper :deep(.van-cell-group .van-cell .van-cell__title) .left .desc {
  font-weight: 400;
  font-size: 12px;
  opacity: .6;
  padding: 0 0 8px
}

.wrapper :deep(.van-cell-group .van-cell .van-cell__title) .left .url-wrapper {
  font-weight: 400;
  padding: 5px 5px;
  line-height: 1.2;
  background-color: #edf1f4;
  font-size: 12px;
  border-radius: 4px;
}

.wrapper :deep(.van-cell-group .van-cell) .icon-wrapper {
  cursor: pointer;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  background: rgb(26 137 251 / 12%);
  color: #1a89fa;
  font-size: 30px;
}

.spread-tabs {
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

:deep(.van-grid-item__content) {
  padding: 10px;
}

.text-content {
  border-radius: 0.26667rem;
  text-align: center;
  font-size: 14px;
  color: #ed6a0c;
  position: relative;
}

.wrapper .text-content {
  color: #101010;
}

.wrapper .statistics .number {
  font-size: 20px;
  font-weight: 500;
}

.wrapper .statistics .label {
  font-size: 13px;
  margin-top: 0.26667rem;
  color: var(--bomaos-text-color);
}

.wrapper .statistics .withdraw {
  background: rgb(26 137 250 / 10%);
  color: #1a89fa;
  position: absolute;
  right: -15px;
  top: -15px;
  width: 80px;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 0 7px;
}

.wrapper .detail {
  background-color: var(--bomaos-background-color);
  padding: 15px 0;
  font-size: 18px;
  border-bottom: 1px solid #f4f6f7;
  border-top: 1px solid #f4f6f7;
}

/* 深色主题适配 */
html.van-theme-dark .wrapper :deep(.van-cell-group .van-cell .van-cell__title) .left .url-wrapper {
  background-color: var(--bomaos-surface-soft);
}

html.van-theme-dark :deep(.van-tabs__wrap) {
  border-bottom-color: #45494a;
}

html.van-theme-dark .wrapper .detail {
  border-bottom-color: #45494a;
  border-top-color: #45494a;
}
</style>