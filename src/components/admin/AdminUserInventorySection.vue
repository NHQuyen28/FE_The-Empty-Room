<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  Package,
  Search,
  Check,
  Sparkles
} from 'lucide-vue-next'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { localizeStoreItem } from '../../data/samples/translations'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import type { AdminStoreItem } from '../../types/admin'

const localeStore = useLocaleStore()

interface UserItemDetail {
  id: string
  itemKey: string
  name: string
  category: string
  categoryLabel: string
  priceVnd: number
  description: string
  imageUrl?: string
  placeholderText: string
  status?: 'active' | 'hidden'
}

const props = withDefaults(
  defineProps<{
    ownedItemKeys?: string[]
  }>(),
  {
    ownedItemKeys: () => []
  }
)

const searchQuery = ref<string>('')
const catalogSkins = ref<AdminStoreItem[]>([])

onMounted(async () => {
  try {
    // Dùng API Admin (status=all) để hiển thị đầy đủ cả các skin đã chuyển sang hidden mà user đang sở hữu
    const res = await adminService.getAdminSkins({ status: 'all', page: 1, limit: 100 })
    catalogSkins.value = res.data?.items || []
  } catch {
    catalogSkins.value = []
  }
})

// Phân giải danh sách itemKey thành danh sách thông tin Skin đầy đủ (có fallback cho key không có trong catalog)
const resolvedItems = computed<UserItemDetail[]>(() => {
  const normalizedKeys = Array.from(
    new Set(
      (props.ownedItemKeys || [])
        .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
        .map(k => k.trim().toLowerCase())
    )
  )
  const skinByKey = new Map<string, AdminStoreItem>()
  for (const rawItem of catalogSkins.value) {
    skinByKey.set((rawItem.itemKey || '').trim().toLowerCase(), rawItem)
  }

  const list: UserItemDetail[] = []
  for (const key of normalizedKeys) {
    const rawItem = skinByKey.get(key)
    if (rawItem) {
      const item = localizeStoreItem(rawItem as any, localeStore.locale)
      list.push({
        id: rawItem.id,
        itemKey: rawItem.itemKey,
        name: item.name,
        category: 'outfit',
        categoryLabel: localeStore.t('Trang Phục', 'Character Skin'),
        priceVnd: rawItem.price,
        description: item.description,
        imageUrl: getSkinDefaultImage(rawItem),
        placeholderText: rawItem.imagePlaceholderText || item.name,
        status: rawItem.status
      })
    } else {
      list.push({
        id: key,
        itemKey: key,
        name: key.toUpperCase(),
        category: 'outfit',
        categoryLabel: localeStore.t('Trang Phục', 'Character Skin'),
        priceVnd: 0,
        description: localeStore.t('Trang phục đang lưu trong kho đồ người chơi.', 'Skin stored in player inventory.'),
        placeholderText: key.toUpperCase(),
        status: 'hidden'
      })
    }
  }

  return list
})

// Lọc theo từ khóa tìm kiếm
const filteredItems = computed(() => {
  let items = resolvedItems.value

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    items = items.filter(i =>
      i.name.toLowerCase().includes(q) ||
      i.itemKey.toLowerCase().includes(q)
    )
  }

  return items
})
</script>

<template>
  <!-- =========================================================================
       SECTION: KHO SKIN SỞ HỮU CỦA NGƯỜI DÙNG (USER SKIN INVENTORY SHOWCASE - CHUẨN THẺ 3:4)
       ========================================================================= -->
  <section class="bg-[#11141c] border border-[#222732] rounded-xl p-5 sm:p-6 shadow-xl space-y-6">
    <!-- Header của Kho đồ + Tìm Kiếm -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f2533] pb-4">
      <h2 class="text-base font-bold text-white flex items-center gap-2">
        <Sparkles class="w-4 h-4 text-amber-400" />
        <span>{{ localeStore.t('Danh Mục Trang Phục Đã Sở Hữu', 'Owned Character Skins') }}</span>
      </h2>

      <!-- Ô Tìm Kiếm Nhanh -->
      <div class="relative w-full sm:w-64">
        <Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="localeStore.t('Tìm kiếm trang phục trong kho...', 'Search owned skins...')"
          class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-amber-400 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none transition"
        />
      </div>
    </div>

    <!-- Lưới Hiển Thị Skin: Định Dạng Thẻ Dọc Chuẩn 3:4 -->
    <div v-if="filteredItems.length > 0" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
      <div
        v-for="item in filteredItems"
        :key="item.itemKey"
        class="bg-[#0c0e14] border border-[#1f2533] hover:border-amber-400/50 rounded-xl p-3.5 flex flex-col justify-between space-y-3.5 transition duration-200 group shadow-lg"
      >
        <div class="space-y-3">
          <!-- Artwork Image dạng Format Dọc (Aspect 3:4) chuẩn Store/Profile -->
          <div class="relative aspect-[3/4] bg-black/90 border border-[#222732] rounded-lg flex flex-col items-center justify-center overflow-hidden">
            <img
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              @error="handleSkinImageError"
            />
            <div v-else class="text-xs font-mono font-bold text-amber-400 p-3 text-center">
              {{ item.placeholderText }}
            </div>

            <!-- Badge Sở Hữu Góc Phải Trên -->
            <span class="absolute top-2 right-2 px-2 py-0.5 bg-emerald-950/90 text-emerald-300 border border-emerald-500 text-[10px] font-bold rounded z-10 shadow flex items-center gap-1">
              <Check class="w-3 h-3" />
              {{ localeStore.t('ĐÃ MUA', 'OWNED') }}
            </span>

            <!-- Badge Tạm Ẩn nếu skin đã bị ẩn trên Store -->
            <span
              v-if="item.status === 'hidden'"
              class="absolute top-2 left-2 px-1.5 py-0.5 bg-zinc-900/90 text-zinc-300 border border-zinc-600 text-[9px] font-mono font-bold rounded z-10"
            >
              {{ localeStore.t('TẠM ẨN', 'HIDDEN') }}
            </span>
          </div>

          <!-- Thông tin Skin -->
          <div class="space-y-1">
            <h3 class="font-bold text-sm text-white group-hover:text-amber-400 transition truncate" :title="item.name">
              {{ item.name }}
            </h3>
            <div class="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span class="text-amber-400/90">{{ item.itemKey }}</span>
              <span class="text-[10px] text-slate-400">{{ localeStore.t('TRANG PHỤC', 'SKIN') }}</span>
            </div>
            <p class="text-xs text-slate-400 line-clamp-2 leading-relaxed">
              {{ item.description }}
            </p>
          </div>
        </div>

        <!-- Trạng Thái Đồng Bộ -->
        <div class="pt-2 border-t border-[#1a1f2c] flex items-center justify-between text-[11px] font-mono">
          <span class="text-emerald-400 flex items-center gap-1 font-medium">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            {{ localeStore.t('ĐÃ KÍCH HOẠT', 'ACTIVATED') }}
          </span>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="text-center py-12 border border-dashed border-[#222732] rounded-xl bg-[#0c0e14] space-y-3"
    >
      <div class="w-12 h-12 mx-auto rounded-full bg-[#161a24] flex items-center justify-center text-slate-400">
        <Package class="w-6 h-6" />
      </div>
      <div class="text-sm font-bold text-slate-300">
        {{ localeStore.t('Không tìm thấy trang phục nào phù hợp', 'No matching character skins found') }}
      </div>
    </div>
  </section>
</template>
