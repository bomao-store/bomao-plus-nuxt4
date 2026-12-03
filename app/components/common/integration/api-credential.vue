<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useDialog, useMessage } from 'naive-ui';
import { API_BASE_URL } from '~/config/setting';
import {
  applyApiCredential,
  getMyApiCredential,
  regenerateApiCredential,
  updateMyApiCredentialStatus
} from '~/api/integration';
import type {
  ApiCredential,
  MyCredentialResult
} from '~/api/integration/model';
import apiDocMarkdown from './api-doc.md?raw';

const message = useMessage();
const dialog = useDialog();

const submitting = ref(false);
const revealedSecret = ref('');
const secretVisible = ref(false);
const token = useCookie('token');
// useAsyncData 的 handler 会吞掉异常并返回 null，需要单独记录失败状态，
// 否则接口异常会被误判为“还没有凭证”并显示申请按钮。
const loadFailed = useState<boolean>('integration-api-credential-failed', () => false);

// 凭证数据在 SSR 阶段一并取回，保证首屏 HTML 就是真实状态
const {
  data,
  pending: loading,
  refresh
} = await useAsyncData(
  'integration-api-credential',
  async (): Promise<MyCredentialResult | null> => {
    // 未登录时不请求，避免服务端触发登录过期弹窗；交给客户端补拉
    if (process.server && !token.value) {
      return null;
    }
    try {
      const result = await getMyApiCredential();
      loadFailed.value = false;
      return result;
    } catch (error: any) {
      loadFailed.value = true;
      if (process.client) {
        message.error(error?.message || 'API 凭证加载失败');
      }
      return null;
    }
  },
  { default: () => null }
);

const reload = async () => {
  loadFailed.value = false;
  await refresh();
};

const credential = computed<ApiCredential | null>(
  () => data.value?.credential || null
);
const status = computed(() => credential.value?.status || '');
const isApproved = computed(() => status.value === 'approved');
const isPending = computed(() => status.value === 'pending_review');
const isRejected = computed(() => status.value === 'rejected');
const isEnabled = computed(() => credential.value?.isActive === 1);

const statusMeta = computed(() => {
  switch (status.value) {
    case 'approved':
      return { label: '已开通', type: 'success' as const };
    case 'pending_review':
      return { label: '待审核', type: 'warning' as const };
    case 'rejected':
      return { label: '已拒绝', type: 'error' as const };
    default:
      return { label: '未开通', type: 'default' as const };
  }
});

const apiOrigin = computed(() => {
  // VITE_API_URL points at the web API base (usually origin + "/api"), while
  // the open API lives at origin + "/api/v1/upstream/*". Display the origin.
  const raw =
    API_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  if (!raw) {
    return '';
  }
  try {
    return new URL(raw).origin;
  } catch {
    return String(raw).replace(/\/+$/, '');
  }
});

const createdAt = computed(() =>
  credential.value?.createTime
    ? String(credential.value.createTime).replace('T', ' ').slice(0, 19)
    : '-'
);

const apply = async () => {
  if (submitting.value) {
    return;
  }
  submitting.value = true;
  try {
    const result = await applyApiCredential();
    data.value = {
      opened: true,
      canApply: false,
      credential: result.credential
    };
    showSecret(result.apiSecret);
    message.success(
      result.credential?.status === 'pending_review'
        ? '申请已提交，请等待平台审核'
        : '申请已提交'
    );
  } catch (error: any) {
    message.error(error?.message || '申请失败');
  } finally {
    submitting.value = false;
  }
};

const regenerate = () => {
  dialog.warning({
    title: '重置 API 凭证',
    content:
      '重置后旧的 API Key 和 Secret 会立即失效，新凭证需要重新审核。确定继续？',
    positiveText: '确定重置',
    negativeText: '取消',
    onPositiveClick: async () => {
      submitting.value = true;
      try {
        const result = await regenerateApiCredential();
        data.value = {
          opened: true,
          canApply: false,
          credential: result.credential
        };
        showSecret(result.apiSecret);
        message.success('凭证已重置，等待重新审核');
      } catch (error: any) {
        message.error(error?.message || '重置失败');
      } finally {
        submitting.value = false;
      }
    }
  });
};

