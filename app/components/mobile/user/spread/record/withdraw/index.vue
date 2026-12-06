<script setup lang="ts">
import {reactive, ref} from "vue";
import {showNotify} from "vant";
import {formatAmount} from "~/utils/common-util";
import {pageWithdrawRecords} from "@/api/member/withdraw-record";
import type {WithdrawRecord, WithdrawRecordParam} from "@/api/member/withdraw-record/model";

const list = ref<WithdrawRecord[]>([]);
const finished = ref(false);
const loading = ref(false);
const refreshing = ref(false);
const requesting = ref(false);

const params = reactive<WithdrawRecordParam>({
  page: 1,
  limit: 5
});

const isTransfer = (item: WithdrawRecord) =>
  item.withdrawType === '划转' || item.summary === '积分转金币';

const statusText = (item: WithdrawRecord) => {
  if (isTransfer(item)) return '划转成功';
  if (item.status === 1) return '提现成功';
  if (item.status === 2) return '提现失败';
  return '等待到账';
};

const onLoad = async () => {
  if (requesting.value) {
    loading.value = false;
    return;
  }
  requesting.value = true;
  try {
    const res = await pageWithdrawRecords({...params});
    list.value.push(...res.list);
    if (list.value.length >= res.count || res.list.length < (params.limit ?? 5)) {
      finished.value = true;
    } else {
      params.page = (params.page ?? 1) + 1;
    }
  } catch (error: any) {
    finished.value = true;
    showNotify({type: 'warning', message: error?.message ?? '加载失败'});
  } finally {
    loading.value = false;
    refreshing.value = false;
    requesting.value = false;
  }
};

const onRefresh = () => {
  list.value = [];
  finished.value = false;
  params.page = 1;
  refreshing.value = true;
  loading.value = true;
  onLoad();
};
</script>

<template>
  <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
    <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="onLoad"
        style="margin-top: 15px"
    >
      <van-cell-group inset>
        <div v-for="(item, index) in list" :key="item.id ?? index" class="bomaos-order-item" :style="{borderTop: index == 0 ? 'none' : '1px solid rgb(238 240 242)'}">
          <div class="bomaos-order-detail">
            <div class="bomaos-order-title">
              <h3>收款账号: {{ item.account }}</h3>
              <span :style="{ color: item.status === 2 ? 'var(--bomaos-danger)' : undefined }">
                {{ statusText(item) }}
              </span>
            </div>
            <div class="bomaos-order-bottom">
              <h4>{{ isTransfer(item) ? '划转时间' : '提现时间' }}: {{ item.createTime }}</h4>
              <span>消耗积分: {{ formatAmount(item.money) }}</span>
              <span>手续花费: {{ formatAmount(item.withdrawFee) }}</span>
              <span>实际到账: {{ formatAmount(item.actualMoney) }}</span>
            </div>
            <div class="paytime">{{ isTransfer(item) ? '划转说明' : '提现说明' }}: {{ item.remark || item.summary }}</div>
          </div>
        </div>
      </van-cell-group>
    </van-list>
  </van-pull-refresh>
</template>

<style scoped lang="less">
.bomaos-order-item {
  display: flex;
  flex-direction: row;
  padding: 15px;
  align-items: flex-start;
}

.bomaos-order-item .bomaos-order-detail {
  width: 100%;
  display: flex;
  flex-direction: column;
}

.bomaos-order-item .bomaos-order-detail .paytime{
  color: var(--bomaos-text-color);
  font-size: 12px;
  margin-top: 5px;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-title {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-title h3 {
  font-size: 16px;
  font-weight: 400;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-title span {
  font-weight: bold;
  font-size: 15px;
  color: #409EFF;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-bottom {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-top: 8px;
  flex-direction: column;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-bottom h4 {
  color: var(--bomaos-text-color);
  font-size: 12px;
  font-weight: normal;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-bottom span {
  font-size: 12px;
  color: var(--bomaos-text-color);
}
</style>