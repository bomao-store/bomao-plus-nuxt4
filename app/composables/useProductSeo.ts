import type {Ref} from 'vue'
import type {ResolvableMeta, ResolvableValue} from '@unhead/vue'
import type {Product} from '~/api/product/product/model'
import type {ProductSku} from '~/api/product/sku/model'
import {PROJECT_NAME} from '~/config/setting'
import {useSettingStore} from '~/store/useSettingStore'
import {getShippingTypeName} from '~/utils/common-util'
import {buildCanonicalUrl, formatIsoDate, serializeJsonLd, stripMarkdown, toAbsoluteUrl, truncateText} from '#shared/utils/seo'
import {getProductOfferInfo} from '#shared/utils/product-offer'

export interface UseProductSeoOptions {
  product: Ref<Product | null | undefined>
  sku?: Ref<ProductSku | null | undefined>
  /**
   * 200 / 404 / 503。不传时按商品是否有效自动判断（有效 200，否则 404）。
   */
  httpStatus?: number
}

export interface ProductSeoState {
  siteUrl: Ref<string>
  canonicalUrl: Ref<string>
  isValidProduct: Ref<boolean>
  metaDescription: Ref<string>
  productJsonLd: Ref<Record<string, any> | null>
}

/**
 * 商品详情页统一 SEO / GEO 输出：
 * - title / description / keywords / robots
 * - canonical（自动去掉 ?sid 等查询参数）
 * - Open Graph / Twitter（图片绝对化）
 * - Product + BreadcrumbList + ItemPage JSON-LD
 * - 不存在/未上架商品返回 404，接口故障返回 503
 */
