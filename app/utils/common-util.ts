import {BLACK_TOKEN_LIST} from "~/config/setting";

export type TypeColorMapping = {
    name: string;
    color: string;
    icon: string;
};

export function isUrlInBlackTokenList(url: string): boolean {
    // 去掉查询串后再匹配，避免参数影响判断
    const target = String(url ?? '').split('?')[0] ?? '';
    return BLACK_TOKEN_LIST.some(pattern => {
        if (pattern.endsWith('/**')) {
            const prefix = pattern.slice(0, -3);
            return target === prefix || target.startsWith(`${prefix}/`);
        }
        return target === pattern;
    });
}

/**
 * 这段代码定义了一个 getNameAndColor 函数，
 * 它接受一个字符串类型的参数，并返回一个对象，
 * 其中包含对应的名称和颜色。如果给定的类型在映射中不存在，
 * 函数将返回 undefined。您可以根据自己的需求添加或修改类型和它们对应的名称和颜色。
 * @param type
 */
export function getNameAndColor(type: string): TypeColorMapping {
    const mapping: { [key: string]: TypeColorMapping } = {
        balance: { name: '余额', color: '#ffbd27', icon: '/assets/images/payment/balance.svg' },
        paypal: {
            name: 'PayPal',
            color: '#003087',
            icon: '/assets/images/payment/paypal.svg'
        },
        stripe: {
            name: 'Stripe',
            color: '#635BFF',
            icon: '/assets/images/payment/stripe.svg'
        },
        xunhu_wxpay: {
            name: '微信',
            color: '#1fbe1f',
            icon: '/assets/images/payment/wechat.svg'
        },
        xunhu_alipay: {
            name: '支付宝',
            color: '#02A8F1',
            icon: '/assets/images/payment/alipay.svg'
        },
        epusdt: {
            name: 'USDT',
            color: '#27a17b',
            icon: '/assets/images/payment/usdt.svg'
        },
        alipay: {
            name: '当面付',
            color: '#02A8F1',
            icon: '/assets/images/payment/alipay.svg'
        },
        alipay_pc: {
            name: '支付宝',
            color: '#02A8F1',
            icon: '/assets/images/payment/alipay.svg'
        },
        epay_alipay: {
            name: '支付宝',
            color: '#02A8F1',
            icon: '/assets/images/payment/alipay.svg'
        },
        epay_wxpay: {
            name: '微信',
            color: '#1fbe1f',
            icon: '/assets/images/payment/wechat.svg'
        },
        epay_qqpay: {
            name: 'QQ钱包',
            color: '#4390ff',
            icon: '/assets/images/payment/qqpay.svg'
        },
        cryptomus: {
            name: 'USDT',
            color: '#27a17b',
            icon: '/assets/images/payment/usdt.svg'
        },
        cryptomus_trx: {
            name: 'TRX',
            color: '#ca2732',
            icon: '/assets/images/payment/trx.svg'
        },
        cryptomus_eth: {
            name: 'TEH',
            color: '#3e5bf2',
            icon: '/assets/images/payment/eth.svg'
        },
        cryptomus_bnb: {
            name: 'BNB',
            color: '#1296db',
            icon: '/assets/images/payment/bnb.svg'
        },
        cryptomus_doge: {
            name: 'DOGE',
            color: '#db8304',
            icon: '/assets/images/payment/doge.svg'
        },
        cryptomus_ltc: {
            name: 'LTC',
            color: '#3954de',
            icon: '/assets/images/payment/ltc.svg'
        },
        tokenpay_usdt: {
            name: 'USDT',
            color: '#27a17b',
            icon: '/assets/images/payment/usdt.svg'
        },
        tokenpay_trx: {
            name: 'TRX',
            color: 'rgb(216 8 22)',
            icon: '/assets/images/payment/trx.svg'
        },
    }
    const key = String(type ?? '').trim().toLowerCase();
    const exact = mapping[key];
    if (exact) {
        return exact;
    }
    // 同一支付渠道可以用唯一后缀配置多个（如 alipay、alipay_2），
    // 这里按后端驱动家族规则匹配名称、颜色和图标。
    if (key.startsWith('alipay')) {
        return key.includes('_pc') || key.includes('page')
            ? mapping.alipay_pc
            : mapping.alipay;
    }
    if (key.startsWith('epay')) {
        if (key.includes('wxpay') || key.includes('wechat')) {
            return mapping.epay_wxpay;
        }
        if (key.includes('qqpay')) {
            return mapping.epay_qqpay;
        }
        return mapping.epay_alipay;
    }
    if (key.includes('xunhu')) {
        return key.includes('wxpay') || key.includes('wechat')
            ? mapping.xunhu_wxpay
            : mapping.xunhu_alipay;
    }
    if (key.startsWith('cryptomus')) {
        if (key.includes('_eth')) return mapping.cryptomus_eth;
        if (key.includes('_bnb')) return mapping.cryptomus_bnb;
        if (key.includes('_doge')) return mapping.cryptomus_doge;
        if (key.includes('_ltc')) return mapping.cryptomus_ltc;
        if (key.includes('_trx')) return mapping.cryptomus_trx;
        return mapping.cryptomus;
    }
    if (key.startsWith('epusdt')) {
        return mapping.epusdt;
    }
    if (key.startsWith('tokenpay')) {
        return key.includes('trx') ? mapping.tokenpay_trx : mapping.tokenpay_usdt;
    }
    if (key === 'balance' || key.startsWith('balance_')) {
        return mapping.balance;
    }
    if (key.startsWith('stripe')) {
        return mapping.stripe;
    }
    if (key.startsWith('paypal')) {
        return mapping.paypal;
    }
    return {
        name: type || '其他',
        color: '#8c8c8c',
        icon: '/assets/images/payment/balance.svg'
    }
}

/**
 * 解析后台保存的 ID 列表（JSON 数组，兼容逗号分隔的旧数据）。
 * 空值或非法内容返回空数组，调用方据此判断“未限制”。
 */
export function parseIdList(raw?: string | null): number[] {
    const value = String(raw ?? '').trim();
    if (!value || value === 'null') {
        return [];
    }
    const normalize = (items: unknown[]) => {
        const ids = items
            .map((item) => Number(item))
            .filter((id) => Number.isInteger(id) && id > 0);
        return Array.from(new Set(ids));
    };
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
            return normalize(parsed);
        }
    } catch {
        // 不是 JSON 时继续按逗号分隔解析
    }
    return normalize(value.split(','));
}

/**
 * 生成并下载文本文件
 * @param content - 要下载的文本内容
 * @param filename - 下载文件的名称
 */
export function downloadTxtFile(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });

    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    // Firefox 需要节点在文档中才能触发下载
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // 立即 revoke 在部分浏览器会取消下载，延迟释放
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/**
 * 发货方式文本
 */
export function getShippingTypeName(type?: number | null): string {
    if (type === 0) {
        return '自动发货';
    }
    if (type === 1) {
        return '人工发货';
    }
    if (type === 2) {
        return '实物发货';
    }
    return '未知';
}

/**
 * 发货方式标签颜色
 */
export function getShippingTypeTagType(type?: number | null): 'info' | 'error' | 'warning' {
    if (type === 1) {
        return 'error';
    }
    if (type === 2) {
        return 'warning';
    }
    return 'info';
}

/**
 * 金额格式化，兼容后端 BigDecimal 被序列化为字符串的情况
 */
export function formatAmount(value?: number | string | null): string {
    const num = Number(value ?? 0);
    return Number.isFinite(num) ? num.toFixed(2) : '0.00';
}
