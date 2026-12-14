<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { CreditCard, Users, Calendar } from 'lucide-vue-next'
import type { AdminOrder, AdminUser } from '../../types/admin'
import { formatVND } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

interface ChartPointInput {
  date: string
  revenue: number
  newUsers: number
}

const props = defineProps<{
  orders: AdminOrder[]
  users: AdminUser[]
  chartPoints: ChartPointInput[]
}>()

const emit = defineEmits<{
  (e: 'requestDays', days: number): void
}>()

type RangePreset = '7d' | '30d' | '90d' | 'custom'

const MAX_CUSTOM_DAYS = 90 // Giới hạn tối đa 90 ngày

// Chuyển đổi Date sang YYYY-MM-DD theo múi giờ Việt Nam (UTC+7) khớp Aggregation của BE
const vnDatePartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

const toIsoDate = (d: Date): string => {
  return vnDatePartsFormatter.format(d)
}

// Phép toán ngày thuần trên chuỗi YYYY-MM-DD (không bị lệch theo local timezone trình duyệt)
const parseIsoKeyToUtcMs = (isoKey: string): number | null => {
  const m = isoKey.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

const formatUtcMsToIsoKey = (ms: number): string => {
  const d = new Date(ms)
  const y = d.getUTCFullYear()
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${mo}-${day}`
}

const shiftIsoKey = (isoKey: string, deltaDays: number): string => {
  const ms = parseIsoKeyToUtcMs(isoKey)
  if (ms === null) return isoKey
  return formatUtcMsToIsoKey(ms + deltaDays * 86_400_000)
}

const getTodayVnIsoKey = (): string => toIsoDate(new Date())

const parseDateToKey = (raw?: string): string | null => {
  if (!raw) return null
  const matchIso = raw.match(/^(\d{4}-\d{2}-\d{2})$/)
  if (matchIso) return matchIso[1]
  const matchVn = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (matchVn) return `${matchVn[3]}-${matchVn[2]}-${matchVn[1]}`
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw.trim()) ? `${raw.trim()}Z` : raw
  const ts = Date.parse(normalized)
  return isNaN(ts) ? null : toIsoDate(new Date(ts))
}

const createRangeControls = () => {
  const todayKey = getTodayVnIsoKey()
  const weekAgoKey = shiftIsoKey(todayKey, -6)

  const preset = ref<RangePreset>('7d')
  const fromDate = ref<string>(weekAgoKey)
  const toDate = ref<string>(todayKey)
  const rangeWarning = ref<string>('')

  const clampCustomRange = (changed: 'from' | 'to') => {
    rangeWarning.value = ''
    if (!fromDate.value || !toDate.value) return
    const startMs = parseIsoKeyToUtcMs(fromDate.value)
    const endMs = parseIsoKeyToUtcMs(toDate.value)
    if (startMs === null || endMs === null) return

    if (startMs > endMs) {
      if (changed === 'from') toDate.value = fromDate.value
      else fromDate.value = toDate.value
      return
    }

    const diffDays = Math.round((endMs - startMs) / 86_400_000) + 1
    if (diffDays > MAX_CUSTOM_DAYS) {
      if (changed === 'from') {
        toDate.value = formatUtcMsToIsoKey(startMs + (MAX_CUSTOM_DAYS - 1) * 86_400_000)
      } else {
        fromDate.value = formatUtcMsToIsoKey(endMs - (MAX_CUSTOM_DAYS - 1) * 86_400_000)
      }
      rangeWarning.value = localeStore.t('Giới hạn tối đa 90 ngày', 'Max 90 days')
    }
  }

  const getDateKeys = (): string[] => {
    const endKey = preset.value === 'custom' && toDate.value ? toDate.value : getTodayVnIsoKey()
    let startKey: string
    if (preset.value === 'custom' && fromDate.value) {
      startKey = fromDate.value
    } else {
      const days = preset.value === '7d' ? 7 : preset.value === '30d' ? 30 : 90
      startKey = shiftIsoKey(endKey, -(days - 1))
    }

    const startMs = parseIsoKeyToUtcMs(startKey)
    const endMs = parseIsoKeyToUtcMs(endKey)
    if (startMs === null || endMs === null || startMs > endMs) return []

    const keys: string[] = []
    for (let cur = startMs; cur <= endMs && keys.length < MAX_CUSTOM_DAYS; cur += 86_400_000) {
      keys.push(formatUtcMsToIsoKey(cur))
    }
    return keys
  }

  const label = computed(() => {
    if (preset.value === '7d') return localeStore.t('7 ngày qua', 'Last 7 days')
    if (preset.value === '30d') return localeStore.t('30 ngày qua', 'Last 30 days')
    if (preset.value === '90d') return localeStore.t('90 ngày qua', 'Last 90 days')
    return `${fromDate.value.slice(5).replace('-', '/')} - ${toDate.value.slice(5).replace('-', '/')}`
  })

  return { preset, fromDate, toDate, rangeWarning, clampCustomRange, getDateKeys, label }
}

const revenueRange = createRangeControls()
const userRange = createRangeControls()

// Yêu cầu BE trả thêm ngày khi admin chuyển sang 90d hoặc custom vượt 30 ngày
const calcDaysFromToday = (fromStr: string): number => {
  if (!fromStr) return 30
  const start = new Date(fromStr)
  if (isNaN(start.getTime())) return 30
  const diff = Math.ceil((Date.now() - start.getTime()) / 86_400_000) + 2
  return Math.min(365, Math.max(30, diff))
}

watch(
  () => [revenueRange.preset.value, revenueRange.fromDate.value, userRange.preset.value, userRange.fromDate.value],
  () => {
    let needed = 30
    if (revenueRange.preset.value === '90d' || userRange.preset.value === '90d') needed = Math.max(needed, 90)
    if (revenueRange.preset.value === 'custom') needed = Math.max(needed, calcDaysFromToday(revenueRange.fromDate.value))
    if (userRange.preset.value === 'custom') needed = Math.max(needed, calcDaysFromToday(userRange.fromDate.value))
    if (needed > 30) emit('requestDays', needed)
  }
)

const chartPointMap = computed(() => {
  const map = new Map<string, ChartPointInput>()
  for (const pt of props.chartPoints || []) {
    map.set(pt.date, pt)
  }
  return map
})

const revenueByDate = computed(() => {
  const map = new Map<string, number>()
  for (const o of props.orders || []) {
    const status = String(o.paymentStatus || '').toLowerCase().trim()
    if (status !== 'success' && status !== 'paid') continue
    const key = parseDateToKey(o.paidAt || o.createdAt)
    if (key) map.set(key, (map.get(key) || 0) + Number(o.amount || 0))
  }
  return map
})

const newUsersByDate = computed(() => {
  const map = new Map<string, number>()
  for (const u of props.users || []) {
    const key = parseDateToKey(u.createdAt || u.joinedDate)
    if (key) map.set(key, (map.get(key) || 0) + 1)
  }
  return map
})

const revenueData = computed(() => {
  const keys = revenueRange.getDateKeys()
  return keys.map(date => {
    // Ưu tiên số liệu MongoDB Aggregation chuẩn xác từ BE (/charts?days=) theo UTC+7
    if (chartPointMap.value.has(date)) {
      return {
        date,
        amount: Number(chartPointMap.value.get(date)?.revenue || 0)
      }
    }
    return {
      date,
      amount: revenueByDate.value.get(date) || 0
    }
  })
})

const userGrowth = computed(() => {
  const keys = userRange.getDateKeys()
  return keys.map(date => {
    if (chartPointMap.value.has(date)) {
      return {
        date,
        newUsers: Number(chartPointMap.value.get(date)?.newUsers || 0)
      }
    }
    return {
      date,
      newUsers: newUsersByDate.value.get(date) || 0
    }
  })
})

const formatShortDate = (dateStr: string) => {
  const parts = dateStr.split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`
  return dateStr
}

const formatCompactVND = (val: number) => {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`
  return `${val}`
}

const shouldShowLabel = (idx: number, total: number) => {
  if (total <= 15) return true
  const step = total <= 35 ? 3 : 7
  if (idx === 0 || idx === total - 1) return true
  if (total - 1 - idx < Math.ceil(step / 2)) return false
  return idx % step === 0
}

// Tính toán hỗ trợ biểu đồ doanh thu
const totalPeriodAmount = computed(() => revenueData.value.reduce((sum, item) => sum + item.amount, 0))
const maxRevenueAmount = computed(() => Math.max(...revenueData.value.map(d => d.amount), 1))
const midRevenueAmount = computed(() => Math.round(maxRevenueAmount.value / 2))

// Tính toán hỗ trợ biểu đồ user mới (tối thiểu scale 0-1-2 để đường không bị giật gắt)
const totalNewUsersPeriod = computed(() => userGrowth.value.reduce((sum, item) => sum + item.newUsers, 0))
const maxNewUsers = computed(() => Math.max(...userGrowth.value.map(d => d.newUsers), 2))

const getUserPointX = (index: number) => {
  const total = Math.max(userGrowth.value?.length || 0, 1)
  return ((index + 0.5) / total) * 720
}

// Tính tọa độ SVG cho biểu đồ đường User mới
const polylinePoints = computed(() => {
  const height = 140
  const paddingY = 20
  const data = userGrowth.value || []
  if (data.length <= 1) return ''

  return data.map((d, index) => {
    const x = getUserPointX(index)
    const y = height - paddingY - (((d.newUsers || 0) / maxNewUsers.value) * (height - paddingY * 2))
    return `${x},${y}`
  }).join(' ')
})
</script>

<template>
  <!-- =========================================================================
       KHỐI 2: 2 BIỂU ĐỒ CHÍNH (MỖI BẢNG CHIẾM 1 DÒNG, TOGGLE THỜI GIAN ĐỘC LẬP)
       ========================================================================= -->
  <section class="grid grid-cols-1 gap-6">
    <!-- BIỂU ĐỒ 1: Doanh thu thanh toán theo kỳ (Cột) -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1f2533] pb-3">
        <div class="flex items-center gap-2">
          <CreditCard class="w-4 h-4 text-amber-400" />
          <h2 class="text-base font-bold text-white">
            {{ localeStore.t('Doanh Thu Thanh Toán', 'Payment Revenue') }} ({{ revenueRange.label.value }})
            <span class="text-[10px] font-mono text-slate-500 font-normal ml-1">UTC+7</span>
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <!-- Toggle 7 ngày / 30 ngày / 3 tháng / Chọn khoảng -->
          <div class="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#0c0e14] border border-[#262c3d] rounded text-xs font-medium">
            <button
              type="button"
              @click="revenueRange.preset.value = '7d'"
              class="px-2.5 py-1 rounded transition cursor-pointer"
              :class="revenueRange.preset.value === '7d' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('7 ngày', '7d') }}
            </button>
            <button
              type="button"
              @click="revenueRange.preset.value = '30d'"
              class="px-2.5 py-1 rounded transition cursor-pointer"
              :class="revenueRange.preset.value === '30d' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('30 ngày', '30d') }}
            </button>
            <button
              type="button"
              @click="revenueRange.preset.value = '90d'"
              class="px-2.5 py-1 rounded transition cursor-pointer"
              :class="revenueRange.preset.value === '90d' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('90 ngày', '90d') }}
            </button>
            <button
              type="button"
              @click="revenueRange.preset.value = 'custom'"
              class="px-2.5 py-1 rounded transition cursor-pointer flex items-center gap-1"
              :class="revenueRange.preset.value === 'custom' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              <Calendar class="w-3 h-3" />
              <span>{{ localeStore.t('Chọn khoảng', 'Custom') }}</span>
            </button>
          </div>

          <div class="text-right">
            <span class="text-xs text-slate-400 mr-1.5">{{ localeStore.t('Tổng trong kỳ:', 'Period total:') }}</span>
            <span class="text-base font-bold text-emerald-400">{{ formatVND(totalPeriodAmount) }}</span>
          </div>
        </div>
      </div>

      <!-- Bộ chọn khoảng thời gian tùy chỉnh (giới hạn tối đa 3 tháng) -->
      <div v-if="revenueRange.preset.value === 'custom'" class="flex flex-wrap items-center gap-3 text-xs bg-[#0c0e14] border border-[#1f2533] p-2.5 rounded">
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Từ:', 'From:') }}</span>
          <input
            v-model="revenueRange.fromDate.value"
            type="date"
            @change="revenueRange.clampCustomRange('from')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-amber-400"
          />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Đến:', 'To:') }}</span>
          <input
            v-model="revenueRange.toDate.value"
            type="date"
            @change="revenueRange.clampCustomRange('to')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-amber-400"
          />
        </div>
        <span class="text-[11px] text-amber-400/80 font-mono">
          {{ revenueRange.rangeWarning.value || localeStore.t('* Giới hạn tối đa 90 ngày', '* Max 90 days range') }}
        </span>
      </div>

      <!-- Biểu đồ cột -->
      <div class="pt-2">
        <div class="text-[10px] font-mono text-slate-400 pl-1 pb-1 select-none">
          ({{ localeStore.t('VNĐ', 'VND') }})
        </div>

        <div class="flex gap-2">
          <div class="w-10 h-48 flex flex-col justify-between text-[10px] font-mono text-slate-500 pt-2 pb-1 text-right pr-1 shrink-0 select-none">
            <span>{{ formatCompactVND(maxRevenueAmount) }}</span>
            <span>{{ formatCompactVND(midRevenueAmount) }}</span>
            <span>0</span>
          </div>

          <div class="flex-1 h-48 flex items-end gap-0.5 sm:gap-1 justify-between px-2 pt-2 border-b border-l border-[#222732]">
            <div
              v-for="point in revenueData"
              :key="point.date"
              class="flex-1 flex flex-col items-center group relative h-full justify-end min-w-0"
            >
              <div class="absolute -top-10 opacity-0 group-hover:opacity-100 transition pointer-events-none bg-slate-900 text-white text-[11px] py-1 px-2 rounded border border-slate-700 whitespace-nowrap shadow-xl z-20">
                <div class="font-bold text-amber-400">{{ formatVND(point.amount) }}</div>
                <div class="text-slate-400 text-[10px]">{{ formatShortDate(point.date) }}</div>
              </div>

              <div class="w-full max-w-[32px] h-full bg-[#1a202c] rounded-t overflow-hidden flex items-end">
                <div
                  class="w-full bg-gradient-to-t from-amber-600 via-amber-500 to-amber-400 rounded-t transition-all duration-300 group-hover:brightness-125"
                  :style="{ height: `${(point.amount / maxRevenueAmount) * 100}%` }"
                ></div>
              </div>
            </div>
          </div>

          <div class="w-9 shrink-0"></div>
        </div>

        <div class="flex items-center gap-1.5 pt-2">
          <div class="w-10 shrink-0"></div>
          <div class="flex-1 flex gap-0.5 sm:gap-1 px-2">
            <div
              v-for="(point, idx) in revenueData"
              :key="point.date"
              class="flex-1 flex justify-center overflow-visible min-w-0"
            >
              <span
                v-if="shouldShowLabel(idx, revenueData.length)"
                class="whitespace-nowrap text-[10px] font-mono text-slate-300 font-bold"
              >
                {{ formatShortDate(point.date) }}
              </span>
            </div>
          </div>
          <span class="w-9 shrink-0 text-right text-[10px] font-mono text-slate-400 select-none">
            ({{ localeStore.t('Ngày', 'Date') }})
          </span>
        </div>
      </div>
    </div>

    <!-- BIỂU ĐỒ 2: Tăng trưởng người dùng mới theo ngày (Line Chart) -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1f2533] pb-3">
        <div class="flex items-center gap-2">
          <Users class="w-4 h-4 text-sky-400" />
          <h2 class="text-base font-bold text-white">
            {{ localeStore.t('Tăng Trưởng Người Dùng Mới', 'New User Growth') }} ({{ userRange.label.value }})
            <span class="text-[10px] font-mono text-slate-500 font-normal ml-1">UTC+7</span>
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <!-- Toggle 7 ngày / 30 ngày / 3 tháng / Chọn khoảng -->
          <div class="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#0c0e14] border border-[#262c3d] rounded text-xs font-medium">
            <button
              type="button"
              @click="userRange.preset.value = '7d'"
              class="px-2.5 py-1 rounded transition cursor-pointer"
              :class="userRange.preset.value === '7d' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('7 ngày', '7d') }}
            </button>
            <button
              type="button"
              @click="userRange.preset.value = '30d'"
              class="px-2.5 py-1 rounded transition cursor-pointer"
              :class="userRange.preset.value === '30d' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('30 ngày', '30d') }}
            </button>
            <button
              type="button"
              @click="userRange.preset.value = '90d'"
              class="px-2.5 py-1 rounded transition cursor-pointer"
              :class="userRange.preset.value === '90d' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('90 ngày', '90d') }}
            </button>
            <button
              type="button"
              @click="userRange.preset.value = 'custom'"
              class="px-2.5 py-1 rounded transition cursor-pointer flex items-center gap-1"
              :class="userRange.preset.value === 'custom' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              <Calendar class="w-3 h-3" />
              <span>{{ localeStore.t('Chọn khoảng', 'Custom') }}</span>
            </button>
          </div>

          <div class="text-right">
            <span class="text-xs text-slate-400 mr-1.5">{{ localeStore.t('Tổng người dùng mới:', 'New users:') }}</span>
            <span class="text-base font-bold text-sky-400">+{{ totalNewUsersPeriod }} {{ localeStore.t('người', 'users') }}</span>
          </div>
        </div>
      </div>

      <!-- Bộ chọn khoảng thời gian tùy chỉnh (giới hạn tối đa 3 tháng) -->
      <div v-if="userRange.preset.value === 'custom'" class="flex flex-wrap items-center gap-3 text-xs bg-[#0c0e14] border border-[#1f2533] p-2.5 rounded">
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Từ:', 'From:') }}</span>
          <input
            v-model="userRange.fromDate.value"
            type="date"
            @change="userRange.clampCustomRange('from')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-sky-400"
          />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Đến:', 'To:') }}</span>
          <input
            v-model="userRange.toDate.value"
            type="date"
            @change="userRange.clampCustomRange('to')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-sky-400"
          />
        </div>
        <span class="text-[11px] text-sky-400/80 font-mono">
          {{ userRange.rangeWarning.value || localeStore.t('* Giới hạn tối đa 90 ngày', '* Max 90 days range') }}
        </span>
      </div>

      <!-- Biểu đồ đường SVG tương tác -->
      <div class="pt-2">
        <div class="text-[10px] font-mono text-slate-400 pl-1 pb-1 select-none">
          ({{ localeStore.t('Người', 'Users') }})
        </div>

        <div class="flex gap-2">
          <div class="h-48 flex flex-col justify-between text-[10px] font-mono text-slate-500 py-3 text-right pr-1 shrink-0 select-none w-8">
            <span>{{ maxNewUsers }}</span>
            <span>{{ Math.round(maxNewUsers / 2) }}</span>
            <span>0</span>
          </div>

          <div class="relative flex-1 h-48 flex items-center justify-center border-l border-b border-[#222732] px-2">
            <div class="relative w-full h-full">
              <svg class="w-full h-full overflow-visible" viewBox="0 0 720 140" preserveAspectRatio="none">
                <line x1="0" y1="20" x2="720" y2="20" stroke="#1f2533" stroke-dasharray="3 3" />
                <line x1="0" y1="70" x2="720" y2="70" stroke="#1f2533" stroke-dasharray="3 3" />
                <line x1="0" y1="120" x2="720" y2="120" stroke="#1f2533" />

                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  stroke-width="2"
                  vector-effect="non-scaling-stroke"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  :points="polylinePoints"
                />
              </svg>

              <!-- Chấm tròn HTML để luôn tròn đều, nhỏ gọn, không bị méo theo tỉ lệ SVG -->
              <div
                v-for="(p, idx) in userGrowth"
                :key="p.date"
                class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400 pointer-events-auto"
                :class="userGrowth.length > 35 ? 'w-1.5 h-1.5' : 'w-2 h-2'"
                :style="{
                  left: `${((idx + 0.5) / Math.max(userGrowth.length, 1)) * 100}%`,
                  top: `${((120 - (((p.newUsers || 0) / maxNewUsers) * 100)) / 140) * 100}%`
                }"
                :title="`${formatShortDate(p.date)}: +${p.newUsers}`"
              ></div>
            </div>
          </div>

          <div class="w-9 shrink-0"></div>
        </div>

        <div class="flex items-start gap-1.5 pt-2 text-xs">
          <div class="w-8 shrink-0"></div>
          <div class="flex-1 flex justify-between px-2">
            <div v-for="(p, idx) in userGrowth" :key="p.date" class="flex-1 flex flex-col items-center overflow-visible min-w-0">
              <template v-if="shouldShowLabel(idx, userGrowth.length)">
                <span class="font-bold font-mono text-slate-300 block text-[10px] whitespace-nowrap">{{ formatShortDate(p.date) }}</span>
                <span class="text-[10px] text-sky-400 font-medium whitespace-nowrap">+{{ p.newUsers }}</span>
              </template>
            </div>
          </div>
          <span class="w-9 shrink-0 text-right text-[10px] font-mono text-slate-400 pt-0.5 select-none">
            ({{ localeStore.t('Ngày', 'Date') }})
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
