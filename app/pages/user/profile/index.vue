<script setup lang="ts">
const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
</script>

<template>
  <div>
    <desktop-user-profile v-if="$isDesktop() || $isTablet()"/>
    <mobile-user-profile v-if="$isMobile()"/>
  </div>
</template>

<style scoped lang="less">

</style>
