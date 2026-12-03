/**
 * 登录用户 store
 */
import {defineStore} from 'pinia';
import type {StoreSetting} from "~/api/settings/store-setting/model";
import type {ResellerSiteInfo} from "~/api/reseller/model";
import {getStoreSetting} from "~/api/settings/store-setting";

export interface SettingState {
  setting: StoreSetting | null;
  isDialog: boolean;
}

// Deduplicate in-flight requests per store instance. A module-level promise
// would leak data between concurrent SSR requests.
const settingPromises = new WeakMap<object, Promise<StoreSetting | null>>();

export const useSettingStore = defineStore('setting', {
  state: (): SettingState => ({
    // 当前登录用户的信息
    setting: null,
    isDialog: false
  }),
  getters: {
    settingInfo(state) {
      return state.setting;
    },
  },
  actions: {
    /**
     * 请求站点设置。
     * 改为直接请求而非 useAsyncData，便于 Nuxt 插件初始化分销白标品牌。
     */
    async fetchSettingInfo(force = false) {
      if (this.setting && !force) {
        return this.setting;
      }
      const pending = settingPromises.get(this);
      if (pending) {
        return pending;
      }
      const promise = getStoreSetting()
        .then((data) => {
          this.setting = data;
          return data;
        })
        .catch(() => {
          return null;
        })
        .finally(() => {
          settingPromises.delete(this);
        });
      settingPromises.set(this, promise);
      return promise;
    },
    /**
     * 将分销站白标配置合并到主站设置。只覆盖分销商显式配置的字段，
     * 未配置字段继续沿用主站设置。
     */
    applyResellerSite(site?: ResellerSiteInfo | null) {
      if (!site?.resolved || site.available === false) {
        return;
      }
      const setting = this.setting;
      if (!setting) {
        return;
      }
      if (site.siteName) {
        setting.websiteName = site.siteName;
      }
      if (site.logo) {
        setting.websiteIcon = site.logo;
      }
      if (site.favicon) {
        setting.favicon = site.favicon;
      }
      if (site.seoDescription) {
        setting.description = site.seoDescription;
      }
      if (site.seoKeywords) {
        setting.keywords = site.seoKeywords;
      }
      if (site.introduction) {
        setting.introduction = site.introduction;
      }
      if (site.supportConfig) {
        setting.customerServiceConfig = site.supportConfig;
      }
      if (site.workTimeConfig) {
        setting.workTimeConfig = site.workTimeConfig;
      }
      if (site.storeServiceConfig) {
        setting.storeServiceConfig = site.storeServiceConfig;
      }
      // Platform-wide announcements do not belong to a white-label store.
      setting.urgentMessage = site.urgentMessage || '';
      setting.isDialogMessage =
        site.announcementEnabled === 1 ? 1 : 0;
      setting.dialogMessage =
        site.announcementEnabled === 1
          ? [site.announcementTitle, site.announcementContent]
              .filter(Boolean)
              .join('\n')
          : '';
      // The platform's Crisp workspace must not appear on a white-label site.
      setting.enableCrisp = 0;
    },
    /**
     * 更新弹窗状态
     */
    setDialog(value: boolean) {
      this.isDialog = value;
    },
  }
});
