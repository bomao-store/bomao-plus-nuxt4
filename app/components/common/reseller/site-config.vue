<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useMessage } from 'naive-ui';
import {
  getResellerSiteConfig,
  saveResellerSiteConfig
} from '~/api/reseller';
import type {
  ResellerProfileSnapshot,
  ResellerSiteConfig
} from '~/api/reseller/model';

const props = defineProps<{
  snapshot: ResellerProfileSnapshot | null;
}>();

const emit = defineEmits<{
  (e: 'refresh'): void;
}>();

const message = useMessage();
const saving = ref(false);
const active = computed(() => props.snapshot?.profile?.status === 'active');

const form = reactive<ResellerSiteConfig>({
  siteName: '',
  logo: '',
  favicon: '',
  themeColor: '#F56C6C',
  announcementEnabled: 0,
  announcementTitle: '',
  announcementContent: '',
  urgentMessage: '',
  seoKeywords: '',
  seoDescription: '',
  introduction: '',
  supportConfig: '',
  workTimeConfig: '',
  footerLinks: '',
  navConfig: '',
  storeServiceConfig: ''
});

const fillForm = (data: ResellerSiteConfig) => {
  Object.assign(form, {
    siteName: data.siteName || '',
    logo: data.logo || '',
    favicon: data.favicon || '',
    themeColor: data.themeColor || '#F56C6C',
    announcementEnabled: data.announcementEnabled ?? 0,
    announcementTitle: data.announcementTitle || '',
    announcementContent: data.announcementContent || '',
    urgentMessage: data.urgentMessage || '',
    seoKeywords: data.seoKeywords || '',
    seoDescription: data.seoDescription || '',
    introduction: data.introduction || '',
    supportConfig: data.supportConfig || '',
    workTimeConfig: data.workTimeConfig || '',
    footerLinks: data.footerLinks || '',
    navConfig: data.navConfig || '',
    storeServiceConfig: data.storeServiceConfig || ''
  });
};

// 站点配置在 SSR 阶段一并取回
const { data: initialConfig, pending: loading } = await useAsyncData(
  'reseller-site-config',
  async (): Promise<ResellerSiteConfig | null> => {
    if (!active.value) {
      return null;
    }
    try {
      return await getResellerSiteConfig();
    } catch (error: any) {
      if (process.client) {
        message.error(error?.message || '站点配置加载失败');
      }
      return null;
    }
  },
  { default: () => null }
);

if (initialConfig.value) {
  fillForm(initialConfig.value);
}

const isSafeUrl = (url?: string) =>
  /^(https?:|mailto:|tel:|\/)/i.test(String(url ?? '').trim());
const isSafeImageUrl = (url?: string) => {
  const value = String(url ?? '').trim();
  return !value || /^https?:\/\//i.test(value) || value.startsWith('/');
};
const isPlainObject = (value: unknown) =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isLinkArray = (value: unknown) =>
  Array.isArray(value) &&
  value.every((item) => isPlainObject(item) && isSafeUrl((item as any).url));

