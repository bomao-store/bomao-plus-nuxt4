/**
 * IndexNow 密钥文件，用于向 Bing / Yandex 等平台证明域名归属。
 * 未配置 NUXT_INDEXNOW_KEY 时返回 404，不影响站点其他功能。
 */
export default defineEventHandler((event) => {
  const key = String(useRuntimeConfig().indexnowKey || '').trim()

  setHeader(event, 'Cache-Control', 'public, max-age=86400')

  if (!key) {
    setResponseStatus(event, 404)
    return 'Not Found'
  }

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return key
})
