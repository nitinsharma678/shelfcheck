export type Role = 'VENDOR' | 'CUSTOMER' | 'ROLE_VENDOR' | 'ROLE_CUSTOMER';

export interface User {
  id: string;
  phoneNumber: string;
  fullName: string;
  role: Role;
  deliveryAddress?: string;
  businessName?: string;
  address?: string;
  createdAt?: string;
}

export interface CustomerProfile {
  fullName: string;
  phoneNumber: string;
  deliveryAddress?: string;
}

export interface VendorProfile {
  fullName: string;
  phoneNumber: string;
  businessName?: string;
  address?: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}

export interface LoginRequest {
  phoneNumber: string;
  password?: string;
  otp?: string;
}

export interface RegisterRequest {
  phoneNumber: string;
  password?: string;
  fullName: string;
  role: Role;
  otp?: string;
}

export interface SendOtpRequest {
  phoneNumber: string;
}

export interface VerifyOtpRequest {
  phoneNumber: string;
  otp: string;
  role?: Role;
  fullName?: string;
}

export interface CartItem {
  id: string; // inventory item id
  shopId: string;
  shopName: string;
  shopPhone?: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  quantity: number; // count in cart
  maxStock: number; // current inventory stock
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemDetail {
  id: string;
  name: string;
  price: number;
  quantity: number;
  unit: string;
}

export interface OrderRecord {
  id: string | number;
  orderNumber: string;
  shopId: string;
  shopName: string;
  shopPhone?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalAmount: number;
  status: OrderStatus;
  itemsJson?: string;
  items?: OrderItemDetail[];
  createdAt: string;
}

export interface CreateOrderRequest {
  shopId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalAmount: number;
  itemsJson?: string;
  items?: OrderItemDetail[];
}

export interface Shop {
  id: string;
  name: string;
  ownerId?: string;
  ownerName?: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string;
  category: string;
  createdAt: string;
  items?: InventoryItem[];
  inventoryCount?: number;
  distanceKm?: number;
  distanceMeters?: number;
  formattedDistance?: string;
}

export interface InventoryItem {
  id: string;
  shopId: string;
  shopName?: string;
  name: string;
  category: string;
  sku: string;
  price: number;
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AddInventoryRequest {
  shopId: string;
  name: string;
  category: string;
  sku: string;
  price: number;
  quantity: number;
  unit: string;
  lowStockThreshold?: number;
}

export interface CreateShopRequest {
  name: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string;
  category: string;
}

export interface ApiStatus {
  connected: boolean;
  endpoint: string;
  mode: 'live_springboot' | 'sandbox_empty';
  latencyMs?: number;
  lastChecked?: string;
}
