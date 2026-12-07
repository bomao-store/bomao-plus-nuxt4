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
const normalizePage = (value: unknown): number => {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = parseInt(String(raw ?? '1'), 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
};

const activeTab = ref<'all' | 'unread'>(normalizeTab(route.query.tab));
const currentPage = ref<number>(normalizePage(route.query.page));
const list = ref<MemberMessage[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);
const expandedIds = ref<Set<number>>(new Set());

const requestParams = (page: number, tab: 'all' | 'unread') => ({
  page,
  limit: pageSize,
  ...(tab === 'unread' ? {isRead: 0} : {})
});

const {data: initialData} = await useAsyncData(
    `member_messages_${activeTab.value}_${currentPage.value}`,
    async () => {
      const [pageData, unread] = await Promise.all([
        pageMemberMessages(requestParams(currentPage.value, activeTab.value)),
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

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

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

const typeTag = (type?: string) => {
  switch (type) {
    case 'order':
      return 'success';
    case 'recharge':
      return 'warning';
    case 'rebate':
      return 'error';
    case 'agent':
      return 'info';
    case 'register':
      return 'success';
    case 'security':
      return 'warning';
    case 'api':
      return 'info';
    case 'product':
      return 'success';
    default:
      return 'default';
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
  return text.length > 120 || text.split('\n').length > 3;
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

const loadPage = async (page: number, tab = activeTab.value) => {
  loading.value = true;
  try {
    const data = await pageMemberMessages(requestParams(page, tab));
    list.value = data.list ?? [];
    total.value = data.count ?? 0;
  } catch (e: any) {
    message.error(e.message || '消息加载失败');
  } finally {
    loading.value = false;
  }
};

const syncQuery = (page: number, tab: 'all' | 'unread') => {
  const query: Record<string, string> = {};
  if (tab === 'unread') {
    query.tab = 'unread';
  }
  if (page > 1) {
    query.page = String(page);
  }
  router.replace({path: route.path, query});
};

const onTabChange = async (value: string | number | boolean) => {
  const tab: 'all' | 'unread' = value === 'unread' ? 'unread' : 'all';
  activeTab.value = tab;
  currentPage.value = 1;
  syncQuery(1, tab);
  await loadPage(1, tab);
};

const onPageChange = async (page: number) => {
  currentPage.value = page;
  syncQuery(page, activeTab.value);
  await loadPage(page, activeTab.value);
  window.scrollTo({top: 0, behavior: 'smooth'});
};

// 浏览器前进/后退时同步标签页和页码
watch(
    () => route.query,
    async (query) => {
      const tab = normalizeTab(query.tab);
      const page = normalizePage(query.page);
      if (tab === activeTab.value && page === currentPage.value) {
        return;
      }
      activeTab.value = tab;
      currentPage.value = page;
      await loadPage(page, tab);
    }
);

// SSE 收到新消息事件后刷新当前列表
watch(messageVersion, async () => {
  await loadPage(currentPage.value, activeTab.value);
});

const markRead = async (item: MemberMessage) => {
  if (item.isRead === 1) {
    return;
  }
  try {
    await markMessagesRead([item.id]);
    item.isRead = 1;
    setUnreadCount(Math.max(0, unreadCount.value - 1));
    if (activeTab.value === 'unread') {
      await loadPage(currentPage.value, 'unread');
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
    await loadPage(currentPage.value, activeTab.value);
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
    style: {width: '360px'},
    onPositiveClick: async () => {
      try {
        await removeMemberMessage(item.id);
        message.success('删除成功');
        await loadPage(currentPage.value, activeTab.value);
        await refreshUnreadCount();
        if (list.value.length === 0 && currentPage.value > 1) {
          await onPageChange(currentPage.value - 1);
        }
      } catch (e: any) {
        message.error(e.message || '删除失败');
      }
    }
  });
};
</script>

<template>
  <n-card :bordered="false" :header-style="{ padding: '0' }" :content-style="{padding: '0'}">
    <template #header>
      <div class="message-toolbar">
        <n-radio-group :value="activeTab" @update:value="onTabChange">
          <n-radio-button value="all">全部消息</n-radio-button>
          <n-radio-button value="unread">
            未读消息{{ unreadCount > 0 ? ` (${unreadCount})` : '' }}
          </n-radio-button>
        </n-radio-group>
        <n-button
            quaternary
            type="primary"
            :disabled="unreadCount === 0"
            @click="readAll"
        >
          全部已读
        </n-button>
      </div>
    </template>


    <n-spin :show="loading">
      <div v-if="list.length > 0" class="message-list">
        <article
            v-for="item in list"
            :key="item.id"
            class="message-item"
            :class="[
              { 'is-unread': item.isRead === 0 },
              `type-${item.type || 'system'}`
            ]"
        >
          <div class="message-icon">
            <span class="message-icon__glyph" aria-hidden="true">
              <component :is="typeIcon(item.type)"/>
            </span>
            <span v-if="item.isRead === 0" class="message-dot" role="img" aria-label="未读"/>
          </div>
          <div class="message-body">
            <div class="message-head">
              <span class="message-title">{{ item.title }}</span>
              <n-tag size="small" :type="typeTag(item.type)" :bordered="false">
                {{ typeLabel(item.type) }}
              </n-tag>
              <span class="message-time">{{ formatTime(item.createTime) }}</span>
            </div>
            <div
                class="message-content"
                :class="{ 'is-expanded': isExpanded(item.id) }"
            >
              {{ item.content }}
            </div>
            <button
                v-if="isLongContent(item.content)"
                type="button"
                class="message-expand"
                @click="toggleExpanded(item.id)"
            >
              {{ isExpanded(item.id) ? '收起' : '查看全文' }}
            </button>
            <div class="message-actions">
              <n-button
                  v-if="item.isRead === 0"
                  text
                  type="primary"
                  size="small"
                  @click="markRead(item)"
              >
                标为已读
              </n-button>
              <n-button
                  v-if="item.link"
                  text
                  type="primary"
                  size="small"
                  @click="goLink(item)"
              >
                查看详情
              </n-button>
              <n-button text type="error" size="small" @click="remove(item)">
                删除
              </n-button>
            </div>
          </div>
        </article>
      </div>
      <n-empty v-else style="padding: 60px 0" description="暂无消息"/>
    </n-spin>

    <div v-if="total > pageSize" class="message-pagination">
      <n-pagination
          :page="currentPage"
          :page-count="pageCount"
          :page-slot="7"
          @update:page="onPageChange"
      />
    </div>
  </n-card>
</template>

<style scoped lang="less">
.message-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 15px 20px;
  border-bottom: var(--bomaos-border-color);
}

.message-list {
  display: flex;
  flex-direction: column;
}

.message-item {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 18px 20px;
  border-bottom: var(--bomaos-border-color);

  &:last-child {
    border-bottom: none;
  }

  &.is-unread {
    background: var(--bomaos-background-color);
  }
}

.message-icon {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  font-size: 20px;

  &__glyph {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

/* 不同消息类型使用不同图标底色，方便快速区分 */
.message-item {
  &.type-order .message-icon {
    color: #18a058;
    background: rgba(24, 160, 88, 0.12);
  }

  &.type-recharge .message-icon {
    color: #f0a020;
    background: rgba(240, 160, 32, 0.14);
  }

  &.type-rebate .message-icon {
    color: #d03050;
    background: rgba(208, 48, 80, 0.1);
  }

  &.type-agent .message-icon {
    color: var(--bomaos-color-primary-text);
    background: var(--bomaos-color-2);
  }

  &.type-register .message-icon {
    color: #2080f0;
    background: rgba(32, 128, 240, 0.1);
  }

  &.type-security .message-icon {
    color: #7c4dff;
    background: rgba(124, 77, 255, 0.1);
  }

  &.type-api .message-icon {
    color: #13a8a8;
    background: rgba(19, 168, 168, 0.1);
  }

  &.type-product .message-icon {
    color: #eb2f96;
    background: rgba(235, 47, 150, 0.1);
  }

  &.type-system .message-icon {
    color: #8a8f99;
    background: rgba(138, 143, 153, 0.12);
  }
}

.message-dot {
  position: absolute;
  top: 0;
  right: 0;
  width: 9px;
  height: 9px;
  background: var(--bomaos-color-primary);
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--bomaos-background-color);
}

.message-body {
  min-width: 0;
  flex: 1;
}

.message-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.message-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bomaos-text-color);
}

.message-time {
  margin-left: auto;
  font-size: 13px;
  color: var(--bomaos-text-color-3);
}

.message-content {
  margin-top: 10px;
  color: var(--bomaos-text-color-2);
  font-size: 14px;
  line-height: 1.8;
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

.message-expand {
  padding: 0;
  margin-top: 6px;
  color: var(--bomaos-color-primary);
  font-size: 13px;
  background: none;
  border: none;
  cursor: pointer;
}

.message-actions {
  display: flex;
  gap: 15px;
  margin-top: 10px;
}

.message-pagination {
  display: flex;
  justify-content: center;
  padding: 20px 0 0;
}

/* 深色模式下提亮分类图标，避免底色过暗 */
html.van-theme-dark .message-item {
  &.type-order .message-icon {
    color: #63e2b7;
    background: rgba(99, 226, 183, 0.12);
  }

  &.type-recharge .message-icon {
    color: #f2c97d;
    background: rgba(242, 201, 125, 0.12);
  }

  &.type-rebate .message-icon {
    color: #f28b9e;
    background: rgba(242, 139, 158, 0.12);
  }

  &.type-agent .message-icon {
    color: #8ab4ff;
    background: rgba(138, 180, 255, 0.12);
  }

  &.type-register .message-icon {
    color: #70c0ff;
    background: rgba(112, 192, 255, 0.12);
  }

  &.type-security .message-icon {
    color: #b7a6ff;
    background: rgba(183, 166, 255, 0.12);
  }

  &.type-api .message-icon {
    color: #5cdbd3;
    background: rgba(92, 219, 211, 0.12);
  }

  &.type-product .message-icon {
    color: #ff85c0;
    background: rgba(255, 133, 192, 0.12);
  }

  &.type-system .message-icon {
    color: #a9b7c6;
    background: rgba(169, 183, 198, 0.12);
  }
}
</style>
