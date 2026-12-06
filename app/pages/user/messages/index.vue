<script setup lang="ts">
const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
</script>

<template>
  <div>
    <desktop-user-message v-if="$isDesktop() || $isTablet()"/>
    <mobile-user-message v-if="$isMobile()"/>
  </div>
</template>

<style scoped lang="less">

</style>
