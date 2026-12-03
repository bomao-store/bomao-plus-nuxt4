<script setup lang="ts">
const props = withDefaults(defineProps<{
  src?: string
  alt?: string
  width?: number | string
  height?: number | string
  radius?: number | string
  // 放大倍数
  zoom?: number
  // 放大面板宽度（高度按图片比例计算）
  panelSize?: number
}>(), {
  src: '',
  alt: '',
  width: 140.41,
  height: 140.41,
  radius: 5,
  zoom: 2.5,
  panelSize: 320
})

const triggerRef = ref<HTMLElement | null>(null)
const isHovering = ref(false)
const canHover = ref(false)
const naturalWidth = ref(0)
const naturalHeight = ref(0)

const rect = ref({width: 0, height: 0, top: 0, left: 0, right: 0})
const cursor = ref({x: 0, y: 0})
const panelPosition = ref({top: 0, left: 0})

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

/**
 * 按原图实际像素限制放大倍数，避免小图被放大后过于模糊
 */
const effectiveZoom = computed(() => {
  const base = Math.max(1.2, props.zoom)
  if (!naturalWidth.value || !naturalHeight.value || !rect.value.width) {
    return base
  }

  const available = Math.min(naturalWidth.value, naturalHeight.value) / rect.value.width
  return Math.max(1.5, Math.min(base, available))
})

const panelWidth = computed(() => props.panelSize)
const panelHeight = computed(() => {
  if (!rect.value.width) return props.panelSize
  return Math.round(props.panelSize * (rect.value.height / rect.value.width))
})

const lensWidth = computed(() => {
  const size = rect.value.width / effectiveZoom.value
  return Math.max(36, Math.min(size, rect.value.width || 140))
})

const lensHeight = computed(() => {
  const size = rect.value.height / effectiveZoom.value
  return Math.max(36, Math.min(size, rect.value.height || 140))
})

const lensStyle = computed(() => {
  const left = clamp(
      cursor.value.x - lensWidth.value / 2,
      0,
      Math.max(0, rect.value.width - lensWidth.value)
  )
  const top = clamp(
      cursor.value.y - lensHeight.value / 2,
      0,
      Math.max(0, rect.value.height - lensHeight.value)
  )

  return {
    width: `${lensWidth.value}px`,
    height: `${lensHeight.value}px`,
    transform: `translate3d(${left}px, ${top}px, 0)`
  }
})

const zoomLayerStyle = computed(() => {
  const layerWidth = panelWidth.value * effectiveZoom.value
  const layerHeight = panelHeight.value * effectiveZoom.value
  const ratioX = rect.value.width ? clamp(cursor.value.x / rect.value.width, 0, 1) : 0.5
  const ratioY = rect.value.height ? clamp(cursor.value.y / rect.value.height, 0, 1) : 0.5

  // 让鼠标位置对应的像素落在放大面板中心，同时保证边缘不露白
  const translateX = clamp(
      panelWidth.value / 2 - ratioX * layerWidth,
      panelWidth.value - layerWidth,
      0
  )
  const translateY = clamp(
      panelHeight.value / 2 - ratioY * layerHeight,
      panelHeight.value - layerHeight,
      0
  )

  return {
    width: `${layerWidth}px`,
    height: `${layerHeight}px`,
    backgroundImage: props.src ? `url("${props.src}")` : 'none',
    transform: `translate3d(${translateX}px, ${translateY}px, 0)`
  }
})

const panelStyle = computed(() => ({
  top: `${panelPosition.value.top}px`,
  left: `${panelPosition.value.left}px`,
  width: `${panelWidth.value}px`,
  height: `${panelHeight.value}px`
}))

const triggerStyle = computed(() => ({
  borderRadius: typeof props.radius === 'number' ? `${props.radius}px` : props.radius
}))

function updateRect() {
  if (!triggerRef.value) return
  const r = triggerRef.value.getBoundingClientRect()
  rect.value = {
    width: r.width,
    height: r.height,
    top: r.top,
    left: r.left,
    right: r.right
  }
}

function updatePanelPosition() {
  const margin = 14
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  let left = rect.value.right + margin
  if (left + panelWidth.value > viewportWidth - 12) {
    left = rect.value.left - panelWidth.value - margin
  }

  left = clamp(left, 12, Math.max(12, viewportWidth - panelWidth.value - 12))
  const top = clamp(
      rect.value.top,
      12,
      Math.max(12, viewportHeight - panelHeight.value - 12)
  )

  panelPosition.value = {top, left}
}

function updateCursor(event: MouseEvent) {
  if (!triggerRef.value) return
  const r = triggerRef.value.getBoundingClientRect()
  cursor.value = {
    x: clamp(event.clientX - r.left, 0, r.width),
    y: clamp(event.clientY - r.top, 0, r.height)
  }
}

function onMouseEnter(event: MouseEvent) {
  if (!canHover.value || !props.src) return
  if (window.innerWidth < 768) return

  updateRect()
  if (!rect.value.width || !rect.value.height) return

  updatePanelPosition()
  updateCursor(event)
  isHovering.value = true
}

function onMouseMove(event: MouseEvent) {
  if (!isHovering.value) return
  updateCursor(event)
}

function closeZoom() {
  isHovering.value = false
}

function onImageLoad(event: Event) {
  const img = event.target as HTMLImageElement
  naturalWidth.value = img?.naturalWidth || 0
  naturalHeight.value = img?.naturalHeight || 0
}

watch(() => props.src, () => {
  naturalWidth.value = 0
  naturalHeight.value = 0
})

onMounted(() => {
  canHover.value = typeof window !== 'undefined'
      && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches === true

  // 页面滚动或窗口变化时关闭放大面板，避免 fixed 面板位置错位
  window.addEventListener('scroll', closeZoom, {passive: true})
  window.addEventListener('resize', closeZoom, {passive: true})
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', closeZoom)
  window.removeEventListener('resize', closeZoom)
})
</script>

<template>
  <div
      ref="triggerRef"
      class="image-zoom-trigger"
      :style="triggerStyle"
      @mouseenter="onMouseEnter"
      @mousemove="onMouseMove"
      @mouseleave="closeZoom"
  >
    <van-image
        :src="src"
        :alt="alt"
        :width="width"
        :height="height"
        :radius="radius"
        fit="cover"
        :icon-size="50"
        style="background-color: rgba(0,0,0,0.05); display: block;"
        @load="onImageLoad"
    >
      <template #loading>
        <van-loading type="spinner" size="40"/>
      </template>
    </van-image>

    <div
        v-if="isHovering"
        class="image-zoom-lens"
        :style="lensStyle"
    />
  </div>

  <Teleport v-if="isHovering" to="body">
    <div class="image-zoom-panel" :style="panelStyle" aria-hidden="true">
      <div class="image-zoom-layer" :style="zoomLayerStyle"/>
    </div>
  </Teleport>
</template>

<style scoped lang="less">
.image-zoom-trigger {
  position: relative;
  display: inline-block;
  overflow: hidden;
  cursor: zoom-in;
  line-height: 0;
}

.image-zoom-lens {
  position: absolute;
  top: 0;
  left: 0;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.25);
  pointer-events: none;
  z-index: 2;
  will-change: transform;
}

.image-zoom-panel {
  position: fixed;
  overflow: hidden;
  border-radius: 8px;
  background: var(--bomaos-background-color);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
  z-index: 3000;
  pointer-events: none;
}

.image-zoom-layer {
  background-repeat: no-repeat;
  background-size: cover;
  background-position: center;
  will-change: transform;
}
</style>
