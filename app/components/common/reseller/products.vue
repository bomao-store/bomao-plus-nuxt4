<script setup lang="ts">
import { computed, h, reactive, ref } from 'vue';
import { NButton, NImage, NSwitch, NTag, useMessage } from 'naive-ui';
import {
  getResellerProducts,
  saveResellerProductSettings
} from '~/api/reseller';
import type {
  ResellerCategoryOption,
  ResellerProductRow,
  ResellerProfileSnapshot,
  ResellerSettingInput
} from '~/api/reseller/model';
import {
  formatResellerMoney,
  pricingModeOptions,
  pricingSummary
} from '~/utils/reseller';

interface CategoryForm extends ResellerCategoryOption {
  isListed: number;
  pricingMode: string;
  markupPercent: number;
  fixedMarkupAmount: number;
  fixedPriceAmount: number;
}

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const message = useMessage();
const active = computed(() => props.snapshot?.profile?.status === 'active');
const loading = ref(false);
const rows = ref<ResellerProductRow[]>([]);
const total = ref(0);
const page = ref(1);
const limit = ref(10);
const keyword = ref('');
const saving = ref(false);
const editVisible = ref(false);
const editRow = ref<ResellerProductRow | null>(null);
const categoryForms = reactive<CategoryForm[]>([]);
const productForm = reactive({
  isListed: 1,
  pricingMode: 'inherit',
  markupPercent: 0,
  fixedMarkupAmount: 0,
  fixedPriceAmount: 0
});

const columns = computed(() => [
  {
    title: '商品',
    key: 'name',
    minWidth: 220,
    render: (row: ResellerProductRow) =>
      h('div', { style: 'display:flex;align-items:center;gap:10px' }, [
        row.coverImage
          ? h(NImage, {
              src: row.coverImage,
              width: 42,
              height: 42,
              objectFit: 'cover',
              style: 'border-radius:6px;flex-shrink:0'
            })
          : null,
        h('div', [
          h('div', { style: 'font-weight:500' }, row.name),
          h(
            'div',
            { style: 'color:#999;font-size:12px' },
            (row.skuCount ?? row.categoryCount ?? 0) > 1
              ? `${row.skuCount ?? row.categoryCount} 个规格`
              : '单规格'
          )
        ])
      ])
  },
  {
    title: '平台价',
    key: 'price',
    width: 100,
    align: 'right' as const,
    render: (row: ResellerProductRow) => `¥${formatResellerMoney(row.price)}`
  },
  {
    title: '展示',
    key: 'listed',
    width: 90,
    align: 'center' as const,
    render: (row: ResellerProductRow) =>
      h(NSwitch, {
        value: row.productSetting?.isListed ?? 1,
        checkedValue: 1,
        uncheckedValue: 0,
        disabled: !active.value,
        onUpdateValue: (value: number) => toggleListed(row, value)
      })
  },
  {
    title: '商品定价',
    key: 'pricing',
    minWidth: 140,
    render: (row: ResellerProductRow) => pricingSummary(row.productSetting)
  },
  {
    title: '配置项',
    key: 'configured',
    width: 100,
    align: 'center' as const,
    render: (row: ResellerProductRow) =>
      row.configured
        ? h(NTag, { size: 'small', type: 'success' }, { default: () => `${row.configured} 项` })
        : h('span', { style: 'color:#bbb;font-size:12px' }, '未配置')
  },
  {
    title: '操作',
    key: 'action',
    width: 90,
    align: 'center' as const,
    render: (row: ResellerProductRow) =>
      h(
        NButton,
        {
          text: true,
          type: 'primary',
          disabled: !active.value,
          onClick: () => openEdit(row)
        },
        { default: () => '配置' }
      )
  }
]);

// 只接受最后一次请求的结果，避免快速搜索/翻页时旧响应覆盖新数据
let loadSeq = 0;

const load = async () => {
  if (!active.value) {
    return;
  }
  const seq = ++loadSeq;
  loading.value = true;
  try {
    const data = await getResellerProducts({
      page: page.value,
      limit: limit.value,
      keyword: keyword.value || void 0
    });
    if (seq !== loadSeq) {
      return;
    }
    rows.value = data.list || [];
    total.value = data.count || 0;
  } catch (error: any) {
    if (seq === loadSeq) {
      message.error(error?.message || '商品加载失败');
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false;
    }
  }
};

