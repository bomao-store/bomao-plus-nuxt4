import type {PageParam} from "~/api";

export interface Member {
  // 自增id
  id?: number;
  // 邀请链接
  sid?: string;
  // 昵称
  nickName?: string;
  // 头像
  avatar?: string;
  // 性别
  sex?: number;
  // 邮箱
  email?: string;
  // 邮箱是否验证,0否,1是
  emailVerified?: number;
  // 状态,0正常,1冻结
  state?: number;
  // 金额
  balance?: number;
  // 返利金额
  rebateAmount?: number;
  // 返利比例
  rebatePercentage?: number;
  // 冻结金额
  freezeBalance?: number;
  // 订单数量
  totalOrdersCount?: number;
  // 返利订单数量
  totalRebateOrdersCount?: number;
  // 总支出
  totalOrdersAmount?: number;
  // 是否删除,0否,1是
  deleted?: number;
  // 个人简介
  introduction?: string;
  // 是否为会员, 如 0 表示否，1 表示是
  isAgent?: number;
  // 会员套餐ID, 关联会员套餐表, 如果不是会员则为 null
  agentPackageId?: number;
  // 套餐名称
  packageName?: string;
  // 会员到期时间
  agentExpireDate?: string;
  // 注册时间
  createTime?: string;
  // 修改时间
  updateTime?: string;
}

/**
 * 分页查询参数
 */
export interface MemberParam extends PageParam {
  // 邮箱
  email?: string;

  // 订单数量
  totalOrders?: number;

  // 返利金额
  totalRebateAmount?: number;
}

export interface MemberInvite {
  // 自增ID
  id?: number;

  // 下级用户
  email?: string;

  // 订单数量
  totalOrders?: number;

  // 返利金额
  totalRebateAmount?: number;

  // 邀请时间
  createTime?: string;
}

/**
 * 登录参数
 */
export interface LoginParam {
  // 邮箱
  email?: string;
  // 密码
  password?: string;
  // 租户id
  tenantId?: number;
  // 是否记住密码
  remember?: boolean;
}

/**
 * 注册参数
 */
export interface RegisterParam {
  // 邮箱
  email?: string;
  // 密码
  password?: string;
  // 邮箱验证码（开启注册邮箱验证时必填）
  code?: string;
  // 租户id
  tenantId?: number;
}

/**
 * 找回密码参数
 */
export interface ResetPasswordParam {
  // 邮箱
  email?: string;
  // 新密码
  password?: string;
  // 邮箱验证码
  code?: string;
  // 租户id
  tenantId?: number;
}

/**
 * 登录返回结果
 */
export interface LoginResult {
  // token
  access_token?: string;
  // 授权地址
  authorizeUrl?: string;
}

/**
 * 邮箱验证码参数
 */
export interface EmailParam {
  // register: 注册验证码; resetPassword: 找回密码验证码; activate: 老用户激活验证码
  sendType?: 'register' | 'resetPassword' | 'activate';
  // 邮箱
  email?: string;
}