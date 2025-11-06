<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRentalAddOnStore } from '@/stores/rentaladdson/rentaladdon.store'
import { useBookingWizardStore } from '@/stores/rentalbooking/bookingwizard.store'
import BookingAddOnsForm from '@/components/rentalbooking/BookingAddOnsForm.vue'

const emit = defineEmits(['previousStep', 'saveComplete'])

const addOnStore = useRentalAddOnStore()
const wizardStore = useBookingWizardStore()

const isSaving = ref(false)

// Ambil data dari store
const addOns = computed(() => addOnStore.addOns)
const priceDetails = computed(() => wizardStore.priceDetails)

onMounted(() => {
  addOnStore.fetchAllAddOns()
})

const handleSave = async () => {
  console.log('[CreateBookingStep2] Selected Add-On IDs:', wizardStore.selectedAddOnIds)
  console.log('[CreateBookingStep2] Is Array?', Array.isArray(wizardStore.selectedAddOnIds))
  console.log('[CreateBookingStep2] Length:', wizardStore.selectedAddOnIds.length)

  isSaving.value = true
  const success = await wizardStore.saveBooking()
  isSaving.value = false

  if (success) {
    emit('saveComplete')
  }
}
</script>

<template>
  <BookingAddOnsForm
    :add-ons="addOns"
    v-model="wizardStore.selectedAddOnIds"
    :price-details="priceDetails"
    :booking-days="wizardStore.bookingDays"
    :include-driver="wizardStore.searchRequest.includeDriver"
    :saving="isSaving"
    @cancel="$emit('previousStep')"
    @save="handleSave"
  />
</template>
