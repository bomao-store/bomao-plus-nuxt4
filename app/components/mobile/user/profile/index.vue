<script setup lang="ts">
import dayjs from "dayjs";
import {useMessage} from "naive-ui";
import {
  CalendarOutlined,
  CameraOutlined,
  CrownOutlined,
  EditOutlined,
  LoadingOutlined,
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  UserOutlined
} from "@ant-design/icons-vue";
import {useMemberStore} from "~/store/useMemberStore";
import {
  changeMemberPassword,
  updateMemberInfo,
  uploadMemberAvatar
} from "~/api/member/member";

const message = useMessage();
const memberStore = useMemberStore();
const { info } = storeToRefs(memberStore);

if (!info.value) {
  memberStore.fetchMemberInfo();
}

const fileInput = ref<HTMLInputElement | null>(null);
const avatarUploading = ref(false);
const editVisible = ref(false);
const saving = ref(false);
const form = reactive({
  nickName: "",
  sex: 0,
  introduction: ""
});

const avatarText = computed(() => (info.value?.nickName || "U").slice(0, 1));
const isAgent = computed(() => info.value?.isAgent === 1);
const memberLabel = computed(() => {
  if (!isAgent.value) {
    return "普通用户";
  }
  return info.value?.packageName || "会员";
});

const formatTime = (value?: string) =>
    value ? dayjs(value).format("YYYY-MM-DD HH:mm") : "-";

const chooseAvatar = () => {
  fileInput.value?.click();
};

const onAvatarChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) {
    return;
  }
  if (!file.type.startsWith("image/")) {
    message.warning("仅支持图片格式");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    message.warning("图片大小不能超过 5MB");
    return;
  }
  avatarUploading.value = true;
  try {
    const url = await uploadMemberAvatar(file);
    await updateMemberInfo({ avatar: url });
    await memberStore.fetchMemberInfo();
    message.success("头像已更新");
  } catch (e: any) {
    message.error(e.message || "头像上传失败");
  } finally {
    avatarUploading.value = false;
  }
};

const openEdit = () => {
  form.nickName = info.value?.nickName ?? "";
  form.sex = info.value?.sex ?? 0;
  form.introduction = info.value?.introduction ?? "";
  editVisible.value = true;
};

const updateEditVisible = (value: boolean) => {
  editVisible.value = value;
};

const saveProfile = async () => {
  const nickName = form.nickName.trim();
  if (!nickName) {
    message.warning("请输入昵称");
    return;
  }
  saving.value = true;
  try {
    await updateMemberInfo({
      nickName,
      sex: form.sex,
      introduction: form.introduction.trim()
    });
    await memberStore.fetchMemberInfo();
    message.success("保存成功");
    editVisible.value = false;
  } catch (e: any) {
    message.error(e.message || "保存失败");
  } finally {
    saving.value = false;
  }
};

const passwordVisible = ref(false);
const passwordSaving = ref(false);
const passwordForm = reactive({
  oldPassword: "",
  password: "",
  confirmPassword: ""
});

const openChangePassword = () => {
  passwordForm.oldPassword = "";
  passwordForm.password = "";
  passwordForm.confirmPassword = "";
  passwordVisible.value = true;
};

const updatePasswordVisible = (value: boolean) => {
  passwordVisible.value = value;
};

const submitChangePassword = async () => {
  if (!passwordForm.oldPassword.trim()) {
    message.warning("请输入当前密码");
    return;
  }
  const password = passwordForm.password;
  if (password.length < 8 || password.length > 32) {
    message.warning("新密码需为8-32位");
    return;
  }
  if (/\s/.test(password)) {
    message.warning("新密码不能包含空格");
    return;
  }
  if (password !== passwordForm.confirmPassword) {
    message.warning("两次输入的新密码不一致");
    return;
  }
  if (password === passwordForm.oldPassword) {
    message.warning("新密码不能与当前密码相同");
    return;
  }
  passwordSaving.value = true;
  try {
    await changeMemberPassword({
      oldPassword: passwordForm.oldPassword,
      password
    });
    message.success("密码修改成功");
    passwordVisible.value = false;
  } catch (e: any) {
    message.error(e.message || "密码修改失败");
  } finally {
    passwordSaving.value = false;
  }
};
</script>

