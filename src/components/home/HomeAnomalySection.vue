<script setup lang="ts">
import { ref, computed } from 'vue'
import { ShieldAlert, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import type { AnomalyDossier } from '../../types/home'
import { useLocaleStore } from '../../stores/locale'
import ScpSectionHeader from '../common/ScpSectionHeader.vue'

const localeStore = useLocaleStore()

const props = defineProps<{
  dossiers: AnomalyDossier[]
}>()

// Phân trang và điều khiển Anomaly Dossiers (Mũi tên góc phải)
const dossierPage = ref(0)
const pageSize = 3
const totalDossierPages = computed(() => Math.ceil(props.dossiers.length / pageSize))

const currentDossiers = computed(() => {
  const start = dossierPage.value * pageSize
  return props.dossiers.slice(start, start + pageSize)
})

const prevDossierPage = () => {
  if (dossierPage.value > 0) {
    dossierPage.value--
  } else {
    dossierPage.value = totalDossierPages.value - 1
  }
}

const nextDossierPage = () => {
  if (dossierPage.value < totalDossierPages.value - 1) {
    dossierPage.value++
  } else {
    dossierPage.value = 0
  }
}

// Chuyển ảnh trong từng thẻ Anomaly Dossier
const activeImageIndices = ref<Record<string, number>>({})
const getActiveImageIndex = (dossierId: string) => activeImageIndices.value[dossierId] || 0

const prevCardImage = (dossierId: string, total: number) => {
  const current = activeImageIndices.value[dossierId] || 0
  activeImageIndices.value[dossierId] = current > 0 ? current - 1 : total - 1
}

const nextCardImage = (dossierId: string, total: number) => {
  const current = activeImageIndices.value[dossierId] || 0
  activeImageIndices.value[dossierId] = current < total - 1 ? current + 1 : 0
}
</script>

<template>
  <!-- =========================================================================
       SECTION 5: TÀI LIỆU CẢNH BÁO DỊ THƯỜNG (ANOMALY WARNING DOSSIERS)
       ========================================================================= -->
  <section class="border-2 border-backrooms-border bg-backrooms-surface p-6 space-y-6">
    <ScpSectionHeader 
      :title="localeStore.t('HỒ SƠ CƠ CHẾ SINH TỒN & THỰC THỂ DỊ THƯỜNG', 'SURVIVAL MECHANICS & ANOMALY DOSSIERS')"
      :icon="ShieldAlert"
      icon-color="text-backrooms-rec"
    >
      <template #actions>
        <!-- MŨI TÊN ĐIỀU HƯỚNG GÓC BÊN PHẢI -->
        <div class="flex items-center gap-2 font-mono text-sm">
          <span class="text-gray-400 text-xs sm:text-sm hidden sm:inline">
            {{ localeStore.t('TRANG', 'PAGE') }} {{ dossierPage + 1 }} / {{ totalDossierPages }}
          </span>
          <div class="flex items-center gap-1.5">
            <button 
              @click="prevDossierPage"
              class="px-2.5 py-1 bg-backrooms-dark border border-backrooms-border text-gray-300 hover:text-backrooms-yellow hover:border-backrooms-yellow transition cursor-pointer flex items-center justify-center gap-1"
              :title="localeStore.t('Hồ sơ trước', 'Previous dossier')"
            >
              <ChevronLeft class="w-4 h-4" />
              <span class="text-xs uppercase font-bold hidden md:inline">{{ localeStore.t('TRƯỚC', 'PREV') }}</span>
            </button>
            <button 
              @click="nextDossierPage"
              class="px-2.5 py-1 bg-backrooms-dark border border-backrooms-border text-gray-300 hover:text-backrooms-yellow hover:border-backrooms-yellow transition cursor-pointer flex items-center justify-center gap-1"
              :title="localeStore.t('Hồ sơ kế tiếp', 'Next dossier')"
            >
              <span class="text-xs uppercase font-bold hidden md:inline">{{ localeStore.t('TIẾP', 'NEXT') }}</span>
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>
      </template>
    </ScpSectionHeader>

    <!-- 3 Card Tính Năng theo trang hiện tại (Có hiệu ứng load mượt mà) -->
    <div :key="dossierPage" class="grid grid-cols-1 md:grid-cols-3 gap-6 animate-load-content">
      <div 
        v-for="dossier in currentDossiers"
        :key="dossier.id"
        class="border-2 border-backrooms-border bg-backrooms-dark p-4 flex flex-col justify-between space-y-4 hover:border-backrooms-yellow transition group"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span 
              class="px-2.5 py-0.5 font-mono text-xs uppercase tracking-wider whitespace-nowrap"
              :class="dossier.themeColor === 'rec' ? 'bg-backrooms-rec text-white' : 'bg-backrooms-carpet text-white'"
            >
              {{ dossier.categoryTag }}
            </span>
            <span class="text-xs sm:text-sm font-mono text-gray-400 whitespace-nowrap">{{ dossier.classification }}</span>
          </div>

          <h3 class="font-bold font-classic text-lg sm:text-xl tracking-wide group-hover:text-backrooms-yellow transition truncate"
              :class="dossier.themeColor === 'rec' ? 'text-red-400' : 'text-backrooms-fluorescent'"
              :title="dossier.title">
            {{ dossier.title }}
          </h3>

          <!-- Placeholder Hình Ảnh Minh Họa Gameplay kèm Mũi Tên Góc Phải -->
          <div class="relative w-full aspect-video border border-dashed border-backrooms-border-dim bg-black/60 flex flex-col items-center justify-center p-3 text-center overflow-hidden group">
            <!-- Ảnh tài liệu thật nếu có (Load animation mượt mà) -->
            <img 
              v-if="dossier.images && dossier.images[getActiveImageIndex(dossier.id)].imageUrl"
              :key="dossier.id + '-' + getActiveImageIndex(dossier.id)"
              :src="dossier.images[getActiveImageIndex(dossier.id)].imageUrl"
              :alt="dossier.title"
              loading="eager"
              decoding="async"
              class="absolute inset-0 w-full h-full object-cover animate-load-image"
            />

            <!-- Mũi tên góc bên phải trên hình ảnh để chuyển info/ảnh -->
            <div v-if="dossier.images && dossier.images.length > 1" class="absolute top-2 right-2 flex items-center gap-1 z-10">
              <span class="text-[11px] font-mono text-gray-300 bg-black/90 px-1.5 py-0.5 border border-backrooms-border">
                {{ getActiveImageIndex(dossier.id) + 1 }}/{{ dossier.images.length }}
              </span>
              <button 
                @click.stop="prevCardImage(dossier.id, dossier.images.length)" 
                class="p-1 bg-black/90 border border-backrooms-border hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow transition cursor-pointer"
                :title="localeStore.t('Ảnh trước', 'Previous image')"
              >
                <ChevronLeft class="w-3.5 h-3.5" />
              </button>
              <button 
                @click.stop="nextCardImage(dossier.id, dossier.images.length)" 
                class="p-1 bg-black/90 border border-backrooms-border hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow transition cursor-pointer"
                :title="localeStore.t('Ảnh tiếp theo', 'Next image')"
              >
                <ChevronRight class="w-3.5 h-3.5" />
              </button>
            </div>

            <!-- Placeholder nếu chưa có ảnh -->
            <template v-if="!dossier.images || !dossier.images[getActiveImageIndex(dossier.id)].imageUrl">
              <span class="text-xs text-gray-400 font-mono block">
                {{ dossier.images ? dossier.images[getActiveImageIndex(dossier.id)].title : dossier.imageTitle }}
              </span>
              <span class="text-xs sm:text-sm text-backrooms-yellow font-mono font-bold">
                {{ dossier.images ? dossier.images[getActiveImageIndex(dossier.id)].placeholder : dossier.imagePlaceholder }}
              </span>
            </template>
          </div>

          <p class="text-sm sm:text-base text-gray-300 leading-relaxed font-mono">
            {{ dossier.description }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
