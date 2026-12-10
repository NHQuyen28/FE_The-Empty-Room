<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Newspaper,
  CheckCircle,
  AlertCircle
} from 'lucide-vue-next'
import type {
  AdminNewsPost,
  NewsStatsSummary
} from '../../types/admin'

import AdminNewsStatsCards from '../../components/admin/AdminNewsStatsCards.vue'
import AdminNewsTable from '../../components/admin/AdminNewsTable.vue'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal.vue'
import { adminService } from '../../services/adminService'
import { isLocalhost } from '../../utils/env'
import { sampleAdminNews } from '../../data/samples'
import { useLocaleStore } from '../../stores/locale'

const router = useRouter()
const localeStore = useLocaleStore()

// Dữ liệu phản ứng danh sách bài viết từ Backend API
const posts = ref<AdminNewsPost[]>([])
const isLoading = ref(true)

const loadNewsPosts = async () => {
  isLoading.value = true
  try {
    const res = await adminService.getAdminNews()
    posts.value = res.data || []
    if (isLocalhost() && posts.value.length === 0) {
      posts.value = [...sampleAdminNews]
    }
  } catch (err) {
    console.error('Lỗi khi tải bài viết admin từ máy chủ:', err)
    posts.value = isLocalhost() ? [...sampleAdminNews] : []
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadNewsPosts()
})

// Toast thông báo Admin
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: any = null

const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4000)
}

// Thống kê động thời gian thực
const stats = computed<NewsStatsSummary>(() => {
  return {
    totalPosts: posts.value.length,
    publishedCount: posts.value.filter(p => p.status === 'published' || p.status === 'pinned').length,
    draftCount: posts.value.filter(p => p.status === 'draft').length,
    pinnedCount: posts.value.filter(p => p.pinned || p.status === 'pinned').length,
    totalViews: posts.value.reduce((sum, p) => sum + p.viewsCount, 0)
  }
})

const handleTogglePin = async (postId: string) => {
  const post = posts.value.find(p => p.id === postId)
  if (post) {
    post.pinned = !post.pinned
    try {
      await adminService.pinNews(postId, post.pinned)
    } catch (err) {
      console.error('Lỗi khi ghim bài viết qua API:', err)
    }
    if (post.pinned) {
      post.status = 'pinned'
      showToast(`Đã ghim bài viết "${post.title}" lên đầu trang chủ!`, 'info')
    } else {
      post.status = 'published'
      showToast(`Đã bỏ ghim bài viết "${post.title}".`, 'info')
    }
  }
}

const postPendingEditDraft = ref<AdminNewsPost | null>(null)
const isMovingToDraftForEdit = ref(false)

const handleEditPost = (post: AdminNewsPost) => {
  if (post.status === 'published' || post.status === 'pinned') {
    postPendingEditDraft.value = post
    return
  }
  router.push(`/admin/news/editor/${post.id}`)
}

