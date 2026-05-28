<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { drawSkeleton } from '@/utils/draw'
import { normalizeTemplate } from '@/utils/normalize'
import type { PoseTemplate } from '@/types'

const props = defineProps<{
  template: PoseTemplate | null
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const width = 160
const height = 200

function draw() {
  const canvas = canvasRef.value
  if (!canvas || !props.template?.landmarks) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const map = normalizeTemplate(props.template.landmarks)
  if (Object.keys(map).length === 0) return

  ctx.fillStyle = '#1a1a1a'
  ctx.fillRect(0, 0, width, height)
  drawSkeleton(ctx, map, width, height, '#22c55e', 2, 3)
}

watch(() => props.template, () => draw(), { deep: true })
onMounted(() => draw())
</script>

<template>
  <div class="pose-preview">
    <div class="preview-title">Preview</div>
    <canvas
      ref="canvasRef"
      class="preview-canvas"
      :width="width"
      :height="height"
    />
    <div v-if="!template?.landmarks" class="preview-empty">Select a pose</div>
  </div>
</template>

<style scoped>
.pose-preview {
  background: #1e1e1e;
  border-radius: 8px;
  padding: 12px;
  text-align: center;
}

.preview-title {
  font-size: 12px;
  color: #888;
  margin-bottom: 8px;
}

.preview-canvas {
  display: block;
  margin: 0 auto;
  border-radius: 4px;
  background: #0d0d0d;
}

.preview-empty {
  font-size: 12px;
  color: #555;
  padding: 40px 0;
}
</style>
