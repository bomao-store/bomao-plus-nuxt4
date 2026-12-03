<script setup lang="ts">
const { $isMobile } = useNuxtApp();

const route = useRoute();
const sid = route.query.sid;

if (sid) {
  const token = useCookie("sid", {
    maxAge: 60 * 60 * 24 * 7
  })
  token.value = sid as string;
}

// 只加载当前设备需要的首页组件，避免桌面端同时下载移动端首页及其子组件
const isMobile = $isMobile();
const HomeView = defineAsyncComponent(() =>
    isMobile
        ? import("~/components/mobile/home/index.vue")
        : import("~/components/desktop/home/index.vue")
);
</script>

<template>
  <div>
    <HomeView/>
  </div>
</template>

<style scoped>

</style>
