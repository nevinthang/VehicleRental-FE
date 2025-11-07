<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import axios from 'axios'
import VButton from '@/components/common/VButton.vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

// Chart.js + vue-chartjs
// The dependencies will be installed via package.json (chart.js + vue-chartjs)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
} from 'chart.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const router = useRouter()

// UI state
const period = ref<'monthly' | 'quarterly'>('monthly')
const currentYear = new Date().getFullYear()
const year = ref<number>(currentYear)
const isLoading = ref(false)
// flexible states to support different backend shapes
const rawData = ref<any[]>([])
const serverLabels = ref<string[]>([])
const serverSeries = ref<number[]>([])
const serverTotal = ref<number | null>(null)
const serverPeriod = ref<'monthly' | 'quarterly' | null>(null)

const API_BASE = import.meta.env.VITE_API_URL || ''
const chartUrl = `${API_BASE}/bookings/chart`

function monthLabels(locale = 'en-US') {
  const fmt = new Intl.DateTimeFormat(locale, { month: 'long' })
  return Array.from({ length: 12 }, (_, i) => fmt.format(new Date(2020, i, 1)))
}

const quarterLabels = ['Q1', 'Q2', 'Q3', 'Q4']

function normalizeResponse(data: any): any[] {
  // Accept common shapes: {data:[]}, {result:[]}, {payload:[]}, []
  const body: any = data
  if (Array.isArray(body)) return body
  if (Array.isArray(body?.data)) return body.data
  if (Array.isArray(body?.result)) return body.result
  if (Array.isArray(body?.payload)) return body.payload
  return []
}

function valueOf(obj: any, ...keys: string[]): number {
  for (const k of keys) {
    const v = obj?.[k]
    if (typeof v === 'number') return v
  }
  return Number(obj?.value ?? obj?.count ?? obj?.total ?? 0) || 0
}

function labelOfMonthly(obj: any): string | null {
  // Try monthName or label directly
  const name = obj?.monthName || obj?.label
  if (typeof name === 'string') return name
  const m = Number(obj?.month)
  if (m >= 1 && m <= 12) return monthLabels('en-US')[m - 1] || null
  return null
}

function labelOfQuarterly(obj: any): string | null {
  const label = obj?.quarterName || obj?.label
  if (typeof label === 'string') return label
  const q = String(obj?.quarter || obj?.q || '').toUpperCase()
  if (['Q1', 'Q2', 'Q3', 'Q4'].includes(q)) return q
  return null
}

const chartData = computed(() => {
  // Prefer server-provided arrays when available
  if (serverLabels.value.length && serverSeries.value.length) {
    return {
      labels: serverLabels.value,
      datasets: [
        {
          label: 'Reservations',
          backgroundColor: '#34d399',
          data: serverSeries.value,
        },
      ],
    }
  }

  if (period.value === 'monthly') {
    // Build full 12 months, fill gaps with 0 from rawData objects
    const labels = monthLabels('en-US')
    const map = new Map<string, number>()
    for (const item of rawData.value) {
      const label = labelOfMonthly(item)
      if (!label) continue
      map.set(label, valueOf(item, 'total', 'count', 'value', 'reservations'))
    }
    const values = labels.map((lb) => map.get(lb) ?? 0)
    return {
      labels,
      datasets: [{ label: 'Reservations', backgroundColor: '#34d399', data: values }],
    }
  } else {
    const labels = quarterLabels
    const map = new Map<string, number>()
    for (const item of rawData.value) {
      const label = labelOfQuarterly(item)
      if (!label) continue
      map.set(label, valueOf(item, 'total', 'count', 'value', 'reservations'))
    }
    const values = labels.map((lb) => map.get(lb) ?? 0)
    return {
      labels,
      datasets: [{ label: 'Reservations', backgroundColor: '#34d399', data: values }],
    }
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
      labels: { color: '#111827' },
    },
    title: {
      display: true,
      text: () =>
        period.value === 'monthly'
          ? `Booking Results (Monthly) for ${year.value}`
          : `Booking Results (Quarterly) for ${year.value}`,
      color: '#111827',
      font: { weight: 'bold' as const, size: 16 },
    },
  },
  scales: {
    x: {
      ticks: { color: '#6b7280' },
      grid: { color: 'rgba(107, 114, 128, 0.15)' },
    },
    y: {
      beginAtZero: true,
      ticks: { color: '#6b7280', precision: 0 },
      grid: { color: 'rgba(107, 114, 128, 0.15)' },
    },
  },
}

async function fetchStats() {
  isLoading.value = true
  try {
    const { data } = await axios.get(chartUrl, {
      params: { period: period.value, year: year.value },
    })
    // First, try server-provided arrays shape: { status, data: { labels:[], data:[], total, period, year } }
    const payload = (data as any)?.data
    if (payload && Array.isArray(payload.labels) && Array.isArray(payload.data)) {
      serverLabels.value = payload.labels
      serverSeries.value = payload.data
      serverTotal.value = typeof payload.total === 'number' ? payload.total : null
      serverPeriod.value = (payload.period as any) ?? null
      rawData.value = [] // clear legacy data
      const sum = serverSeries.value.reduce((a, b) => a + (Number(b) || 0), 0)
      if (sum === 0) {
        toast.info('Tidak ada data statistik untuk kriteria yang dipilih.')
      }
    } else {
      // Fallback to legacy array-of-objects normalization
      rawData.value = normalizeResponse(data)
      if (!Array.isArray(rawData.value) || rawData.value.length === 0) {
        toast.info('Tidak ada data statistik untuk kriteria yang dipilih.')
      }
      serverLabels.value = []
      serverSeries.value = []
      serverTotal.value = null
      serverPeriod.value = null
    }
  } catch (err: any) {
    console.error('[BookingStatistics] fetch error', err)
    toast.error(err?.message || 'Gagal memuat statistik booking.')
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchStats)
watch([period, year], fetchStats)

const years = computed(() => {
  const start = currentYear - 5
  return Array.from({ length: 8 }, (_, i) => start + i)
})

const goBack = () => router.push('/bookings')
</script>

<template>
  <main class="flex items-start justify-center w-full min-h-screen bg-gray-50 py-10 md:py-16">
    <div class="px-4 w-full max-w-5xl">
      <h1 class="text-2xl md:text-3xl font-extrabold text-green-700 text-center mb-6">
        Rental Booking Dashboard
      </h1>

      <div class="bg-white border border-gray-200 rounded-lg shadow-sm p-4 md:p-6 mb-6">
        <div class="flex flex-col md:flex-row md:items-center gap-4">
          <div class="flex items-center gap-3">
            <span class="text-sm font-medium text-gray-700">View By:</span>
            <select
              v-model="period"
              class="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-sm font-medium text-gray-700">Year:</span>
            <select
              v-model="year"
              class="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            >
              <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <div class="ml-auto">
            <VButton class="bg-gray-700 hover:bg-gray-800 text-white" @click="goBack">Back</VButton>
          </div>
        </div>
      </div>

      <div class="bg-white border border-gray-200 rounded-lg shadow-sm p-4 md:p-6">
        <div class="h-[360px] md:h-[420px]">
          <div v-if="isLoading" class="flex items-center justify-center h-full">
            <div class="text-center">
              <div
                class="animate-spin rounded-full h-10 w-10 border-b-2 border-green-500 mx-auto"
              ></div>
              <p class="mt-3 text-gray-600 text-sm">Loading chart...</p>
            </div>
          </div>
          <Bar v-else :data="chartData" :options="chartOptions" />
        </div>
      </div>
    </div>
  </main>
</template>
