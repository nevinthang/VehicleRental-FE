<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import VButton from '@/components/common/VButton.vue'
import { toast } from 'vue-sonner'

// Types
interface SearchVehiclesRequest {
  includeDriver: boolean
  pickUpLocation: string
  dropOffLocation: string
  pickUpTime: string
  dropOffTime: string
  capacityNeeded: number
  transmissionNeeded: string
}

interface VehicleResult {
  id: string
  brand: string
  model: string
  productionYear: number
  type: string
  capacity: number
  transmission: string
  location?: string
  price: number
  calculatedPrice: number
}

const API_BASE = import.meta.env.VITE_API_URL || ''
const searchVehicleUrl = `${API_BASE}/vehicle/search-available`

// Props & Emits
const props = defineProps<{
  criteria: SearchVehiclesRequest
  modelValue?: string | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void
}>()

const isLoading = ref(false)
const results = ref<VehicleResult[]>([])
const selectedId = computed({
  get: () => props.modelValue ?? null,
  set: (val: string | null) => emit('update:modelValue', val),
})

const bookingDays = computed(() => {
  try {
    const pickUp = new Date(props.criteria.pickUpTime).getTime()
    const dropOff = new Date(props.criteria.dropOffTime).getTime()
    if (dropOff <= pickUp) return 0
    const diffInMs = dropOff - pickUp
    const diffInHours = diffInMs / (1000 * 60 * 60)
    return Math.ceil(diffInHours / 24)
  } catch {
    return 0
  }
})

async function search() {
  if (!API_BASE) {
    toast.error('VITE_API_URL belum dikonfigurasi.')
    return
  }
  if (bookingDays.value <= 0) {
    toast.error('Waktu pengembalian harus setelah waktu pengambilan.')
    return
  }
  isLoading.value = true
  results.value = []
  try {
    toast.loading('Mencari kendaraan yang tersedia...')
    const payload: SearchVehiclesRequest = {
      ...props.criteria,
      capacityNeeded: Number(props.criteria.capacityNeeded),
    }
    const { data } = await axios.post(searchVehicleUrl, payload)
    let list: VehicleResult[] = []
    const body: any = data as any
    if (Array.isArray(body)) list = body
    else if (Array.isArray(body?.data)) list = body.data
    else if (Array.isArray(body?.result)) list = body.result
    else if (Array.isArray(body?.payload)) list = body.payload
    else if (body && typeof body === 'object') list = [body]

    results.value = list
    toast.dismiss()
    toast.success(`${list.length} kendaraan ditemukan.`)
  } catch (err: any) {
    toast.dismiss()
    console.error('[VehicleSearch] search error', err)
    toast.error(err?.message || 'Gagal mencari kendaraan.')
  } finally {
    isLoading.value = false
  }
}

function select(id: string) {
  selectedId.value = id
}

function formatCurrency(val: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(val)
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h3 class="text-lg font-semibold">Search Available Vehicles</h3>
      <VButton
        type="button"
        @click="search"
        :is-loading="isLoading"
        class="bg-green-600 hover:bg-green-700 text-white"
        >Search</VButton
      >
    </div>

    <div v-if="results.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="v in results" :key="v.id" class="border rounded-lg p-4 bg-white shadow-sm">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-base font-semibold text-gray-900">
              {{ v.brand }} {{ v.model }} ({{ v.productionYear }})
            </p>
            <p class="text-sm text-gray-600">
              {{ v.type }} • {{ v.capacity }} seats • {{ v.transmission }}
            </p>
            <p class="text-xs text-gray-500">Location: {{ v.location }}</p>
          </div>
          <div class="text-right">
            <p class="text-pink-600 font-bold">
              {{ formatCurrency(v.calculatedPrice) }}
            </p>
            <p class="text-xs text-gray-500">for {{ bookingDays }} day(s)</p>
          </div>
        </div>
        <div class="mt-4 flex justify-end">
          <VButton
            type="button"
            @click="select(v.id)"
            :class="
              selectedId === v.id
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
            "
          >
            {{ selectedId === v.id ? 'Selected' : 'Select' }}
          </VButton>
        </div>
      </div>
    </div>

    <div v-else class="text-sm text-gray-500">
      No results. Set criteria above then click Search.
    </div>
  </div>
</template>
