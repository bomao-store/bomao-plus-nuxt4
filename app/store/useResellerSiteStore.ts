import { defineStore } from 'pinia';
import type { ResellerSiteInfo } from '~/api/reseller/model';
import { fetchResellerSiteInfo } from '~/api/reseller';

export interface ResellerSiteState {
  site: ResellerSiteInfo | null;
  loaded: boolean;
}

// Deduplicate in-flight requests per store instance. A module-level promise
// would leak one host's branding into another request during SSR.
const loadingPromises = new WeakMap<object, Promise<ResellerSiteInfo | null>>();

/**
 * 当前域名对应的分销白标站点信息。
 * 主站与未知域名返回 resolved=false，不影响原有站点。
 */
export const useResellerSiteStore = defineStore('resellerSite', {
  state: (): ResellerSiteState => ({
    site: null,
    loaded: false
  }),
  getters: {
    isReseller(state): boolean {
      return !!(state.site?.resolved && state.site?.available !== false);
    },
    isUnavailable(state): boolean {
      return !!(state.site?.resolved && state.site?.available === false);
    },
    themeColor(state): string {
      return state.site?.themeColor || '';
    },
    navLinks(state): { label: string; url: string }[] {
      return parseLinks(state.site?.navConfig);
    },
    footerLinks(state): { label: string; url: string }[] {
      return parseLinks(state.site?.footerLinks);
    }
  },
  actions: {
    async fetchSiteInfo(force = false) {
      if (this.loaded && !force) {
        return this.site;
      }
      const pending = loadingPromises.get(this);
      if (pending) {
        return pending;
      }
      const promise = fetchResellerSiteInfo()
        .then((data) => {
          this.site = data;
          this.loaded = true;
          return data;
        })
        .catch(() => {
          // 失败时不标记 loaded，允许后续请求/用户重试
          this.site = null;
          this.loaded = false;
          return null;
        })
        .finally(() => {
          loadingPromises.delete(this);
        });
      loadingPromises.set(this, promise);
      return promise;
    }
  }
});

function parseLinks(raw?: string): { label: string; url: string }[] {
  if (!raw) {
    return [];
  }
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .filter((item) => item && item.label && item.url)
      .map((item) => ({
        label: String(item.label),
        url: String(item.url)
      }));
  } catch (e) {
    return [];
  }
}
