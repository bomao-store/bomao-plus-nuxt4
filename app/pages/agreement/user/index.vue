<script setup lang="ts">
import {useSettingStore} from "~/store/useSettingStore";

const setting = useSettingStore().setting as StoreSetting;

</script>

<template>
  <div class="container">
    <div style="margin: 15px 0; min-height: calc(100vh - 461px)">
      <n-card
          :bordered="false"
          :segmented="{
                    content: true,
                    footer: 'soft'
                  }"
          :header-style="{padding: '0px'}"
          :content-style="{padding: '20px'}"
      >
        <common-view-md :content="setting.userAgreement as string" />
      </n-card>
    </div>
  </div>
</template>

<style scoped lang="less">

</style>