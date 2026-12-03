import request from '~/composables/request';
import type {
  CredentialSecretResult,
  MyCredentialResult
} from './model';

/** 查询我的 API 凭证 */
export async function getMyApiCredential() {
  const res = await request.get<MyCredentialResult>(
    '/integration/api-credential'
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 申请 API 凭证（被拒绝后可重新申请） */
export async function applyApiCredential() {
  const res = await request.post<CredentialSecretResult>(
    '/integration/api-credential/apply',
    {},
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 重置 API 凭证（重置后需要重新审核） */
export async function regenerateApiCredential() {
  const res = await request.post<CredentialSecretResult>(
    '/integration/api-credential/regenerate',
    {},
    { server: false }
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/** 启用 / 停用我的 API 凭证 */
export async function updateMyApiCredentialStatus(isActive: boolean) {
  const res = await request.put<unknown>(
    '/integration/api-credential/status',
    { isActive },
    { server: false }
  );
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}
