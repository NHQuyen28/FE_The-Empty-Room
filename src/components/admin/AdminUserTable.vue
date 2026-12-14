<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Search,
  Lock,
  Unlock,
  ShieldAlert,
  ArrowUpDown,
  UserCog,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import type { AdminUser } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import DataLoading from '../common/DataLoading.vue'
import { useLocaleStore } from '../../stores/locale'
import { useAuthStore } from '../../stores/auth'

const localeStore = useLocaleStore()
const authStore = useAuthStore()

const props = withDefaults(
  defineProps<{
    users: AdminUser[]
    searchQuery: string
    selectedStatus: string
    sortBy: string
    isLoading?: boolean
    serverPagination?: boolean
    currentPage?: number
    totalPages?: number
    totalItems?: number
  }>(),
  {
    isLoading: false,
    serverPagination: false,
    currentPage: 1,
    totalPages: 1,
    totalItems: 0
  }
)

const emit = defineEmits<{
  (e: 'update:searchQuery', val: string): void
  (e: 'update:selectedStatus', val: string): void
  (e: 'update:sortBy', val: string): void
  (e: 'update:currentPage', val: number): void
  (e: 'ban', user: AdminUser): void
  (e: 'banUser', user: AdminUser): void
}>()

const handleBanClick = (user: AdminUser) => {
  emit('ban', user)
  emit('banUser', user)
}

const canBanUser = (user: AdminUser) =>
  user.role?.toLowerCase() !== 'admin' && user.id !== authStore.user?.id

// Phân trang nội bộ khi lọc/sort client-side (PAYING / sort)
const localPage = ref(1)
const itemsPerPage = 10

watch(
  () => [props.searchQuery, props.selectedStatus, props.sortBy],
  () => {
    localPage.value = 1
  }
)

// Lọc và sắp xếp danh sách người dùng
const filteredUsers = computed(() => {
  let list = Array.isArray(props.users) ? [...props.users] : []

  if (!props.serverPagination) {
    if (props.searchQuery && props.searchQuery.trim()) {
      const q = props.searchQuery.toLowerCase().trim()
      list = list.filter(u =>
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.id || '').toLowerCase().includes(q)
      )
    }

    if (props.selectedStatus === 'ACTIVE') {
      list = list.filter(u => u.status === 'ACTIVE')
    } else if (props.selectedStatus === 'BANNED') {
      list = list.filter(u => u.status === 'BANNED')
    } else if (props.selectedStatus === 'PENDING') {
      list = list.filter(u => u.status === 'PENDING')
    } else if (props.selectedStatus === 'PAYING') {
      list = list.filter(u => (u.totalSpent || 0) > 0)
    }
  }

  if (props.sortBy === 'spent') {
    list.sort((a, b) => (b.totalSpent || 0) - (a.totalSpent || 0))
  } else if (props.sortBy === 'oldest') {
    list.sort((a, b) => String(a.createdAt || a.id || '').localeCompare(String(b.createdAt || b.id || '')))
  } else if (!props.serverPagination) {
    list.sort((a, b) => String(b.createdAt || b.id || '').localeCompare(String(a.createdAt || a.id || '')))
  }

  return list
})

const activePage = computed(() => (props.serverPagination ? props.currentPage : localPage.value))
const activeTotalPages = computed(() =>
  props.serverPagination ? Math.max(1, props.totalPages) : (Math.ceil(filteredUsers.value.length / itemsPerPage) || 1)
)
const activeTotalItems = computed(() =>
  props.serverPagination ? props.totalItems : filteredUsers.value.length
)

