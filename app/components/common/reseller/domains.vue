<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMessage } from 'naive-ui';
import { submitResellerDomain } from '~/api/reseller';
import type { ResellerProfileSnapshot } from '~/api/reseller/model';
import {
  formatResellerTime,
  resellerDomainStatusMap,
  resellerVerifyStatusMap
} from '~/utils/reseller';

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const emit = defineEmits<{
  (e: 'refresh'): void;
}>();

const message = useMessage();
const domain = ref('');
const submitting = ref(false);

const active = computed(() => props.snapshot?.profile?.status === 'active');
const domains = computed(() => props.snapshot?.domains || []);

// useRequestURL 在服务端/客户端都能拿到一致的协议，避免 SSR 水合不一致
const requestUrl = useRequestURL();

const domainUrl = (host?: string) => {
  if (!host) {
    return '';
  }
  return `${requestUrl.protocol}//${host}`;
};

// 只接受形如 shop.example.com 的纯域名（不含协议、端口、路径）
const HOST_REGEX = /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

const submit = async () => {
  const host = domain.value.trim().toLowerCase();
  if (!host) {
    message.warning('请输入要绑定的域名');
    return;
  }
  if (!HOST_REGEX.test(host) || host.startsWith('www.')) {
    message.warning('请输入正确的域名，例如 shop.example.com（不要包含 http://、端口或路径）');
    return;
  }
  submitting.value = true;
  try {
    await submitResellerDomain(host);
    message.success('域名已提交，请等待平台审核');
    domain.value = '';
    emit('refresh');
  } catch (error: any) {
    message.error(error?.message || '域名提交失败');
  } finally {
    submitting.value = false;
  }
};

const copy = async (host?: string) => {
  if (!host) {
    return;
  }
  try {
    await navigator.clipboard.writeText(domainUrl(host));
    message.success('链接已复制');
  } catch (e) {
    message.error('复制失败，请手动复制');
  }
};
</script>

<template>
  <div>
    <n-alert v-if="!active" type="warning" :bordered="false" style="margin-bottom: 16px">
      分销商身份启用后才能绑定和管理域名。
    </n-alert>

    <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
      <div class="rd-card-head">
        <div>
          <div class="rd-card-title">绑定自定义域名</div>
          <div class="rd-card-desc">
            提交后由平台人工审核，审核通过并解析生效后即可通过该域名访问你的分销站。
          </div>
        </div>
      </div>
      <div class="domain-form">
        <n-input
          v-model:value="domain"
          placeholder="例如 shop.example.com（不要包含 http://）"
          :disabled="!active || submitting"
          @keyup.enter="submit"
        />
        <n-button
          type="primary"
          :disabled="!active"
          :loading="submitting"
          @click="submit"
        >
          提交审核
        </n-button>
      </div>
      <div class="domain-tip">
        提示：请提前将域名解析到平台服务器；平台分配的二级域名由管理员在审核通过后自动生效。
      </div>
    </n-card>

    <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
      <div class="rd-card-head">
        <div class="rd-card-title">我的域名</div>
        <n-tag size="small" round>{{ domains.length }} 个</n-tag>
      </div>
      <n-empty
        v-if="!domains.length"
        description="还没有绑定域名"
        style="padding: 26px 0"
      />
      <div v-else class="domain-list">
        <div v-for="item in domains" :key="item.id" class="domain-item">
          <div class="domain-main">
            <div class="domain-name">
              {{ item.domain }}
              <n-tag v-if="item.isPrimary === 1" size="small" type="success" round>
                主域名
              </n-tag>
              <n-tag size="small" type="info" round>
                {{ item.type === 'subdomain' ? '系统子域' : '自定义域' }}
              </n-tag>
            </div>
            <div class="domain-meta">
              验证：{{ resellerVerifyStatusMap[item.verificationStatus || ''] || item.verificationStatus }}
              · 提交于 {{ formatResellerTime(item.createTime) }}
            </div>
          </div>
          <div class="domain-actions">
            <n-tag
              :type="resellerDomainStatusMap[item.status || '']?.type || 'info'"
              size="small"
            >
              {{ resellerDomainStatusMap[item.status || '']?.label || item.status }}
            </n-tag>
            <n-button
              v-if="item.status === 'active'"
              size="tiny"
              text
              type="primary"
              @click="copy(item.domain)"
            >
              复制链接
            </n-button>
            <a
              v-if="item.status === 'active'"
              :href="domainUrl(item.domain)"
              target="_blank"
              rel="noopener"
            >
              <n-button size="tiny" text type="primary">访问</n-button>
            </a>
          </div>
        </div>
      </div>
    </n-card>
  </div>
</template>

<style scoped lang="less">
.rd-card {
  border-radius: 12px;
  margin-bottom: 16px;
}

.rd-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.rd-card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
}

.rd-card-desc {
  font-size: 12px;
  color: var(--bomaos-gray-6);
  margin-top: 4px;
  line-height: 1.7;
}

.domain-form {
  display: flex;
  gap: 10px;

  @media (max-width: 600px) {
    flex-direction: column;
  }
}

.domain-tip {
  margin-top: 10px;
  font-size: 12px;
  color: var(--bomaos-gray-5);
  line-height: 1.7;
}

.domain-list {
  display: flex;
  flex-direction: column;
}

.domain-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--bomaos-active-color);
  flex-wrap: wrap;

  &:last-child {
    border-bottom: none;
  }
}

.domain-name {
  font-weight: 600;
  color: var(--bomaos-gray-10);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.domain-meta {
  font-size: 12px;
  color: var(--bomaos-gray-6);
  margin-top: 4px;
}

.domain-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
