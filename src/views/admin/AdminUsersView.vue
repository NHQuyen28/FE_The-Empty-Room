<script setup lang="ts">
import { ref, computed, onMounted, watch, defineAsyncComponent } from 'vue'
import { RefreshCw, CheckCircle, AlertCircle } from 'lucide-vue-next'

import type { AdminUser, BanActionPayload, UserStatsSummary } from '../../types/admin'
import { useAdminStore } from '../../stores/admin'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { getApiErrorMessage } from '../../utils/apiErrors'

// Components con
import AdminUserStatsCards from '../../components/admin/AdminUserStatsCards.vue'
import AdminUserTable from '../../components/admin/AdminUserTable.vue'

const AdminUserBanModal = defineAsyncComponent(() => import('../../components/admin/AdminUserBanModal.vue'))

const adminStore = useAdminStore()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

// Trạng thái tải & danh sách người dùng
const isLoading = ref(true)
const isRefreshing = ref(false)
const users = ref<AdminUser[]>([])
const baselineUsers = ref<AdminUser[]>([])
const baselineTotalItems = ref(0)

// Trạng thái tìm kiếm, bộ lọc & phân trang chuẩn DB
const searchQuery = ref('')
const selectedStatus = ref('all')
const sortBy = ref('newest')
const currentPage = ref(1)
const itemsPerPage = 10
const totalItems = ref(0)
const totalPages = ref(1)

// Toast thông báo
const toastMessage = ref<{ type: 'success' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
const showToast = (text: string, type: 'success' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4500)
}

// Trạng thái Modal Khóa / Mở khóa nhanh
const isBanModalOpen = ref(false)
const activeUser = ref<AdminUser | null>(null)
const isBanSubmitting = ref(false)

const isClientFilteredMode = computed(() => selectedStatus.value === 'PAYING' || sortBy.value !== 'newest')

const loadBaselineStats = async () => {
  try {
    const list = await adminStore.fetchUsers({ page: 1, limit: 100 })
    baselineUsers.value = list || []
    baselineTotalItems.value = adminStore.userPaging?.totalItems || baselineUsers.value.length
  } catch {
    // Bỏ qua lỗi phụ khi tải thống kê tổng
  }
}

const loadUsers = async () => {
  isLoading.value = true
  try {
    const apiStatus =
      selectedStatus.value === 'ACTIVE' ||
      selectedStatus.value === 'BANNED' ||
      selectedStatus.value === 'PENDING'
        ? selectedStatus.value
        : undefined

    const list = await adminStore.fetchUsers({
      page: isClientFilteredMode.value ? 1 : currentPage.value,
      limit: isClientFilteredMode.value ? 100 : itemsPerPage,
      status: apiStatus,
      search: searchQuery.value.trim() || undefined
    })
    users.value = list || []
    totalItems.value = adminStore.userPaging?.totalItems ?? users.value.length
    totalPages.value = Math.max(1, adminStore.userPaging?.totalPages ?? 1)

    if (!apiStatus && !searchQuery.value.trim() && currentPage.value === 1) {
      baselineTotalItems.value = totalItems.value
      if (baselineUsers.value.length === 0) {
        baselineUsers.value = users.value
      }
    }
  } catch (err) {
    console.error('Lỗi khi tải danh sách người dùng từ máy chủ:', err)
    users.value = []
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể tải danh sách người dùng từ máy chủ.',
        'Failed to load users from server.'
      ),
      'error'
    )
  } finally {
    isLoading.value = false
  }
}

let searchDebounce: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    currentPage.value = 1
    loadUsers()
  }, 350)
})

watch([selectedStatus, sortBy], () => {
  currentPage.value = 1
  loadUsers()
})

const handlePageChange = (page: number) => {
  currentPage.value = page
  if (!isClientFilteredMode.value) {
    loadUsers()
  }
}

onMounted(async () => {
  await loadBaselineStats()
  await loadUsers()
})

// Tính toán 4 chỉ số thống kê người dùng (luôn giữ số tổng hệ thống, không bị xóa khi lọc bảng)
const userStats = computed<UserStatsSummary>(() => {
  const list = baselineUsers.value.length > 0 ? baselineUsers.value : users.value
  const total = Math.max(list.length, baselineTotalItems.value)
  const active = list.filter(u => String(u.status || '').toUpperCase() === 'ACTIVE').length
  const paying = list.filter(u => Number(u.totalSpent || 0) > 0).length
  const banned = list.filter(u => String(u.status || '').toUpperCase() === 'BANNED').length

  return {
    totalUsers: total,
    activeUsers: active,
    payingUsers: paying,
    bannedUsers: banned
  }
})

