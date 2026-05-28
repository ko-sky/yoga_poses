<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { drawSkeleton, highlightJoint } from '@/utils/draw'
import type { LandmarkMap } from '@/utils/normalize'

const props = defineProps<{
  backgroundImage: string | null
  templateMap: LandmarkMap
  userMap: LandmarkMap
  errorJoint: string | null
  useRawCoords?: boolean
  redrawTrigger?: number
  showTemplate?: boolean
  showUserPose?: boolean
}>()

const showTemplate = ref(props.showTemplate ?? true)
const showUserPose = ref(props.showUserPose ?? true)

watch(() => [props.showTemplate, props.showUserPose], ([t, u]) => {
  if (t !== undefined) showTemplate.value = t as boolean
  if (u !== undefined) showUserPose.value = u as boolean
})

watch(() => props.redrawTrigger, () => {
  showTemplate.value = true
  showUserPose.value = true
})

const canvasRef = ref<HTMLCanvasElement | null>(null)

function draw(isRetry = false) {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas

  ctx.clearRect(0, 0, width, height)

  if (props.backgroundImage) {
    const img = new Image()
    const errorJoint = props.errorJoint
    const useRaw = props.useRawCoords ?? false
    const showT = showTemplate.value
    const showU = showUserPose.value
    img.onload = () => {
      const iw = img.naturalWidth || img.width || 1
      const ih = img.naturalHeight || img.height || 1
      const scale = Math.min(width / iw, height / ih) || 1
      const dw = iw * scale
      const dh = ih * scale
      const dx = (width - dw) / 2
      const dy = (height - dh) / 2
      ctx.fillStyle = '#0f0f0f'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, iw, ih, dx, dy, dw, dh)
      const bounds = useRaw ? { x: dx, y: dy, w: dw, h: dh } : undefined
      const drawOpts = { useRawCoords: useRaw, imageBounds: bounds }
      const uMap = { ...props.userMap }
      const tMap = { ...props.templateMap }
      if (showU && Object.keys(uMap).length > 0) {
        drawSkeleton(ctx, uMap, width, height, '#22c55e', 3, 5, drawOpts)
      }
      if (showT && Object.keys(tMap).length > 0) {
        ctx.globalAlpha = 0.9
        drawSkeleton(ctx, tMap, width, height, '#ef4444', 2.5, 5, { ...drawOpts, dashed: true })
        ctx.globalAlpha = 1
      }
      if (showU && errorJoint) {
        highlightJoint(ctx, uMap, errorJoint, width, height, '#ffeb3b', 12, useRaw, bounds)
      }
      const drewSkeletons = (showU && Object.keys(uMap).length > 0) || (showT && Object.keys(tMap).length > 0)
      if (!drewSkeletons && (showU || showT) && !isRetry) {
        setTimeout(() => draw(true), 80)
      }
    }
    img.onerror = () => {
      ctx.fillStyle = '#1a1a1a'
      ctx.fillRect(0, 0, width, height)
      const bounds = useRaw ? { x: 0, y: 0, w: width, h: height } : undefined
      const errOpts = { useRawCoords: useRaw, imageBounds: bounds }
      const uMap = { ...props.userMap }
      const tMap = { ...props.templateMap }
      if (showU && Object.keys(uMap).length > 0) {
        drawSkeleton(ctx, uMap, width, height, '#22c55e', 3, 5, errOpts)
      }
      if (showT && Object.keys(tMap).length > 0) {
        ctx.globalAlpha = 0.9
        drawSkeleton(ctx, tMap, width, height, '#ef4444', 2.5, 5, { ...errOpts, dashed: true })
        ctx.globalAlpha = 1
      }
      if (showU && errorJoint) {
        highlightJoint(ctx, uMap, errorJoint, width, height, '#ffeb3b', 12, useRaw, bounds)
      }
    }
    img.src = props.backgroundImage
  } else {
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(0, 0, width, height)
    const useRaw = props.useRawCoords ?? false
    if (showUserPose.value && props.backgroundImage && Object.keys(props.userMap).length > 0) {
      drawSkeleton(ctx, props.userMap, width, height, '#22c55e', 3, 5, { useRawCoords: useRaw })
    }
    if (showTemplate.value && Object.keys(props.templateMap).length > 0) {
      ctx.globalAlpha = 0.9
      drawSkeleton(ctx, props.templateMap, width, height, '#ef4444', 2.5, 5, { dashed: true, useRawCoords: useRaw })
      ctx.globalAlpha = 1
    }
    if (showUserPose.value && props.backgroundImage && props.errorJoint) {
      highlightJoint(ctx, props.userMap, props.errorJoint, width, height, '#ffeb3b', 12, useRaw)
    }
  }
}

watch(
  () => [
    props.templateMap,
    props.userMap,
    props.errorJoint,
    props.backgroundImage,
    props.useRawCoords,
    props.redrawTrigger,
    showTemplate.value,
    showUserPose.value,
  ],
  () => draw(),
  { deep: true }
)

onMounted(() => {
  draw()
})
</script>

<template>
  <div class="canvas-wrapper">
    <div class="canvas-toolbar">
      <button
        class="toolbar-btn"
        :class="{ active: showTemplate }"
        title="Show/hide template overlay"
        @click="showTemplate = !showTemplate"
      >
        Template
      </button>
      <button
        class="toolbar-btn"
        :class="{ active: showUserPose }"
        title="Show/hide user pose"
        @click="showUserPose = !showUserPose"
      >
        User
      </button>
    </div>
    <div class="canvas-container">
    <canvas
      ref="canvasRef"
      class="pose-canvas"
      :width="800"
      :height="600"
    />
    </div>
  </div>
</template>

<style scoped>
.canvas-wrapper {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.canvas-toolbar {
  display: flex;
  gap: 4px;
  padding: 8px 0;
  flex-shrink: 0;
}

.toolbar-btn {
  padding: 4px 10px;
  font-size: 11px;
  background: #2a2a2a;
  border: 1px solid #333;
  border-radius: 4px;
  color: #888;
  cursor: pointer;
}

.toolbar-btn:hover {
  background: #333;
  color: #fff;
}

.toolbar-btn.active {
  background: #333;
  color: #22c55e;
}

.canvas-container {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0f0f0f;
  border-radius: 8px;
}

.pose-canvas {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
</style>
