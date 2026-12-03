import request from '~/composables/request';

export interface CarouselItem {
  id?: number;
  title?: string;
  subtitle?: string;
  info?: string;
  image?: string;
  link?: string;
  sortNumber?: number;
  status?: number;
}

/**
 * 查询首页轮播图
 */
export async function listCarousels() {
  const res = await request.get<CarouselItem[]>('/carousel/list', null, {
    server: true
  });
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}
