import {
  absoluteAssetUrl,
  fetchPublishedArticles,
  fetchPublishedProducts,
  normalizeLastmod,
  resolveRequestSiteUrl
} from '../../utils/catalog'

export default defineSitemapEventHandler(async (event) => {
  const siteUrl = resolveRequestSiteUrl(event)
  const [products, articles] = await Promise.all([
    fetchPublishedProducts(event),
    fetchPublishedArticles(event)
  ])

  const productUrls = products.map((product) => {
    const lastmod = normalizeLastmod(product.updateTime || product.createTime)
    const image = absoluteAssetUrl(product.coverImage, siteUrl)

    return {
      loc: `${siteUrl}/product/${product.uniqueLink}`,
      changefreq: 'daily',
      priority: 0.7,
      ...(lastmod ? {lastmod} : {}),
      ...(image ? {images: [{loc: image}]} : {})
    }
  })

  const articleUrls = articles.map((article) => {
    const lastmod = normalizeLastmod(article.createTime)
    const image = absoluteAssetUrl(article.cover, siteUrl)

    return {
      loc: `${siteUrl}/post/${article.id}`,
      changefreq: 'weekly',
      priority: 0.6,
      ...(lastmod ? {lastmod} : {}),
      ...(image ? {images: [{loc: image}]} : {})
    }
  })

  return [...productUrls, ...articleUrls]
})
