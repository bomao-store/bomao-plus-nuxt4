import {computed, reactive, ref, type Ref} from 'vue';
import type {Product} from '~/api/product/product/model';
import type {ProductSku, SkuSpecItem, SpecGroup} from '~/api/product/sku/model';

/**
 * 淘宝式多规格选择：维护每个规格组选中的值，解析当前 SKU。
 * 单 SKU 商品没有规格组时直接返回默认 SKU。
 */
export function useProductSkuSelection(product: Ref<Product>) {
  const selectedValues = reactive<Record<number, number>>({});
  const activeSku = ref<ProductSku | null>(null);

  const specGroups = computed<SpecGroup[]>(() => product.value.specGroups ?? []);
  const skuList = computed<ProductSku[]>(() => product.value.skuList ?? []);
  const hasSpecs = computed(() => specGroups.value.length > 0);

  const activeSpecs = computed<SkuSpecItem[]>(() => {
    return activeSku.value?.specList ?? [];
  });

  /**
   * 当前选中规格值的缩略图，仅作为 SKU 封面的兜底。
   */
  const activeSpecImage = computed<string | undefined>(() => {
    for (const spec of activeSku.value?.specList ?? []) {
      const group = product.value.specGroups?.find(
        (item) => item.groupId === spec.groupId
      );
      const value = group?.values?.find(
        (item) => item.valueId === spec.valueId
      );
      if (value?.image) {
        return value.image;
      }
    }
    return undefined;
  });

  const displayImage = computed<string | undefined>(() => {
    const skuCover = activeSku.value?.coverImage;
    // 新生成的 SKU 默认会带商品封面。与商品封面相同的 SKU 封面视为
    // “未单独设置”，继续让规格缩略图作为主图；真正自定义的 SKU 封面优先。
    const customSkuCover =
      skuCover && skuCover !== product.value.coverImage ? skuCover : undefined;
    return (
      customSkuCover ||
      activeSpecImage.value ||
      skuCover ||
      product.value.coverImage
    );
  });

  const skuSpecText = (sku?: ProductSku | null) => {
    if (!sku) return '';
    if (sku.specText) return sku.specText;
    return (sku.specList ?? []).map((item) => item.value).join(' / ');
  };

  const hasStock = (sku?: ProductSku | null) =>
      Number(sku?.unusedCount ?? 0) > 0;

  const skuMatchesSelected = (sku: ProductSku, requireAll: boolean) => {
    if (Number(sku.status ?? 1) !== 1) return false;
    const specs = sku.specList ?? [];
    let matched = 0;
    for (const [groupIdRaw, valueId] of Object.entries(selectedValues)) {
      const groupId = Number(groupIdRaw);
      if (!valueId) continue;
      const hit = specs.some(
          (spec) => Number(spec.groupId) === groupId && Number(spec.valueId) === valueId
      );
      if (!hit) return false;
      matched++;
    }
    if (!requireAll) return true;
    return matched === specGroups.value.length;
  };

  const findSkuBySelection = (requireAll = true) => {
    return skuList.value.find((sku) => skuMatchesSelected(sku, requireAll));
  };

  /** 选中某个规格值；返回是否成功 */
  const selectValue = (groupId: number, valueId: number) => {
    const previous = selectedValues[groupId];
    selectedValues[groupId] = valueId;
    if (!hasSpecs.value) {
      return true;
    }
    const candidate = findSkuBySelection(true) ?? findSkuBySelection(false);
    if (!candidate) {
      if (previous == null) {
        delete selectedValues[groupId];
      } else {
        selectedValues[groupId] = previous;
      }
      return false;
    }
    activeSku.value = candidate;
    // 补齐未选择的规格值，避免出现“半选”但价格已经对应某个 SKU。
    for (const spec of candidate.specList ?? []) {
      if (!selectedValues[spec.groupId]) {
        selectedValues[spec.groupId] = spec.valueId;
      }
    }
    return true;
  };

  const isValueSelected = (groupId: number, valueId: number) =>
      Number(selectedValues[groupId]) === Number(valueId);

  /**
   * 某个规格值是否不可选：在已选其他规格的前提下，没有任何启用且有库存的
   * SKU 包含该值。当前已选中的值始终可点击（便于查看售罄 SKU）。
   */
  const isValueDisabled = (groupId: number, valueId: number) => {
    if (isValueSelected(groupId, valueId)) return false;
    return !skuList.value.some((sku) => {
      if (Number(sku.status ?? 1) !== 1 || !hasStock(sku)) return false;
      const specs = sku.specList ?? [];
      if (!specs.some((spec) => Number(spec.groupId) === groupId && Number(spec.valueId) === valueId)) {
        return false;
      }
      for (const [otherGroupRaw, otherValue] of Object.entries(selectedValues)) {
        const otherGroup = Number(otherGroupRaw);
        if (otherGroup === groupId || !otherValue) continue;
        if (!specs.some((spec) => Number(spec.groupId) === otherGroup && Number(spec.valueId) === otherValue)) {
          return false;
        }
      }
      return true;
    });
  };

  /** 应用一个 SKU，并同步全部规格选中态 */
  const applySku = (sku?: ProductSku | null) => {
    if (!sku) return;
    activeSku.value = sku;
    for (const key of Object.keys(selectedValues)) {
      delete selectedValues[Number(key)];
    }
    for (const spec of sku.specList ?? []) {
      selectedValues[spec.groupId] = spec.valueId;
    }
  };

  /**
   * 初始化：优先 URL 上的 sku（新 skuId 或旧 categoryId），其次第一个有库存
   * 的 SKU，最后回退到第一个 SKU。
   */
  const initialize = (requested?: string | null) => {
    const list = skuList.value;
    if (!list.length) {
      activeSku.value = null;
      return null;
    }
    const target = requested
        ? list.find(
            (sku) =>
                String(sku.skuId) === String(requested) ||
                String(sku.legacyCategoryId ?? '') === String(requested)
        )
        : undefined;
    const chosen =
        target ??
        list.find((sku) => Number(sku.status ?? 1) === 1 && hasStock(sku)) ??
        list[0];
    applySku(chosen);
    return chosen;
  };

  return {
    selectedValues,
    activeSku,
    specGroups,
    skuList,
    hasSpecs,
    activeSpecs,
    activeSpecImage,
    displayImage,
    skuSpecText,
    hasStock,
    selectValue,
    isValueSelected,
    isValueDisabled,
    applySku,
    initialize
  };
}
