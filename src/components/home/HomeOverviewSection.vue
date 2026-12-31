<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { 
  Download, 
  ShoppingBag, 
  ChevronRight,
  Image as ImageIcon,
  Gamepad2,
  FileText
} from 'lucide-vue-next'
import type { GameOverviewData, GameplayScreen } from '../../types/home'
import { useLocaleStore } from '../../stores/locale'
import { useToastStore } from '../../stores/toast'
import { runViewTransition } from '../../utils/viewTransition'
import RetroButton from '../common/RetroButton.vue'

const localeStore = useLocaleStore()
const toastStore = useToastStore()

defineProps<{
  overview: GameOverviewData
  screens: GameplayScreen[]
}>()

// Bộ điều khiển Tab Giới thiệu (Intro vs Gameplay)
const activeOverviewTab = ref<'intro' | 'gameplay'>('intro')

// Bộ điều khiển Showcase Gameplay
const activeGameplayIndex = ref(0)

const switchOverviewTab = (tab: 'intro' | 'gameplay') => {
  if (activeOverviewTab.value === tab) return
  runViewTransition(() => {
    activeOverviewTab.value = tab
  })
}

const selectGameplayScreen = (idx: number) => {
  if (activeGameplayIndex.value === idx) return
  runViewTransition(() => {
    activeGameplayIndex.value = idx
  })
}

const handleDownloadAlert = () => {
  toastStore.info(
    localeStore.t(
      'Tệp thực thi Client Standalone đang được đóng gói. Vui lòng kiểm tra lại trong bản cập nhật sắp tới.',
      'Standalone Client executable is being packaged. Please check back in the upcoming release.'
    ),
    localeStore.t('HỆ THỐNG PHÁT HÀNH CLIENT', 'CLIENT DISTRIBUTION')
  )
}
</script>

