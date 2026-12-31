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

const MAX_CUSTOM_DAYS = 90

// Chuyển đổi Date sang YYYY-MM-DD theo múi giờ Việt Nam (UTC+7) khớp Aggregation của BE
const vnDatePartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

const toIsoDate = (d: Date): string => vnDatePartsFormatter.format(d)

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
    if (chartPointMap.value.has(date)) {
      return { date, amount: Number(chartPointMap.value.get(date)?.revenue || 0) }
    }
    return { date, amount: revenueByDate.value.get(date) || 0 }
  })
})

const userGrowth = computed(() => {
  const keys = userRange.getDateKeys()
  return keys.map(date => {
    if (chartPointMap.value.has(date)) {
      return { date, newUsers: Number(chartPointMap.value.get(date)?.newUsers || 0) }
    }
    return { date, newUsers: newUsersByDate.value.get(date) || 0 }
  })
})

const formatShortDate = (dateStr: string) => {
  const parts = dateStr.split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`
  return dateStr
}

const formatFullDate = (dateStr: string) => {
  const parts = dateStr.split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
  return dateStr
}

const formatCompactVND = (val: number) => {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`
  return `${val}`
}

const shouldShowLabel = (idx: number, total: number) => {
  if (total <= 14) return true
  const step = total <= 35 ? 4 : 8
  if (idx === 0 || idx === total - 1) return true
  if (total - 1 - idx < Math.ceil(step / 2)) return false
  return idx % step === 0
}

// =========================================================================
// EVILCHARTS — CHART 1: REVENUE INTERACTIVE SVG BARS + CROSSHAIR + TOOLTIP
// =========================================================================
const SVG_W = 760
const SVG_H = 190
const PAD_TOP = 16
const PAD_BOTTOM = 10
const PLOT_H = SVG_H - PAD_TOP - PAD_BOTTOM

const totalPeriodAmount = computed(() => revenueData.value.reduce((sum, item) => sum + item.amount, 0))
const maxRevenueAmount = computed(() => Math.max(...revenueData.value.map(d => d.amount), 1))
const midRevenueAmount = computed(() => Math.round(maxRevenueAmount.value / 2))

const hoveredRevIdx = ref<number | null>(null)

const revenueBars = computed(() => {
  const list = revenueData.value
  const count = Math.max(list.length, 1)
  const slotW = SVG_W / count
  const barW = Math.min(34, Math.max(4, slotW * 0.62))

  return list.map((pt, idx) => {
    const ratio = pt.amount / maxRevenueAmount.value
    const barH = pt.amount > 0 ? Math.max(4, ratio * PLOT_H) : 0
    const cx = (idx + 0.5) * slotW
    const x = cx - barW / 2
    const y = SVG_H - PAD_BOTTOM - barH
    return {
      ...pt,
      idx,
      cx,
      x,
      y,
      barW,
      barH,
      leftPct: (cx / SVG_W) * 100
    }
  })
})

const activeRevenueBar = computed(() => {
  if (hoveredRevIdx.value === null) return null
  return revenueBars.value[hoveredRevIdx.value] || null
})

const handleRevenuePointerMove = (e: MouseEvent) => {
  const el = e.currentTarget as HTMLElement | null
  const total = revenueBars.value.length
  if (!el || total === 0) return
  const rect = el.getBoundingClientRect()
  const relX = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left))
  const idx = Math.min(total - 1, Math.floor((relX / Math.max(rect.width, 1)) * total))
  hoveredRevIdx.value = idx
}

const revenueAnimKey = computed(
  () => `${revenueRange.preset.value}-${revenueRange.fromDate.value}-${revenueRange.toDate.value}-${revenueData.value.length}`
)

// =========================================================================
// EVILCHARTS — CHART 2: USER GROWTH SMOOTH BEZIER AREA + CROSSHAIR + TOOLTIP
// =========================================================================
const totalNewUsersPeriod = computed(() => userGrowth.value.reduce((sum, item) => sum + item.newUsers, 0))
const maxNewUsers = computed(() => Math.max(...userGrowth.value.map(d => d.newUsers), 2))

