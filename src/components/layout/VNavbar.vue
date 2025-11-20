<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import { computed } from 'vue'
import VLogoutButton from '../auth/VLogoutButton.vue'
import VButton from '../common/VButton.vue'
import {
  isAuthenticated,
  isAdmin,
  isCustomer,
  isAccommodationOwner,
  isFlightAirline,
  isInsuranceProvider,
  isRentalVendor,
  isTourPackageVendor,
  canAccessCustomerProfileList,
} from '@/lib/rbac'
import { useAuthStore } from '@/stores/auth/auth.store'

const route = useRoute()
const authStore = useAuthStore()

// Use computed to make userId reactive
const userId = computed(() => authStore.user?.id)

const getLinkClass = (path: string) => {
  return route.path === path ? 'text-pink-600' : 'text-black hover:text-pink-600'
}
</script>

<template>
  <header class="fixed top-0 left-0 flex items-center w-full gap-4 px-3 py-4 bg-white z-50">
    <RouterLink to="/" class="text-xl font-bold text-pink-600">Vehicle Rental</RouterLink>

    <div v-if="isAuthenticated()">
      <nav class="flex gap-4">
        <RouterLink to="/profiles" :class="getLinkClass('/profiles')" v-if="isAdmin()"
          >Profile</RouterLink
        >
        <RouterLink 
          to="/customers"
          :class="getLinkClass('/customers')"
          v-if="canAccessCustomerProfileList()"
          >Customer Profiles</RouterLink
        >
        <RouterLink
          v-if="userId"
          :to="`/profiles/${userId}`"
          :class="getLinkClass(`/profiles/${userId}`)"
          >My Profile</RouterLink
        >
        <RouterLink to="/vehicles" :class="getLinkClass('/vehicles')">Vehicles</RouterLink>
        <RouterLink to="/bookings" :class="getLinkClass('/bookings')">Bookings</RouterLink>
      </nav>
    </div>

    <div class="ml-auto">
      <div v-if="isAuthenticated()">
        <VLogoutButton />
      </div>
      <RouterLink v-else to="/login" :class="getLinkClass('/login')">
        <VButton class="bg-pink-600 hover:bg-pink-800 text-white px-4 py-2 rounded-xs">
          Login
        </VButton>
      </RouterLink>
    </div>
  </header>
</template>
