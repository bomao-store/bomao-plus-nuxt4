<script setup lang="ts">
const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
const { params } = useRoute();

const route = useRoute();
const sid = route.query.sid;

if (sid) {
  const token = useCookie("sid", {
    maxAge: 60 * 60 * 24 * 7
  })
  token.value = sid as string;
}
</script>

<template>
  <div>
    <desktop-product v-if="$isDesktop() || $isTablet()" :unique-link="params.uniqueLink as string"/>
    <mobile-product v-if="$isMobile()" :unique-link="params.uniqueLink as string"/>
  </div>
</template>

<style scoped lang="less">

</style>