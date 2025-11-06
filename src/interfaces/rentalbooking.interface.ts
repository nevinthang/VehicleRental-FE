import type { RentalAddOn } from './rentaladdon.interface'

export interface RentalBooking {
  id: string
  vehicleId: string
  pickUpTime: string
  dropOffTime: string
  pickUpLocation: string
  dropOffLocation: string
  capacityNeeded: number
  transmissionNeeded: string
  totalPrice: number
  includeDriver: boolean
  status: string
  listOfAddOns: RentalAddOn[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
}

export interface CreateRentalBookingRequest {
  includeDriver: boolean
  pickUpTime: string
  dropOffTime: string
  pickUpLocation: string
  dropOffLocation: string
  capacityNeeded: number
  transmissionNeeded: string
  vehicleId: string
  listOfAddOnIds: string[]
}

export interface UpdateRentalBookingDetailsRequest {
  id: string
  includeDriver: boolean
  pickUpTime: string
  dropOffTime: string
  pickUpLocation: string
  dropOffLocation: string
  capacityNeeded: number
  transmissionNeeded: string
  vehicleId: string
  listOfAddOnIds: string[]
}

export interface UpdateRentalBookingStatusRequest {
  id: string
  status: string
}

export interface UpdateRentalBookingAddOnRequest {
  id: string
  listOfAddOnIds: string[]
}


