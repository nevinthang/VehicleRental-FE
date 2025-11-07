<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRentalBookingStore } from '@/stores/rentalbooking/rentalbooking.store'
import { useLocationStore } from '@/stores/location/location.store'
import VButton from '@/components/common/VButton.vue'
import BookingSearchForm from '@/components/rentalbooking/BookingSearchForm.vue'
import axios from 'axios'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const bookingStore = useRentalBookingStore()
const locationStore = useLocationStore()

const bookingId = route.params.id as string
const booking = computed(() => bookingStore.currentBooking)
const isLoading = computed(() => bookingStore.isLoadingDetail)

// Form state
const form = ref({
  includeDriver: false,
  pickUpTime: '',
  dropOffTime: '',
  pickUpLocation: '',
  dropOffLocation: '',
  capacityNeeded: '4',
  transmissionNeeded: 'MANUAL',
  vehicleId: '',
  listOfAddOnIds: [] as string[],
})

const provinces = computed(() => locationStore.provinces)
const locationOptions = computed(() =>
  provinces.value.map((p) => ({ label: p.name, value: p.name })),
)

// Local state for vehicle search
const availableVehicles = ref<any[]>([])
const isLoadingSearch = ref(false)
const selectedVehicleId = ref<string | null>(null)

const bookingDays = computed(() => {
  try {
    const pickUp = new Date(form.value.pickUpTime).getTime()
    const dropOff = new Date(form.value.dropOffTime).getTime()
    if (dropOff <= pickUp) return 0
    const diffInMs = dropOff - pickUp
    const diffInHours = diffInMs / (1000 * 60 * 60)
    return Math.ceil(diffInHours / 24)
  } catch {
    return 0
  }
})

const API_BASE = import.meta.env.VITE_API_URL || ''
const searchVehicleUrl = `${API_BASE}/vehicle/search-available`

function onUpdateCriteria(patch: any) {
  form.value = {
    ...form.value,
    ...patch,
    capacityNeeded: String(patch.capacityNeeded ?? form.value.capacityNeeded),
  }
}

function onUpdateSelectedVehicleId(id: string | null) {
  selectedVehicleId.value = id
}

async function searchAvailableVehicles() {
  isLoadingSearch.value = true
  availableVehicles.value = []

  // ========== VALIDASI FRONTEND ==========

  // 1. Validasi waktu pengambilan dan pengembalian
  if (bookingDays.value <= 0) {
    toast.error('Waktu pengembalian harus setelah waktu pengambilan.')
    isLoadingSearch.value = false
    return
  }

  // 2. Validasi lokasi pickup dan dropoff harus terisi
  if (!form.value.pickUpLocation || !form.value.dropOffLocation) {
    toast.error('Lokasi pengambilan dan pengembalian harus diisi.')
    isLoadingSearch.value = false
    return
  }

  // 3. Validasi kapasitas harus > 0
  const capacity = Number(form.value.capacityNeeded || 0)
  if (capacity <= 0) {
    toast.error('Kapasitas yang dibutuhkan harus lebih dari 0.')
    isLoadingSearch.value = false
    return
  }

  // 4. Validasi transmission harus dipilih
  if (!form.value.transmissionNeeded) {
    toast.error('Jenis transmisi harus dipilih.')
    isLoadingSearch.value = false
    return
  }

  // 5. Validasi waktu pengambilan tidak boleh di masa lalu (untuk booking baru, tapi skip untuk update)
  const pickUpTime = new Date(form.value.pickUpTime)
  const now = new Date()
  if (pickUpTime < now && booking.value?.status === 'UPCOMING') {
    toast.error('Waktu pengambilan tidak boleh di masa lalu.')
    isLoadingSearch.value = false
    return
  }

  // ========== END VALIDASI ==========

  try {
    const payload = {
      includeDriver: form.value.includeDriver,
      pickUpLocation: form.value.pickUpLocation,
      dropOffLocation: form.value.dropOffLocation,
      pickUpTime: form.value.pickUpTime,
      dropOffTime: form.value.dropOffTime,
      capacityNeeded: capacity,
      transmissionNeeded: form.value.transmissionNeeded,
    }
    const { data } = await axios.post(searchVehicleUrl, payload)
    const body: any = data
    let list: any[] = []
    if (Array.isArray(body)) list = body
    else if (Array.isArray(body?.data)) list = body.data
    else if (Array.isArray(body?.result)) list = body.result
    else if (Array.isArray(body?.payload)) list = body.payload
    else if (body && typeof body === 'object') list = [body]
    // Frontend exclude logic:
    // - Exclude vehicles with status IN_USE
    // - BUT keep the current booking's vehicle so it can be reselected
    if (booking.value?.status === 'UPCOMING') {
      const keepId = form.value.vehicleId
      list = list.filter((v: any) => {
        const status = String(v?.status || '').toUpperCase()
        if (status === 'IN_USE' && v?.id !== keepId) return false
        return true
      })
    }

    availableVehicles.value = list

    if (list.length === 0) {
      // Pesan lebih informatif tentang kenapa tidak ada kendaraan
      const pickUp = form.value.pickUpLocation
      const dropOff = form.value.dropOffLocation

      if (pickUp !== dropOff) {
        toast.info(
          `Tidak ada kendaraan yang tersedia.\n\nTidak ada vendor yang beroperasi di kedua lokasi: ${pickUp} dan ${dropOff}.`,
        )
      } else {
        toast.info(
          `Tidak ada kendaraan yang tersedia di ${pickUp} dengan kriteria yang Anda pilih.`,
        )
      }
    } else {
      toast.success(`${list.length} kendaraan ditemukan.`)
    }
  } catch (err: any) {
    console.error('[UpdateBookingDetails] search error', err)
    // Error toast already shown by axios interceptor with backend message
  } finally {
    isLoadingSearch.value = false
  }
}

