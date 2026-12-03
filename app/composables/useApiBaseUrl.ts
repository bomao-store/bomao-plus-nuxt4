/**
 * 当前运行环境应使用的 API 基础地址。
 *
 * - 服务端：优先使用服务端运行时配置，可指向内网地址
 * - 浏览器：使用公开运行时配置；未配置时回退到同源 /api
 *
 * 对应运行时环境变量：
 * - NUXT_API_BASE_URL：SSR / 服务端请求地址
 * - NUXT_PUBLIC_API_BASE_LOCAL_URL：浏览器请求地址
 */
export function useApiBaseUrl(): string {
  const config = useRuntimeConfig();
  const normalize = (value: unknown) =>
    String(value ?? '').trim().replace(/\/+$/, '');

  if (process.server) {
    return normalize(config.apiBaseUrl) || normalize(config.public.apiBaseLocalUrl);
  }

  return normalize(config.public.apiBaseLocalUrl) || '/api';
}
