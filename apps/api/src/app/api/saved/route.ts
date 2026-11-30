import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { withAuth, AuthUser } from '@/lib/auth';
import User, { IUser } from '@/models/User';
import '@/models/Listing';

interface PopulatedListing {
  _id: unknown;
  title: string;
  brand: string;
  category: string;
  cluster: string;
  price: number;
  cpw?: number;
  size: string;
  condition: string;
  description?: string;
  imageUrl: string;
  status: string;
}

export const GET = withAuth(async (_req: NextRequest, authUser: AuthUser) => {
  try {
    await connectDB();

    const user = await User.findById(authUser.id)
      .select('savedListings cluster matchScore')
      .populate({
        path: 'savedListings',
        select:
          'title brand category cluster price cpw size condition description imageUrl status',
      })
      .lean<any>();

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const rawItems = (user.savedListings ?? []) as unknown as PopulatedListing[];
    const items = rawItems
      .filter((item) => item && item._id)
      .map((item) => ({
        ...item,
        isSaved: true,
      }));

    const totalValue = items.reduce((sum, item) => sum + (item.price || 0), 0);
    const cpwItems = items.filter(
      (item) => typeof item.cpw === 'number' && item.cpw > 0
    );
    const avgCpw =
      cpwItems.length > 0
        ? Math.round(
            cpwItems.reduce((sum, item) => sum + (item.cpw ?? 0), 0) /
              cpwItems.length
          )
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        items,
        metrics: {
          count: items.length,
          totalValue,
          avgCpw,
        },
      },
    });
  } catch (error) {
    console.error('GET /api/saved error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load saved wardrobe' },
      { status: 500 }
    );
  }
});