onMounted(async () => {
  await Promise.all([bookingStore.fetchBookingById(bookingId), locationStore.fetchAllProvinces()])
  if (booking.value) {
    form.value = {
      includeDriver: booking.value.includeDriver,
      pickUpTime: booking.value.pickUpTime.slice(0, 16),
      dropOffTime: booking.value.dropOffTime.slice(0, 16),
      pickUpLocation: booking.value.pickUpLocation,
      dropOffLocation: booking.value.dropOffLocation,
      capacityNeeded: String(booking.value.capacityNeeded),
      transmissionNeeded: booking.value.transmissionNeeded,
      vehicleId: booking.value.vehicleId,
      listOfAddOnIds: booking.value.listOfAddOns.map((a) => a.id),
    }
    selectedVehicleId.value = form.value.vehicleId || null
  }
})

const handleSubmit = async () => {
  if (!booking.value) return

  form.value.vehicleId = selectedVehicleId.value || ''
  const payload = {
    id: bookingId,
    ...form.value,
    capacityNeeded: Number(form.value.capacityNeeded),
  }

  const success = await bookingStore.updateBookingDetails(bookingId, payload)

  if (success) {
    // Prefetch latest detail to avoid stale data on next screen
    await bookingStore.fetchBookingById(bookingId, true)
    router.push({ path: `/bookings/${bookingId}`, state: { prefetched: true } as any })
  }
  // If error (success is null), axios interceptor already showed error toast
  // No need to navigate or show additional error
}

const handleCancel = () => {
  router.push(`/bookings/${bookingId}`)
}
</script>

<template>
  <div class="container mx-auto px-4 py-8 max-w-3xl">
    <div v-if="isLoading" class="flex justify-center items-center min-h-screen">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto"></div>
        <p class="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>

    <div v-else-if="booking" class="bg-white shadow-lg rounded-lg p-6">
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Update Booking Details</h1>

      <BookingSearchForm
        mode="update"
        :criteria="{
          includeDriver: form.includeDriver,
          pickUpLocation: form.pickUpLocation,
          dropOffLocation: form.dropOffLocation,
          pickUpTime: form.pickUpTime,
          dropOffTime: form.dropOffTime,
          capacityNeeded: Number(form.capacityNeeded || 0),
          transmissionNeeded: form.transmissionNeeded,
        }"
        :available-vehicles="availableVehicles"
        :is-loading-search="isLoadingSearch"
        :selected-vehicle-id="selectedVehicleId"
        :booking-days="bookingDays"
        :location-options="locationOptions"
        @update:criteria="onUpdateCriteria"
        @search="searchAvailableVehicles"
        @update:selectedVehicleId="onUpdateSelectedVehicleId"
      />

      <div class="flex justify-end gap-4 pt-6 border-t mt-6">
        <VButton
          type="button"
          @click="handleCancel"
          class="bg-gray-600 hover:bg-gray-700 text-white"
        >
          Cancel
        </VButton>
        <VButton
          type="button"
          @click="handleSubmit"
          :is-loading="isLoading"
          class="bg-green-600 hover:bg-green-700 text-white"
        >
          Update Details
        </VButton>
      </div>
    </div>
  </div>
</template>
