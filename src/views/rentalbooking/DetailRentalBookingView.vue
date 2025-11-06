<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRentalBookingStore } from '@/stores/rentalbooking/rentalbooking.store'
import VButton from '@/components/common/VButton.vue'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const bookingStore = useRentalBookingStore()

const bookingId = route.params.id as string
const showAddOnsModal = ref(false)

// Computed properties
const booking = computed(() => bookingStore.currentBooking)
const isLoading = computed(() => bookingStore.isLoadingDetail)

// Status-based button visibility
const canUpdateDetails = computed(() => booking.value?.status === 'UPCOMING')
const canUpdateAddOns = computed(() => booking.value?.status === 'UPCOMING')
const canUpdateStatus = computed(
  () => booking.value?.status === 'UPCOMING' || booking.value?.status === 'ONGOING',
)
const canCancel = computed(() => booking.value?.status === 'UPCOMING')

onMounted(async () => {
  // Force refresh to ensure latest data after returning from update pages
  await bookingStore.fetchBookingById(bookingId, true)
})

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

const handleUpdateDetails = () => {
  router.push(`/bookings/${bookingId}/update-details`)
}

const handleUpdateAddOns = () => {
  router.push(`/bookings/${bookingId}/update-addons`)
}

const handleUpdateStatus = () => {
  router.push(`/bookings/${bookingId}/update-status`)
}

const handleCancelBooking = async () => {
  if (!confirm('Apakah Anda yakin ingin membatalkan booking ini?')) return

  const success = await bookingStore.deleteBooking(bookingId)
  if (success) {
    toast.success('Booking berhasil dibatalkan.')
    router.push('/bookings')
  }
}

const handleBack = () => {
  router.push('/bookings')
}

const viewAddOns = () => {
  showAddOnsModal.value = true
}

const closeAddOnsModal = () => {
  showAddOnsModal.value = false
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    UPCOMING: 'bg-blue-100 text-blue-800',
    ONGOING: 'bg-green-100 text-green-800',
    COMPLETED: 'bg-gray-100 text-gray-800',
    CANCELLED: 'bg-red-100 text-red-800',
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}
</script>

