<script setup lang="ts">
import { ref, watch } from 'vue'
import { Radio, AlertTriangle, Camera, Image as ImageIcon, ScrollText } from 'lucide-vue-next'
import type { CameraFeed } from '../../types/home'
import { useLocaleStore } from '../../stores/locale'
import { runViewTransition } from '../../utils/viewTransition'
import ScpSectionHeader from '../common/ScpSectionHeader.vue'

const localeStore = useLocaleStore()

const props = defineProps<{
  feeds: CameraFeed[]
}>()

// Bộ điều khiển chuyển đổi giữa các Camera giám sát (CCTV Feeds)
const activeCam = ref<CameraFeed>(props.feeds[0])

const selectCam = (cam: CameraFeed) => {
  if (activeCam.value?.id === cam.id) return
  runViewTransition(() => {
    activeCam.value = cam
  })
}

watch(() => props.feeds, (newFeeds) => {
  if (newFeeds && newFeeds.length > 0) {
    activeCam.value = newFeeds[0]
  }
}, { immediate: true })
</script>

<template>
  <!-- =========================================================================
       SECTION 3: KÊNH CAMERA GIÁM SÁT TRỰC TUYẾN & NHẬT KÝ THỰC ĐỊA (CCTV TERMINAL)
       ========================================================================= -->
  <section class="border border-backrooms-border bg-backrooms-surface/95 p-5 sm:p-6 space-y-6 shadow-[inset_0_1px_0_rgba(250,239,168,0.08)]">
    <ScpSectionHeader 
      :title="localeStore.t('KÊNH CAMERA GIÁM SÁT & NHẬT KÝ THỰC ĐỊA', 'SURVEILLANCE CAMERAS & FIELD LOGS')"
      :icon="Camera"
    />

    <!-- Khung Giám sát Camera Bên Trái (60%) & Lore Bên Phải (40%) -->
    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
      <!-- CỘT TRÁI: CAMERA VIEWPORT CHÍNH (60%) -->
      <div class="lg:col-span-3 flex flex-col space-y-3">
        <!-- Thanh chọn Camera góc nhìn -->
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-backrooms-border pb-2 text-sm sm:text-base">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="cam in feeds"
              :key="cam.id"
              @click="selectCam(cam)"
              class="tactile-btn px-3 py-1.5 border text-xs sm:text-sm font-mono cursor-pointer"
              :class="activeCam.id === cam.id 
                ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold shadow' 
                : 'border-backrooms-border bg-backrooms-dark text-gray-400 hover:text-white hover:border-gray-500'"
            >
              {{ cam.id }}
            </button>
          </div>
        </div>

        <!-- Màn hình CCTV Viewport (Tỉ lệ 16:9, không bị kéo giãn) -->
        <div class="relative w-full border-4 border-backrooms-carpet bg-black aspect-video overflow-hidden flex items-center justify-center shadow-2xl">
          <!-- Overlay Camera HUD Header (Smoky Tactical Glass pills) -->
          <div class="absolute top-3 left-3 px-2.5 py-1 tactical-hud-glass border border-backrooms-yellow/25 text-xs font-mono text-backrooms-yellow z-20 flex items-center gap-2">
            <Radio class="w-3.5 h-3.5 text-backrooms-rec animate-pulse" />
            <span>{{ localeStore.t('LUỒNG:', 'FEED:') }} {{ activeCam.id }} [{{ activeCam.status }}]</span>
          </div>
          <div class="absolute top-3 right-3 px-2.5 py-1 tactical-hud-glass border border-backrooms-border/80 text-xs font-mono text-gray-300 z-20 hidden sm:block">
            {{ localeStore.t('VỊ TRÍ:', 'LOC:') }} {{ activeCam.location }}
          </div>

          <!-- PLACEHOLDER HÌNH ẢNH CAMERA HOẶC ẢNH THẬT (Load animation mượt mà) -->
          <img 
            v-if="activeCam.imageUrl"
            :key="activeCam.id"
            :src="activeCam.imageUrl"
            :alt="activeCam.name"
            loading="eager"
            decoding="async"
            class="absolute inset-0 w-full h-full object-contain filter contrast-125 brightness-90 animate-load-image"
          />

          <div v-else class="w-full h-full bg-gradient-to-b from-[#2a2415] via-[#1a170f] to-[#0c0a07] flex flex-col items-center justify-center p-6 text-center space-y-3 relative group">
            <div class="w-24 h-24 sm:w-32 sm:h-32 border-2 border-dashed border-backrooms-yellow/40 rounded-none flex items-center justify-center text-backrooms-yellow/70 bg-black/40">
              <ImageIcon class="w-12 h-12 sm:w-16 sm:h-16 text-backrooms-yellow/60" />
            </div>
            
            <div class="space-y-1.5 z-10 max-w-lg">
              <span class="inline-block px-2.5 py-0.5 bg-backrooms-rec/80 text-white font-mono text-xs tracking-wider uppercase">
                {{ localeStore.t('ẢNH CHỤP CAMERA MẪU', 'CAMERA SNAPSHOT PLACEHOLDER') }}
              </span>
              <p class="text-xl sm:text-3xl font-classic font-bold text-backrooms-fluorescent">
                {{ activeCam.name }}
              </p>
              <p class="text-sm sm:text-base text-gray-300 font-mono">
                {{ activeCam.description }}
              </p>
              <p class="text-xs sm:text-sm text-backrooms-yellow font-mono pt-1">
                {{ activeCam.placeholderNote }}
              </p>
            </div>
          </div>


          <div class="absolute bottom-3 left-3 px-2 py-0.5 tactical-hud-glass border border-backrooms-border/60 text-[11px] text-gray-300 font-mono z-20">
            {{ localeStore.t('ĐỐI TƯỢNG: KANE', 'SUBJECT: KANE') }}
          </div>
          <div class="absolute bottom-3 right-3 px-2 py-0.5 tactical-hud-glass border border-backrooms-border/60 text-[11px] text-gray-300 font-mono tabular-nums z-20 hidden sm:block">
            60 FPS · 1080P ANALOG
          </div>
        </div>
      </div>

      <!-- CỘT PHẢI: LORE & NHẬT KÝ THỰC ĐỊA (40%, BÁM SÁT LÊN TRÊN) -->
      <div class="lg:col-span-2 border border-backrooms-border bg-backrooms-dark p-4 sm:p-5 flex flex-col space-y-4 shadow-xl max-h-[480px] lg:max-h-none lg:h-0 lg:min-h-full">
        <!-- Header của Hộp Lore -->
        <div class="border-b border-backrooms-border pb-3 space-y-1 shrink-0">
          <div class="flex items-center justify-between text-sm font-mono">
            <span class="flex items-center gap-1.5 text-backrooms-yellow font-bold uppercase">
              <ScrollText class="w-4 h-4 text-backrooms-yellow" />
              {{ localeStore.t('NHẬT KÝ KHẢO SÁT THỰC ĐỊA', 'FIELD SURVEY LOG') }}
            </span>
            <span class="px-2 py-0.5 bg-black/60 border border-backrooms-border text-xs text-backrooms-fluorescent">
              {{ activeCam.lore.clearanceLevel }}
            </span>
          </div>
          <div class="flex items-center justify-end text-xs sm:text-sm text-gray-400 font-mono">
            <span>{{ activeCam.lore.recordedDate }}</span>
          </div>
        </div>

        <!-- Khung nội dung Lore (Có thanh cuộn khi nội dung dài) -->
        <div 
          :key="activeCam.id" 
          class="flex-1 min-h-0 overflow-y-auto pr-2 retro-scrollbar space-y-3.5 text-sm sm:text-base font-mono text-gray-300 leading-relaxed animate-load-content"
        >
          <h3 class="font-bold font-classic text-base sm:text-lg text-backrooms-yellow uppercase tracking-wide">
            {{ activeCam.lore.title }}
          </h3>

          <!-- Các đoạn văn bản Lore -->
          <div class="space-y-2.5 text-gray-300">
            <p v-for="(para, pIdx) in activeCam.lore.content" :key="pIdx">
              {{ para }}
            </p>
          </div>

          <!-- Cảnh báo môi trường -->
          <div v-if="activeCam.lore.environmentWarning" class="p-2.5 bg-red-950/20 border-l-2 border-backrooms-rec text-red-300 space-y-1">
            <div class="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-backrooms-rec">
              <AlertTriangle class="w-4 h-4 shrink-0" />
              <span>{{ localeStore.t('CHỈ DẪN NGUY HIỂM:', 'HAZARD DIRECTIVE:') }}</span>
            </div>
            <p class="text-xs sm:text-sm text-gray-300">
              {{ activeCam.lore.environmentWarning }}
            </p>
          </div>

          <!-- Trích dẫn nhân chứng / người sống sót -->
          <div v-if="activeCam.lore.survivorNote" class="p-2.5 bg-black/40 border-l-2 border-backrooms-yellow text-backrooms-yellow-dim italic space-y-1">
            <p class="text-xs sm:text-sm leading-relaxed">
              {{ activeCam.lore.survivorNote }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
