<script setup lang="ts">
import {ref, computed} from 'vue';
import {messageLoading} from "~/utils/message-loading";
import type {ResetPasswordParam} from "~/api/member/member/model";
import {login, resetPassword, sendEmailCode} from "~/api/member/member";
import type {FormInst, FormItemRule, FormRules} from "naive-ui";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useSettingStore} from "~/store/useSettingStore";
import {useMemberStore} from "~/store/useMemberStore";
import {goHomeRoute} from "~/utils/page-util";
import {isValidEmail, safeFromQuery, validateMemberPassword} from "~/utils/member-auth";

const setting = useSettingStore().setting as StoreSetting;
const props = defineProps<{ embedded?: boolean; activation?: boolean }>();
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

const options = computed(() => {
  return [
    '@qq.com',
    '@163.com',
    '@126.com',
    '@gmail.com',
    '@outlook.com',
    '@hotmail.com',
    '@live.com',
    '@yahoo.com',
    '@msn.com',
    '@mail.ru',
    '@rambler.ru',
    '@zhimail.xyz',
    '@zhimails.vip',
    '@zhimails.work',
  ].map((suffix) => {
    const prefix = (form.email || '').split('@')[0]
    return {
      label: prefix + suffix,
      value: prefix + suffix
    }
  })
})

/* 发送邮箱验证码 */
const sendCode = () => {
  if (!isValidEmail(form.email)) {
    message.error('请输入有效的邮箱号');
    return;
  }
  codeLoading.value = true;
  const hide = messageLoading('验证码发送中...', 0);
  sendEmailCode({
    sendType: props.activation ? 'activate' : 'resetPassword',
    email: form.email
  }).then(() => {
    hide();
    message.success('验证码发送成功，请注意查收!')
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
    hide();
    message.error(error.message)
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
    const hide = messageLoading('正在重置密码...', 0);
    try {
      const msg = await resetPassword({
        email: form.email,
        code: form.code,
        password: form.password
      });
      hide();
      loading.value = false;
      if (props.activation) {
        try {
          await login({email: form.email, password: form.password});
          await memberStore.fetchMemberInfo();
          message.success('账号激活成功');
          goHomeRoute(safeFromQuery(currentRoute.value));
        } catch {
          message.success('密码设置成功，请使用新密码登录');
          await navigateTo({ path: '/login', query: linkQuery.value });
        }
        return;
      }
      message.success(msg || '密码重置成功，请使用新密码登录');
      await navigateTo({ path: '/login', query: linkQuery.value });
    } catch (e: any) {
      hide();
      loading.value = false;
      message.error(e?.message || (props.activation ? '账号激活失败' : '密码重置失败'));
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
  <div class="container" :class="{ 'is-embedded': embedded }">
    <div style="margin: 15px 0;">
      <div class="bomaos-main bomaos-login">
        <van-image
            class="login-banner"
            width="600"
            fit="cover"
            :radius="5"
            style="border-radius: 5px 0 0 5px;"
            :preview-disabled="true"
            src="/assets/images/login_banner.jpg"
        >
          <div class="muya-row-wrapper">
            <div class="muya-light-col-wrapper">
              <img
                  class="muya-light-img-loaded"
                  style="height: 38px; border-radius: 50%"
                  src="~/assets/images/logo.svg"
              >
              <span style="color: var(--bomaos-white); font-size: 25px; margin-left: 15px">{{ setting.websiteName }}</span>
            </div>
            <span class="sc-himrzO gkijTG"></span>
            <span class="Text-jBunZU bMArXd lr-modal__logo__text" font-size="s5" color="inverse">{{ title }}</span>
          </div>
        </van-image>
        <div class="bomaos-login-group">
          <div class="logo">
            <div class="bomaos-logo" style="letter-spacing: 0.2px;">
              <span>{{ setting.websiteName }}</span>
            </div>
          </div>
          <n-divider style="margin-top: 20px;">{{ title }}</n-divider>
          <div class="loginForm">
            <n-form
                style="width: 100%;"
                ref="formRef"
                :label-width="80"
                :model="form"
                :rules="rules"
                size="large"
            >
              <n-form-item label="邮箱号" path="email">
                <n-auto-complete
                    v-model:value="form.email as string"
                    type="text"
                    size="large"
                    placeholder="请输入邮箱号"
                    :input-props="{
                      autocomplete: 'disabled',
                    }"
                    :options="options"
                >
                  <template #prefix>
                    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2zm-2 0l-8 4.99L4 6zm0 12H4V8l8 5l8-5z"></path></svg>
                  </template>
                </n-auto-complete>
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
                  strong
                  secondary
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
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.bomaos-login {
  margin: 80px 0;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  background-color: var(--bomaos-background-color);
  border-radius: 5px;
}
.login-banner {
  flex: 0 0 auto;
  align-self: stretch;
  height: auto;
  min-height: 410px;
  overflow: hidden;
}

.container.is-embedded {
  display: contents;

  > div,
  .bomaos-login {
    display: contents;
  }

  .login-banner,
  .logo {
    display: none;
  }

  .bomaos-login-group {
    width: 100%;
    max-width: 380px;
    margin: 0 auto;
    padding: 0;
    background: transparent;
    overflow: visible;
  }
}
.bomaos-login-group {
  width: 280px;
  padding: 30px 40px;
  position: relative;
  margin: 0 auto;
  overflow: hidden;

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
      color: var(--bomaos-gray-10);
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

.muya-row-wrapper {
  position: absolute;
  left: 30px;
  top: 30px;
  display: flex;
  flex-flow: row wrap;
  box-sizing: border-box;
  -webkit-box-align: center;
  align-items: center;
  -webkit-box-pack: start;
  justify-content: flex-start;

  .muya-light-col-wrapper {
    position: relative;
    flex: 0 0 auto;
    box-sizing: border-box;
    min-height: 1px;
    display: flex;
    align-items: center;
  }

  .gkijTG {
    display: inline-block;
    border-left: 1px solid var(--bomaos-white);
    height: 20px;
    margin: 0px 23px;
  }

  .bMArXd {
    color: var(--bomaos-white);
    font-size: 20px;
    line-height: 28px;
    box-sizing: border-box;
    margin: 0;
  }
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