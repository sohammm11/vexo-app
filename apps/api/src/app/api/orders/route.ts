import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { withAuth, AuthUser } from '@/lib/auth';
import Order from '@/models/Order';
import Listing from '@/models/Listing';

const createOrderSchema = z.object({
  listingId: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid listing ID',
  }),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Full name is required').max(80),
    line1: z.string().trim().min(5, 'Street address is required').max(160),
    city: z.string().trim().min(2, 'City is required').max(60),
    state: z.string().trim().min(2, 'State is required').max(60),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code'),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  }),
});

export const GET = withAuth(async (_req: NextRequest, authUser: AuthUser) => {
  try {
    await connectDB();

    const orders = await Order.find({
      $or: [{ buyer: authUser.id }, { seller: authUser.id }],
    })
      .populate('listing', 'title brand price imageUrl size cpw')
      .populate('buyer', 'username')
      .populate('seller', 'username')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: { orders },
    });
  } catch (error) {
    console.error('GET /api/orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load orders' },
      { status: 500 }
    );
  }
});

export const POST = withAuth(async (req: NextRequest, authUser: AuthUser) => {
  try {
    await connectDB();

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid order details' },
        { status: 400 }
      );
    }

    const { listingId, shippingAddress } = parsed.data;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return NextResponse.json(
        { success: false, error: 'Listing not found' },
        { status: 404 }
      );
    }

    if (listing.status !== 'available') {
      return NextResponse.json(
        { success: false, error: 'This piece has already been sold' },
        { status: 409 }
      );
    }

    if (String(listing.seller) === String(authUser.id)) {
      return NextResponse.json(
        { success: false, error: 'You cannot purchase your own listing' },
        { status: 400 }
      );
    }

    const order = await Order.create({
      buyer: authUser.id,
      seller: listing.seller,
      listing: listing._id,
      amount: listing.price,
      status: 'confirmed',
      shippingAddress,
    });

    listing.status = 'sold';
    await listing.save();

    return NextResponse.json(
      {
        success: true,
        data: { order },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to place order' },
      { status: 500 }
    );
  }
});
