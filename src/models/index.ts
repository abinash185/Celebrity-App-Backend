import mongoose, { Schema } from 'mongoose';
import { IPriceHistory, INotification, IWishlist, IInfluencer } from '../types';

// ─── Price History ─────────────────────────────────────────────────────────
const PriceHistorySchema = new Schema<IPriceHistory>({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  store: { type: String, required: true },
  price: { type: Number, required: true },
  recordedAt: { type: Date, default: Date.now },
});

PriceHistorySchema.index({ product: 1, store: 1, recordedAt: -1 });

export const PriceHistory = mongoose.model<IPriceHistory>('PriceHistory', PriceHistorySchema);

// ─── Notification ──────────────────────────────────────────────────────────
const NotificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['price_drop', 'restock', 'trending', 'celebrity', 'system'],
      required: true,
    },
    title: { type: String, required: true, maxlength: 100 },
    message: { type: String, required: true, maxlength: 500 },
    data: { type: Schema.Types.Mixed, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);

// ─── Wishlist ──────────────────────────────────────────────────────────────
const WishlistSchema = new Schema<IWishlist>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    priceAtAdd: { type: Number, required: true },
    targetPrice: { type: Number, default: null },
    notifyOnDrop: { type: Boolean, default: true },
    addedAt: { type: Date, default: Date.now },
  }
);

WishlistSchema.index({ user: 1, product: 1 }, { unique: true });

export const Wishlist = mongoose.model<IWishlist>('Wishlist', WishlistSchema);

// ─── Influencer ────────────────────────────────────────────────────────────
const InfluencerSchema = new Schema<IInfluencer>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bio: { type: String, maxlength: 500, default: '' },
    styleNiche: [{ type: String }],
    socialLinks: {
      instagram: { type: String, default: null },
      youtube: { type: String, default: null },
      tiktok: { type: String, default: null },
    },
    followerCount: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    affiliateCode: { type: String, unique: true, required: true },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Influencer = mongoose.model<IInfluencer>('Influencer', InfluencerSchema);