const validateJson = (
  value: string,
  label: string,
  validate?: (parsed: unknown) => boolean
) => {
  if (!value) {
    return true;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (e) {
    message.error(`${label} JSON格式不正确`);
    return false;
  }
  if (parsed === null) {
    message.error(`${label} 不能为 null`);
    return false;
  }
  if (validate && !validate(parsed)) {
    message.error(`${label} 数据结构或链接格式不正确`);
    return false;
  }
  return true;
};

const save = async () => {
  if (!active.value) {
    return;
  }
  if (form.themeColor && !/^#[0-9a-fA-F]{6}$/.test(form.themeColor)) {
    message.error('主题色格式为 #RRGGBB');
    return;
  }
  if (
    !validateJson(form.supportConfig || '', '客服配置', isLinkArray) ||
    !validateJson(form.workTimeConfig || '', '工作时间', isPlainObject) ||
    !validateJson(form.footerLinks || '', '页脚链接', isLinkArray) ||
    !validateJson(form.navConfig || '', '导航链接', isLinkArray) ||
    !validateJson(
      form.storeServiceConfig || '',
      '服务保障',
      (parsed) =>
        Array.isArray(parsed) &&
        parsed.every(
          (item) => isPlainObject(item) && isSafeImageUrl((item as any).icon)
        )
    )
  ) {
    return;
  }
  saving.value = true;
  try {
    await saveResellerSiteConfig({ ...form });
    message.success('站点配置已保存');
    emit('refresh');
  } catch (error: any) {
    message.error(error?.message || '保存失败');
  } finally {
    saving.value = false;
  }
};

</script>

<template>
  <div>
    <n-alert v-if="!active" type="warning" :bordered="false" style="margin-bottom: 16px">
      分销商身份启用后才能编辑站点配置。
    </n-alert>

    <n-spin :show="loading">
      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
        <div class="rd-card-title">品牌信息</div>
        <div class="rd-form-grid">
          <n-form-item label="站点名称">
            <n-input
              v-model:value="form.siteName"
              placeholder="留空则使用平台名称"
              :disabled="!active"
            />
          </n-form-item>
          <n-form-item label="主题色">
            <div class="color-row">
              <n-color-picker v-model:value="form.themeColor" :show-alpha="false" />
              <n-input
                v-model:value="form.themeColor"
                placeholder="#F56C6C"
                style="max-width: 130px"
                :disabled="!active"
              />
            </div>
          </n-form-item>
          <n-form-item label="站点Logo URL">
            <n-input
              v-model:value="form.logo"
              placeholder="留空则使用平台Logo"
              :disabled="!active"
            />
          </n-form-item>
          <n-form-item label="Favicon URL">
            <n-input v-model:value="form.favicon" placeholder="favicon 地址" :disabled="!active" />
          </n-form-item>
        </div>
        <n-form-item label="站点简介">
          <n-input
            v-model:value="form.introduction"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-count
            placeholder="展示在页脚的平台简介"
            :disabled="!active"
          />
        </n-form-item>
      </n-card>

      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
        <div class="rd-card-title">公告设置</div>
        <n-form-item label="首页弹出公告">
          <n-switch v-model:value="form.announcementEnabled" :checked-value="1" :unchecked-value="0" :disabled="!active" />
        </n-form-item>
        <template v-if="form.announcementEnabled === 1">
          <n-form-item label="公告标题">
            <n-input
              v-model:value="form.announcementTitle"
              maxlength="200"
              placeholder="公告标题"
              :disabled="!active"
            />
          </n-form-item>
          <n-form-item label="公告内容">
            <n-input
              v-model:value="form.announcementContent"
              type="textarea"
              :rows="3"
              maxlength="20000"
              placeholder="访客进入分销站首页时弹窗展示的内容"
              :disabled="!active"
            />
          </n-form-item>
        </template>
        <n-form-item label="顶部紧急消息">
          <n-input
            v-model:value="form.urgentMessage"
            maxlength="500"
            placeholder="显示在站点顶部公告栏，留空则不显示"
            :disabled="!active"
          />
        </n-form-item>
      </n-card>

      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
        <div class="rd-card-title">SEO 设置</div>
        <n-form-item label="SEO关键词">
          <n-input
            v-model:value="form.seoKeywords"
            maxlength="500"
            placeholder="多个关键词用英文逗号分隔"
            :disabled="!active"
          />
        </n-form-item>
        <n-form-item label="SEO描述">
          <n-input
            v-model:value="form.seoDescription"
            type="textarea"
            :rows="2"
            maxlength="1000"
            :disabled="!active"
          />
        </n-form-item>
      </n-card>

      <n-card :bordered="false" :content-style="{ padding: 0 }" class="rd-card">
        <div class="rd-card-title">高级配置</div>
        <div class="rd-card-desc" style="margin-bottom: 14px">
          以下字段为 JSON 格式，留空则沿用平台配置。修改前请确认格式正确。
        </div>
        <n-form-item label="客服配置">
          <n-input
            v-model:value="form.supportConfig"
            type="textarea"
            :rows="3"
            placeholder='[{"label":"客服QQ","name":"点击联系","url":"https://..."}]'
            :disabled="!active"
          />
        </n-form-item>
        <n-form-item label="工作时间">
          <n-input
            v-model:value="form.workTimeConfig"
            type="textarea"
            :rows="2"
            placeholder='{"operatingHours":"9:00-22:00","weekends":"周末无休","description":"在线客服"}'
            :disabled="!active"
          />
        </n-form-item>
        <n-form-item label="页脚链接">
          <n-input
            v-model:value="form.footerLinks"
            type="textarea"
            :rows="2"
            placeholder='[{"label":"帮助中心","url":"/blog"}]'
            :disabled="!active"
          />
        </n-form-item>
        <n-form-item label="导航链接">
          <n-input
            v-model:value="form.navConfig"
            type="textarea"
            :rows="2"
            placeholder='[{"label":"全部商品","url":"/"}]'
            :disabled="!active"
          />
        </n-form-item>
        <n-form-item label="服务保障">
          <n-input
            v-model:value="form.storeServiceConfig"
            type="textarea"
            :rows="3"
            placeholder='[{"name":"自动发货","summary":"支付后自动发货","icon":"https://example.com/icon.svg"}]'
            :disabled="!active"
          />
        </n-form-item>
      </n-card>

      <div class="rd-save">
        <n-button
          type="primary"
          :loading="saving"
          :disabled="!active"
          @click="save"
        >
          保存站点配置
        </n-button>
      </div>
    </n-spin>
  </div>
</template>

<style scoped lang="less">
.rd-card {
  border-radius: 12px;
  margin-bottom: 16px;
}

.rd-card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bomaos-gray-10);
  margin-bottom: 14px;
}

.rd-card-desc {
  font-size: 12px;
  color: var(--bomaos-gray-6);
  line-height: 1.7;
}

.rd-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;

  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
}

.color-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rd-save {
  display: flex;
  justify-content: flex-end;
  padding: 4px 0 12px;
}
</style>
