export interface RentalVendor {
  id: number
  name: string
  email: string
  phone: string
  listOfLocations: string[]
  createdAt: Date
  updatedAt: Date
  deletedAt?: Date
}

export interface RentalVendorRequest {
  name: string
  email: string
  phone: string
  listOfLocations: string[]
}