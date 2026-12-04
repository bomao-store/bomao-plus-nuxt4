// https://nuxt.com/docs/api/configuration/nuxt-config
import { NaiveUiResolver } from "unplugin-vue-components/resolvers";
import Components from 'unplugin-vue-components/vite'
import AutoImport from 'unplugin-auto-import/vite'

export default defineNuxtConfig({
  devtools: { enabled: false },

  modules: [
    '@ant-design-vue/nuxt',
    '@vant/nuxt',
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
    'dayjs-nuxt',
    '@nuxtjs/sitemap'
  ],

  app: {
    pageTransition: {name: 'fade-slide-y', mode: 'out-in'},
    head: {
      viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
      charset: 'utf-8',
      htmlAttrs: {
        lang: 'zh-CN'
      }
    }
  },

  runtimeConfig: {
    // 主动收录（IndexNow）密钥，配置后才会启用 key 文件与提交接口
    // 可用 NUXT_INDEXNOW_KEY / NUXT_INDEXNOW_SECRET 在运行时覆盖
    indexnowKey: process.env.NUXT_INDEXNOW_KEY || '',
    indexnowSecret: process.env.NUXT_INDEXNOW_SECRET || '',
    // SSR / 服务端请求后端 API 的地址，可指向内网。
    // 构建后可用 NUXT_API_BASE_URL 在运行时覆盖，无需重新构建。
    apiBaseUrl: process.env.NUXT_API_BASE_URL || process.env.VITE_API_URL || '',
    // Public keys that are exposed to the client
    public: {
      // 浏览器请求后端 API 的地址，构建后可用
      // NUXT_PUBLIC_API_BASE_LOCAL_URL 在运行时覆盖。
      apiBaseLocalUrl:
        process.env.NUXT_PUBLIC_API_BASE_LOCAL_URL ||
        process.env.VITE_API_LOCAL_URL ||
        '',
      // 站点规范地址，可用 NUXT_PUBLIC_SITE_URL 在运行时覆盖
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || ''
    },
  },

  // 供 @nuxtjs/sitemap / site-config 使用，保证 sitemap 里的静态页面也使用规范域名
  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || ''
  },

  sitemap: {
    // automatically chunk into multiple sitemaps
    sources: ['/api/__sitemap__/urls'],
    // 用户中心/登录注册/找回密码不参与收录
    exclude: ['/login', '/register', '/forgot-password', '/user', '/user/**'],
  },

  // @ts-ignore
  // 打包配置
  nitro: {
    minify: true,
    sourceMap: false
  },

  routeRules: {
    // Redirects legacy urls
    '/user': { redirect: '/user/orders' }
  },

  antd:{
    // Options
    extractStyle: true
  },

  vant: {
    lazyload: true,
    /*
     * Nuxt 4.7 起，组件会被编译成静态 import（vant/es/image/Image.mjs），
     * @vant/nuxt 1.0.7 的按需样式注入只识别 resolveComponent("van-image")，
     * 导致 van-image 等组件的 CSS 不再被引入。改为统一引入完整样式。
     */
    importStyle: false
  },

  dayjs: {
    locales: ['zh-cn'],
    defaultLocale: 'zh-cn',
    plugins: [
      'relativeTime' // 需要的插件
    ]
  },

  build: {
    transpile:
        process.env.NODE_ENV === 'production'
            ? [
              'naive-ui',
              'vueuc',
              '@css-render/vue3-ssr',
              '@juggle/resize-observer'
            ]
            : ['@juggle/resize-observer']
  },

  css: [
    // 放在 _global.less 之前，保证项目内的 Vant 深色/尺寸覆盖优先级更高
    '~/assets/vant.css',
    '~/assets/_global.less'
  ],

  vite: {
    optimizeDeps: {
      include:
          process.env.NODE_ENV === 'development'
              ? [
                  'naive-ui',
                  'vueuc',
                  // 文章详情页按需动态引入，提前预构建避免运行时触发
                  // 依赖重优化后旧的 ?v= 地址失效（Failed to fetch dynamically imported module）
                  'xgplayer',
                  'xgplayer-mp4'
                ]
              : []
    },
    plugins: [
      AutoImport({
        imports: [
          'vue',
          {
            'naive-ui': [
              'useDialog',
              'useMessage',
              'useNotification',
              'useLoadingBar'
            ]
          }
        ]
      }),
      Components({
        resolvers: [NaiveUiResolver()]
      })
    ],
  },

  compatibilityDate: '2024-12-02'
})