<template>
  <div class="container mx-auto px-4 py-8 max-w-5xl">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center items-center min-h-screen">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto"></div>
        <p class="mt-4 text-gray-600">Loading booking details...</p>
      </div>
    </div>

    <!-- Content -->
    <div v-else-if="booking" class="space-y-6">
      <!-- Header with Action Buttons -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <h1 class="text-3xl font-bold text-gray-900">Booking Details</h1>

        <div class="flex flex-wrap gap-2">
          <VButton
            v-if="canUpdateDetails"
            @click="handleUpdateDetails"
            class="bg-green-600 hover:bg-green-700 text-white"
          >
            Update Booking Details
          </VButton>

          <VButton
            v-if="canUpdateAddOns"
            @click="handleUpdateAddOns"
            class="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Update Add-Ons
          </VButton>

          <VButton
            v-if="canUpdateStatus"
            @click="handleUpdateStatus"
            class="bg-gray-600 hover:bg-gray-700 text-white"
          >
            Update Status
          </VButton>

          <VButton
            v-if="canCancel"
            @click="handleCancelBooking"
            class="bg-red-600 hover:bg-red-700 text-white"
          >
            Cancel Booking
          </VButton>
        </div>
      </div>

      <!-- Booking Details Card -->
      <div class="bg-white shadow-lg rounded-lg p-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Booking ID -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Booking ID</label>
            <p class="text-lg font-semibold text-gray-900">{{ booking.id }}</p>
          </div>

          <!-- Vehicle ID (Hyperlink) -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Vehicle ID</label>
            <router-link
              :to="`/vehicles/${booking.vehicleId}`"
              class="text-lg font-semibold text-blue-600 hover:text-blue-800 hover:underline"
            >
              {{ booking.vehicleId }}
            </router-link>
          </div>

          <!-- Pick-up Time -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Pick-up Time</label>
            <p class="text-lg text-gray-900">{{ formatDateTime(booking.pickUpTime) }}</p>
          </div>

          <!-- Drop-off Time -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Drop-off Time</label>
            <p class="text-lg text-gray-900">{{ formatDateTime(booking.dropOffTime) }}</p>
          </div>

          <!-- Pick-up Location -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Pick-up Location</label>
            <p class="text-lg text-gray-900">{{ booking.pickUpLocation }}</p>
          </div>

          <!-- Drop-off Location -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Drop-off Location</label>
            <p class="text-lg text-gray-900">{{ booking.dropOffLocation }}</p>
          </div>

          <!-- Include Driver -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Include Driver?</label>
            <p class="text-lg text-gray-900">{{ booking.includeDriver ? 'Yes' : 'No' }}</p>
          </div>

          <!-- Status -->
          <div>
            <label class="block text-sm font-medium text-gray-500">Status</label>
            <span
              class="inline-block px-3 py-1 rounded-full text-sm font-semibold"
              :class="getStatusColor(booking.status)"
            >
              {{ booking.status }}
            </span>
          </div>

          <!-- Total Price -->
          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-gray-500">Total Price</label>
            <p class="text-2xl font-bold text-green-600">
              {{ formatCurrency(booking.totalPrice) }}
            </p>
          </div>
        </div>

        <!-- View Add-Ons Button -->
        <div class="mt-6 pt-6 border-t">
          <VButton
            @click="viewAddOns"
            class="w-full md:w-auto bg-gray-700 hover:bg-gray-800 text-white"
          >
            View Add-Ons
          </VButton>
        </div>
      </div>

      <!-- Back Button -->
      <div class="flex justify-center pt-4">
        <VButton @click="handleBack" class="bg-gray-600 hover:bg-gray-700 text-white px-8">
          Back
        </VButton>
      </div>
    </div>

    <!-- Error State -->
    <div v-else class="text-center py-12">
      <p class="text-red-600 text-lg">Booking not found.</p>
      <VButton @click="handleBack" class="mt-4 bg-gray-600 hover:bg-gray-700 text-white">
        Back to Bookings
      </VButton>
    </div>

    <!-- Add-Ons Modal -->
    <Teleport to="body">
      <div
        v-if="showAddOnsModal"
        class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
        @click.self="closeAddOnsModal"
      >
        <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
          <div class="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
            <h2 class="text-xl font-bold text-gray-900">Selected Add-Ons</h2>
            <button
              @click="closeAddOnsModal"
              class="text-gray-400 hover:text-gray-600 text-2xl font-bold"
            >
              &times;
            </button>
          </div>

          <div class="p-6">
            <div
              v-if="booking && booking.listOfAddOns && booking.listOfAddOns.length > 0"
              class="space-y-4"
            >
              <div
                v-for="addon in booking.listOfAddOns"
                :key="addon.id"
                class="flex justify-between items-center p-4 border rounded-lg bg-gray-50"
              >
                <div>
                  <p class="font-semibold text-gray-900">{{ addon.name }}</p>
                </div>
                <p class="font-bold text-green-600">{{ formatCurrency(addon.price) }}</p>
              </div>

              <div class="pt-4 border-t">
                <div class="flex justify-between items-center">
                  <span class="font-semibold text-gray-700">Total Add-Ons:</span>
                  <span class="text-xl font-bold text-green-600">
                    {{ formatCurrency(booking.listOfAddOns.reduce((sum, a) => sum + a.price, 0)) }}
                  </span>
                </div>
              </div>
            </div>

            <div v-else class="text-center py-8 text-gray-500">
              No add-ons selected for this booking.
            </div>
          </div>

          <div class="sticky bottom-0 bg-white border-t px-6 py-4">
            <VButton
              @click="closeAddOnsModal"
              class="w-full bg-gray-600 hover:bg-gray-700 text-white"
            >
              Close
            </VButton>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
