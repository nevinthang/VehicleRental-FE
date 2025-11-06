<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

const getLinkClass = (path: string) => route.path === path ? 'text-pink-600' : 'text-black hover:text-pink-600'
</script>

<template>
  <header class = "fixed top-0 left-0 z-50 flex items-center w-full gap-4 px-4 lg:px-24 py-3 bg-white justify-between border-b">
    <RouterLink to="/" class="text-xl font-bold text-pink-600">Vehicle Rental App</RouterLink>
    <nav class="flex gap-4">
      <RouterLink to="/vehicles" :class="getLinkClass('/vehicles')">Vehicles</RouterLink>
      <RouterLink to="/bookings" :class="getLinkClass('/bookings')">Bookings</RouterLink>
    </nav>
  </header>
</template>