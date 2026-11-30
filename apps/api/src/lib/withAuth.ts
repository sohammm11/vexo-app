import { NextRequest, NextResponse } from 'next/server';
import { verifyJWT, TokenPayload } from './jwt';
import { jsonResponse } from './response';
import { connectDB } from './db';

export interface AuthUser {
  id: string;
  userId: string;
  email: string;
  username: string;
}

export type AuthenticatedHandler = (
  req: NextRequest,
  auth: { user: AuthUser },
  context?: any
) => Promise<NextResponse>;

export type AuthenticatedHandlerDirect = (
  req: NextRequest,
  authUser: AuthUser,
  context?: any
) => Promise<NextResponse>;

export function withAuth(handler: AuthenticatedHandler | AuthenticatedHandlerDirect) {
  return async (req: NextRequest, context?: any): Promise<NextResponse> => {
    try {
      const authHeader = req.headers.get('authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return jsonResponse({ success: false, error: 'Unauthorized: missing or invalid token' }, 401);
      }

      const token = authHeader.split(' ')[1];
      const payload = await verifyJWT(token);

      if (!payload) {
        return jsonResponse({ success: false, error: 'Unauthorized: invalid or expired token' }, 401);
      }

      await connectDB();
      const authUser: AuthUser = {
        id: payload.userId,
        userId: payload.userId,
        email: payload.email,
        username: payload.username,
      };

      // Supports both (req, authUser, context) and (req, { user: authUser }, context)
      if (handler.length >= 2) {
        try {
          return await (handler as any)(req, authUser, context);
        } catch {
          return await (handler as any)(req, { user: authUser }, context);
        }
      }
      return await (handler as any)(req, { user: authUser }, context);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Internal Server Error';
      return jsonResponse({ success: false, error: message }, 500);
    }
  };
}
