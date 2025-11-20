import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AboutView from '../views/AboutView.vue'
import VehiclesView from '../views/vehicles/VehicleView.vue'
import DetailVehicleView from '../views/vehicles/DetailVehicleView.vue'
import CreateVehicleView from '../views/vehicles/CreateVehicleView.vue'
import UpdateVehicleView from '../views/vehicles/UpdateVehicleView.vue'
import RentalBookingView from '../views/rentalbooking/RentalBookingView.vue'
import DetailRentalBookingView from '@/views/rentalbooking/DetailRentalBookingView.vue'
import CreateRentalBookingView from '@/views/rentalbooking/CreateRentalBookingView.vue'
import CreateBookingStep1 from '@/views/rentalbooking/CreateBookingStep1.vue'
import CreateBookingStep2 from '@/views/rentalbooking/CreateBookingStep2.vue'
import UpdateBookingDetailsView from '@/views/rentalbooking/UpdateBookingDetailsView.vue'
import UpdateBookingAddOnsView from '@/views/rentalbooking/UpdateBookingAddOnsView.vue'
import UpdateBookingStatusView from '@/views/rentalbooking/UpdateBookingStatusView.vue'
import ProfileView from '@/views/profile/ProfileView.vue'
import CreateProfileView from '@/views/profile/CreateProfileView.vue'
import DetailProfileView from '@/views/profile/DetailProfileView.vue'
import EditProfileView from '@/views/profile/EditProfileView.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import CustomerProfileView from '@/views/customer/CustomerProfileView.vue'
import DetailCustomerView from '@/views/customer/DetailCustomerView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/about',
      name: 'about',
      component: AboutView,
    },
    {
      path: '/vehicles',
      name: 'vehicles',
      component: VehiclesView,
    },
    {
      path: '/vehicles/:id',
      name: 'detail-vehicle',
      component: DetailVehicleView,
    },
    {
      path: '/vehicles/create',
      name: 'create-vehicle',
      component: CreateVehicleView,
    },
    {
      path: '/vehicles/:id/edit',
      name: 'edit-vehicle',
      component: UpdateVehicleView,
    },
    {
      path: '/bookings',
      name: 'bookings',
      component: RentalBookingView,
    },
    {
      path: '/bookings/statistics',
      name: 'booking-statistics',
      component: () => import('../views/rentalbooking/BookingStatisticsView.vue'),
    },
    {
      path: '/bookings/:id',
      name: 'detail-booking',
      component: DetailRentalBookingView,
    },
    {
      path: '/bookings/:id/update-details',
      name: 'update-booking-details',
      component: UpdateBookingDetailsView,
    },
    {
      path: '/bookings/:id/update-status',
      name: 'update-booking-status',
      component: UpdateBookingStatusView,
    },
    {
      path: '/bookings/:id/update-addons',
      name: 'update-booking-addons',
      component: UpdateBookingAddOnsView,
    },
    {
      path: '/bookings/create',
      name: 'create-booking',
      component: CreateRentalBookingView,
    },
    {
      path: '/bookings/create/step-1',
      name: 'create-booking-step-1',
      component: CreateBookingStep1,
    },
    {
      path: '/bookings/create/step-2',
      name: 'create-booking-step-2',
      component: CreateBookingStep2,
    },
    {
      path: '/profiles',
      name: 'profile',
      component: ProfileView,
    },
    {
      path: '/profiles/create',
      name: 'create-profile',
      component: CreateProfileView,
    },
    {
      path: '/profiles/:id',
      name: 'detail-profile',
      component: DetailProfileView,
    },
    {
      path: '/profiles/:id/edit',
      name: 'edit-profile',
      component: EditProfileView,
    },
    {
      path: '/customers',
      name: 'customer-profile',
      component: CustomerProfileView,
    },
    {
      path: '/customers/:id',
      name: 'detail-customer',
      component: DetailCustomerView,
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
    },
  ],
})

export default router
