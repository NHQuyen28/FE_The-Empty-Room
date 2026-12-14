<script setup lang="ts">
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { ArrowLeft, UserX, CheckCircle, AlertCircle } from 'lucide-vue-next'

// Types & Services
import type { AdminOrder, AdminUser, BanActionPayload, UserEditPayload } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { isLocalhost } from '../../utils/env'
import { normalizePaymentStatus } from '../../utils/paymentStatus'
import { getApiErrorMessage } from '../../utils/apiErrors'
import { sampleAdminUsers, sampleAdminOrders } from '../../data/samples'
import { useLocaleStore } from '../../stores/locale'

// Components con của trang chi tiết
import AdminUserProfileCard from '../../components/admin/AdminUserProfileCard.vue'
import AdminUserInventorySection from '../../components/admin/AdminUserInventorySection.vue'
import AdminUserOrdersSection from '../../components/admin/AdminUserOrdersSection.vue'
import AdminUserBanModal from '../../components/admin/AdminUserBanModal.vue'
import DataLoading from '../../components/common/DataLoading.vue'

const AdminOrderDetailModal = defineAsyncComponent(() => import('../../components/admin/AdminOrderDetailModal.vue'))

const route = useRoute()
const localeStore = useLocaleStore()

const isLoading = ref(true)
const userId = computed(() => String(route.params.id || ''))

// Chế độ View / Edit (Mặc định là FALSE - Pure View Mode)
const isEditing = ref(false)
const isBanModalOpen = ref(false)
const isSavingProfile = ref(false)
const isBanSubmitting = ref(false)

// Tìm và tải người dùng phản ứng theo route params
const user = ref<AdminUser | null>(null)
const userOrders = ref<AdminOrder[]>([])
const selectedOrderForDetail = ref<AdminOrder | null>(null)
const isOrderDetailOpen = ref(false)

const normalizeUserOrders = (rawOrders: any[] = [], u?: AdminUser | null): AdminOrder[] => {
  return rawOrders.map((o: any) => {
    const status = normalizePaymentStatus(o.paymentStatus || o.status)
    return {
      ...o,
      username: o.username || u?.username || '',
      userEmail: o.userEmail || u?.email || '',
      userId: o.userId || u?.id || '',
      paymentStatus: status,
      status
    }
  })
}

const handleViewOrderDetail = (order: AdminOrder) => {
  selectedOrderForDetail.value = order
  isOrderDetailOpen.value = true
}

const loadUserData = async (id: string) => {
  isLoading.value = true
  isEditing.value = false
  try {
    const res = await adminService.getUserDetails(id)
    if (res.data?.user) {
      user.value = res.data.user
      userOrders.value = normalizeUserOrders(res.data.orders || [], res.data.user)
    } else if (res.data) {
      const dataAny = res.data as any
      user.value = dataAny
      userOrders.value = normalizeUserOrders(dataAny.orders || [], dataAny)
    } else if (isLocalhost()) {
      const sampleUser = sampleAdminUsers.find(u => u.id === id) || sampleAdminUsers[0]
      user.value = sampleUser || null
      userOrders.value = sampleUser
        ? normalizeUserOrders(sampleAdminOrders.filter(o => o.userId === sampleUser.id), sampleUser)
        : []
    } else {
      user.value = null
      userOrders.value = []
    }
  } catch (err) {
    console.error('Không thể tải thông tin người dùng từ máy chủ:', err)
    if (isLocalhost()) {
      const sampleUser = sampleAdminUsers.find(u => u.id === id) || sampleAdminUsers[0]
      user.value = sampleUser || null
      userOrders.value = sampleUser
        ? normalizeUserOrders(sampleAdminOrders.filter(o => o.userId === sampleUser.id), sampleUser)
        : []
    } else {
      user.value = null
      userOrders.value = []
    }
  } finally {
    isLoading.value = false
  }
}

watch(
  userId,
  (newId) => {
    if (newId) {
      loadUserData(newId)
    }
  },
  { immediate: true }
)

// Cuộn đến phân khu Edit khi người dùng toggle
const scrollToSection = (sectionId: string) => {
  const el = document.getElementById(sectionId)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

const toggleEdit = () => {
  isEditing.value = !isEditing.value
  if (isEditing.value) {
    setTimeout(() => scrollToSection('edit-section'), 50)
  }
}

// Toast thông báo thao tác Admin trên User Detail
const toastMessage = ref<{ type: 'success' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

const showToast = (text: string, type: 'success' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4000)
}

// Xử lý lưu thông tin cập nhật (Gọi API BE)
const handleSave = async (payload: UserEditPayload) => {
  if (!user.value || isSavingProfile.value) return
  isSavingProfile.value = true

  try {
    const res = await adminService.updateUser(user.value.id, {
      role: payload.role,
      status: payload.status,
      bio: payload.bio ?? '',
      displayName: payload.displayName
    })

    if (res.data) {
      user.value = {
        ...user.value,
        ...res.data
      }
    } else {
      user.value.displayName = payload.displayName
      user.value.bio = payload.bio
      user.value.role = payload.role
      user.value.status = payload.status
    }
    isEditing.value = false
    showToast(
      localeStore.t(
        'Đã lưu thay đổi hồ sơ người dùng lên máy chủ.',
        'Saved user profile changes to server.'
      ),
      'success'
    )
  } catch (err: any) {
    console.error('Lỗi khi cập nhật người dùng qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể lưu thay đổi hồ sơ người dùng. Vui lòng thử lại.',
        'Failed to save user profile changes. Please try again.'
      ),
      'error'
    )
  } finally {
    isSavingProfile.value = false
  }
}

