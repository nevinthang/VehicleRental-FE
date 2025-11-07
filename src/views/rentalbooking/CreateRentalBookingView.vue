<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CreateBookingStep1 from '@/views/rentalbooking/CreateBookingStep1.vue'
import CreateBookingStep2 from '@/views/rentalbooking/CreateBookingStep2.vue'
import VButton from '@/components/common/VButton.vue'
import { useBookingWizardStore } from '@/stores/rentalbooking/bookingwizard.store'
import { useVehicleStore } from '@/stores/vehicle/vehicle.store'

const router = useRouter()
const wizardStore = useBookingWizardStore()
const vehicleStore = useVehicleStore()
const currentStep = ref(1)

const onStepOneComplete = () => {
  currentStep.value = 2
}

const onStepTwoBack = () => {
  currentStep.value = 1
}

const onSaveComplete = async () => {
  // Prefetch vehicle list untuk ensure data fresh saat user buka vehicle page
  await vehicleStore.fetchAllVehicles()

  // Arahkan ke halaman daftar booking setelah sukses
  router.push('/bookings')
}

const onCancel = () => {
  wizardStore.resetWizard() // Bersihkan state
  router.push('/bookings') // Arahkan ke daftar pesanan
}
</script>

<template>
  <main class="flex items-start justify-center w-full min-h-screen bg-gray-50 py-10 md:py-20">
    <div class="px-4 w-full max-w-2xl">
      <h1 class="text-3xl font-bold text-gray-800 mb-6">Create a New Booking</h1>

      <div class="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200">
        <CreateBookingStep1
          v-if="currentStep === 1"
          @proceed-to-addons="onStepOneComplete"
          @cancel="onCancel"
        />

        <CreateBookingStep2
          v-else-if="currentStep === 2"
          @previous-step="onStepTwoBack"
          @save-complete="onSaveComplete"
        />
      </div>
    </div>
  </main>
</template>
