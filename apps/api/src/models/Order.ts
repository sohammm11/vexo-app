import { Schema, model, models, Document } from 'mongoose';

export interface IShippingAddress {
  fullName: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
}

export interface IOrder extends Document {
  buyer: Schema.Types.ObjectId;
  seller: Schema.Types.ObjectId;
  listing: Schema.Types.ObjectId;
  amount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  shippingAddress: IShippingAddress;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    listing: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'confirmed',
    },
    shippingAddress: {
      fullName: { type: String, required: true },
      line1: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      phone: { type: String, required: true },
    },
  },
  {
    timestamps: true,
  }
);

export const Order = models.Order || model<IOrder>('Order', OrderSchema);
export default Order;
