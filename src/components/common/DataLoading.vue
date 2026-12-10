<script setup lang="ts">
import { computed } from 'vue'
import { Loader2, RefreshCw, Radio } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    text?: string
    subText?: string
    size?: 'sm' | 'md' | 'lg'
    mode?: 'admin' | 'retro' | 'minimal'
    overlay?: boolean
    minHeight?: string
  }>(),
  {
    text: 'Đang tải dữ liệu...',
    size: 'md',
    mode: 'admin',
    overlay: false,
    minHeight: '220px'
  }
)

const spinnerSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-5 h-5'
    case 'lg':
      return 'w-10 h-10'
    default:
      return 'w-7 h-7'
  }
})

const textSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'text-xs'
    case 'lg':
      return 'text-base font-bold'
    default:
      return 'text-sm font-semibold'
  }
})
</script>

<template>
  <!-- =========================================================================
       COMMON: DATA LOADING COMPONENT (TÁI SỬ DỤNG CHO CẢ ADMIN VÀ GAME)
       ========================================================================= -->
  <div
    class="flex flex-col items-center justify-center transition-all select-none"
    :class="[
      overlay
        ? 'absolute inset-0 z-30 bg-[#0a0c0f]/85 backdrop-blur-xs p-6'
        : 'w-full p-6',
      mode === 'admin'
        ? 'font-sans text-slate-200'
        : mode === 'retro'
        ? 'font-terminal text-backrooms-fluorescent bg-backrooms-surface/80 border border-backrooms-border'
        : 'text-slate-300'
    ]"
    :style="!overlay && minHeight ? { minHeight } : {}"
  >
    <!-- BIẾN THỂ 1: ADMIN (Tối giản, phẳng, hiện đại, sắc nét) -->
    <div v-if="mode === 'admin'" class="flex flex-col items-center text-center space-y-3">
      <div class="relative flex items-center justify-center">
        <!-- Vòng hào quang mờ -->
        <div class="absolute inset-0 rounded-full bg-amber-400/10 blur-md"></div>
        <!-- Spinner SVG -->
        <Loader2 class="animate-spin text-amber-400" :class="spinnerSizeClass" />
      </div>

      <div class="space-y-1">
        <div class="text-white tracking-wide" :class="textSizeClass">
          {{ text }}
        </div>
        <div v-if="subText" class="text-xs text-slate-400">
          {{ subText }}
        </div>
      </div>
    </div>

    <!-- BIẾN THỂ 2: RETRO / TERMINAL (Phong cách Backrooms SCP) -->
    <div v-else-if="mode === 'retro'" class="flex flex-col items-center text-center space-y-3">
      <div class="flex items-center gap-2 text-backrooms-yellow">
        <Radio class="w-5 h-5 animate-pulse text-backrooms-rec" />
        <span class="text-xs tracking-widest font-mono">[SYNCING_DATA_STREAM]</span>
      </div>

      <div class="relative flex items-center justify-center">
        <RefreshCw class="animate-spin text-backrooms-yellow" :class="spinnerSizeClass" />
      </div>

      <div class="space-y-1">
        <div class="text-backrooms-fluorescent uppercase tracking-wider" :class="textSizeClass">
          {{ text }}
        </div>
        <div v-if="subText" class="text-xs text-backrooms-yellow-dim italic">
          {{ subText }}
        </div>
      </div>
    </div>

    <!-- BIẾN THỂ 3: MINIMAL (Nhẹ, không khung, chỉ spinner và nhãn) -->
    <div v-else class="flex items-center gap-3">
      <Loader2 class="animate-spin text-slate-400" :class="spinnerSizeClass" />
      <span class="text-slate-300" :class="textSizeClass">{{ text }}</span>
    </div>
  </div>
</template>

