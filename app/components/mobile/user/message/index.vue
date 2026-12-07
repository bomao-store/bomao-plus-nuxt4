<script setup lang="ts">
import dayjs from "dayjs";
import {useDialog, useMessage} from "naive-ui";
import {
  ApiOutlined,
  AppstoreOutlined,
  BellOutlined,
  CrownOutlined,
  GiftOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
  UserAddOutlined,
  WalletOutlined
} from "@ant-design/icons-vue";
import type {MemberMessage} from "~/api/member/message/model";
import {
  getUnreadMessageCount,
  markAllMessagesRead,
  markMessagesRead,
  pageMemberMessages,
  removeMemberMessage
} from "~/api/member/message";
import {useMemberMessages} from "~/composables/useMemberMessages";

const route = useRoute();
const router = useRouter();
const dialog = useDialog();
const message = useMessage();
const {
  unreadCount,
  messageVersion,
  refreshUnreadCount,
  setUnreadCount,
  clearUnread
} = useMemberMessages();

const pageSize = 10;
const normalizeTab = (value: unknown): 'all' | 'unread' =>
    (Array.isArray(value) ? value[0] : value) === 'unread' ? 'unread' : 'all';

const activeTab = ref<'all' | 'unread'>(normalizeTab(route.query.tab));
const currentPage = ref<number>(1);
const list = ref<MemberMessage[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);
const loadingMore = ref<boolean>(false);
const expandedIds = ref<Set<number>>(new Set());

const {data: initialData} = await useAsyncData(
    `member_messages_mobile_${activeTab.value}`,
    async () => {
      const [pageData, unread] = await Promise.all([
        pageMemberMessages({
          page: 1,
          limit: pageSize,
          ...(activeTab.value === 'unread' ? {isRead: 0} : {})
        }),
        getUnreadMessageCount()
      ]);
      return {pageData, unread};
    },
    {default: () => null}
);

if (initialData.value) {
  list.value = initialData.value.pageData.list ?? [];
  total.value = initialData.value.pageData.count ?? 0;
  setUnreadCount(initialData.value.unread ?? 0);
}

const hasMore = computed(() => list.value.length < total.value);

const typeLabel = (type?: string) => {
  switch (type) {
    case 'order':
      return '订单通知';
    case 'recharge':
      return '充值通知';
    case 'rebate':
      return '返利通知';
    case 'agent':
      return '会员通知';
    case 'register':
      return '注册通知';
    case 'security':
      return '安全通知';
    case 'api':
      return 'API通知';
    case 'product':
      return '商品通知';
    default:
      return '系统通知';
  }
};

const typeIcon = (type?: string) => {
  switch (type) {
    case 'order':
      return ShoppingCartOutlined;
    case 'recharge':
      return WalletOutlined;
    case 'rebate':
      return GiftOutlined;
    case 'agent':
      return CrownOutlined;
    case 'register':
      return UserAddOutlined;
    case 'security':
      return SafetyCertificateOutlined;
    case 'api':
      return ApiOutlined;
    case 'product':
      return AppstoreOutlined;
    default:
      return BellOutlined;
  }
};

const formatTime = (value?: string) =>
    value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '';

const isLongContent = (content?: string) => {
  const text = content ?? '';
  return text.length > 100 || text.split('\n').length > 3;
};

const isExpanded = (id: number) => expandedIds.value.has(id);

const toggleExpanded = (id: number) => {
  const next = new Set(expandedIds.value);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  expandedIds.value = next;
};

const syncQuery = (tab: 'all' | 'unread') => {
  router.replace({
    path: route.path,
    query: tab === 'unread' ? {tab: 'unread'} : {}
  });
};

const loadFirstPage = async (tab: 'all' | 'unread') => {
  loading.value = true;
  try {
    const data = await pageMemberMessages({
      page: 1,
      limit: pageSize,
      ...(tab === 'unread' ? {isRead: 0} : {})
    });
    list.value = data.list ?? [];
    total.value = data.count ?? 0;
    currentPage.value = 1;
  } catch (e: any) {
    message.error(e.message || '消息加载失败');
  } finally {
    loading.value = false;
  }
};

const onTabChange = async (value: string | number | boolean) => {
  const tab: 'all' | 'unread' = value === 'unread' ? 'unread' : 'all';
  activeTab.value = tab;
  syncQuery(tab);
  await loadFirstPage(tab);
};

watch(
    () => route.query.tab,
    async (value) => {
      const tab = normalizeTab(value);
      if (tab === activeTab.value) {
        return;
      }
      activeTab.value = tab;
      await loadFirstPage(tab);
    }
);

// SSE 收到新消息事件后刷新当前列表
watch(messageVersion, async () => {
  await loadFirstPage(activeTab.value);
});

