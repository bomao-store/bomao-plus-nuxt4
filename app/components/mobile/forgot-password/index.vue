<script setup lang="ts">
import {ref, computed} from 'vue';
import type {ResetPasswordParam} from "~/api/member/member/model";
import {login, resetPassword, sendEmailCode} from "~/api/member/member";
import type {FormInst, FormItemRule, FormRules} from "naive-ui";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useSettingStore} from "~/store/useSettingStore";
import {useMemberStore} from "~/store/useMemberStore";
import {goHomeRoute} from "~/utils/page-util";
import {isValidEmail, safeFromQuery, validateMemberPassword} from "~/utils/member-auth";

const setting = useSettingStore().setting as StoreSetting;
const props = defineProps<{ activation?: boolean }>();
const memberStore = useMemberStore();

const { currentRoute } = useRouter();
const title = computed(() => (props.activation ? '激活账号' : '找回密码'));
const submitText = computed(() => (props.activation ? '激活并登录' : '重置密码'));

//
const formRef = ref<FormInst | null>(null)

// 加载状态
const loading = ref(false);

// 发送验证码按钮 loading
const codeLoading = ref(false);

// 验证码倒计时
const countdownTime = ref(0);
let countdownTimer: number | null = null;

// 邮件服务是否开启
const mailReady = computed(() => Number(setting.enableMail ?? 0) === 1);

type ResetForm = ResetPasswordParam & { confirmPassword?: string };

// 表单数据
const {form} = useFormData<ResetForm>({
  email: typeof currentRoute.value.query.email === 'string'
    ? currentRoute.value.query.email
    : '',
  code: '',
  password: '',
  confirmPassword: ''
});

const rules = computed<FormRules>(() => ({
  email: {
    required: true,
    trigger: ['input'],
    message: '请正确输入您的邮箱号',
    validator: (_rule: FormItemRule, value: string) => isValidEmail(value)
  },
  code: {
    required: true,
    trigger: ['input', 'blur'],
    validator: (_rule: FormItemRule, value: string) =>
      /^\d{6}$/.test(value) || new Error('请输入6位邮箱验证码')
  },
  password: {
    required: true,
    trigger: ['input', 'blur'],
    validator: (_rule: FormItemRule, value: string) => {
      const error = validateMemberPassword(value);
      return error ? new Error(error) : true;
    }
  },
  confirmPassword: {
    required: true,
    trigger: ['input', 'blur'],
    validator: (_rule: FormItemRule, value: string) => {
      if (!value) {
        return new Error('请再次输入新密码');
      }
      return value === form.password || new Error('两次输入的密码不一致');
    }
  }
}));

/* 发送邮箱验证码 */
const sendCode = () => {
  if (!isValidEmail(form.email)) {
    showNotify({ type: 'warning', message: '请输入有效的邮箱号' });
    return;
  }
  codeLoading.value = true;
  showLoadingToast({
    duration: 0,
    forbidClick: true,
    message: '验证码发送中...',
  });
  sendEmailCode({
    sendType: props.activation ? 'activate' : 'resetPassword',
    email: form.email
  }).then(() => {
    closeToast();
    showNotify({ type: 'success', message: '验证码发送成功，请注意查收!' });
    countdownTime.value = 60;
    countdownTimer = window.setInterval(() => {
      if (countdownTime.value <= 1) {
        countdownTimer && clearInterval(countdownTimer);
        countdownTimer = null;
        codeLoading.value = false;
      }
      countdownTime.value--;
    }, 1000);
  }).catch((error) => {
    closeToast();
    showNotify({ type: 'warning', message: error.message });
    codeLoading.value = false;
  })
};

