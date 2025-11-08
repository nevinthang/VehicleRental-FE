<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
// 1. Impor kedua store
import { useVehicleStore } from '@/stores/vehicle/vehicle.store' 
import { useRentalVendorStore } from '@/stores/rentalvendor/rentalvendor.store' 
import type { UpdateVehicleRequest } from '@/interfaces/vehicle.interface' 
import VehicleForm from '@/components/vehicle/VehicleForm.vue' 

const router = useRouter()
const route = useRoute()
const vehicleStore = useVehicleStore()
const rentalVendorStore = useRentalVendorStore()
const vehicleId = route.params.id as string

const model = ref<UpdateVehicleRequest | null>(null)

const isLoadingData = ref(true)
const isSubmitting = computed(() => vehicleStore.isLoadingDetail) 
const vendors = computed(() => rentalVendorStore.vendors)

onMounted(async () => {
  isLoadingData.value = true

  await Promise.all([
    rentalVendorStore.fetchAllVendors(),
    vehicleStore.fetchVehicleById(vehicleId),
  ])

  const vehicleData = vehicleStore.currentVehicle

  if (vehicleData) {
    model.value = {
      id: vehicleData.id,
      rentalVendorId: vehicleData.rentalVendorId,
      type: vehicleData.type,
      brand: vehicleData.brand,
      model: vehicleData.model,
      productionYear: vehicleData.productionYear,
      location: vehicleData.location,
      licensePlate: vehicleData.licensePlate,
      capacity: vehicleData.capacity,
      transmission: vehicleData.transmission,
      fuelType: vehicleData.fuelType,
      price: vehicleData.price,
      status: vehicleData.status,
    }
  }

  isLoadingData.value = false
})

const handleUpdateVehicle = async (data: UpdateVehicleRequest) => {
  const result = await vehicleStore.updateVehicle(vehicleId, data)

  if (result) {
    router.push(`/vehicles/${vehicleId}`)
  }
}

const handleCancel = () => {
  router.go(-1)
}
</script>

<template>
  <main class="flex items-start justify-center w-full min-h-screen bg-gray-50 py-10 md:py-20">
    <div class="px-4 w-full max-w-4xl">
      <div class="flex flex-col gap-6">
        <div class="flex justify-between items-center">
          <h1 class="text-3xl font-bold text-gray-800">Update Vehicle Details</h1>
        </div>

        <div v-if="isLoadingData" class="text-center py-20">
          <p class="text-lg text-gray-500">Memuat data vehicle...</p>
        </div>

        <div v-else-if="!model" class="text-center py-20">
          <h2 class="text-2xl font-bold text-gray-800">Vehicle Tidak Ditemukan</h2>
          <VButton @click="handleCancel" class="mt-4 bg-gray-500 text-white">
            Kembali
          </VButton>
        </div>

        <div v-else class="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200">
          <VehicleForm
            :action="handleUpdateVehicle"
            :vehicle-model="model"
            :is-loading="isSubmitting"
            :vendors="vendors"
            :cancel-action="handleCancel"
          />
        </div>
      </div>
    </div>
  </main>
</template>