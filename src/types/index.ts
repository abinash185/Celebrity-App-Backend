import { Request } from 'express';
import { Document, Types } from 'mongoose';

// ─── Auth ──────────────────────────────────────────────────────────────────
export interface IAuthPayload {
  userId: string;
  email: string;
  role: 'user' | 'influencer' | 'admin';
}

export interface AuthRequest extends Request {
  user?: IAuthPayload;
}

// ─── User ──────────────────────────────────────────────────────────────────
export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  avatar?: string;
  role: 'user' | 'influencer' | 'admin';
  stylePreferences: {
    tags: string[];
    colors: string[];
    brands: string[];
    occasions: string[];
  };
  budgetRange: {
    min: number;
    max: number;
  };
  savedLooks: Types.ObjectId[];
  wishlist: Types.ObjectId[];
  following: Types.ObjectId[];
  followers: Types.ObjectId[];
  isVerified: boolean;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// ─── Look ──────────────────────────────────────────────────────────────────
export interface IDetectedItem {
  category: string;
  color: string;
  style: string;
  description: string;
  confidence: number;
}

export interface ILook extends Document {
  _id: Types.ObjectId;
  title: string;
  celebrity?: string;
  occasion: string;
  tags: string[];
  imageUrl: string;
  imagePublicId: string;
  likes: Types.ObjectId[];
  saves: Types.ObjectId[];
  views: number;
  detectedItems: IDetectedItem[];
  products: Types.ObjectId[];
  postedBy?: Types.ObjectId;
  isActive: boolean;
  isTrending: boolean;
  category: 'celebrity' | 'bollywood' | 'streetwear' | 'airport' | 'korean' | 'reels' | 'general';
  createdAt: Date;
  updatedAt: Date;
}

// ─── Product ───────────────────────────────────────────────────────────────
export interface IProductPrice {
  store: string;
  price: number;
  originalPrice: number;
  discount: number;
  affiliateUrl: string;
  inStock: boolean;
  lastUpdated: Date;
}

export interface IProduct extends Document {
  _id: Types.ObjectId;
  name: string;
  brand: string;
  category: string;
  subCategory?: string;
  colors: string[];
  sizes: string[];
  tags: string[];
  imageUrl: string;
  imagePublicId?: string;
  prices: IProductPrice[];
  rating: number;
  reviewCount: number;
  similarityTags: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Price History ─────────────────────────────────────────────────────────
export interface IPriceHistory extends Document {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  store: string;
  price: number;
  recordedAt: Date;
}

// ─── Notification ──────────────────────────────────────────────────────────
export type NotificationType = 'price_drop' | 'restock' | 'trending' | 'celebrity' | 'system';

export interface INotification extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: Date;
}

// ─── Wishlist ──────────────────────────────────────────────────────────────
export interface IWishlist extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  product: Types.ObjectId;
  priceAtAdd: number;
  targetPrice?: number;
  notifyOnDrop: boolean;
  addedAt: Date;
}

// ─── AI Types ──────────────────────────────────────────────────────────────
export interface IOutfitAnalysis {
  detectedItems: IDetectedItem[];
  overallStyle: string;
  occasion: string;
  colorPalette: string[];
  celebrity?: string;
  tags: string[];
  budgetRange: {
    min: number;
    max: number;
    currency: string;
  };
}

export interface IStylistMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface IStylistResponse {
  message: string;
  outfitItems?: Array<{
    category: string;
    description: string;
    priceRange: string;
    searchQuery: string;
  }>;
  totalBudget?: number;
  styleNotes?: string;
}

// ─── API Response ──────────────────────────────────────────────────────────
export interface IApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Influencer ────────────────────────────────────────────────────────────
export interface IInfluencer extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  bio: string;
  styleNiche: string[];
  socialLinks: {
    instagram?: string;
    youtube?: string;
    tiktok?: string;
  };
  followerCount: number;
  totalEarnings: number;
  affiliateCode: string;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}
