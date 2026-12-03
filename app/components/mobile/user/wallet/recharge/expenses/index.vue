<template>
  <div v-if="state" style="margin: 15px">
    <mobile-common-empty description="暂无消费记录" height="calc(100vh - 415px)">
      <template #icon>
        <svg width="64" height="41" viewBox="0 0 64 41" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(0 1)" fill="none" fill-rule="evenodd">
            <ellipse fill="#f5f5f5" cx="32" cy="33" rx="32" ry="7"></ellipse>
            <g fill-rule="nonzero" stroke="#d9d9d9">
              <path d="M55 12.76L44.854 1.258C44.367.474 43.656 0 42.907 0H21.093c-.749 0-1.46.474-1.947 1.257L9 12.761V22h46v-9.24z"></path>
              <path d="M41.613 15.931c0-1.605.994-2.93 2.227-2.931H55v18.137C55 33.26 53.68 35 52.05 35h-40.1C10.32 35 9 33.259 9 31.137V13h11.16c1.233 0 2.227 1.323 2.227 2.928v.022c0 1.605 1.005 2.901 2.237 2.901h14.752c1.232 0 2.237-1.308 2.237-2.913v-.007z" fill="#fafafa"></path>
            </g>
          </g>
        </svg>
      </template>
    </mobile-common-empty>
  </div>
  <div v-else>
    <div class="bomaos-wrapper">
      <n-row :gutter="[15, 0]">
        <n-col :span="24" class="van-clearfix" v-for="(item, index) in list" :key="item.id">
          <div class="bomaos-order-item" :style="{borderTop: index == 0 ? 'none' : '1px solid rgb(238 240 242)'}">
            <div class="bomaos-order-detail">
              <div class="bomaos-order-title">
                <h3>{{ item.name }}</h3>
                <!--              <span>
                                {{ item.recordType == 1 ? '收入' : '消费' }}
                              </span> &lt;!&ndash; 积分 &ndash;&gt;-->
              </div>
              <div class="bomaos-order-bottom">
                <h4>付款金额: {{ item.money }}</h4>
                <span>剩余金额: {{ item.balance }}</span>
              </div>
              <div class="paytime">订单号: {{ item.orderId }}</div>
              <div class="paytime">支付方式: <span :style="{ color: getNameAndColor(item.paymentType)?.color}">{{ getNameAndColor(item.paymentType)?.name }}</span></div>
              <div class="paytime">消费时间: {{ item.createTime }}</div>
            </div>
          </div>
        </n-col>
      </n-row>
    </div>
    <div style="margin-top: 20px; margin-bottom: 20px; display: flex; justify-content: center;">
      <n-button strong secondary round type="primary" :loading="loading" :disabled="disabled" @click="handleInfiniteOnLoad">
        {{ disabled ? '加载完成' : '加载更多' }}
      </n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import {pageMoneyRecords} from "~/api/income/money-record";
import type {MoneyRecord, MoneyRecordParam} from "~/api/income/money-record/model";

const list = ref<MoneyRecord[]>([]);

/**
 * 提交的附加内容
 */
const params = reactive<MoneyRecordParam>({
  page: 1,
  limit: 5
});

// 初始不显示空状态，等首次请求结束后再决定
const state = ref(false);
const loading = ref(false);
const disabled = ref(false);
const page = ref<number>(0);

const handleInfiniteOnLoad = () => {
  if (loading.value || disabled.value) {
    return;
  }
  const nextPage = list.value.length === 0 ? 1 : page.value + 1;
  query(params.limit, nextPage);
};

/**
 * 查询订单数据
 * @param limit
 * @param page
 */
const query = async (limit?: number, page?: number) => {
  loading.value = true;
  try {
    const res = await pageMoneyRecords({limit, page});
    const rows = res?.list ?? [];
    if (page === 1) {
      list.value = [...rows];
    } else {
      list.value.push(...rows);
    }
    page.value = page ?? 1;
    state.value = list.value.length === 0;
    if (rows.length === 0 || list.value.length >= Number(res?.count ?? 0)) {
      disabled.value = true;
    }
  } catch (e) {
    // 请求失败时保留现有列表并允许用户再次点击重试
    state.value = list.value.length === 0;
  } finally {
    loading.value = false;
  }
}

/* 初始化数据 */
onMounted(() => {
  page.value = 0;
  handleInfiniteOnLoad();
})
</script>

<style scoped>
.bomaos-wrapper {
  margin: 15px;
  background-color: var(--bomaos-background-color);
  border-radius: 8px
}

.van-theme-dark .bomaos-wrapper {
  background-color: var(--bomaos-background-color);
}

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

.van-theme-dark .bomaos-order-item .bomaos-order-detail .paytime {
  color: var(--bomaos-gray-6);;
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

.van-theme-dark .bomaos-order-item .bomaos-order-detail .bomaos-order-title h3 {
  color: var(--bomaos-white);
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-title span {
  font-weight: bold;
  font-size: 15px;
  color: #F56C6C;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-bottom h4 {
  color: var(--bomaos-text-color);
  font-size: 12px;
  font-weight: normal;
}

.van-theme-dark .bomaos-order-item .bomaos-order-detail .bomaos-order-bottom h4 {
  color: var(--bomaos-gray-6);;
}

.bomaos-order-item .bomaos-order-detail .bomaos-order-bottom span {
  font-size: 12px;
  color: var(--bomaos-text-color);
}

.van-theme-dark .bomaos-order-item .bomaos-order-detail .bomaos-order-bottom span {
  color: var(--bomaos-gray-6);;
}
</style>