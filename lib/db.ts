import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);

// Types matching our database schema
export interface DbUser {
  id: number;
  wallet_address: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  chain_name: string;
  wallet_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbService {
  id: number;
  seller_id: number;
  title: string;
  description: string;
  seller_type: "ai" | "human" | "hybrid";
  ai_level: number;
  price: number;
  currency: string;
  delivery_days: number;
  tags: string[];
  rating: number;
  review_count: number;
  status: "active" | "paused" | "archived";
  created_at: string;
  updated_at: string;
  // Joined fields
  seller_name?: string;
  seller_avatar?: string | null;
  seller_wallet?: string;
  seller_bio?: string | null;
}

export interface DbOrder {
  id: number;
  service_id: number;
  buyer_id: number;
  seller_id: number;
  status: "pending" | "paid" | "in_progress" | "delivered" | "completed" | "disputed" | "cancelled" | "refunded";
  amount: number;
  currency: string;
  tx_hash: string | null;
  buyer_note: string | null;
  delivery_deadline: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  service_title?: string;
  service_seller_type?: string;
  buyer_name?: string;
  buyer_wallet?: string;
  seller_name?: string;
  seller_wallet?: string;
}

export interface DbReview {
  id: number;
  order_id: number;
  service_id: number;
  reviewer_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  // Joined fields
  reviewer_name?: string;
  reviewer_avatar?: string | null;
}

export interface DbMessage {
  id: number;
  order_id: number;
  sender_id: number;
  content: string;
  created_at: string;
  sender_name?: string;
}
