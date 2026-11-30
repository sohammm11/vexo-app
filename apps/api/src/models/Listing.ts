import { Schema, model, models, Document } from 'mongoose';

// Benchmark expected wears per category to estimate Cost Per Wear (CPW)
export const CATEGORY_WEAR_ESTIMATES: Record<string, number> = {
  tops: 50,
  bottoms: 90,
  outerwear: 80,
  footwear: 120,
  accessories: 60,
  jacket: 80,
  hoodie: 60,
  jeans: 100,
  denim: 100,
  tshirt: 45,
  shirt: 45,
  shoes: 120,
  sneakers: 120,
  default: 50,
};

export function calculateCPW(price: number, category: string): number {
  const catKey = category.toLowerCase().trim();
  const estimatedWears = CATEGORY_WEAR_ESTIMATES[catKey] || CATEGORY_WEAR_ESTIMATES.default;
  return Math.round((price / estimatedWears) * 100) / 100;
}

export interface IListing extends Document {
  title: string;
  brand: string;
  category: string;
  cluster: string;
  price: number;
  cpw: number;
  size: string;
  condition: string;
  description: string;
  imageUrl: string;
  tags: string[];
  seller: Schema.Types.ObjectId;
  status: 'available' | 'reserved' | 'sold';
  createdAt: Date;
  updatedAt: Date;
}

const ListingSchema = new Schema<IListing>(
  {
    title: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      enum: ['tops', 'bottoms', 'outerwear', 'footwear', 'accessories'],
    },
    cluster: {
      type: String,
      required: true,
      trim: true,
      enum: [
        'streetwear-core',
        'y2k-cyber',
        'gorpcore',
        'minimal-archive',
        'opium-dark',
      ],
    },
    price: { type: Number, required: true, min: 0 },
    cpw: { type: Number, default: 0 },
    size: { type: String, required: true, trim: true },
    condition: {
      type: String,
      required: true,
      enum: ['New with Tags', 'Like New', 'Good', 'Vintage'],
    },
    description: { type: String, default: '', trim: true },
    imageUrl: { type: String, required: true },
    tags: [{ type: String, trim: true }],
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['available', 'reserved', 'sold'],
      default: 'available',
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook computes CPW from price + category
ListingSchema.pre('save', function (next) {
  if (this.isModified('price') || this.isModified('category') || this.cpw === undefined || this.cpw === 0) {
    this.cpw = calculateCPW(this.price, this.category);
  }
  next();
});

export const Listing = models.Listing || model<IListing>('Listing', ListingSchema);
export default Listing;
