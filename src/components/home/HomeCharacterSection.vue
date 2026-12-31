<script setup lang="ts">
import { ref, watch } from 'vue'
import { Users, ChevronRight } from 'lucide-vue-next'
import type { GameCharacter } from '../../types/home'
import { useLocaleStore } from '../../stores/locale'
import { runViewTransition } from '../../utils/viewTransition'
import ScpSectionHeader from '../common/ScpSectionHeader.vue'

const localeStore = useLocaleStore()

const props = defineProps<{
  characters: GameCharacter[]
}>()

// Bộ điều khiển chuyển đổi giữa các Nhân vật (Character Dossiers)
const activeCharacter = ref<GameCharacter>(props.characters[0])

const selectCharacter = (char: GameCharacter) => {
  if (activeCharacter.value?.id === char.id) return
  runViewTransition(() => {
    activeCharacter.value = char
  })
}

watch(() => props.characters, (newChars) => {
  if (newChars && newChars.length > 0) {
    activeCharacter.value = newChars[0]
  }
}, { immediate: true })
</script>

<template>
  <!-- =========================================================================
       SECTION 4: HỒ SƠ ĐỐI TƯỢNG & THỰC THỂ (CHARACTER & ENTITY ARCHIVES)
       ========================================================================= -->
  <section class="border border-backrooms-border bg-backrooms-surface/95 p-5 sm:p-6 space-y-6 shadow-[inset_0_1px_0_rgba(250,239,168,0.08)]">
    <ScpSectionHeader 
      :title="localeStore.t('HỒ SƠ ĐỐI TƯỢNG & THỰC THỂ HIỆN HỮU', 'CHARACTER & ENTITY DOSSIERS')"
      :icon="Users"
    />

    <!-- Danh sách tab chọn nhân vật -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="char in characters"
        :key="char.id"
        @click="selectCharacter(char)"
        class="tactile-btn px-4 py-2 border text-sm sm:text-base font-mono uppercase tracking-wider cursor-pointer flex items-center gap-2"
        :class="activeCharacter.id === char.id
          ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold shadow-md'
          : 'border-backrooms-border bg-backrooms-dark text-gray-400 hover:text-white hover:border-gray-500'"
      >
        <span class="w-2.5 h-2.5 rounded-full" :class="activeCharacter.id === char.id ? 'bg-black' : 'bg-backrooms-yellow'"></span>
        <span>{{ char.name }}</span>
        <span class="text-xs opacity-85 font-normal">({{ char.role }})</span>
      </button>
    </div>

    <!-- Khung Chi tiết Nhân vật được chọn -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
      <!-- Cột Trái: Avatar Polaroid / Surveillance Portrait -->
      <div class="md:col-span-4 lg:col-span-3 border border-backrooms-border bg-backrooms-dark p-4 flex flex-col items-center text-center space-y-4">
        <!-- Khung ảnh Polaroid -->
        <div class="w-full aspect-[4/5] border-2 border-dashed border-backrooms-yellow/40 bg-black/70 flex flex-col items-center justify-center p-3 text-center relative group overflow-hidden">
          <!-- Ảnh thẻ nhân sự thật (Load animation mượt mà) -->
          <img 
            v-if="activeCharacter.avatarUrl"
            :key="activeCharacter.id"
            :src="activeCharacter.avatarUrl"
            :alt="activeCharacter.name"
            loading="eager"
            decoding="async"
            class="absolute inset-0 w-full h-full object-cover animate-load-image"
          />

          <!-- Placeholder khi chưa có ảnh (Tĩnh, mượt mà) -->
          <template v-else>
            <Users class="w-16 h-16 text-backrooms-yellow/40 mb-2" />
            <span class="text-sm font-mono text-backrooms-yellow font-bold leading-tight">
              {{ activeCharacter.avatarPlaceholder }}
            </span>
          </template>

          <div class="absolute top-2 left-2 px-2 py-0.5 bg-black/80 border border-backrooms-border text-[11px] font-mono text-gray-300 z-10">
            #TER-ID: {{ activeCharacter.id.toUpperCase() }}
          </div>
        </div>

        <!-- Metadata nhanh -->
        <div class="w-full space-y-2.5 text-xs sm:text-sm font-mono text-left pt-2 border-t border-backrooms-border/60">
          <div>
            <span class="text-gray-400 text-xs block uppercase">{{ localeStore.t('TRẠNG THÁI:', 'STATUS:') }}</span>
            <span class="text-backrooms-yellow font-bold text-sm">{{ activeCharacter.status }}</span>
          </div>
          <div>
            <span class="text-gray-400 text-xs block uppercase">{{ localeStore.t('MỨC ĐỘ NGUY HIỂM:', 'THREAT LEVEL:') }}</span>
            <span class="text-red-400 font-bold text-sm">{{ activeCharacter.threatLevel }}</span>
          </div>
          <div>
            <span class="text-gray-400 text-xs block uppercase">{{ localeStore.t('TRỰC THUỘC:', 'AFFILIATION:') }}</span>
            <span class="text-gray-300">{{ activeCharacter.affiliation }}</span>
          </div>
        </div>
      </div>

      <!-- Cột Phải: Dossier Chi tiết của Nhân vật (Có animation load nhẹ) -->
      <div 
        :key="activeCharacter.id" 
        class="md:col-span-8 lg:col-span-9 border border-backrooms-border bg-backrooms-dark p-5 sm:p-6 flex flex-col justify-between space-y-5 animate-load-content"
      >
        <!-- Header Profile -->
        <div class="border-b border-backrooms-border pb-3 space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-2xl sm:text-3xl font-bold font-classic text-backrooms-fluorescent tracking-wide">
              {{ activeCharacter.name }}
            </h2>
            <span class="px-3 py-1 bg-backrooms-carpet text-white text-xs sm:text-sm font-mono uppercase tracking-wider">
              {{ activeCharacter.role }}
            </span>
          </div>
          <p class="text-xs sm:text-sm text-backrooms-yellow font-mono">
            {{ localeStore.t('MÃ ĐỊNH DANH:', 'CODENAME:') }} {{ activeCharacter.codename }}
          </p>
        </div>

        <!-- Trích dẫn đại diện -->
        <div class="p-3.5 bg-black/50 border-l-2 border-backrooms-yellow italic font-classic text-base sm:text-lg text-gray-200">
          {{ activeCharacter.quote }}
        </div>

        <!-- Tóm lược lý lịch -->
        <div class="space-y-1.5 text-sm sm:text-base font-mono">
          <span class="text-gray-400 font-bold uppercase tracking-wider block text-xs sm:text-sm">
            {{ localeStore.t('[ TỔNG QUAN ĐỐI TƯỢNG ]', '[ SUBJECT OVERVIEW ]') }}
          </span>
          <p class="text-gray-300 leading-relaxed">
            {{ activeCharacter.summary }}
          </p>
        </div>

        <!-- Trích lục hồ sơ mật (Dossier points) -->
        <div class="space-y-2 text-sm sm:text-base font-mono">
          <span class="text-backrooms-yellow font-bold uppercase tracking-wider block text-xs sm:text-sm">
            {{ localeStore.t('[ TRÍCH LỤC HỒ SƠ LƯU TRỮ ]', '[ ARCHIVED DOSSIER EXTRACTS ]') }}
          </span>
          <ul class="space-y-2 text-gray-300">
            <li v-for="(point, idx) in activeCharacter.dossier" :key="idx" class="flex items-start gap-2">
              <ChevronRight class="w-4 h-4 text-backrooms-yellow shrink-0 mt-0.5" />
              <span>{{ point }}</span>
            </li>
          </ul>
        </div>

        <!-- Đặc điểm nhận dạng / Đặc tính -->
        <div class="pt-3 border-t border-backrooms-border/60 text-xs sm:text-sm font-mono">
          <span class="text-gray-400 text-xs uppercase block mb-1.5 font-bold">{{ localeStore.t('ĐẶC ĐIỂM NHẬN DẠNG / ĐẶC TÍNH:', 'KEY TRAITS & CHARACTERISTICS:') }}</span>
          <div class="flex flex-wrap gap-2">
            <span 
              v-for="(trait, tIdx) in activeCharacter.keyTraits" 
              :key="tIdx"
              class="px-3 py-1 bg-black/60 border border-backrooms-border text-gray-300 text-xs sm:text-sm"
            >
              {{ trait }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
