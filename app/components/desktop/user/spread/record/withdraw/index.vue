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
      <template v-if="column.key === 'status'">
        <a-tag :color="isTransfer(record) ? 'green' : record.status === 1 ? 'orange' : record.status === 2 ? 'red' : 'blue'" style="margin-right: 0;">
          {{ statusText(record) }}
        </a-tag>
      </template>
    </template>
  </a-table>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import {message} from "ant-design-vue";
import type {WithdrawRecord, WithdrawRecordParam} from "@/api/member/withdraw-record/model";
import {pageWithdrawRecords} from "@/api/member/withdraw-record";
import {formatAmount} from "@/utils/common-util";

/**
 * 表格列配置
 */
const isTransfer = (record: WithdrawRecord) =>
  record.withdrawType === "划转" || record.summary === "积分转金币";

const statusText = (record: WithdrawRecord) => {
  if (isTransfer(record)) return "划转成功";
  if (record.status === 1) return "提现成功";
  if (record.status === 2) return "提现失败";
  return "等待到账";
};

const columns = [
  {
    title: "提现类型",
    dataIndex: "withdrawType",
    key: "withdrawType",
    width: 90,
    align: "center",
  },
  {
    title: "账户",
    dataIndex: "account",
    key: "account",
    width: 90,
    ellipsis: true,
    scopedSlots: { customRender: "account" },
  },
  {
    title: "消耗积分",
    dataIndex: "money",
    key: "money",
    width: 90,
    align: "center",
    customRender: ({text}) => formatAmount(text),
  },
  {
    title: "手续花费",
    dataIndex: "withdrawFee",
    key: "withdrawFee",
    width: 90,
    align: "center",
    customRender: ({text}) => formatAmount(text),
  },
  {
    title: "实际到账",
    dataIndex: "actualMoney",
    key: "actualMoney",
    width: 90,
    align: "center",
    customRender: ({text}) => formatAmount(text),
  },
  {
    title: "状态",
    dataIndex: "status",
    key: "status",
    width: 90,
    align: "center"
  },
  {
    title: "提现时间",
    dataIndex: "createTime",
    key: "createTime",
    width: 140,
    align: "center",
    ellipsis: true,
  },
];

/**
 * 数据源和状态
 */
const dataSource = ref<WithdrawRecord[]>([]);
const loading = ref(false);
const pagination = reactive({
  current: 1,
  pageSize: 5,
  total: 0,
});

/**
 * 查询参数
 */
const params = reactive<WithdrawRecordParam>({
  page: 1,
  limit: 5,
});

/**
 * 查询数据
 */
const query = () => {
  loading.value = true;
  pageWithdrawRecords(params)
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
/* 相关样式 */
</style>