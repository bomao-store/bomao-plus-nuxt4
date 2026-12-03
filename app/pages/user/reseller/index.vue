<script setup lang="ts">
definePageMeta({ middleware: 'feature-enabled' });

const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
</script>

<template>
  <div>
    <desktop-user-reseller v-if="$isDesktop() || $isTablet()"/>
    <mobile-user-reseller v-if="$isMobile()"/>
  </div>
</template>

<style scoped lang="less">

</style>
