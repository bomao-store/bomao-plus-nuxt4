<script setup lang="ts">
definePageMeta({ layout: 'auth' });

const route = useRoute();
// 找回密码已统一到登录页，保留旧地址并带上原查询参数。
await navigateTo(
  { path: '/login', query: { ...route.query, mode: 'forgot' } },
  { redirectCode: 302, replace: true }
);
</script>

<template>
  <div />
</template>
