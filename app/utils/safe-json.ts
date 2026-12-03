/**
 * 安全解析站点配置里的 JSON 字符串。
 * 后台/分销商保存的配置可能为空、非法或值为 null，直接 JSON.parse
 * 或对结果取属性会让 SSR 渲染直接抛错，这里统一降级为空数组/空对象。
 */
export function parseJsonArray<T = unknown>(value?: string | null): T[] {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function parseJsonObject<T extends Record<string, any> = Record<string, any>>(
  value?: string | null
): T {
  if (!value) {
    return {} as T;
  }
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as T)
      : ({} as T);
  } catch {
    return {} as T;
  }
}
