import { useSettingStore } from '~/store/useSettingStore'
import { featureEnabled } from '~/composables/useFeatureSettings'

type FeatureKey = 'enableReseller' | 'enableApiIntegration' | 'enableMember' | 'enableInviteRebate'

const featureByPath: Array<{ prefix: string; feature: FeatureKey }> = [
  { prefix: '/user/reseller', feature: 'enableReseller' },
  { prefix: '/user/api', feature: 'enableApiIntegration' },
  { prefix: '/user/join-agent', feature: 'enableMember' },
  { prefix: '/user/spread', feature: 'enableInviteRebate' }
]

/**
 * 全局功能关闭后，直接访问前台功能页时回到订单页。
 * 后台管理接口不经过该中间件。
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const matched = featureByPath.find(
    (item) => to.path === item.prefix || to.path.startsWith(`${item.prefix}/`)
  )
  if (!matched) {
    return
  }

  const settingStore = useSettingStore()
  const setting = settingStore.setting ?? await settingStore.fetchSettingInfo()
  if (!setting) {
    return
  }
  if (featureEnabled(setting[matched.feature])) {
    return
  }
  return navigateTo('/user/orders')
})