const toggleEnabled = async (value: boolean) => {
  try {
    const result = await updateMyApiCredentialStatus(value);
    if (credential.value) {
      credential.value.isActive = value ? 1 : 0;
    }
    message.success(result || '操作成功');
  } catch (error: any) {
    message.error(error?.message || '操作失败');
    refresh();
  }
};

const showSecret = (secret: string) => {
  revealedSecret.value = secret;
  secretVisible.value = true;
};

const copy = async (value?: string) => {
  if (!value) {
    return;
  }
  if (!navigator.clipboard) {
    message.warning('当前浏览器不支持复制，请手动选择文本复制');
    return;
  }
  try {
    await navigator.clipboard.writeText(value);
    message.success('已复制');
  } catch {
    message.error('复制失败');
  }
};

// 服务端未取到数据（未登录、接口异常）时，回到客户端再补一次
onMounted(() => {
  if (!data.value) {
    refresh();
  }
});
</script>

<template>
  <div>
    <n-spin :show="loading">
      <n-alert
        v-if="revealedSecret && secretVisible"
        type="warning"
        closable
        :bordered="false"
        style="margin-bottom: 16px"
        @close="secretVisible = false"
      >
        <div style="font-weight: 600; margin-bottom: 6px">
          请立即保存 API Secret，关闭后无法再次查看
        </div>
        <div class="ac-secret-row">
          <span class="ac-secret">{{ revealedSecret }}</span>
          <n-button size="tiny" secondary @click="copy(revealedSecret)">
            复制 Secret
          </n-button>
        </div>
      </n-alert>

      <n-card :bordered="false" title="我的凭证" :segmented="{
                content: true,
                footer: 'soft'
              }" :header-style="{ padding: '13px 20px' }" :content-style="{ padding: '20px' }" style="margin-bottom: 16px">
        <template #header-extra>
          <n-button
              v-if="credential && !isRejected"
              size="small"
              secondary
              :loading="submitting"
              @click="regenerate"
          >
            重置 API 密钥
          </n-button>
        </template>
        <n-alert
          v-if="loadFailed && !loading"
          type="error"
          :bordered="false"
          style="margin-bottom: 8px"
        >
          <div style="font-weight: 600; margin-bottom: 6px">API 凭证加载失败</div>
          <div style="margin-bottom: 10px">请检查网络连接后重试，当前不会展示申请入口。</div>
          <n-button size="small" secondary type="error" :loading="loading" @click="reload">
            重新加载
          </n-button>
        </n-alert>
        <template v-if="!loadFailed && !credential">
          <div class="ac-empty">
            <div class="ac-empty-title">还没有 API 凭证</div>
            <div class="ac-empty-desc">
              开通后即可使用签名接口拉取商品、创建订单，并通过回调接收发货结果。
              申请需要平台管理员审核。
            </div>
            <n-button
              type="primary"
              :loading="submitting"
              @click="apply"
            >
              申请 API 凭证
            </n-button>
          </div>
        </template>

        <template v-else-if="credential">
          <n-alert
            v-if="isRejected"
            type="error"
            :bordered="false"
            style="margin-bottom: 16px"
          >
            <div style="font-weight: 600">申请被拒绝</div>
            <div>{{ credential.rejectReason || '未填写拒绝原因' }}</div>
            <n-button
              size="small"
              type="error"
              secondary
              style="margin-top: 10px"
              :loading="submitting"
              @click="apply"
            >
              重新申请
            </n-button>
          </n-alert>
          <n-alert
            v-else-if="isPending"
            type="warning"
            :bordered="false"
            style="margin-bottom: 16px"
          >
            凭证正在等待平台审核，审核通过后接口自动生效。
          </n-alert>
          <n-alert
            v-else-if="isApproved && !isEnabled"
            type="warning"
            :bordered="false"
            style="margin-bottom: 16px"
          >
            接口已停用，下游请求会被拒绝。可在下方重新启用。
          </n-alert>

          <n-descriptions
            class="ac-desc"
            :column="1"
            label-placement="left"
            bordered
            :label-style="{ whiteSpace: 'nowrap' }"
          >
            <n-descriptions-item label="API Key">
              <span class="ac-mono">{{ credential.apiKey || '-' }}</span>
              <n-button
                text
                type="primary"
                style="margin-left: 8px"
                @click="copy(credential.apiKey)"
              >
                复制
              </n-button>
            </n-descriptions-item>
            <n-descriptions-item label="状态">
              <n-tag :type="statusMeta.type" size="small">
                {{ statusMeta.label }}
              </n-tag>
            </n-descriptions-item>
            <n-descriptions-item label="接口开关">
              <n-switch
                v-if="isApproved"
                :value="isEnabled"
                :loading="submitting"
                @update:value="toggleEnabled"
              />
              <span v-else class="ac-muted">审核通过后可启用</span>
            </n-descriptions-item>
            <n-descriptions-item label="申请时间">
              {{ createdAt }}
            </n-descriptions-item>
            <n-descriptions-item label="API 地址">
              <span class="ac-mono">{{ apiOrigin || '当前站点' }}</span>
            </n-descriptions-item>
          </n-descriptions>
        </template>
        <template #action>
          <div>
            申请 API 凭证后，可将本站作为上游接入你的商城系统，自动使用会员余额下单并接收交付回调。
          </div>
        </template>
      </n-card>

      <n-card :bordered="false" title="接口说明" :segmented="{
                content: true,
                footer: 'soft'
              }" :header-style="{ padding: '13px 20px' }" :content-style="{ padding: '20px' }">
        <div class="ac-doc">
          <common-view-md :content="apiDocMarkdown" />
        </div>
      </n-card>
    </n-spin>
  </div>
