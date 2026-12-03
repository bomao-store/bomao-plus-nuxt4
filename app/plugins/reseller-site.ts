import { defineNuxtPlugin } from '#app';
import { useResellerSiteStore } from '~/store/useResellerSiteStore';
import { useSettingStore } from '~/store/useSettingStore';

/**
 * 在应用渲染前解析当前域名的分销站点，并把白标品牌合并到站点设置。
 * 主站和未知域名不做任何覆盖。
 */
export default defineNuxtPlugin(async () => {
  const settingStore = useSettingStore();
  await settingStore.fetchSettingInfo();
  if (Number(settingStore.setting?.enableReseller ?? 1) === 0) {
    return;
  }
  const resellerStore = useResellerSiteStore();
  const site = await resellerStore.fetchSiteInfo();
  if (!site?.resolved || site.available === false) {
    return;
  }
  settingStore.applyResellerSite(site);
});
