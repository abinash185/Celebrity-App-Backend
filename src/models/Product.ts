import mongoose, { Schema } from 'mongoose';
import { IProduct } from '../types';

const ProductPriceSchema = new Schema({
  store: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  originalPrice: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0, max: 100 },
  affiliateUrl: { type: String, required: true },
  inStock: { type: Boolean, default: true },
  lastUpdated: { type: Date, default: Date.now },
}, { _id: false });

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Name cannot exceed 200 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      lowercase: true,
      trim: true,
    },
    subCategory: { type: String, lowercase: true, trim: true },
    colors: [{ type: String, lowercase: true }],
    sizes: [{ type: String }],
    tags: [{ type: String, lowercase: true }],
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    imagePublicId: { type: String, default: null },
    prices: [ProductPriceSchema],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    similarityTags: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Virtual for cheapest price
ProductSchema.virtual('cheapestPrice').get(function () {
  if (!this.prices || this.prices.length === 0) return null;
  return Math.min(...this.prices.map((p) => p.price));
});

// Indexes
ProductSchema.index({ category: 1, brand: 1 });
ProductSchema.index({ tags: 1 });
ProductSchema.index({ similarityTags: 1 });
ProductSchema.index({ 'prices.price': 1 });
ProductSchema.index({ brand: 'text', name: 'text', tags: 'text' });

const Product = mongoose.model<IProduct>('Product', ProductSchema);
export default Product;
