<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import {
  ArrowLeft,
  Edit,
  Pin,
  Trash2,
  CheckCircle,
  AlertCircle,
  ShieldAlert
} from 'lucide-vue-next'
import type { AdminNewsPost } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { isLocalhost } from '../../utils/env'
import { getApiErrorMessage } from '../../utils/apiErrors'
import { sampleAdminNews } from '../../data/samples'
import NewsDetail from '../../components/news/NewsDetail.vue'
import RetroModal from '../../components/common/RetroModal.vue'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal.vue'
import DataLoading from '../../components/common/DataLoading.vue'
import { useLocaleStore } from '../../stores/locale'
import { localizeNewsPost } from '../../data/samples/translations'

const route = useRoute()
const router = useRouter()
const localeStore = useLocaleStore()

const postId = computed(() => String(route.params.id || ''))
const post = ref<AdminNewsPost | null>(null)
const localizedPostTitle = computed(() =>
  post.value ? localizeNewsPost(post.value, localeStore.locale).title : ''
)
const isLoading = ref(true)
const errorMessage = ref('')

// Toast Notification
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: any = null

const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4000)
}

// Modal Xóa & Modal Xác Nhận Chuyển Nháp Để Sửa
const isDeleteModalOpen = ref(false)
const isDeleting = ref(false)
const isEditDraftModalOpen = ref(false)
const isMovingToDraftForEdit = ref(false)

const handleEditClick = () => {
  if (!post.value) return
  if (post.value.status === 'published' || post.value.status === 'pinned') {
    isEditDraftModalOpen.value = true
    return
  }
  router.push(`/admin/news/editor/${post.value.id}`)
}

const confirmEditPublishedPost = async () => {
  if (!post.value || isMovingToDraftForEdit.value) return
  isMovingToDraftForEdit.value = true
  try {
    await adminService.updateNewsStatus(post.value.id, 'draft')
    post.value.status = 'draft'
    post.value.pinned = false
    isEditDraftModalOpen.value = false
    router.push(`/admin/news/editor/${post.value.id}`)
  } catch (err) {
    console.error('Lỗi khi chuyển bài viết về bản nháp để chỉnh sửa:', err)
    showToast(
      localeStore.t('Không thể chuyển bài viết về bản nháp. Vui lòng thử lại.', 'Failed to move post to draft. Please try again.'),
      'error'
    )
  } finally {
    isMovingToDraftForEdit.value = false
  }
}

const loadPost = async () => {
  if (!postId.value) return
  isLoading.value = true
  errorMessage.value = ''
  try {
    const res = await adminService.getNewsById(postId.value)
    if (res.data) {
      post.value = res.data
    } else if (isLocalhost()) {
      const fallback = sampleAdminNews.find(p => p.id === postId.value) || sampleAdminNews[0] || null
      if (fallback) {
        post.value = { ...fallback }
      } else {
        errorMessage.value = 'Không tìm thấy thông tin bản tin này trong hệ thống.'
      }
    } else {
      errorMessage.value = 'Không tìm thấy thông tin bản tin này trong hệ thống.'
    }
  } catch (err: any) {
    console.error('Lỗi khi tải chi tiết bài viết admin:', err)
    if (isLocalhost()) {
      const fallback = sampleAdminNews.find(p => p.id === postId.value) || sampleAdminNews[0] || null
      if (fallback) {
        post.value = { ...fallback }
      } else {
        errorMessage.value = 'Không tìm thấy thông tin bản tin này trong hệ thống.'
      }
    } else {
      errorMessage.value = err?.message || 'Không thể tải dữ liệu bản tin từ máy chủ.'
    }
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadPost()
})

const isTogglingPin = ref(false)

const handleTogglePin = async () => {
  if (!post.value || isTogglingPin.value) return
  isTogglingPin.value = true
  const prevPinned = !!post.value.pinned
  const nextPinned = !prevPinned
  post.value.pinned = nextPinned
  try {
    await adminService.pinNews(post.value.id, nextPinned)
    if (nextPinned) {
      showToast(
        localeStore.t(
          `Đã ghim bài viết "${localizedPostTitle.value}" lên đầu trang chủ!`,
          `Pinned post "${localizedPostTitle.value}" to the top!`
        ),
        'info'
      )
    } else {
      showToast(
        localeStore.t(
          `Đã bỏ ghim bài viết "${localizedPostTitle.value}".`,
          `Unpinned post "${localizedPostTitle.value}".`
        ),
        'info'
      )
    }
  } catch (err) {
    post.value.pinned = prevPinned
    console.error('Lỗi khi ghim bài qua API:', err)
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể cập nhật trạng thái ghim bài viết.', 'Failed to update pin status.'),
      'error'
    )
  } finally {
    isTogglingPin.value = false
  }
}

const confirmDelete = async () => {
  if (!post.value) return
  isDeleting.value = true
  try {
    await adminService.deleteNews(post.value.id)
    showToast(
      localeStore.t(
        'Đã xóa bài viết thành công. Đang quay lại trang quản lý...',
        'Post deleted successfully. Returning to management page...'
      ),
      'success'
    )
    setTimeout(() => {
      router.push('/admin/news')
    }, 900)
  } catch (err: any) {
    console.error('Lỗi khi xóa bài viết qua API:', err)
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể xóa bài viết.', 'Failed to delete post.'),
      'error'
    )
    isDeleting.value = false
    isDeleteModalOpen.value = false
  }
}
</script>

