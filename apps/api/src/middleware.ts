import { NextRequest, NextResponse } from 'next/server';
import { corsHeaders } from '@/lib/response';

export function middleware(request: NextRequest) {
  // Respond immediately to OPTIONS preflight
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: corsHeaders(),
    });
  }

  const response = NextResponse.next();
  const headers = corsHeaders();
  Object.entries(headers).forEach(([key, val]) => {
    response.headers.set(key, val);
  });

  return response;
}

export const config = {
  matcher: '/api/:path*',
};

