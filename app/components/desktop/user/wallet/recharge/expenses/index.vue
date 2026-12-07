<template>
  <a-table
      :columns="columns"
      :data-source="dataSource"
      :loading="loading"
      :pagination="pagination"
      :bordered="true"
      size="small"
      :scroll="{ x: 660 }"
      @change="handleTableChange"
      row-key="id"
  >
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'name'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.name }}</template>
          {{ record.name }}
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'orderId'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.orderId }}</template>
          <span @click="onCopy(record.orderId)" style="cursor: pointer; color: var(--bomaos-color-link)" >{{ record.orderId }}</span>
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'createTime'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.createTime }}</template>
          {{ formatTime(record.createTime) }}
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'paymentType'">
        <span :style="{ color: getNameAndColor(record.paymentType)?.color}">{{ getNameAndColor(record.paymentType)?.name }}</span>
      </template>
    </template>
  </a-table>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import dayjs from "dayjs";
import {message} from "ant-design-vue";
import type {MoneyRecord, MoneyRecordParam} from "@/api/income/money-record/model";
import {pageMoneyRecords} from "~/api/income/money-record";

/**
 * 表格列配置
 */
const columns = [
  {
    title: "记录名称",
    dataIndex: "name",
    key: "name",
    width: 110,
    ellipsis: true,
  },
  {
    title: "订单号",
    dataIndex: "orderId",
    key: "orderId",
    align: "center",
    ellipsis: true,
    width: 170,
  },
  {
    title: "支付方式",
    dataIndex: "paymentType",
    key: "paymentType",
    align: "center",
    width: 80,
  },
  {
    title: "消费金额",
    dataIndex: "money",
    key: "money",
    align: "center",
    width: 80,
  },
  {
    title: "剩余金额",
    dataIndex: "balance",
    key: "balance",
    align: "center",
    width: 80,
  },
  {
    title: "创建时间",
    dataIndex: "createTime",
    key: "createTime",
    width: 140,
    align: "center",
  }
];

/** 格式化时间，去掉秒，避免窄容器内换行或截断 */
const formatTime = (value?: string) =>
    value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '';

/**
 * 数据源和状态
 */
const dataSource = ref<MoneyRecord[]>([]);
const loading = ref(false);
const pagination = reactive({
  current: 1,
  pageSize: 5,
  total: 0,
});

/**
 * 查询参数
 */
const params = reactive<MoneyRecordParam>({
  page: 1,
  limit: 5,
});

/**
 * 查询数据
 */
const query = () => {
  loading.value = true;
  pageMoneyRecords(params)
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
 * 复制
 * @param value
 */
const onCopy = (value?: string) => {
  if (!value) {
    return;
  }
  navigator.clipboard.writeText(value)
      .then(() => {
        message.success('复制成功')
      })
      .catch(err => {
        console.error('复制失败', err);
        message.success('复制失败')
      });
}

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