<template>
  <div class="mobile-profile">
    <div class="profile-card">
      <div class="avatar-box" @click="chooseAvatar">
        <n-avatar
            round
            :size="72"
            object-fit="cover"
            :src="info?.avatar || '/assets/images/avatar.svg'"
        >
          <template v-if="!info?.avatar">{{ avatarText }}</template>
        </n-avatar>
        <div class="camera-badge" :class="{ 'is-loading': avatarUploading }">
          <loading-outlined v-if="avatarUploading" spin/>
          <camera-outlined v-else/>
        </div>
        <input
            ref="fileInput"
            class="hidden-input"
            type="file"
            accept="image/*"
            @change="onAvatarChange"
        />
      </div>

      <div class="profile-info">
        <div class="name-row">
          <span class="name">{{ info?.nickName || "未设置昵称" }}</span>
          <n-button size="tiny" secondary type="primary" @click="openEdit">
            <template #icon>
              <edit-outlined/>
            </template>
            编辑
          </n-button>
        </div>
        <div class="subtitle">
          {{ info?.introduction || "暂未填写个人简介" }}
        </div>
        <div class="email-row">
          <mail-outlined/>
          <span>{{ info?.email || "未绑定邮箱" }}</span>
        </div>
      </div>
    </div>

    <div class="section-title">
      <safety-certificate-outlined class="section-icon"/>
      <span>账号信息</span>
    </div>
    <div class="settings-card">
      <div class="setting-row">
        <span class="row-icon"><crown-outlined/></span>
        <div class="setting-row-text">
          <div class="setting-row-title">会员状态</div>
          <div class="setting-row-desc">当前账号的会员身份</div>
        </div>
        <n-tag :type="isAgent ? 'warning' : 'default'" :bordered="false" size="small">
          {{ memberLabel }}
        </n-tag>
      </div>
      <div class="row-divider"></div>
      <div class="setting-row">
        <span class="row-icon"><mail-outlined/></span>
        <div class="setting-row-text">
          <div class="setting-row-title">登录邮箱</div>
          <div class="setting-row-desc">用于登录和接收通知</div>
        </div>
        <span class="row-value">{{ info?.email || "-" }}</span>
      </div>
      <div class="row-divider"></div>
      <div class="setting-row">
        <span class="row-icon"><calendar-outlined/></span>
        <div class="setting-row-text">
          <div class="setting-row-title">注册时间</div>
          <div class="setting-row-desc">账号创建时间</div>
        </div>
        <span class="row-value">{{ formatTime(info?.createTime) }}</span>
      </div>
    </div>

    <div class="section-title">
      <lock-outlined class="section-icon"/>
      <span>账号安全</span>
    </div>
    <div class="settings-card">
      <div class="setting-row">
        <span class="row-icon"><lock-outlined/></span>
        <div class="setting-row-text">
          <div class="setting-row-title">登录密码</div>
          <div class="setting-row-desc">建议定期更换密码，保护账号安全</div>
        </div>
        <n-button size="tiny" secondary type="primary" @click="openChangePassword">
          修改密码
        </n-button>
      </div>
    </div>

    <n-modal
        :show="editVisible"
        preset="dialog"
        :showIcon="false"
        :closable="true"
        :mask-closable="false"
        :block-scroll="false"
        style="width: min(92vw, 440px); padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
        :on-update:show="updateEditVisible"
        :z-index="1000"
        aria-label="编辑个人资料"
    >
      <h3 style="margin-left: 20px; margin-top: 18px;">编辑个人资料</h3>
      <van-divider/>
      <div style="margin: 16px">
        <n-form label-placement="top" :show-feedback="false">
          <n-form-item label="昵称" required>
            <n-input
                v-model:value="form.nickName"
                maxlength="50"
                show-count
                clearable
                placeholder="请输入昵称"
            />
          </n-form-item>
          <n-form-item label="性别" style="margin-top: 14px">
            <n-radio-group v-model:value="form.sex">
              <n-radio :value="0">保密</n-radio>
              <n-radio :value="1">男</n-radio>
              <n-radio :value="2">女</n-radio>
            </n-radio-group>
          </n-form-item>
          <n-form-item label="个人简介" style="margin-top: 14px">
            <n-input
                v-model:value="form.introduction"
                type="textarea"
                :autosize="{ minRows: 3, maxRows: 5 }"
                maxlength="500"
                show-count
                placeholder="介绍一下自己吧"
            />
          </n-form-item>
        </n-form>
        <div class="dialog-actions">
          <n-button @click="editVisible = false">取消</n-button>
          <n-button type="primary" :loading="saving" @click="saveProfile">
            保存
          </n-button>
        </div>
      </div>
    </n-modal>

    <n-modal
        :show="passwordVisible"
        preset="dialog"
        :showIcon="false"
        :closable="true"
        :mask-closable="false"
        :block-scroll="false"
        style="width: min(92vw, 440px); padding: 0; border-radius: 15px; line-height: 1.2; overflow: hidden;"
        :on-update:show="updatePasswordVisible"
        :z-index="1000"
        aria-label="修改密码"
    >
      <h3 style="margin-left: 20px; margin-top: 18px;">修改密码</h3>
      <van-divider/>
      <div style="margin: 16px">
        <n-form label-placement="top" :show-feedback="false">
          <n-form-item label="当前密码" required>
            <n-input
                v-model:value="passwordForm.oldPassword"
                type="password"
                show-password
                maxlength="32"
                placeholder="请输入当前密码"
            />
          </n-form-item>
          <n-form-item label="新密码" required style="margin-top: 14px">
            <n-input
                v-model:value="passwordForm.password"
                type="password"
                show-password
                maxlength="32"
                placeholder="8-32位，不能包含空格"
            />
          </n-form-item>
          <n-form-item label="确认新密码" required style="margin-top: 14px">
            <n-input
                v-model:value="passwordForm.confirmPassword"
                type="password"
                show-password
                maxlength="32"
                placeholder="请再次输入新密码"
            />
          </n-form-item>
        </n-form>
        <div class="dialog-actions">
          <n-button @click="passwordVisible = false">取消</n-button>
          <n-button
              type="primary"
              :loading="passwordSaving"
              @click="submitChangePassword"
          >
            确认修改
          </n-button>
        </div>
      </div>
    </n-modal>
  </div>
