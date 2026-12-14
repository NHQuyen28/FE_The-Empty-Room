<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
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
import { getApiErrorMessage } from '../../utils/apiErrors'
import { sampleAdminNews } from '../../data/samples'
import { useLocaleStore } from '../../stores/locale'

const router = useRouter()
const localeStore = useLocaleStore()

// Dữ liệu phản ứng danh sách bài viết từ Backend API (phân trang chuẩn DB)
const posts = ref<AdminNewsPost[]>([])
const baselinePosts = ref<AdminNewsPost[]>([])
const isLoading = ref(true)
const selectedCategory = ref<'all' | 'patch' | 'devlog'>('all')
const selectedStatus = ref<'all' | 'published' | 'draft'>('all')
const searchQuery = ref('')
const currentPage = ref(1)
const itemsPerPage = 10
const totalItems = ref(0)
const totalPages = ref(1)

const loadBaselineStats = async () => {
  try {
    const res = await adminService.getAdminNews({ page: 1, limit: 100 })
    baselinePosts.value = res.data?.items || []
  } catch {
    // Giữ thống kê hiện tại nếu lỗi phụ
  }
}

const loadNewsPosts = async () => {
  isLoading.value = true
  try {
    const res = await adminService.getAdminNews({
      category: selectedCategory.value !== 'all' ? selectedCategory.value : undefined,
      status: selectedStatus.value !== 'all' ? selectedStatus.value : undefined,
      search: searchQuery.value.trim() || undefined,
      page: currentPage.value,
      limit: itemsPerPage
    })
    posts.value = res.data?.items || []
    totalItems.value = res.data?.pagination?.totalCount ?? posts.value.length
    totalPages.value = Math.max(1, res.data?.pagination?.totalPages ?? 1)

    if (
      isLocalhost() &&
      posts.value.length === 0 &&
      selectedCategory.value === 'all' &&
      selectedStatus.value === 'all' &&
      !searchQuery.value.trim()
    ) {
      posts.value = [...sampleAdminNews]
      baselinePosts.value = [...sampleAdminNews]
      totalItems.value = posts.value.length
      totalPages.value = 1
    }
  } catch (err) {
    console.error('Lỗi khi tải bài viết admin từ máy chủ:', err)
    if (isLocalhost()) {
      posts.value = [...sampleAdminNews]
      totalItems.value = posts.value.length
      totalPages.value = 1
    } else {
      posts.value = []
      totalItems.value = 0
      totalPages.value = 1
      showToast(
        getApiErrorMessage(err, localeStore.locale, 'Không thể tải danh sách bản tin.', 'Failed to load news posts.'),
        'error'
      )
    }
  } finally {
    isLoading.value = false
  }
}

let searchDebounce: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    currentPage.value = 1
    loadNewsPosts()
  }, 350)
})

watch([selectedCategory, selectedStatus], () => {
  currentPage.value = 1
  loadNewsPosts()
})

const handlePageChange = (page: number) => {
  currentPage.value = page
  loadNewsPosts()
}

