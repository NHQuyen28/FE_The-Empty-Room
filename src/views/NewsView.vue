<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Newspaper, ShieldAlert, ArrowLeft } from 'lucide-vue-next'
import NewsList from '../components/news/NewsList.vue'
import NewsDetail from '../components/news/NewsDetail.vue'
import DataLoading from '../components/common/DataLoading.vue'

import type { NewsCategory, NewsPost } from '../types/news'
import { useNewsStore } from '../stores/news'
import { useLocaleStore } from '../stores/locale'
import { localizeNewsPost } from '../data/samples/translations'

export type { NewsCategory, NewsPost }

const route = useRoute()
const router = useRouter()
const newsStore = useNewsStore()
const localeStore = useLocaleStore()

const newsPosts = ref<NewsPost[]>([])
const isLoading = ref(true)
const selectedCategory = ref<NewsCategory>('all')
const selectedPostId = ref<string | null>(route.params.id ? String(route.params.id) : null)
const isLoadingDetail = ref(Boolean(route.params.id))
const detailNotFound = ref(false)
const unavailablePostIds = new Set<string>()
let detailRequestSeq = 0

const loadNews = async () => {
  isLoading.value = true
  try {
    const list = await newsStore.fetchNews(selectedCategory.value)
    newsPosts.value = (list || []).filter(
      p => p.status?.toLowerCase() !== 'draft' && !unavailablePostIds.has(p.id)
    )
  } catch (err) {
    console.error('Lỗi khi tải tin tức từ máy chủ:', err)
    newsPosts.value = []
  } finally {
    isLoading.value = false
  }
}

const loadNewsDetail = async (id: string) => {
  const requestSeq = ++detailRequestSeq
  selectedPostId.value = id
  isLoadingDetail.value = true
  detailNotFound.value = false
  newsStore.clearCurrentPost()

  try {
    const detail = await newsStore.fetchNewsDetail(id)
    if (requestSeq !== detailRequestSeq) return

    if (!detail || detail.status?.toLowerCase() === 'draft') {
      unavailablePostIds.add(id)
      newsPosts.value = newsPosts.value.filter(p => p.id !== id)
      newsStore.clearCurrentPost()
      detailNotFound.value = true
      return
    }

    unavailablePostIds.delete(id)
    const idx = newsPosts.value.findIndex(p => p.id === id)
    if (idx !== -1) {
      newsPosts.value[idx] = detail
    } else {
      newsPosts.value.unshift(detail)
    }
  } catch {
    if (requestSeq !== detailRequestSeq) return
    unavailablePostIds.add(id)
    newsPosts.value = newsPosts.value.filter(p => p.id !== id)
    newsStore.clearCurrentPost()
    detailNotFound.value = true
  } finally {
    if (requestSeq === detailRequestSeq) {
      isLoadingDetail.value = false
    }
  }
}

// Đồng bộ với Router Param nếu truy cập /news/:id
onMounted(async () => {
  if (route.params.id) {
    await loadNewsDetail(String(route.params.id))
  } else {
    newsStore.clearCurrentPost()
  }
  void loadNews()
})

watch(() => route.params.id, async (newId) => {
  if (newId) {
    await loadNewsDetail(String(newId))
  } else {
    detailRequestSeq++
    selectedPostId.value = null
    detailNotFound.value = false
    isLoadingDetail.value = false
    newsStore.clearCurrentPost()
  }
})

watch(selectedCategory, () => {
  loadNews()
})

const localizedPosts = computed(() => {
  return newsPosts.value.map(post => localizeNewsPost(post, localeStore.locale))
})

const filteredPosts = computed(() => {
  if (selectedCategory.value === 'all') return localizedPosts.value
  return localizedPosts.value.filter(post => post.category === selectedCategory.value)
})

const activePost = computed(() => {
  if (!selectedPostId.value || isLoadingDetail.value || detailNotFound.value) return null
  const detail = newsStore.currentPost
  if (!detail || detail.id !== selectedPostId.value || detail.status?.toLowerCase() === 'draft') {
    return null
  }
  return localizeNewsPost(detail, localeStore.locale)
})

