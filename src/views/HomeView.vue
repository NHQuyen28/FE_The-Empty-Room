<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useLocaleStore } from '../stores/locale'
import { getLocalizedHomeData } from '../data/samples/translations'

// Dữ liệu tập trung từ Data Layer
import { 
  gameplayScreens, 
  defaultCameraFeeds, 
  gameCharacters, 
  anomalyDossiers 
} from '../data/homeData'

// 4 Module Sections trình diễn
import HomeOverviewSection from '../components/home/HomeOverviewSection.vue'
import HomeSurveillanceSection from '../components/home/HomeSurveillanceSection.vue'
import HomeCharacterSection from '../components/home/HomeCharacterSection.vue'
import HomeAnomalySection from '../components/home/HomeAnomalySection.vue'

const localeStore = useLocaleStore()
const homeData = computed(() => getLocalizedHomeData(localeStore.locale))

onMounted(() => {
  // Tải trước (Preload) toàn bộ hình ảnh vào RAM bộ nhớ đệm trình duyệt để chuyển tab tức thì (0ms)
  const allImages = [
    ...gameplayScreens.map(s => s.imageUrl),
    ...defaultCameraFeeds.map(c => c.imageUrl),
    ...gameCharacters.map(ch => ch.avatarUrl),
    ...anomalyDossiers.flatMap(d => [d.imageUrl, ...(d.images?.map(i => i.imageUrl) || [])])
  ].filter(Boolean) as string[]

  allImages.forEach(src => {
    const img = new Image()
    img.src = src
  })
})
</script>

<template>
  <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto space-y-8 sm:space-y-12 font-terminal py-4">
    <!-- SECTION 2: GIỚI THIỆU TỔNG QUAN THE EMPTY ROOM & GAMEPLAY SHOWCASE -->
    <HomeOverviewSection 
      :overview="homeData.overview"
      :screens="homeData.screens"
    />

    <!-- SECTION 3: KÊNH CAMERA GIÁM SÁT TRỰC TUYẾN & NHẬT KÝ THỰC ĐỊA -->
    <HomeSurveillanceSection 
      :feeds="homeData.feeds"
    />

    <!-- SECTION 4: HỒ SƠ ĐỐI TƯỢNG & THỰC THỂ HIỆN HỮU (CHARACTER DOSSIERS) -->
    <HomeCharacterSection 
      :characters="homeData.characters"
    />

    <!-- SECTION 5: HỒ SƠ CƠ CHẾ SINH TỒN & THỰC THỂ DỊ THƯỜNG (ANOMALY DOSSIERS) -->
    <HomeAnomalySection 
      :dossiers="homeData.dossiers"
    />
  </div>
</template>
