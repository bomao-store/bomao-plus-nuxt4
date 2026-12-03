import dayjs from 'dayjs';

export const resellerProfileStatusMap: Record<
  string,
  { label: string; type: 'default' | 'success' | 'warning' | 'error' | 'info' }
> = {
  pending_review: { label: '待审核', type: 'warning' },
  active: { label: '已启用', type: 'success' },
  rejected: { label: '已拒绝', type: 'error' },
  disabled: { label: '已停用', type: 'info' }
};

export const resellerDomainStatusMap: Record<
  string,
  { label: string; type: 'default' | 'success' | 'warning' | 'error' | 'info' }
> = {
  pending_review: { label: '待审核', type: 'warning' },
  active: { label: '已生效', type: 'success' },
  disabled: { label: '已停用', type: 'info' }
};

export const resellerVerifyStatusMap: Record<string, string> = {
  pending: '待验证',
  verified: '已验证',
  failed: '验证失败'
};

export const resellerLedgerTypeMap: Record<string, string> = {
  order_profit: '订单利润',
  refund_deduct: '退款扣减',
  manual_adjust: '人工调整',
  withdraw_lock: '提现锁定',
  withdraw_paid: '提现已打款'
};

export const resellerLedgerStatusMap: Record<string, string> = {
  pending_confirm: '待确认',
  available: '可用',
  locked: '提现锁定',
  withdrawn: '已提现',
  canceled: '已取消'
};

export const resellerWithdrawStatusMap: Record<
  string,
  { label: string; type: 'default' | 'success' | 'warning' | 'error' | 'info' }
> = {
  pending: { label: '待处理', type: 'warning' },
  rejected: { label: '已拒绝', type: 'error' },
  paid: { label: '已打款', type: 'success' }
};

export const pricingModeOptions = [
  { value: 'inherit', label: '继承平台价' },
  { value: 'markup_percent', label: '按比例加价' },
  { value: 'fixed_markup', label: '固定加价' },
  { value: 'fixed_price', label: '固定售价' }
];

export const pricingModeLabel = (mode?: string) =>
  pricingModeOptions.find((item) => item.value === mode)?.label || '继承平台价';

export function formatResellerMoney(value?: number | string | null) {
  if (value == null || value === '') {
    return '0.00';
  }
  const num = Number(value);
  return Number.isNaN(num) ? String(value) : num.toFixed(2);
}

export function formatResellerTime(value?: string | null) {
  if (!value) {
    return '-';
  }
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm:ss') : value;
}

export function orderStatusLabel(status?: number) {
  switch (status) {
    case 0:
      return '未支付';
    case 1:
      return '已支付';
    case 2:
      return '等待发货';
    case 3:
      return '已发货';
    case 1000:
      return '已退款';
    case 1001:
      return '部分退款';
    default:
      return '未知';
  }
}

export function orderStatusType(status?: number) {
  switch (status) {
    case 0:
      return 'warning' as const;
    case 1:
      return 'success' as const;
    case 2:
      return 'warning' as const;
    case 3:
      return 'info' as const;
    case 1000:
    case 1001:
      return 'error' as const;
    default:
      return 'default' as const;
  }
}

export function pricingSummary(setting?: {
  pricingMode?: string;
  markupPercent?: number;
  fixedMarkupAmount?: number;
  fixedPriceAmount?: number;
} | null) {
  if (!setting || !setting.pricingMode || setting.pricingMode === 'inherit') {
    return '继承平台价';
  }
  if (setting.pricingMode === 'markup_percent') {
    return `加价 ${formatResellerMoney(setting.markupPercent)}%`;
  }
  if (setting.pricingMode === 'fixed_markup') {
    return `加价 ¥${formatResellerMoney(setting.fixedMarkupAmount)}`;
  }
  return `固定 ¥${formatResellerMoney(setting.fixedPriceAmount)}`;
}