const viewPost = (id: string) => {
  selectedPostId.value = id
  isLoadingDetail.value = true
  detailNotFound.value = false
  newsStore.clearCurrentPost()
  router.push(`/news/${id}`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const backToList = () => {
  detailRequestSeq++
  selectedPostId.value = null
  detailNotFound.value = false
  isLoadingDetail.value = false
  newsStore.clearCurrentPost()
  router.push('/news')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto space-y-8 py-4">
    <!-- Header Bản Tin Lưu Trữ & Breadcrumb -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface p-4 sm:p-6 shadow-lg space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-backrooms-border pb-4">
        <div class="flex items-center gap-3">
          <Newspaper class="w-6 h-6 sm:w-8 sm:h-8 text-backrooms-rec shrink-0" />
          <h1 class="text-2xl sm:text-4xl font-classic font-bold text-white tracking-wide">
            {{ localeStore.t('TIN TỨC & BẢN CẬP NHẬT GAME', 'NEWS & GAME UPDATES') }}
          </h1>
        </div>
      </div>

      <!-- Tabs Phân Loại Danh Mục (Ẩn khi đang xem/tải chi tiết hoặc bài không tồn tại) -->
      <div v-if="!selectedPostId" class="flex flex-wrap gap-2 text-xs font-mono pt-1">
        <button
          @click="selectedCategory = 'all'"
          class="px-3 py-1.5 border transition cursor-pointer"
          :class="selectedCategory === 'all' 
            ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold' 
            : 'border-backrooms-border bg-backrooms-dark text-gray-300 hover:border-gray-500'"
        >
          {{ localeStore.t('TẤT CẢ BẢN TIN', 'ALL NEWS') }} ({{ newsPosts.length }})
        </button>
        <button
          @click="selectedCategory = 'patch'"
          class="px-3 py-1.5 border transition cursor-pointer"
          :class="selectedCategory === 'patch' 
            ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold' 
            : 'border-backrooms-border bg-backrooms-dark text-gray-300 hover:border-gray-500'"
        >
          {{ localeStore.t('BẢN CẬP NHẬT', 'PATCH NOTES') }}
        </button>
        <button
          @click="selectedCategory = 'devlog'"
          class="px-3 py-1.5 border transition cursor-pointer"
          :class="selectedCategory === 'devlog' 
            ? 'border-backrooms-yellow bg-backrooms-yellow text-black font-bold' 
            : 'border-backrooms-border bg-backrooms-dark text-gray-300 hover:border-gray-500'"
        >
          {{ localeStore.t('DEVLOG', 'DEVLOG') }}
        </button>
      </div>
    </div>

    <!-- Trạng Thái Đang Tải Chi Tiết Bài Đăng -->
    <DataLoading 
      v-if="selectedPostId && isLoadingDetail"
      mode="retro"
      :text="localeStore.t('ĐANG TẢI CHI TIẾT BẢN TIN...', 'LOADING ARTICLE DETAILS...')"
      min-height="280px"
    />

    <!-- Trạng Thái Bài Viết Không Tồn Tại Hoặc Đã Bị Ẩn -->
    <div 
      v-else-if="selectedPostId && (detailNotFound || !activePost)"
      class="border-2 border-backrooms-border bg-backrooms-surface p-10 sm:p-12 text-center space-y-4 font-mono shadow-lg"
    >
      <ShieldAlert class="w-10 h-10 text-backrooms-rec mx-auto" />
      <div class="space-y-2 max-w-lg mx-auto">
        <h2 class="text-base sm:text-lg font-bold text-white uppercase tracking-wider">
          {{ localeStore.t('BÀI VIẾT KHÔNG TỒN TẠI HOẶC ĐÃ BỊ ẨN', 'ARTICLE NOT FOUND OR UNAVAILABLE') }}
        </h2>
        <p class="text-xs sm:text-sm text-gray-400 leading-relaxed">
          {{ localeStore.t(
            'Bản tin bạn đang tìm kiếm không tồn tại, đã bị xóa hoặc hiện đang ở trạng thái bản nháp.',
            'The news article you are looking for does not exist, has been removed, or is currently unpublished.'
          ) }}
        </p>
      </div>
      <div class="pt-2">
        <button
          type="button"
          @click="backToList"
          class="inline-flex items-center gap-2 px-4 py-2 bg-[#ece9d8] text-black font-bold text-xs uppercase border-t border-l border-white border-b border-r border-black hover:bg-white active:translate-y-0.5 transition shadow cursor-pointer"
        >
          <ArrowLeft class="w-3.5 h-3.5 text-backrooms-rec" />
          <span>{{ localeStore.t('QUAY LẠI TẤT CẢ BẢN TIN', 'BACK TO ALL NEWS') }}</span>
        </button>
      </div>
    </div>

    <!-- Chế Độ 1: Xem Chi Tiết Bài Đăng -->
    <NewsDetail 
      v-else-if="activePost"
      :post="activePost"
      @back="backToList"
    />

    <!-- Trạng Thái Đang Tải Danh Sách -->
    <DataLoading 
      v-else-if="isLoading"
      mode="retro"
      :text="localeStore.t('ĐANG TẢI DANH SÁCH BẢN TIN...', 'LOADING NEWS LIST...')"
      min-height="280px"
    />

    <!-- Trạng Thái Trống -->
    <div 
      v-else-if="filteredPosts.length === 0"
      class="border-2 border-backrooms-border bg-backrooms-surface p-12 text-center space-y-3 font-mono"
    >
      <Newspaper class="w-10 h-10 text-backrooms-yellow/40 mx-auto" />
      <p class="text-sm sm:text-base font-bold text-gray-300 uppercase tracking-wider">
        {{ localeStore.t('CHƯA CÓ BẢN TIN NÀO TRONG MỤC NÀY', 'NO NEWS POSTS IN THIS CATEGORY') }}
      </p>
      <button
        v-if="selectedCategory !== 'all'"
        @click="selectedCategory = 'all'"
        class="mt-2 px-4 py-1.5 border border-backrooms-yellow bg-backrooms-yellow/10 text-backrooms-yellow hover:bg-backrooms-yellow hover:text-black text-xs font-bold uppercase transition cursor-pointer"
      >
        {{ localeStore.t('XEM TẤT CẢ BẢN TIN', 'VIEW ALL NEWS') }}
      </button>
    </div>

    <!-- Chế Độ 2: Danh Sách Các Bài Đăng -->
    <NewsList 
      v-else
      :posts="filteredPosts"
      @select="viewPost"
    />
  </div>
</template>
