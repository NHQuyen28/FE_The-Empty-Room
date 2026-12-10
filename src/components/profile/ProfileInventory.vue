<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { ShoppingBag, Check, Sparkles, Inbox } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useStoreStore } from '../../stores/store'
import { useLocaleStore } from '../../stores/locale'
import { localizeStoreItem } from '../../data/samples/translations'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import type { StoreItem } from '../../types/store'

interface InventoryItem {
  id: string
  itemKey: string
  name: string
  category: string
  description: string
  imageUrl?: string
  imagePlaceholderText: string
  acquiredDate?: string
}

const props = defineProps<{
  ownedKeys?: string[]
}>()

const authStore = useAuthStore()
const storeStore = useStoreStore()
const localeStore = useLocaleStore()
const allCatalogSkins = ref<StoreItem[]>([])

onMounted(async () => {
  try {
    const fetched = await storeStore.fetchSkins()
    allCatalogSkins.value = fetched || []
  } catch (err) {
    console.error('Không thể tải catalog skin từ máy chủ:', err)
    allCatalogSkins.value = []
  }
})

const ownedItems = computed<InventoryItem[]>(() => {
  // Lấy danh sách key sở hữu thực tế từ hồ sơ User Backend (hoặc prop fallback trên localhost)
  const userKeys = props.ownedKeys || authStore.user?.ownedItemKeys || []
  let globalKeys: string[] = []
  try {
    globalKeys = JSON.parse(localStorage.getItem('ter_purchased_keys') || '[]')
  } catch {
    globalKeys = []
  }

  const allOwnedKeys = new Set(
    [...userKeys, ...globalKeys]
      .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      .map(k => k.trim().toLowerCase())
  )

  const list: InventoryItem[] = []

  // Duyệt danh sách skin trang phục thực tế và dịch theo VN/EN
  allCatalogSkins.value.forEach(rawItem => {
    const item = localizeStoreItem(rawItem, localeStore.locale)
    if (allOwnedKeys.has((item.itemKey || '').trim().toLowerCase())) {
      list.push({
        id: item.id,
        itemKey: item.itemKey,
        name: item.name,
        category: item.category,
        description: item.description,
        imageUrl: getSkinDefaultImage(item),
        imagePlaceholderText: item.imagePlaceholderText || item.name,
        acquiredDate: localeStore.t('Đã kích hoạt', 'Activated')
      })
    }
  })

  return list
})
</script>

