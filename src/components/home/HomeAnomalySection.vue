<script setup lang="ts">
import { ref, computed } from 'vue'
import { ShieldAlert, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import type { AnomalyDossier } from '../../types/home'
import { useLocaleStore } from '../../stores/locale'
import { runViewTransition } from '../../utils/viewTransition'
import { usePointerGlow } from '../../composables/usePointerGlow'
import ScpSectionHeader from '../common/ScpSectionHeader.vue'

const localeStore = useLocaleStore()
const { onPointerMove, onPointerLeave } = usePointerGlow()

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

const featuredDossier = computed(() => currentDossiers.value[0] || null)
const secondaryDossiers = computed(() => currentDossiers.value.slice(1))

const prevDossierPage = () => {
  runViewTransition(() => {
    if (dossierPage.value > 0) {
      dossierPage.value--
    } else {
      dossierPage.value = totalDossierPages.value - 1
    }
  })
}

const nextDossierPage = () => {
  runViewTransition(() => {
    if (dossierPage.value < totalDossierPages.value - 1) {
      dossierPage.value++
    } else {
      dossierPage.value = 0
    }
  })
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
  <section class="border border-backrooms-border bg-backrooms-surface/95 p-5 sm:p-6 space-y-6 shadow-[inset_0_1px_0_rgba(250,239,168,0.08)]">
    <ScpSectionHeader 
      :title="localeStore.t('HỒ SƠ CƠ CHẾ SINH TỒN & THỰC THỂ DỊ THƯỜNG', 'SURVIVAL MECHANICS & ANOMALY DOSSIERS')"
      :icon="ShieldAlert"
      icon-color="text-backrooms-rec"
    >
      <template #actions>
        <!-- MŨI TÊN ĐIỀU HƯỚNG GÓC BÊN PHẢI -->
        <div class="flex items-center gap-2 font-mono text-sm">
          <span class="text-gray-400 text-xs sm:text-sm hidden sm:inline tabular-nums">
            {{ localeStore.t('TRANG', 'PAGE') }} {{ dossierPage + 1 }} / {{ totalDossierPages }}
          </span>
          <div class="flex items-center gap-1.5">
            <button 
              @click="prevDossierPage"
              class="tactile-btn px-2.5 py-1 bg-backrooms-dark border border-backrooms-border text-gray-300 hover:text-backrooms-yellow hover:border-backrooms-yellow cursor-pointer flex items-center justify-center gap-1"
              :title="localeStore.t('Hồ sơ trước', 'Previous dossier')"
            >
              <ChevronLeft class="w-4 h-4" />
              <span class="text-xs uppercase font-bold hidden md:inline">{{ localeStore.t('TRƯỚC', 'PREV') }}</span>
            </button>
            <button 
              @click="nextDossierPage"
              class="tactile-btn px-2.5 py-1 bg-backrooms-dark border border-backrooms-border text-gray-300 hover:text-backrooms-yellow hover:border-backrooms-yellow cursor-pointer flex items-center justify-center gap-1"
              :title="localeStore.t('Hồ sơ kế tiếp', 'Next dossier')"
            >
              <span class="text-xs uppercase font-bold hidden md:inline">{{ localeStore.t('TIẾP', 'NEXT') }}</span>
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>
      </template>
    </ScpSectionHeader>

    <!-- Bencho Bento Grid bất đối xứng: 1 Hồ sơ Trọng tâm (7/12) + 2 Hồ sơ Phụ xếp tầng (5/12) -->
    <div :key="dossierPage" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-load-content">
      <!-- Featured Dossier Card (7 cols) -->
      <article
        v-if="featuredDossier"
        class="pointer-glow-card lg:col-span-7 border border-backrooms-border bg-backrooms-dark p-5 flex flex-col justify-between gap-4 hover:border-backrooms-yellow/80 transition-colors group overflow-hidden"
        @mousemove="onPointerMove"
        @mouseleave="onPointerLeave"
      >
        <div class="space-y-3.5 relative z-10 flex-1 flex flex-col">
          <div class="flex items-center justify-between gap-2">
            <span
              class="px-2.5 py-0.5 font-mono text-xs uppercase tracking-wider whitespace-nowrap font-bold"
              :class="featuredDossier.themeColor === 'rec' ? 'bg-backrooms-rec text-white' : 'bg-backrooms-carpet text-white'"
            >
              {{ featuredDossier.categoryTag }}
            </span>
            <span class="text-xs font-mono text-gray-400 whitespace-nowrap tabular-nums">{{ featuredDossier.classification }}</span>
          </div>

          <h3
            class="font-bold font-classic text-xl sm:text-2xl tracking-wide group-hover:text-backrooms-yellow transition-colors"
            :class="featuredDossier.themeColor === 'rec' ? 'text-red-400' : 'text-backrooms-fluorescent'"
          >
            {{ featuredDossier.title }}
          </h3>

          <div class="relative w-full aspect-video border border-backrooms-border bg-black/70 flex flex-col items-center justify-center p-3 text-center overflow-hidden">
            <img
              v-if="featuredDossier.images && featuredDossier.images[getActiveImageIndex(featuredDossier.id)].imageUrl"
              :key="featuredDossier.id + '-' + getActiveImageIndex(featuredDossier.id)"
              :src="featuredDossier.images[getActiveImageIndex(featuredDossier.id)].imageUrl"
              :alt="featuredDossier.title"
              loading="eager"
              decoding="async"
              class="absolute inset-0 w-full h-full object-cover animate-load-image"
            />

            <div v-if="featuredDossier.images && featuredDossier.images.length > 1" class="absolute top-2.5 right-2.5 flex items-center gap-1 z-10">
              <span class="text-[11px] font-mono tabular-nums text-gray-200 tactical-hud-glass px-2 py-0.5 border border-backrooms-border">
                {{ getActiveImageIndex(featuredDossier.id) + 1 }}/{{ featuredDossier.images.length }}
              </span>
              <button
                @click.stop="prevCardImage(featuredDossier.id, featuredDossier.images.length)"
                class="tactile-btn p-1 tactical-hud-glass border border-backrooms-border hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow cursor-pointer"
                :title="localeStore.t('Ảnh trước', 'Previous image')"
              >
                <ChevronLeft class="w-3.5 h-3.5" />
              </button>
              <button
                @click.stop="nextCardImage(featuredDossier.id, featuredDossier.images.length)"
                class="tactile-btn p-1 tactical-hud-glass border border-backrooms-border hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow cursor-pointer"
                :title="localeStore.t('Ảnh tiếp theo', 'Next image')"
              >
                <ChevronRight class="w-3.5 h-3.5" />
              </button>
            </div>

            <template v-if="!featuredDossier.images || !featuredDossier.images[getActiveImageIndex(featuredDossier.id)].imageUrl">
              <span class="text-xs text-gray-400 font-mono block">
                {{ featuredDossier.images ? featuredDossier.images[getActiveImageIndex(featuredDossier.id)].title : featuredDossier.imageTitle }}
              </span>
              <span class="text-xs sm:text-sm text-backrooms-yellow font-mono font-bold">
                {{ featuredDossier.images ? featuredDossier.images[getActiveImageIndex(featuredDossier.id)].placeholder : featuredDossier.imagePlaceholder }}
              </span>
            </template>
          </div>

          <p class="text-sm sm:text-base text-gray-300 leading-relaxed font-mono pt-1">
            {{ featuredDossier.description }}
          </p>
        </div>
      </article>

      <!-- Secondary Stacked Dossiers (5 cols) -->
      <div v-if="secondaryDossiers.length > 0" class="lg:col-span-5 flex flex-col gap-5">
        <article
          v-for="dossier in secondaryDossiers"
          :key="dossier.id"
          class="pointer-glow-card flex-1 border border-backrooms-border bg-backrooms-dark p-4 flex flex-col justify-between gap-3 hover:border-backrooms-yellow/80 transition-colors group overflow-hidden"
          @mousemove="onPointerMove"
          @mouseleave="onPointerLeave"
        >
          <div class="space-y-2.5 relative z-10">
            <div class="flex items-center justify-between gap-2">
              <span
                class="px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider whitespace-nowrap font-bold"
                :class="dossier.themeColor === 'rec' ? 'bg-backrooms-rec text-white' : 'bg-backrooms-carpet text-white'"
              >
                {{ dossier.categoryTag }}
              </span>
              <span class="text-xs font-mono text-gray-400 whitespace-nowrap tabular-nums">{{ dossier.classification }}</span>
            </div>

            <h3
              class="font-bold font-classic text-lg tracking-wide group-hover:text-backrooms-yellow transition-colors truncate"
              :class="dossier.themeColor === 'rec' ? 'text-red-400' : 'text-backrooms-fluorescent'"
              :title="dossier.title"
            >
              {{ dossier.title }}
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div class="sm:col-span-5 relative w-full aspect-video sm:aspect-[4/3] border border-backrooms-border bg-black/70 flex flex-col items-center justify-center p-2 text-center overflow-hidden shrink-0">
                <img
                  v-if="dossier.images && dossier.images[getActiveImageIndex(dossier.id)].imageUrl"
                  :key="dossier.id + '-' + getActiveImageIndex(dossier.id)"
                  :src="dossier.images[getActiveImageIndex(dossier.id)].imageUrl"
                  :alt="dossier.title"
                  loading="eager"
                  decoding="async"
                  class="absolute inset-0 w-full h-full object-cover animate-load-image"
                />

                <div v-if="dossier.images && dossier.images.length > 1" class="absolute top-1.5 right-1.5 flex items-center gap-0.5 z-10">
                  <button
                    @click.stop="prevCardImage(dossier.id, dossier.images.length)"
                    class="tactile-btn p-0.5 tactical-hud-glass border border-backrooms-border hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow cursor-pointer"
                    :title="localeStore.t('Ảnh trước', 'Previous image')"
                  >
                    <ChevronLeft class="w-3 h-3" />
                  </button>
                  <button
                    @click.stop="nextCardImage(dossier.id, dossier.images.length)"
                    class="tactile-btn p-0.5 tactical-hud-glass border border-backrooms-border hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow cursor-pointer"
                    :title="localeStore.t('Ảnh tiếp theo', 'Next image')"
                  >
                    <ChevronRight class="w-3 h-3" />
                  </button>
                </div>

                <template v-if="!dossier.images || !dossier.images[getActiveImageIndex(dossier.id)].imageUrl">
                  <span class="text-[11px] text-backrooms-yellow font-mono font-bold">
                    {{ dossier.images ? dossier.images[getActiveImageIndex(dossier.id)].placeholder : dossier.imagePlaceholder }}
                  </span>
                </template>
              </div>

              <p class="sm:col-span-7 text-xs sm:text-sm text-gray-300 leading-relaxed font-mono line-clamp-4">
                {{ dossier.description }}
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
