<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useVehicleStore } from '@/stores/vehicle/vehicle.store' 
import { useRentalVendorStore } from '@/stores/rentalvendor/rentalvendor.store' 
import type { CreateVehicleRequest } from '@/interfaces/vehicle.interface' 
import VehicleForm from '@/components/vehicle/VehicleForm.vue' 

const router = useRouter()
const vehicleStore = useVehicleStore()
const rentalVendorStore = useRentalVendorStore()

const newVehicle = ref<CreateVehicleRequest>({
  rentalVendorId: null,
  type: '',
  brand: '',
  model: '',
  productionYear: null,
  location: '',
  licensePlate: '',
  capacity: null,
  transmission: 'MANUAL',
  fuelType: 'BENSIN',
  price: null,
})

const isLoading = computed(() => vehicleStore.isLoadingDetail)
const vendors = computed(() => rentalVendorStore.vendors) 

onMounted(() => {
  rentalVendorStore.fetchAllVendors() 
})

const handleCreateVehicle = async (data: CreateVehicleRequest) => {
  const result = await vehicleStore.createVehicle(data)

  if (result) {
    router.push('/vehicles')
  }
}

const handleCancel = () => {
  router.push('/vehicles')
}
</script>

<template>
  <main class="flex items-start justify-center w-full min-h-screen bg-gray-50 py-10 md:py-20">
    <div class="px-4 w-full max-w-4xl">
      <div class="flex flex-col gap-6">
        <div class="flex justify-between items-center">
          <h1 class="text-3xl font-bold text-gray-800">Add New Vehicle</h1>
        </div>

        <div class="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200">
          <VehicleForm
            :action="handleCreateVehicle"
            :vehicle-model="newVehicle"
            :is-loading="isLoading"
            :vendors="vendors"
            :cancel-action="handleCancel"
          />
        </div>
      </div>
    </div>
  </main>
</template>