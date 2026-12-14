<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Search,
  Plus,
  Edit,
  Eye,
  EyeOff,
  Trash2,
  LayoutGrid,
  List,
  AlertTriangle,
  Shirt,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import type { AdminStoreItem } from '../../types/admin'
import { formatVND } from '../../utils/formatters'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import DataLoading from '../common/DataLoading.vue'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = withDefaults(
  defineProps<{
    items: AdminStoreItem[]
    isLoading?: boolean
    serverPagination?: boolean
    currentPage?: number
    totalPages?: number
    totalItems?: number
    searchQuery?: string
    statusFilter?: 'all' | 'active' | 'hidden'
  }>(),
  {
    isLoading: false,
    serverPagination: false,
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    searchQuery: '',
    statusFilter: 'all'
  }
)

const emit = defineEmits<{
  (e: 'createItem'): void
  (e: 'viewDetail', item: AdminStoreItem): void
  (e: 'editItem', item: AdminStoreItem): void
  (e: 'toggleStatus', itemId: string): void
  (e: 'deleteItem', itemId: string): void
  (e: 'update:searchQuery', val: string): void
  (e: 'update:statusFilter', val: 'all' | 'active' | 'hidden'): void
  (e: 'update:currentPage', val: number): void
}>()

const localSearchQuery = ref(props.searchQuery)
const localStatusFilter = ref<'all' | 'active' | 'hidden'>(props.statusFilter)
const viewMode = ref<'table' | 'grid'>('table')

watch(() => props.searchQuery, (val) => {
  localSearchQuery.value = val
})
watch(() => props.statusFilter, (val) => {
  localStatusFilter.value = val
})

const handleSearchInput = (val: string) => {
  localSearchQuery.value = val
  emit('update:searchQuery', val)
}

const handleStatusSelect = (val: 'all' | 'active' | 'hidden') => {
  localStatusFilter.value = val
  emit('update:statusFilter', val)
}

// Phân trang
const localPage = ref(1)
const itemsPerPage = 8

watch([localSearchQuery, localStatusFilter], () => {
  localPage.value = 1
})

const isDefaultProtectedSkin = (item: AdminStoreItem) =>
  (item.itemKey || '').toLowerCase() === 'kane'

// Lọc danh sách
const filteredItems = computed(() => {
  if (props.serverPagination) return props.items
  return props.items.filter(item => {
    if (localStatusFilter.value !== 'all' && item.status !== localStatusFilter.value) {
      return false
    }
    if (localSearchQuery.value.trim()) {
      const q = localSearchQuery.value.toLowerCase().trim()
      const matchName = item.name.toLowerCase().includes(q)
      const matchKey = item.itemKey.toLowerCase().includes(q)
      const matchDesc = item.description.toLowerCase().includes(q)
      return matchName || matchKey || matchDesc
    }
    return true
  })
})

const activePage = computed(() => (props.serverPagination ? props.currentPage : localPage.value))
const activeTotalPages = computed(() =>
  props.serverPagination ? Math.max(1, props.totalPages) : (Math.ceil(filteredItems.value.length / itemsPerPage) || 1)
)
const activeTotalItems = computed(() =>
  props.serverPagination ? props.totalItems : filteredItems.value.length
)

const paginatedItems = computed(() => {
  if (props.serverPagination) return filteredItems.value
  const start = (localPage.value - 1) * itemsPerPage
  return filteredItems.value.slice(start, start + itemsPerPage)
})

const goToPage = (page: number) => {
  if (page >= 1 && page <= activeTotalPages.value) {
    if (props.serverPagination) {
      emit('update:currentPage', page)
    } else {
      localPage.value = page
    }
  }
}
</script>

