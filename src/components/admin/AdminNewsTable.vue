<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Pin,
  FileEdit,
  Clock,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Newspaper,
  Eye
} from 'lucide-vue-next'
import type { AdminNewsPost } from '../../types/admin'
import { getNewsCategoryBadge, formatDate } from '../../utils/formatters'
import DataLoading from '../common/DataLoading.vue'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = withDefaults(
  defineProps<{
    posts: AdminNewsPost[]
    isLoading?: boolean
  }>(),
  {
    isLoading: false
  }
)

const emit = defineEmits<{
  (e: 'editPost', post: AdminNewsPost): void
  (e: 'togglePin', postId: string): void
  (e: 'toggleStatus', postId: string): void
  (e: 'deletePost', postId: string): void
}>()

const searchQuery = ref('')
const selectedCategory = ref<'all' | 'patch' | 'devlog'>('all')
const selectedStatus = ref<'all' | 'published' | 'draft' | 'pinned'>('all')
const currentPage = ref(1)
const itemsPerPage = 6

const filteredPosts = computed(() => {
  return props.posts.filter(p => {
    // Filter theo Category
    if (selectedCategory.value !== 'all' && p.category !== selectedCategory.value) {
      return false
    }

    // Filter theo Status
    if (selectedStatus.value === 'pinned') {
      if (!p.pinned && p.status !== 'pinned') return false
    } else if (selectedStatus.value !== 'all' && p.status !== selectedStatus.value) {
      return false
    }

    // Search query
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim()
      const matchTitle = p.title.toLowerCase().includes(q)
      const matchAuthor = p.author.toLowerCase().includes(q)
      const matchId = p.id.toLowerCase().includes(q)
      return matchTitle || matchAuthor || matchId
    }

    return true
  })
})

const totalPages = computed(() => Math.ceil(filteredPosts.value.length / itemsPerPage) || 1)

const paginatedPosts = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filteredPosts.value.slice(start, start + itemsPerPage)
})

const counts = computed(() => ({
  all: props.posts.length,
  patch: props.posts.filter(p => p.category === 'patch').length,
  devlog: props.posts.filter(p => p.category === 'devlog').length
}))

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

const handleCategoryChange = (cat: 'all' | 'patch' | 'devlog') => {
  selectedCategory.value = cat
  currentPage.value = 1
}
</script>

