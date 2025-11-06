<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
// 1. Impor kedua store
import { useVehicleStore } from '@/stores/vehicle/vehicle.store' // Sesuaikan path
import { useRentalVendorStore } from '@/stores/rentalvendor/rentalvendor.store' // Sesuaikan path
import type { UpdateVehicleRequest } from '@/interfaces/vehicle.interface' // Sesuaikan path
import VehicleForm from '@/components/vehicle/VehicleForm.vue' // Sesuaikan path

// Inisialisasi
const router = useRouter()
const route = useRoute()
// 2. Inisialisasi kedua store
const vehicleStore = useVehicleStore()
const rentalVendorStore = useRentalVendorStore()
const vehicleId = route.params.id as string

// 3. State untuk form (mulai dari null)
const model = ref<UpdateVehicleRequest | null>(null)

// 4. Pisahkan state loading
const isLoadingData = ref(true) // Untuk loading data awal (fetch)
const isSubmitting = computed(() => vehicleStore.isLoadingDetail) // Untuk submit form
const vendors = computed(() => rentalVendorStore.vendors)

// 5. Ambil data (vehicle & vendor) saat komponen dimuat
onMounted(async () => {
  isLoadingData.value = true

  // Ambil data vendor dan data vehicle secara bersamaan
  await Promise.all([
    rentalVendorStore.fetchAllVendors(),
    vehicleStore.fetchVehicleById(vehicleId),
  ])

  // Ambil data vehicle dari state store setelah di-fetch
  const vehicleData = vehicleStore.currentVehicle

  if (vehicleData) {
    // 6. Map data 'Vehicle' (dari API) ke 'CreateVehicleRequest' (untuk form)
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

// 7. Fungsi 'action' untuk di-pass ke form
const handleUpdateVehicle = async (data: UpdateVehicleRequest) => {
  const result = await vehicleStore.updateVehicle(vehicleId, data)

  if (result) {
    // Kembali ke halaman detail setelah sukses
    router.push(`/vehicles/${vehicleId}`)
  }
}

// 8. Fungsi 'cancel' untuk di-pass ke form
const handleCancel = () => {
  // Kembali ke halaman sebelumnya (detail)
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