<script setup lang="ts">
import type {OrdersDto} from "~/api/income/orders/model";
import {pageOrders} from "~/api/income/orders";
import {ref} from "vue";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";

const setting = useSettingStore().setting as StoreSetting;

const showCheck = ref<boolean>(false);
// 当前编辑数据
const current = ref<OrdersDto | null>(null);

/**
 * 打开查看卡密
 * @param value
 */
const openCheck = (value: OrdersDto) => {
  showCheck.value = true;
  current.value = value;
}

const ordersList = ref<OrdersDto[]>([]);
/* 路由和路由器实例 */
const route = useRoute();

/* 当前页码从 URL 获取，默认 1 */
const currentPage = ref<number>(parseInt(route.query.page as string) || 1);
const total = ref<number>(0);

/* 加载状态 */
const isLoading = ref<boolean>(false);

/* 请求序号：只接受最后一次请求的结果，避免快速翻页时旧数据覆盖新数据 */
let latestRequest = 0;

/* 获取订单数据 */
const getOrders = async (page: number) => {
  const requestId = ++latestRequest;
  isLoading.value = true; // 开始加载
  try {
    const data = await pageOrders({ limit: 6, page });
    if (requestId !== latestRequest) {
      return null;
    }
    return {
      list: data.list as OrdersDto[],
      count: data.count,
    };
  } catch (e) {
    console.error(e);
    return requestId === latestRequest ? { list: [], count: 0 } : null;
  } finally {
    if (requestId === latestRequest) {
      isLoading.value = false; // 加载完成
    }
  }
};

/* 首次加载时获取图册数据，并返回值 */
const { data } = await useAsyncData("read_orders", () => getOrders(currentPage.value));

/* 更新 photoList 和 total */
if (data.value) {
  ordersList.value = data.value.list;
  total.value = data.value.count;
}

/* 监听路由中 page 参数的变化（返回上一页时可能没有 page 参数，重置到第 1 页） */
watch(
    () => route.query.page,
    async (newPage, oldPage) => {
      const isSamePage = newPage === oldPage;
      if (isSamePage) return; // 如果是跳转到同一个页面，不刷新数据

      const page = Math.max(1, parseInt(newPage as string) || 1);
      currentPage.value = page;
      const res = await getOrders(page);
      if (!res) return; // 已过期请求
      ordersList.value = res.list;
      total.value = res.count;
    }
);

/* 当用户点击分页时更新 URL 中的 page 参数 */
const changePage = (page: number) => {
  window.scrollTo({ top: 0, behavior: "smooth" }); // 回到顶部
  navigateTo({ query: { ...route.query, page } });
};

useHead({
  title: '我的订单 - ' + setting.websiteName,
  meta: [
    { name: 'Keywords', content: setting.keywords },
    { name: 'description', content: setting.description },
  ],
})
</script>

<template>
  <div style="margin: 15px">
    <n-card v-if="setting.orderAnnouncement" :bordered="false" style="margin-bottom: 15px">
      <common-view-md :content="setting.orderAnnouncement as string" />
    </n-card>
    <template v-if="!isLoading">
      <div v-if="ordersList.length !== 0">
        <n-row :gutter="[15, 15]">
          <n-col
              v-for="item in ordersList"
              :key="item.orderId"
              :span="24"
          >
            <mobile-user-orders-order-item :data="item" @done="openCheck"/>
          </n-col>
        </n-row>
      </div>
      <mobile-common-empty v-else description="您还未购买任何商品" height="500px" :is-button="true">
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
        <template #button>
          <n-button strong secondary round type="primary" icon-placement="right" @click="navigateTo('/')">
            <template #icon>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"><path fill="currentColor" d="M4 11v2h12l-5.5 5.5l1.42 1.42L19.84 12l-7.92-7.92L10.5 5.5L16 11z"/></svg>
            </template>
            前往购买
          </n-button>
        </template>
      </mobile-common-empty>
    </template>
    <template v-else>
      <n-row :gutter="[15, 15]">
        <n-col
            v-for="index in 6"
            :key="index"
            :span="24"
        >
          <mobile-user-orders-order-skeleton />
        </n-col>
      </n-row>
    </template>
    <div style="margin-top: 15px; display: flex; align-items: center; justify-content: center;">
      <a-pagination
          v-model:current="currentPage"
          :total="total"
          :pageSize="6"
          size="large"
          :showSizeChanger="false"
          :simple="$isMobile()"
          @change="changePage"
      />
    </div>
    <!-- 查看卡密 -->
    <mobile-user-orders-check v-model:visible="showCheck" :data="current"/>
  </div>
</template>

<style scoped lang="less">

</style>