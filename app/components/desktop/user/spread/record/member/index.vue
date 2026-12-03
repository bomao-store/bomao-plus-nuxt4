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
      <template v-if="column.key === 'totalOrders'">
        {{ record.totalOrders }}
      </template>
      <template v-else-if="column.key === 'totalRebateAmount'">
        {{ formatAmount(record.totalRebateAmount) }}
      </template>
    </template>
  </a-table>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import {message} from "ant-design-vue";
import {pageMembers} from "~/api/member/member";
import type {MemberInvite, MemberParam} from "~/api/member/member/model";
import {formatAmount} from "~/utils/common-util";

/**
 * 表格列配置
 */
const columns = [
  {
    title: "邮箱",
    dataIndex: "email",
    key: "email",
    width: 160,
    ellipsis: true,
  },
  {
    title: "订单数量",
    dataIndex: "totalOrders",
    key: "totalOrders",
    width: 100,
    align: "center",
    sorter: true,
  },
  {
    title: "积分合计",
    dataIndex: "totalRebateAmount",
    key: "totalRebateAmount",
    width: 100,
    align: "center",
    sorter: true,
  },
  {
    title: "邀请时间",
    dataIndex: "createTime",
    key: "createTime",
    width: 160,
    align: "center",
  },
];

const dataSource = ref<MemberInvite[]>([]);
const loading = ref(false);
const pagination = reactive({
  current: 1,
  pageSize: 5,
  total: 0,
});

/**
 * 查询参数
 */
const params = reactive<MemberParam>({
  page: 1,
  limit: 5,
  sort: undefined,
  order: undefined,
});

/**
 * 查询数据
 */
const query = () => {
  loading.value = true;
  pageMembers(params)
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
const handleTableChange = (paginationInfo, filters, sorter) => {
  // 分页参数
  params.page = paginationInfo.current;
  params.limit = paginationInfo.pageSize;
  pagination.current = paginationInfo.current;

  // 排序参数
  if (sorter.order) {
    params.sort = sorter.columnKey; // 排序字段
    params.order = sorter.order === "ascend" ? "asc" : "desc"; // 排序方向
  } else {
    params.sort = undefined;
    params.order = undefined;
  }

  // 查询数据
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