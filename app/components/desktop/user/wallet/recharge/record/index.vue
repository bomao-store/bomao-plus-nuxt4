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
      :row-key="(record) => `${record.rechargeId}-${record.createTime}`"
  >
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'name'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.name }}</template>
          {{ record.name }}
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'rechargeId'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.rechargeId }}</template>
          <span class="order-link" @click="onCopy(record.rechargeId)">
            {{ record.rechargeId }}
          </span>
        </a-tooltip>
      </template>
      <template v-else-if="column.key === 'paymentType'">
        <span :style="{ color: getNameAndColor(record.paymentType)?.color }">
          {{ getNameAndColor(record.paymentType)?.name }}
        </span>
      </template>
      <template v-else-if="column.key === 'status'">
        <a-tag :color="statusColor(record.status)" style="margin-right: 0;">
          {{ statusText(record.status) }}
        </a-tag>
      </template>
      <template v-else-if="column.key === 'createTime'">
        <a-tooltip placement="topLeft">
          <template #title>{{ record.createTime }}</template>
          {{ formatTime(record.createTime) }}
        </a-tooltip>
      </template>
    </template>
  </a-table>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import dayjs from "dayjs";
import {message} from "ant-design-vue";
import type {RechargeRecord, RechargeRecordParam} from "@/api/income/recharge-record/model";
import {pageRechargeRecords} from "@/api/income/recharge-record";
import {getNameAndColor} from "~/utils/common-util";

/**
 * 表格列配置
 */
const columns = [
  {
    title: "变动记录",
    dataIndex: "name",
    key: "name",
    width: 110,
    ellipsis: true,
  },
  {
    title: "订单号",
    dataIndex: "rechargeId",
    key: "rechargeId",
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
    title: "状态",
    dataIndex: "status",
    key: "status",
    align: "center",
    width: 80,
  },
  {
    title: "变动金额",
    dataIndex: "totalAmount",
    key: "totalAmount",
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

/** 状态颜色 */
const statusColor = (status?: number) => {
  switch (status) {
    case 0:
      return 'orange';
    case 2:
      return 'pink';
    case 3:
      return 'red';
    default:
      return 'blue';
  }
};

/** 状态文案 */
const statusText = (status?: number) => {
  switch (status) {
    case 0:
      return '未支付';
    case 2:
      return '已消费';
    case 3:
      return '已退回';
    default:
      return '已支付';
  }
};

/** 格式化时间，与消费记录保持一致 */
const formatTime = (value?: string) =>
    value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '';

/** 复制订单号 */
const onCopy = (value?: string) => {
  if (!value) {
    return;
  }
  navigator.clipboard.writeText(value)
      .then(() => {
        message.success('复制成功')
      })
      .catch(() => {
        message.error('复制失败')
      });
};

/**
 * 数据源和状态
 */
const dataSource = ref<RechargeRecord[]>([]);
const loading = ref(false);
const pagination = reactive({
  current: 1,
  pageSize: 5,
  total: 0,
});

/**
 * 查询参数
 */
const params = reactive<RechargeRecordParam>({
  page: 1,
  limit: 5,
});

/**
 * 查询数据
 */
const query = () => {
  loading.value = true;
  pageRechargeRecords(params)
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
.order-link {
  color: var(--bomaos-color-link);
  cursor: pointer;
}
</style>