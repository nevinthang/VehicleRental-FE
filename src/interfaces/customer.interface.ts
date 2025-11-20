export interface Customer {
  id: string
  name: string
  username: string
  email: string
  roleName: string
  nickname: string
  birthdate: Date
  hobbies: string[]
  gender: string
  location: string
  bio: string
  phoneNumber: string
  createdAt: Date
  updatedAt: Date
  interests: string[]
  isActive: boolean
}

export interface CustomerRequest {
  id?: string
  name: string
  nickname: string
  birthdate: string
  hobbies: string[]
  gender: string
  location: string
  bio: string
  email: string
  phoneNumber: string
  interests: string[]
  username?: string
  password?: string
}

export interface UpdateCustomerRequest {
  id: string
  name?: string
  nickname?: string
  birthdate?: string
  hobbies?: string[]
  gender?: string
  location?: string
  bio?: string
  email?: string
  phoneNumber?: string
  interests?: string[]
  password?: string
}
