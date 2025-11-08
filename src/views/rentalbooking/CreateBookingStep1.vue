<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useLocationStore } from '@/stores/location/location.store'
import { useBookingWizardStore } from '@/stores/rentalbooking/bookingwizard.store'
import BookingSearchForm from '@/components/rentalbooking/BookingSearchForm.vue'
import { toast } from 'vue-sonner'

const emit = defineEmits(['proceedToAddons', 'cancel'])

const locationStore = useLocationStore()
const wizardStore = useBookingWizardStore()

const form = computed(() => wizardStore.searchRequest)

const provinces = computed(() => locationStore.provinces)
const availableVehicles = computed(() => wizardStore.availableVehicles)
const selectedVehicleId = computed(() => wizardStore.selectedVehicleId)

onMounted(() => {
  locationStore.fetchAllProvinces()
})

const locationOptions = computed(() =>
  provinces.value.map((p) => ({ label: p.name, value: p.name })),
)

const handleNext = () => {
  if (!wizardStore.selectedVehicle) {
    toast.error('Silakan pilih satu kendaraan terlebih dahulu.')
    return
  }
  emit('proceedToAddons')
}
</script>

<template>
  <BookingSearchForm
    :criteria="form"
    :available-vehicles="availableVehicles"
    :is-loading-search="wizardStore.isLoadingSearch"
    :selected-vehicle-id="selectedVehicleId"
    :booking-days="wizardStore.bookingDays"
    :location-options="locationOptions"
    @update:criteria="
      (patch) => {
        wizardStore.searchRequest = {
          ...wizardStore.searchRequest,
          ...patch,
          capacityNeeded: Number(patch.capacityNeeded ?? wizardStore.searchRequest.capacityNeeded),
        }
      }
    "
    @search="wizardStore.searchAvailableVehicles()"
    @update:selectedVehicleId="(id) => id && wizardStore.selectVehicle(id)"
    @cancel="$emit('cancel')"
    @proceed="handleNext"
  >
    <template #selected-summary>
      <p>
        {{ wizardStore.selectedVehicle?.brand }} {{ wizardStore.selectedVehicle?.model }} •
        {{ wizardStore.selectedVehicle?.capacity }} seats •
        {{ wizardStore.selectedVehicle?.transmission }}
      </p>
    </template>
  </BookingSearchForm>
</template>
