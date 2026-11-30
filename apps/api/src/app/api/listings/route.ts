import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { withAuth, AuthUser } from '@/lib/auth';
import Listing from '@/models/Listing';
import User, { IUser } from '@/models/User';

const querySchema = z.object({
  cluster: z.string().trim().optional(),
  category: z.string().trim().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

const createListingSchema = z.object({
  title: z.string().trim().min(3).max(120),
  brand: z.string().trim().min(1).max(60),
  category: z.enum(['tops', 'bottoms', 'outerwear', 'footwear', 'accessories']),
  cluster: z.enum([
    'streetwear-core',
    'y2k-cyber',
    'gorpcore',
    'minimal-archive',
    'opium-dark',
  ]),
  price: z.number().positive().max(500000),
  size: z.string().trim().min(1).max(20),
  condition: z.enum(['New with Tags', 'Like New', 'Good', 'Vintage']),
  description: z.string().trim().max(1000).optional(),
  imageUrl: z.string().url(),
  tags: z.array(z.string().trim().max(30)).max(10).optional().default([]),
});

export const GET = withAuth(async (req: NextRequest, authUser: AuthUser) => {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const parsed = querySchema.safeParse({
      cluster: searchParams.get('cluster') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      maxPrice: searchParams.get('maxPrice') ?? undefined,
      q: searchParams.get('q') ?? undefined,
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid query parameters' },
        { status: 400 }
      );
    }

    const { cluster, category, maxPrice, q, page, limit } = parsed.data;

    const filter: Record<string, unknown> = { status: 'available' };
    if (cluster && cluster !== 'all') filter.cluster = cluster;
    if (category && category !== 'all') filter.category = category;
    if (maxPrice) filter.price = { $lte: maxPrice };
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { brand: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } },
      ];
    }

    const [currentUser, total, listings] = await Promise.all([
      User.findById(authUser.id).select('cluster matchScore savedListings').lean<IUser | null>(),
      Listing.countDocuments(filter),
      Listing.find(filter)
        .populate('seller', 'username avatarUrl cluster')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const savedSet = new Set(
      (currentUser?.savedListings ?? []).map((id: unknown) => String(id))
    );

    const enriched = (listings as any[]).map((item: any) => {
      const sameCluster = currentUser?.cluster && item.cluster === currentUser.cluster;
      const computedMatch = sameCluster
        ? Math.min(99, (currentUser?.matchScore ?? 85) + 4)
        : Math.max(68, (currentUser?.matchScore ?? 80) - 12);

      return {
        ...item,
        matchScore: computedMatch,
        isSaved: savedSet.has(String(item._id)),
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        listings: enriched,
        pagination: {
          page,
          limit,
          total,
          hasMore: page * limit < total,
        },
      },
    });
  } catch (error) {
    console.error('GET /api/listings error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load listings' },
      { status: 500 }
    );
  }
});

export const POST = withAuth(async (req: NextRequest, authUser: AuthUser) => {
  try {
    await connectDB();

    const body = await req.json();
    const parsed = createListingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid listing payload' },
        { status: 400 }
      );
    }

    const listing = await Listing.create({
      ...parsed.data,
      seller: authUser.id,
      status: 'available',
    });

    return NextResponse.json({ success: true, data: listing }, { status: 201 });
  } catch (error) {
    console.error('POST /api/listings error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create listing' },
      { status: 500 }
    );
  }
});