</template>

<style scoped lang="less">
.api-console {
  background: var(--bomaos-background-color);
  border-radius: 10px;
  padding: 22px 24px 28px;
  border: var(--bomaos-border-color);
}

.ac-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.ac-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.ac-subtitle {
  color: var(--bomaos-gray-6);
  font-size: 13px;
  margin-top: 4px;
  max-width: 760px;
  line-height: 1.7;
}

.ac-card {
  border-radius: 8px;
}

.ac-card-title {
  font-weight: 600;
}

.ac-empty {
  padding: 18px 0 10px;
}

.ac-empty-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 8px;
}

.ac-empty-desc {
  color: var(--bomaos-gray-6);
  font-size: 13px;
  line-height: 1.8;
  margin-bottom: 18px;
  max-width: 680px;
}

.ac-mono {
  font-family: monospace;
  word-break: break-all;
}

.ac-muted {
  color: var(--bomaos-gray-6);
  font-size: 12px;
}

.ac-secret-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.ac-secret {
  font-family: monospace;
  font-size: 13px;
  word-break: break-all;
  flex: 1;
  min-width: 220px;
}

.ac-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.ac-doc :deep(.markdown-body) {
  font-size: 13px;
  line-height: 1.8;
  color: var(--bomaos-gray-8);
  background: transparent;
}

.ac-doc :deep(.markdown-body > :first-child) {
  margin-top: 0;
}

.ac-doc :deep(.markdown-body h3) {
  margin: 18px 0 6px;
  font-size: 14px;
  color: var(--bomaos-gray-10);
}

.ac-doc :deep(.markdown-body ul) {
  margin: 0;
}

.ac-doc :deep(.markdown-body li + li) {
  margin-top: 4px;
}

/* 让 label 与内容（tag、switch 等）在单元格内垂直居中 */
.ac-desc :deep(.n-descriptions-table-header),
.ac-desc :deep(.n-descriptions-table-content) {
  vertical-align: middle;
}

.ac-desc :deep(.n-descriptions-table-content > *) {
  vertical-align: middle;
}

@media (max-width: 768px) {
  .api-console {
    padding: 16px 14px 22px;
  }

  .ac-header {
    flex-direction: column;
  }
}
</style>
