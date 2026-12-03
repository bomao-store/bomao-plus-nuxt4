import {PROJECT_NAME} from '~/config/setting'
import {useSettingStore} from '~/store/useSettingStore'
import {serializeJsonLd, toAbsoluteUrl} from '#shared/utils/seo'

/**
 * 站点级 Organization + WebSite 结构化数据。
 * 在 app.vue 中调用一次，供搜索引擎和 AI 搜索识别站点实体。
 */
export function useSiteStructuredData() {
  const settingStore = useSettingStore()
  const siteUrl = useSiteUrl()
  const setting = computed(() => settingStore.setting)

  const siteName = computed(() => setting.value?.websiteName?.trim() || PROJECT_NAME || '本站')

  const logo = computed(() => toAbsoluteUrl(
    setting.value?.websiteIcon || setting.value?.favicon,
    siteUrl.value
  ))

  const graph = computed(() => {
    const organization: Record<string, any> = {
      '@type': 'Organization',
      '@id': `${siteUrl.value}/#organization`,
      name: siteName.value,
      url: siteUrl.value
    }

    if (logo.value) {
      organization.logo = {
        '@type': 'ImageObject',
        url: logo.value
      }
    }

    const website: Record<string, any> = {
      '@type': 'WebSite',
      '@id': `${siteUrl.value}/#website`,
      name: siteName.value,
      url: siteUrl.value,
      inLanguage: 'zh-CN',
      publisher: {'@id': `${siteUrl.value}/#organization`}
    }

    const description = (setting.value?.description || setting.value?.introduction || '').trim()
    if (description) {
      website.description = description
    }

    return {
      '@context': 'https://schema.org',
      '@graph': [organization, website]
    }
  })

  useHead({
    script: computed(() => [{
      key: 'site-jsonld',
      type: 'application/ld+json',
      innerHTML: serializeJsonLd(graph.value)
    }])
  })
}
