/**
 * 商品价格 / 库存归一化，供 JSON-LD 与页面规格表共用。
 * 只依赖结构化字段，方便 app 与 server 复用的同时保持类型解耦。
 */

export interface OfferSkuLike {
  price?: number | string | null
  unusedCount?: number | string | null
  status?: number | null
}

export interface ProductOfferSource {
  price?: number | string | null
  minPrice?: number | string | null
  maxPrice?: number | string | null
  unusedCount?: number | string | null
  inventory?: number | string | null
  skuList?: OfferSkuLike[] | null
}

export interface ProductOfferInfo {
  kind: 'offer' | 'aggregate'
  price?: number
  lowPrice?: number
  highPrice?: number
  offerCount?: number
  priceCurrency: 'CNY'
  availability: 'https://schema.org/InStock' | 'https://schema.org/OutOfStock'
  displayPrice: string
  stock?: number
}

function toNumber(value: number | string | null | undefined): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : undefined
}

function isActiveSku(sku: OfferSkuLike): boolean {
  return sku.status === null || sku.status === undefined || sku.status === 1
}

/**
 * 根据 SKU 计算价格区间与库存。
 * 无有效价格时返回 null（调用方应省略 offers，不要编造价格）。
 */
export function getProductOfferInfo(
  product?: ProductOfferSource | null
): ProductOfferInfo | null {
  if (!product) return null

  const skus = (product.skuList ?? []).filter(isActiveSku)
  const skuPrices = skus
    .map(sku => toNumber(sku.price))
    .filter((price): price is number => price !== undefined)

  let minPrice: number | undefined
  let maxPrice: number | undefined
  let offerCount = 1

  if (skus.length > 0 && skuPrices.length > 0) {
    minPrice = Math.min(...skuPrices)
    maxPrice = Math.max(...skuPrices)
    offerCount = skuPrices.length
  } else {
    const productPrice = toNumber(product.price)
    if (productPrice !== undefined) {
      minPrice = productPrice
      maxPrice = productPrice
    } else {
      const low = toNumber(product.minPrice)
      const high = toNumber(product.maxPrice)
      if (low !== undefined && high !== undefined) {
        minPrice = Math.min(low, high)
        maxPrice = Math.max(low, high)
      } else if (low !== undefined) {
        minPrice = low
        maxPrice = low
      } else if (high !== undefined) {
        minPrice = high
        maxPrice = high
      }
    }
  }

  if (minPrice === undefined || maxPrice === undefined) return null

  const skuStocks = skus
    .map(sku => toNumber(sku.unusedCount))
    .filter((stock): stock is number => stock !== undefined)

  const stock = skuStocks.length > 0
    ? skuStocks.reduce((sum, value) => sum + value, 0)
    : toNumber(product.unusedCount) ?? toNumber(product.inventory)

  const kind: ProductOfferInfo['kind'] =
    maxPrice > minPrice || (skus.length > 1 && skuPrices.length > 1)
      ? 'aggregate'
      : 'offer'

  return {
    kind,
    price: kind === 'offer' ? minPrice : undefined,
    lowPrice: kind === 'aggregate' ? minPrice : undefined,
    highPrice: kind === 'aggregate' ? maxPrice : undefined,
    offerCount,
    priceCurrency: 'CNY',
    availability: stock !== undefined && stock <= 0
      ? 'https://schema.org/OutOfStock'
      : 'https://schema.org/InStock',
    displayPrice: kind === 'aggregate'
      ? `¥${minPrice.toFixed(2)} ~ ¥${maxPrice.toFixed(2)}`
      : `¥${minPrice.toFixed(2)}`,
    stock
  }
}
