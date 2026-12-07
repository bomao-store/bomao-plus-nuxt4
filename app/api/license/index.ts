import request from '~/composables/request';

export interface PublicLicenseStatus {
  licensed: boolean;
  enforced?: boolean;
  watermark?: string;
}

/**
 * 查询当前部署的授权状态。
 *
 * 授权端未激活时返回 licensed=false，前台据此显示全局水印；
 * 主控端没有该接口时调用方会忽略错误，不显示水印。
 */
export async function getLicensePublicStatus(): Promise<PublicLicenseStatus | null> {
  const res = await request.get<PublicLicenseStatus>('/license/public/status');
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return null;
}
