import request from "~/composables/request";
import type {PageResult} from '@/api';
import type {Product, ProductDto, ProductParam} from './model';

/**
 * 首页宫格商品分页参数
 */
export interface HomeProductPageParam {
  page?: number;
  pageSize?: number;
  classifyId?: number;
  name?: string;
}

/**
 * 首页宫格商品分页（公开接口）
 */
export async function getHomeProductPage(params?: HomeProductPageParam) {
  const res = await request.get<PageResult<ProductDto>>(
    '/product/product/home-page',
    params,
    { server: true }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 查询角色列表
 */
export async function listProducts(params?: ProductParam) {
    const res = await request.get<Product[]>('/product/product/listByClassifyId', {
        ...params
    }, { server: true });
    if (res.code === 0 && res.data) {
        return res.data;
    }
    return Promise.reject(new Error(res.message));
}

/**
 * 热门推荐
 */
export async function getHotPosts() {
    const res = await request.get<Product[]>('/product/product/get-hot-posts', null, { server: true });
    if (res.code === 0 && res.data) {
        return res.data;
    }
    return Promise.reject(new Error(res.message));
}

/**
 * 商品不存在 / 已下架
 * 保留 statusCode，页面据此返回 404 而不是把接口故障也当成 404
 */
export class ProductNotFoundError extends Error {
  statusCode = 404;

  constructor(message: string) {
    super(message);
    this.name = 'ProductNotFoundError';
  }
}

/**
 * 根据uniqueLink查询商品
 */
export async function getProduct(uniqueLink: string) {
  const res = await request.get<Product>(
      '/product/product/getByUniqueLink/' + uniqueLink,null, {server: true}
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  throw new ProductNotFoundError(res.message || '商品不存在或已下架');
}
