import {getRequestURL, setHeader} from 'h3'
import {stripMarkdown, truncateText} from '#shared/utils/seo'
import {fetchPublishedProducts, fetchStoreSetting, resolveRequestSiteUrl} from '../utils/catalog'

function oneLine(value?: string | null): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function escapeLinkText(value: string): string {
  return value.replace(/([\[\]])/g, '\\$1')
}

/**
 * 面向大语言模型 / AI 搜索的站点摘要。
 * llms.txt 是新兴约定，robots.txt 才是可强制执行的抓取规则。
 */
export default defineCachedEventHandler(async (event) => {
  const [setting, products] = await Promise.all([
    fetchStoreSetting(event),
    fetchPublishedProducts(event)
  ])

  const siteUrl = resolveRequestSiteUrl(event, setting?.websiteDomain)
  const siteName = oneLine(setting?.websiteName) || '本站'
  const description = truncateText(
    stripMarkdown(setting?.description || setting?.introduction),
    200
  )

  const lines: string[] = [`# ${siteName}`, '']

  if (description) {
    lines.push(`> ${description}`, '')
  }

  lines.push(`站点地址: ${siteUrl}`, '主要语言: zh-CN', '')

  if (products.length) {
    lines.push('## 商品')

    const shown = products.slice(0, 500)
    for (const product of shown) {
      const name = oneLine(product.name) || String(product.uniqueLink)
      const summary = truncateText(stripMarkdown(product.description), 120)
      const url = `${siteUrl}/product/${product.uniqueLink}`
      lines.push(`- [${escapeLinkText(name)}](${url})${summary ? `: ${summary}` : ''}`)
    }

    if (products.length > shown.length) {
      lines.push('', `> 仅列出前 ${shown.length} 个商品，完整列表见 ${siteUrl}/sitemap.xml`)
    }

    lines.push('')
  }

  lines.push(
    '## 主要页面',
    `- [首页 / 全部商品](${siteUrl}/)`,
    `- [博客](${siteUrl}/blog)`,
    `- [隐私政策](${siteUrl}/agreement/privacy)`,
    `- [用户协议](${siteUrl}/agreement/user)`,
    '',
    '## 站点地图',
    `- [${siteUrl}/sitemap.xml](${siteUrl}/sitemap.xml)`
  )

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=600, s-maxage=3600')

  return `${lines.join('\n')}\n`
}, {
  maxAge: 3600,
  name: 'llms-txt',
  // 缓存处理器会重建事件，必须保留 host 头才能正确解析站点域名
  varies: ['host'],
  getKey: event => getRequestURL(event).origin
})