<template>
  <div class="p-6 sm:p-8 space-y-6 font-terminal">
    <!-- Header của Kho đồ -->
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-backrooms-border pb-4">
      <div class="flex items-center gap-2">
        <Sparkles class="w-5 h-5 text-backrooms-yellow" />
        <h2 class="text-base sm:text-lg font-bold text-white uppercase tracking-wider font-classic">
          {{ localeStore.t('BỘ SƯU TẬP TRANG PHỤC NHÂN VẬT', 'CHARACTER SKIN COLLECTION') }}
        </h2>
      </div>

      <!-- Nút Đi tới Cửa hàng -->
      <RouterLink 
        to="/store"
        class="flex items-center gap-2 px-4 py-2 bg-backrooms-surface border border-backrooms-border hover:border-backrooms-yellow text-backrooms-yellow text-xs font-mono font-bold tracking-wider transition cursor-pointer shadow"
      >
        <ShoppingBag class="w-4 h-4" />
        <span>{{ localeStore.t('CỬA HÀNG TRANG PHỤC', 'SKIN STORE') }}</span>
      </RouterLink>
    </div>

    <!-- Danh sách Grid các Skin sở hữu (Format Dọc 3:4 chuẩn thẻ bài) -->
    <div v-if="ownedItems.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <div 
        v-for="item in ownedItems"
        :key="item.id"
        class="border-2 border-backrooms-border bg-backrooms-surface p-4 flex flex-col justify-between space-y-3.5 hover:border-backrooms-yellow transition group"
      >
        <div class="space-y-3">
          <!-- Artwork Image dạng Format Dọc (Aspect 3:4) -->
          <div class="relative aspect-[3/4] bg-black/90 border border-backrooms-border flex flex-col items-center justify-center overflow-hidden">
            <img 
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              loading="eager"
              decoding="async"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 animate-load-image"
              @error="handleSkinImageError"
            />
            <span v-else class="text-xs font-mono font-bold text-backrooms-yellow p-3 text-center">
              {{ item.imagePlaceholderText }}
            </span>

            <!-- Badge Sở Hữu Góc Phải -->
            <span class="absolute top-2 right-2 px-2 py-0.5 bg-emerald-950/90 text-emerald-300 border border-emerald-500 text-[10px] font-mono font-bold z-10 shadow flex items-center gap-1">
              <Check class="w-3 h-3" />
              {{ localeStore.t('ĐÃ SỞ HỮU', 'OWNED') }}
            </span>
          </div>

          <!-- Thông tin Skin -->
          <div class="space-y-1.5">
            <h3 class="text-sm font-bold text-white group-hover:text-backrooms-yellow transition font-classic uppercase line-clamp-1">
              {{ item.name }}
            </h3>

            <!-- Mô tả Skin -->
            <p class="text-xs text-gray-400 line-clamp-2 leading-relaxed">
              {{ item.description }}
            </p>
          </div>
        </div>

        <!-- Trạng thái trang bị & Ngày mua -->
        <div class="pt-3 border-t border-backrooms-border flex items-center justify-between text-[11px] font-mono">
          <span class="text-emerald-400 flex items-center gap-1 font-bold">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            {{ localeStore.t('SẴN SÀNG TRANG BỊ', 'READY TO EQUIP') }}
          </span>

          <span class="text-gray-500">
            {{ item.acquiredDate || localeStore.t('Kích hoạt', 'Activated') }}
          </span>
        </div>
      </div>
    </div>

    <!-- Empty State khi hoàn toàn chưa sở hữu skin nào -->
    <div 
      v-else-if="ownedItems.length === 0" 
      class="border-2 border-dashed border-backrooms-border bg-black/50 p-10 sm:p-14 text-center space-y-4"
    >
      <div class="w-16 h-16 mx-auto rounded-full bg-backrooms-border/30 border border-backrooms-border flex items-center justify-center text-backrooms-yellow shadow-inner">
        <Inbox class="w-8 h-8 opacity-80" />
      </div>
      <div class="space-y-1.5">
        <h3 class="text-base sm:text-lg font-bold text-white uppercase tracking-wider font-classic">
          {{ localeStore.t('TÚI ĐỒ KHẢO SÁT VIÊN ĐANG TRỐNG', 'SURVEYOR INVENTORY IS EMPTY') }}
        </h3>
      </div>
      <div class="pt-2">
        <RouterLink 
          to="/store"
          class="inline-flex items-center gap-2 px-6 py-2.5 bg-backrooms-yellow text-black font-extrabold text-xs uppercase hover:bg-white transition cursor-pointer shadow-lg"
        >
          <ShoppingBag class="w-4 h-4 text-black" />
          <span>{{ localeStore.t('MỞ CỬA HÀNG KHÁM PHÁ TRANG PHỤC', 'EXPLORE CHARACTER STORE') }}</span>
        </RouterLink>
      </div>
    </div>

    <!-- Empty State khi không có trang phục nào trong tab đã chọn -->
    <div 
      v-else 
      class="border-2 border-dashed border-backrooms-border bg-backrooms-surface/50 p-12 text-center space-y-3"
    >
      <div class="w-12 h-12 mx-auto rounded-full bg-backrooms-border/40 flex items-center justify-center text-gray-400">
        <Sparkles class="w-6 h-6" />
      </div>
      <h3 class="text-base font-bold text-gray-300 uppercase">{{ localeStore.t('CHƯA CÓ TRANG PHỤC NÀO THUỘC PHÂN CẤP NÀY', 'NO SKINS IN THIS CATEGORY') }}</h3>
      <div class="pt-2">
        <RouterLink 
          to="/store"
          class="inline-flex items-center gap-2 px-4 py-2 bg-backrooms-yellow text-black font-bold text-xs uppercase hover:bg-yellow-300 transition"
        >
          <ShoppingBag class="w-4 h-4" />
          <span>{{ localeStore.t('Mở Cửa Hàng Trang Phục', 'Open Skin Store') }}</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>