</template>

<style scoped lang="less">
.mobile-profile {
  margin: 15px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 600;
  color: var(--bomaos-text-color);

  &:not(:first-child) {
    margin-top: 18px;
  }
}

.section-icon {
  color: var(--bomaos-color-primary);
  font-size: 17px;
}

.profile-card,
.settings-card {
  background: var(--bomaos-background-color);
  border-radius: 5px;
}

.profile-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 18px 15px;
}

.avatar-box {
  position: relative;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  cursor: pointer;
}

.camera-badge {
  position: absolute;
  right: -2px;
  bottom: -2px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: #fff;
  background: var(--bomaos-color-primary);
  border: 2px solid var(--bomaos-background-color);
  border-radius: 50%;
  font-size: 12px;

  &.is-loading {
    opacity: 0.85;
  }
}

.hidden-input {
  display: none;
}

.profile-info {
  flex: 1;
  min-width: 0;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--bomaos-text-color);
  font-size: 17px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subtitle {
  margin-top: 6px;
  overflow: hidden;
  color: var(--bomaos-text-color-3);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.email-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  color: var(--bomaos-text-color-2);
  font-size: 12px;
}

.settings-card {
  padding: 0 15px;
}

.setting-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 0;
}

.row-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  color: var(--bomaos-text-color-3);
  font-size: 18px;
}

.setting-row-text {
  flex: 1;
  min-width: 0;
}

.setting-row-title {
  color: var(--bomaos-text-color);
  font-size: 14px;
  font-weight: 500;
}

.setting-row-desc {
  margin-top: 3px;
  color: var(--bomaos-text-color-3);
  font-size: 12px;
}

.row-value {
  flex-shrink: 0;
  max-width: 48%;
  overflow: hidden;
  color: var(--bomaos-text-color-2);
  font-size: 12px;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-divider {
  height: 0;
  border-top: var(--bomaos-border-color);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 18px;
}
</style>
