<script setup lang="ts">
import {ref, reactive, computed} from 'vue';
import type {LoginParam} from "~/api/member/member/model";
import {login} from "~/api/member/member";
import {useMemberStore} from "~/store/useMemberStore";
import {goHomeRoute} from "~/utils/page-util";
import type {FormInst, FormItemRule} from "naive-ui";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useSettingStore} from "~/store/useSettingStore";
import {isValidEmail, safeFromQuery} from "~/utils/member-auth";

const settingStore = useSettingStore();
const setting = settingStore.setting as StoreSetting;
const activationEnabled = computed(
    () => Number(settingStore.setting?.enableLegacyAccountActivation ?? 0) === 1
);

const memberStore = useMemberStore();
const { currentRoute } = useRouter();

//
const formRef = ref<FormInst | null>(null)

// 加载状态
const loading = ref(false);

// 表单数据
const {form} = useFormData<LoginParam>({
  email: typeof currentRoute.value.query.email === 'string'
    ? currentRoute.value.query.email
    : '',
  password: '',
  remember: true
});

const rules = reactive({
  email: {
    required: true,
    trigger: ['input'],
    message: '请正确输入您的邮箱号',
    validator: (_rule: FormItemRule, value: string) => isValidEmail(value)
  },
  password: {
    required: true,
    trigger: ['input', 'blur'],
    message: '请输入密码'
  }
})

/* 提交 */
const submit = () => {
  if (loading.value) {
    return;
  }
  if (!formRef.value) {
    return;
  }
  loading.value = true;
  formRef.value.validate(async (errors) => {
    if (errors) {
      loading.value = false;
      return;
    }
    showLoadingToast({
      duration: 0,
      forbidClick: true,
      message: '正在登录中...',
    });
    try {
      const msg = await login(form);
      await memberStore.fetchMemberInfo();
      closeToast();
      showNotify({ type: 'success', message: msg });
      loading.value = false;
      goHome();
    } catch (e: any) {
      closeToast();
      loading.value = false;
      if (activationEnabled.value && e?.code === 40901) {
        showNotify({ type: 'primary', message: '该账号尚未设置密码，正在前往设置密码' });
        await navigateTo({
          path: '/login',
          query: {...linkQuery.value, mode: 'activate'}
        });
        return;
      }
      showNotify({ type: 'warning', message: e?.message || '登录失败' });
    }
  });
};

/* 跳转到首页 */
const goHome = () => {
  goHomeRoute(safeFromQuery(currentRoute.value));
};

/* 注册 / 忘记密码链接参数 */
const linkQuery = computed(() => {
  const query: Record<string, string> = {};
  if (form.email) {
    query.email = form.email;
  }
  const from = safeFromQuery(currentRoute.value);
  if (from) {
    query.from = from;
  }
  return query;
});

useHead({
  title: '登录 - ' + setting.websiteName,
  meta: [
    { name: 'Keywords', content: setting.keywords },
    { name: 'description', content: setting.description },
  ],
})
</script>

<template>
  <div class="bomaos-login-group">
    <div class="logo">
      <div class="bomaos-logo" style="letter-spacing: 0.2px;">
        <span>{{ setting.websiteName }}</span>
      </div>
    </div>
    <n-divider style="margin-top: 20px;">账号登录</n-divider>
    <div class="loginForm">
      <n-form
          ref="formRef"
          :show-label="false"
          :label-width="80"
          :model="form"
          :rules="rules"
          size="large"
          style="width: 100%; margin-bottom: 25px"
      >
        <n-form-item label="邮箱号" path="email">
          <n-input
              v-model:value="form.email as string"
              size="large"
              placeholder="请输入邮箱号"
              :input-props="{
                      autocomplete: 'disabled',
                    }"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2zm-2 0l-8 4.99L4 6zm0 12H4V8l8 5l8-5z"></path></svg>
            </template>
          </n-input>
        </n-form-item>
        <n-form-item label="密码" path="password">
          <n-input
              v-model:value="form.password as string"
              type="password"
              show-password-on="click"
              size="large"
              placeholder="请输入密码"
              :input-props="{
                      autocomplete: 'current-password',
                    }"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M12 17a2 2 0 0 0 2-2a2 2 0 0 0-2-2a2 2 0 0 0-2 2a2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5a5 5 0 0 1 5 5v2zm-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3"></path></svg>
            </template>
          </n-input>
        </n-form-item>
        <div class="auth-remember">
          <n-checkbox v-model:checked="form.remember as boolean">
            记住我
          </n-checkbox>
        </div>
        <n-button
            strong
            secondary
            size="large"
            type="primary"
            style="width: 100%;"
            :loading="loading"
            @click="submit"
        >
          登录
        </n-button>
        <div class="login-links">
          <nuxt-link :to="{ path: '/login', query: { ...linkQuery, mode: 'forgot' } }">忘记密码？</nuxt-link>
          <nuxt-link :to="{ path: '/login', query: { ...linkQuery, mode: 'register' } }">注册账号</nuxt-link>
        </div>
        <div v-if="activationEnabled" class="legacy-activation">
          <nuxt-link :to="{ path: '/login', query: { ...linkQuery, mode: 'activate' } }">
            老用户首次登录？点此设置密码
          </nuxt-link>
        </div>
      </n-form>
    </div>
  </div>
</template>

<style scoped lang="less">
.bomaos-login-group {
  min-height: calc(100vh - 226px);
  padding: 30px;
  position: relative;
  margin: 15px;
  overflow: hidden;
  background-color: var(--bomaos-background-color);

  .logo {
    align-items: center;
    display: flex;
    justify-content: center;
    position: relative;
    width: 100%;

    .bomaos-logo {
      position: relative;
      font-weight: 700;
      line-height: 39px;
      overflow: hidden;
      margin: 0;
    }

    .bomaos-logo {
      height: 100%;
      font-size: 25px;
      font-weight: bold;
      color: #131313;
      display: flex;
      align-items: center;

      span, img {
        vertical-align: middle;
      }
    }
  }

  .loginForm {
    align-items: center;
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
  }
}

.login-form h4 {
  text-align: center;
  margin: 0 0 25px 0;
  font-size: 20px;
}

/* 验证码 */
.login-input-group {
  display: inline-flex;
  align-items: center;
  gap: 15px;
  width: 100%;
  flex-direction: row;

  :deep(.ant-input-affix-wrapper) {
    flex: 1;
  }

  .login-captcha {
    height: 40px;
    padding: 0 10px;

    & > img {
      width: 100%;
      height: 100%;
    }
  }
}

.login-links {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
  font-size: 13px;

  a {
    color: var(--bomaos-color-primary, #1677ff);
  }
}

.legacy-activation {
  margin-top: 14px;
  text-align: center;
  font-size: 13px;

  a {
    color: var(--bomaos-color-primary, #1677ff);
  }
}
</style>