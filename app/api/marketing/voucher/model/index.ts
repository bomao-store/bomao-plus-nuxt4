import type { PageParam } from '@/api'

export interface Voucher {
  // 自增ID
  id?: number;

  // 兑换类型(开通会员/充值金额)
  voucherType?: number;

  // 套餐标题
  comboName?: string;

  // 套餐ID
  comboId?: number;

  // 兑换券状态
  status?: number;

  // 兑换码
  content?: string;

  // 生成数量
  amount?: number,

  // 租户id
  tenantId?: number;

  // 操作时间
  createTime?: string;

  // 修改时间
  updateTime?: string;
}

/**
 * 搜索条件
 */
export interface VoucherParam extends PageParam {
  // 自增ID
  exchangeCode?: string;
  code?: number;
}