onMounted(async () => {
  await loadBaselineStats()
  await loadNewsPosts()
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

// Thống kê động thời gian thực (giữ tổng ổn định ngay cả khi lọc bảng)
const stats = computed<NewsStatsSummary>(() => {
  const source = baselinePosts.value.length > 0 ? baselinePosts.value : posts.value
  return {
    totalPosts: Math.max(source.length, totalItems.value),
    publishedCount: source.filter(p => p.status === 'published').length,
    draftCount: source.filter(p => p.status === 'draft').length,
    pinnedCount: source.filter(p => !!p.pinned).length,
    totalViews: source.reduce((sum, p) => sum + (p.viewsCount || 0), 0)
  }
})

const categoryCounts = computed(() => {
  const source = baselinePosts.value.length > 0 ? baselinePosts.value : posts.value
  return {
    all: source.length,
    patch: source.filter(p => p.category === 'patch').length,
    devlog: source.filter(p => p.category === 'devlog').length
  }
})

const pinningPostIds = ref<Set<string>>(new Set())

const handleTogglePin = async (postId: string) => {
  if (pinningPostIds.value.has(postId)) return
  const post = posts.value.find(p => p.id === postId)
  if (!post) return

  pinningPostIds.value.add(postId)
  const prevPinned = !!post.pinned
  const nextPinned = !prevPinned
  post.pinned = nextPinned
  try {
    await adminService.pinNews(postId, nextPinned)
    showToast(
      nextPinned
        ? localeStore.t(`Đã ghim bài viết "${post.title}" lên đầu trang chủ!`, `Pinned post "${post.title}" to top!`)
        : localeStore.t(`Đã bỏ ghim bài viết "${post.title}".`, `Unpinned post "${post.title}".`),
      'info'
    )
    void loadBaselineStats()
  } catch (err) {
    post.pinned = prevPinned
    console.error('Lỗi khi ghim bài viết qua API:', err)
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể cập nhật trạng thái ghim bài viết.', 'Failed to update pin status.'),
      'error'
    )
  } finally {
    pinningPostIds.value.delete(postId)
  }
}

const postPendingEditDraft = ref<AdminNewsPost | null>(null)
const isMovingToDraftForEdit = ref(false)

const handleEditPost = (post: AdminNewsPost) => {
  if (post.status === 'published') {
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
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể chuyển bài viết về bản nháp. Vui lòng thử lại.',
        'Failed to move post to draft. Please try again.'
      ),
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
  const nextStatus: 'draft' | 'published' = post.status === 'published' ? 'draft' : 'published'
  try {
    await adminService.updateNewsStatus(post.id, nextStatus)
    post.status = nextStatus
    if (nextStatus === 'draft') {
      post.pinned = false
      showToast(
        localeStore.t(`Đã chuyển bài viết "${post.title}" về dạng bản nháp.`, `Moved post "${post.title}" to draft.`),
        'info'
      )
    } else {
      showToast(
        localeStore.t(`Đã xuất bản bài viết "${post.title}" trực tuyến.`, `Published post "${post.title}" online.`),
        'success'
      )
    }
    postPendingToggleStatus.value = null
    await Promise.all([loadBaselineStats(), loadNewsPosts()])
  } catch (err) {
    console.error('Lỗi khi đổi trạng thái bài viết qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể đổi trạng thái bài viết. Vui lòng thử lại.',
        'Failed to update post status. Please try again.'
      ),
      'error'
    )
  } finally {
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
    showToast(
      localeStore.t(`Đã xóa bài viết "${post.title}".`, `Deleted post "${post.title}".`),
      'info'
    )
    postPendingDelete.value = null
    await Promise.all([loadBaselineStats(), loadNewsPosts()])
  } catch (err) {
    console.error('Lỗi khi xóa bài viết qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể xóa bài viết. Vui lòng thử lại.',
        'Failed to delete post. Please try again.'
      ),
      'error'
    )
  } finally {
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
          'fixed bottom-6 right-6 z-[80] p-4 rounded-lg border shadow-xl flex items-center gap-3 font-mono text-xs max-w-md',
          toastMessage.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-200' :
          toastMessage.type === 'error' ? 'bg-red-950 border-red-500 text-red-200' :
          'bg-sky-950 border-sky-500 text-sky-200'
        ]"
      >
        <CheckCircle v-if="toastMessage.type === 'success'" class="w-5 h-5 text-emerald-400 shrink-0" />
        <AlertCircle v-else class="w-5 h-5 shrink-0" :class="toastMessage.type === 'error' ? 'text-red-400' : 'text-sky-400'" />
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
        :server-pagination="true"
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-items="totalItems"
        :category-counts="categoryCounts"
        v-model:selected-category="selectedCategory"
        v-model:selected-status="selectedStatus"
        v-model:search-query="searchQuery"
        @update:current-page="handlePageChange"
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

