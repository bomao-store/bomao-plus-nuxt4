/**
 * 登录用户 store
 */
import {defineStore} from 'pinia';
import type {Member} from "@/api/member/member/model";
import {getMemberInfo} from "@/api/member/member";

export interface MemberState {
  info: Member | null;
}

// Deduplicate in-flight requests per store instance. A module-level promise
// would leak one user's info into another request during SSR.
const memberPromises = new WeakMap<object, Promise<Member | null>>();

export const useMemberStore = defineStore('member', {
  state: (): MemberState => ({
    // 当前登录用户的信息
    info: null
  }),
  actions: {
    /**
     * 请求用户信息、权限。
     * 失败时返回 null 而不抛错：调用方多为 setup 阶段的即发即弃请求，
     * 抛错会产生未捕获异常。仅在登录态失效（401）时清空用户信息。
     */
    async fetchMemberInfo(): Promise<Member | null> {
      const pending = memberPromises.get(this);
      if (pending) {
        return pending;
      }
      const promise = getMemberInfo()
        .then((result) => {
          this.info = result;
          return result;
        })
        .catch((error: any) => {
          if (error?.code === 401) {
            this.removeInfo();
          }
          // 网络/服务端异常时保留已有信息，避免界面突然变成未登录
          return null;
        })
        .finally(() => {
          memberPromises.delete(this);
        });
      memberPromises.set(this, promise);
      return promise;
    },
    removeInfo() {
      this.info = null;
    }
  },
  persist: {
    storage: piniaPluginPersistedstate.cookies({
      maxAge: 60 * 60 * 24 * 30,
      sameSite: 'strict',
    }),
  },
});