// Xử lý Khóa tài khoản từ Modal (Gọi API BE)
const handleBan = async (payload: BanActionPayload) => {
  if (!user.value || isBanSubmitting.value) return
  isBanSubmitting.value = true

  try {
    const res = await adminService.banUser(user.value.id, {
      reason: payload.reason,
      duration: payload.duration,
      note: payload.note
    })

    if (res.data) {
      user.value = {
        ...user.value,
        ...res.data
      }
    } else {
      user.value.status = 'BANNED'
      user.value.banInfo = {
        reason: payload.reason,
        duration: payload.duration,
        durationText: payload.durationText,
        bannedAt: new Date().toISOString(),
        note: payload.note
      }
    }
    isBanModalOpen.value = false
    showToast(
      localeStore.t(
        `Đã khóa tài khoản "${user.value.username}".`,
        `Banned account "${user.value.username}".`
      ),
      'success'
    )
  } catch (err: any) {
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

// Xử lý Mở khóa tài khoản từ Modal (Gọi API BE)
const handleUnban = async (_id: string) => {
  if (!user.value || isBanSubmitting.value) return
  isBanSubmitting.value = true

  try {
    const res = await adminService.unbanUser(user.value.id)
    if (res.data) {
      user.value = {
        ...user.value,
        ...res.data
      }
    } else {
      user.value.status = 'ACTIVE'
      delete user.value.banInfo
    }
    isBanModalOpen.value = false
    showToast(
      localeStore.t(
        `Đã mở khóa tài khoản "${user.value.username}".`,
        `Unbanned account "${user.value.username}".`
      ),
      'success'
    )
  } catch (err: any) {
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
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans pb-12">
    <!-- Toast Notification Banner -->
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

    <!-- TRẠNG THÁI 1: ĐANG TẢI HỒ SƠ -->
    <div v-if="isLoading" class="p-12 bg-[#11141c] border border-[#222732] rounded-xl">
      <DataLoading
        mode="admin"
        size="md"
        :text="localeStore.t('Đang tra cứu hồ sơ người dùng...', 'Looking up user profile...')"
        :sub-text="localeStore.t('Truy xuất lịch sử giao dịch và kho đồ từ cơ sở dữ liệu...', 'Fetching transaction history and inventory...')"
        min-height="300px"
      />
    </div>

    <!-- TRẠNG THÁI 2: KHÔNG TÌM THẤY NGƯỜI DÙNG -->
    <div
      v-else-if="!user"
      class="p-12 bg-[#11141c] border border-[#222732] rounded-xl text-center space-y-4"
    >
      <UserX class="w-12 h-12 text-rose-400 mx-auto" />
      <div class="space-y-1">
        <h2 class="text-xl font-bold text-white">{{ localeStore.t('Không Tìm Thấy Tài Khoản', 'Account Not Found') }}</h2>
        <p class="text-xs text-slate-400">
          {{ localeStore.t('Mã tài khoản', 'Account ID') }} <strong class="text-amber-400">{{ userId }}</strong> {{ localeStore.t('không tồn tại trong hệ thống hoặc đã bị xóa.', 'does not exist or has been deleted.') }}
        </p>
      </div>
      <RouterLink
        to="/admin/users"
        class="inline-flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition"
      >
        <ArrowLeft class="w-4 h-4" />
        <span>{{ localeStore.t('Quay Lại Danh Sách Người Dùng', 'Back to User List') }}</span>
      </RouterLink>
    </div>

    <!-- TRẠNG THÁI 3: HIỂN THỊ TRỌN VẸN TRANG HỒ SƠ CHI TIẾT (MẶC ĐỊNH LÀ CHẾ ĐỘ VIEW) -->
    <div v-else class="space-y-6">
      <!-- Nút quay lại danh sách -->
      <div class="flex items-center justify-between">
        <RouterLink
          to="/admin/users"
          class="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-amber-400 transition"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>{{ localeStore.t('Quay lại Danh sách Người dùng', 'Back to User List') }}</span>
        </RouterLink>
      </div>

      <!-- 1. HÀNG CHÍNH: HỒ SƠ CHI TIẾT NGƯỜI DÙNG -->
      <AdminUserProfileCard
        :user="user"
        :is-editing="isEditing"
        :is-saving="isSavingProfile"
        @toggle-edit="toggleEdit"
        @open-ban-modal="isBanModalOpen = true"
        @update:is-editing="isEditing = $event"
        @save="handleSave"
      />

      <!-- 2. KHO ĐỒ SỞ HỮU (INVENTORY ITEMS TƯƠNG TỰ STORE/PROFILE) -->
      <AdminUserInventorySection
        :owned-item-keys="user.ownedItemKeys"
      />

      <!-- 3. LỊCH SỬ ĐƠN HÀNG CỦA NGƯỜI DÙNG -->
      <AdminUserOrdersSection
        :orders="userOrders"
        @view-detail="handleViewOrderDetail"
      />

      <!-- 4. MODAL XEM CHI TIẾT ĐƠN HÀNG -->
      <AdminOrderDetailModal
        :is-open="isOrderDetailOpen"
        :order="selectedOrderForDetail"
        :allow-cancel="false"
        @close="isOrderDetailOpen = false"
      />

      <!-- 5. MODAL XỬ LÝ KHÓA / MỞ KHÓA TÀI KHOẢN -->
      <AdminUserBanModal
        :is-open="isBanModalOpen"
        :user="user"
        :is-loading="isBanSubmitting"
        @close="!isBanSubmitting && (isBanModalOpen = false)"
        @confirm-ban="handleBan"
        @confirm-unban="handleUnban"
      />
    </div>
  </div>
</template>
