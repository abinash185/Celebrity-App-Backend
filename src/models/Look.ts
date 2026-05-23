import mongoose, { Schema } from 'mongoose';
import { ILook } from '../types';

const DetectedItemSchema = new Schema({
  category: { type: String, required: true },
  color: { type: String, required: true },
  style: { type: String, required: true },
  description: { type: String, required: true },
  confidence: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false });

const LookSchema = new Schema<ILook>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    celebrity: {
      type: String,
      trim: true,
      default: null,
    },
    occasion: {
      type: String,
      required: [true, 'Occasion is required'],
      trim: true,
    },
    tags: [{ type: String, lowercase: true, trim: true }],
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    imagePublicId: {
      type: String,
      required: true,
    },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    saves: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    views: { type: Number, default: 0 },
    detectedItems: [DetectedItemSchema],
    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    postedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isActive: { type: Boolean, default: true },
    isTrending: { type: Boolean, default: false },
    category: {
      type: String,
      enum: ['celebrity', 'bollywood', 'streetwear', 'airport', 'korean', 'reels', 'general'],
      default: 'general',
    },
  },
  { timestamps: true }
);

// Indexes for performance
LookSchema.index({ isTrending: -1, createdAt: -1 });
LookSchema.index({ category: 1, createdAt: -1 });
LookSchema.index({ tags: 1 });
LookSchema.index({ celebrity: 1 });
LookSchema.index({ postedBy: 1 });

const Look = mongoose.model<ILook>('Look', LookSchema);
export default Look;