<template>
  <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
    <!-- Controls Header -->
    <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
      <!-- Search Box & Status Filter -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
        <div class="relative flex-1 sm:max-w-xs">
          <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            :value="localSearchQuery"
            @input="handleSearchInput(($event.target as HTMLInputElement).value)"
            type="text"
            :placeholder="localeStore.t('Tìm tên, mã trang phục (VD: kane, soldier)...', 'Search name, skin key (e.g. kane, soldier)...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded text-sm text-zinc-200 pl-9 pr-3 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500"
          />
        </div>

        <div class="flex items-center bg-[#181d28] border border-[#262c3b] rounded p-0.5 text-xs font-mono shrink-0">
          <button
            type="button"
            @click="handleStatusSelect('all')"
            :class="[
              'px-2.5 py-1 rounded transition cursor-pointer',
              localStatusFilter === 'all' ? 'bg-amber-400 text-black font-bold' : 'text-zinc-400 hover:text-white'
            ]"
          >
            {{ localeStore.t('Tất cả', 'All') }}
          </button>
          <button
            type="button"
            @click="handleStatusSelect('active')"
            :class="[
              'px-2.5 py-1 rounded transition cursor-pointer',
              localStatusFilter === 'active' ? 'bg-amber-400 text-black font-bold' : 'text-zinc-400 hover:text-white'
            ]"
          >
            {{ localeStore.t('Đang bán', 'Active') }}
          </button>
          <button
            type="button"
            @click="handleStatusSelect('hidden')"
            :class="[
              'px-2.5 py-1 rounded transition cursor-pointer',
              localStatusFilter === 'hidden' ? 'bg-amber-400 text-black font-bold' : 'text-zinc-400 hover:text-white'
            ]"
          >
            {{ localeStore.t('Tạm ẩn', 'Hidden') }}
          </button>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center justify-end gap-3">
        <!-- View Switcher (Table vs Cards) -->
        <div class="flex items-center bg-[#181d28] border border-[#262c3b] rounded p-0.5">
          <button
            @click="viewMode = 'table'"
            :title="localeStore.t('Dạng bảng chi tiết', 'Table view')"
            :class="[
              'p-1.5 rounded transition-colors cursor-pointer',
              viewMode === 'table' ? 'bg-[#262c3b] text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
            ]"
          >
            <List class="w-4 h-4" />
          </button>
          <button
            @click="viewMode = 'grid'"
            :title="localeStore.t('Dạng lưới thẻ 3:4', '3:4 Grid view')"
            :class="[
              'p-1.5 rounded transition-colors cursor-pointer',
              viewMode === 'grid' ? 'bg-[#262c3b] text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
            ]"
          >
            <LayoutGrid class="w-4 h-4" />
          </button>
        </div>

        <!-- Add Button -->
        <button
          @click="emit('createItem')"
          class="px-3.5 py-1.5 rounded bg-amber-400 text-black font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-300 transition-colors shadow-md shadow-amber-400/20 whitespace-nowrap cursor-pointer"
        >
          <Plus class="w-4 h-4" />
          <span>{{ localeStore.t('Thêm Trang Phục Mới', 'Add New Skin') }}</span>
        </button>
      </div>
    </div>

    <!-- VIEW 1: TABLE MODE -->
    <div v-if="viewMode === 'table'" class="overflow-x-auto">
      <table class="w-full text-left text-sm text-zinc-300 border-collapse">
        <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
          <tr>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Tên Trang Phục & Mã Key', 'Skin Name & Key') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Đơn Giá', 'Price') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Đã Bán', 'Sold') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Doanh Thu', 'Revenue') }}</th>
            <th class="py-3.5 px-4 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#1c2230]">
          <!-- TRẠNG THÁI ĐANG TẢI DỮ LIỆU KHO SKIN -->
          <tr v-if="isLoading">
            <td colspan="6" class="py-12">
              <DataLoading
                mode="admin"
                size="md"
                :text="localeStore.t('Đang đồng bộ kho trang phục...', 'Syncing character skins...')"
                :sub-text="localeStore.t('Truy xuất danh mục vật phẩm và đơn giá...', 'Fetching items and prices...')"
                min-height="160px"
              />
            </td>
          </tr>

          <!-- DANH SÁCH SKIN KHI ĐÃ TẢI XONG -->
          <template v-else>
            <tr
              v-for="item in paginatedItems"
              :key="item.id"
              class="hover:bg-[#151922] transition-colors group"
            >
            <!-- Tên & Preview (Bấm để xem chi tiết skin) -->
            <td class="py-3.5 px-4">
              <div
                @click="emit('viewDetail', item)"
                class="flex items-center gap-3 cursor-pointer"
                :title="localeStore.t('Bấm để xem chi tiết trang phục', 'Click to view skin details')"
              >
                <div class="w-10 h-10 rounded bg-[#181d28] border border-[#2a3040] group-hover:border-amber-400/60 flex items-center justify-center shrink-0 overflow-hidden text-zinc-500 transition-colors">
                  <img
                    v-if="getSkinDefaultImage(item)"
                    :src="getSkinDefaultImage(item)"
                    :alt="item.name"
                    class="w-full h-full object-cover"
                    @error="handleSkinImageError"
                  />
                  <Shirt v-else class="w-5 h-5 text-zinc-400" />
                </div>
                <div>
                  <div class="font-medium text-white group-hover:text-amber-400 transition-colors">
                    {{ item.name }}
                  </div>
                  <div class="text-[10px] font-mono text-zinc-500">
                    {{ item.itemKey }}
                    <span v-if="item.version !== undefined" class="text-zinc-600"> • v{{ item.version }}</span>
                    <span v-if="item.sortOrder !== undefined" class="text-zinc-600"> • #{{ item.sortOrder }}</span>
                  </div>
                </div>
              </div>
            </td>

            <!-- Đơn giá -->
            <td class="py-3.5 px-4 text-right font-mono font-bold text-amber-400">
              {{ formatVND(item.price) }}
            </td>

            <!-- Đã bán -->
            <td class="py-3.5 px-4 text-right font-mono text-zinc-300">
              {{ item.salesCount }}
            </td>

            <!-- Doanh thu -->
            <td class="py-3.5 px-4 text-right font-mono text-emerald-400 font-semibold">
              {{ formatVND(item.revenue) }}
            </td>

            <!-- Trạng thái -->
            <td class="py-3.5 px-4 text-center">
              <span
                :class="[
                  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-semibold border',
                  item.status === 'active'
                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/50'
                    : 'bg-zinc-800/80 text-zinc-400 border-zinc-700/50'
                ]"
              >
                <span :class="['w-1.5 h-1.5 rounded-full', item.status === 'active' ? 'bg-emerald-400' : 'bg-zinc-500']"></span>
                <span>{{ item.status === 'active' ? localeStore.t('ĐANG BÁN', 'ACTIVE') : localeStore.t('TẠM ẨN', 'HIDDEN') }}</span>
              </span>
            </td>

            <!-- Thao tác -->
            <td class="py-3.5 px-4 text-right">
              <div class="flex items-center justify-end gap-1.5">
                <button
                  @click="emit('editItem', item)"
                  :title="localeStore.t('Chỉnh sửa trang phục', 'Edit skin')"
                  class="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-[#202736] rounded transition-colors cursor-pointer"
                >
                  <Edit class="w-4 h-4" />
                </button>

                <button
                  @click="emit('toggleStatus', item.id)"
                  :title="item.status === 'active' ? localeStore.t('Tạm ẩn trang phục khỏi cửa hàng', 'Hide from store') : localeStore.t('Mở bán trang phục', 'Publish skin')"
                  :class="[
                    'p-1.5 rounded transition-colors cursor-pointer',
                    item.status === 'active'
                      ? 'text-zinc-400 hover:text-amber-300 hover:bg-[#202736]'
                      : 'text-emerald-400 hover:bg-emerald-950/30'
                  ]"
                >
                  <EyeOff v-if="item.status === 'active'" class="w-4 h-4" />
                  <Eye v-else class="w-4 h-4" />
                </button>

                <button
                  @click="emit('deleteItem', item.id)"
                  :disabled="isDefaultProtectedSkin(item)"
                  :title="isDefaultProtectedSkin(item) ? localeStore.t('Nhân vật mặc định kane được bảo vệ, không thể xóa', 'Default character kane is protected and cannot be deleted') : localeStore.t('Xóa trang phục', 'Delete skin')"
                  class="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-red-950/30 rounded transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

            <tr v-if="filteredItems.length === 0">
              <td colspan="6" class="py-12 text-center text-zinc-500 font-mono text-sm">
                <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                {{ localeStore.t('Không tìm thấy trang phục nào phù hợp.', 'No matching skins found.') }}
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- VIEW 2: GRID 3:4 CARDS MODE -->
    <div v-else-if="isLoading" class="p-12">
      <DataLoading
        mode="admin"
        size="md"
        :text="localeStore.t('Đang đồng bộ kho skin trang phục...', 'Syncing character skins...')"
        :sub-text="localeStore.t('Truy xuất danh mục vật phẩm và đơn giá...', 'Fetching items and prices...')"
        min-height="220px"
      />
    </div>

    <div v-else class="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
      <div
        v-for="item in paginatedItems"
        :key="item.id"
        class="bg-[#141822] border border-[#222732] rounded-lg overflow-hidden flex flex-col justify-between hover:border-amber-400/50 transition-all group shadow-md"
      >
        <!-- Top Image Card (3:4 Ratio - Bấm để xem chi tiết skin) -->
        <div
          @click="emit('viewDetail', item)"
          class="relative w-full aspect-[3/4] bg-[#0c0e14] overflow-hidden flex items-center justify-center border-b border-[#1c2230] cursor-pointer"
          :title="localeStore.t('Bấm để xem chi tiết trang phục', 'Click to view skin details')"
        >
          <img
            v-if="getSkinDefaultImage(item)"
            :src="getSkinDefaultImage(item)"
            :alt="item.name"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            @error="handleSkinImageError"
          />
          <div v-else class="flex flex-col items-center justify-center p-4 text-center">
            <Shirt class="w-12 h-12 text-zinc-600 mb-2" />
            <span class="text-xs font-mono text-zinc-500 uppercase">{{ item.imagePlaceholderText || item.name }}</span>
          </div>

          <!-- Status Tag Top Right -->
          <div class="absolute top-2.5 right-2.5">
            <span
              :class="[
                'text-[9px] font-mono uppercase px-2 py-0.5 rounded border font-semibold shadow-md',
                item.status === 'active'
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-600'
              ]"
            >
              {{ item.status === 'active' ? localeStore.t('ĐANG BÁN', 'ACTIVE') : localeStore.t('TẠM ẨN', 'HIDDEN') }}
            </span>
          </div>
        </div>

        <!-- Content Details -->
        <div class="p-4 flex flex-col flex-1 justify-between gap-3">
          <div>
            <h4
              @click="emit('viewDetail', item)"
              class="font-bold text-white text-sm line-clamp-1 group-hover:text-amber-400 transition-colors cursor-pointer"
              :title="localeStore.t('Bấm để xem chi tiết trang phục', 'Click to view skin details')"
            >
              {{ item.name }}
            </h4>
            <div class="text-[10px] font-mono text-zinc-500 mt-0.5">
              {{ item.itemKey }}
            </div>
            <p class="text-xs text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
              {{ item.description }}
            </p>
          </div>

          <div class="pt-3 border-t border-[#1c2230] flex items-center justify-between">
            <div>
              <span class="text-[10px] uppercase font-mono text-zinc-500 block">{{ localeStore.t('Đơn Giá', 'Price') }}</span>
              <span class="font-mono font-bold text-amber-400 text-sm">
                {{ formatVND(item.price) }}
              </span>
            </div>

            <div class="flex items-center gap-1.5">
              <button
                @click="emit('editItem', item)"
                class="p-1.5 bg-[#181d28] border border-[#2a3040] hover:border-amber-400 text-zinc-300 hover:text-amber-400 rounded transition-colors cursor-pointer"
                :title="localeStore.t('Sửa trang phục', 'Edit skin')"
              >
                <Edit class="w-3.5 h-3.5" />
              </button>
              <button
                @click="emit('toggleStatus', item.id)"
                class="p-1.5 bg-[#181d28] border border-[#2a3040] hover:border-amber-400 text-zinc-300 hover:text-amber-400 rounded transition-colors cursor-pointer"
                :title="item.status === 'active' ? localeStore.t('Ẩn khỏi cửa hàng', 'Hide from store') : localeStore.t('Hiện trang phục', 'Show skin')"
              >
                <EyeOff v-if="item.status === 'active'" class="w-3.5 h-3.5" />
                <Eye v-else class="w-3.5 h-3.5" />
              </button>
              <button
                @click="emit('deleteItem', item.id)"
                :disabled="isDefaultProtectedSkin(item)"
                class="p-1.5 bg-[#181d28] border border-[#2a3040] hover:border-red-500 text-zinc-400 hover:text-red-400 rounded transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                :title="isDefaultProtectedSkin(item) ? localeStore.t('Nhân vật mặc định kane được bảo vệ, không thể xóa', 'Default character kane is protected and cannot be deleted') : localeStore.t('Xóa trang phục', 'Delete skin')"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer Stats & Pagination -->
    <div class="p-4 border-t border-[#222732] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono bg-[#141822]">
      <div>
        {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ paginatedItems.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ activeTotalItems }}</strong> {{ localeStore.t('trang phục', 'skins') }}
      </div>

      <div v-if="activeTotalPages > 1" class="flex items-center gap-1.5 select-none">
        <button
          @click="goToPage(activePage - 1)"
          :disabled="activePage === 1"
          class="p-1.5 rounded bg-[#181d28] border border-[#262c3b] hover:border-amber-400 text-zinc-300 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          :title="localeStore.t('Trang trước', 'Previous page')"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-2.5 py-1 bg-[#11141c] border border-[#222732] rounded text-white font-bold text-xs">
          {{ localeStore.t('Trang', 'Page') }} {{ activePage }} / {{ activeTotalPages }}
        </span>

        <button
          @click="goToPage(activePage + 1)"
          :disabled="activePage === activeTotalPages"
          class="p-1.5 rounded bg-[#181d28] border border-[#262c3b] hover:border-amber-400 text-zinc-300 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          :title="localeStore.t('Trang tiếp', 'Next page')"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
