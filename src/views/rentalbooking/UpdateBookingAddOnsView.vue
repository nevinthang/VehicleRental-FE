<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRentalBookingStore } from '@/stores/rentalbooking/rentalbooking.store'
import { useRentalAddOnStore } from '@/stores/rentaladdson/rentaladdon.store'
import BookingAddOnsForm from '@/components/rentalbooking/BookingAddOnsForm.vue'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const bookingStore = useRentalBookingStore()
const addOnStore = useRentalAddOnStore()

const bookingId = route.params.id as string
const booking = computed(() => bookingStore.currentBooking)
const isLoading = computed(() => bookingStore.isLoadingDetail)

const selectedAddOnIds = ref<string[]>([])
const addOns = computed(() => addOnStore.addOns)

onMounted(async () => {
  await Promise.all([bookingStore.fetchBookingById(bookingId), addOnStore.fetchAllAddOns()])
  if (booking.value) {
    selectedAddOnIds.value = booking.value.listOfAddOns.map((a) => a.id)
  }
})

const handleSubmit = async () => {
  const payload = {
    id: bookingId,
    listOfAddOnIds: selectedAddOnIds.value,
  }
  const success = await bookingStore.updateBookingAddOns(bookingId, payload)
  if (success) {
    await bookingStore.fetchBookingById(bookingId, true)
    router.push({ path: `/bookings/${bookingId}`, state: { prefetched: true } as any })
  }
}

const handleCancel = () => {
  router.push(`/bookings/${bookingId}`)
}

const totalAddOnsPrice = computed(() => {
  return addOns.value
    .filter((addon) => selectedAddOnIds.value.includes(addon.id))
    .reduce((sum, addon) => sum + addon.price, 0)
})

const priceDetails = computed(() => {
  if (!booking.value) {
    return {
      vehiclePrice: 0,
      driverPrice: 0,
      addOnsPrice: totalAddOnsPrice.value,
      grandTotal: totalAddOnsPrice.value,
    }
  }

  // Calculate booking days
  const pickUp = new Date(booking.value.pickUpTime).getTime()
  const dropOff = new Date(booking.value.dropOffTime).getTime()
  const diffInMs = dropOff - pickUp
  const days = Math.ceil(diffInMs / (1000 * 60 * 60 * 24))

  // Get vehicle price per day from total (exclude add-ons)
  const originalAddOnsPrice = booking.value.listOfAddOns.reduce(
    (sum, addon) => sum + addon.price,
    0,
  )
  const vehicleAndDriverTotal = booking.value.totalPrice - originalAddOnsPrice

  // Assume driver cost is 100k/day if included
  const driverPrice = booking.value.includeDriver ? 100000 * days : 0
  const vehiclePrice = vehicleAndDriverTotal - driverPrice

  const grandTotal = vehiclePrice + driverPrice + totalAddOnsPrice.value

  return {
    vehiclePrice,
    driverPrice,
    addOnsPrice: totalAddOnsPrice.value,
    grandTotal,
  }
})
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
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Update Add-Ons</h1>

      <BookingAddOnsForm
        :add-ons="addOns"
        v-model="selectedAddOnIds"
        :price-details="priceDetails"
        :saving="isLoading"
        @cancel="handleCancel"
        @save="handleSubmit"
      />
    </div>
  </div>
</template>