const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) {
    return;
  }
  loadingMore.value = true;
  try {
    const nextPage = currentPage.value + 1;
    const data = await pageMemberMessages({
      page: nextPage,
      limit: pageSize,
      ...(activeTab.value === 'unread' ? {isRead: 0} : {})
    });
    list.value = [...list.value, ...(data.list ?? [])];
    total.value = data.count ?? total.value;
    currentPage.value = nextPage;
  } catch (e: any) {
    message.error(e.message || '消息加载失败');
  } finally {
    loadingMore.value = false;
  }
};

const markRead = async (item: MemberMessage) => {
  if (item.isRead === 1) {
    return;
  }
  try {
    await markMessagesRead([item.id]);
    item.isRead = 1;
    setUnreadCount(Math.max(0, unreadCount.value - 1));
    if (activeTab.value === 'unread') {
      list.value = list.value.filter((row) => row.id !== item.id);
      total.value = Math.max(0, total.value - 1);
      await refreshUnreadCount();
    }
  } catch (e: any) {
    message.error(e.message || '操作失败');
  }
};

const readAll = async () => {
  if (unreadCount.value === 0) {
    return;
  }
  try {
    await markAllMessagesRead();
    clearUnread();
    message.success('全部消息已读');
    await loadFirstPage(activeTab.value);
  } catch (e: any) {
    message.error(e.message || '操作失败');
  }
};

const goLink = async (item: MemberMessage) => {
  if (item.isRead === 0) {
    await markRead(item);
  }
  if (item.link) {
    navigateTo(item.link);
  }
};

const remove = (item: MemberMessage) => {
  dialog.warning({
    title: '删除消息',
    content: '确定要删除这条消息吗？',
    positiveText: '删除',
    negativeText: '取消',
    style: {width: '320px'},
    onPositiveClick: async () => {
      try {
        await removeMemberMessage(item.id);
        message.success('删除成功');
        list.value = list.value.filter((row) => row.id !== item.id);
        total.value = Math.max(0, total.value - 1);
        await refreshUnreadCount();
      } catch (e: any) {
        message.error(e.message || '删除失败');
      }
    }
  });
};
</script>

<template>
  <div class="mobile-message">
    <div class="mobile-message__toolbar">
      <n-radio-group :value="activeTab" size="small" @update:value="onTabChange">
        <n-radio-button value="all">全部</n-radio-button>
        <n-radio-button value="unread">
          未读{{ unreadCount > 0 ? ` (${unreadCount})` : '' }}
        </n-radio-button>
      </n-radio-group>
      <button
          type="button"
          class="read-all"
          :disabled="unreadCount === 0"
          @click="readAll"
      >
        全部已读
      </button>
    </div>

    <n-spin :show="loading">
      <div v-if="list.length > 0" class="mobile-message__list">
        <article
            v-for="item in list"
            :key="item.id"
            class="mobile-message__item"
            :class="[
              { 'is-unread': item.isRead === 0 },
              `type-${item.type || 'system'}`
            ]"
        >
          <div class="mobile-message__icon">
            <span class="mobile-message__icon-glyph" aria-hidden="true">
              <component :is="typeIcon(item.type)"/>
            </span>
            <span v-if="item.isRead === 0" class="mobile-message__dot" role="img" aria-label="未读"/>
          </div>
          <div class="mobile-message__body">
            <div class="mobile-message__head">
              <span class="mobile-message__title">{{ item.title }}</span>
              <span class="mobile-message__type">{{ typeLabel(item.type) }}</span>
            </div>
            <div
                class="mobile-message__content"
                :class="{ 'is-expanded': isExpanded(item.id) }"
            >
              {{ item.content }}
            </div>
            <button
                v-if="isLongContent(item.content)"
                type="button"
                class="mobile-message__expand"
                @click="toggleExpanded(item.id)"
            >
              {{ isExpanded(item.id) ? '收起' : '查看全文' }}
            </button>
            <div class="mobile-message__footer">
              <span class="mobile-message__time">{{ formatTime(item.createTime) }}</span>
              <div class="mobile-message__actions">
                <button
                    v-if="item.isRead === 0"
                    type="button"
                    @click="markRead(item)"
                >
                  标为已读
                </button>
                <button v-if="item.link" type="button" @click="goLink(item)">
                  查看详情
                </button>
                <button type="button" class="danger" @click="remove(item)">
                  删除
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
      <n-empty v-else style="padding: 50px 0" description="暂无消息"/>
      <div v-if="hasMore" class="mobile-message__more">
        <button type="button" :disabled="loadingMore" @click="loadMore">
          {{ loadingMore ? '加载中...' : '加载更多' }}
        </button>
      </div>
    </n-spin>
  </div>
</template>

