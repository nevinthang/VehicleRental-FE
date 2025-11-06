<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useHomeStore } from '@/stores/home/home.store'
import VButton from '@/components/common/VButton.vue'

// 2. Inisialisasi store
const homeStore = useHomeStore()

// 3. Ambil state (stats, isLoading) secara reaktif
// Kita perlu storeToRefs agar reaktivitas tidak hilang
const { stats, isLoading } = storeToRefs(homeStore)

// 4. Ambil action
const { fetchHomeStats } = homeStore

// 5. Panggil action saat komponen dimuat (mounted)
onMounted(() => {
  // Hanya panggil jika data 'stats' belum ada
  if (!stats.value) {
    fetchHomeStats()
  }
})
</script>

<template>
  <main class="flex items-center justify-center w-full min-h-screen">
    <div class="flex flex-col w-full max-w-2xl gap-4 items-center">
      <h1 class="text-4xl font-bold text-center">
        Selamat datang di
        <span class="text-pink-600">Vehicle Rental</span>
      </h1>

      <div
        v-if="isLoading"
        class="flex justify-around gap-4 p-4 w-full animate-pulse"
      >
        <div class="h-24 w-1/3 bg-gray-200 rounded-lg"></div>
        <div class="h-24 w-1/3 bg-gray-200 rounded-lg"></div>
        <div class="h-24 w-1/3 bg-gray-200 rounded-lg"></div>
      </div>

      <div
        v-else-if="stats"
        class="flex flex-col md:flex-row justify-around gap-4 p-4 w-full"
      >
        <div class="stat-card">
          <h3 class="stat-title">Total Vehicles</h3>
          <p class="stat-value">{{ stats.totalVehicles }}</p>
        </div>
        <div class="stat-card">
          <h3 class="stat-title">Total Vendors</h3>
          <p class="stat-value">{{ stats.totalVendors }}</p>
        </div>
        <div class="stat-card">
          <h3 class="stat-title">Total Bookings</h3>
          <p class="stat-value">{{ stats.totalBookings }}</p>
        </div>
      </div>

      <div class="w-full flex justify-center gap-2">
        <RouterLink to="/vehicles" class="w-1/2">
          <VButton class="home-button">Vehicles</VButton>
        </RouterLink>
        <RouterLink to="/bookings" class="w-1/2">
          <VButton class="home-button">Bookings</VButton>
        </RouterLink>
      </div>
    </div>
  </main>
</template>

<style scoped>
@reference "@/assets/main.css";

.stat-card {
  @apply w-full md:w-1/3 text-center p-4 border border-gray-200 rounded-lg shadow-md bg-white;
}
.stat-title {
  @apply text-base font-medium text-gray-500;
}
.stat-value {
  @apply text-4xl font-bold text-pink-600;
}

/* Asumsi Anda punya style ini untuk VButton, jika tidak, abaikan */
.home-button {
  @apply w-full;
}
</style>