const search = () => {
  page.value = 1;
  load();
};

const handlePageChange = (value: number) => {
  page.value = value;
  load();
};

const baseSettingInput = (
  row: ResellerProductRow,
  overrides: Partial<ResellerSettingInput> = {}
): ResellerSettingInput => {
  const setting = row.productSetting;
  return {
    categoryId: 0,
    isListed: setting?.isListed ?? 1,
    pricingMode: setting?.pricingMode || 'inherit',
    markupPercent: Number(setting?.markupPercent ?? 0),
    fixedMarkupAmount: Number(setting?.fixedMarkupAmount ?? 0),
    fixedPriceAmount: Number(setting?.fixedPriceAmount ?? 0),
    ...overrides
  };
};

const toggleListed = async (row: ResellerProductRow, value: number) => {
  try {
    await saveResellerProductSettings({
      productId: row.productId,
      product: baseSettingInput(row, { isListed: value })
    });
    message.success(value === 1 ? '已上架到分销站' : '已从分销站下架');
    await load();
  } catch (error: any) {
    message.error(error?.message || '保存失败');
  }
};

const openEdit = (row: ResellerProductRow) => {
  editRow.value = row;
  const setting = row.productSetting;
  productForm.isListed = setting?.isListed ?? 1;
  productForm.pricingMode = setting?.pricingMode || 'inherit';
  productForm.markupPercent = Number(setting?.markupPercent ?? 0);
  productForm.fixedMarkupAmount = Number(setting?.fixedMarkupAmount ?? 0);
  productForm.fixedPriceAmount = Number(setting?.fixedPriceAmount ?? 0);
  categoryForms.splice(0, categoryForms.length);
  (row.skus || row.categories || []).forEach((category) => {
    const categorySetting = (row.skuSettings || row.categorySettings || []).find(
      (item) => (item.skuId ?? item.categoryId) === (category.skuId ?? category.categoryId)
    );
    categoryForms.push({
      ...category,
      isListed: categorySetting?.isListed ?? 1,
      pricingMode: categorySetting?.pricingMode || 'inherit',
      markupPercent: Number(categorySetting?.markupPercent ?? 0),
      fixedMarkupAmount: Number(categorySetting?.fixedMarkupAmount ?? 0),
      fixedPriceAmount: Number(categorySetting?.fixedPriceAmount ?? 0)
    });
  });
  editVisible.value = true;
};

const previewPrice = (row: CategoryForm) => {
  if (row.isListed === 0) {
    return '不展示';
  }
  const base = Number(row.price ?? 0);
  let mode = row.pricingMode;
  let value = base;
  if (mode === 'inherit') {
    mode = productForm.pricingMode;
  }
  if (mode === 'markup_percent') {
    const percent =
      row.pricingMode === 'inherit'
        ? productForm.markupPercent
        : row.markupPercent;
    value = (base * (100 + Number(percent || 0))) / 100;
  } else if (mode === 'fixed_markup') {
    const amount =
      row.pricingMode === 'inherit'
        ? productForm.fixedMarkupAmount
        : row.fixedMarkupAmount;
    value = base + Number(amount || 0);
  } else if (mode === 'fixed_price') {
    const amount =
      row.pricingMode === 'inherit'
        ? productForm.fixedPriceAmount
        : row.fixedPriceAmount;
    value = Number(amount || 0);
  }
  return `¥${value.toFixed(2)}`;
};