const paginatedUsers = computed(() => {
  if (props.serverPagination) return filteredUsers.value
  const start = (localPage.value - 1) * itemsPerPage
  return filteredUsers.value.slice(start, start + itemsPerPage)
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

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return { text: localeStore.t('Hoạt động', 'Active'), class: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' }
    case 'BANNED':
      return { text: localeStore.t('Bị khóa', 'Banned'), class: 'bg-rose-500/10 text-rose-400 border border-rose-500/20' }
    case 'PENDING':
      return { text: localeStore.t('Chờ xác thực', 'Pending'), class: 'bg-amber-500/10 text-amber-400 border border-amber-500/20' }
    default:
      return { text: status, class: 'bg-slate-500/10 text-slate-400 border border-slate-500/20' }
  }
}
</script>

<template>
  <!-- =========================================================================
       SECTION: BẢNG QUẢN LÝ NGƯỜI DÙNG (USER DATA TABLE & CONTROLS)
       ========================================================================= -->
  <section class="bg-[#11141c] border border-[#222732] rounded-lg overflow-hidden space-y-4 p-4 sm:p-5">
    <!-- Hàng Công Cụ: Tìm Kiếm, Bộ Lọc & Sắp Xếp -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#1f2533]">
      <!-- Thanh tìm kiếm -->
      <div class="relative flex-1 max-w-md">
        <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          :value="searchQuery"
          @input="emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
          type="text"
          :placeholder="localeStore.t('Tìm theo Username, Email hoặc Mã User...', 'Search by Username, Email or User ID...')"
          class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-amber-400 rounded-md pl-9 pr-8 py-2 text-sm text-white placeholder-slate-500 outline-none transition"
        />
        <button
          v-if="searchQuery"
          @click="emit('update:searchQuery', '')"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          :title="localeStore.t('Xóa tìm kiếm', 'Clear search')"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Bộ Lọc Trạng Thái & Dropdown Sắp Xếp -->
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <!-- Filter Tabs -->
        <div class="flex items-center gap-1 bg-[#0c0e14] border border-[#1f2533] p-1 rounded-md">
          <button
            @click="emit('update:selectedStatus', 'all')"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="selectedStatus === 'all' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Tất cả', 'All') }}
          </button>
          <button
            @click="emit('update:selectedStatus', 'ACTIVE')"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="selectedStatus === 'ACTIVE' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Hoạt động', 'Active') }}
          </button>
          <button
            @click="emit('update:selectedStatus', 'PAYING')"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="selectedStatus === 'PAYING' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Đã nạp tiền', 'Paying') }}
          </button>
          <button
            @click="emit('update:selectedStatus', 'BANNED')"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="selectedStatus === 'BANNED' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Bị khóa', 'Banned') }}
          </button>
          <button
            @click="emit('update:selectedStatus', 'PENDING')"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="selectedStatus === 'PENDING' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Chờ duyệt', 'Pending') }}
          </button>
        </div>

        <!-- Sort By Dropdown -->
        <div class="flex items-center gap-1.5 bg-[#0c0e14] border border-[#1f2533] px-2.5 py-1.5 rounded-md">
          <ArrowUpDown class="w-3.5 h-3.5 text-slate-400" />
          <select
            :value="sortBy"
            @change="emit('update:sortBy', ($event.target as HTMLSelectElement).value)"
            class="bg-transparent text-slate-300 text-xs outline-none cursor-pointer"
          >
            <option value="newest" class="bg-[#11141c] text-white">{{ localeStore.t('Mới nhất', 'Newest') }}</option>
            <option value="spent" class="bg-[#11141c] text-white">{{ localeStore.t('Nạp nhiều nhất', 'Top Spent') }}</option>
            <option value="oldest" class="bg-[#11141c] text-white">{{ localeStore.t('Cũ nhất', 'Oldest') }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Thông tin số lượng kết quả -->
    <div v-if="searchQuery" class="flex items-center justify-end text-xs text-slate-400">
      <span>{{ localeStore.t(`Kết quả khớp với từ khóa "${searchQuery}"`, `Results matching "${searchQuery}"`) }}</span>
    </div>

    <!-- Bảng Dữ Liệu (Responsive Data Table) -->
    <div class="border border-[#1f2533] rounded-lg overflow-x-auto">
      <table class="w-full text-left text-xs border-collapse">
        <thead class="bg-[#0b0e14] border-b border-[#1f2533] text-slate-400 uppercase tracking-wider font-semibold">
          <tr>
            <th class="py-3 px-4">{{ localeStore.t('Tài Khoản / Email', 'Account / Email') }}</th>
            <th class="py-3 px-3">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
            <th class="py-3 px-3">{{ localeStore.t('Vai Trò', 'Role') }}</th>
            <th class="py-3 px-3">{{ localeStore.t('Đã Nạp (VND)', 'Total Spent (VND)') }}</th>
            <th class="py-3 px-3">{{ localeStore.t('Kho Đồ', 'Inventory') }}</th>
            <th class="py-3 px-3">{{ localeStore.t('Ngày Tạo', 'Created At') }}</th>
            <th class="py-3 px-3 text-right">{{ localeStore.t('Hành Động', 'Actions') }}</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-[#181d28]">
          <!-- TRẠNG THÁI ĐANG TẢI DỮ LIỆU BẢNG -->
          <tr v-if="isLoading">
            <td colspan="7" class="py-12">
              <DataLoading
                mode="admin"
                size="md"
                :text="localeStore.t('Đang đồng bộ danh sách tài khoản...', 'Syncing account list...')"
                :sub-text="localeStore.t('Tra cứu thông tin quyền hạn, số dư nạp và túi đồ...', 'Fetching permissions, spending and inventory...')"
                min-height="160px"
              />
            </td>
          </tr>

          <!-- DANH SÁCH DỮ LIỆU KHI TẢI XONG -->
          <template v-else>
            <tr
              v-for="user in paginatedUsers"
              :key="user.id"
              class="hover:bg-[#141822] transition group"
            >
            <!-- Cột 1: Thông tin người dùng (Clickable điều hướng sang Hồ Sơ) -->
            <td class="py-3 px-4">
              <div class="flex items-center gap-3">
                <!-- Avatar Link -->
                <RouterLink
                  :to="'/admin/users/' + user.id"
                  class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none hover:scale-105 hover:ring-2 hover:ring-amber-400 transition"
                  :class="user.role?.toLowerCase() === 'admin' ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40' : 'bg-slate-800 text-slate-300'"
                  :title="localeStore.t('Xem hồ sơ người dùng', 'View user profile')"
                >
                  {{ (user.username || '??').slice(0, 2).toUpperCase() }}
                </RouterLink>

                <!-- Tên người dùng & Email -->
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <RouterLink
                      :to="'/admin/users/' + user.id"
                      class="font-bold text-white text-sm truncate hover:text-amber-400 hover:underline transition cursor-pointer"
                      :title="localeStore.t('Bấm để xem hồ sơ người dùng', 'Click to view user profile')"
                    >
                      {{ user.username || localeStore.t('Khách', 'Guest') }}
                    </RouterLink>
                    <span v-if="user.role?.toLowerCase() === 'admin'" class="px-1.5 py-0.2 rounded text-[10px] bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30 shrink-0">
                      ADMIN
                    </span>
                  </div>
                  <div class="text-slate-400 text-xs truncate">
                    {{ user.email }} • <span class="text-slate-500 font-mono">{{ user.id }}</span>
                  </div>
                </div>
              </div>
            </td>

            <!-- Cột 2: Trạng thái & Trực tuyến -->
            <td class="py-3 px-3 whitespace-nowrap">
              <div class="flex flex-col items-start gap-1">
                <span
                  class="px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1"
                  :class="getStatusBadge(user.status).class"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="user.status === 'ACTIVE' ? 'bg-emerald-400' : user.status === 'BANNED' ? 'bg-rose-400' : 'bg-amber-400'"></span>
                  <span>{{ getStatusBadge(user.status).text }}</span>
                </span>
                <div v-if="user.isWebOnline || user.isGameOnline" class="flex items-center gap-1">
                  <span v-if="user.isWebOnline" class="px-1.5 py-0 rounded text-[9px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">WEB</span>
                  <span v-if="user.isGameOnline" class="px-1.5 py-0 rounded text-[9px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">GAME</span>
                </div>
              </div>
            </td>

            <!-- Cột 3: Vai trò -->
            <td class="py-3 px-3 whitespace-nowrap">
              <span class="text-slate-300 font-medium capitalize">
                {{ user.role?.toLowerCase() === 'admin' ? localeStore.t('Quản Trị Viên', 'Admin') : localeStore.t('Người Dùng', 'User') }}
              </span>
            </td>

            <!-- Cột 4: Tổng nạp -->
            <td class="py-3 px-3 whitespace-nowrap">
              <div v-if="user.totalSpent > 0" class="font-bold text-amber-300 text-xs">
                {{ formatVND(user.totalSpent) }}
                <span class="text-[10px] text-slate-500 block font-normal">{{ user.orderCount }} {{ localeStore.t('đơn', 'orders') }}</span>
              </div>
              <span v-else class="text-slate-500">0 ₫</span>
            </td>

            <!-- Cột 5: Túi đồ -->
            <td class="py-3 px-3 whitespace-nowrap">
              <span
                class="px-2 py-0.5 rounded text-[11px] font-medium"
                :class="(user.ownedItemKeys || []).length > 0 ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20' : 'text-slate-500'"
              >
                {{ (user.ownedItemKeys || []).length }} {{ localeStore.t('vật phẩm', 'items') }}
              </span>
            </td>

            <!-- Cột 6: Ngày tham gia -->
            <td class="py-3 px-3 whitespace-nowrap text-slate-400 text-xs">
              <div>{{ formatDate(user.createdAt || user.joinedDate) }}</div>
            </td>

            <!-- Cột 7: Nút Hành Động -->
            <td class="py-3 px-3 whitespace-nowrap text-right">
              <div class="flex items-center justify-end gap-2">
                <!-- Nút Icon Mở Hồ Sơ Chi Tiết (UserCog) -->
                <RouterLink
                  :to="'/admin/users/' + user.id"
                  class="p-2 rounded-lg bg-[#141822] hover:bg-amber-400 hover:text-black text-slate-400 border border-[#262e40] hover:border-amber-400 transition inline-flex items-center justify-center cursor-pointer shadow-xs"
                  :title="localeStore.t('Mở hồ sơ & quản lý chi tiết người dùng', 'Open user profile & details')"
                >
                  <UserCog class="w-4 h-4" />
                </RouterLink>

                <!-- Nút Khóa / Mở Khóa Nhanh (Ẩn với Admin & chính tài khoản đang đăng nhập) -->
                <button
                  v-if="canBanUser(user)"
                  @click="handleBanClick(user)"
                  class="p-2 rounded-lg transition cursor-pointer border border-transparent"
                  :class="user.status === 'BANNED' ? 'hover:bg-emerald-500/15 text-rose-400 hover:text-emerald-400 hover:border-emerald-500/30' : 'hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 hover:border-rose-500/30'"
                  :title="user.status === 'BANNED' ? localeStore.t('Mở khóa tài khoản', 'Unban account') : localeStore.t('Khóa tài khoản', 'Ban account')"
                >
                  <Unlock v-if="user.status === 'BANNED'" class="w-4 h-4" />
                  <Lock v-else class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

          <!-- Trạng thái trống (Không tìm thấy kết quả) -->
          <tr v-if="filteredUsers.length === 0">
            <td colspan="7" class="py-12 text-center text-slate-400 space-y-2">
              <ShieldAlert class="w-8 h-8 text-slate-500 mx-auto" />
              <div class="text-sm font-medium text-slate-300">{{ localeStore.t('Không tìm thấy người dùng nào phù hợp', 'No matching users found') }}</div>
              <p class="text-xs text-slate-500">{{ localeStore.t('Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.', 'Try changing your search keywords or resetting filters.') }}</p>
            </td>
          </tr>
        </template>
      </tbody>
      </table>
    </div>

    <!-- Thanh Phân Trang & Thống Kê Footer -->
    <div
      v-if="!isLoading && paginatedUsers.length > 0"
      class="pt-3 border-t border-[#1f2533] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 font-mono"
    >
      <div>
        {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ paginatedUsers.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ activeTotalItems }}</strong> {{ localeStore.t('tài khoản', 'accounts') }}
      </div>

      <div class="flex items-center gap-1.5 select-none">
        <button
          @click="goToPage(activePage - 1)"
          :disabled="activePage === 1"
          class="p-1.5 rounded bg-[#181d28] border border-[#262c3b] hover:border-amber-400 text-zinc-300 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          :title="localeStore.t('Trang trước', 'Previous page')"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-3 py-1 bg-[#141822] border border-[#222732] rounded text-white font-bold">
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
  </section>
</template>