const confirmEditPublishedPost = async () => {
  const post = postPendingEditDraft.value
  if (!post || isMovingToDraftForEdit.value) return

  isMovingToDraftForEdit.value = true
  try {
    await adminService.updateNewsStatus(post.id, 'draft')
    post.status = 'draft'
    post.pinned = false
    const targetId = post.id
    postPendingEditDraft.value = null
    router.push(`/admin/news/editor/${targetId}`)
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

const postPendingToggleStatus = ref<AdminNewsPost | null>(null)
const isTogglingStatus = ref(false)

const handleToggleStatus = (postId: string) => {
  const post = posts.value.find(p => p.id === postId)
  if (post) {
    postPendingToggleStatus.value = post
  }
}

const confirmToggleStatus = async () => {
  const post = postPendingToggleStatus.value
  if (!post || isTogglingStatus.value) return

  isTogglingStatus.value = true
  const nextStatus = (post.status === 'published' || post.status === 'pinned') ? 'draft' : 'published'
  if (nextStatus === 'draft') {
    post.status = 'draft'
    post.pinned = false
    showToast(
      localeStore.t(`Đã chuyển bài viết "${post.title}" về dạng bản nháp.`, `Moved post "${post.title}" to draft.`),
      'info'
    )
  } else {
    post.status = 'published'
    showToast(
      localeStore.t(`Đã xuất bản bài viết "${post.title}" trực tuyến.`, `Published post "${post.title}" online.`),
      'success'
    )
  }
  try {
    await adminService.updateNewsStatus(post.id, nextStatus)
  } catch (err) {
    console.error('Lỗi khi đổi trạng thái bài viết qua API:', err)
  } finally {
    postPendingToggleStatus.value = null
    isTogglingStatus.value = false
  }
}

const postPendingDelete = ref<AdminNewsPost | null>(null)
const isDeletingPost = ref(false)

const handleDeletePost = (postId: string) => {
  const post = posts.value.find(p => p.id === postId)
  if (post) {
    postPendingDelete.value = post
  }
}

const confirmDeletePost = async () => {
  const post = postPendingDelete.value
  if (!post || isDeletingPost.value) return

  isDeletingPost.value = true
  try {
    await adminService.deleteNews(post.id)
  } catch (err) {
    console.error('Lỗi khi xóa bài viết qua API:', err)
  } finally {
    posts.value = posts.value.filter(p => p.id !== post.id)
    showToast(
      localeStore.t(`Đã xóa bài viết "${post.title}".`, `Deleted post "${post.title}".`),
      'error'
    )
    postPendingDelete.value = null
    isDeletingPost.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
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
          'fixed bottom-6 right-6 z-50 p-4 rounded-lg border shadow-xl flex items-center gap-3 font-mono text-xs max-w-md',
          toastMessage.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-200' :
          toastMessage.type === 'error' ? 'bg-red-950 border-red-500 text-red-200' :
          'bg-sky-950 border-sky-500 text-sky-200'
        ]"
      >
        <CheckCircle v-if="toastMessage.type === 'success'" class="w-5 h-5 text-emerald-400 shrink-0" />
        <AlertCircle v-else class="w-5 h-5 text-sky-400 shrink-0" />
        <span>{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#222732]">
      <h1 class="text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
        <Newspaper class="w-6 h-6 text-amber-400" />
        <span>{{ localeStore.t('HỆ THỐNG QUẢN TRỊ BẢN TIN', 'NEWS MANAGEMENT SYSTEM') }}</span>
      </h1>
    </div>

    <!-- 4 KPI Summary Cards -->
    <AdminNewsStatsCards :stats="stats" />

    <!-- Bảng Dữ Liệu Bản Tin -->
    <div class="mt-6">
      <AdminNewsTable
        :posts="posts"
        :is-loading="isLoading"
        @editPost="handleEditPost"
        @togglePin="handleTogglePin"
        @toggleStatus="handleToggleStatus"
        @deletePost="handleDeletePost"
      />
    </div>

    <!-- Modal Xác Nhận Chuyển Sang Bản Nháp Để Chỉnh Sửa Ngay -->
    <AdminConfirmModal
      :is-open="!!postPendingEditDraft"
      :is-loading="isMovingToDraftForEdit"
      :title="localeStore.t('Chuyển sang bản nháp để chỉnh sửa', 'Move to Draft to Edit')"
      :message="localeStore.t(
        `Bài viết '${postPendingEditDraft?.title || ''}' hiện đang được xuất bản. Bạn có muốn chuyển sang bản nháp và mở trang chỉnh sửa ngay không?`,
        `Post '${postPendingEditDraft?.title || ''}' is currently published. Move it to draft and open the editor now?`
      )"
      :confirm-text="localeStore.t('Chuyển Nháp & Chỉnh Sửa', 'Move to Draft & Edit')"
      @close="postPendingEditDraft = null"
      @confirm="confirmEditPublishedPost"
    />

    <!-- Modal Xác Nhận Đổi Trạng Thái Nháp / Xuất Bản -->
    <AdminConfirmModal
      :is-open="!!postPendingToggleStatus"
      :is-loading="isTogglingStatus"
      :title="(postPendingToggleStatus?.status === 'published' || postPendingToggleStatus?.status === 'pinned')
        ? localeStore.t('Chuyển bài viết về bản nháp', 'Move Post to Draft')
        : localeStore.t('Xuất bản bài viết', 'Publish Post')"
      :message="(postPendingToggleStatus?.status === 'published' || postPendingToggleStatus?.status === 'pinned')
        ? localeStore.t(
            `Bạn có chắc chắn muốn chuyển bài viết '${postPendingToggleStatus?.title || ''}' về bản nháp? Người chơi sẽ không còn thấy bài viết này.`,
            `Are you sure you want to move '${postPendingToggleStatus?.title || ''}' to draft? Players will no longer see it.`
          )
        : localeStore.t(
            `Bạn có chắc chắn muốn xuất bản trực tuyến bài viết '${postPendingToggleStatus?.title || ''}'?`,
            `Are you sure you want to publish '${postPendingToggleStatus?.title || ''}' online?`
          )"
      :confirm-text="(postPendingToggleStatus?.status === 'published' || postPendingToggleStatus?.status === 'pinned')
        ? localeStore.t('Chuyển Về Nháp', 'Move to Draft')
        : localeStore.t('Xuất Bản', 'Publish')"
      @close="postPendingToggleStatus = null"
      @confirm="confirmToggleStatus"
    />

    <!-- Modal Xác Nhận Xóa Bài Viết -->
    <AdminConfirmModal
      :is-open="!!postPendingDelete"
      :is-loading="isDeletingPost"
      :title="localeStore.t('Xác nhận xóa bài viết', 'Confirm Delete Post')"
      :message="localeStore.t(
        `Bạn có chắc chắn muốn xóa bài viết '${postPendingDelete?.title || ''}'? Hành động này không thể hoàn tác.`,
        `Are you sure you want to delete '${postPendingDelete?.title || ''}'? This action cannot be undone.`
      )"
      @close="postPendingDelete = null"
      @confirm="confirmDeletePost"
    />
  </div>
</template>

