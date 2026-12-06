import request from "~/composables/request";
import useFetchRequest from "~/composables/useFetchRequest";
import type {
  CreateProductReviewParam,
  ProductReviewParam,
  ProductReviewSummary,
  ProductReviewUploadResult
} from "./model";

/**
 * 前台商品评价列表（公开）
 */
export async function getProductReviews(params: ProductReviewParam) {
  const res = await request.get<ProductReviewSummary>(
    '/product/review/list',
    { ...params },
    { server: true }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 提交商品评价（订单交易完成后）
 */
export async function createProductReview(data: CreateProductReviewParam) {
  const res = await useFetchRequest.post<unknown>('/product/review/create', data);
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 上传评价图片
 */
export async function uploadProductReviewImage(data: FormData) {
  const res = await request.post<ProductReviewUploadResult>(
    '/product/review/upload',
    data
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}
