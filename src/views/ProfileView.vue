<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { isLocalhost } from '../utils/env'
import { sampleProfileUser } from '../data/samples'

import TerminalAlert from '../components/common/TerminalAlert.vue'
import ProfileOverview from '../components/profile/ProfileOverview.vue'
import ProfileInventory from '../components/profile/ProfileInventory.vue'
import ProfileTicketCard from '../components/profile/ProfileTicketCard.vue'
import ProfilePaymentHistory from '../components/profile/ProfilePaymentHistory.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const currentUser = computed(() => authStore.user || (isLocalhost() ? sampleProfileUser : null))
const isAccessDenied = computed(() => route.query.accessDenied === 'admin_only')

// Điều hướng nếu chưa đăng nhập (ngoại trừ localhost dùng dữ liệu mẫu) hoặc đồng bộ hồ sơ mới nhất từ BE
onMounted(async () => {
  if (!authStore.isAuthenticated) {
    if (!isLocalhost()) {
      router.replace('/login')
    }
    return
  }
  try {
    await authStore.fetchProfile()
  } catch (err) {
    console.error('Không thể tải profile mới nhất:', err)
  }
})

// Xử lý đăng xuất
const handleLogout = async () => {
  await authStore.logout()
  router.push('/login')
}

const handleTicketRedeemed = async () => {
  if (authStore.isAuthenticated) {
    await authStore.fetchProfile().catch(() => null)
  }
}
</script>

<template>
  <div v-if="currentUser" class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto space-y-8 py-4 font-terminal">
    <!-- Cảnh báo khi người dùng thường cố truy cập Admin Console -->
    <TerminalAlert 
      v-if="isAccessDenied" 
      type="error" 
      message="[TRUY CẬP BỊ TỪ CHỐI // 403 FORBIDDEN] Khu vực Quản trị viên (Admin Console) yêu cầu thẩm quyền LEVEL_05 [SYSTEM_ADMIN]. Tài khoản khảo sát viên của bạn không có đặc quyền này."
    />

    <!-- MAIN DOSSIER WINDOW -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface shadow-2xl overflow-hidden">
      <!-- 1. Header & Overview Card (Chứa ID, Tên, Ngày gia nhập, Nút Quản lý hồ sơ, Logo Đăng xuất) -->
      <ProfileOverview 
        :user="currentUser!" 
        @logout="handleLogout" 
      />

      <!-- 2. Danh Mục Toàn Bộ Vật Phẩm Đã Mua (Full Inventory List Với Hình Ảnh Demo Sắc Nét) -->
      <div class="bg-backrooms-dark/60">
        <ProfileInventory :owned-keys="currentUser!.ownedItemKeys" />

        <!-- 3. Mã Quà Tặng & Đổi Trang Phục (Reward Ticket) -->
        <ProfileTicketCard @redeemed="handleTicketRedeemed" />

        <!-- 4. Lịch Sử Giao Dịch & Nạp Tiền (GET /api/payments/me) -->
        <ProfilePaymentHistory />
      </div>
    </div>
  </div>
</template>
