export type PropertyType =
  | 'apartment'
  | 'villa'
  | 'house'
  | 'land'
  | 'shop'
  | 'office'
  | 'other';

export type ListingType = 'sale' | 'rent';
export type PropertyStatus = 'published' | 'hidden' | 'available' | 'reserved' | 'sold' | 'rented';
export type ViewingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type MediaType = 'image' | 'video';

export interface AdminRecord {
  id: string;
  full_name: string;
  created_at: string;
  email?: string;
}

export interface PropertyMedia {
  id: string;
  property_id: string;
  media_type: MediaType;
  file_url: string;
  display_order: number;
  created_at?: string;
}

export interface Property {
  id: string;
  title: string;
  description: string | null;
  property_type: PropertyType;
  listing_type: ListingType;
  price: number;
  area: number;
  bedrooms: number;
  bathrooms: number;
  district: string;
  city: string | null;
  address: string | null;
  status: PropertyStatus;
  featured: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  media?: PropertyMedia[];
}

export interface ViewingRequest {
  id: string;
  property_id: string;
  property_title?: string;
  customer_name: string;
  customer_phone: string;
  preferred_date: string;
  preferred_time: string;
  notes: string | null;
  status: ViewingStatus;
  created_at: string;
}

export interface AdminNotification {
  id: string;
  admin_id: string;
  title: string;
  message: string;
  request_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface PropertyFilters {
  query: string;
  propertyType: PropertyType | 'all';
  listingType: ListingType | 'all';
  district: string;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  minBedrooms: string;
  sortBy: 'newest' | 'price_asc' | 'price_desc' | 'area_desc';
}
