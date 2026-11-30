import { Schema, model, models, Document } from 'mongoose';

export interface IInteraction extends Document {
  user: Schema.Types.ObjectId;
  listing: Schema.Types.ObjectId;
  type: 'view' | 'like' | 'save' | 'share' | 'skip';
  durationMs?: number;
  createdAt: Date;
  updatedAt: Date;
}

const InteractionSchema = new Schema<IInteraction>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    listing: { type: Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
    type: {
      type: String,
      enum: ['view', 'like', 'save', 'share', 'skip'],
      required: true,
    },
    durationMs: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

export const Interaction = models.Interaction || model<IInteraction>('Interaction', InteractionSchema);
export default Interaction;
