<script setup lang="ts">
definePageMeta({ middleware: 'feature-enabled' });

const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
</script>

<template>
  <div>
    <desktop-user-api v-if="$isDesktop() || $isTablet()" />
    <mobile-user-api v-if="$isMobile()" />
  </div>
</template>

<style scoped lang="less"></style>
