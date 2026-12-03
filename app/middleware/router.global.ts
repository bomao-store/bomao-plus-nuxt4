import {BLACK_LIST} from "~/config/setting";
import {useMemberStore} from "~/store/useMemberStore";

export default defineNuxtRouteMiddleware((to) => {
    // Capture referral attribution on every landing page, not just the home
    // and product pages.
    const sid = to.query.sid;
    if (typeof sid === 'string' && sid.trim()) {
        useCookie('sid', {maxAge: 60 * 60 * 24 * 7}).value = sid.trim();
    }
    const nuxtApp = useNuxtApp();
    const { $isMobile } = nuxtApp;
    const token = useCookie('token');
    if (!token.value) {
        // 未登录跳转登录界面（前缀匹配，覆盖 /user/xxx 全部子路由）
        const needAuth = BLACK_LIST.some(
            (path) => to.path === path || to.path.startsWith(`${path}/`)
        );
        if (needAuth) {
            if (process.client) {
                if ($isMobile()) {
                    showNotify({ type: 'warning', message: '您还未登录，请登录后再试。' });
                } else {
                    message.warning('您还未登录，请登录后再试。')
                }
            }
            // 服务端与客户端都重定向到登录页，并带上完整来源路径
            return navigateTo({
                path: '/login',
                query: { from: to.fullPath }
            });
        }
        return;
    }
    const memberStore = useMemberStore();
    // 水合期间不要发起用户信息请求：过期的 token 会在水合过程中触发
    // 退出/跳转登录，导致 Vue 水合节点错位。服务端已经请求过一次，
    // 有效的用户信息会随 payload 一起水合。
    const hydrating = process.client && nuxtApp.isHydrating;
    if (!memberStore.info && !hydrating) {
        memberStore.fetchMemberInfo().catch(() => {
            // 未登录/登录过期由请求层统一处理
        });
    }
})