<script setup lang="ts">
import { Calendar } from 'lucide-vue-next'
import type { NewsPost } from '../../types/news'
import { getNewsCategoryBadge, formatDate } from '../../utils/formatters'

defineProps<{
  posts: NewsPost[]
}>()

const emit = defineEmits<{
  (e: 'select', id: string): void
}>()
</script>

<template>
  <div class="space-y-4">
    <div 
      v-for="post in posts" 
      :key="post.id"
      @click="emit('select', post.id)"
      class="border-2 border-backrooms-border bg-backrooms-surface p-5 sm:p-6 hover:border-backrooms-yellow transition duration-200 cursor-pointer group shadow-md flex flex-col md:flex-row items-stretch justify-between gap-6"
    >
      <!-- CỘT NỘI DUNG CHÍNH (75-80% hoặc 100% nếu không có ảnh) -->
      <div class="flex-1 flex flex-col justify-between space-y-3">
        <div class="space-y-2">
          <!-- Header Meta: Phân loại, Ngày tháng, Thời gian đọc -->
          <div class="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
            <span 
              class="px-2 py-0.5 text-[10px] font-bold border uppercase shadow"
              :class="getNewsCategoryBadge(post.category).bg"
            >
              {{ getNewsCategoryBadge(post.category).label }}
            </span>
            <span class="text-gray-500">•</span>
            <span class="flex items-center gap-1 text-gray-400">
              <Calendar class="w-3 h-3 text-backrooms-yellow" />
              {{ formatDate(post.createdAt, '') }}
            </span>
          </div>

          <!-- Tiêu đề bài viết -->
          <h2 class="font-classic text-lg sm:text-2xl font-bold text-white group-hover:text-backrooms-yellow transition leading-snug">
            {{ post.title }}
          </h2>

          <!-- Tóm tắt bài viết -->
          <p class="text-xs sm:text-sm text-gray-300 font-sans line-clamp-3 leading-relaxed">
            {{ post.summary }}
          </p>
        </div>
      </div>

      <!-- CỘT THUMBNAIL HÌNH ẢNH (CHỈ HIỂN THỊ KHI BÀI ĐĂNG CÓ ẢNH) -->
      <div 
        v-if="post.imageUrl"
        class="w-full md:w-64 lg:w-72 shrink-0 border border-backrooms-border bg-black/80 flex flex-col items-center justify-center relative overflow-hidden group-hover:border-backrooms-yellow/70 transition aspect-video md:aspect-auto"
      >
        <img 
          :src="post.imageUrl"
          :alt="post.title"
          loading="eager"
          decoding="async"
          class="w-full h-full object-cover animate-load-image"
        />
      </div>
    </div>
  </div>
</template>

