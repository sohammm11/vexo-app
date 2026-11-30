import { NextRequest } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { signJWT } from '@/lib/jwt';
import { jsonResponse } from '@/lib/response';

const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain alphanumeric characters and underscores'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const errorMsg = parsed.error.errors.map((e) => e.message).join(', ');
      return jsonResponse({ success: false, error: errorMsg }, 400);
    }

    const { username, email, password } = parsed.data;

    await connectDB();

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return jsonResponse({ success: false, error: 'Email already in use' }, 409);
      }
      return jsonResponse({ success: false, error: 'Username already in use' }, 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      passwordHash,
      cluster: 'streetwear-core',
      matchScore: 85,
    });

    const token = await signJWT({
      userId: newUser._id.toString(),
      email: newUser.email,
      username: newUser.username,
    });

    return jsonResponse(
      {
        success: true,
        data: {
          token,
          user: {
            id: newUser._id.toString(),
            username: newUser.username,
            email: newUser.email,
            cluster: newUser.cluster,
            matchScore: newUser.matchScore,
            avatarUrl: newUser.avatarUrl,
          },
        },
      },
      201
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return jsonResponse({ success: false, error: message }, 500);
  }
}