const save = async () => {
  if (!editRow.value) {
    return;
  }
  saving.value = true;
  try {
    await saveResellerProductSettings({
      productId: editRow.value.productId,
      product: {
        categoryId: 0,
        isListed: productForm.isListed,
        pricingMode: productForm.pricingMode,
        markupPercent: productForm.markupPercent,
        fixedMarkupAmount: productForm.fixedMarkupAmount,
        fixedPriceAmount: productForm.fixedPriceAmount
      },
      skus: categoryForms.map((row) => ({
        categoryId: 0,
        skuId: row.skuId ?? row.categoryId,
        isListed: row.isListed,
        pricingMode: row.pricingMode,
        markupPercent: row.markupPercent,
        fixedMarkupAmount: row.fixedMarkupAmount,
        fixedPriceAmount: row.fixedPriceAmount
      }))
    });
    message.success('商品配置已保存');
    editVisible.value = false;
    await load();
  } catch (error: any) {
    message.error(error?.message || '保存失败');
  } finally {
    saving.value = false;
  }
};

// 首屏商品在 SSR 阶段一并取回（分页/搜索仍走客户端 load）
const { data: initialProducts, pending: initialLoading } = await useAsyncData(
  'reseller-products',
  async () => {
    if (!active.value) {
      return null;
    }
    try {
      return await getResellerProducts({
        page: page.value,
        limit: limit.value
      });
    } catch (error: any) {
      if (process.client) {
        message.error(error?.message || '商品加载失败');
      }
      return null;
    }
  },
  { default: () => null }
);

if (initialProducts.value) {
  rows.value = initialProducts.value.list || [];
  total.value = initialProducts.value.count || 0;
}

const busy = computed(() => loading.value || initialLoading.value);
</script>

<template>
  <div>
    <n-alert v-if="!active" type="warning" :bordered="false" style="margin-bottom: 16px">
      分销商身份启用后才能配置商品价格。
    </n-alert>

    <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
      <div class="toolbar">
        <n-input
          v-model:value="keyword"
          placeholder="搜索商品名称"
          clearable
          style="max-width: 260px"
          @keyup.enter="search"
        />
        <n-button type="primary" secondary :disabled="!active" @click="search">
          搜索
        </n-button>
        <div class="toolbar-tip">
          未单独配置的商品默认按平台价销售
        </div>
      </div>

      <n-spin :show="busy">
        <n-data-table
          :columns="columns"
          :data="rows"
          :bordered="false"
          :single-line="false"
          :row-key="(row: ResellerProductRow) => row.productId"
          :pagination="false"
        />
        <n-empty
          v-if="!busy && !rows.length"
          description="暂无商品"
          style="padding: 30px 0"
        />
        <div class="pager">
          <n-pagination
            :page="page"
            :page-size="limit"
            :item-count="total"
            @update:page="handlePageChange"
          />
        </div>
      </n-spin>
    </n-card>

    <n-modal
      v-model:show="editVisible"
      preset="card"
      title="分销商品配置"
      style="max-width: 900px"
      :bordered="false"
    >
      <div v-if="editRow" class="edit-head">
        <div class="edit-name">{{ editRow.name }}</div>
        <div class="edit-meta">
          平台价 ¥{{ formatResellerMoney(editRow.price) }}
          <template v-if="(editRow.skuCount ?? editRow.categoryCount ?? 0) > 1">
            · {{ editRow.skuCount ?? editRow.categoryCount }} 个规格
          </template>
        </div>
      </div>

      <div class="section-title">商品级设置</div>
      <div class="form-row">
        <div class="form-item">
          <div class="form-label">在分销站展示</div>
          <n-switch v-model:value="productForm.isListed" :checked-value="1" :unchecked-value="0" />
        </div>
        <div class="form-item">
          <div class="form-label">定价模式</div>
          <n-select
            v-model:value="productForm.pricingMode"
            :options="pricingModeOptions"
            style="width: 160px"
          />
        </div>
        <div class="form-item">
          <div class="form-label">定价值</div>
          <n-input-number
            v-if="productForm.pricingMode === 'markup_percent'"
            v-model:value="productForm.markupPercent"
            :min="0"
            :max="1000"
            :precision="2"
            style="width: 140px"
          >
            <template #suffix>%</template>
          </n-input-number>
          <n-input-number
            v-else-if="productForm.pricingMode === 'fixed_markup'"
            v-model:value="productForm.fixedMarkupAmount"
            :min="0"
            :precision="2"
            style="width: 140px"
          >
            <template #prefix>¥</template>
          </n-input-number>
          <n-input-number
            v-else-if="productForm.pricingMode === 'fixed_price'"
            v-model:value="productForm.fixedPriceAmount"
            :min="0.01"
            :precision="2"
            style="width: 140px"
          >
            <template #prefix>¥</template>
          </n-input-number>
          <span v-else class="muted">继承平台价</span>
        </div>
      </div>
      <div class="hint">商品级设置会应用到所有规格，规格级设置优先。</div>

      <template v-if="categoryForms.length > 1">
        <div class="section-title">规格级设置</div>
        <div class="cat-table">
          <div class="cat-row cat-head">
            <div class="cat-name">规格</div>
            <div class="cat-base">平台价</div>
            <div class="cat-listed">展示</div>
            <div class="cat-mode">定价模式</div>
            <div class="cat-value">定价值</div>
            <div class="cat-preview">预览</div>
          </div>
          <div v-for="row in categoryForms" :key="row.skuId ?? row.categoryId" class="cat-row">
            <div class="cat-name">{{ row.specText || row.name }}</div>
            <div class="cat-base">¥{{ formatResellerMoney(row.price) }}</div>
            <div class="cat-listed">
              <n-switch v-model:value="row.isListed" :checked-value="1" :unchecked-value="0" size="small" />
            </div>
            <div class="cat-mode">
              <n-select
                v-model:value="row.pricingMode"
                :options="pricingModeOptions"
                size="small"
              />
            </div>
            <div class="cat-value">
              <n-input-number
                v-if="row.pricingMode === 'markup_percent'"
                v-model:value="row.markupPercent"
                :min="0"
                :max="1000"
                :precision="2"
                size="small"
              />
              <n-input-number
                v-else-if="row.pricingMode === 'fixed_markup'"
                v-model:value="row.fixedMarkupAmount"
                :min="0"
                :precision="2"
                size="small"
              />
              <n-input-number
                v-else-if="row.pricingMode === 'fixed_price'"
                v-model:value="row.fixedPriceAmount"
                :min="0.01"
                :precision="2"
                size="small"
              />
              <span v-else class="muted">继承</span>
            </div>
            <div class="cat-preview">{{ previewPrice(row) }}</div>
          </div>
        </div>
      </template>

      <template #footer>
        <n-space justify="end">
          <n-button @click="editVisible = false">取消</n-button>
          <n-button type="primary" :loading="saving" @click="save">保存</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<style scoped lang="less">
