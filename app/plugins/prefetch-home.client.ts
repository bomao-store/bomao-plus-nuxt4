/**
 * 空闲时预加载当前设备对应的首页组件。
 * 首页组件及其轮播、详情区块的 chunk 较大，提前加载后从其他页面切回首页
 * 不再需要等待组件下载；接口数据仍由首页自身的 lazy 请求处理。
 */
export default defineNuxtPlugin(() => {
  const nuxtApp = useNuxtApp();
  const route = useRoute();

  const prefetchHome = () => {
    if (route.path === '/') {
      return;
    }

    // 弱网和节省流量模式不预加载
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '')) {
      return;
    }

    // 首页路由和页面组件一起预加载，避免切回首页时再请求路由 chunk
    void preloadRouteComponents('/');

    // 设备插件可能在本插件之后注册，延迟到 idle 时再读取 $isMobile
    if (nuxtApp.$isMobile?.()) {
      void import('~/components/mobile/home/index.vue');
    } else {
      void import('~/components/desktop/home/index.vue');
    }
  };

  onNuxtReady(() => {
    requestIdleCallback(() => prefetchHome(), { timeout: 4000 });
  });
});