export function useProductSeo(options: UseProductSeoOptions): ProductSeoState {
  const route = useRoute()
  const requestURL = useRequestURL()
  const settingStore = useSettingStore()
  const setting = computed(() => settingStore.setting)
  const siteUrl = useSiteUrl()

  const isValidProduct = computed(() => {
    const value = options.product.value
    return !!value?.productId && !!value?.name && value?.status === 1
  })

  const siteName = computed(() => setting.value?.websiteName?.trim() || PROJECT_NAME || '本站')

  const canonicalUrl = computed(() => buildCanonicalUrl(siteUrl.value, route.path))

  const offerInfo = computed(() => getProductOfferInfo(options.product.value))

  const shippingName = computed(() => {
    const product = options.product.value
    const hasSpecs = (product?.specGroups?.length ?? 0) > 0
    const type = hasSpecs
      ? options.sku?.value?.shippingType
      : product?.shippingType
    return getShippingTypeName(type ?? null)
  })

  const metaDescription = computed(() => {
    const product = options.product.value

    if (isValidProduct.value && product) {
      const direct = truncateText(stripMarkdown(product.description), 150)
      if (direct) return direct

      const details = truncateText(stripMarkdown(product.details), 150)
      if (details) return details

      const generated = [
        product.name,
        product.classifyName,
        shippingName.value !== '未知' ? shippingName.value : '',
        offerInfo.value ? `售价 ${offerInfo.value.displayPrice} 起` : ''
      ].filter(Boolean).join('，')

      if (generated) return truncateText(generated, 150)
    }

    return truncateText(
      setting.value?.description || setting.value?.introduction || '该商品不存在或已下架',
      150
    )
  })

  const title = computed(() => {
    const base = (isValidProduct.value ? options.product.value?.name : '商品未找到') || '商品未找到'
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

    add(options.product.value?.name)
    add(options.product.value?.classifyName)
    add(setting.value?.keywords)

    return [...values].join(',')
  })

  const productImages = computed(() => {
    const product = options.product.value
    const candidates = [
      options.sku?.value?.coverImage,
      product?.coverImage,
      ...(product?.skuList ?? []).map(sku => sku.coverImage)
    ]

    const urls = candidates
      .map(value => toAbsoluteUrl(value, siteUrl.value))
      .filter((value): value is string => !!value)

    return [...new Set(urls)].slice(0, 4)
  })

  const socialImage = computed(() => {
    return productImages.value[0]
      || toAbsoluteUrl(
        setting.value?.websiteIcon || setting.value?.favicon || '/favicon.svg',
        siteUrl.value
      )
  })

  const robots = computed(() => isValidProduct.value
    ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    : 'noindex, nofollow'
  )

  /**
   * Product + BreadcrumbList + ItemPage 结构化数据。
   * 不生成 aggregateRating / review / FAQ，避免伪造信息。
   */
  const productJsonLd = computed<Record<string, any> | null>(() => {
    const product = options.product.value
    if (!isValidProduct.value || !product) return null

    const canonical = canonicalUrl.value
    const productId = `${canonical}#product`
    const webpageId = `${canonical}#webpage`
    const breadcrumbId = `${canonical}#breadcrumb`
    const offer = offerInfo.value
    const images = productImages.value

    const additionalProperty: Record<string, any>[] = []
    const addProperty = (name: string, value?: string | number | null) => {
      if (value === undefined || value === null || String(value).trim() === '') return
      additionalProperty.push({
        '@type': 'PropertyValue',
        name,
        value: String(value)
      })
    }

    addProperty('商品分类', product.classifyName)
    addProperty('发货方式', shippingName.value !== '未知' ? shippingName.value : undefined)
    addProperty('库存', offer?.stock)
    addProperty(
      '最低购买数量',
      (product.specGroups?.length ?? 0) > 0
        ? options.sku?.value?.minPurchaseQuantity
        : product.minPurchaseQuantity
    )

    const productNode: Record<string, any> = {
      '@type': 'Product',
      '@id': productId,
      name: product.name,
      description: metaDescription.value,
      sku: options.sku?.value?.skuCode || String(options.sku?.value?.skuId ?? product.uniqueLink ?? product.productId),
      url: canonical,
      mainEntityOfPage: {'@id': webpageId},
      category: product.classifyName || undefined,
      brand: {
        '@type': 'Brand',
        name: siteName.value
      },
      additionalProperty: additionalProperty.length ? additionalProperty : undefined
    }

    if (images.length) {
      productNode.image = images
    }

    if (offer) {
      const seller = {
        '@type': 'Organization',
        name: siteName.value,
        url: siteUrl.value
      }

      productNode.offers = offer.kind === 'aggregate'
        ? {
            '@type': 'AggregateOffer',
            lowPrice: Number(offer.lowPrice!.toFixed(2)),
            highPrice: Number(offer.highPrice!.toFixed(2)),
            offerCount: offer.offerCount ?? 0,
            priceCurrency: offer.priceCurrency,
            availability: offer.availability,
            url: canonical,
            seller
          }
        : {
            '@type': 'Offer',
            price: Number(offer.price!.toFixed(2)),
            priceCurrency: offer.priceCurrency,
            availability: offer.availability,
            url: canonical,
            seller
          }
    }

    const breadcrumbNode = {
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: '全部商品',
          item: `${siteUrl.value}/`
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: product.name,
          item: canonical
        }
      ]
    }

    const webpageNode: Record<string, any> = {
      '@type': 'ItemPage',
      '@id': webpageId,
      url: canonical,
      name: title.value,
      description: metaDescription.value,
      inLanguage: 'zh-CN',
      mainEntity: {'@id': productId},
      breadcrumb: {'@id': breadcrumbId},
      isPartOf: {
        '@type': 'WebSite',
        name: siteName.value,
        url: `${siteUrl.value}/`
      }
    }

    if (images.length) {
      webpageNode.primaryImageOfPage = {
        '@type': 'ImageObject',
        url: images[0]
      }
    }

    const modified = formatIsoDate(product.updateTime)
    if (modified) webpageNode.dateModified = modified

    return {
      '@context': 'https://schema.org',
      '@graph': [productNode, breadcrumbNode, webpageNode]
    }
  })

  const productMeta = computed<ResolvableValue<ResolvableMeta>[]>(() => {
    const metas: ResolvableValue<ResolvableMeta>[] = []

    if (keywords.value) {
      metas.push({name: 'keywords', content: keywords.value})
    }

    if (isValidProduct.value && offerInfo.value) {
      const offer = offerInfo.value
      metas.push({
        property: 'product:price:amount',
        content: (offer.kind === 'aggregate' ? offer.lowPrice! : offer.price!).toFixed(2)
      })
      metas.push({property: 'product:price:currency', content: offer.priceCurrency})
      metas.push({
        property: 'product:availability',
        content: offer.availability.includes('/InStock') ? 'in stock' : 'out of stock'
      })
    }

    return metas
  })

  useSeoMeta({
    title,
    description: metaDescription,
    robots,
    ogTitle: title,
    ogDescription: metaDescription,
    ogUrl: canonicalUrl,
    ogImage: socialImage,
    ogImageAlt: computed(() => options.product.value?.name || siteName.value),
    ogSiteName: siteName,
    ogLocale: 'zh_CN',
    ogType: 'website',
    twitterCard: computed(() => productImages.value.length ? 'summary_large_image' : 'summary'),
    twitterTitle: title,
    twitterDescription: metaDescription,
    twitterImage: socialImage,
    twitterImageAlt: computed(() => options.product.value?.name || siteName.value)
  })

  useHead({
    // canonical 由 app.vue 全局统一输出，这里不再重复声明
    script: computed(() => {
      if (!productJsonLd.value) return []
      return [{
        key: 'product-jsonld',
        type: 'application/ld+json',
        innerHTML: serializeJsonLd(productJsonLd.value)
      }]
    }),
    meta: productMeta
  })

  if (import.meta.server) {
    const status = options.httpStatus ?? (isValidProduct.value ? 200 : 404)
    if (status !== 200) {
      setResponseStatus(status)
    }
  }

  return {
    siteUrl,
    canonicalUrl,
    isValidProduct,
    metaDescription,
    productJsonLd
  }
}
