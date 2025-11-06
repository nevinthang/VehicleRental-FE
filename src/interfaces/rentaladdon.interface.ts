import type { RentalBooking } from './rentalbooking.interface'

export interface RentalAddOn {
  id: string
  name: string
  price: number
  listOfBookings: RentalBooking[]
  createdAt: Date
  updatedAt: Date
  deletedAt?: Date
}