/**
 * 订单参数
 */
export interface CreateWithdrawParam {
    // 提现类型
    withdrawType?: string;
    // 支付宝账户 / USDT 地址
    account?: string;
    // 支付宝姓名
    username?: string;
    // 提现积分
    money?: number;
}

/**
 * 划转积分参数
 */
export interface TransferMoneyParam {
    // 金额
    money?: number;
}