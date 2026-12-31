<script setup lang="ts">
import { ref, computed } from 'vue'
import { Shirt, Search, ShieldAlert, Ticket } from 'lucide-vue-next'
import type { StoreItem, CheckoutPayload } from '../../types/store'
import { formatVND } from '../../utils/formatters'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import { useLocaleStore } from '../../stores/locale'
import { usePointerGlow } from '../../composables/usePointerGlow'

const localeStore = useLocaleStore()
const { onPointerMove, onPointerLeave } = usePointerGlow()

const props = defineProps<{
  catalogItems: StoreItem[]
  ticketCount?: number
}>()

const emit = defineEmits<{
  (e: 'inspect', item: StoreItem): void
  (e: 'buy', payload: CheckoutPayload): void
  (e: 'openRedeem', itemKey?: string): void
}>()

const searchQuery = ref('')

const filteredItems = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return props.catalogItems.filter(item =>
    item.name.toLowerCase().includes(q) ||
    item.description.toLowerCase().includes(q) ||
    (item.itemKey || '').toLowerCase().includes(q)
  )
})
</script>

<template>
  <!-- =========================================================================
       DANH MỤC SKIN TRANG PHỤC NHÂN VẬT (CHARACTER SKINS ONLY)
       ========================================================================= -->
  <section class="space-y-6">
    <div class="border-b-2 border-backrooms-border pb-3 flex flex-wrap items-center justify-between gap-4">
      <h2 class="text-xl sm:text-2xl font-bold font-classic text-white tracking-wider uppercase flex items-center gap-2">
        <Shirt class="w-5 h-5 text-backrooms-yellow" />
        <span>{{ localeStore.t('BỘ SƯU TẬP TRANG PHỤC NHÂN VẬT', 'CHARACTER SKIN COLLECTION') }}</span>
      </h2>

      <!-- Bộ Lọc, Tìm Kiếm & Nút Đổi Mã Quà Tặng -->
      <div class="flex flex-wrap items-center gap-3">
        <!-- Nút Đổi Nhân Vật Bằng Vé (hiển thị số vé hiện có, không dùng mã code) -->
        <button
          type="button"
          @click="emit('openRedeem')"
          class="tactile-btn relative px-3.5 py-2 border border-backrooms-yellow bg-backrooms-dark hover:bg-backrooms-yellow hover:text-black text-backrooms-yellow text-xs sm:text-sm font-mono font-bold uppercase tracking-wider cursor-pointer inline-flex items-center gap-2 shrink-0"
          :title="
            (ticketCount || 0) > 0
              ? localeStore.t(`Bạn đang có ${ticketCount} Vé Đổi Nhân Vật khả dụng`, `You have ${ticketCount} available Reward Ticket(s)`)
              : localeStore.t('Đổi nhân vật bằng Vé Đổi Nhân Vật (hiện có 0 vé)', 'Redeem skin with Reward Ticket (0 available)')
          "
        >
          <Ticket class="w-4 h-4 shrink-0" />
          <span>{{ localeStore.t('ĐỔI BẰNG VÉ', 'USE TICKET') }}</span>
          <span
            class="px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-extrabold leading-none"
            :class="(ticketCount || 0) > 0 ? 'bg-emerald-400 text-black' : 'bg-backrooms-surface border border-backrooms-border text-gray-400'"
          >
            {{ ticketCount || 0 }}
          </span>
        </button>

        <!-- Search -->
        <div class="relative">
          <Search class="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input 
            v-model="searchQuery"
            type="text"
            :placeholder="localeStore.t('Tìm theo tên trang phục...', 'Search skin name...')"
            class="bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 font-mono focus:outline-none focus:border-backrooms-yellow w-52 sm:w-64"
          />
        </div>
      </div>
    </div>

    <!-- Grid các vật phẩm (Thẻ hairline tinh tế + pointer spotlight + tabular-nums) -->
    <div v-if="filteredItems.length > 0" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      <div 
        v-for="item in filteredItems"
        :key="item.id"
        class="pointer-glow-card h-full border border-backrooms-border bg-backrooms-surface/95 p-4 flex flex-col justify-between gap-4 hover:border-backrooms-yellow/80 transition-colors group overflow-hidden"
        @mousemove="onPointerMove"
        @mouseleave="onPointerLeave"
      >
        <div class="space-y-3 relative z-10">
          <!-- Ảnh thẻ cố định tỉ lệ 3:4 để các box đồng đều nhau -->
          <div 
            @click="emit('inspect', item)"
            class="relative aspect-[3/4] bg-black/90 border border-backrooms-border flex flex-col items-center justify-center overflow-hidden cursor-pointer"
          >
            <img 
              v-if="getSkinDefaultImage(item)"
              :src="getSkinDefaultImage(item)"
              :alt="item.name"
              loading="eager"
              decoding="async"
              class="w-full h-full object-cover object-top block group-hover:scale-105 transition-transform duration-300 animate-load-image"
              @error="handleSkinImageError"
            />
            <span v-else class="text-sm font-mono font-bold text-backrooms-yellow p-3 text-center">{{ item.imagePlaceholderText }}</span>
            
            <span 
              v-if="item.owned"
              class="absolute top-2 right-2 px-2 py-0.5 tactical-hud-glass text-emerald-300 border border-emerald-500/70 text-[11px] font-mono font-bold z-10 shadow"
            >
              {{ localeStore.t('ĐÃ SỞ HỮU', 'OWNED') }}
            </span>
          </div>

          <div>
            <h3 class="text-white font-bold text-base sm:text-lg line-clamp-1 hover:text-backrooms-yellow transition cursor-pointer" @click="emit('inspect', item)">
              {{ item.name }}
            </h3>
          </div>
        </div>

        <div class="pt-3 border-t border-backrooms-border/80 flex items-center justify-between gap-2 relative z-10">
          <span class="text-sm sm:text-base font-bold font-mono tabular-nums text-backrooms-yellow whitespace-nowrap shrink-0">
            {{ formatVND(item.price) }}
          </span>

          <div class="flex items-center gap-1.5 shrink-0">
            <button 
              @click="emit('inspect', item)"
              class="tactile-btn px-2.5 py-1 border border-backrooms-border bg-backrooms-dark hover:border-gray-400 text-gray-300 text-[11px] leading-tight font-mono uppercase whitespace-nowrap cursor-pointer"
              :title="localeStore.t('Xem chi tiết', 'View details')"
            >
              {{ localeStore.t('CHI TIẾT', 'DETAILS') }}
            </button>

            <button
              v-if="!item.owned && (ticketCount || 0) > 0 && (item.itemKey || '').toLowerCase() !== 'kane'"
              type="button"
              @click="emit('openRedeem', item.itemKey)"
              class="tactile-btn px-2 py-1 border border-emerald-500/80 bg-emerald-950/60 hover:bg-emerald-500 hover:text-black text-emerald-300 font-bold text-[11px] leading-tight font-mono uppercase whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
              :title="localeStore.t('Đổi ngay nhân vật này bằng 1 Vé Đổi Nhân Vật', 'Redeem this skin directly using 1 Reward Ticket')"
            >
              <Ticket class="w-3 h-3 shrink-0" />
              <span>{{ localeStore.t('VÉ', 'TICKET') }}</span>
            </button>

            <button 
              v-if="!item.owned"
              @click="emit('buy', {
                id: item.id,
                itemKey: item.itemKey,
                name: item.name,
                price: item.price,
                description: item.description,
                imagePlaceholderText: item.imagePlaceholderText,
                imageUrl: getSkinDefaultImage(item),
                version: item.version ?? null,
                updatedAt: item.updatedAt || item.createdAt || null
              })"
              class="tactile-btn px-3 py-1 border border-backrooms-yellow bg-backrooms-yellow hover:bg-white hover:border-white text-black font-bold text-[11px] leading-tight font-mono uppercase tracking-wide whitespace-nowrap cursor-pointer shadow"
            >
              {{ localeStore.t('MUA', 'BUY') }}
            </button>

            <span 
              v-else 
              class="px-2.5 py-1 bg-emerald-950/90 border border-emerald-500/80 text-emerald-300 font-bold text-[11px] leading-tight font-mono uppercase tracking-wide whitespace-nowrap inline-flex items-center gap-1 select-none"
            >
              ✓ {{ localeStore.t('ĐÃ MUA', 'OWNED') }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Không tìm thấy -->
    <div v-else class="border-2 border-dashed border-backrooms-border p-8 text-center space-y-2 font-mono">
      <ShieldAlert class="w-8 h-8 text-backrooms-yellow mx-auto" />
      <p class="text-sm text-gray-400 uppercase">
        {{ localeStore.t(`KHÔNG TÌM THẤY VẬT PHẨM KHỚP VỚI "${searchQuery}"`, `NO ITEMS MATCHING "${searchQuery}"`) }}
      </p>
    </div>
  </section>
</template>