<template>
  <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
    <!-- Header Controls -->
    <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
      <!-- Category Tabs -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          @click="handleCategoryChange('all')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5',
            selectedCategory === 'all'
              ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <span>{{ localeStore.t('TẤT CẢ', 'ALL') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', selectedCategory === 'all' ? 'bg-black/30 text-black' : 'bg-zinc-800 text-zinc-300']">
            {{ counts.all }}
          </span>
        </button>

        <button
          @click="handleCategoryChange('patch')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5',
            selectedCategory === 'patch'
              ? 'bg-emerald-500 text-black font-bold shadow-md shadow-emerald-500/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <span>{{ localeStore.t('BẢN CẬP NHẬT', 'PATCH NOTES') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', selectedCategory === 'patch' ? 'bg-black/30 text-black' : 'bg-emerald-950 text-emerald-300']">
            {{ counts.patch }}
          </span>
        </button>

        <button
          @click="handleCategoryChange('devlog')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5',
            selectedCategory === 'devlog'
              ? 'bg-blue-500 text-white font-bold shadow-md shadow-blue-500/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <span>{{ localeStore.t('DEVLOG', 'DEVLOG') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', selectedCategory === 'devlog' ? 'bg-black/30 text-white' : 'bg-blue-950 text-blue-300']">
            {{ counts.devlog }}
          </span>
        </button>
      </div>

      <!-- Search + Create Button -->
      <div class="flex items-center gap-3 w-full lg:w-auto">
        <div class="relative flex-1 lg:w-64">
          <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="localeStore.t('Tìm theo tiêu đề, tác giả...', 'Search by title, author...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded text-sm text-zinc-200 pl-9 pr-3 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500"
          />
        </div>

        <router-link
          to="/admin/news/editor"
          class="px-3.5 py-1.5 rounded bg-amber-400 text-black font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-300 transition-colors shadow-md shadow-amber-400/20 whitespace-nowrap"
        >
          <Plus class="w-4 h-4" />
          <span>{{ localeStore.t('Tạo Bản Tin Mới', 'Create New Post') }}</span>
        </router-link>
      </div>
    </div>

    <!-- Table Section -->
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm text-zinc-300 border-collapse">
        <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
          <tr>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Bài Viết', 'Post') }}</th>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Chuyên Mục', 'Category') }}</th>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Tác Giả', 'Author') }}</th>
            <th class="py-3.5 px-4 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Thời Gian Đăng / Sửa', 'Published / Updated') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#1c2230]">
          <!-- TRẠNG THÁI ĐANG TẢI DỮ LIỆU BẢNG -->
          <tr v-if="isLoading">
            <td colspan="6" class="py-12">
              <DataLoading
                mode="admin"
                size="md"
                :text="localeStore.t('Đang đồng bộ cơ sở dữ liệu bản tin...', 'Syncing news database...')"
                :sub-text="localeStore.t('Tra cứu danh sách bài viết và trạng thái xuất bản...', 'Fetching posts and publish status...')"
                min-height="160px"
              />
            </td>
          </tr>

          <!-- DANH SÁCH BÀI VIẾT KHI ĐÃ TẢI XONG -->
          <template v-else>
            <tr
              v-for="post in paginatedPosts"
              :key="post.id"
              class="hover:bg-[#151922] transition-colors group"
            >
            <!-- Bài viết & Preview -->
            <td class="py-3.5 px-4 max-w-sm">
              <div class="flex items-center gap-3">
                <RouterLink
                  :to="`/admin/news/${post.id}`"
                  class="w-12 h-12 rounded bg-[#181d28] border border-[#2a3040] hover:border-amber-400 flex items-center justify-center shrink-0 overflow-hidden text-zinc-500 transition group/img cursor-pointer"
                  title="Bấm để xem chi tiết bài đăng"
                >
                  <img
                    v-if="post.imageUrl"
                    :src="post.imageUrl"
                    :alt="post.title"
                    class="w-full h-full object-cover group-hover/img:scale-105 transition"
                  />
                  <Newspaper v-else class="w-6 h-6 text-zinc-400 group-hover/img:text-amber-400 transition" />
                </RouterLink>
                <div class="min-w-0">
                  <RouterLink
                    :to="`/admin/news/${post.id}`"
                    class="font-bold text-white hover:text-amber-400 hover:underline transition-colors line-clamp-1 flex items-center gap-1.5 cursor-pointer"
                    title="Bấm để xem chi tiết bài đăng"
                  >
                    <Pin v-if="post.pinned" class="w-3.5 h-3.5 text-amber-400 shrink-0 fill-amber-400" />
                    <span>{{ post.title }}</span>
                  </RouterLink>
                </div>
              </div>
            </td>

            <!-- Chuyên mục -->
            <td class="py-3.5 px-4 whitespace-nowrap">
              <span
                :class="[
                  'text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-semibold',
                  getNewsCategoryBadge(post.category).bg
                ]"
              >
                {{ getNewsCategoryBadge(post.category).label.split(' // ')[0] }}
              </span>
            </td>

            <!-- Tác giả -->
            <td class="py-3.5 px-4 whitespace-nowrap">
              <div class="font-medium text-white">{{ post.author }}</div>
              <div class="text-xs text-zinc-500 font-mono">{{ post.authorRole }}</div>
            </td>

            <!-- Trạng thái -->
            <td class="py-3.5 px-4 text-center whitespace-nowrap">
              <!-- Pinned -->
              <span
                v-if="post.pinned || post.status === 'pinned'"
                class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-mono font-semibold bg-amber-950/70 text-amber-300 border border-amber-600/50"
              >
                <Pin class="w-3 h-3 fill-amber-300" />
                <span>{{ localeStore.t('GHIM NỔI BẬT', 'PINNED') }}</span>
              </span>

              <!-- Published -->
              <span
                v-else-if="post.status === 'published'"
                class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-semibold bg-emerald-950/70 text-emerald-300 border border-emerald-700/50"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>{{ localeStore.t('XUẤT BẢN', 'PUBLISHED') }}</span>
              </span>

              <!-- Draft -->
              <span
                v-else
                class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-semibold bg-zinc-800/80 text-zinc-400 border border-zinc-700/50"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-zinc-500"></span>
                <span>{{ localeStore.t('BẢN NHÁP', 'DRAFT') }}</span>
              </span>
            </td>

            <!-- Thời gian Đăng & SỬA LẦN CUỐI (Yêu cầu quan trọng của User) -->
            <td class="py-3.5 px-4 whitespace-nowrap">
              <div class="text-xs font-mono text-zinc-300 flex items-center gap-1">
                <span class="text-zinc-500">{{ localeStore.t('Đăng:', 'Posted:') }}</span>
                <span>{{ formatDate(post.createdAt, '--') }}</span>
              </div>

              <!-- HIỂN THỊ THỜI GIAN EDIT (NẾU CÓ) -->
              <div
                v-if="post.updatedAt"
                class="text-[11px] font-mono text-amber-400 flex items-center gap-1 mt-1 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20 max-w-fit"
                :title="localeStore.t('Thời điểm bài viết được chỉnh sửa lần gần nhất', 'Last updated time')"
              >
                <Clock class="w-3 h-3 text-amber-400 shrink-0" />
                <span>{{ localeStore.t('Đã sửa:', 'Updated:') }} {{ formatDate(post.updatedAt, '--') }}</span>
              </div>
              <div v-else class="text-[10px] font-mono text-zinc-600 mt-0.5">
                {{ localeStore.t('Chưa chỉnh sửa', 'Not edited') }}
              </div>
            </td>

            <!-- Thao tác -->
            <td class="py-3.5 px-4 text-right whitespace-nowrap">
              <div class="flex items-center justify-end gap-1.5">
                <!-- Xem chi tiết bài viết (View Details) -->
                <RouterLink
                  :to="`/admin/news/${post.id}`"
                  :title="localeStore.t('Xem chi tiết bài viết', 'View post details')"
                  class="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-[#202736] rounded transition-colors"
                >
                  <Eye class="w-4 h-4" />
                </RouterLink>

                <!-- Ghim bài -->
                <button
                  @click="emit('togglePin', post.id)"
                  :title="post.pinned ? localeStore.t('Bỏ ghim trang chủ', 'Unpin from home') : localeStore.t('Ghim lên đầu trang chủ', 'Pin to top')"
                  :class="[
                    'p-1.5 rounded transition-colors',
                    post.pinned
                      ? 'text-amber-400 bg-amber-400/10 hover:bg-amber-400/20'
                      : 'text-zinc-400 hover:text-amber-400 hover:bg-[#202736]'
                  ]"
                >
                  <Pin class="w-4 h-4" :class="{ 'fill-amber-400': post.pinned }" />
                </button>

                <!-- Chỉnh sửa (nếu đang xuất bản sẽ xác nhận chuyển nháp rồi sang trang Editor luôn) -->
                <button
                  type="button"
                  @click="emit('editPost', post)"
                  :title="localeStore.t('Chỉnh sửa bài viết trên trang Editor', 'Edit post in Editor')"
                  class="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-[#202736] rounded transition-colors cursor-pointer"
                >
                  <Edit class="w-4 h-4" />
                </button>

                <!-- Đổi trạng thái Nháp / Xuất bản -->
                <button
                  @click="emit('toggleStatus', post.id)"
                  :title="post.status === 'published' ? localeStore.t('Chuyển về bản nháp', 'Move to draft') : localeStore.t('Xuất bản trực tuyến', 'Publish online')"
                  class="p-1.5 text-zinc-400 hover:text-emerald-400 hover:bg-[#202736] rounded transition-colors"
                >
                  <FileEdit class="w-4 h-4" />
                </button>

                <!-- Xóa bài -->
                <button
                  @click="emit('deletePost', post.id)"
                  :title="localeStore.t('Xóa bài viết này', 'Delete this post')"
                  class="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-950/30 rounded transition-colors"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

            <tr v-if="filteredPosts.length === 0">
              <td colspan="6" class="py-12 text-center text-zinc-500 font-mono text-sm">
                <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                {{ localeStore.t('Không tìm thấy bài viết nào phù hợp với điều kiện tìm kiếm.', 'No posts found matching your search criteria.') }}
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Pagination Footer -->
    <div class="p-4 border-t border-[#222732] flex items-center justify-between text-xs text-zinc-400 font-mono bg-[#141822]">
      <div>
        {{ localeStore.t('Hiển thị', 'Showing') }} {{ paginatedPosts.length }} / {{ filteredPosts.length }} {{ localeStore.t('bài viết', 'posts') }}
        <span v-if="filteredPosts.length !== posts.length">({{ localeStore.t('tổng', 'total') }} {{ posts.length }} {{ localeStore.t('bài', 'posts') }})</span>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="goToPage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:bg-[#222732] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-300"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-2">{{ localeStore.t('Trang', 'Page') }} {{ currentPage }} / {{ totalPages }}</span>

        <button
          @click="goToPage(currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:bg-[#222732] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-300"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
