<script setup lang="ts">
import {useMemberStore} from "~/store/useMemberStore";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";

const { info } = storeToRefs(useMemberStore());

const setting = useSettingStore().setting as StoreSetting;
</script>

<template>
  <div class="boniu-card" style="padding: 20px">
    <div class="package">
      <div class="avatar">
        <n-avatar
            round
            :size="48"
            :src="info?.avatar ? info.avatar : '/assets/images/avatar.svg'"
        />
      </div>
      <div class="header-body">
        <div class="title">
          <span v-if="info?.isAgent == 1" style="font-weight: bold; margin-right: 10px">{{ info?.packageName }}</span>
          <span v-else style="font-weight: bold; margin-right: 10px">您还未开通任何会员</span>
          <n-tag v-if="info?.isAgent == 1" type="warning" size="small">
            尊贵的VIP会员
          </n-tag>
        </div>
        <div class="end">
          <span style="margin-right: 5px">剩余时间: </span>
          <van-count-down
              v-if="info?.isAgent == 1"
              style="color: #7e7e7e;"
              :time="(new Date(info?.agentExpireDate as string).getTime()) - (new Date().getTime())"
              format="DD 天 HH 时"
          />
          <span v-else>请先开通会员</span>
        </div>
      </div>
    </div>
    <n-divider style="margin: 20px 0"/>
    <div style="text-align: center;" v-html="setting.memberBenefitsDescription"></div>
  </div>
</template>

<style scoped lang="less">
.package {
  display: flex;
  align-items: center;

  .avatar {
    display: inherit;
  }

  .header-body {
    margin-left: 15px;

    .title {
      font-size: 17px;
      display: flex;
      align-items: center;
    }

    .end {
      font-size: 14px;
      color: #7e7e7e;
      margin-top: 5px;
      display: flex;
      align-items: center;
    }
  }
}
</style>