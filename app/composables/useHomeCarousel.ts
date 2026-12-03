import type { CarouselItem } from '~/api/carousel';
import { listCarousels } from '~/api/carousel';
import { useResellerSiteStore } from '~/store/useResellerSiteStore';

// 接口异常时保留原有轮播内容（分销白标站不能展示，避免泄露平台品牌）
export const HOME_CAROUSEL_FALLBACK: CarouselItem[] = [
  {
    title: 'Facebook 营销老号',
    info: '营销号,随机IP,好友随机,真实账户',
    subtitle: '近期热销产品',
    link: '/product/DtmY8lk6VCt0h4Tj',
    image: 'https://pic.buykjzh.vip/image/2a1b918d3246a7d24c203b2de209dea7.svg'
  },
  {
    title: 'Facebook解限号',
    info: '已解除广告限制✅,通过邮箱验证',
    subtitle: '限时促销活动',
    link: '/product/enixDgexJG8gJmQ1',
    image: 'https://pic.buykjzh.vip/image/9eb147986fbe72bc5c85a4dbac6c0adb.png'
  },
  {
    title: 'Twitter | X账号',
    info: 'Twitter老号/2023年注册/无资料/随机IP注册',
    subtitle: '全球热门服务',
    link: '/product/3LuRvziBvrdHnzxh',
    image: 'https://pic.buykjzh.vip/image/2b5ce04e1166097993d227e5a1b01fdc.svg'
  }
];

/**
 * 首页顶部轮播数据。桌面端和移动端共用同一份接口与兜底逻辑。
 * 客户端切换路由时使用 lazy 获取，先渲染兜底内容，接口返回后再替换，
 * 避免从其他页面切回首页时被轮播接口阻塞。
 */
export function useHomeCarousel() {
  const resellerStore = useResellerSiteStore();

  const { data } = useAsyncData('home-carousel', async () => {
    try {
      return await listCarousels();
    } catch {
      return HOME_CAROUSEL_FALLBACK;
    }
  }, { lazy: import.meta.client });

  const items = computed<CarouselItem[]>(() => {
    const list = data.value ?? [];
    if (list.length) {
      return list;
    }
    return resellerStore.isReseller ? [] : HOME_CAROUSEL_FALLBACK;
  });

  return { items };
}
