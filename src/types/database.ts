import type { ChildProfile } from "@/lib/listing-features";

export type ListingType = "ad" | "service";
export type ListingStatus = "active" | "archived" | "draft";
export type UserPlan = "free" | "pro" | "max";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  city: string | null;
  instagram_url?: string | null;
  address_2gis?: string | null;
  child_profile?: ChildProfile | null;
  plan?: UserPlan;
  is_banned?: boolean;
  ban_reason?: string | null;
  banned_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  type: ListingType;
  icon: string;
  sort_order: number;
}

export interface Listing {
  id: string;
  user_id: string;
  category_id: number;
  type: ListingType;
  title: string;
  description: string;
  price: number | null;
  currency: string;
  location: string | null;
  contact_phone: string | null;
  contact_type: "phone" | "whatsapp";
  images: string[];
  status: ListingStatus;
  home_visit?: boolean;
  age_group?: string | null;
  gender?: "any" | "boy" | "girl";
  trust_tags?: string[];
  views_count?: number;
  contact_clicks?: number;
  created_at: string;
  updated_at: string;
}

export interface ListingWithDetails extends Listing {
  category: Pick<Category, "id" | "slug" | "name" | "icon"> | null;
  author: Pick<Profile, "id" | "full_name" | "avatar_url" | "phone" | "city" | "instagram_url" | "address_2gis" | "plan"> | null;
}