<style scoped lang="less">
.mobile-message {
  margin: 15px;
  background: var(--bomaos-white);
  border-radius: 8px;
  overflow: hidden;

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 15px;
    border-bottom: 1px solid var(--bomaos-border-color);
  }

  &__list {
    display: flex;
    flex-direction: column;
  }

  &__item {
    display: flex;
    gap: 10px;
    padding: 15px;
    border-bottom: 1px solid var(--bomaos-border-color);

    &:last-child {
      border-bottom: none;
    }

    &.is-unread {
      background: var(--bomaos-background-color);
    }

    /* 不同消息类型使用不同图标底色，方便快速区分 */
    &.type-order .mobile-message__icon {
      color: #18a058;
      background: rgba(24, 160, 88, 0.12);
    }

    &.type-recharge .mobile-message__icon {
      color: #f0a020;
      background: rgba(240, 160, 32, 0.14);
    }

    &.type-rebate .mobile-message__icon {
      color: #d03050;
      background: rgba(208, 48, 80, 0.1);
    }

    &.type-agent .mobile-message__icon {
      color: var(--bomaos-color-primary-text);
      background: var(--bomaos-color-2);
    }

    &.type-register .mobile-message__icon {
      color: #2080f0;
      background: rgba(32, 128, 240, 0.1);
    }

    &.type-security .mobile-message__icon {
      color: #7c4dff;
      background: rgba(124, 77, 255, 0.1);
    }

    &.type-api .mobile-message__icon {
      color: #13a8a8;
      background: rgba(19, 168, 168, 0.1);
    }

    &.type-product .mobile-message__icon {
      color: #eb2f96;
      background: rgba(235, 47, 150, 0.1);
    }

    &.type-system .mobile-message__icon {
      color: #8a8f99;
      background: rgba(138, 143, 153, 0.12);
    }
  }

  &__icon {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    font-size: 17px;
  }

  &__icon-glyph {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__dot {
    position: absolute;
    top: 0;
    right: 0;
    width: 8px;
    height: 8px;
    background: var(--bomaos-color-primary);
    border-radius: 50%;
    box-shadow: 0 0 0 2px var(--bomaos-background-color);
  }

  &__title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    color: var(--bomaos-text-color);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__type {
    flex: none;
    padding: 1px 6px;
    font-size: 11px;
    color: var(--bomaos-color-primary);
    background: var(--bomaos-background-color);
    border-radius: 4px;
  }

  &__content {
    margin-top: 8px;
    color: var(--bomaos-text-color-2);
    font-size: 13px;
    line-height: 1.7;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    overflow: hidden;

    &.is-expanded {
      display: block;
      overflow: visible;
    }
  }

  &__expand {
    padding: 0;
    margin-top: 4px;
    color: var(--bomaos-color-primary);
    font-size: 12px;
    background: none;
    border: none;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 8px;
  }

  &__time {
    color: var(--bomaos-text-color-3);
    font-size: 12px;
  }

  &__actions {
    display: flex;
    gap: 12px;

    button {
      padding: 0;
      color: var(--bomaos-color-primary);
      font-size: 12px;
      background: none;
      border: none;

      &.danger {
        color: #e88080;
      }

      &:disabled {
        opacity: 0.5;
      }
    }
  }

  &__more {
    display: flex;
    justify-content: center;
    padding: 15px 0;

    button {
      padding: 8px 22px;
      color: var(--bomaos-color-primary);
      font-size: 13px;
      background: var(--bomaos-background-color);
      border: none;
      border-radius: 20px;
    }
  }
}

.read-all {
  padding: 0;
  color: var(--bomaos-color-primary);
  font-size: 13px;
  background: none;
  border: none;

  &:disabled {
    color: var(--bomaos-text-color-3);
  }
}

/* 深色模式下提亮分类图标，避免底色过暗 */
html.van-theme-dark .mobile-message__item {
  &.type-order .mobile-message__icon {
    color: #63e2b7;
    background: rgba(99, 226, 183, 0.12);
  }

  &.type-recharge .mobile-message__icon {
    color: #f2c97d;
    background: rgba(242, 201, 125, 0.12);
  }

  &.type-rebate .mobile-message__icon {
    color: #f28b9e;
    background: rgba(242, 139, 158, 0.12);
  }

  &.type-agent .mobile-message__icon {
    color: #8ab4ff;
    background: rgba(138, 180, 255, 0.12);
  }

  &.type-register .mobile-message__icon {
    color: #70c0ff;
    background: rgba(112, 192, 255, 0.12);
  }

  &.type-security .mobile-message__icon {
    color: #b7a6ff;
    background: rgba(183, 166, 255, 0.12);
  }

  &.type-api .mobile-message__icon {
    color: #5cdbd3;
    background: rgba(92, 219, 211, 0.12);
  }

  &.type-product .mobile-message__icon {
    color: #ff85c0;
    background: rgba(255, 133, 192, 0.12);
  }

  &.type-system .mobile-message__icon {
    color: #a9b7c6;
    background: rgba(169, 183, 198, 0.12);
  }
}
</style>
