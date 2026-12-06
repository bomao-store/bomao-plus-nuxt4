import type {PageParam} from "@/api";

export interface StoreSetting {
  // 唯一id
  id?: number;

  // 网站名称
  websiteName?: string;

  // 网站名称
  websiteDomain?: string;


  // Favicon
  favicon?: string;

  // SEO关键词
  keywords?: string;

  // 网站描述
  description?: string;

  // 网站图标
  websiteIcon?: string;

  // 网站介绍
  introduction?: string;

  // 登录页左侧眉标
  authPageEyebrow?: string;

  // 登录页左侧主标题
  authPageTitle?: string;

  // 登录页左侧描述
  authPageSubtitle?: string;

  // 登录页左侧标签（逗号或换行分隔）
  authPageTags?: string;

  // 首页公告
  placard?: string;

  // 是否显示首页客户评价
  showHomeReviews?: number;

  // 首页客户评价配置（JSON 数组）
  homeReviewConfig?: string;

  // 首页轮播模式：0图片轮播，1文本公告
  homeCarouselMode?: number;

  // 前台商品列表样式：0列表，1宫格
  productListStyle?: number;

  // 是否开启商品评价
  enableProductReview?: number;

  // 是否开启弹窗通知
  isDialogMessage?: number;

  // 弹窗通知
  dialogMessage?: string;

  // 返利比例
  rebateRatio?: number;

  // 最低提现金额
  minWithdrawAmount?: number;

  // 提现手续费比例（%）
  withdrawRatio?: number;

  // 最低充值金额
  minDepositAmount?: number;

  // 是否启用crisp
  enableCrisp?: number;

  // crisp Website ID
  crispWebsiteId?: string;

  // 客服配置
  customerServiceConfig?: string;

  // 工作时间配置
  workTimeConfig?: string;

  // 商店服务配置
  storeServiceConfig?: string;

  // ICP备案号
  icpNumber?: string;

  // ICP备案链接
  icpLink?: string;

  // 公安备案号
  policeNumber?: string;

  // 公安备案链接
  policeLink?: string;

  // 紧急消息
  urgentMessage?: string;

  // 隐私政策
  privacy?: string;

  // 用户协议
  userAgreement?: string;

  // 邮件服务器地址
  mailHost?: string;

  // 邮件服务器用户名
  mailUsername?: string;

  // 邮件服务器密码
  mailPassword?: string;

  // 邮件服务器端口
  mailPort?: number;

  // 是否启用邮件服务
  enableMail?: number;

  // 注册是否必须邮箱验证
  enableRegisterEmailVerify?: number;

  // 是否开启老用户首次设置密码入口
  enableLegacyAccountActivation?: number;

  // 充值注意事项
  rechargeNotice?: string;

  // 会员权益 JSON
  memberBenefitsJson?: string;

  // 会员权益说明
  memberBenefitsDescription?: string;

  // 帮助说明
  helpDescription?: string;

  // 卡密商店
  cardStoreUrl?: string;

  // 返利公告
  rebateAnnouncement?: string;

  // 订单公告
  orderAnnouncement?: string;

  // 是否开启用户协议")
  isAgreementEnabled?: number;

  // 用户协议")
  agreementContent?: string;

  // 是否启用分销功能
  enableReseller?: number;

  // 是否启用API对接
  enableApiIntegration?: number;

  // 是否启用会员功能
  enableMember?: number;

  // 是否启用邀请返利
  enableInviteRebate?: number;

  // 是否启用卡密兑换
  enableCardExchange?: number;

  // 未支付订单库存锁定时间（分钟，0为关闭）
  stockLockMinutes?: number;

  // 租户id
  tenantId?: number;

  // 创建时间
  createTime?: string;

  // 修改时间
  updateTime?: string;
}

export interface CustomerServiceConfig {
  label?: string;
  name?: string;
  type?: string;
  url?: string;
}

/**
 * 用户搜索条件
 */
export interface StoreSettingParam extends PageParam {
  name?: string;
  status?: number;
}