onBeforeUnmount(() => {
  countdownTimer && clearInterval(countdownTimer);
});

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
      message: '正在重置密码...',
    });
    try {
      const msg = await resetPassword({
        email: form.email,
        code: form.code,
        password: form.password
      });
      closeToast();
      loading.value = false;
      if (props.activation) {
        try {
          await login({email: form.email, password: form.password});
          await memberStore.fetchMemberInfo();
          showNotify({ type: 'success', message: '账号激活成功' });
          goHomeRoute(safeFromQuery(currentRoute.value));
        } catch {
          showNotify({ type: 'success', message: '密码设置成功，请使用新密码登录' });
          await navigateTo({ path: '/login', query: linkQuery.value });
        }
        return;
      }
      showNotify({ type: 'success', message: msg || '密码重置成功，请使用新密码登录' });
      await navigateTo({ path: '/login', query: linkQuery.value });
    } catch (e: any) {
      closeToast();
      loading.value = false;
      showNotify({
        type: 'warning',
        message: e?.message || (props.activation ? '账号激活失败' : '密码重置失败')
      });
    }
  });
};

/* 登录链接参数 */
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
  title: title.value + ' - ' + setting.websiteName,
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
    <n-divider style="margin-top: 20px;">{{ title }}</n-divider>
    <div class="loginForm">
      <n-form
          ref="formRef"
          :show-label="false"
          label-placement="top"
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
        <n-form-item label="验证码" path="code">
          <div class="login-input-group">
            <n-input
                v-model:value="form.code as string"
                size="large"
                maxlength="6"
                placeholder="请输入6位验证码"
            >
              <template #prefix>
                <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 1024 1024"><path fill="currentColor" d="M512 64L128 192v384c0 212.1 171.9 384 384 384s384-171.9 384-384V192zm312 512c0 172.3-139.7 312-312 312S200 748.3 200 576V246l312-110l312 110z"></path><path fill="currentColor" d="M378.4 475.1a35.91 35.91 0 0 0-50.9 0a35.91 35.91 0 0 0 0 50.9l129.4 129.4l2.1 2.1a33.98 33.98 0 0 0 48.1 0L730.6 434a33.98 33.98 0 0 0 0-48.1l-2.8-2.8a33.98 33.98 0 0 0-48.1 0L483 579.7z"></path></svg>
              </template>
            </n-input>
            <n-button
                class="login-captcha"
                :loading="codeLoading"
                :disabled="!!countdownTime"
                @click="sendCode"
            >
              <span v-if="!countdownTime">获取验证码</span>
              <span v-else>已发送 {{ countdownTime }} s</span>
            </n-button>
          </div>
          <div
              v-if="!mailReady"
              style="color: var(--bomaos-color-warning, #e6a23c); font-size: 12px; margin-top: 4px;"
          >
            邮件服务未开启，暂时无法{{ activation ? '激活账号' : '找回密码' }}，请联系客服
          </div>
        </n-form-item>
        <n-form-item label="新密码" path="password">
          <n-input
              v-model:value="form.password as string"
              type="password"
              show-password-on="click"
              size="large"
              placeholder="请设置8-32位新密码"
              :input-props="{
                      autocomplete: 'new-password',
                    }"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M12 17a2 2 0 0 0 2-2a2 2 0 0 0-2-2a2 2 0 0 0-2 2a2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5a5 5 0 0 1 5 5v2zm-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3"></path></svg>
            </template>
          </n-input>
        </n-form-item>
        <n-form-item label="确认密码" path="confirmPassword">
          <n-input
              v-model:value="form.confirmPassword as string"
              type="password"
              show-password-on="click"
              size="large"
              placeholder="请再次输入新密码"
              :input-props="{
                      autocomplete: 'new-password',
                    }"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M12 17a2 2 0 0 0 2-2a2 2 0 0 0-2-2a2 2 0 0 0-2 2a2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5a5 5 0 0 1 5 5v2zm-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3"></path></svg>
            </template>
          </n-input>
        </n-form-item>
        <n-button
            size="large"
            type="primary"
            style="width: 100%;"
            :loading="loading"
            @click="submit"
        >
          {{ submitText }}
        </n-button>
        <div class="login-links" style="justify-content: center;">
          <nuxt-link :to="{ path: '/login', query: linkQuery }">返回登录</nuxt-link>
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
</style>