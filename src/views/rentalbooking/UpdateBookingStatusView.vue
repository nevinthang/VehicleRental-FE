<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRentalBookingStore } from '@/stores/rentalbooking/rentalbooking.store'
import { useVehicleStore } from '@/stores/vehicle/vehicle.store'
import VButton from '@/components/common/VButton.vue'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const bookingStore = useRentalBookingStore()
const vehicleStore = useVehicleStore()

const bookingId = route.params.id as string
const booking = computed(() => bookingStore.currentBooking)
const vehicle = computed(() => vehicleStore.currentVehicle)
const isLoading = computed(() => bookingStore.isLoadingDetail || vehicleStore.isLoadingDetail)

const selectedStatus = ref('')
const validationMessage = ref('')

// Calculate late penalty if returning after dropOffTime
const latePenalty = computed(() => {
  if (!booking.value || selectedStatus.value !== 'DONE') return 0

  const now = new Date()
  const dropOffTime = new Date(booking.value.dropOffTime)

  if (now <= dropOffTime) return 0

  // Calculate hours late (rounded up)
  const millisecondsDiff = now.getTime() - dropOffTime.getTime()
  const hoursLate = Math.ceil(millisecondsDiff / (1000 * 60 * 60))

  return hoursLate * 20000 // Rp20,000 per hour
})

const newTotalPrice = computed(() => {
  if (!booking.value) return 0
  return booking.value.totalPrice + latePenalty.value
})

// Status options based on current status and business rules
const statusOptions = computed(() => {
  const currentStatus = booking.value?.status

  if (currentStatus === 'DONE') {
    return []
  }

  if (currentStatus === 'UPCOMING') {
    // Can only change to ONGOING if conditions are met
    return [
      { label: 'Upcoming', value: 'UPCOMING' },
      { label: 'Ongoing', value: 'ONGOING' },
    ]
  } else if (currentStatus === 'ONGOING') {
    // Can change to DONE anytime
    return [
      { label: 'Ongoing', value: 'ONGOING' },
      { label: 'Done', value: 'DONE' },
    ]
  }

  return []
})

// Validate if status change is allowed
const validateStatusChange = (): boolean => {
  if (!booking.value || !vehicle.value) return false

  const currentStatus = booking.value.status

  // No change
  if (selectedStatus.value === currentStatus) {
    validationMessage.value = 'Status tidak berubah.'
    return false
  }

  // UPCOMING → ONGOING validation
  if (currentStatus === 'UPCOMING' && selectedStatus.value === 'ONGOING') {
    const now = new Date()
    const pickUpTime = new Date(booking.value.pickUpTime)
    const dropOffTime = new Date(booking.value.dropOffTime)

    // Check if within rental period
    if (now < pickUpTime) {
      validationMessage.value = 'Belum memasuki waktu pengambilan kendaraan.'
      return false
    }

    if (now > dropOffTime) {
      validationMessage.value =
        'Sudah melewati waktu pengembalian kendaraan. Pesanan hanya bisa dibatalkan.'
      return false
    }

    // Check vehicle status
    if (vehicle.value.status !== 'AVAILABLE') {
      validationMessage.value = `Kendaraan tidak tersedia (status: ${vehicle.value.status}).`
      return false
    }

    // Check vehicle location matches pickup location
    if (vehicle.value.location !== booking.value.pickUpLocation) {
      validationMessage.value = `Kendaraan berada di ${vehicle.value.location}, bukan di lokasi pengambilan (${booking.value.pickUpLocation}).`
      return false
    }

    validationMessage.value = ''
    return true
  }

  // ONGOING → DONE validation (always allowed)
  if (currentStatus === 'ONGOING' && selectedStatus.value === 'DONE') {
    validationMessage.value = ''
    return true
  }

  validationMessage.value = 'Perubahan status tidak diizinkan.'
  return false
}

