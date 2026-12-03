<template>
  <a-table
      :columns="columns"
      :data-source="dataSource"
      :loading="loading"
      :pagination="pagination"
      :bordered="true"
      @change="handleTableChange"
      row-key="id"
  >
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'productName'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.productName }}</template>
          {{ record.productName }}
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'lowerEmail'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.lowerEmail }}</template>
          {{ record.lowerEmail }}
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'status'">
        <a-tag
            :color="record.status == 0 ? 'red' :  'green'"
            style="margin-inline-end: 0"
        >
          {{ record.status == 0 ? '已退款' :  '成功' }}
        </a-tag>
      </template>
      <template v-else-if="column.key === 'money'">
        {{ formatAmount(record.money) }}
      </template>
      <template v-else-if="column.key === 'brokerage'">
        {{ formatAmount(record.brokerage) }}
      </template>
      <template v-else-if="column.key === 'paymentTime'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.paymentTime }}</template>
          {{ record.paymentTime }}
        </a-tooltip>
      </template>
    </template>
  </a-table>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import {message} from "ant-design-vue";
import type {RebateRecord, RebateRecordParam} from "@/api/member/rebate-record/model";
import {pageRebateRecords} from "@/api/member/rebate-record";
import {formatAmount} from "@/utils/common-util";

/**
 * 表格列配置
 */
const columns = [
  {
    title: "商品名称",
    dataIndex: "productName",
    key: "productName",
    width: 120,
    ellipsis: true,
  },
  {
    title: "用户邮箱",
    dataIndex: "lowerEmail",
    key: "lowerEmail",
    width: 100,
    ellipsis: true,
  },
  {
    title: "付款金额",
    dataIndex: "money",
    key: "money",
    width: 90,
    align: "center",
  },
  {
    title: "积分",
    dataIndex: "brokerage",
    key: "brokerage",
    width: 70,
    align: "center",
  },
  {
    title: "状态",
    dataIndex: "status",
    key: "status",
    width: 80,
    ellipsis: true,
    align: "center",
  },
  {
    title: "付款时间",
    dataIndex: "paymentTime",
    key: "paymentTime",
    width: 130,
    align: "center",
    ellipsis: true,
  },
];

/**
 * 数据源和状态
 */
const dataSource = ref<RebateRecord[]>([]);
const loading = ref(false);
const pagination = reactive({
  current: 1,
  pageSize: 5,
  total: 0,
});

/**
 * 查询参数
 */
const params = reactive<RebateRecordParam>({
  page: 1,
  limit: 5,
});

/**
 * 查询数据
 */
const query = () => {
  loading.value = true;
  pageRebateRecords(params)
      .then((res) => {
        loading.value = false;
        dataSource.value = res.list;
        pagination.total = res.count;
      })
      .catch((err) => {
        loading.value = false;
        message.error("数据加载失败");
      });
};

/**
 * 表格分页、排序、筛选变化事件
 */
const handleTableChange = (paginationInfo) => {
  params.page = paginationInfo.current;
  params.limit = paginationInfo.pageSize;
  pagination.current = paginationInfo.current;
  query();
};

/**
 * 初始化加载数据
 */
onMounted(() => {
  query();
});
</script>

<style scoped lang="less">
/* 样式部分可按需调整 */
</style>