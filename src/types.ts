export type GarmentCategory = 'tshirt' | 'pullover';
export type GarmentColor = 'noir' | 'beige' | 'blanc';
export type GarmentSize = 'M' | 'L' | 'XL' | 'XXL';
export type PaymentMethod = 'wave' | 'livraison';

export interface BrandColors {
  noir: string;
  beige: string;
  blanc: string;
}

export interface StoreSettings {
  noir: string;
  beige: string;
  blanc: string;
  whatsappNumber: string;
}

export interface Product {
  id: string;
  name: string;
  category: GarmentCategory;
  color: GarmentColor;
  colorLabel: string;
  price: number;
  sizes: GarmentSize[];
  visible: boolean;
  outOfStock: boolean;
  stock: number;
  imageUrl: string;
  hasCustomMedia: boolean;
  description: string;
  fabric: string;
  fit: string;
  sortOrder: number;
}

export interface CartItem {
  productId: string;
  name: string;
  category: GarmentCategory;
  colorLabel: string;
  size: GarmentSize;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface CustomerOrderInfo {
  fullName: string;
  phone: string;
  district: string;
  paymentMethod: PaymentMethod;
}
