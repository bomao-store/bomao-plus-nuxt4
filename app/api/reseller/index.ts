import request from '~/composables/request';
import { API_BASE_LOCAL_URL, API_BASE_URL } from '~/config/setting';
import { getSiteHost } from '~/utils/site-host';
import type { ApiResult, PageResult } from '~/api';
import type {
  ResellerDomain,
  ResellerFinanceSummary,
  ResellerLedgerEntry,
  ResellerLedgerParam,
  ResellerOrder,
  ResellerOrderParam,
  ResellerOrderStats,
  ResellerProductRow,
  ResellerProductSettingsSaveParam,
  ResellerProfile,
  ResellerProfileSnapshot,
  ResellerSiteConfig,
  ResellerSiteInfo,
  ResellerWithdrawParam,
  ResellerWithdrawRequest
} from './model';

/**
 * 查询当前域名对应的分销站点信息。
 * 使用原生 $fetch，保证 Nuxt 插件（SSR 阶段）也能安全调用。
 */
export async function fetchResellerSiteInfo(): Promise<ResellerSiteInfo> {
  const res = await $fetch<ApiResult<ResellerSiteInfo>>('/reseller/public/site', {
    baseURL: process.server ? API_BASE_URL : API_BASE_LOCAL_URL,
    headers: { 'X-Site-Host': getSiteHost() }
  });
  if (res.code === 0 && res.data) {
    return res.data;
  }
  throw new Error(res.message || '分销站点信息加载失败');
}

/** 我的分销商资料 */
export async function getResellerProfile() {
  const res = await request.get<ResellerProfileSnapshot>(
    '/reseller/profile',
    null,
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 申请成为分销商 */
export async function applyReseller(reason?: string) {
  const res = await request.post<ResellerProfileSnapshot>(
    '/reseller/apply',
    { reason },
    { server: false }
  );
  if (res.code === 0) {
    return res.data ?? res.message;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销域名 */
export async function getResellerDomains() {
  const res = await request.get<ResellerDomain[]>(
    '/reseller/domains',
    null,
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 提交自定义域名 */
export async function submitResellerDomain(domain: string) {
  const res = await request.post<ResellerDomain>(
    '/reseller/domains',
    { domain },
    { server: false }
  );
  if (res.code === 0) {
    return res.data ?? res.message;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销站点配置 */
export async function getResellerSiteConfig() {
  const res = await request.get<ResellerSiteConfig>(
    '/reseller/site-config',
    null,
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 保存我的分销站点配置 */
export async function saveResellerSiteConfig(data: ResellerSiteConfig) {
  const res = await request.put<ResellerSiteConfig>(
    '/reseller/site-config',
    data,
    { server: false }
  );
  if (res.code === 0) {
    return res.data ?? res.message;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销商品配置 */
export async function getResellerProducts(params?: {
  page?: number;
  limit?: number;
  keyword?: string;
}) {
  const res = await request.get<PageResult<ResellerProductRow>>(
    '/reseller/products',
    params,
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 保存分销商品配置 */
export async function saveResellerProductSettings(
  data: ResellerProductSettingsSaveParam
) {
  const res = await request.post<unknown>(
    '/reseller/product-settings',
    data,
    { server: false }
  );
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}

/** 删除单条分销商品配置 */
export async function removeResellerProductSetting(id: number) {
  const res = await request.delete<unknown>(
    '/reseller/product-settings/' + id,
    null,
    { server: false }
  );
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销订单 */
export async function getResellerOrders(params?: ResellerOrderParam) {
  const res = await request.get<
    PageResult<ResellerOrder> & { stats?: ResellerOrderStats }
  >('/reseller/orders', params, { server: false });
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销订单详情 */
export async function getResellerOrderDetail(orderId: string) {
  const res = await request.get<{
    snapshot: ResellerOrder;
    ledger: ResellerLedgerEntry[];
  }>('/reseller/orders/' + encodeURIComponent(orderId), null, {
    server: false
  });
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销财务 */
export async function getResellerFinance() {
  const res = await request.get<{
    profile: ResellerProfile;
    finance: ResellerFinanceSummary;
  }>('/reseller/finance', null, { server: false });
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销流水 */
export async function getResellerLedger(params?: ResellerLedgerParam) {
  const res = await request.get<PageResult<ResellerLedgerEntry>>(
    '/reseller/ledger',
    params,
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 我的分销提现记录 */
export async function getResellerWithdraws(params?: ResellerWithdrawParam) {
  const res = await request.get<PageResult<ResellerWithdrawRequest>>(
    '/reseller/withdraws',
    params,
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 申请分销提现 */
export async function applyResellerWithdraw(data: {
  amount: number;
  channel: string;
  account: string;
}) {
  const res = await request.post<ResellerWithdrawRequest>(
    '/reseller/withdraws',
    data,
    { server: false }
  );
  if (res.code === 0) {
    return res.data ?? res.message;
  }
  return Promise.reject(new Error(res.message));
}
