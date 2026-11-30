import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { withAuth, AuthUser } from '@/lib/auth';
import User from '@/models/User';
import Listing from '@/models/Listing';
import Interaction from '@/models/Interaction';

export const POST = withAuth(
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

      const [user, listingExists] = await Promise.all([
        User.findById(authUser.id),
        Listing.exists({ _id: id }),
      ]);

      if (!user || !listingExists) {
        return NextResponse.json(
          { success: false, error: 'User or listing not found' },
          { status: 404 }
        );
      }

      const alreadySaved = user.savedListings.some(
        (savedId: mongoose.Types.ObjectId) => String(savedId) === id
      );

      if (alreadySaved) {
        user.savedListings = user.savedListings.filter(
          (savedId: mongoose.Types.ObjectId) => String(savedId) !== id
        );
      } else {
        user.savedListings.push(new mongoose.Types.ObjectId(id));
        await Interaction.create({
          user: user._id,
          listing: id,
          type: 'save',
          durationMs: 0,
        });
      }

      await user.save();

      return NextResponse.json({
        success: true,
        data: {
          saved: !alreadySaved,
          savedCount: user.savedListings.length,
        },
      });
    } catch (error) {
      console.error('POST /api/listings/[id]/save error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to toggle saved listing' },
        { status: 500 }
      );
    }
  }
);