onMounted(async () => {
  await bookingStore.fetchBookingById(bookingId)

  if (booking.value) {
    selectedStatus.value = booking.value.status

    // Fetch vehicle details to validate status change
    await vehicleStore.fetchVehicleById(booking.value.vehicleId)
  }
})

const handleSubmit = async () => {
  if (!selectedStatus.value) {
    toast.error('Silakan pilih status.')
    return
  }

  if (!validateStatusChange()) {
    toast.error(validationMessage.value || 'Perubahan status tidak valid.')
    return
  }

  const payload = {
    id: bookingId,
    status: selectedStatus.value,
  }

  const success = await bookingStore.updateBookingStatus(bookingId, payload)
  if (success) {
    // Refresh vehicle list to reflect status changes
    await vehicleStore.fetchAllVehicles()
    router.push(`/bookings/${bookingId}`)
  }
}

const handleCancel = () => {
  router.push(`/bookings/${bookingId}`)
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    UPCOMING: 'bg-blue-100 text-blue-800 border-blue-300',
    ONGOING: 'bg-green-100 text-green-800 border-green-300',
    DONE: 'bg-gray-100 text-gray-800 border-gray-300',
    CANCELLED: 'bg-red-100 text-red-800 border-red-300',
  }
  return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300'
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(val)
}