const hoveredUserIdx = ref<number | null>(null)

const userCoords = computed(() => {
  const list = userGrowth.value
  const count = Math.max(list.length, 1)
  return list.map((pt, idx) => {
    const x = ((idx + 0.5) / count) * SVG_W
    const ratio = (pt.newUsers || 0) / maxNewUsers.value
    const y = SVG_H - PAD_BOTTOM - ratio * PLOT_H
    return {
      ...pt,
      idx,
      x,
      y,
      leftPct: (x / SVG_W) * 100,
      topPct: (y / SVG_H) * 100
    }
  })
})

// Smooth monotone-safe cubic Bezier SVG path (clamped vertically so curve never dips below 0 axis)
const buildSmoothCurvePath = (pts: Array<{ x: number; y: number }>): string => {
  if (pts.length === 0) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`

  const minY = PAD_TOP
  const maxY = SVG_H - PAD_BOTTOM
  const clampY = (val: number) => Math.max(minY, Math.min(maxY, val))

  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6)
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6)

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

const userLinePath = computed(() => buildSmoothCurvePath(userCoords.value))

const userAreaPath = computed(() => {
  const pts = userCoords.value
  if (pts.length === 0) return ''
  const baseLineY = SVG_H - PAD_BOTTOM
  const first = pts[0]
  const last = pts[pts.length - 1]
  return `${userLinePath.value} L ${last.x.toFixed(2)} ${baseLineY} L ${first.x.toFixed(2)} ${baseLineY} Z`
})

const activeUserPoint = computed(() => {
  if (hoveredUserIdx.value === null) return null
  return userCoords.value[hoveredUserIdx.value] || null
})

const handleUserPointerMove = (e: MouseEvent) => {
  const el = e.currentTarget as HTMLElement | null
  const total = userCoords.value.length
  if (!el || total === 0) return
  const rect = el.getBoundingClientRect()
  const relX = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left))
  const idx = Math.min(total - 1, Math.floor((relX / Math.max(rect.width, 1)) * total))
  hoveredUserIdx.value = idx
}

const userAnimKey = computed(
  () => `${userRange.preset.value}-${userRange.fromDate.value}-${userRange.toDate.value}-${userGrowth.value.length}`
)
</script>

<template>
  <!-- =========================================================================
       KHỐI 2: EVILCHARTS — BIỂU ĐỒ TƯƠNG TÁC MƯỢT (CROSSHAIR + SMOKY GLASS TOOLTIP)
       ========================================================================= -->
  <section class="grid grid-cols-1 gap-6">
    <!-- BIỂU ĐỒ 1: Doanh thu thanh toán theo kỳ -->
    <div class="bg-[#11141c] border border-[#222732] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 rounded-lg space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1f2533] pb-3.5">
        <div class="flex items-center gap-2">
          <CreditCard class="w-4 h-4 text-amber-400 shrink-0" />
          <h2 class="text-base font-bold text-white">
            {{ localeStore.t('Doanh Thu Thanh Toán', 'Payment Revenue') }}
            <span class="text-slate-400 font-normal text-sm ml-1">({{ revenueRange.label.value }})</span>
            <span class="text-[10px] font-mono text-slate-500 font-normal ml-1.5">UTC+7</span>
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#0c0e14] border border-[#262c3d] rounded text-xs font-medium">
            <button
              type="button"
              @click="revenueRange.preset.value = '7d'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer"
              :class="revenueRange.preset.value === '7d' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('7 ngày', '7d') }}
            </button>
            <button
              type="button"
              @click="revenueRange.preset.value = '30d'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer"
              :class="revenueRange.preset.value === '30d' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('30 ngày', '30d') }}
            </button>
            <button
              type="button"
              @click="revenueRange.preset.value = '90d'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer"
              :class="revenueRange.preset.value === '90d' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('90 ngày', '90d') }}
            </button>
            <button
              type="button"
              @click="revenueRange.preset.value = 'custom'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer flex items-center gap-1"
              :class="revenueRange.preset.value === 'custom' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              <Calendar class="w-3 h-3" />
              <span>{{ localeStore.t('Chọn khoảng', 'Custom') }}</span>
            </button>
          </div>

          <div class="text-right font-mono">
            <span class="text-xs text-slate-400 mr-1.5">{{ localeStore.t('Tổng kỳ:', 'Period:') }}</span>
            <span class="text-base font-bold text-amber-300 tabular-nums">{{ formatVND(totalPeriodAmount) }}</span>
          </div>
        </div>
      </div>

      <!-- Custom Date Range -->
      <div v-if="revenueRange.preset.value === 'custom'" class="flex flex-wrap items-center gap-3 text-xs bg-[#0c0e14] border border-[#1f2533] p-2.5 rounded">
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Từ:', 'From:') }}</span>
          <input
            v-model="revenueRange.fromDate.value"
            type="date"
            @change="revenueRange.clampCustomRange('from')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-amber-400 font-mono"
          />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Đến:', 'To:') }}</span>
          <input
            v-model="revenueRange.toDate.value"
            type="date"
            @change="revenueRange.clampCustomRange('to')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-amber-400 font-mono"
          />
        </div>
        <span class="text-[11px] text-amber-400/80 font-mono">
          {{ revenueRange.rangeWarning.value || localeStore.t('* Giới hạn tối đa 90 ngày', '* Max 90 days range') }}
        </span>
      </div>

      <!-- EvilCharts Interactive SVG Bar Plot -->
      <div class="pt-1">
        <div class="text-[10px] font-mono text-slate-500 pl-1 pb-1 select-none">
          ({{ localeStore.t('VNĐ', 'VND') }})
        </div>

        <div class="flex gap-2">
          <!-- Y-axis ticks -->
          <div class="w-11 h-48 flex flex-col justify-between text-[10px] font-mono tabular-nums text-slate-500 pt-2 pb-2 text-right pr-1.5 shrink-0 select-none">
            <span>{{ formatCompactVND(maxRevenueAmount) }}</span>
            <span>{{ formatCompactVND(midRevenueAmount) }}</span>
            <span>0</span>
          </div>

          <!-- Plot Surface -->
          <div
            class="relative flex-1 h-48 select-none cursor-crosshair"
            @mousemove="handleRevenuePointerMove"
            @mouseleave="hoveredRevIdx = null"
          >
            <svg
              :key="revenueAnimKey"
              class="w-full h-full overflow-visible"
              :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="evilRevBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.98" />
                  <stop offset="65%" stop-color="#d97706" stop-opacity="0.86" />
                  <stop offset="100%" stop-color="#92400e" stop-opacity="0.35" />
                </linearGradient>
                <linearGradient id="evilRevBarHoverGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#fde68a" stop-opacity="1" />
                  <stop offset="65%" stop-color="#fbbf24" stop-opacity="0.95" />
                  <stop offset="100%" stop-color="#d97706" stop-opacity="0.55" />
                </linearGradient>
              </defs>

              <!-- Minimal horizontal guide lines -->
              <line x1="0" :y1="PAD_TOP" :x2="SVG_W" :y2="PAD_TOP" stroke="#1f2533" stroke-dasharray="3 4" />
              <line x1="0" :y1="PAD_TOP + PLOT_H / 2" :x2="SVG_W" :y2="PAD_TOP + PLOT_H / 2" stroke="#1f2533" stroke-dasharray="3 4" />
              <line x1="0" :y1="SVG_H - PAD_BOTTOM" :x2="SVG_W" :y2="SVG_H - PAD_BOTTOM" stroke="#283044" />

              <!-- Crosshair guide when hovering -->
              <line
                v-if="activeRevenueBar"
                :x1="activeRevenueBar.cx"
                :y1="PAD_TOP - 4"
                :x2="activeRevenueBar.cx"
                :y2="SVG_H - PAD_BOTTOM"
                stroke="#fbbf24"
                stroke-opacity="0.4"
                stroke-dasharray="3 3"
                vector-effect="non-scaling-stroke"
              />

              <!-- Animated Gradient Bars -->
              <g v-for="bar in revenueBars" :key="bar.date">
                <rect
                  :x="bar.x"
                  :y="PAD_TOP"
                  :width="bar.barW"
                  :height="PLOT_H"
                  rx="2"
                  fill="#171c27"
                  :fill-opacity="hoveredRevIdx === bar.idx ? 0.9 : 0.45"
                />
                <rect
                  v-if="bar.barH > 0"
                  :x="bar.x"
                  :y="bar.y"
                  :width="bar.barW"
                  :height="bar.barH"
                  rx="2"
                  :fill="hoveredRevIdx === bar.idx ? 'url(#evilRevBarHoverGrad)' : 'url(#evilRevBarGrad)'"
                  :opacity="hoveredRevIdx !== null && hoveredRevIdx !== bar.idx ? 0.42 : 1"
                  class="evil-chart-bar transition-opacity duration-150"
                />
              </g>
            </svg>

            <!-- Smoky Glass Floating Tooltip (auto-flips near right edge) -->
            <div
              v-if="activeRevenueBar"
              class="absolute top-2 z-20 pointer-events-none tactical-glass-admin border border-amber-400/35 rounded-md px-3 py-2 text-xs shadow-2xl whitespace-nowrap"
              :style="
                activeRevenueBar.leftPct > 72
                  ? { right: `${Math.max(2, 100 - activeRevenueBar.leftPct + 2)}%` }
                  : { left: `${Math.min(72, activeRevenueBar.leftPct + 2)}%` }
              "
            >
              <div class="text-[10px] font-mono text-slate-400 tabular-nums">
                {{ formatFullDate(activeRevenueBar.date) }}
              </div>
              <div class="text-sm font-mono font-extrabold text-amber-300 tabular-nums mt-0.5">
                {{ formatVND(activeRevenueBar.amount) }}
              </div>
            </div>
          </div>

          <div class="w-8 shrink-0"></div>
        </div>

        <!-- X-axis date labels -->
        <div class="flex items-center gap-1.5 pt-2">
          <div class="w-11 shrink-0"></div>
          <div class="flex-1 flex">
            <div
              v-for="(point, idx) in revenueData"
              :key="point.date"
              class="flex-1 flex justify-center overflow-visible min-w-0"
            >
              <span
                v-if="shouldShowLabel(idx, revenueData.length)"
                class="whitespace-nowrap text-[10px] font-mono tabular-nums transition-colors"
                :class="hoveredRevIdx === idx ? 'text-amber-300 font-bold' : 'text-slate-400'"
              >
                {{ formatShortDate(point.date) }}
              </span>
            </div>
          </div>
          <span class="w-8 shrink-0 text-right text-[10px] font-mono text-slate-500 select-none">
            ({{ localeStore.t('Ngày', 'Date') }})
          </span>
        </div>
      </div>
    </div>

    <!-- BIỂU ĐỒ 2: Tăng trưởng người dùng mới (Smooth Cubic Bezier Area + Crosshair) -->
    <div class="bg-[#11141c] border border-[#222732] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 rounded-lg space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1f2533] pb-3.5">
        <div class="flex items-center gap-2">
          <Users class="w-4 h-4 text-sky-400 shrink-0" />
          <h2 class="text-base font-bold text-white">
            {{ localeStore.t('Tăng Trưởng Người Dùng Mới', 'New User Growth') }}
            <span class="text-slate-400 font-normal text-sm ml-1">({{ userRange.label.value }})</span>
            <span class="text-[10px] font-mono text-slate-500 font-normal ml-1.5">UTC+7</span>
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#0c0e14] border border-[#262c3d] rounded text-xs font-medium">
            <button
              type="button"
              @click="userRange.preset.value = '7d'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer"
              :class="userRange.preset.value === '7d' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('7 ngày', '7d') }}
            </button>
            <button
              type="button"
              @click="userRange.preset.value = '30d'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer"
              :class="userRange.preset.value === '30d' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('30 ngày', '30d') }}
            </button>
            <button
              type="button"
              @click="userRange.preset.value = '90d'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer"
              :class="userRange.preset.value === '90d' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              {{ localeStore.t('90 ngày', '90d') }}
            </button>
            <button
              type="button"
              @click="userRange.preset.value = 'custom'"
              class="tactile-btn px-2.5 py-1 rounded cursor-pointer flex items-center gap-1"
              :class="userRange.preset.value === 'custom' ? 'bg-sky-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
            >
              <Calendar class="w-3 h-3" />
              <span>{{ localeStore.t('Chọn khoảng', 'Custom') }}</span>
            </button>
          </div>

          <div class="text-right font-mono">
            <span class="text-xs text-slate-400 mr-1.5">{{ localeStore.t('Người dùng mới:', 'New users:') }}</span>
            <span class="text-base font-bold text-sky-400 tabular-nums">+{{ totalNewUsersPeriod }} {{ localeStore.t('người', 'users') }}</span>
          </div>
        </div>
      </div>

      <!-- Custom Date Range -->
      <div v-if="userRange.preset.value === 'custom'" class="flex flex-wrap items-center gap-3 text-xs bg-[#0c0e14] border border-[#1f2533] p-2.5 rounded">
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Từ:', 'From:') }}</span>
          <input
            v-model="userRange.fromDate.value"
            type="date"
            @change="userRange.clampCustomRange('from')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-sky-400 font-mono"
          />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-slate-400">{{ localeStore.t('Đến:', 'To:') }}</span>
          <input
            v-model="userRange.toDate.value"
            type="date"
            @change="userRange.clampCustomRange('to')"
            class="bg-[#11141c] border border-[#262c3d] rounded px-2 py-1 text-slate-200 outline-none focus:border-sky-400 font-mono"
          />
        </div>
        <span class="text-[11px] text-sky-400/80 font-mono">
          {{ userRange.rangeWarning.value || localeStore.t('* Giới hạn tối đa 90 ngày', '* Max 90 days range') }}
        </span>
      </div>

      <!-- EvilCharts Smooth Area SVG Plot -->
      <div class="pt-1">
        <div class="text-[10px] font-mono text-slate-500 pl-1 pb-1 select-none">
          ({{ localeStore.t('Người', 'Users') }})
        </div>

        <div class="flex gap-2">
          <div class="h-48 flex flex-col justify-between text-[10px] font-mono tabular-nums text-slate-500 pt-2 pb-2 text-right pr-1.5 shrink-0 select-none w-11">
            <span>{{ maxNewUsers }}</span>
            <span>{{ Math.round(maxNewUsers / 2) }}</span>
            <span>0</span>
          </div>

          <div
            class="relative flex-1 h-48 select-none cursor-crosshair"
            @mousemove="handleUserPointerMove"
            @mouseleave="hoveredUserIdx = null"
          >
            <svg
              :key="userAnimKey"
              class="w-full h-full overflow-visible"
              :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="evilUserAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.30" />
                  <stop offset="85%" stop-color="#38bdf8" stop-opacity="0.03" />
                  <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
                </linearGradient>
              </defs>

              <!-- Minimal horizontal guide lines -->
              <line x1="0" :y1="PAD_TOP" :x2="SVG_W" :y2="PAD_TOP" stroke="#1f2533" stroke-dasharray="3 4" />
              <line x1="0" :y1="PAD_TOP + PLOT_H / 2" :x2="SVG_W" :y2="PAD_TOP + PLOT_H / 2" stroke="#1f2533" stroke-dasharray="3 4" />
              <line x1="0" :y1="SVG_H - PAD_BOTTOM" :x2="SVG_W" :y2="SVG_H - PAD_BOTTOM" stroke="#283044" />

              <!-- Gradient Area Fill -->
              <path
                v-if="userAreaPath"
                :d="userAreaPath"
                fill="url(#evilUserAreaGrad)"
              />

              <!-- Smooth Cubic Bezier Line -->
              <path
                v-if="userLinePath"
                :d="userLinePath"
                fill="none"
                stroke="#38bdf8"
                stroke-width="2.25"
                vector-effect="non-scaling-stroke"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="evil-chart-line"
              />

              <!-- Vertical Hover Crosshair -->
              <line
                v-if="activeUserPoint"
                :x1="activeUserPoint.x"
                :y1="PAD_TOP - 4"
                :x2="activeUserPoint.x"
                :y2="SVG_H - PAD_BOTTOM"
                stroke="#38bdf8"
                stroke-opacity="0.45"
                stroke-dasharray="3 3"
                vector-effect="non-scaling-stroke"
              />
            </svg>

            <!-- Crisp HTML active point marker (stays perfectly circular regardless of SVG aspect ratio) -->
            <div
              v-if="activeUserPoint"
              class="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-center"
              :style="{
                left: `${activeUserPoint.leftPct}%`,
                top: `${activeUserPoint.topPct}%`
              }"
            >
              <span class="w-4 h-4 rounded-full bg-sky-400/25 border border-sky-400/60 flex items-center justify-center">
                <span class="w-2 h-2 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]"></span>
              </span>
            </div>

            <!-- Subtle static dots only for compact 7-day range -->
            <template v-if="userCoords.length <= 14">
              <div
                v-for="p in userCoords"
                :key="p.date"
                class="absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-sky-400/80 pointer-events-none transition-opacity"
                :class="hoveredUserIdx === p.idx ? 'opacity-0' : 'opacity-100'"
                :style="{ left: `${p.leftPct}%`, top: `${p.topPct}%` }"
              ></div>
            </template>

            <!-- Smoky Glass Floating Tooltip -->
            <div
              v-if="activeUserPoint"
              class="absolute top-2 z-20 pointer-events-none tactical-glass-admin border border-sky-400/35 rounded-md px-3 py-2 text-xs shadow-2xl whitespace-nowrap"
              :style="
                activeUserPoint.leftPct > 72
                  ? { right: `${Math.max(2, 100 - activeUserPoint.leftPct + 2)}%` }
                  : { left: `${Math.min(72, activeUserPoint.leftPct + 2)}%` }
              "
            >
              <div class="text-[10px] font-mono text-slate-400 tabular-nums">
                {{ formatFullDate(activeUserPoint.date) }}
              </div>
              <div class="text-sm font-mono font-extrabold text-sky-300 tabular-nums mt-0.5">
                +{{ activeUserPoint.newUsers }} {{ localeStore.t('người dùng mới', 'new users') }}
              </div>
            </div>
          </div>

          <div class="w-8 shrink-0"></div>
        </div>

        <!-- X-axis date labels -->
        <div class="flex items-start gap-1.5 pt-2 text-xs">
          <div class="w-11 shrink-0"></div>
          <div class="flex-1 flex justify-between">
            <div v-for="(p, idx) in userGrowth" :key="p.date" class="flex-1 flex flex-col items-center overflow-visible min-w-0">
              <template v-if="shouldShowLabel(idx, userGrowth.length)">
                <span
                  class="font-mono tabular-nums block text-[10px] whitespace-nowrap transition-colors"
                  :class="hoveredUserIdx === idx ? 'text-sky-300 font-bold' : 'text-slate-400'"
                >
                  {{ formatShortDate(p.date) }}
                </span>
                <span
                  v-if="userGrowth.length <= 14"
                  class="text-[10px] font-mono tabular-nums text-sky-400/90 whitespace-nowrap"
                >
                  +{{ p.newUsers }}
                </span>
              </template>
            </div>
          </div>
          <span class="w-8 shrink-0 text-right text-[10px] font-mono text-slate-500 pt-0.5 select-none">
            ({{ localeStore.t('Ngày', 'Date') }})
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
