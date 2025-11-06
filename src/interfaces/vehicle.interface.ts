export interface Vehicle {
  id: string;
  rentalVendorId: number;
  rentalVendorName: string;
  type: string;
  brand: string;
  model: string;
  productionYear: number;
  location: string;
  licensePlate: string;
  capacity: number;
  transmission: string;
  fuelType: string;
  price: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface CreateVehicleRequest {
  rentalVendorId: number;
  type: string;
  brand: string;
  model: string;
  productionYear: number;
  location: string;
  licensePlate: string;
  capacity: number;
  transmission: string;
  fuelType: string;
  price: number;
}

export interface UpdateVehicleRequest {
  id: string;
  rentalVendorId: number;
  type: string;
  brand: string;
  model: string;
  productionYear: number;
  location: string;
  licensePlate: string;
  capacity: number;
  transmission: string;
  fuelType: string;
  price: number;
  status: string; 
}