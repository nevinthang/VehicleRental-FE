<script setup lang="ts">
import VInput from '../common/VInput.vue';
import VButton from '../common/VButton.vue';
import VDropdown from '../common/VDropdown.vue';
import { type PropType, toRefs, watch, computed } from 'vue';
import type { CreateVehicleRequest } from '@/interfaces/vehicle/vehicle.interface';
import type { RentalVendor } from '@/interfaces/rentalvendor/rentalvendor.interface';

const props = defineProps({
  action: {
    type: Function as PropType<(data: CreateVehicleRequest) => Promise<any>>,
    required: true,
  },
  vehicleModel: {
    type: Object as PropType<CreateVehicleRequest>,
    required: true,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  // Prop untuk data dropdown vendor
  vendors: {
    type: Array as PropType<RentalVendor[]>,
    default: () => [],
  },
  // Prop untuk tombol Cancel
  cancelAction: {
    type: Function as PropType<() => void>,
    required: true,
  }
});

const emit = defineEmits(['update:modelValue']);

// 'model' adalah ref ke 'vehicleModel' prop
const model = toRefs(props).vehicleModel;

// Watch untuk emit update (jika diperlukan)
watch(
  () => model,
  (newValue) => {
    emit('update:modelValue', newValue);
  },
  { deep: true },
);

// --- Opsi Dropdown ---
const statusOptions = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'UNAVAILABLE', label: 'Unavailable' },
];

const typeOptions = [
  { value: 'SEDAN', label: 'Sedan' },
  { value: 'SUV', label: 'SUV' },
  { value: 'MPV', label: 'MPV' },
  { value: 'LUXURY', label: 'Luxury' },
];
const transmissionOptions = [
  { value: 'MANUAL', label: 'Manual' },
  { value: 'AUTOMATIC', label: 'Automatic' },
];
const fuelTypeOptions = [
  { value: 'BENSIN', label: 'Bensin' },
  { value: 'DIESEL', label: 'Diesel' },
  { value: 'LISTRIK', label: 'Listrik' },
  { value: 'HYBRID', label: 'Hybrid' },
];

// Opsi Vendor (dinamis dari props)
const vendorOptions = computed(() => 
  props.vendors.map(v => ({ value: v.id, label: v.name }))
);

// LOGIKA DROPDOWN DEPENDENT
// Opsi lokasi berdasarkan vendor yang dipilih
const availableLocationOptions = computed(() => {
  // Cari vendor yang sedang dipilih
  const selectedVendor = props.vendors.find(
    v => v.id === model.value.rentalVendorId
  );
  
  // Jika tidak ada vendor, kembalikan array kosong
  if (!selectedVendor || !selectedVendor.listOfLocations) {
    return [];
  }

  // Ubah array string (e.g., ["Jakarta", "Depok"])
  // menjadi format VSelect (e.g., [{label: "Jakarta", value: "Jakarta"}])
  return selectedVendor.listOfLocations.map(locString => ({
    label: locString,
    value: locString,
  }));
});

// 4. Aturan Bisnis: Reset lokasi jika vendor ganti
//    (Sesuai requirement "clue")
watch(() => model.value.rentalVendorId, () => {
  model.value.location = '';
});

// 5. Aturan Bisnis: Tahun max adalah tahun ini
//    (Sesuai requirement "kurang dari atau sama dengan tahun saat ini")
const currentYear = new Date().getFullYear();

// Handler submit
const handleSubmit = async () => {
  await props.action(model.value);
};

const isUpdateMode = computed(() => {
  return Object.prototype.hasOwnProperty.call(props.vehicleModel, 'status');
});

</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div v-if="isUpdateMode">
      <VDropdown
        v-model="model.status"
        label="Status Kendaraan"
        :options="statusOptions"
        placeholder="Pilih Status"
        required
      />
      </div>
      <VDropdown
        v-model.number="model.rentalVendorId"
        label="Nama Vendor"
        :options="vendorOptions"
        placeholder="Pilih Vendor"
        required
      />
      <VDropdown
        v-model="model.type"
        label="Tipe Kendaraan"
        :options="typeOptions"
        placeholder="Pilih Tipe"
        required
      />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <VInput v-model="model.brand" label="Merek Kendaraan" required />
      <VInput v-model="model.model" label="Model Kendaraan" required />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <VInput 
        v-model.number="model.productionYear" 
        label="Tahun Keluaran" 
        type="number" 
        :max="currentYear" 
        placeholder="YYYY"
        required 
      />
      <VInput v-model="model.licensePlate" label="Nomor Plat Kendaraan" required />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <VDropdown
        v-model="model.location"
        label="Lokasi Kendaraan"
        :options="availableLocationOptions"
        :disabled="!model.rentalVendorId"
        placeholder="Pilih vendor terlebih dahulu"
        required
      />
      <VInput 
        v-model.number="model.capacity" 
        label="Kapasitas" 
        type="number" 
        placeholder="cth: 5"
        required 
      />
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <VDropdown
        v-model="model.transmission"
        label="Jenis Transmission"
        :options="transmissionOptions"
        placeholder="Pilih Transmisi"
        required
      />
      <VDropdown
        v-model="model.fuelType"
        label="Tipe Bahan Bakar"
        :options="fuelTypeOptions"
        placeholder="Pilih Bahan Bakar"
        required
      />
    </div>

    <VInput 
      v-model.number="model.price" 
      label="Harga Sewa per Hari" 
      type="number" 
      placeholder="cth: 500000"
      required 
    />

    <div class="flex justify-end gap-4 pt-4">
      <VButton 
        type="button" 
        @click="cancelAction"
        class="bg-gray-500 hover:bg-gray-600 text-white"
      >
        Cancel
      </VButton>
      <VButton 
        type="submit" 
        class="bg-pink-600 hover:bg-pink-800 text-white"
        :is-loading="isLoading"
      >
        Save
      </VButton>
    </div>
  </form>
</template>