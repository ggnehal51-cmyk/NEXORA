export type Model3DType =
  | 'smartphone'
  | 'smartwatch'
  | 'earbuds'
  | 'headphones'
  | 'controller'
  | 'smarthome'
  | 'powerbank'
  | 'keyboard';

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  compareAtPrice: number | null;
  rating: number;
  reviewCount: number;
  stock: number;
  sku: string;
  modelType: Model3DType;
  featured: boolean;
  trending: boolean;
  bestSeller: boolean;
  shortDescription: string;
  description: string;
  images: string[];
  colors: ProductColorOption[];
  specs: ProductSpec[];
  supplierSource: string;
  supplierProductId: string | null;
  createdAt: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  accentHex: string;
  modelType: Model3DType;
  heroImage: string;
  productCount?: number;
}

export interface Review {
  id: number;
  productId: number;
  authorName: string;
  authorLocation: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor: ProductColorOption;
}

export type CurrencyCode = 'USD' | 'GBP' | 'CAD' | 'AUD';

export type ShippingMethodId = 'standard' | 'express' | 'priority';

export interface OrderItemRecord {
  id?: number;
  productId: number;
  productName: string;
  sku: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostal: string;
  shippingCountry: string;
  shippingMethod: string;
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  couponCode: string | null;
  total: number;
  currency: string;
  paymentStatus: 'awaiting_gateway' | 'paid' | 'failed';
  paymentGateway: string;
  gatewaySessionId: string | null;
  fulfillmentStatus: 'pending' | 'processing' | 'shipped' | 'in_transit' | 'delivered' | 'cancelled';
  trackingNumber: string | null;
  carrier: string | null;
  supplierOrderId: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  country: string;
  createdAt: string;
}

export interface SupplierSyncLog {
  id: number;
  provider: string;
  action: string;
  status: string;
  details: string;
  createdAt: string;
}

export interface CouponValidation {
  valid: boolean;
  code: string;
  discountPercent: number;
  discountAmount: number;
  message: string;
}
