import type { PageParam } from '~/api';

/** 当前域名对应的分销站点信息 */
export interface ResellerSiteInfo {
  enabled?: boolean;
  resolved?: boolean;
  available?: boolean;
  reason?: string;
  host?: string;
  resellerId?: number;
  primaryDomain?: string;
  siteName?: string;
  logo?: string;
  favicon?: string;
  announcementEnabled?: number;
  announcementTitle?: string;
  announcementContent?: string;
  urgentMessage?: string;
  seoKeywords?: string;
  seoDescription?: string;
  introduction?: string;
  supportConfig?: string;
  workTimeConfig?: string;
  footerLinks?: string;
  navConfig?: string;
  themeColor?: string;
  storeServiceConfig?: string;
}

/** 分销商资料 */
export interface ResellerProfile {
  id?: number;
  memberId?: number;
  memberEmail?: string;
  memberNickName?: string;
  status?: string;
  applyReason?: string;
  rejectReason?: string;
  defaultMarkupPercent?: number;
  maxMarkupPercent?: number;
  settlementStatus?: string;
  reviewedAt?: string;
  createTime?: string;
}

/** 分销域名 */
export interface ResellerDomain {
  id?: number;
  resellerId?: number;
  domain?: string;
  type?: string;
  verificationStatus?: string;
  status?: string;
  isPrimary?: number;
  verifiedAt?: string;
  createTime?: string;
}

/** 分销站点配置 */
export interface ResellerSiteConfig {
  id?: number;
  resellerId?: number;
  siteName?: string;
  logo?: string;
  favicon?: string;
  announcementEnabled?: number;
  announcementTitle?: string;
  announcementContent?: string;
  urgentMessage?: string;
  seoKeywords?: string;
  seoDescription?: string;
  introduction?: string;
  supportConfig?: string;
  workTimeConfig?: string;
  footerLinks?: string;
  navConfig?: string;
  themeColor?: string;
  storeServiceConfig?: string;
}

/** 分销财务概览 */
export interface ResellerFinanceSummary {
  availableAmount?: number;
  lockedAmount?: number;
  negativeAmount?: number;
  totalProfit?: number;
  totalWithdrawn?: number;
  pendingWithdrawCount?: number;
  pendingWithdrawAmount?: number;
  withdrawEnabled?: boolean;
}

/** 分销中心概览 */
export interface ResellerProfileSnapshot {
  enabled: boolean;
  opened: boolean;
  canApply: boolean;
  profile?: ResellerProfile | null;
  domains: ResellerDomain[];
  siteConfig?: ResellerSiteConfig | null;
  finance?: ResellerFinanceSummary;
  setup: {
    profile?: boolean;
    domain?: boolean;
    site?: boolean;
    products?: boolean;
    firstOrder?: boolean;
  };
}

/** 分销商品分类（规格） */
export interface ResellerCategoryOption {
  categoryId: number;
  skuId?: number;
  name?: string;
  specText?: string;
  price?: number;
  costPrice?: number;
  status?: number;
}

/** 分销商品配置 */
export interface ResellerProductSetting {
  id?: number;
  resellerId?: number;
  productId?: number;
  categoryId?: number;
  skuId?: number;
  isListed?: number;
  pricingMode?: string;
  markupPercent?: number;
  fixedMarkupAmount?: number;
  fixedPriceAmount?: number;
  productName?: string;
  categoryName?: string;
  skuName?: string;
  specText?: string;
}

/** 分销商品配置行 */
export interface ResellerProductRow {
  productId: number;
  name?: string;
  coverImage?: string;
  price?: number;
  costPrice?: number;
  categoryEnabled?: number;
  categoryCount?: number;
  skuCount?: number;
  categories?: ResellerCategoryOption[];
  skus?: ResellerCategoryOption[];
  productSetting?: ResellerProductSetting | null;
  categorySettings?: ResellerProductSetting[];
  skuSettings?: ResellerProductSetting[];
  configured?: number;
}

/** 分销订单 */
export interface ResellerOrder {
  id?: number;
  orderId?: string;
  resellerId?: number;
  domain?: string;
  buyerMemberId?: number;
  productId?: number;
  categoryId?: number;
  skuId?: number;
  skuName?: string;
  specSnapshot?: string;
  quantity?: number;
  baseUnitAmount?: number;
  resellerUnitAmount?: number;
  baseAmount?: number;
  resellerAmount?: number;
  profitAmount?: number;
  profitEligible?: number;
  profitBlockReason?: string;
  pricingMode?: string;
  ruleSource?: string;
  refundDeducted?: number;
  productName?: string;
  categoryName?: string;
  buyerEmail?: string;
  buyerNickName?: string;
  orderStatus?: number;
  paymentTime?: string;
  orderCreateTime?: string;
  createTime?: string;
  pricingSnapshot?: string;
  riskSnapshot?: string;
}

/** 分销流水 */
export interface ResellerLedgerEntry {
  id?: number;
  resellerId?: number;
  orderId?: string;
  type?: string;
  amount?: number;
  status?: string;
  availableAt?: string;
  remark?: string;
  domain?: string;
  createTime?: string;
}

/** 分销余额 */
export interface ResellerBalanceAccount {
  id?: number;
  resellerId?: number;
  status?: string;
  availableAmount?: number;
  lockedAmount?: number;
  negativeAmount?: number;
  riskNote?: string;
  updateTime?: string;
}

/** 分销提现 */
export interface ResellerWithdrawRequest {
  id?: number;
  resellerId?: number;
  amount?: number;
  channel?: string;
  account?: string;
  status?: string;
  rejectReason?: string;
  processedAt?: string;
  createTime?: string;
}

export interface ResellerSettingInput {
  categoryId: number;
  skuId?: number;
  isListed?: number;
  pricingMode?: string;
  markupPercent?: number;
  fixedMarkupAmount?: number;
  fixedPriceAmount?: number;
}

export interface ResellerProductSettingsSaveParam {
  productId: number;
  product?: ResellerSettingInput;
  categories?: ResellerSettingInput[];
  skus?: ResellerSettingInput[];
}

export interface ResellerOrderParam extends PageParam {
  status?: number;
  orderId?: string;
  createTimeStart?: string;
  createTimeEnd?: string;
}

export interface ResellerLedgerParam extends PageParam {
  type?: string;
  status?: string;
  orderId?: string;
}

export interface ResellerWithdrawParam extends PageParam {
  status?: string;
}

export interface ResellerOrderStats {
  total: number;
  paid: number;
  profit: number;
}
