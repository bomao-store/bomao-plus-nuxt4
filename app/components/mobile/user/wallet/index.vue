<script setup lang="ts">
import {formatAmount} from "~/utils/common-util";
import {useMemberStore} from "~/store/useMemberStore";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import type {PaymentResult} from "~/api/income/orders/model";
import {useFeatureSettings} from "~/composables/useFeatureSettings";

const setting = useSettingStore().setting as StoreSetting;
const { features } = useFeatureSettings();

const { info } = storeToRefs(useMemberStore());
/* 数据列表 star */
const active = ref(0);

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

/* 金额充值 */
const showRecharge = ref<boolean>(false);
const onRecharge = () => {
  showRecharge.value = true;
}

/* 卡密兑换 */
const showExchange = ref<boolean>(false);
const onExchange = () => {
  showExchange.value = true;
}

/**
 * 打开扫码支付
 */
const paymentResult = ref<PaymentResult | null>(null)
const showPaymentResult = ref<boolean>(false)

const openQrcodePayment = (value: PaymentResult) => {
  paymentResult.value = value
  showPaymentResult.value = true;
}

useHead({
  title: '我的钱包 - ' + setting.websiteName,
  meta: [
    { name: 'Keywords', content: setting.keywords },
    { name: 'description', content: setting.description },
  ],
})
</script>

<template>
  <div>
    <div class="bomao-cost">
      <div class="balance">
        <div class="text">
          <span>我的金额</span>
          <div>
            <span class="currency" style="font-size: 18px;">¥</span>
            {{ formatAmount(info?.balance) }}
          </div>
        </div>
        <van-divider dashed :style="{ borderColor: '#dcdcdc'}"/>
        <div class="handler">
          <div class="bomaos-row">
            <n-button v-if="features.cardExchange" strong secondary type="warning" block @click="onExchange" style="flex-shrink: inherit;">
              <template #icon>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 1024 1024">
                  <path d="M508.2112 917.248a411.4432 411.4432 0 1 1 411.4944-411.4432 411.904 411.904 0 0 1-411.4944 411.4432z m0-751.2064a339.7632 339.7632 0 1 0 339.8144 339.7632 340.1728 340.1728 0 0 0-339.8144-339.7632z" fill="currentColor"></path>
                  <path d="M661.1456 458.7008H342.3744a35.84 35.84 0 0 1 0-71.68h238.4384l-36.1984-40.2944a35.84 35.84 0 1 1 53.3504-47.872l89.856 100.096a35.84 35.84 0 0 1-26.6752 59.7504zM432.2304 693.2992a35.5328 35.5328 0 0 1-26.6752-11.9296l-89.856-100.096a35.84 35.84 0 0 1 26.6752-59.7504h318.7712a35.84 35.84 0 0 1 0 71.68H422.7072l36.1984 40.3456a35.84 35.84 0 0 1-26.6752 59.7504z" fill="currentColor"></path>
                </svg>
              </template>
              卡密兑换
            </n-button>
            <n-button strong secondary type="primary" block @click="onRecharge" style="flex-shrink: inherit;">
              <template #icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"  width="32" height="32">
                  <path d="M506.1 922.7c-222.4 0-403.3-184.9-403.3-412.2S283.7 98.2 506.1 98.2c164.2 0 310.6 100.3 373.1 255.4 8.5 21.1-1.7 45.1-22.8 53.6-21.2 8.5-45.1-1.7-53.6-22.8C753 260.6 636.5 180.6 506.2 180.6c-176.9 0-320.9 147.9-320.9 329.8s144 329.8 320.9 329.8c161.2 0 298-123.7 318.3-287.8 2.8-22.6 23.5-38.7 46-35.8 22.6 2.8 38.6 23.4 35.9 46-25.5 205.3-197.5 360.1-400.3 360.1z" fill="currentColor"></path>
                  <path d="M846.5 423.2c-4.1 0-8.2-0.6-12.2-1.8l-130.8-40.5c-21.7-6.7-33.9-29.8-27.2-51.6 6.7-21.8 29.8-34 51.6-27.2l90.9 28.1 27.7-94c6.4-21.8 29.4-34.3 51.2-27.9 21.8 6.4 34.3 29.4 27.9 51.2l-39.5 134.1c-3.1 10.6-10.3 19.5-20.1 24.7-6.1 3.3-12.8 4.9-19.5 4.9zM613.9 516.3H395.5c-22.8 0-41.2-18.5-41.2-41.2s18.5-41.2 41.2-41.2h218.4c22.8 0 41.2 18.5 41.2 41.2s-18.4 41.2-41.2 41.2zM613.9 641.5H395.5c-22.8 0-41.2-18.5-41.2-41.2s18.5-41.2 41.2-41.2h218.4c22.8 0 41.2 18.5 41.2 41.2s-18.4 41.2-41.2 41.2z" fill="currentColor"></path>
                  <path d="M504.7 722.6c-22.8 0-41.2-18.5-41.2-41.2V494.1c0-22.8 18.5-41.2 41.2-41.2s41.2 18.5 41.2 41.2v187.3c0 22.8-18.4 41.2-41.2 41.2z" fill="currentColor"></path>
                  <path d="M488.4 491.3c-10.5 0-21.1-4-29.1-12.1l-83.7-83.6c-16.1-16.1-16.1-42.2 0-58.3 16.1-16.1 42.2-16.1 58.3 0l83.7 83.6c16.1 16.1 16.1 42.2 0 58.3-8.1 8.1-18.7 12.1-29.2 12.1z" fill="currentColor"></path>
                  <path d="M519.4 491.3c-10.5 0-21.1-4-29.1-12.1-16.1-16.1-16.1-42.2 0-58.3l85.2-85.2c16.1-16.1 42.2-16.1 58.3 0 16.1 16.1 16.1 42.2 0 58.3l-85.2 85.2c-8.1 8.1-18.6 12.1-29.2 12.1z" fill="currentColor"></path>
                </svg>
              </template>
              充值金额
            </n-button>
          </div>
        </div>
      </div>
      <a-divider style="margin: 15px 0"/>
      <common-view-md :content="setting.rechargeNotice as string" />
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
        class="wallet-tabs"
        :style="tabsStyle"
    >
      <n-tab-pane :name="0" tab="消费记录">
        <mobile-user-wallet-recharge-expenses />
      </n-tab-pane>
      <n-tab-pane :name="1" tab="余额记录">
        <mobile-user-wallet-recharge-record />
      </n-tab-pane>
    </n-tabs>
    <mobile-user-wallet-recharge-card-exchange v-if="features.cardExchange" v-model:visible="showExchange" />
    <mobile-user-wallet-recharge-submit v-model:visible="showRecharge"  @done="openQrcodePayment"/>
    <mobile-user-wallet-recharge-submit-components-payment-confirm v-model:visible="showPaymentResult" :payment-result="paymentResult" />
  </div>
