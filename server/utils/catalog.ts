import {getRequestHeader, type H3Event} from 'h3'
import {formatIsoDate, normalizeSiteUrl, toAbsoluteUrl} from '#shared/utils/seo'

interface ApiResult<T> {
  code: number
  message?: string
  data?: T
}

export interface ServerProductDto {
  productId?: number
  name?: string
  uniqueLink?: string
  status?: number
  description?: string
  updateTime?: string
  createTime?: string
  price?: number | string
  minPrice?: number | string
  maxPrice?: number | string
  unusedCount?: number | string
  coverImage?: string
  classifyName?: string
  skuCount?: number
}

export interface ServerClassifyDto {
  classifyId?: number
  name?: string
  products?: ServerProductDto[]
}

export interface ServerArticleDto {
  id?: number
  title?: string
  summary?: string
  cover?: string
  createTime?: string
}

export interface ServerArticleCategoryDto {
  id?: number
  name?: string
  articleDtoList?: ServerArticleDto[]
}

export interface ServerStoreSetting {
  websiteName?: string
  websiteDomain?: string
  description?: string
  introduction?: string
  keywords?: string
  websiteIcon?: string
  favicon?: string
}

function getApiBaseUrl(): string | undefined {
  const config = useRuntimeConfig()
  const baseURL = String(config.apiBaseUrl || config.public.apiBaseLocalUrl || '')
    .trim()
    .replace(/\/+$/, '')
  return baseURL || undefined
}

/** 把当前请求域名传给后端，让 sitemap/robots 也使用分销白标数据。 */
function requestHostHeaders(event?: H3Event): Record<string, string> {
  if (!event) return {}
  const raw = getRequestHeader(event, 'x-forwarded-host') || getRequestHeader(event, 'host') || ''
  const host = (String(raw).split(',')[0] ?? '').trim().toLowerCase().replace(/:\d+$/, '')
  return host ? {'X-Site-Host': host} : {}
}

/**
 * 获取站点设置；失败返回 null，不阻塞 sitemap / robots / llms 输出。
 */
export async function fetchStoreSetting(event?: H3Event): Promise<ServerStoreSetting | null> {
  const baseURL = getApiBaseUrl()
  if (!baseURL) return null

  try {
    const res = await $fetch<ApiResult<ServerStoreSetting>>('/settings/store-setting/current', {
      baseURL,
      headers: requestHostHeaders(event),
      timeout: 5000
    })
    return res?.code === 0 ? (res.data ?? null) : null
  } catch (error) {
    console.error('获取站点设置失败:', error)
    return null
  }
}

/**
 * 获取公开商品列表（首页使用的公开接口），只保留上架商品并按 uniqueLink 去重。
 */
export async function fetchPublishedProducts(event?: H3Event): Promise<ServerProductDto[]> {
  const baseURL = getApiBaseUrl()
  if (!baseURL) return []

  try {
    const res = await $fetch<ApiResult<ServerClassifyDto[]>>('/product/classify/list', {
      baseURL,
      headers: requestHostHeaders(event),
      timeout: 8000
    })

    if (res?.code !== 0 || !Array.isArray(res.data)) return []

    const all = res.data.flatMap(classify => Array.isArray(classify.products) ? classify.products : [])
    // 如果接口返回了 status 字段，则只保留上架商品；完全没返回时信任公开接口
    const statusAware = all.some(product => typeof product.status === 'number')
    const published = statusAware ? all.filter(product => product.status === 1) : all

    const seen = new Set<string>()
    return published.filter(product => {
      const link = product.uniqueLink?.trim()
      if (!link || seen.has(link)) return false
      seen.add(link)
      product.uniqueLink = link
      return true
    })
  } catch (error) {
    console.error('获取商品列表失败:', error)
    return []
  }
}

/**
 * 获取公开文章列表（帮助中心），展平分类并按 id 去重。
 */
export async function fetchPublishedArticles(event?: H3Event): Promise<ServerArticleDto[]> {
  const baseURL = getApiBaseUrl()
  if (!baseURL) return []

  try {
    const res = await $fetch<ApiResult<ServerArticleCategoryDto[]>>('/content/article/list', {
      baseURL,
      headers: requestHostHeaders(event),
      timeout: 8000
    })

    if (res?.code !== 0 || !Array.isArray(res.data)) return []

    const all = res.data.flatMap(category => Array.isArray(category.articleDtoList) ? category.articleDtoList : [])

    const seen = new Set<number>()
    return all.filter(article => {
      if (!article?.id || !article.title?.trim() || seen.has(article.id)) return false
      seen.add(article.id)
      return true
    })
  } catch (error) {
    console.error('获取文章列表失败:', error)
    return []
  }
}

/**
 * 站点规范地址：runtimeConfig.public.siteUrl -> 请求 origin -> 后台 websiteDomain
 * 请求 origin 优先于 websiteDomain，避免后台配置错误导致 canonical / sitemap 指向其他站点。
 */
export function resolveRequestSiteUrl(event: H3Event, settingDomain?: string | null): string {
  const configured = normalizeSiteUrl(useRuntimeConfig().public.siteUrl as string | undefined)
  if (configured) return configured

  const origin = getRequestURL(event).origin
  if (origin && origin !== 'null') return origin

  return normalizeSiteUrl(settingDomain) || origin
}

export function absoluteAssetUrl(value: string | null | undefined, siteUrl: string): string | undefined {
  return toAbsoluteUrl(value, siteUrl)
}

export function normalizeLastmod(value?: string | null): string | undefined {
  return formatIsoDate(value)
}
