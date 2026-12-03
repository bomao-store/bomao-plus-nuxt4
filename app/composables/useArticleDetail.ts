import type { Ref } from 'vue'
import type { Article, ArticleDto } from '~/api/content/article/model'
import type { CategoryArticleDto } from '~/api/content/article-category/model'
import { listArticles } from '~/api/content/article'
import { stripMarkdown } from '#shared/utils/seo'
import { copyToClip } from '~/utils/copy'

/**
 * 文章详情页展示信息：分类、上下篇、相关文章、阅读时长与分享链接。
 * 分类数据与帮助中心列表共用 read_article_list，客户端跳转时可复用缓存。
 */
export function useArticleDetail(article: Ref<Article>) {
    const dayjs = useDayjs()
    const route = useRoute()
    const requestURL = useRequestURL()
    const message = useMessage()

    const categoryResponse = useAsyncData('read_article_list', async () => listArticles())
    const categories = computed(
        () => (categoryResponse.data.value ?? []) as CategoryArticleDto[]
    )

    const currentCategory = computed(() => {
        const id = article.value.id
        if (!id) {
            return undefined
        }
        return categories.value.find((item) =>
            (item.articleDtoList ?? []).some((current) => current.id === id)
        )
    })

    const categoryName = computed(() => currentCategory.value?.name ?? '')

    const categoryArticles = computed<ArticleDto[]>(
        () => currentCategory.value?.articleDtoList ?? []
    )

    const currentIndex = computed(() =>
        categoryArticles.value.findIndex((item) => item.id === article.value.id)
    )

    const prevArticle = computed(() => {
        const index = currentIndex.value
        return index > 0 ? categoryArticles.value[index - 1] : undefined
    })

    const nextArticle = computed(() => {
        const index = currentIndex.value
        const list = categoryArticles.value
        return index >= 0 && index < list.length - 1 ? list[index + 1] : undefined
    })

    const relatedArticles = computed(() =>
        categoryArticles.value.filter((item) => item.id !== article.value.id).slice(0, 5)
    )

    const contentText = computed(() => stripMarkdown(article.value.content))
    const wordCount = computed(() => contentText.value.length)
    const readingMinutes = computed(() => Math.max(1, Math.ceil(wordCount.value / 400)))

    const formattedDate = computed(() => {
        const value = article.value.createTime
        return value ? dayjs(value).format('YYYY-MM-DD') : ''
    })

    const shareUrl = computed(() =>
        new URL(route.fullPath, requestURL.origin).toString()
    )

    const copyShareUrl = () => {
        const url = shareUrl.value
        const onSuccess = () => message.success('文章链接已复制')
        const onError = () => message.warning('复制失败，请手动复制')
        if (import.meta.client && navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(url).then(onSuccess).catch(() => {
                copyToClip(url).then(onSuccess).catch(onError)
            })
            return
        }
        copyToClip(url).then(onSuccess).catch(onError)
    }

    const formatArticleDate = (value?: string) =>
        value ? dayjs(value).format('YYYY-MM-DD') : ''

    return {
        categoryName,
        relatedArticles,
        prevArticle,
        nextArticle,
        wordCount,
        readingMinutes,
        formattedDate,
        shareUrl,
        copyShareUrl,
        formatArticleDate
    }
}
