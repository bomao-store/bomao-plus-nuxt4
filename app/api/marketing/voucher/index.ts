import useFetchRequest from "~/composables/useFetchRequest";
import type { VoucherParam } from './model'

/**
 * 兑换会员
 */
export async function updateExchange(param: VoucherParam) {
  const res = await useFetchRequest.post<unknown>('/marketing/voucher/exchange', param)
  if (res.code === 0) {
    return res.message
  }
  return Promise.reject(new Error(res.message))
}
