import type { RouteLocationNormalized } from 'vue-router';

/** 邮箱格式 */
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/** 密码长度限制，与后端保持一致 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 32;

/** 校验邮箱格式 */
export function isValidEmail(value?: string): boolean {
  return !!value && EMAIL_PATTERN.test(value);
}

/** 校验密码规则，返回错误文案，合法时返回 null */
export function validateMemberPassword(value?: string): string | null {
  if (!value) {
    return '请输入密码';
  }
  const length = Array.from(value).length;
  if (length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
    return '密码需为8-32位';
  }
  if (/\s/.test(value)) {
    return '密码不能包含空格';
  }
  if (new TextEncoder().encode(value).length > 72) {
    return '密码过长';
  }
  return null;
}

/** 获取安全的站内回跳地址 */
export function safeFromQuery(route: RouteLocationNormalized): string | undefined {
  const value = typeof route.query.from === 'string' ? route.query.from : '';
  return value.startsWith('/') && !value.startsWith('//') ? value : undefined;
}
