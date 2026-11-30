import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { withAuth, AuthUser } from '@/lib/auth';
import Listing from '@/models/Listing';
import User, { IUser } from '@/models/User';

export const GET = withAuth(
  async (_req: NextRequest, authUser: AuthUser, context?: { params: { id: string } }) => {
    try {
      const id = context?.params?.id;
      if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json(
          { success: false, error: 'Invalid listing ID' },
          { status: 400 }
        );
      }

      await connectDB();

      const [listing, currentUser] = await Promise.all([
        Listing.findById(id).populate('seller', 'username avatarUrl cluster bio').lean<any>(),
        User.findById(authUser.id).select('savedListings cluster matchScore').lean<IUser | null>(),
      ]);

      if (!listing) {
        return NextResponse.json(
          { success: false, error: 'Listing not found' },
          { status: 404 }
        );
      }

      const isSaved = (currentUser?.savedListings ?? []).some(
        (savedId: unknown) => String(savedId) === String(listing._id)
      );

      return NextResponse.json({
        success: true,
        data: {
          ...listing,
          isSaved,
        },
      });
    } catch (error) {
      console.error('GET /api/listings/[id] error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch listing details' },
        { status: 500 }
      );
    }
  }
);
