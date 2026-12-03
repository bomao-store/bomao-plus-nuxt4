import { computed } from 'vue'
import { useSettingStore } from '~/store/useSettingStore'

/**
 * 商店设置里的全局功能开关。
 * 字段缺失时按开启处理，兼容升级前的旧设置数据。
 */
export function featureEnabled(value?: number | null): boolean {
  return value === undefined || value === null || Number(value) !== 0
}

export function useFeatureSettings() {
  const settingStore = useSettingStore()
  const setting = computed(() => settingStore.setting)

  const features = computed(() => ({
    reseller: featureEnabled(setting.value?.enableReseller),
    apiIntegration: featureEnabled(setting.value?.enableApiIntegration),
    member: featureEnabled(setting.value?.enableMember),
    inviteRebate: featureEnabled(setting.value?.enableInviteRebate),
    cardExchange: featureEnabled(setting.value?.enableCardExchange)
  }))

  return { setting, features }
}
