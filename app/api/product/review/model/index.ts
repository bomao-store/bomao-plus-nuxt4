/** 商品评价 */
export interface ProductReview {
  id?: number;
  productId?: number;
  skuId?: number;
  memberName?: string;
  memberAvatar?: string;
  productName?: string;
  skuName?: string;
  specText?: string;
  quantity?: number;
  rating?: number;
  content?: string;
  images?: string[];
  createTime?: string;
}

/** 商品评价汇总 */
export interface ProductReviewSummary {
  list: ProductReview[];
  count: number;
  averageRating: number;
  ratingCounts: Record<string, number>;
  enabled: boolean;
}

/** 商品评价分页参数 */
export interface ProductReviewParam {
  productId: number;
  page?: number;
  limit?: number;
  rating?: number;
}

/** 提交商品评价 */
export interface CreateProductReviewParam {
  orderId: string;
  rating: number;
  content: string;
  images: string[];
}

/** 评价图片上传结果 */
export interface ProductReviewUploadResult {
  url?: string;
  thumbnail?: string;
  downloadUrl?: string;
  name?: string;
}