</template>

<style scoped lang="less">
.bomao-cost {
  background-color: var(--bomaos-background-color);
  padding: 15px;
  border-bottom: 1px solid #f3f3f3;
}

.bomao-cost .balance {
  padding: 15px;
  border-radius: 8px;
  background: #f7f8fc;
  position: relative;
}

.bomao-cost .balance .text div .currency {
  color: #404045;
}

html.van-theme-dark .bomao-cost {
  border-bottom-color: #45494a;
}

html.van-theme-dark .bomao-cost .balance {
  background: var(--bomaos-surface-soft);
}

html.van-theme-dark .bomao-cost .balance .text span {
  color: var(--bomaos-gray-7);
}

html.van-theme-dark .bomao-cost .balance .text div {
  color: var(--bomaos-gray-10);
}

html.van-theme-dark .bomao-cost .balance .text div .currency {
  color: var(--bomaos-gray-8);
}

.bomao-cost .balance .text span {
  font-size: 15px;
  color: #707075;
}

.bomao-cost .balance .text div {
  margin-top: 10px;
  line-height: 1;
  font-weight: 600;
  font-size: 47px;
  color: #0e0e10;
  font-family: v-sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
}

.bomao-cost .balance {
  display: flex;
  justify-content: space-between;
  flex-direction: column;
}

.wallet-tabs {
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

.bomaos-icon {
  position: absolute;
  width: 70px;
  height: 70px;
  right: 15px;
  top: 15px;
}

.coin-list {
  display: flex;
  align-items: center;
}

.coin-item {
  font-size: 12px;
  color: var(--bomaos-text-color)666;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.coin-item a {
  color: #F56C6C;
}

.handler {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}
</style>