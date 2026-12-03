import type { Account } from './model'

export async function getShareAccount(): Promise<Account[]> {
  try {
    // 调用服务端API端点
    const { data } = await useFetch<Account[]>('/api/share/get-accounts')
    return data.value || []
  } catch (error) {
    console.error('获取共享账号失败:', error)
    return []
  }
} 