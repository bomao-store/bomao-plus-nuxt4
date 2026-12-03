import type {ComputedRef} from 'vue'
import {normalizeSiteUrl} from '#shared/utils/seo'
import {useSettingStore} from '~/store/useSettingStore'

/**
 * 站点基础地址，优先级：
 * 1. runtimeConfig.public.siteUrl（NUXT_PUBLIC_SITE_URL / VITE_SITE_URL，部署方显式配置）
 * 2. 当前请求的 origin（实际访问域名，避免后台 websiteDomain 配错把 canonical 指到别的站）
 * 3. 后台配置的 websiteDomain
 */
export function useSiteUrl(): ComputedRef<string> {
  const runtimeConfig = useRuntimeConfig()
  const settingStore = useSettingStore()
  const requestURL = useRequestURL()

  return computed(() => {
    const configured = normalizeSiteUrl(runtimeConfig.public.siteUrl as string | undefined)
    if (configured) return configured

    const origin = requestURL.origin
    if (origin && origin !== 'null') return origin

    return normalizeSiteUrl(settingStore.setting?.websiteDomain) || origin
  })
}
