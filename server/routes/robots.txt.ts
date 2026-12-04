import {getRequestURL, setHeader} from 'h3'
import {fetchStoreSetting, resolveRequestSiteUrl} from '../utils/catalog'

/**
 * 动态 robots.txt：
 * - Sitemap 使用当前请求域名，适配多租户
 * - 明确放行主流 AI 搜索 / 助手爬虫
 */
export default defineCachedEventHandler(async (event) => {
  const setting = await fetchStoreSetting(event)
  const siteUrl = resolveRequestSiteUrl(event, setting?.websiteDomain)
  const siteName = setting?.websiteName?.trim() || '本站'

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')

  return `# robots.txt for ${siteName}

User-agent: *
Allow: /
Disallow: /user
Disallow: /login
Disallow: /register
Disallow: /forgot-password
Disallow: /api/

# AI search / assistant crawlers: allow discovery and citation
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: ClaudeBot
User-agent: Claude-User
User-agent: Claude-SearchBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
User-agent: meta-externalagent
User-agent: Bytespider
User-agent: Amazonbot
User-agent: DuckAssistBot
Allow: /
Disallow: /user
Disallow: /login
Disallow: /register
Disallow: /forgot-password
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml
# llms.txt: ${siteUrl}/llms.txt
`
}, {
  maxAge: 3600,
  name: 'robots-txt',
  // 缓存处理器会重建事件，必须保留 host 头才能正确解析站点域名
  varies: ['host'],
  getKey: event => getRequestURL(event).origin
})
