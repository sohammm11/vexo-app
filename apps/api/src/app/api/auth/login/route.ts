import { NextRequest } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { signJWT } from '@/lib/jwt';
import { jsonResponse } from '@/lib/response';

const loginSchema = z.object({
  emailOrUsername: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      const errorMsg = parsed.error.errors.map((e) => e.message).join(', ');
      return jsonResponse({ success: false, error: errorMsg }, 400);
    }

    const { emailOrUsername, password } = parsed.data;

    await connectDB();

    const normalized = emailOrUsername.toLowerCase().trim();
    const user = await User.findOne({
      $or: [{ email: normalized }, { username: normalized }],
    });

    if (!user) {
      return jsonResponse({ success: false, error: 'Invalid credentials' }, 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return jsonResponse({ success: false, error: 'Invalid credentials' }, 401);
    }

    const token = await signJWT({
      userId: user._id.toString(),
      email: user.email,
      username: user.username,
    });

    return jsonResponse({
      success: true,
      data: {
        token,
        user: {
          id: user._id.toString(),
          username: user.username,
          email: user.email,
          cluster: user.cluster,
          matchScore: user.matchScore,
          avatarUrl: user.avatarUrl,
        },
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return jsonResponse({ success: false, error: message }, 500);
  }
}