.rd-card {
  border-radius: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.toolbar-tip {
  color: var(--bomaos-gray-5);
  font-size: 12px;
  margin-left: auto;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.edit-head {
  background: var(--bomaos-surface-soft);
  border-radius: 10px;
  padding: 12px 16px;
  margin-bottom: 16px;
}

.edit-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.edit-meta {
  color: var(--bomaos-gray-6);
  font-size: 12px;
  margin-top: 4px;
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  border-left: 3px solid var(--bomaos-color-primary);
  padding-left: 8px;
  margin: 12px 0 12px;
}

.form-row {
  display: flex;
  gap: 26px;
  flex-wrap: wrap;
}

.form-label {
  font-size: 12px;
  color: var(--bomaos-gray-6);
  margin-bottom: 6px;
}

.hint {
  color: var(--bomaos-gray-5);
  font-size: 12px;
  margin-top: 8px;
}

.muted {
  color: #bbb;
  font-size: 12px;
}

.cat-table {
  border: 1px solid var(--bomaos-active-color);
  border-radius: 10px;
  overflow: hidden;
}

.cat-row {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr 0.5fr 1fr 1fr 0.8fr;
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid var(--bomaos-active-color);
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }
}

.cat-head {
  background: var(--bomaos-surface-soft);
  color: var(--bomaos-gray-6);
  font-size: 12px;
  font-weight: 600;
}

.cat-name {
  font-weight: 500;
  color: var(--bomaos-gray-10);
}

.cat-base,
.cat-preview {
  color: var(--bomaos-gray-8);
}

@media (max-width: 760px) {
  .cat-row {
    grid-template-columns: 1fr 1fr;

    &.cat-head {
      display: none;
    }
  }
}
</style>
