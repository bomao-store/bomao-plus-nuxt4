import {
  fetchPublishedArticles,
  fetchPublishedProducts,
  resolveRequestSiteUrl
} from '../../utils/catalog'

// 与 sitemap 中的静态页面保持一致
const STATIC_PATHS = ['/', '/blog', '/agreement/privacy', '/agreement/user']
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
// IndexNow 单次提交上限
const MAX_URLS = 10000

function normalizeUrl(value: unknown, origin: string): string | null {
  if (typeof value !== 'string' || !value.trim()) return null

  try {
    const url = new URL(value.trim(), origin)
    if (url.origin !== origin) return null
    url.hash = ''
    return url.href
  } catch {
    return null
  }
}

/**
 * 主动收录：把商品/文章/静态页 URL 提交给 IndexNow（Bing、Yandex 等）。
 *
 * 默认提交当前域名下的完整 sitemap 内容；也可以只提交指定 URL：
 *   POST /api/indexnow/submit
 *   x-indexnow-secret: <NUXT_INDEXNOW_SECRET>
 *   { "urls": ["https://example.com/product/xxx"] }
 *
 * 需要在运行时配置 NUXT_INDEXNOW_KEY 与 NUXT_INDEXNOW_SECRET。
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const key = String(config.indexnowKey || '').trim()
  const secret = String(config.indexnowSecret || '').trim()

  if (!key || !secret) {
    setResponseStatus(event, 503)
    return {
      code: 503,
      message: 'IndexNow 未启用，请配置 NUXT_INDEXNOW_KEY 与 NUXT_INDEXNOW_SECRET'
    }
  }

  const provided = String(getRequestHeader(event, 'x-indexnow-secret') || '').trim()
  if (provided !== secret) {
    setResponseStatus(event, 401)
    return {code: 401, message: 'Unauthorized'}
  }

  const siteUrl = resolveRequestSiteUrl(event)
  const body = await readBody(event).catch(() => null)
  const requestedUrls: unknown[] | null = Array.isArray(body?.urls) ? body.urls : null

  let urlList: string[]

  if (requestedUrls) {
    urlList = [...new Set(
      requestedUrls
        .map(url => normalizeUrl(url, siteUrl))
        .filter((url): url is string => !!url)
    )]
  } else {
    const [products, articles] = await Promise.all([
      fetchPublishedProducts(event),
      fetchPublishedArticles(event)
    ])

    urlList = [...new Set([
      ...STATIC_PATHS.map(path => new URL(path, siteUrl).href),
      ...products.map(product => `${siteUrl}/product/${product.uniqueLink}`),
      ...articles.map(article => `${siteUrl}/post/${article.id}`)
    ])]
  }

  urlList = urlList.slice(0, MAX_URLS)

  if (!urlList.length) {
    return {code: 0, message: '没有可提交的 URL', data: {submitted: 0}}
  }

  try {
    await $fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8'
      },
      body: {
        host: new URL(siteUrl).host,
        key,
        keyLocation: `${siteUrl}/indexnow-key.txt`,
        urlList
      },
      timeout: 10000
    })

    return {
      code: 0,
      message: 'IndexNow 提交成功',
      data: {
        host: new URL(siteUrl).host,
        submitted: urlList.length
      }
    }
  } catch (error: any) {
    console.error('IndexNow 提交失败:', error)
    setResponseStatus(event, 502)
    return {
      code: 502,
      message: `IndexNow 提交失败: ${error?.message || 'unknown error'}`
    }
  }
})