<template>
  <div class="space-y-6 max-w-6xl mx-auto font-sans relative pb-12">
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
          toastMessage.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-200' :
          toastMessage.type === 'error' ? 'bg-rose-950 border-rose-500 text-rose-200' :
          'bg-sky-950 border-sky-500 text-sky-200'
        ]"
      >
        <CheckCircle v-if="toastMessage.type === 'success'" class="w-5 h-5 text-emerald-400 shrink-0" />
        <AlertCircle v-else class="w-5 h-5 shrink-0" :class="toastMessage.type === 'error' ? 'text-rose-400' : 'text-sky-400'" />
        <span>{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- TRẠNG THÁI ĐANG TẢI -->
    <div v-if="isLoading" class="p-12 bg-[#11141c] border border-[#222732] rounded-xl">
      <DataLoading
        mode="admin"
        size="md"
        :text="localeStore.t('Đang tải nội dung bản tin...', 'Loading news content...')"
        :sub-text="localeStore.t('Truy xuất dữ liệu bài viết từ cơ sở dữ liệu CMS...', 'Fetching post data from CMS database...')"
        min-height="300px"
      />
    </div>

    <!-- TRẠNG THÁI LỖI HOẶC KHÔNG TÌM THẤY -->
    <div
      v-else-if="!post"
      class="p-12 bg-[#11141c] border border-[#222732] rounded-xl text-center space-y-4"
    >
      <ShieldAlert class="w-12 h-12 text-rose-400 mx-auto" />
      <div class="space-y-1">
        <h2 class="text-xl font-bold text-white">{{ localeStore.t('Không Tìm Thấy Bài Viết', 'Post Not Found') }}</h2>
        <p class="text-xs text-slate-400">
          {{ errorMessage || localeStore.t('Mã bài viết không tồn tại hoặc đã bị xóa.', 'Post ID does not exist or has been deleted.') }}
        </p>
      </div>
      <RouterLink
        to="/admin/news"
        class="inline-flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition"
      >
        <ArrowLeft class="w-4 h-4" />
        <span>{{ localeStore.t('Quay Lại Danh Sách Bản Tin', 'Back to News List') }}</span>
      </RouterLink>
    </div>

    <!-- HIỂN THỊ CHI TIẾT BÀI VIẾT + THANH CÔNG CỤ QUẢN TRỊ -->
    <div v-else class="space-y-6">
      <!-- 1. THANH ĐIỀU HƯỚNG & CÔNG CỤ ADMIN (ADMIN ACTION BAR) -->
      <div class="bg-[#11141c] border border-[#222732] rounded-xl p-4 sm:p-5 shadow-lg space-y-4">
        <!-- Hàng 1: Breadcrumb + Nút Quay Lại + Status Badges -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#1c2230]">
          <div class="flex items-center gap-3">
            <RouterLink
              to="/admin/news"
              class="p-2 rounded-lg bg-[#181d28] border border-[#262c3b] hover:border-amber-400 text-zinc-300 hover:text-white transition cursor-pointer"
              :title="localeStore.t('Quay lại danh sách bản tin', 'Back to news list')"
            >
              <ArrowLeft class="w-4 h-4" />
            </RouterLink>

            <div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-mono text-zinc-500 uppercase">{{ localeStore.t('QUẢN TRỊ CMS', 'CMS ADMIN') }} //</span>
                <span class="text-xs font-mono text-amber-400 font-bold uppercase">{{ localeStore.t('XEM TRƯỚC BÀI ĐĂNG', 'POST PREVIEW') }}</span>
              </div>
              <h1 class="text-lg font-bold text-white tracking-wide truncate max-w-xl">
                {{ localizedPostTitle }}
              </h1>
            </div>
          </div>

          <!-- Nhóm Badge Trạng Thái -->
          <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
            <!-- Pinned badge -->
            <span
              v-if="post.pinned || post.status === 'pinned'"
              class="px-2.5 py-1 rounded bg-amber-950/70 text-amber-300 border border-amber-500/50 flex items-center gap-1 font-semibold"
            >
              <Pin class="w-3.5 h-3.5 fill-amber-300" />
              <span>{{ localeStore.t('GHIM ĐẦU TRANG', 'PINNED') }}</span>
            </span>

            <!-- Published vs Draft badge -->
            <span
              v-if="post.status === 'published' || post.status === 'pinned'"
              class="px-2.5 py-1 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-600/50 flex items-center gap-1.5 font-semibold"
            >
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>{{ localeStore.t('XUẤT BẢN TRỰC TUYẾN', 'PUBLISHED ONLINE') }}</span>
            </span>
            <span
              v-else
              class="px-2.5 py-1 rounded bg-zinc-800/80 text-zinc-400 border border-zinc-600/50 flex items-center gap-1.5 font-semibold"
            >
              <span class="w-2 h-2 rounded-full bg-zinc-500"></span>
              <span>{{ localeStore.t('BẢN NHÁP', 'DRAFT') }}</span>
            </span>
          </div>
        </div>

        <!-- Hàng 2: Cụm Nút Hành Động Quản Trị Viên -->
        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div class="flex flex-wrap items-center gap-2">
            <!-- Nút 1: Chỉnh sửa bài viết -->
            <button
              type="button"
              @click="handleEditClick"
              class="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs font-mono flex items-center gap-2 transition shadow-md shadow-amber-400/20 cursor-pointer"
            >
              <Edit class="w-3.5 h-3.5" />
              <span>{{ localeStore.t('CHỈNH SỬA BÀI VIẾT', 'EDIT POST') }}</span>
            </button>

            <!-- Nút 2: Ghim / Bỏ ghim -->
            <button
              type="button"
              :disabled="isTogglingPin"
              @click="handleTogglePin"
              class="px-3.5 py-2 rounded-lg text-xs font-mono font-medium flex items-center gap-1.5 border transition cursor-pointer disabled:opacity-50"
              :class="post.pinned
                ? 'bg-amber-400/15 text-amber-300 border-amber-400/40 hover:bg-amber-400/25'
                : 'bg-[#181d28] text-zinc-300 border-[#262c3b] hover:text-white hover:bg-[#202736]'"
            >
              <Pin class="w-3.5 h-3.5" :class="{ 'fill-amber-400': post.pinned }" />
              <span>{{ post.pinned ? localeStore.t('BỎ GHIM TRANG CHỦ', 'UNPIN') : localeStore.t('GHIM LÊN ĐẦU', 'PIN TO TOP') }}</span>
            </button>
          </div>

          <div class="flex items-center gap-2">
            <!-- Nút 3: Xóa bài viết -->
            <button
              type="button"
              @click="isDeleteModalOpen = true"
              class="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-mono font-medium flex items-center gap-1.5 transition cursor-pointer"
              :title="localeStore.t('Xóa bài viết vĩnh viễn', 'Delete post permanently')"
            >
              <Trash2 class="w-3.5 h-3.5" />
              <span>{{ localeStore.t('XÓA BÀI', 'DELETE POST') }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 2. NỘI DUNG BÀI VIẾT -->
      <div class="border border-[#222732] rounded-xl overflow-hidden shadow-2xl">
        <NewsDetail
          :post="post"
          :show-back-button="false"
          @back="router.push('/admin/news')"
        />
      </div>
    </div>

    <!-- Modal Xác Nhận Chuyển Sang Bản Nháp Để Chỉnh Sửa Ngay -->
    <AdminConfirmModal
      :is-open="isEditDraftModalOpen"
      :is-loading="isMovingToDraftForEdit"
      :title="localeStore.t('Chuyển sang bản nháp để chỉnh sửa', 'Move to Draft to Edit')"
      :message="localeStore.t(
        `Bài viết '${post?.title || ''}' hiện đang được xuất bản. Bạn có muốn chuyển sang bản nháp và mở trang chỉnh sửa ngay không?`,
        `Post '${post?.title || ''}' is currently published. Move it to draft and open the editor now?`
      )"
      :confirm-text="localeStore.t('Chuyển Nháp & Chỉnh Sửa', 'Move to Draft & Edit')"
      @close="isEditDraftModalOpen = false"
      @confirm="confirmEditPublishedPost"
    />

    <!-- MODAL XÁC NHẬN XÓA BÀI VIẾT -->
    <RetroModal
      :is-open="isDeleteModalOpen"
      :title="localeStore.t('XÁC NHẬN XÓA BÀI VIẾT', 'CONFIRM DELETE POST')"
      max-width="max-w-md"
      @close="isDeleteModalOpen = false"
    >
      <div class="space-y-4 font-mono text-xs">
        <div class="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded space-y-2">
          <div class="font-bold text-sm text-rose-400 flex items-center gap-2">
            <Trash2 class="w-4 h-4" />
            <span>{{ localeStore.t('CẢNH BÁO THAO TÁC NGUY HIỂM', 'DANGEROUS ACTION WARNING') }}</span>
          </div>
          <p class="leading-relaxed">
            {{ localeStore.t('Bạn có chắc chắn muốn xóa bài viết', 'Are you sure you want to delete') }} <strong class="text-white">"{{ post?.title }}"</strong>? {{ localeStore.t('Thao tác này sẽ xóa vĩnh viễn bài đăng khỏi hệ thống và không thể khôi phục.', 'This action will permanently delete the post and cannot be undone.') }}
          </p>
        </div>

        <div class="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            @click="isDeleteModalOpen = false"
            class="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded transition cursor-pointer"
          >
            {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
          </button>
          <button
            type="button"
            :disabled="isDeleting"
            @click="confirmDelete"
            class="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            <span>{{ isDeleting ? localeStore.t('Đang xóa...', 'Deleting...') : localeStore.t('XÁC NHẬN XÓA', 'CONFIRM DELETE') }}</span>
          </button>
        </div>
      </div>
    </RetroModal>
  </div>
</template>
