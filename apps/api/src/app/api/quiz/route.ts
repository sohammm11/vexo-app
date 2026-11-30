import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { withAuth, AuthUser } from '@/lib/auth';
import User from '@/models/User';
import QuizResponse from '@/models/QuizResponse';

const CLUSTERS = [
  'streetwear-core',
  'y2k-cyber',
  'gorpcore',
  'minimal-archive',
  'opium-dark',
] as const;

type ClusterId = (typeof CLUSTERS)[number];

const quizSchema = z.object({
  aesthetics: z.array(z.enum(CLUSTERS)).min(1, 'Select at least one aesthetic').max(3),
  brands: z.array(z.string().trim().min(1).max(50)).min(1, 'Select at least one brand').max(8),
  budgetTier: z.enum(['under-3k', '3k-6k', '6k-10k', '10k-plus']),
});

export const POST = withAuth(async (req: NextRequest, authUser: AuthUser) => {
  try {
    await connectDB();

    const body = await req.json();
    const parsed = quizSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid quiz input' },
        { status: 400 }
      );
    }

    const { aesthetics, brands, budgetTier } = parsed.data;

    // Primary aesthetic selection determines cluster; breadth & brand depth tune affinity
    const primaryCluster: ClusterId = aesthetics[0];
    const baseScore = 84;
    const brandBonus = Math.min(8, brands.length * 2);
    const focusBonus = aesthetics.length === 1 ? 4 : 2;
    const matchScore = Math.min(98, baseScore + brandBonus + focusBonus);

    await QuizResponse.findOneAndUpdate(
      { user: authUser.id },
      {
        user: authUser.id,
        aesthetics,
        preferredBrands: brands,
        budgetTier,
        assignedCluster: primaryCluster,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const updatedUser = await User.findByIdAndUpdate(
      authUser.id,
      {
        cluster: primaryCluster,
        matchScore,
      },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    if (!updatedUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        cluster: primaryCluster,
        matchScore,
        user: updatedUser,
      },
    });
  } catch (error) {
    console.error('POST /api/quiz error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save style profile' },
      { status: 500 }
    );
  }
});
