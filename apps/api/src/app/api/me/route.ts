import { NextRequest } from 'next/server';
import { withAuth, AuthUser } from '@/lib/auth';
import { User } from '@/models/User';
import { jsonResponse } from '@/lib/response';

export const GET = withAuth(async (_req: NextRequest, authUser: AuthUser) => {
  const user = await User.findById(authUser.id || authUser.userId).select('-passwordHash');

  if (!user) {
    return jsonResponse({ success: false, error: 'User not found' }, 404);
  }

  return jsonResponse({
    success: true,
    data: {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
      cluster: user.cluster,
      matchScore: user.matchScore,
      bio: user.bio,
      savedListings: user.savedListings,
      createdAt: user.createdAt,
    },
  });
});