// Mở modal khóa / mở khóa tài khoản (chặn tự khóa chính mình & chặn khóa Admin)
const openBanModal = (user: AdminUser) => {
  if (user.id === authStore.user?.id) {
    showToast(
      localeStore.t('Bạn không thể tự khóa tài khoản của chính mình.', 'You cannot ban your own account.'),
      'error'
    )
    return
  }
  if (user.role?.toLowerCase() === 'admin') {
    showToast(
      localeStore.t('Không thể khóa tài khoản Quản trị viên khác.', 'Cannot ban another Admin account.'),
      'error'
    )
    return
  }
  activeUser.value = user
  isBanModalOpen.value = true
}

// Xử lý xác nhận Khóa tài khoản (không ghi đè local khi BE từ chối)
const handleConfirmBan = async (payload: BanActionPayload) => {
  if (isBanSubmitting.value) return
  isBanSubmitting.value = true
  try {
    await adminStore.banUser(payload.userId, {
      reason: payload.reason,
      duration: payload.duration,
      note: payload.note
    })
    isBanModalOpen.value = false
    showToast(
      localeStore.t('Đã khóa tài khoản thành công.', 'Account banned successfully.'),
      'success'
    )
    await Promise.all([loadBaselineStats(), loadUsers()])
  } catch (err) {
    console.error('Lỗi khi khóa tài khoản qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể khóa tài khoản. Vui lòng thử lại.',
        'Failed to ban account. Please try again.'
      ),
      'error'
    )
  } finally {
    isBanSubmitting.value = false
  }
}

// Xử lý xác nhận Mở khóa tài khoản
const handleConfirmUnban = async (userId: string) => {
  if (isBanSubmitting.value) return
  isBanSubmitting.value = true
  try {
    await adminStore.unbanUser(userId)
    isBanModalOpen.value = false
    showToast(
      localeStore.t('Đã mở khóa tài khoản thành công.', 'Account unbanned successfully.'),
      'success'
    )
    await Promise.all([loadBaselineStats(), loadUsers()])
  } catch (err) {
    console.error('Lỗi khi mở khóa tài khoản qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể mở khóa tài khoản. Vui lòng thử lại.',
        'Failed to unban account. Please try again.'
      ),
      'error'
    )
  } finally {
    isBanSubmitting.value = false
  }
}

// Làm mới dữ liệu
const refreshData = async () => {
  isRefreshing.value = true
  try {
    await Promise.all([loadBaselineStats(), loadUsers()])
  } finally {
    isRefreshing.value = false
  }
}
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans">
    <!-- Header của Trang Quản Lý Người Dùng -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide flex items-center gap-2">
        <span>{{ localeStore.t('QUẢN LÝ NGƯỜI DÙNG', 'USER MANAGEMENT') }}</span>
      </h1>

      <!-- Action buttons -->
      <div class="flex items-center gap-2">
        <button
          @click="refreshData"
          :disabled="isRefreshing"
          class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer shadow-sm"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshing }" />
          <span>{{ isRefreshing ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới danh sách', 'Refresh list') }}</span>
        </button>
      </div>
    </div>

    <!-- 1. 4 Thẻ Thống Kê Người Dùng -->
    <AdminUserStatsCards :stats="userStats" />

    <!-- Toast Notification -->
    <transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="toastMessage"
        :class="[
          'fixed bottom-6 right-6 z-[80] p-4 rounded-lg border shadow-xl flex items-center gap-3 font-mono text-xs max-w-md',
          toastMessage.type === 'success'
            ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
            : 'bg-red-950 border-red-500 text-red-200'
        ]"
      >
        <CheckCircle v-if="toastMessage.type === 'success'" class="w-5 h-5 text-emerald-400 shrink-0" />
        <AlertCircle v-else class="w-5 h-5 text-red-400 shrink-0" />
        <span>{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- 2. Bảng Danh Sách Người Dùng -->
    <AdminUserTable
      :users="users"
      :is-loading="isLoading"
      :server-pagination="!isClientFilteredMode"
      :current-page="currentPage"
      :total-pages="totalPages"
      :total-items="totalItems"
      v-model:search-query="searchQuery"
      v-model:selected-status="selectedStatus"
      v-model:sort-by="sortBy"
      @update:current-page="handlePageChange"
      @ban="openBanModal"
      @ban-user="openBanModal"
    />

    <!-- Modal Khóa / Mở Khóa Tài Khoản -->
    <AdminUserBanModal
      :is-open="isBanModalOpen"
      :user="activeUser"
      :is-loading="isBanSubmitting"
      @close="!isBanSubmitting && (isBanModalOpen = false)"
      @confirm-ban="handleConfirmBan"
      @confirm-unban="handleConfirmUnban"
    />
  </div>
</template>
