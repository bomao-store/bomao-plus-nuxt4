/** 我的 API 凭证 */
export interface ApiCredential {
  id?: number;
  memberId?: number;
  apiKey?: string;
  status?: string;
  rejectReason?: string;
  approvedAt?: string;
  isActive?: number;
  lastUsedAt?: string;
  createTime?: string;
  updateTime?: string;
}

/** 查询我的 API 凭证 */
export interface MyCredentialResult {
  opened: boolean;
  canApply: boolean;
  credential: ApiCredential | null;
}

/** 申请 / 重置凭证后返回一次性的明文 Secret */
export interface CredentialSecretResult {
  credential: ApiCredential;
  apiSecret: string;
}
