import type {Ref} from 'vue'
import type {Article} from '~/api/content/article/model'
import {PROJECT_NAME} from '~/config/setting'
import {useSettingStore} from '~/store/useSettingStore'
import {
  buildCanonicalUrl,
  formatIsoDate,
  serializeJsonLd,
  stripMarkdown,
  toAbsoluteUrl,
  truncateText
} from '#shared/utils/seo'

export interface UseArticleSeoOptions {
  article: Ref<Article | null | undefined>
}

export interface ArticleSeoState {
  siteUrl: Ref<string>
  canonicalUrl: Ref<string>
  isValidArticle: Ref<boolean>
  metaDescription: Ref<string>
  articleJsonLd: Ref<Record<string, any> | null>
}

/**
 * 文章详情页统一 SEO 输出：
 * - title / description / keywords / robots（无效文章 noindex）
 * - Open Graph / Twitter（图片绝对化）
 * - Article + BreadcrumbList + WebPage JSON-LD
 *
 * canonical 由 app.vue 全局输出，这里只计算给 JSON-LD 使用。
 */
export function useArticleSeo(options: UseArticleSeoOptions): ArticleSeoState {
  const route = useRoute()
  const settingStore = useSettingStore()
  const setting = computed(() => settingStore.setting)
  const siteUrl = useSiteUrl()

  const isValidArticle = computed(() => {
    const value = options.article.value
    return !!value?.id && !!value?.title
  })

  const siteName = computed(() => setting.value?.websiteName?.trim() || PROJECT_NAME || '本站')

  const canonicalUrl = computed(() => buildCanonicalUrl(siteUrl.value, route.path))

  const metaDescription = computed(() => {
    const article = options.article.value

    if (isValidArticle.value && article) {
      const direct = truncateText(stripMarkdown(article.summary), 150)
      if (direct) return direct

      const content = truncateText(stripMarkdown(article.content), 150)
      if (content) return content
    }

    return truncateText(
      setting.value?.description || setting.value?.introduction || '该文章不存在或已下架',
      150
    )
  })

  const title = computed(() => {
    const base = (isValidArticle.value ? options.article.value?.title : '文章未找到') || '文章未找到'
    return siteName.value ? `${base} - ${siteName.value}` : base
  })

  const keywords = computed(() => {
    const values = new Set<string>()
    const add = (value?: string | null) => {
      String(value ?? '')
        .split(/[,，]/)
        .map(item => item.trim())
        .filter(Boolean)
        .forEach(item => values.add(item))
    }

    add(options.article.value?.title)
    add(setting.value?.keywords)

    return [...values].join(',')
  })

  const socialImage = computed(() => {
    return toAbsoluteUrl(options.article.value?.cover, siteUrl.value)
      || toAbsoluteUrl(
        setting.value?.websiteIcon || setting.value?.favicon || '/favicon.svg',
        siteUrl.value
      )
  })

  const robots = computed(() => isValidArticle.value
    ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    : 'noindex, nofollow'
  )

  const articleJsonLd = computed<Record<string, any> | null>(() => {
    const article = options.article.value
    if (!isValidArticle.value || !article) return null

    const canonical = canonicalUrl.value
    const webpageId = `${canonical}#webpage`
    const breadcrumbId = `${canonical}#breadcrumb`
    const published = formatIsoDate(article.createTime)
    const modified = formatIsoDate(article.updateTime || article.createTime)

    const articleNode: Record<string, any> = {
      '@type': 'Article',
      '@id': `${canonical}#article`,
      headline: article.title,
      description: metaDescription.value,
      url: canonical,
      mainEntityOfPage: {'@id': webpageId},
      inLanguage: 'zh-CN',
      author: {
        '@type': 'Organization',
        name: siteName.value,
        url: siteUrl.value
      },
      publisher: {
        '@type': 'Organization',
        '@id': `${siteUrl.value}/#organization`,
        name: siteName.value
      }
    }

    if (socialImage.value) {
      articleNode.image = [socialImage.value]
    }
    if (published) {
      articleNode.datePublished = published
    }
    if (modified) {
      articleNode.dateModified = modified
    }

    const breadcrumbNode = {
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: '首页',
          item: `${siteUrl.value}/`
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: '帮助中心',
          item: `${siteUrl.value}/blog`
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: article.title,
          item: canonical
        }
      ]
    }

    const webpageNode: Record<string, any> = {
      '@type': 'WebPage',
      '@id': webpageId,
      url: canonical,
      name: title.value,
      description: metaDescription.value,
      inLanguage: 'zh-CN',
      isPartOf: {
        '@type': 'WebSite',
        name: siteName.value,
        url: `${siteUrl.value}/`
      },
      breadcrumb: {'@id': breadcrumbId}
    }

    if (socialImage.value) {
      webpageNode.primaryImageOfPage = {
        '@type': 'ImageObject',
        url: socialImage.value
      }
    }

    return {
      '@context': 'https://schema.org',
      '@graph': [articleNode, breadcrumbNode, webpageNode]
    }
  })

  useSeoMeta({
    title,
    description: metaDescription,
    robots,
    ogTitle: title,
    ogDescription: metaDescription,
    ogUrl: canonicalUrl,
    ogImage: socialImage,
    ogImageAlt: computed(() => options.article.value?.title || siteName.value),
    ogSiteName: siteName,
    ogLocale: 'zh_CN',
    ogType: 'article',
    articlePublishedTime: computed(() => formatIsoDate(options.article.value?.createTime)),
    articleModifiedTime: computed(() => formatIsoDate(options.article.value?.updateTime || options.article.value?.createTime)),
    twitterCard: computed(() => socialImage.value ? 'summary_large_image' : 'summary'),
    twitterTitle: title,
    twitterDescription: metaDescription,
    twitterImage: socialImage,
    twitterImageAlt: computed(() => options.article.value?.title || siteName.value)
  })

  useHead({
    meta: computed(() => keywords.value
      ? [{name: 'keywords', content: keywords.value}]
      : []
    ),
    script: computed(() => {
      if (!articleJsonLd.value) return []
      return [{
        key: 'article-jsonld',
        type: 'application/ld+json',
        innerHTML: serializeJsonLd(articleJsonLd.value)
      }]
    })
  })

  return {
    siteUrl,
    canonicalUrl,
    isValidArticle,
    metaDescription,
    articleJsonLd
  }
}
