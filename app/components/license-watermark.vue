<template>
  <div class="license-watermark" aria-hidden="true">
    <div class="license-watermark__grid">
      <span v-for="index in 80" :key="index">{{ text }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
  withDefaults(
    defineProps<{
      /** 水印文案，由服务端授权设置下发 */
      text?: string;
    }>(),
    {
      text: '未授权 · 仅供预览'
    }
  );
</script>

<style scoped lang="less">
  .license-watermark {
    position: fixed;
    inset: -20%;
    z-index: 9999;
    pointer-events: none;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-24deg);
    opacity: 0.075;
  }

  .license-watermark__grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 64px 90px;
    width: 100%;
  }

  .license-watermark__grid span {
    display: block;
    white-space: nowrap;
    text-align: center;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 2px;
    color: #111;
    user-select: none;
  }

  :global(html.van-theme-dark) .license-watermark__grid span {
    color: #fff;
  }

  @media (max-width: 768px) {
    .license-watermark {
      inset: -30%;
    }

    .license-watermark__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 52px 42px;
    }

    .license-watermark__grid span {
      font-size: 14px;
      letter-spacing: 1px;
    }
  }
</style>
