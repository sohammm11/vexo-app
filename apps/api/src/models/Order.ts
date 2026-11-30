import { Schema, model, models, Document } from 'mongoose';

export interface IOrder extends Document {
  buyerId: Schema.Types.ObjectId;
  sellerId: Schema.Types.ObjectId;
  listingId: Schema.Types.ObjectId;
  amount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  shippingAddress?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    buyerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    listingId: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    shippingAddress: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

export const Order = models.Order || model<IOrder>('Order', OrderSchema);