const formatDateTime = (dateTimeString: string) => {
  const date = new Date(dateTimeString)
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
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
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Update Booking Status</h1>

      <!-- Booking ID -->
      <div class="mb-6 p-4 bg-gray-50 rounded-lg">
        <p class="text-sm text-gray-600 mb-1">Booking ID:</p>
        <p class="text-lg font-semibold text-gray-900">{{ booking.id }}</p>
      </div>

      <!-- Current Status -->
      <div class="mb-6 p-4 bg-blue-50 rounded-lg">
        <p class="text-sm text-gray-600 mb-2">Current Status:</p>
        <span
          class="inline-block px-4 py-2 rounded-full text-sm font-semibold"
          :class="getStatusColor(booking.status)"
        >
          {{ booking.status }}
        </span>
      </div>

      <!-- Booking Details -->
      <div class="mb-6 p-4 border border-gray-200 rounded-lg space-y-3">
        <h3 class="font-semibold text-gray-800 mb-3">Booking Details</h3>

        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p class="text-gray-600">Pickup Time:</p>
            <p class="font-medium">{{ formatDateTime(booking.pickUpTime) }}</p>
          </div>
          <div>
            <p class="text-gray-600">Drop-off Time:</p>
            <p class="font-medium">{{ formatDateTime(booking.dropOffTime) }}</p>
          </div>
          <div>
            <p class="text-gray-600">Pickup Location:</p>
            <p class="font-medium">{{ booking.pickUpLocation }}</p>
          </div>
          <div>
            <p class="text-gray-600">Drop-off Location:</p>
            <p class="font-medium">{{ booking.dropOffLocation }}</p>
          </div>
        </div>

        <div v-if="vehicle" class="mt-4 pt-4 border-t border-gray-200">
          <p class="text-gray-600 text-sm mb-2">Vehicle Information:</p>
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p class="text-gray-600">Vehicle ID:</p>
              <router-link
                :to="`/vehicles/${vehicle.id}`"
                class="font-medium text-blue-600 hover:underline"
              >
                {{ vehicle.id }}
              </router-link>
            </div>
            <div>
              <p class="text-gray-600">Current Status:</p>
              <span
                class="inline-block px-2 py-1 rounded text-xs font-semibold"
                :class="
                  vehicle.status === 'AVAILABLE'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-orange-100 text-orange-800'
                "
              >
                {{ vehicle.status }}
              </span>
            </div>
            <div>
              <p class="text-gray-600">Current Location:</p>
              <p class="font-medium">{{ vehicle.location }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Status Change Form -->
      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- No options available for DONE status -->
        <div
          v-if="booking.status === 'DONE'"
          class="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
        >
          <p class="text-sm text-yellow-800 font-medium">
            ⚠️ Status pesanan sudah DONE. Tidak ada perubahan yang dapat dilakukan.
          </p>
        </div>

        <!-- Status Selection -->
        <div v-else>
          <label class="text-sm font-medium text-gray-700 mb-3 block">Select New Status:</label>
          <div class="space-y-3">
            <label
              v-for="option in statusOptions"
              :key="option.value"
              class="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition"
              :class="
                selectedStatus === option.value ? getStatusColor(option.value) : 'border-gray-200'
              "
            >
              <input
                type="radio"
                :value="option.value"
                v-model="selectedStatus"
                name="status"
                class="h-4 w-4 border-gray-300 text-pink-600 focus:ring-pink-500"
              />
              <span class="font-medium">{{ option.label }}</span>
            </label>
          </div>

          <!-- Business Rules Information -->
          <div class="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p class="text-xs font-semibold text-blue-900 mb-2">📋 Business Rules:</p>
            <ul class="text-xs text-blue-800 space-y-1">
              <li v-if="booking.status === 'UPCOMING'">
                • <strong>UPCOMING → ONGOING:</strong> Hanya dapat dilakukan jika sudah memasuki
                waktu pengambilan, belum melewati waktu pengembalian, kendaraan berstatus AVAILABLE,
                dan kendaraan berada di lokasi pengambilan.
              </li>
              <li v-if="booking.status === 'UPCOMING'">
                • <strong>Setelah waktu pengembalian:</strong> Pesanan UPCOMING hanya bisa
                dibatalkan, tidak bisa diubah menjadi DONE.
              </li>
              <li v-if="booking.status === 'ONGOING'">
                • <strong>ONGOING → DONE:</strong> Dapat dilakukan kapan saja.
              </li>
              <li v-if="booking.status === 'ONGOING'">
                • <strong>Denda keterlambatan:</strong> Jika pengembalian dilakukan setelah waktu
                pengembalian, akan dikenakan denda Rp20.000/jam (dibulatkan ke atas).
              </li>
            </ul>
          </div>

          <!-- Late Penalty Warning -->
          <div v-if="latePenalty > 0" class="mt-4 p-4 bg-red-50 border border-red-300 rounded-lg">
            <p class="text-sm font-semibold text-red-900 mb-2">⚠️ Denda Keterlambatan</p>
            <div class="text-sm text-red-800 space-y-1">
              <p>Waktu pengembalian telah terlewati. Denda keterlambatan akan dikenakan:</p>
              <div class="mt-2 p-3 bg-white rounded border border-red-200">
                <div class="flex justify-between items-center mb-2">
                  <span>Total Harga Awal:</span>
                  <span class="font-semibold">{{ formatCurrency(booking.totalPrice) }}</span>
                </div>
                <div class="flex justify-between items-center mb-2 text-red-600">
                  <span>Denda Keterlambatan:</span>
                  <span class="font-semibold">+ {{ formatCurrency(latePenalty) }}</span>
                </div>
                <div class="flex justify-between items-center pt-2 border-t border-red-200">
                  <span class="font-bold">Total Harga Baru:</span>
                  <span class="font-bold text-lg">{{ formatCurrency(newTotalPrice) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Validation Message -->
          <div
            v-if="validationMessage && selectedStatus !== booking.status"
            class="mt-4 p-4 bg-yellow-50 border border-yellow-300 rounded-lg"
          >
            <p class="text-sm text-yellow-800">⚠️ {{ validationMessage }}</p>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex justify-end gap-4 pt-6 border-t">
          <VButton
            type="button"
            @click="handleCancel"
            class="bg-gray-600 hover:bg-gray-700 text-white"
          >
            Cancel
          </VButton>
          <VButton
            v-if="booking.status !== 'DONE'"
            type="submit"
            :is-loading="isLoading"
            :disabled="selectedStatus === booking.status"
            class="bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Update Status
          </VButton>
        </div>
      </form>
    </div>

    <div v-else class="text-center py-12">
      <p class="text-gray-600">Booking not found.</p>
    </div>
  </div>
</template>
