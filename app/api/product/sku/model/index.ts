/** 商品规格组 */
export interface SpecGroup {
  groupId: number;
  productId?: number;
  name: string;
  sortOrder?: number;
  values?: SpecValue[];
}

/** 商品规格值 */
export interface SpecValue {
  valueId: number;
  groupId: number;
  productId?: number;
  value: string;
  image?: string;
  sortOrder?: number;
}

/** SKU规格项 */
export interface SkuSpecItem {
  groupId: number;
  valueId: number;
  name: string;
  value: string;
}

/** 商品SKU */
export interface ProductSku {
  skuId: number;
  productId?: number;
  skuCode?: string;
  name?: string;
  specJson?: string;
  specKey?: string;
  specList?: SkuSpecItem[];
  specText?: string;
  /** 兼容旧前台字段，等于 skuId */
  categoryId?: number;
  legacyCategoryId?: number;
  coverImage?: string;
  price?: number;
  costPrice?: number;
  isAgentPrice?: number;
  agentPrice?: number;
  manualStock?: number;
  sortOrder?: number;
  status?: number;
  wholesaleEnabled?: number;
  wholesaleConfig?: string;
  cardType?: number;
  minPurchaseQuantity?: number;
  maxPurchaseQuantity?: number;
  shippingType?: number;
  customInputEnabled?: number;
  customInput?: string;
  usageInstructions?: string;
  salesVolume?: number;
  unusedCount?: number;
  usedCount?: number;
}