<template>
  <!-- =========================================================================
       SECTION 2: GIỚI THIỆU TỔNG QUAN THE EMPTY ROOM & GAMEPLAY SHOWCASE
       ========================================================================= -->
  <section class="border border-backrooms-border bg-backrooms-surface/95 p-5 sm:p-8 space-y-8 shadow-[inset_0_1px_0_rgba(250,239,168,0.08)]">
    <!-- Title Banner -->
    <div class="text-center">
      <h1 class="text-4xl sm:text-6xl lg:text-7xl font-classic font-bold tracking-wider text-backrooms-fluorescent drop-shadow uppercase animate-fluorescent">
        THE EMPTY ROOM
      </h1>
    </div>

    <!-- Khối Giới Thiệu Gameplay 2 Cột: Giới thiệu / Lore / Gameplay bên trái + Showcase hình ảnh bên phải -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <!-- Cột Trái: Giới thiệu Game, Bối Cảnh Lore & Lối Chơi Gameplay (Tabs Tương Tác) (5/12 cột) -->
      <div class="lg:col-span-5 border border-backrooms-border bg-backrooms-dark p-5 flex flex-col justify-between space-y-4 shadow-xl">
        <div class="space-y-4">
          <!-- Tabs chuyển đổi giữa Giới thiệu Game & Lối chơi Gameplay -->
          <div class="border-b border-backrooms-border pb-3 flex items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <button
                @click="switchOverviewTab('intro')"
                class="tactile-btn px-3.5 py-2 border text-sm font-mono uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
                :class="activeOverviewTab === 'intro' 
                  ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold shadow' 
                  : 'border-backrooms-border bg-black/60 text-gray-400 hover:text-white'"
              >
                <FileText class="w-4 h-4" />
                <span>{{ localeStore.t('GIỚI THIỆU GAME', 'GAME OVERVIEW') }}</span>
              </button>
              <button
                @click="switchOverviewTab('gameplay')"
                class="tactile-btn px-3.5 py-2 border text-sm font-mono uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
                :class="activeOverviewTab === 'gameplay' 
                  ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold shadow' 
                  : 'border-backrooms-border bg-black/60 text-gray-400 hover:text-white'"
              >
                <Gamepad2 class="w-4 h-4" />
                <span>{{ localeStore.t('LỐI CHƠI & CƠ CHẾ', 'GAMEPLAY & MECHANICS') }}</span>
              </button>
            </div>

          </div>

          <!-- NỘI DUNG 1: GIỚI THIỆU GAME & BỐI CẢNH LORE NGẮN GỌN (Khi tab = 'intro') -->
          <div v-if="activeOverviewTab === 'intro'" :key="'intro'" class="space-y-4 text-sm sm:text-base font-mono text-gray-300 leading-relaxed animate-load-content">
            <div class="space-y-1">
              <span class="text-backrooms-yellow font-bold uppercase tracking-wide block font-classic text-base sm:text-lg">
                {{ overview.intro.subtitle }}
              </span>
            </div>

            <div class="space-y-2.5 text-gray-300">
              <p v-for="(p, pIdx) in overview.intro.paragraphs" :key="pIdx">
                {{ p }}
              </p>
            </div>

            <!-- Bencho Bento Mini-Grid cho các điểm nhấn chính -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div 
                v-for="(item, hIdx) in overview.intro.highlights" 
                :key="hIdx"
                class="p-3 bg-black/55 border border-backrooms-border/70 space-y-1 hover:border-backrooms-yellow/40 transition-colors"
                :class="hIdx === 0 && overview.intro.highlights.length % 2 === 1 ? 'sm:col-span-2 bg-backrooms-surface/40 border-backrooms-yellow/30' : ''"
              >
                <span class="text-[11px] font-bold text-backrooms-yellow uppercase tracking-wider block">
                  {{ item.label }}
                </span>
                <span class="text-xs sm:text-sm text-gray-200 block leading-snug">
                  {{ item.value }}
                </span>
              </div>
            </div>

            <!-- Bối cảnh & Lore rút gọn -->
            <div class="pt-2.5 border-t border-backrooms-border/60 space-y-1.5">
              <span class="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                {{ localeStore.t('[ BỐI CẢNH & CỐT TRUYỆN ]', '[ BACKGROUND & LORE ]') }}
              </span>
              <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
                {{ overview.intro.loreSummary }}
              </p>
            </div>
          </div>

          <!-- NỘI DUNG 2: LỐI CHƠI & GAMEPLAY (Khi tab = 'gameplay') -->
          <div v-else :key="'gameplay'" class="space-y-4 text-sm sm:text-base font-mono text-gray-300 leading-relaxed animate-load-content">
            <div class="space-y-1.5">
              <span class="text-backrooms-yellow font-bold uppercase tracking-wide block font-classic text-base sm:text-lg">
                {{ overview.gameplay.subtitle }}
              </span>
              <p class="text-gray-300 text-sm sm:text-base leading-relaxed">
                {{ overview.gameplay.lead }}
              </p>
            </div>

            <!-- 4 Trụ cột gameplay -->
            <div class="space-y-2.5 pt-1">
              <div class="space-y-2.5">
                <div 
                  v-for="(pillar, pIdx) in overview.gameplay.pillars" 
                  :key="pIdx"
                  class="p-2.5 bg-black/40 border border-backrooms-border/80 space-y-1 hover:border-backrooms-yellow/60 transition"
                >
                  <span class="text-sm font-bold text-backrooms-fluorescent flex items-center gap-1.5">
                    <span class="w-1.5 h-1.5 bg-backrooms-yellow"></span>
                    {{ pillar.title }}
                  </span>
                  <p class="text-xs sm:text-sm text-gray-400 leading-normal">
                    {{ pillar.desc }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Ghi chú cơ chế bổ trợ -->
            <div class="pt-2.5 border-t border-backrooms-border/60 space-y-2">
              <span class="text-xs text-gray-400 uppercase block font-bold">{{ localeStore.t('CƠ CHẾ SINH TỒN BỔ TRỢ:', 'SUPPORTING SURVIVAL MECHANICS:') }}</span>
              <ul class="space-y-1.5 text-xs sm:text-sm text-gray-300">
                <li v-for="(mech, mIdx) in overview.gameplay.mechanicsNotes" :key="mIdx" class="flex items-start gap-1.5">
                  <ChevronRight class="w-3.5 h-3.5 text-backrooms-yellow shrink-0 mt-0.5" />
                  <span>{{ mech }}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Cột Phải: Gameplay Visual Showcase / Image Player (7/12 cột) -->
      <div class="lg:col-span-7 border border-backrooms-border bg-backrooms-dark p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xl">
        <!-- Header của Khung Ảnh Showcase -->
        <div class="border-b border-backrooms-border pb-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2 text-sm font-mono">
            <ImageIcon class="w-4 h-4 text-backrooms-yellow" />
            <span class="font-bold text-gray-200 uppercase">{{ localeStore.t('HÌNH ẢNH TRONG GAME:', 'IN-GAME GAMEPLAY SCREENSHOTS:') }}</span>
          </div>
        </div>

        <!-- Màn hình xem ảnh gameplay chính lớn -->
        <div class="relative w-full aspect-video border-2 border-backrooms-border bg-black/90 flex flex-col items-center justify-center overflow-hidden group cursor-pointer">
          <!-- Ảnh thật (Nếu có imageUrl - không phóng to, có animation load mượt mà) -->
          <img 
            v-if="screens[activeGameplayIndex].imageUrl"
            :key="activeGameplayIndex"
            :src="screens[activeGameplayIndex].imageUrl"
            :alt="screens[activeGameplayIndex].title"
            loading="eager"
            decoding="async"
            class="absolute inset-0 w-full h-full object-cover animate-load-image"
          />

          <!-- Dải Smoky Glass HUD caption nằm sát dưới đáy hình khi hover -->
          <div 
            v-if="screens[activeGameplayIndex].imageUrl"
            class="absolute inset-x-3 bottom-3 tactical-hud-glass border border-backrooms-yellow/25 py-2.5 px-3.5 text-left z-10 space-y-1 opacity-0 group-hover:opacity-100 transition-opacity duration-250 pointer-events-none"
          >
            <div class="flex items-center gap-2">
              <span class="inline-block px-2 py-0.5 bg-backrooms-rec/90 text-white font-mono text-[11px] tracking-wider uppercase">
                {{ screens[activeGameplayIndex].tag }}
              </span>
              <h3 class="text-sm sm:text-base font-classic font-bold text-white drop-shadow">
                {{ screens[activeGameplayIndex].title }}
              </h3>
            </div>
            <p class="text-xs sm:text-sm text-gray-300 font-mono line-clamp-1">
              {{ screens[activeGameplayIndex].description }}
            </p>
          </div>

          <!-- Khung Placeholder mặc định (Nếu chưa có ảnh - tĩnh, không animation giật lag) -->
          <div v-else class="flex flex-col items-center justify-center p-6 text-center space-y-2">
            <div class="w-16 h-16 border border-dashed border-backrooms-yellow/40 flex items-center justify-center text-backrooms-yellow/70 bg-black/60">
              <ImageIcon class="w-8 h-8 text-backrooms-yellow/60" />
            </div>
            <div class="space-y-1 z-10 max-w-md">
              <span class="inline-block px-2 py-0.5 bg-backrooms-rec/80 text-white font-mono text-[11px] tracking-wider uppercase">
                {{ localeStore.t('XEM TRƯỚC HÌNH ẢNH TRONG GAME', 'IN-GAME SCREENSHOT / FOOTAGE PREVIEW') }}
              </span>
              <h3 class="text-lg sm:text-xl font-classic font-bold text-backrooms-fluorescent">
                {{ screens[activeGameplayIndex].title }}
              </h3>
              <p class="text-sm sm:text-base text-gray-300 font-mono">
                {{ screens[activeGameplayIndex].description }}
              </p>
              <p class="text-xs sm:text-sm text-backrooms-yellow font-mono pt-0.5">
                {{ screens[activeGameplayIndex].placeholder }}
              </p>
            </div>
          </div>
        </div>

        <!-- 4 Thumbnail nhỏ phía dưới để chọn ảnh xem -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <button
            v-for="(screen, sIdx) in screens"
            :key="screen.id"
            @click="selectGameplayScreen(sIdx)"
            class="tactile-btn p-2.5 border text-left cursor-pointer flex flex-col justify-between space-y-1"
            :class="activeGameplayIndex === sIdx
              ? 'border-backrooms-yellow bg-backrooms-yellow/15 text-white'
              : 'border-backrooms-border bg-black/40 text-gray-400 hover:border-gray-500 hover:text-gray-200'"
          >
            <span class="text-[11px] font-mono text-backrooms-yellow block uppercase tabular-nums">
              0{{ sIdx + 1 }}. {{ screen.tag }}
            </span>
            <span class="text-xs sm:text-sm font-mono font-bold leading-tight line-clamp-1">
              {{ screen.title }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Cụm Nút Kêu Gọi Hành Động (Tái sử dụng RetroButton) -->
    <div class="flex flex-wrap items-center justify-center gap-4 pt-2">
      <RetroButton 
        variant="bevel"
        @click="handleDownloadAlert"
      >
        <Download class="w-4 h-4 text-backrooms-rec" />
        <span>{{ localeStore.t('TẢI THE EMPTY ROOM', 'DOWNLOAD THE EMPTY ROOM') }}</span>
      </RetroButton>

      <RouterLink to="/store">
        <RetroButton variant="dark">
          <ShoppingBag class="w-4 h-4 text-backrooms-yellow" />
          <span>{{ localeStore.t('TRUY CẬP CỬA HÀNG VẬT TƯ', 'VISIT SUPPLY STORE') }}</span>
        </RetroButton>
      </RouterLink>
    </div>
  </section>
</template>
