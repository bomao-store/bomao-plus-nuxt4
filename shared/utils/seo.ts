/**
 * 纯 SEO 工具函数，app 与 server 共用（不依赖 Nuxt 上下文）。
 */

/**
 * 归一化站点地址：
 * - "bomaos.com" -> "https://bomaos.com"
 * - "//bomaos.com" -> "https://bomaos.com"
 * - "https://bomaos.com/path/" -> "https://bomaos.com"
 * - 非法值 -> undefined
 */
export function normalizeSiteUrl(value?: string | null): string | undefined {
  const raw = String(value ?? '').trim()
  if (!raw) return undefined

  const withProtocol = raw.startsWith('//')
    ? `https:${raw}`
    : /^https?:\/\//i.test(raw)
      ? raw
      : `https://${raw}`

  try {
    const url = new URL(withProtocol)
    if (!url.hostname) return undefined
    return `${url.protocol}//${url.host}`
  } catch {
    return undefined
  }
}

/**
 * 生成规范地址：去掉查询参数与末尾斜杠（根路径除外），并基于站点地址绝对化。
 */
export function buildCanonicalUrl(siteUrl: string, path: string): string {
  const rawPath = String(path || '/')
  const normalizedPath = rawPath !== '/' ? rawPath.replace(/\/+$/, '') : '/'

  try {
    return new URL(normalizedPath, siteUrl || undefined).href
  } catch {
    return `${siteUrl}${normalizedPath}`
  }
}

/**
 * 把相对地址转成绝对地址；非法或非 http(s) 地址返回 undefined。
 */
export function toAbsoluteUrl(
  value: string | null | undefined,
  siteUrl: string
): string | undefined {
  const raw = String(value ?? '').trim()
  if (!raw) return undefined
  if (/^(data|blob|javascript):/i.test(raw)) return undefined

  try {
    const url = new URL(raw, siteUrl || undefined)
    if (!/^https?:$/.test(url.protocol)) return undefined
    return url.toString()
  } catch {
    return undefined
  }
}

/**
 * 去除 Markdown / HTML 标记，仅保留可读文本，用于 meta description。
 */
export function stripMarkdown(value?: string | null): string {
  let text = String(value ?? '')
  text = text.replace(/```[\s\S]*?```/g, ' ')
  text = text.replace(/~~~[\s\S]*?~~~/g, ' ')
  text = text.replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
  text = text.replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
  text = text.replace(/<[^>]*>/g, ' ')
  text = text.replace(/^#{1,6}\s+/gm, '')
  text = text.replace(/^\s*[-*+]\s+/gm, '')
  text = text.replace(/^\s*\d+\.\s+/gm, '')
  text = text.replace(/[*_~`>|]/g, ' ')
  return text.replace(/\s+/g, ' ').trim()
}

/**
 * 按长度截断文本，尽量在标点/空白处断开。
 */
export function truncateText(value?: string | null, maxLength = 150): string {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (!text || text.length <= maxLength) return text
  return `${text
    .slice(0, Math.max(0, maxLength - 1))
    .replace(/[\s,，。.;；:：!！?？、\-—]+$/, '')}…`
}

/**
 * JSON-LD 安全序列化：转义 `<`、U+2028、U+2029，避免 `</script>` 注入。
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/**
 * 把后端时间（可能是 "2025-01-01 10:00:00"）归一化为 ISO 字符串；无法解析返回 undefined。
 */
export function formatIsoDate(value?: string | null): string | undefined {
  const raw = String(value ?? '').trim()
  if (!raw) return undefined

  const candidate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? raw.replace(' ', 'T')
    : raw

  const date = new Date(candidate)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}
