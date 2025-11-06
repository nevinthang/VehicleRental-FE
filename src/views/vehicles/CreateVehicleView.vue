<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
// 1. Impor kedua store
import { useVehicleStore } from '@/stores/vehicle/vehicle.store' // Sesuaikan path
import { useRentalVendorStore } from '@/stores/rentalvendor/rentalvendor.store' // Sesuaikan path
import type { CreateVehicleRequest } from '@/interfaces/vehicle.interface' // Sesuaikan path
import VehicleForm from '@/components/vehicle/VehicleForm.vue' // Sesuaikan path

// Inisialisasi
const router = useRouter()
// 2. Inisialisasi kedua store
const vehicleStore = useVehicleStore()
const rentalVendorStore = useRentalVendorStore()

// 3. State untuk form (kosong)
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

// 4. Ambil computed state dari store yang tepat
const isLoading = computed(() => vehicleStore.isLoadingDetail) // Loading submit form
const vendors = computed(() => rentalVendorStore.vendors) // Data dropdown vendor

// 5. Ambil data vendor saat komponen dimuat
onMounted(() => {
  rentalVendorStore.fetchAllVendors() // Panggil action dari store vendor
})

// 6. Fungsi 'action' untuk di-pass ke form
const handleCreateVehicle = async (data: CreateVehicleRequest) => {
  // Panggil action dari store vehicle
  const result = await vehicleStore.createVehicle(data)

  if (result) {
    // Navigasi jika sukses (toast sudah di-handle di store)
    router.push('/vehicles')
  }
}

// 7. Fungsi 'cancel' untuk di-pass ke form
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