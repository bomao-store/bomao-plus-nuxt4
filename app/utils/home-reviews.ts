import { parseJsonArray } from '~/utils/safe-json';

export interface HomeReview {
  id: number;
  avatar: string;
  username: string;
  rating: number;
  comment: string;
  date: string;
}

type HomeReviewConfigItem = Partial<Omit<HomeReview, 'id'>> & {
  id?: number;
};

const normalizeRating = (value: unknown) => {
  const rating = Number(value);
  if (!Number.isFinite(rating)) {
    return 5;
  }
  return Math.min(5, Math.max(0, Math.round(rating)));
};

/** 解析后台配置的首页评价 JSON */
export function parseHomeReviews(value?: string | null): HomeReview[] {
  return parseJsonArray<HomeReviewConfigItem>(value)
    .map((item, index) => ({
      id: index + 1,
      avatar: String(item.avatar ?? '').trim(),
      username: String(item.username ?? '').trim(),
      rating: normalizeRating(item.rating),
      comment: String(item.comment ?? '').trim(),
      date: String(item.date ?? '').trim()
    }))
    .filter((item) => item.username || item.comment);
}

/**
 * 优先使用后台配置的评价；未配置时继续使用内置默认评价，
 * 保证已有站点升级后的展示不变。
 */
export function resolveHomeReviews(value?: string | null): HomeReview[] {
  const configured = parseHomeReviews(value);
  return configured.length ? configured : HOME_REVIEWS;
}

// 首页客户评价（桌面端轮播与移动端评价区共用）
export const HOME_REVIEWS: HomeReview[] = [
  {
    id: 1,
    avatar: '/assets/images/avatars/avatar1.jpeg',
    username: '未末',
    rating: 5,
    comment: '购买的礼品卡很快就到账了，客服也很热情，下次还会再来购买！价格比其他平台便宜，强烈推荐给需要的朋友。',
    date: '2023-10-15'
  },
  {
    id: 2,
    avatar: '/assets/images/avatars/avatar2.jpg',
    username: '橘凉',
    rating: 4,
    comment: '第二次在这个平台购买了，服务一如既往的好，不过这次到账稍微慢了一点，但总体还是很满意的。',
    date: '2023-11-02'
  },
  {
    id: 3,
    avatar: '/assets/images/avatars/avatar3.jpeg',
    username: '残訫',
    rating: 5,
    comment: '非常方便的购物体验，价格实惠，客服响应速度快，有问题立刻就解决了。以后的数字产品就认准这家了！',
    date: '2023-11-20'
  },
  {
    id: 4,
    avatar: '/assets/images/avatars/avatar4.jpeg',
    username: '心比薄荷凉',
    rating: 5,
    comment: '朋友推荐的这个平台，试着买了一张礼品卡，出乎意料的顺利，几分钟就搞定了，体验非常棒！',
    date: '2023-12-05'
  },
  {
    id: 5,
    avatar: '/assets/images/avatars/avatar5.jpg',
    username: '笑尽沧桑',
    rating: 4,
    comment: '总体来说不错，产品种类很多，就是希望能再多一些优惠活动。客服很耐心地解答了我所有的问题。',
    date: '2023-12-18'
  },
  {
    id: 6,
    avatar: '/assets/images/avatars/avatar6.jpg',
    username: '雨落心安',
    rating: 5,
    comment: '服务态度非常好，网站界面也很清晰，购买流程简单明了。最重要的是正品保障，值得信赖！',
    date: '2024-01-03'
  }
];
