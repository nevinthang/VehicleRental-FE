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
const booking = computed(() => bookingStore.currentBooking)
const isLoading = computed(() => bookingStore.isLoadingDetail)

const selectedStatus = ref('')

// Status options based on current status
const statusOptions = computed(() => {
  const currentStatus = booking.value?.status

  if (currentStatus === 'UPCOMING') {
    return [
      { label: 'Upcoming', value: 'UPCOMING' },
      { label: 'Ongoing', value: 'ONGOING' },
      { label: 'Cancelled', value: 'CANCELLED' },
    ]
  } else if (currentStatus === 'ONGOING') {
    return [
      { label: 'Ongoing', value: 'ONGOING' },
      { label: 'Completed', value: 'COMPLETED' },
    ]
  }
  return []
})

onMounted(async () => {
  await bookingStore.fetchBookingById(bookingId)
  if (booking.value) {
    selectedStatus.value = booking.value.status
  }
})

const handleSubmit = async () => {
  if (!selectedStatus.value) {
    toast.error('Please select a status')
    return
  }

  const payload = {
    id: bookingId,
    status: selectedStatus.value,
  }

  const success = await bookingStore.updateBookingStatus(bookingId, payload)
  if (success) {
    toast.success('Booking status updated successfully!')
    await bookingStore.fetchBookingById(bookingId, true)
    router.push({ path: `/bookings/${bookingId}`, state: { prefetched: true } as any })
  }
}

const handleCancel = () => {
  router.push(`/bookings/${bookingId}`)
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    UPCOMING: 'bg-blue-100 text-blue-800 border-blue-300',
    ONGOING: 'bg-green-100 text-green-800 border-green-300',
    COMPLETED: 'bg-gray-100 text-gray-800 border-gray-300',
    CANCELLED: 'bg-red-100 text-red-800 border-red-300',
  }
  return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300'
}
</script>

<template>
  <div class="container mx-auto px-4 py-8 max-w-2xl">
    <div v-if="isLoading" class="flex justify-center items-center min-h-screen">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto"></div>
        <p class="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>

    <div v-else-if="booking" class="bg-white shadow-lg rounded-lg p-6">
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Update Booking Status</h1>

      <div class="mb-6 p-4 bg-gray-50 rounded-lg">
        <p class="text-sm text-gray-600 mb-2">Current Status:</p>
        <span
          class="inline-block px-3 py-1 rounded-full text-sm font-semibold"
          :class="getStatusColor(booking.status)"
        >
          {{ booking.status }}
        </span>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-6">
        <div>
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
        </div>

        <div class="flex justify-end gap-4 pt-6 border-t">
          <VButton
            type="button"
            @click="handleCancel"
            class="bg-gray-600 hover:bg-gray-700 text-white"
          >
            Cancel
          </VButton>
          <VButton
            type="submit"
            :is-loading="isLoading"
            :disabled="selectedStatus === booking.status"
            class="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Update Status
          </VButton>
        </div>
      </form>
    </div>
  </div>
</template>
