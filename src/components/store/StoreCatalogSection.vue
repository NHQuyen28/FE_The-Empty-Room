<script setup lang="ts">
import { ref, computed } from 'vue'
import { Shirt, Search, ShieldAlert, Ticket } from 'lucide-vue-next'
import type { StoreItem, CheckoutPayload } from '../../types/store'
import { formatVND } from '../../utils/formatters'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  catalogItems: StoreItem[]
  hasUnusedTicket?: boolean
}>()

const emit = defineEmits<{
  (e: 'inspect', item: StoreItem): void
  (e: 'buy', payload: CheckoutPayload): void
  (e: 'openRedeem'): void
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
        <!-- Nút Nhập Mã Quà Tặng (Redeem Ticket) -->
        <button
          type="button"
          @click="emit('openRedeem')"
          class="relative px-3.5 py-2 border border-backrooms-yellow bg-backrooms-dark hover:bg-backrooms-yellow hover:text-black text-backrooms-yellow text-xs sm:text-sm font-mono font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 shrink-0"
          :title="localeStore.t('Nhập mã quà tặng XXXX-XXXX đổi trang phục', 'Enter XXXX-XXXX gift code to redeem a skin')"
        >
          <Ticket class="w-4 h-4 shrink-0" />
          <span>{{ localeStore.t('NHẬP MÃ QUÀ TẶNG', 'REDEEM CODE') }}</span>
          <span
            v-if="hasUnusedTicket"
            class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
            :title="localeStore.t('Bạn đang giữ 1 mã quà tặng chưa dùng', 'You have 1 unused gift code')"
          ></span>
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

    <!-- Grid các vật phẩm (Thẻ đồng nhất kích thước 3:4 & nút gọn không xuống dòng) -->
    <div v-if="filteredItems.length > 0" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <div 
        v-for="item in filteredItems"
        :key="item.id"
        class="h-full border-2 border-backrooms-border bg-backrooms-surface p-4 flex flex-col justify-between gap-4 hover:border-backrooms-yellow transition group"
      >
        <div class="space-y-3">
          <!-- Ảnh thẻ cố định tỉ lệ 3:4 để các box đồng đều nhau -->
          <div 
            @click="emit('inspect', item)"
            class="relative aspect-[3/4] bg-black/90 border border-backrooms-border flex flex-col items-center justify-center overflow-hidden cursor-pointer group"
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
              class="absolute top-2 right-2 px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-500 text-xs font-mono font-bold z-10 shadow"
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

        <div class="pt-3 border-t border-backrooms-border flex items-center justify-between gap-2">
          <span class="text-sm sm:text-base font-bold font-mono text-backrooms-yellow whitespace-nowrap shrink-0">
            {{ formatVND(item.price) }}
          </span>

          <div class="flex items-center gap-1.5 shrink-0">
            <button 
              @click="emit('inspect', item)"
              class="px-2.5 py-1 border border-backrooms-border bg-backrooms-dark hover:border-gray-400 text-gray-300 text-[11px] leading-tight font-mono uppercase whitespace-nowrap transition cursor-pointer"
              :title="localeStore.t('Xem chi tiết', 'View details')"
            >
              {{ localeStore.t('CHI TIẾT', 'DETAILS') }}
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
              class="px-3 py-1 border border-backrooms-yellow bg-backrooms-yellow hover:bg-white hover:border-white text-black font-bold text-[11px] leading-tight font-mono uppercase tracking-wide whitespace-nowrap transition cursor-pointer shadow"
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

