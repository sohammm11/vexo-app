import { Schema, model, models, Document } from 'mongoose';

export interface IQuizResponse extends Document {
  user: Schema.Types.ObjectId;
  aesthetics: string[];
  preferredBrands: string[];
  budgetTier: 'under-3k' | '3k-6k' | '6k-10k' | '10k-plus' | string;
  assignedCluster: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuizResponseSchema = new Schema<IQuizResponse>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    aesthetics: [{ type: String }],
    preferredBrands: [{ type: String }],
    budgetTier: {
      type: String,
      default: '3k-6k',
    },
    assignedCluster: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

export const QuizResponse = models.QuizResponse || model<IQuizResponse>('QuizResponse', QuizResponseSchema);
export default QuizResponse;
