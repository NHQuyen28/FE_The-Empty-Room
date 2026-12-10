<script setup lang="ts">
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import { RefreshCw } from 'lucide-vue-next'

import type { AdminUser, BanActionPayload, UserStatsSummary } from '../../types/admin'
import { useAdminStore } from '../../stores/admin'
import { useLocaleStore } from '../../stores/locale'

// Components con
import AdminUserStatsCards from '../../components/admin/AdminUserStatsCards.vue'
import AdminUserTable from '../../components/admin/AdminUserTable.vue'

const AdminUserBanModal = defineAsyncComponent(() => import('../../components/admin/AdminUserBanModal.vue'))

const adminStore = useAdminStore()
const localeStore = useLocaleStore()

// Trạng thái tải & danh sách người dùng
const isLoading = ref(true)
const isRefreshing = ref(false)
const users = ref<AdminUser[]>([])

// Trạng thái tìm kiếm & bộ lọc
const searchQuery = ref('')
const selectedStatus = ref('all')
const sortBy = ref('newest')

// Trạng thái Modal Khóa / Mở khóa nhanh
const isBanModalOpen = ref(false)
const activeUser = ref<AdminUser | null>(null)

const loadUsers = async () => {
  isLoading.value = true
  try {
    const list = await adminStore.fetchUsers({
      limit: 100
    })
    users.value = list || []
  } catch (err) {
    console.error('Lỗi khi tải danh sách người dùng từ máy chủ:', err)
    users.value = []
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadUsers()
})

// Tính toán 4 chỉ số thống kê người dùng (luôn tính trên toàn bộ danh sách, không bị ảnh hưởng bởi bộ lọc bảng)
const userStats = computed<UserStatsSummary>(() => {
  const list = users.value || []
  const total = Math.max(list.length, adminStore.userPaging?.totalItems || 0)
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

// Mở modal khóa / mở khóa tài khoản
const openBanModal = (user: AdminUser) => {
  activeUser.value = user
  isBanModalOpen.value = true
}

// Xử lý xác nhận Khóa tài khoản
const handleConfirmBan = async (payload: BanActionPayload) => {
  try {
    await adminStore.banUser(payload.userId, {
      reason: payload.reason,
      duration: payload.duration,
      note: payload.note
    })
  } catch (err) {
    console.error('Lỗi khi khóa tài khoản qua API, cập nhật local:', err)
  }

  const target = users.value.find(u => u.id === payload.userId)
  if (target) {
    target.status = 'BANNED'
    target.banInfo = {
      reason: payload.reason,
      duration: payload.duration,
      durationText: payload.durationText,
      bannedAt: new Date().toISOString(),
      note: payload.note
    }
  }
  isBanModalOpen.value = false
}

// Xử lý xác nhận Mở khóa tài khoản
const handleConfirmUnban = async (userId: string) => {
  try {
    await adminStore.unbanUser(userId)
  } catch (err) {
    console.error('Lỗi khi mở khóa tài khoản qua API, cập nhật local:', err)
  }

  const target = users.value.find(u => u.id === userId)
  if (target) {
    target.status = 'ACTIVE'
    delete target.banInfo
  }
  isBanModalOpen.value = false
}

// Làm mới dữ liệu
const refreshData = async () => {
  isRefreshing.value = true
  try {
    await loadUsers()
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

    <!-- 2. Bảng Danh Sách Người Dùng -->
    <AdminUserTable
      :users="users"
      :is-loading="isLoading"
      v-model:search-query="searchQuery"
      v-model:selected-status="selectedStatus"
      v-model:sort-by="sortBy"
      @ban="openBanModal"
      @ban-user="openBanModal"
    />

    <!-- Modal Khóa / Mở Khóa Tài Khoản -->
    <AdminUserBanModal
      :is-open="isBanModalOpen"
      :user="activeUser"
      @close="isBanModalOpen = false"
      @confirm-ban="handleConfirmBan"
      @confirm-unban="handleConfirmUnban"
    />
  </div>
</template>
